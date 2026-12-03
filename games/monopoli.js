import { bindPieceDrag, motionAllowed } from './drag.js';

const screens = new WeakMap();
const letters = 'ABCD';
const codes = { Groves: 'kebun', Market: 'pasar', Shipyard: 'galangan', Workshops: 'sanggar', Coast: 'pesisir' };
const symbols = { start: '⚑', card: '✉', fee: '◇', bonus: '✺' };
const pips = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const illustration = `<svg viewBox="0 0 300 118" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><circle cx="203" cy="27" r="16" fill="#e2aa67"/><path d="m26 83 39-20 17-26 20 10 22 30 35-21 21-28 10 13 20 8 23 29 24 5-7 5H30z" fill="#92a894"/><path d="m40 87 38-15 22-21 30 30 19 2 30-29 15 9 34 22 26 4z" fill="#517969"/><path d="M16 90q62-9 143 1t127-1m-222 8q34-3 64 0m47 6q43 3 78-2" fill="none" stroke="#79a59a" stroke-width="2" stroke-linecap="round"/><g transform="translate(131 71)"><path d="M0 22h30l-7 5H7z" fill="#784a39"/><path d="M15 20V-6L2 19z" fill="#b65e45"/><path d="m17-3 10 21-10 1z" fill="#f5d6aa"/></g><path d="m49 26 4-2 4 2m5-5 4-2 4 2" fill="none" stroke="#7b8777" stroke-width="1.5" stroke-linecap="round"/></svg>`;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function button(text, fn, cls = '') {
  const n = el('button', cls, text);
  n.type = 'button';
  n.addEventListener('click', fn);
  return n;
}
function coordinates(i) {
  if (i <= 4) return [0, 4 - i];
  if (i <= 8) return [i - 4, 0];
  if (i <= 12) return [4, i - 8];
  return [16 - i, 4];
}
function tokenPoint(i, seat) {
  const [x, y] = coordinates(i);
  return { left: `${(x + .19 + .21 * seat) * 20}%`, top: `${(y + .855) * 20}%` };
}
function marker(seat) { return el('span', `mn-pin mn-seat-${seat}`, letters[seat]); }
function die(value, animate) {
  const n = el('span', `mn-die${animate ? ' mn-tumble' : ''}`);
  n.setAttribute('aria-label', `Die roll: ${value}`);
  for (let i = 1; i <= 9; i++) n.append(el('i', pips[value].includes(i) ? 'mn-pip' : ''));
  return n;
}
function card(label) {
  const box = el('section', 'mn-panel');
  box.append(el('h3', 'mn-tag', label));
  return box;
}

