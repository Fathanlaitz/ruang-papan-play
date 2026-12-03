import { bindPieceDrag, motionAllowed } from './drag.js';

const letters = 'abcdefgh';
const symbols = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const titles = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
let previous;
let draggedMove;

export function render(root, state, ctx) {
  const wrap = el('section', 'chess-layout');
  const panel = el('div', 'chess-panel');
  const caption = el('div', 'chess-caption');
  const status = state.winner === -1 ? `Draw · ${state.reason}` : state.winner !== null ? `${state.reason} · ${ctx.names[state.winner]} wins` : `${state.check ? 'Check! · ' : ''}${state.turn === 0 ? 'White' : 'Black'} to move`;
  const color = ctx.seat === 0 ? 'White' : 'Black';
  caption.append(el('strong', '', status), el('span', '', ctx.mode === 'local' ? `${ctx.names[ctx.seat]}: ${color}` : `You: ${color}`));
  const board = el('div', 'chess-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Chessboard');
  panel.append(caption, board);
  const side = el('aside', 'chess-notes');
  const hint = el('p', 'chess-hint');
  hint.setAttribute('aria-live', 'polite');
  const choices = el('div', 'chess-choices');
  const history = el('ol', 'chess-history');
  for (let i = 0; i < state.moves.length; i += 2) history.append(el('li', '', state.moves.slice(i, i + 2).join('   ·   ')));
  side.append(el('h3', '', 'Your move'), hint, choices, el('h3', '', 'Move history'), state.moves.length ? history : el('p', '', 'No moves yet.'));
  wrap.append(panel, side);
  root.append(wrap);
  history.scrollTop = history.scrollHeight;
  const ply = state.moves.length;
  const last = state.last;
  const sameMatch = previous && previous.key === ctx.renderKey && previous.seat === ctx.seat;
  const advanced = sameMatch && previous.ply === ply - 1;
  const alreadyDragged = draggedMove?.ply === ply && last
    && draggedMove.from === last.from && draggedMove.to === last.to;
  const animate = advanced && !alreadyDragged && motionAllowed();
  if (!sameMatch || previous.ply !== ply) draggedMove = null;
  previous = { key: ctx.renderKey, ply, seat: ctx.seat };
  let selected = null;
  let promotions = [];
  const targets = new Map();
  const legal = new Map();
  if (ctx.canAct) for (const move of state.legal) {
    if (!legal.has(move.from)) legal.set(move.from, new Map());
    const byTarget = legal.get(move.from);
    if (!byTarget.has(move.to)) byTarget.set(move.to, []);
    byTarget.get(move.to).push(move);
  }
  let dragged = false;
  function send(move) {
    draggedMove = dragged ? { ply: ply + 1, from: move.from, to: move.to } : null;
    ctx.send({ type: 'move', ...move });
  }
  function moveTo(matching, byDrag = false) {
    dragged = byDrag;
    if (matching.length === 1) return send(matching[0]);
    promotions = matching;
    paint();
  }
  function paint() {
    const moves = legal.get(selected);
    hint.textContent = promotions.length ? 'Choose a piece to promote your pawn to.' : selected ? `Choose where to move the ${titles[state.pieces[selected][1]].toLowerCase()} on ${selected}.` : state.winner !== null ? status : ctx.canAct ? 'Drag a piece, or select a piece and then a legal square.' : 'Waiting for the other player to move.';
    for (const [sq, btn] of targets) {
      const target = moves?.has(sq) ?? false;
      btn.classList.toggle('chess-target', target);
      btn.classList.toggle('chess-selected', selected === sq);
      btn.setAttribute('aria-pressed', String(selected === sq));
      btn.setAttribute('aria-label', `${sq}, ${btn.dataset.description}${target ? ', legal move' : ''}`);
    }
    choices.replaceChildren();
    for (const move of promotions) {
      const b = el('button', '', titles[move.promotion]);
      b.type = 'button'; b.onclick = () => send(move); choices.append(b);
    }
    if (promotions.length) choices.firstChild.focus();
  }
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const file = letters[ctx.seat === 1 ? 7 - col : col];
    const rank = ctx.seat === 1 ? row + 1 : 8 - row;
    const sq = file + rank, piece = state.pieces[sq];
    const btn = el('button', `chess-cell ${(col + row) % 2 ? 'chess-dark' : 'chess-light'}`);
    btn.type = 'button';
    btn.dataset.square = sq;
    btn.dataset.description = piece ? `${piece[0] === 'w' ? 'White' : 'Black'} ${titles[piece[1]].toLowerCase()}` : 'empty';
    if (piece) {
      const face = el('span', `chess-piece chess-${piece[0]}`, symbols[piece[1]]);
      btn.append(face);
      if (animate && sq === last?.to) {
        const dir = ctx.seat === 1 ? -1 : 1;
        face.style.setProperty('--chess-dx', `${dir * (letters.indexOf(last.from[0]) - letters.indexOf(sq[0])) * 12.5}cqw`);
        face.style.setProperty('--chess-dy', `${dir * (Number(sq[1]) - Number(last.from[1])) * 12.5}cqw`);
        face.classList.add('chess-travel');
      }
      const byTarget = legal.get(sq);
      if (byTarget) {
        btn.classList.add('chess-draggable');
        bindPieceDrag(btn, {
          visual: face,
          start: () => { selected = sq; promotions = []; paint(); },
          target: hit => {
            const cell = hit?.closest('.chess-cell');
            return cell && targets.get(cell.dataset.square) === cell && byTarget.has(cell.dataset.square) ? cell : null;
          },
          drop: cell => moveTo(byTarget.get(cell.dataset.square), true),
        });
      }
    }
    if (sq === state.last?.from || sq === state.last?.to) btn.classList.add('chess-last');
    if (piece === (state.turn === 0 ? 'wk' : 'bk') && state.check) btn.classList.add('chess-check');
    if (!col) btn.append(el('small', 'chess-rank', rank));
    if (row === 7) btn.append(el('small', 'chess-file', file));
    btn.onclick = () => {
      if (!legal.size) return;
      const matching = legal.get(selected)?.get(sq);
      if (matching) return moveTo(matching);
      promotions = [];
      selected = selected !== sq && legal.has(sq) ? sq : null;
      paint();
    };
    board.append(btn); targets.set(sq, btn);
  }
  paint();
}
