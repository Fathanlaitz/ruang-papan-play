import { bindPieceDrag, motionAllowed } from './drag.js';
import { drawDie, ROLL_MS, settleAfter } from './dice.js';

const colors = ['Terracotta','Green','Blue','Gold'];
// Every quadrant uses the same route, rotated clockwise about the centre.
const quarter = [[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]];
const yard = [[1.55,1.55],[3.45,1.55],[1.55,3.45],[3.45,3.45]];
const seen = new WeakMap();
const dragged = new WeakMap();
const destination = (from,die)=>from===-1?0:from+die;
function rotate(x,y,n) {
  if(n===1) return [14-y,x]; if(n===2) return [14-x,14-y];
  if(n===3) return [y,14-x]; return [x,y];
}
const track = colors.flatMap((_,n)=>quarter.map(([x,y])=>rotate(x,y,n)));
function cell(color,p,piece) {
  if(p<0) return rotate(...yard[piece],color);
  if(p<=50) return track[(color*13+p)%52];
  return rotate(p===56?6.55:p-50,7,color);
}
function el(tag,parent,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!==undefined) node.textContent=text;
  parent.append(node); return node;
}
function svg(tag,parent,attrs,text) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if(text!==undefined) node.textContent=text;
  parent.append(node); return node;
}
function offsets(i,count) {
  if(count===1) return [0,0,.34];
  const cols=Math.ceil(Math.sqrt(count)), rows=Math.ceil(count/cols), row=Math.floor(i/cols);
  const width=Math.min(count-row*cols,cols), spacing=.9/cols;
  return [(i%cols-(width-1)/2)*spacing,(row-(rows-1)/2)*spacing,spacing*.49];
}
function boardAt(parent,state,ctx,animate,onDrop) {
  const board=svg('svg',parent,{viewBox:'-.07 -.07 15.14 15.14',role:'img','aria-label':'Ludo board. Drag a highlighted piece to its destination, tap the piece, or use its numbered button.'});
  svg('rect',board,{width:15,height:15,fill:'var(--ludo-track)'});
  for(let c=0;c<4;c++) {
    const g=svg('g',board,{class:`ludo-color-${c}`,transform:`rotate(${90*c} 7.5 7.5)`});
    svg('rect',g,{width:6,height:6,fill:'var(--ludo-tile)'});
    svg('rect',g,{x:.62,y:.62,width:4.76,height:4.76,rx:.45,fill:'var(--ludo-wash)',stroke:'var(--ludo-ink)','stroke-width':.04});
    for(const [x,y] of yard) svg('circle',g,{cx:x+.5,cy:y+.5,r:.55,fill:'var(--ludo-tile)','fill-opacity':.55,stroke:'var(--ludo-ink)','stroke-width':.03});
    for(let x=1;x<=5;x++) svg('rect',g,{x,y:7,width:1,height:1,fill:'var(--ludo-tile)',stroke:'var(--ludo-grid)','stroke-width':.03});
    svg('path',g,{d:'M6 6 L7.5 7.5 L6 9 Z',fill:'var(--ludo-tile)',stroke:'var(--ludo-track)','stroke-width':.06});
  }
  track.forEach(([x,y],i)=>{
    const start=i%13===0,star=i%13===8;
    svg('rect',board,{x,y,width:1,height:1,class:start?`ludo-color-${Math.floor(i/13)}`:'',fill:start?'var(--ludo-tile)':star?'var(--ludo-safe)':'var(--ludo-track)',stroke:'var(--ludo-grid)','stroke-width':.038});
    if(star) svg('text',board,{x:x+.5,y:y+.7,class:'ludo-star','text-anchor':'middle'},'✦');
    if(start) svg('path',board,{d:'M-.23 -.16 L.04 -.16 L.04 -.28 L.32 0 L.04 .28 L.04 .16 L-.23 .16 Z',fill:'#fff8eb',transform:`translate(${x+.5} ${y+.5}) rotate(${90*Math.floor(i/13)})`});
  });
  const targets=new Map();
  const turn=state.turn, color=state.colors[turn];
  if(ctx.canAct && ctx.seat===turn) {
    for(const piece of state.choices) {
      const to=destination(state.pieces[turn][piece],state.die);
      if(!targets.has(to)) {
        const [x,y]=cell(color,to,piece);
        const attrs={class:'ludo-drop-zone','aria-hidden':'true'};
        const target=to===56
          ?svg('path',board,{...attrs,d:'M6 6 L7.5 7.5 L6 9 Z',transform:`rotate(${90*color} 7.5 7.5)`})
          :svg('rect',board,{...attrs,x,y,width:1,height:1});
        targets.set(to,target);
      }
    }
  }
  const groups=new Map();
  state.pieces.forEach((tokens,seat)=>tokens.forEach((p,piece)=>{
    const pos=cell(state.colors[seat],p,piece),key=pos.join(',');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({seat,piece,pos});
  }));
  const last=state.last;
  for(const items of groups.values()) items.forEach(({seat,piece,pos},i)=>{
    const color=state.colors[seat], [dx,dy,r]=offsets(i,items.length), x=pos[0]+dx+.5,y=pos[1]+dy+.5;
    const active=ctx.canAct && ctx.seat===seat && state.turn===seat && state.choices.includes(piece);
    const g=svg('g',board,{class:`ludo-color-${color}${active?' ludo-selectable':''}`,transform:`translate(${x} ${y})`});
    svg('title',g,{},`${ctx.names[seat]}, piece ${piece+1}`);
    if(active) svg('circle',g,{r:r*1.21,fill:'#fff1a0',stroke:'#4d3448','stroke-width':.045});
    svg('circle',g,{r,fill:'var(--ludo-ink)',stroke:'#fffdf4','stroke-width':.045});
    svg('text',g,{y:r*.43,'text-anchor':'middle',class:'ludo-piece','font-size':r*1.25},String(piece+1));
    if(active) {
      g.onclick=()=>ctx.send({type:'move',piece});
      const target=targets.get(destination(state.pieces[seat][piece],state.die));
      bindPieceDrag(g,{
        target:(hit,event)=>{
          if(!board.contains(hit)) return null;
          const matrix=target.getScreenCTM();
          return matrix && target.isPointInFill(new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()))?target:null;
        },
        drop:()=>onDrop(piece)
      });
    }
    if(animate && last?.kind==='move' && last.seat===seat && last.piece===piece) {
      const points=[];
      for(let p=last.from;p<=last.to;p++) {
        const [a,b]=cell(color,p,piece); points.push(`${a+.5} ${b+.5}`);
      }
      points[points.length-1]=`${x} ${y}`;
      svg('animateTransform',g,{attributeName:'transform',type:'translate',values:points.join(';'),dur:`${.14*points.length}s`,fill:'freeze'});
    }
  });
}
function describe(last,names) {
  if(!last) return 'All pieces are waiting in their yards.';
  const who=names[last.seat];
  if(last.kind==='pass') return `${who} rolled a ${last.value} but has no legal moves.`;
  if(last.kind==='roll') return `${who} rolled a ${last.value}. Choose a piece to move.`;
  const what=last.from===-1?'left the yard':last.to===56?'reached the center':`moved ${last.value} spaces`;
  return `${who}’s piece ${last.piece+1} ${what}.${last.captures?` ${last.captures} opposing pieces returned to their yards.`:''}${last.value===6?' Rolling a six grants another roll.':''}`;
}
export function render(root,state,ctx) {
  const wrap=el('div',root,'ludo-layout'), frame=el('div',wrap,'ludo-frame');
  const renderKey=ctx.renderKey??root;
  const previous=seen.get(renderKey), last=state.last, canAnimate=motionAllowed();
  const move=canAnimate && last?.kind==='move' && (state.rolls!==previous?.rolls || previous?.kind!=='move');
  const startedAt=canAnimate && last && last.kind!=='move'
    ? previous?.rolls===state.rolls ? previous.startedAt : performance.now()
    : undefined;
  seen.set(renderKey,{rolls:state.rolls,kind:last?.kind,startedAt});
  const deadline=(startedAt??-Infinity)+ROLL_MS, rolling=performance.now()<deadline;
  frame.inert=rolling;
  const previousDrag=dragged.get(renderKey);
  const alreadyMoved=last?.kind==='move' && previousDrag?.rolls===state.rolls && previousDrag.piece===last.piece && last.seat===ctx.seat;
  if(previousDrag && (state.rolls!==previousDrag.rolls || last?.kind==='move')) dragged.delete(renderKey);
  boardAt(frame,state,ctx,move&&!alreadyMoved,async piece=>{
    const pending={rolls:state.rolls,piece};
    dragged.set(renderKey,pending);
    if(await ctx.send({type:'move',piece})===false && dragged.get(renderKey)===pending) dragged.delete(renderKey);
  });
  const side=el('div',wrap,'ludo-side');
  el('p',side,'ludo-eyebrow','LUDO · FOUR PIECES');
  const turnLabel=state.winner===null?`${ctx.names[state.turn]} to play`:`${ctx.names[state.winner]} wins!`;
  const heading=el('h3',side,null,rolling?`${ctx.names[last.seat]}’s roll`:turnLabel);
  const controls=el('div',side,'ludo-roll');
  drawDie(controls,last?.value,startedAt);
  const roll=el('button',controls,null,'Roll Dice'); roll.type='button';
  const canRoll=ctx.canAct && ctx.seat===state.turn && state.die===null && state.winner===null;
  roll.disabled=!canRoll || rolling;
  roll.onclick=()=>ctx.send({type:'roll'});
  const pieceButtons=[];
  if(ctx.seat===state.turn && state.choices.length) {
    const choices=el('div',side,'ludo-choices');
    for(const piece of state.choices) {
      const btn=el('button',choices,null,`Piece ${piece+1}`); btn.type='button'; btn.disabled=!ctx.canAct || rolling; btn.onclick=()=>ctx.send({type:'move',piece});
      pieceButtons.push(btn);
    }
    if(ctx.canAct) el('p',side,'ludo-note','Drag a highlighted piece to its destination, or tap it or its numbered button.');
  }
  const result=describe(last,ctx.names);
  const note=el('p',side,'ludo-note',rolling?'Rolling…':result);
  note.setAttribute('role','status');
  const list=el('ul',side,'ludo-list');
  state.pieces.forEach((tokens,s)=>{
    const li=el('li',list), color=state.colors[s];
    el('span',li,`ludo-dot ludo-color-${color}`);
    const label=el('span',li,null,ctx.names[s]); el('small',label,null,colors[color]);
    el('strong',li,null,`${tokens.filter(p=>p===56).length}/4 home`);
  });
  const rules=el('section',side,'ludo-rules'); el('h4',rules,null,'How to play');
  el('p',rules,null,'Roll a six to bring a piece out onto its arrow square or move a piece on the board six spaces. Every six grants another roll. If you have no legal moves, your turn ends automatically.');
  el('p',rules,null,'Follow the track clockwise. Pieces can share squares and pass one another. Landing on an opponent sends all their pieces on that square back to their yard, except on safe arrow and star squares.');
  el('p',rules,null,'After circling the board, enter your own color lane. Reach the center by exact count; pieces that arrive stay there. The first player to bring all four pieces home wins.');
  if (rolling) settleAfter(root,ctx,deadline,()=>{
    frame.inert=false;
    roll.disabled=!canRoll;
    for (const btn of pieceButtons) btn.disabled=!ctx.canAct;
    heading.textContent=turnLabel;
    note.textContent=result;
  });
}
