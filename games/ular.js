import { bindPieceDrag, motionAllowed } from './drag.js';
import { drawDie, ROLL_MS, settleAfter } from './dice.js';

const palette = ['#703d69', '#aa512d', '#237570', '#3e60a0'];
const shapes = [
  'M0 -9 A9 9 0 1 1 0 9 A9 9 0 1 1 0 -9 Z',
  'M0 -10 10 0 0 10 -10 0 Z',
  'M-9 -8 H9 V1 Q9 6 0 9 Q-9 6 -9 1 Z',
  'M0 -10 10 8 H-10 Z'
];
const STEP_MS = 110, LANDING_MS = 90, TRANSFER_MS = 360;
const svgNS = 'http://www.w3.org/2000/svg';
const seen = new WeakMap();
function svg(tag, attrs, parent, text) {
  const el = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}
function html(tag, parent, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}
function center(n) {
  if (!n) return [44, 527];
  const row = Math.floor((n - 1) / 10), col = (n - 1) % 10;
  return [(row % 2 ? 9 - col : col) * 50 + 25, (9 - row) * 50 + 25];
}
function position(n, seat) {
  const [x,y] = center(n);
  if (!n) return [x + seat * 25, y];
  return [x + (seat % 2 === 0 ? -10 : 10), y + (seat < 2 ? -1 : 14)];
}
function pawn(parent, seat) {
  svg('path',{d:shapes[seat],fill:palette[seat],class:'ular-pawn-outline'},parent);
  svg('text',{x:0,y:3.6,'text-anchor':'middle',class:'ular-token-label'},parent,String(seat+1));
}
function serpent(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  return Array.from({ length: 37 }, (_, i) => {
    const t = i / 36, bend = 7 * Math.sin(3 * Math.PI * t) * Math.sin(Math.PI * t);
    return [a[0] + t * dx - dy / len * bend, a[1] + t * dy + dx / len * bend];
  });
}
function ladder(board, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const nx = -dy / len * 3.7, ny = dx / len * 3.7;
  const g = svg('g', {class:'ular-ladder', 'stroke-width':2.4, 'stroke-linecap':'round'}, board);
  for (const side of [-1, 1]) svg('line', {x1:a[0]+nx*side, y1:a[1]+ny*side, x2:b[0]+nx*side, y2:b[1]+ny*side}, g);
  for (let at = 4; at < len; at += 9) {
    const x = a[0]+dx*at/len, y = a[1]+dy*at/len;
    svg('line',{x1:x-nx,y1:y-ny,x2:x+nx,y2:y+ny},g);
  }
}
function snake(board, a, b) {
  const points = serpent(a,b).map(p=>p.join(',')).join(' ');
  svg('polyline',{points,fill:'none',class:'ular-snake-stroke','stroke-width':6,'stroke-linecap':'round'},board);
  svg('polyline',{points,fill:'none',stroke:'#cbe4bd','stroke-width':2,'stroke-dasharray':'1 8','stroke-linecap':'round'},board);
  const angle = Math.atan2(a[1]-b[1],a[0]-b[0]) * 180/Math.PI;
  const head = svg('g',{transform:`translate(${a}) rotate(${angle})`},board);
  svg('ellipse',{rx:6.5,ry:5,class:'ular-snake-head'},head);
  for(const y of [-2.5,2.5]) svg('circle',{cx:2,cy:y,r:1.1,fill:'white'},head);
}
function animatePawn(token, {seat, from, landed, to}, startedAt, duration) {
  const frames = [];
  function add([x,y], at, easing = 'ease-in-out') {
    frames.push({transform:`translate(${x}px, ${y}px)`,offset:at/duration,easing});
  }
  const start = position(from,seat);
  add(start,0);
  add(start,ROLL_MS);
  for (let n=from+1; n<=landed; n++) add(position(n,seat),ROLL_MS+(n-from)*STEP_MS);
  if (to !== landed) {
    const landing = position(landed,seat), finish = position(to,seat);
    const transferAt = duration - TRANSFER_MS;
    if (to < landed) {
      const points = serpent(landing,finish);
      points.forEach((point,i) => add(point,transferAt+TRANSFER_MS*i/(points.length-1),'linear'));
    } else {
      add(landing,transferAt);
      add(finish,duration);
    }
  }
  const animation = token.animate(frames,{duration,fill:'backwards'});
  animation.currentTime = performance.now() - startedAt;
}
function draw(container, state, ctx, roll, startedAt, duration) {
  const board = svg('svg',{viewBox:'-2 -2 504 550',role:'img','aria-label':'Snakes and Ladders board, with squares 1 to 100 winding from the bottom left.'},container);
  for(let n=1;n<=100;n++) {
    const [x,y] = center(n);
    svg('rect',{x:x-25,y:y-25,width:50,height:50,class:`ular-square ${n===100?'ular-finish':`ular-tile-${(n+Math.floor((n-1)/10)*2)%4}`}`},board);
  }
  for(const [a,b] of Object.entries(state.ladders)) ladder(board,center(+a),center(b));
  for(const [a,b] of Object.entries(state.snakes)) snake(board,center(+a),center(b));
  for(let n=1;n<=100;n++) {
    const [x,y] = center(n);
    svg('text',{x:x-21,y:y-12,class:'ular-number'},board,String(n));
  }
  svg('text',{x:162,y:532,class:'ular-dock'},board,'START LINE');
  state.positions.forEach((n,seat)=>{
    const token=svg('g',{transform:`translate(${position(n,seat)})`,class:'ular-pawn','data-seat':seat},board);
    svg('title',{},token,`${ctx.names[seat]} · ${n || 'Start'}`);
    pawn(token,seat);
    if(roll && state.turn===seat) {
      bindPieceDrag(token,{
        enabled:()=>!roll.disabled,
        target:hit=>!roll.disabled && roll.contains(hit)?roll:null,
        drop:()=>roll.click()
      });
    }
    const last=state.last;
    if (last?.seat===seat && last.from!==last.landed && performance.now()<startedAt+duration) {
      animatePawn(token,last,startedAt,duration);
    }
  });
}
function describe(last,names) {
  if(!last) return 'All pieces are ready at the start line.';
  const who=names[last.seat];
  if(last.from===last.landed) return `${who} rolled a ${last.value}. That would go past 100, so the piece stays on ${last.from}.`;
  if(last.to>last.landed) return `${who} rolled a ${last.value} and climbed a ladder from ${last.landed} to ${last.to}!`;
  if(last.to<last.landed) return `${who} rolled a ${last.value} and slid down a snake from ${last.landed} to ${last.to}.`;
  return `${who} rolled a ${last.value} and landed on square ${last.to}.`;
}
export function render(root,state,ctx) {
  const wrap=html('div',root,'ular-layout');
  const frame=html('div',wrap,'ular-board');
  const renderKey=ctx.renderKey??root, last=state.last;
  const previous=seen.get(renderKey);
  const startedAt=last && motionAllowed()
    ? previous?.rolls===state.rolls ? previous.startedAt : performance.now()
    : undefined;
  seen.set(renderKey,{rolls:state.rolls,startedAt});
  const duration=last ? ROLL_MS + (last.landed-last.from)*STEP_MS
    + (last.to===last.landed ? 0 : LANDING_MS+TRANSFER_MS) : 0;
  const deadline=(startedAt??-Infinity)+duration, animating=performance.now()<deadline;
  const side=html('div',wrap,'ular-side');
  html('p',side,'ular-eyebrow','SNAKES AND LADDERS · RACE TO 100');
  const turnLabel=state.winner===null?`${ctx.names[state.turn]} to play`:`${ctx.names[state.winner]} wins!`;
  const heading=html('h3',side,null,animating?`${ctx.names[last.seat]}’s roll`:turnLabel);
  const controls=html('div',side,'ular-roll');
  drawDie(controls,last?.value,startedAt);
  const roll=html('button',controls,null,'Roll dice');
  const canRoll=ctx.canAct && ctx.seat===state.turn && state.winner===null;
  roll.type='button'; roll.disabled=!canRoll || animating;
  roll.onclick=()=>ctx.send({type:'roll'});
  if(canRoll) html('p',side,'ular-note','Drag your token onto Roll dice, or press the button.');
  draw(frame,state,ctx,canRoll?roll:null,startedAt,duration);
  const result=describe(last,ctx.names);
  const note=html('p',side,'ular-note',animating?'Turn in progress…':result);
  note.setAttribute('role','status');
  const list=html('ul',side,'ular-list');
  let movingPosition, finalPosition;
  state.positions.forEach((n,seat)=>{
    const li=html('li',list);
    const marker=svg('svg',{viewBox:'-12 -12 24 24',class:'ular-marker','aria-hidden':'true'},li);
    pawn(marker,seat);
    html('span',li,null,ctx.names[seat]);
    const label=n?`Square ${n}`:'Start';
    if (animating && last.seat===seat && last.from!==last.landed) {
      movingPosition=html('strong',li,null,'Moving…');
      finalPosition=label;
    } else html('strong',li,null,label);
  });
  const rules=html('section',side,'ular-rules');
  html('h4',rules,null,'How to play');
  html('p',rules,null,'Roll once per turn. Start off the board and follow the numbered squares. Land at the foot of a ladder to climb it, or on a snake’s head to slide down to its tail.');
  html('p',rules,null,'Pieces can share a square. Reach 100 by exact count to win. If you roll too high, your piece stays put and your turn ends.');
  if (animating) settleAfter(root,ctx,deadline,()=>{
    roll.disabled=!canRoll;
    heading.textContent=turnLabel;
    note.textContent=result;
    if (movingPosition) movingPosition.textContent=finalPosition;
  });
}