export function render(root, s, ctx) {
  const renderKey = ctx.renderKey ?? root;
  const last = screens.get(renderKey);
  const selected = last && last.moves === s.moves ? last.selected : (s.roll ? s.players[s.roll.seat].pos : 0);
  const memory = { moves: s.moves, selected };
  screens.set(renderKey, memory);
  const animate = s.moves > 0 && (!last || last.moves !== s.moves);
  const moveTokens = animate && motionAllowed();
  const acting = ctx.canAct && ctx.seat === s.turn && s.winner === null;
  const name = i => ctx.names[i] ?? s.players[i].name;
  const send = type => ctx.send({ type });
  const roll = acting && s.phase === 'roll' ? button('Roll dice', () => send('roll'), 'mn-primary') : null;
  const shell = el('section', 'mn-game');
  const map = el('div', 'mn-map');
  map.setAttribute('aria-label', 'Trading board with 16 squares. Select a square for details.');
  const center = el('div', 'mn-center');
  const art = el('div', 'mn-art');
  art.innerHTML = illustration;
  center.append(el('span', 'mn-kicker', 'TRADE ATLAS  /  01'), art, el('strong', 'mn-brand', 'Island Trade'), el('span', 'mn-subtitle', 'A merchant voyage'), el('span', 'mn-round', `Round ${s.round} / ${s.rounds}`));
  map.append(center);

  const inspector = card('Square details');
  const detail = el('div', 'mn-detail');
  detail.setAttribute('aria-live', 'polite');
  inspector.append(detail);
  const tiles = [];
  function inspect(i) {
    tiles[memory.selected]?.setAttribute('aria-pressed', 'false');
    memory.selected = i;
    tiles[i].setAttribute('aria-pressed', 'true');
    const t = s.board[i];
    detail.replaceChildren(el('strong', '', `${String(i + 1).padStart(2, '0')} · ${t.name}`));
    if (t.type === 'lot') {
      const owner = s.owners[i];
      const pair = s.board.find((u, j) => j !== i && u.district === t.district);
      const double = owner !== null && s.owners[s.board.indexOf(pair)] === owner;
      detail.append(el('p', '', `${t.district} district · ${owner === null ? 'Unowned' : `Owned by ${name(owner)}`}`), el('p', '', `Price ${t.price} · Rent ${t.rent * (double ? 2 : 1)} coins${double ? ' (doubled)' : ''}.`), el('small', '', `Matching property: ${pair.name}.`));
    } else detail.append(el('p', '', t.text));
  }
  s.board.forEach((t, i) => {
    const n = button('', () => inspect(i), `mn-tile mn-${codes[t.district] ?? t.type}`);
    const [x, y] = coordinates(i);
    n.style.gridArea = `${y + 1} / ${x + 1}`;
    n.setAttribute('aria-label', `Square ${i + 1}, ${t.name}${t.type === 'lot' ? `, price ${t.price} coins` : ''}`);
    n.setAttribute('aria-pressed', 'false');
    const owner = s.owners[i];
    const head = el('span', 'mn-cell-head');
    head.append(el('span', '', String(i + 1).padStart(2, '0')));
    if (owner !== null) head.append(el('b', `mn-owner mn-seat-${owner}`, letters[owner]));
    else if (t.type !== 'lot') head.append(el('b', '', symbols[t.type]));
    n.append(head, el('span', 'mn-place', t.name));
    if (t.type === 'lot') n.append(el('span', 'mn-cost', `${t.price} k`));
    tiles.push(n); map.append(n);
  });
  inspect(selected);
  s.players.forEach((p, seat) => {
    const sailing = moveTokens && s.roll.seat === seat;
    if (p.out && !sailing) return;
    const token = marker(seat);
    token.classList.add('mn-piece');
    token.setAttribute('aria-label', `${name(seat)}: ${s.board[p.pos].name}`);
    Object.assign(token.style, tokenPoint(p.pos, seat));
    map.append(token);
    if (roll && seat === s.turn) {
      bindPieceDrag(token, {
        target: hit => roll.contains(hit) ? roll : null,
        drop: () => roll.click()
      });
    }
    if (sailing) {
      const path = Array.from({ length: s.roll.steps + 1 }, (_, k) => tokenPoint((s.roll.from + k) % s.board.length, seat));
      const voyage = token.animate(path, { duration: 150 * s.roll.steps, easing: 'ease-in-out', fill: 'backwards' });
      if (p.out) voyage.onfinish = () => token.remove();
    }
  });

  const controls = card(s.winner !== null ? 'Voyage results' : `Round ${s.round} · Player ${letters[s.turn]}`);
  controls.classList.add('mn-controls');
  const heading = el('div', 'mn-turnline');
  if (s.roll) heading.append(die(s.roll.steps, animate));
  const title = s.winner !== null ? (s.winner === -1 ? 'Draw' : `${name(s.winner)} wins!`) : (acting ? 'Your turn' : `${name(s.turn)} to play`);
  heading.append(el('strong', '', title));
  controls.append(heading);
  const row = el('div', 'mn-actions');
  const active = s.players[s.turn];
  if (s.winner !== null) controls.append(el('p', '', s.log.at(-1)));
  else if (s.phase === 'roll') {
    controls.append(el('p', '', acting ? 'Drag your token onto Roll dice or press the button. You can also make an offer before you sail.' : 'Waiting for the current merchant to roll.'));
    if (roll) row.append(roll);
  } else if (s.phase === 'buy') {
    const t = s.board[active.pos];
    controls.append(el('p', '', `${t.name} is unowned. Price: ${t.price} coins. Base rent: ${t.rent}. ${acting ? 'Your' : name(s.turn) + '’s'} cash: ${active.cash}.`));
    if (acting) row.append(button(`Buy · ${t.price} coins`, () => send('buy'), 'mn-primary'), button('Pass', () => send('pass'), 'mn-secondary'));
  } else if (s.phase === 'offer') {
    const o = s.offer;
    controls.append(el('p', '', `${name(o.buyer)} offered ${o.price} coins for ${s.board[o.index].name}, owned by ${name(s.turn)}.`));
    if (acting) row.append(button('Accept offer', () => send('accept'), 'mn-primary'), button('Decline', () => send('decline'), 'mn-secondary'));
  }
  controls.append(row);
  if (acting && s.phase === 'roll' && !s.usedOffer && active.cash > 0 && s.owners.some(o => o !== null && o !== s.turn)) {
    const trade = el('details', 'mn-trade');
    trade.append(el('summary', '', 'Make an offer on a property'));
    const form = el('form', 'mn-form');
    const property = el('select');
    s.owners.forEach((o, i) => {
      if (o === null || o === s.turn) return;
      const opt = el('option', '', `${s.board[i].name} · ${name(o)}`);
      opt.value = String(i); property.append(opt);
    });
    const propertyLabel = el('label', '', 'Property'); propertyLabel.append(property);
    const amount = el('input');
    Object.assign(amount, { type: 'number', min: '1', max: String(active.cash), required: true, step: '1', value: String(Math.min(s.board[Number(property.value)].price, active.cash)) });
    const amountLabel = el('label', '', `Offer amount (cash: ${active.cash})`); amountLabel.append(amount);
    const submit = el('button', 'mn-secondary', 'Send offer'); submit.type = 'submit';
    form.addEventListener('submit', e => { e.preventDefault(); ctx.send({ type: 'offer', index: Number(property.value), price: amount.valueAsNumber }); });
    form.append(propertyLabel, amountLabel, submit); trade.append(form); controls.append(trade);
  }
  const accounts = card('Merchant accounts');
  s.players.forEach((p, i) => {
    const line = el('div', 'mn-account');
    const who = el('span', 'mn-who'); who.append(el('b', '', name(i)), el('small', '', p.out ? 'Bankrupt' : `Properties: ${s.owners.filter(o => o === i).length} · Net worth: ${s.wealth[i]}`));
    line.append(marker(i), who, el('strong', '', `${p.cash} k`));
    accounts.append(line);
  });
  const guide = el('details', 'mn-guide');
  guide.append(el('summary', '', 'How to play and win'));
  const list = el('ol');
  for (const text of [
    'Start with 170 coins. Roll one die and follow the numbered squares. Pass or land on the Pier to collect 28 coins.',
    'When you land on an unowned property, buy it or pass. Pay rent automatically when you land on another merchant’s property. Own both properties in a district to double their rent.',
    'Before rolling, you can make one offer on another merchant’s property. The owner can accept or decline. Select a square to check its price and matching property.',
    'If you cannot pay a bill in full, you pay your remaining cash, lose all your properties, and go bankrupt. The last merchant standing wins immediately.',
    `After ${s.rounds} rounds, the highest net worth wins: cash plus the original prices of your properties. Equal top totals are a draw.`,
  ]) list.append(el('li', '', text));
  guide.append(list);
  const journal = card('Harbor journal');
  const history = el('ol', 'mn-log');
  s.log.slice().reverse().forEach(message => history.append(el('li', '', message)));
  journal.append(history);
  const aside = el('div', 'mn-sidebar'); aside.append(controls, inspector, accounts);
  const below = el('div', 'mn-below'); below.append(guide, journal);
  shell.append(map, aside, below); root.append(shell);
}
