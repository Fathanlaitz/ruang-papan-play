import { SIZE, CENTER, coordinate, bonus, value } from './scrabble-tiles.js';
import { bindPieceDrag } from './drag.js';

const labels = { d:'2× letter', t:'3× letter', D:'2× word', T:'3× word' };
const marks = { d:'DL', t:'TL', D:'DW', T:'TW' };
const tone = { d:'dl', t:'tl', D:'dw', T:'tw' };
const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};
function button(text, action, cls='') {
  const b = node('button',cls,text); b.type = 'button'; b.addEventListener('click',action); return b;
}
function tile(face) {
  const t = node('span','sw-letter');
  t.append(node('b','',face === '?' ? '◇' : face.toUpperCase()), node('small','',String(value(face))));
  return t;
}
const describe = face => face === '?' ? 'Blank tile, zero points' : `${face.toUpperCase()}, ${face === face.toLowerCase() ? 'blank tile, ' : ''}${value(face)} points`;
function entryText(e) {
  if (e.type==='pass') return 'Passed';
  if (e.type==='exchange') return `Exchanged ${e.count} tiles`;
  return `${e.words.join(' · ')} (+${e.points})`;
}
// Keep unsent choices across presence updates and server-side validation errors.
let previous;
export function render(root, state, ctx) {
  const { seat, names, send } = ctx, active = ctx.canAct && state.winner === null && state.turn === seat;
  const { board, rack } = state;
  const key = JSON.stringify([seat, names, state.ply, rack, state.lastCells]);
  if (!previous || previous.match !== ctx.renderKey || previous.key !== key) previous = { match: ctx.renderKey, key, drafts: new Map(), selected: null, target: null, blank: '', mode: 'play', swap: new Set(), cursor: CENTER, zoom: false };
  const d = previous;
  const main = node('section','sw-game'); main.setAttribute('aria-label','Scrabble');
  const meta = node('div','sw-meta');
  meta.append(node('strong','','English dictionary · ENABLE'),node('span','',`Bag: ${state.bagCount} tiles`));
  const score = node('ul','sw-scores');
  state.scores.forEach((n,i) => {
    const s = node('li', i === state.turn && state.winner === null ? 'sw-turn' : '');
    s.append(node('span','',`${names[i]}${i===seat && ctx.mode!=='local'?' (You)':''}`),node('strong','',String(n)));
    if (state.winner !== null) { const a = state.adjustments[i]; s.append(node('small','',`Rack ${a >= 0 ? '+' : ''}${a}`)); }
    score.append(s);
  });
  main.append(meta,score);
  const area = node('div','sw-layout'), playArea = node('div','sw-surface'), side = node('div','sw-side');
  area.append(playArea,side); main.append(area); root.append(main);
  const nav = node('div','sw-nav');
  nav.append(node('strong','','Word board'));
  const viewport = node('div','sw-viewport');
  const zoom = button('',() => { d.zoom = !d.zoom; sizeBoard(); if (d.zoom) cells[d.cursor].scrollIntoView({block:'nearest',inline:'nearest'}); },'sw-small');
  function sizeBoard() { viewport.classList.toggle('sw-zoom',d.zoom); zoom.textContent = d.zoom ? 'Fit board' : 'Zoom in'; zoom.setAttribute('aria-pressed',String(d.zoom)); }
  sizeBoard(); nav.append(zoom); playArea.append(nav,viewport);
  const grid = node('table','sw-board'); grid.setAttribute('aria-label','Word board. Use arrow keys to move and Enter to select a square.');
  viewport.append(grid);
  const head = grid.createTHead().insertRow(); head.append(node('td'));
  for (let c=0;c<SIZE;c++) { const h=node('th','',String.fromCharCode(65+c)); h.scope='col'; head.append(h); }
  const body = grid.createTBody(), cells = [], rackButtons = [];
  const legend = node('div','sw-legend');
  for (const k of ['d','t','D','T']) { const l = node('span',''); l.append(node('i',`sw-${tone[k]}`,marks[k]),document.createTextNode(labels[k])); legend.append(l); }
  playArea.append(legend);
  const moveFocus = (i, focus=false) => { if (cells[d.cursor]) cells[d.cursor].tabIndex=-1; d.cursor=i; cells[i].tabIndex=0; if (focus) cells[i].focus(); };
  for (let r=0;r<SIZE;r++) {
    const tr=body.insertRow(), h=node('th','',String(r+1)); h.scope='row'; tr.append(h);
    for (let c=0;c<SIZE;c++) {
      const i = r*SIZE+c, cell = button('',() => clickCell(i),'sw-cell');
      cell.tabIndex = i===d.cursor ? 0 : -1;
      cell.dataset.cell = i;
      cell.addEventListener('focus',() => moveFocus(i));
      cell.addEventListener('keydown',e => {
        const dest = { ArrowRight: r*SIZE+Math.min(14,c+1), ArrowLeft: r*SIZE+Math.max(0,c-1), ArrowDown: Math.min(14,r+1)*SIZE+c, ArrowUp: Math.max(0,r-1)*SIZE+c, Home:e.ctrlKey ? 0 : r*SIZE, End:e.ctrlKey ? 224 : r*SIZE+14 }[e.key];
        if (dest !== undefined) { e.preventDefault(); moveFocus(dest,true); }
      });
      cells.push(cell); tr.insertCell().append(cell);
    }
  }
  const status = node('p','sw-status'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
  const hand = node('div','sw-hand'), rackTitle = node('h3','',ctx.mode==='local'?`${names[seat]}’s rack`:'Your rack');
  side.append(rackTitle,hand,status);
  side.append(node('p','sw-drag-hint','Drag or select tiles to place them. Drag unplayed tiles to another square or back to the rack.'));
  rack.forEach((face,i) => {
    const b=button('',()=>pickTile(i),'sw-rack-tile'), faceEl=tile(face); b.append(faceEl);
    b.setAttribute('aria-label',`Tile ${i+1}: ${describe(face)}`); hand.append(b); rackButtons.push(b);
    bindPieceDrag(b, {
      visual: faceEl,
      enabled: () => playing() && !b.disabled,
      target: hit => !b.disabled && playing() ? emptyCell(hit) : null,
      drop: cell => {
        const dest = Number(cell.dataset.cell);
        if (b.disabled || !playing() || !isEmpty(dest)) return;
        if (d.selected !== i) {
          resetSelection();
          d.selected = i;
        }
        place(dest, true);
      },
    });
  });
  const blankField=node('label','sw-field','Letter for blank tile '), select=node('select');
  const placeholder=node('option','','Choose a letter'); placeholder.value=''; select.append(placeholder);
  for (let c=65;c<=90;c++) { const o=node('option','',String.fromCharCode(c)); select.append(o); }
  select.addEventListener('change',()=>{ d.blank=select.value; if (d.target!==null && d.blank) place(d.target); else refresh(); });
  blankField.append(select); side.append(blankField);
  const actions = node('div','sw-actions'); side.append(actions);
  const submit=button('Play word',()=>send({type:'play',tiles:[...d.drafts].map(([cell,t])=>({cell,index:t.index,...(t.letter?{letter:t.letter}:{})}))}),'sw-primary');
  const clear=button('Recall all',()=>{ const altered=[...d.drafts.keys()]; d.drafts.clear(); resetSelection(); refresh(altered); });
  const swap=button('Exchange tiles',()=>{ d.mode='exchange'; resetSelection(); d.swap.clear(); refresh(); });
  const pass=button('Pass turn',()=>{ d.mode='pass'; resetSelection(); refresh(); });
  const yes=button('',()=>send(d.mode==='exchange' ? {type:'exchange',indices:[...d.swap]} : {type:'pass'}),'sw-primary');
  const no=button('Cancel',()=>{ d.mode='play'; d.swap.clear(); refresh(); });
  actions.append(submit,clear,swap,pass,yes,no);
  const rules=node('details','sw-details'); rules.append(node('summary','','How to play'));
  const list=node('ol');
  [ 'Select a tile and then a square, or the other way around. Select an unplayed tile on the board to recall it. A blank (◇) can represent any letter and is worth zero points.',
    'The first word must cross the star at H8. After that, connect words to tiles already on the board. Place tiles in one row or column without gaps. Every word formed, including crosswords, must be at least two letters long and appear in the ENABLE English dictionary.',
    'DL and TL multiply the letter score; DW and TW multiply the word score. Bonuses apply only when a square is first covered. Each crossword scores separately. Play seven tiles at once for a 50-point bonus.',
    'Exchanging tiles or passing ends your turn. You can exchange tiles only if at least seven tiles remain in the bag.',
    'The game ends when the bag is empty and a player uses their last tile, or after six scoreless turns. Each player subtracts the value of their remaining tiles. The player who emptied their rack also receives the points deducted from their opponents. The highest score wins; equal top scores are a draw.'
  ].forEach(t=>list.append(node('li','',t))); rules.append(list); side.append(rules);
  if (state.history.length) {
    const details=node('details','sw-details'); details.open=true; details.append(node('summary','','Recent turns'));
    const log=node('ol','sw-history'); state.history.forEach(e=>{ const li=node('li'); li.append(node('b','',names[e.seat]),document.createTextNode(` · ${entryText(e)}`)); log.append(li); });
    details.append(log); side.append(details);
  }
  if (state.scoreless && state.winner===null) side.append(node('small','sw-note',`Scoreless turns: ${state.scoreless}/6`));
  const playing = () => active && d.mode === 'play';
  const isEmpty = i => !board[i] && !d.drafts.has(i);
  function emptyCell(hit) {
    const cell = hit?.closest('.sw-cell');
    const i = Number(cell?.dataset.cell);
    return cell && cells[i] === cell && isEmpty(i) ? cell : null;
  }
  function recall(i) {
    d.drafts.delete(i);
    resetSelection();
    refresh([i]);
  }
  function resetSelection() { d.selected=null; d.blank=''; if (d.target !== null) { const old=d.target; d.target=null; paint(old); } }
  function clickCell(i) {
    if (!active || d.mode!=='play') return;
    if (board[i]) { status.textContent=`${coordinate(i)} is occupied: ${describe(board[i])}.`; return; }
    if (d.drafts.has(i)) return recall(i);
    if (d.selected!==null) { place(i); return; }
    const old=d.target; d.target=old===i ? null : i; refresh([old,i]);
  }
  function pickTile(index) {
    if (!active) return;
    if (d.mode==='exchange') { if (d.swap.has(index)) d.swap.delete(index); else d.swap.add(index); refresh(); return; }
    if (d.mode!=='play') return;
    d.selected=d.selected===index?null:index; d.blank='';
    if (d.target!==null && d.selected!==null) place(d.target); else refresh();
  }
  function place(i, byDrag = false) {
    if (rack[d.selected]==='?' && !d.blank) { const old=d.target; d.target=i; refresh([old,i]); select.focus(); return; }
    d.drafts.set(i,{ index:d.selected, letter:rack[d.selected]==='?' ? d.blank : '' });
    resetSelection(); refresh([i], byDrag ? null : i);
  }
  function paint(i, animate = false) {
    if (i===null) return;
    const cell=cells[i], t=d.drafts.get(i), face=t ? (t.letter?t.letter.toLowerCase():rack[t.index]) : board[i], b=bonus(i);
    cell.className=`sw-cell${tone[b]?' sw-'+tone[b]:''}${d.target===i?' sw-target':''}${t?' sw-draft':''}${face?' sw-filled':''}${state.lastCells.includes(i)?' sw-latest':''}`;
    if (face) {
      const faceEl = tile(face);
      if (t) {
        if (animate) faceEl.classList.add('sw-tile-land');
        if (active) bindPieceDrag(faceEl, {
          enabled: () => playing() && d.drafts.get(i) === t,
          target: hit => playing() && d.drafts.get(i) === t
            ? (hit?.closest('.sw-hand') === hand ? rackButtons[t.index] : emptyCell(hit)) : null,
          drop: target => {
            if (!playing() || d.drafts.get(i) !== t) return;
            if (target === rackButtons[t.index]) return recall(i);
            const dest = Number(target.dataset.cell);
            if (!isEmpty(dest)) return;
            d.drafts.delete(i);
            d.drafts.set(dest,t);
            resetSelection();
            refresh([i,dest]);
          },
        });
      }
      cell.replaceChildren(faceEl);
    } else {
      cell.textContent = i===CENTER ? '★' : (marks[b]??'');
    }
    cell.setAttribute('aria-label',`${coordinate(i)}: ${face?describe(face):i===CENTER?'star, 2× word':labels[b]??'empty'}${t?', unplayed, select to recall':''}${d.target===i?', square selected':''}`);
  }
  function refresh(changed=[], animate=null) {
    for (const i of changed) paint(i, i===animate);
    rackButtons.forEach((b,i)=>{
      const used=d.mode==='play' && [...d.drafts.values()].some(t=>t.index===i);
      b.disabled=!active || used || d.mode==='pass'; b.classList.toggle('sw-used',used);
      b.setAttribute('aria-pressed',String(d.mode==='exchange'?d.swap.has(i):d.selected===i));
      b.classList.toggle('sw-draggable', !b.disabled && d.mode==='play');
    });
    blankField.hidden= !active || d.mode!=='play' || d.selected===null || rack[d.selected]!=='?'; select.value=d.blank;
    const playing=d.mode==='play';
    submit.hidden=clear.hidden=swap.hidden=pass.hidden=!active || !playing;
    yes.hidden=no.hidden=!active || playing;
    submit.disabled=clear.disabled=!d.drafts.size;
    submit.textContent=d.drafts.size?`Play word (${d.drafts.size})`:'Play word';
    swap.disabled=state.bagCount<7; swap.title=swap.disabled?'At least seven tiles must remain in the bag':'';
    yes.textContent=d.mode==='pass'?'Yes, pass':`Exchange ${d.swap.size} tiles`; yes.disabled=d.mode==='exchange' && !d.swap.size;
    grid.classList.toggle('sw-playing',active && playing);
    status.textContent = state.winner!==null ? state.reason : !active ? `Waiting for ${names[state.turn]}.` : d.mode==='pass' ? 'Pass this turn without scoring?' : d.mode==='exchange' ? 'Select the tiles to exchange. Exchanging uses your turn.' : !blankField.hidden && !d.blank ? 'Choose a letter for the blank tile.' : d.target!==null ? `Square ${coordinate(d.target)} selected. Choose a tile from your rack.` : d.selected!==null ? 'Choose an empty square on the board.' : d.drafts.size ? `${d.drafts.size} tiles placed. Keep building or play your word.` : !board[CENTER] ? 'Start an English word across the star at H8.' : 'Select a tile and connect your word to the board.';
  }
  cells.forEach((_,i)=>paint(i)); refresh();
}
