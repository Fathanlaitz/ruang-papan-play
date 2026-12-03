import { bindPieceDrag, motionAllowed } from './drag.js';

const palette = ['#703d69', '#aa512d', '#237570', '#3e60a0'];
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
  const g = svg('g', {stroke: '#8c672e', 'stroke-width': 2.4, 'stroke-linecap':'round'}, board);
  for (const side of [-1, 1]) svg('line', {x1:a[0]+nx*side, y1:a[1]+ny*side, x2:b[0]+nx*side, y2:b[1]+ny*side}, g);
  for (let at = 4; at < len; at += 9) {
    const x = a[0]+dx*at/len, y = a[1]+dy*at/len;
    svg('line',{x1:x-nx,y1:y-ny,x2:x+nx,y2:y+ny},g);
  }
}
function snake(board, a, b) {
  const points = serpent(a,b).map(p=>p.join(',')).join(' ');
  svg('polyline',{points,fill:'none',stroke:'#438679','stroke-width':6,'stroke-linecap':'round'},board);
  svg('polyline',{points,fill:'none',stroke:'#cbe4bd','stroke-width':2,'stroke-dasharray':'1 8','stroke-linecap':'round'},board);
  const angle = Math.atan2(a[1]-b[1],a[0]-b[0]) * 180/Math.PI;
  const head = svg('g',{transform:`translate(${a}) rotate(${angle})`},board);
  svg('ellipse',{rx:6.5,ry:5,fill:'#347869'},head);
  for(const y of [-2.5,2.5]) svg('circle',{cx:2,cy:y,r:1.1,fill:'white'},head);
}
function draw(container, state, ctx, animate, roll) {
  const board = svg('svg',{viewBox:'-2 -2 504 550',role:'img','aria-label':'Snakes and Ladders board, with squares 1 to 100 winding from the bottom left.'},container);
  const colors = ['#f6ecd9','#eadfcb','#f1e7d7','#e5e9d9'];
  for(let n=1;n<=100;n++) {
    const [x,y] = center(n);
    svg('rect',{x:x-25,y:y-25,width:50,height:50,fill:n===100?'#e6c779':colors[(n+Math.floor((n-1)/10)*2)%4],stroke:'#fffbf0','stroke-width':1.3},board);
  }
  for(const [a,b] of Object.entries(state.ladders)) ladder(board,center(+a),center(b));
  for(const [a,b] of Object.entries(state.snakes)) snake(board,center(+a),center(b));
  for(let n=1;n<=100;n++) {
    const [x,y] = center(n);
    svg('text',{x:x-21,y:y-10,class:'ular-number'},board,String(n));
  }
  svg('text',{x:162,y:532,class:'ular-dock'},board,'START LINE');
  state.positions.forEach((n,seat)=>{
    const p=position(n,seat);
    const token=svg('g',{transform:`translate(${p})`},board);
    svg('title',{},token,`${ctx.names[seat]} · ${n || 'Start'}`);
    svg('circle',{r:8.4,fill:palette[seat],stroke:'white','stroke-width':1.8},token);
    svg('text',{x:0,y:3.6,'text-anchor':'middle',class:'ular-token-label'},token,String(seat+1));
    if(roll && state.turn===seat) {
      bindPieceDrag(token,{
        target:hit=>!roll.disabled && roll.contains(hit)?roll:null,
        drop:()=>roll.click()
      });
    }
    const last=state.last;
    if(animate && last?.seat===seat && last.from!==last.landed) {
      const steps=[];
      for(let i=last.from;i<=last.landed;i++) steps.push(position(i,seat));
      if(last.to<last.landed) steps.push(...serpent(position(last.landed,seat),p).filter((_,i)=>i>0 && i%6===0));
      else if(last.to>last.landed) steps.push(p);
      svg('animateTransform',{attributeName:'transform',type:'translate',values:steps.map(v=>v.join(' ')).join(';'),dur:`${Math.min(1.4,.16*steps.length)}s`,fill:'freeze'},token);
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
  const renderKey=ctx.renderKey??root;
  const animate=seen.get(renderKey)!==state.rolls && motionAllowed();
  seen.set(renderKey,state.rolls);
  const side=html('div',wrap,'ular-side');
  html('p',side,'ular-eyebrow','SNAKES AND LADDERS · RACE TO 100');
  html('h3',side,null,state.winner===null?`${ctx.names[state.turn]} to play`:`${ctx.names[state.winner]} wins!`);
  const die=html('div',side,'ular-roll');
  html('span',die,animate&&state.last?'ular-die ular-tumble':'ular-die',state.last?['⚀','⚁','⚂','⚃','⚄','⚅'][state.last.value-1]:'—').setAttribute('aria-hidden','true');
  const roll=html('button',die,null,'Roll dice');
  roll.type='button'; roll.disabled=!ctx.canAct||ctx.seat!==state.turn||state.winner!==null;
  roll.onclick=()=>ctx.send({type:'roll'});
  if(!roll.disabled) html('p',side,'ular-note','Drag your token onto Roll dice, or press the button.');
  draw(frame,state,ctx,animate,roll.disabled?null:roll);
  html('p',side,'ular-note',describe(state.last,ctx.names)).setAttribute('role','status');
  const list=html('ul',side,'ular-list');
  state.positions.forEach((n,seat)=>{
    const li=html('li',list);
    const marker=html('span',li,'ular-marker',String(seat+1)); marker.style.background=palette[seat];
    html('span',li,null,ctx.names[seat]); html('strong',li,null,n?`Square ${n}`:'Start');
  });
  const rules=html('section',side,'ular-rules');
  html('h4',rules,null,'How to play');
  html('p',rules,null,'Roll once per turn. Start off the board and follow the numbered squares. Land at the foot of a ladder to climb it, or on a snake’s head to slide down to its tail.');
  html('p',rules,null,'Pieces can share a square. Reach 100 by exact count to win. If you roll too high, your piece stays put and your turn ends.');
}
