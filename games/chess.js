const letters = 'abcdefgh';
const symbols = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const titles = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function render(root, state, ctx) {
  const wrap = el('section', 'chess-layout');
  const panel = el('div', 'chess-panel');
  const caption = el('div', 'chess-caption');
  const status = state.winner === -1 ? `Draw · ${state.reason}` : state.winner !== null ? `${state.reason} · ${ctx.names[state.winner]} wins` : `${state.check ? 'Check! · ' : ''}${state.turn === 0 ? 'White' : 'Black'} to move`;
  caption.append(el('strong', '', status), el('span', '', ctx.seat === 0 ? 'You: White' : ctx.seat === 1 ? 'You: Black' : 'Spectator'));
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
  let selected = null;
  let promotions = [];
  const targets = new Map();
  const legal = ctx.canAct ? state.legal : [];
  function send(move) { ctx.send({ type: 'move', ...move }); }
  function paint() {
    const moves = legal.filter(m => m.from === selected);
    hint.textContent = promotions.length ? 'Choose a piece to promote your pawn to.' : selected ? `Choose where to move the ${titles[state.pieces[selected][1]].toLowerCase()} on ${selected}.` : state.winner !== null ? status : ctx.canAct ? 'Select a piece to see legal moves.' : 'Waiting for the other player to move.';
    for (const [sq, btn] of targets) {
      const target = moves.some(m => m.to === sq);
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
    btn.dataset.description = piece ? `${piece[0] === 'w' ? 'White' : 'Black'} ${titles[piece[1]].toLowerCase()}` : 'empty';
    if (piece) btn.append(el('span', `chess-piece chess-${piece[0]}`, symbols[piece[1]]));
    if (sq === state.last?.from || sq === state.last?.to) btn.classList.add('chess-last');
    if (piece === (state.turn === 0 ? 'wk' : 'bk') && state.check) btn.classList.add('chess-check');
    if (!col) btn.append(el('small', 'chess-rank', rank));
    if (row === 7) btn.append(el('small', 'chess-file', file));
    btn.onclick = () => {
      if (!legal.length) return;
      const matching = legal.filter(m => m.from === selected && m.to === sq);
      if (matching.length === 1) return send(matching[0]);
      promotions = matching;
      if (!matching.length) selected = selected !== sq && legal.some(m => m.from === sq) ? sq : null;
      paint();
    };
    board.append(btn); targets.set(sq, btn);
  }
  paint();
}
