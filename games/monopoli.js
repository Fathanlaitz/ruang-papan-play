import { drawDie, ROLL_MS } from './dice.js';
import { bindPieceDrag, motionAllowed } from './drag.js';

const screens = new WeakMap();
const iconTemplates = new Map();
const letters = 'ABCD';
const tokenNames = ['Top Hat', 'Race Car', 'Ship', 'Dog'];
const deckNames = { chance: 'Chance', chest: 'Community Chest' };
const shorter = {
  'Mediterranean Avenue': 'Mediterranean Ave.',
  'Connecticut Avenue': 'Connecticut Ave.',
  'North Carolina Avenue': 'N. Carolina Ave.',
  'Pennsylvania Avenue': 'Pennsylvania Ave.',
  'Pennsylvania Railroad': 'Penn. Railroad',
};
const icons = {
  go: '<path d="M3 12h17m-7-6 7 6-7 6"/>',
  jail: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 3v18m4-18v18m4-18v18M4 7h16M4 17h16"/>',
  parking: '<path d="m5 11 2-5h10l2 5m-15 0h16l1 2v5H3v-5zM5 18v2m14-2v2M7 14h1m8 0h1"/>',
  'go-jail': '<path d="M12 3 21 7l-2 9q-2 3-7 5-5-2-7-5L3 7zM12 8l1 2 2 .5-1.5 1.5.5 2-2-1-2 1 .5-2L9 10.5l2-.5z"/>',
  railroad: '<path d="M3 15V8h9v7m0-5h5l3 5H3m11-5V6h3v4M2 19h20m-14-4a2 2 0 1 0 0 4 2 2 0 1 0 0-4m8 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4"/>',
  electric: '<path d="m13 2-7 11h5l-1 9 8-12h-5z"/>',
  water: '<path d="M12 3c-1 5-6 8-6 12a6 6 0 0 0 12 0c0-4-5-7-6-12zM9 16c0 1.5 1 2.5 2 3"/>',
  tax: '<path d="M7 3h10l4 6-9 12L3 9zM3 9h18m-14 0 5 12 5-12-5-6z"/>',
  chance: '<path d="M7 7a5 5 0 0 1 10 0c0 3-5 4-5 7m0 4v1"/>',
  chest: '<path d="M3 9c0-4 3-6 6-6h6c3 0 6 2 6 6v10H3zM3 9h18M6 4v15m12-15v15m-8-9v4h4v-4"/>',
  0: '<path d="M7 15l1-10h8l1 10m-10-3h10M4 15h16l1 3c-4 3-14 3-18 0z"/>',
  1: '<path d="m4 13 4-5h6l4 5h2l1 4H3v-4zm4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4m8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4M8 13h10"/>',
  2: '<path d="M3 15h18l-3 5H7zm5 0V9h7v6m-3-6V4h4m-13 18h18"/>',
  3: '<path d="M8 13 5 9 3 11v5l3 1v4h3v-4h6v4h3v-7l3-4-2-1-2 3zm-5-2V7l4 2"/>',
};

const nbsp = '\u00a0';
const money = value => `$${value.toLocaleString('en-US')}`;
const colorLabel = group => group.replaceAll('-', ' ');
const interest = mortgage => Math.ceil(mortgage / 10);
const costOfLien = (s, indices) => indices.reduce((sum, i) => sum + (s.mortgaged[i] ? interest(s.board[i].mortgage) : 0), 0);
const principal = (s, indices) => indices.reduce((sum, i) => sum + (s.mortgaged[i] ? s.board[i].mortgage : 0), 0);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(key) {
  let svg = iconTemplates.get(key);
  if (!svg) {
    const template = document.createElement('template');
    template.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" class="mn-icon" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
    svg = template.content.firstElementChild;
    iconTemplates.set(key, svg);
  }
  return svg.cloneNode(true);
}

function button(text, click, style = 'secondary') {
  const node = el('button', `mn-${style}`, text);
  node.type = 'button';
  if (click) node.addEventListener('click', click);
  return node;
}

function panel(label, extra) {
  const box = el('section', `mn-panel ${extra ?? ''}`);
  box.append(el('h3', 'mn-label', label));
  return box;
}

function coords(i) {
  if (i <= 10) return [10 - i, 10];
  if (i <= 20) return [0, 20 - i];
  if (i <= 30) return [i - 20, 0];
  return [10, i - 30];
}

function marker(seat, piece = false) {
  const node = el('span', `mn-marker mn-seat-${seat}${piece ? ' mn-piece' : ''}`);
  if (piece) node.append(icon(seat));
  else node.textContent = letters[seat];
  return node;
}

function tokenPoint(i, seat) {
  const [x, y] = coords(i);
  const track = (index, slot) => {
    const corner = index === 0 || index === 10;
    const start = index === 0 ? 0 : index + .55;
    return `${(start + (corner ? 1.55 : 1) * slot) * 100 / 12.1}%`;
  };
  return { left: track(x, seat % 2 ? .65 : .35), top: track(y, seat >= 2 ? .72 : .42) };
}

function boardCenter() {
  const center = el('div', 'mn-center');
  const scene = el('img', 'mn-city');
  scene.src = new URL('./monopoli-city.svg', import.meta.url).href;
  scene.alt = '';
  const title = el('div', 'mn-title');
  title.append(el('span', 'mn-kicker', 'Atlantic City · U.S. Classic'), el('strong', 'mn-wordmark', 'MONOPOLY'));
  center.append(scene, title);
  for (const deck of ['chest', 'chance']) {
    const seal = el('div', `mn-deck mn-deck-${deck}`);
    seal.append(icon(deck), el('span', '', deckNames[deck]));
    center.append(seal);
  }
  return center;
}

function boardTile(s, i, inspect, name) {
  const t = s.board[i], owner = s.owners[i], level = s.buildings[i];
  const side = i % 10 === 0 ? 'corner' : i < 10 ? 'south' : i < 20 ? 'west' : i < 30 ? 'north' : 'east';
  const tile = button('', () => inspect(i), `tile mn-${side} mn-${t.type}${t.group ? ` mn-group-${t.group}` : ''}`);
  const [x, y] = coords(i);
  tile.style.gridArea = `${y + 1} / ${x + 1}`;
  tile.setAttribute('aria-label', `${t.name}${t.price ? `, ${money(t.price)}, ${owner === null ? 'unowned' : `owned by ${name(owner)}`}` : ''}${s.mortgaged[i] ? ', mortgaged' : ''}`);
  tile.setAttribute('aria-pressed', 'false');
  tile.title = t.name;
  const face = el('span', 'mn-tile-content');
  if (t.type === 'street') {
    const stripe = el('span', 'mn-stripe');
    if (level === 5) stripe.append(el('i', 'mn-hotel'));
    else for (let j = 0; j < level; j++) stripe.append(el('i', 'mn-house'));
    face.append(stripe);
  } else face.append(icon(t.type === 'utility' ? (i === 12 ? 'electric' : 'water') : t.type));
  const label = t.type === 'jail' ? 'Jail' : shorter[t.name] ?? t.name.replace(/ Avenue$/, ' Ave.');
  face.append(el('span', 'mn-place', label));
  if (t.type === 'jail') face.append(el('span', 'mn-price', 'Just visiting'));
  else if (i === 0) face.append(el('span', 'mn-price', 'Collect $200'));
  else if (t.price || t.amount) face.append(el('span', 'mn-price', money(t.price ?? t.amount)));
  tile.append(face);
  if (owner !== null) tile.append(el('span', `mn-owner mn-seat-${owner}`, s.mortgaged[i] ? `${letters[owner]}·M` : letters[owner]));
  return tile;
}

function rentTable(s, index) {
  const tile = s.board[index], level = s.buildings[index];
  let entries;
  if (tile.type === 'street') entries = [
    ['Bare deed', money(tile.rent[0])], ['Complete color set', money(2 * tile.rent[0])],
    ...tile.rent.slice(1).map((rent, i) => [i < 4 ? `${i + 1} ${i ? 'houses' : 'house'}` : 'Hotel', money(rent)]),
  ];
  else if (tile.type === 'railroad') entries = [25, 50, 100, 200].map((rent, i) => [`${i + 1} owned`, money(rent)]);
  else entries = [['One utility owned', '4× dice'], ['Both owned', '10× dice']];
  const list = el('dl', 'mn-rents');
  const owner = s.owners[index], matched = owner === null ? 0 : s.board.filter((t, i) => t.group === tile.group && s.owners[i] === owner).length;
  const groupSize = s.board.filter(t => t.group === tile.group).length;
  const active = tile.type !== 'street' ? matched - 1 : level ? level + 1 : matched === groupSize ? 1 : 0;
  entries.forEach(([title, value], i) => {
    const row = el('div', owner !== null && !s.mortgaged[index] && i === active ? 'mn-rent-active' : '');
    row.append(el('dt', '', title), el('dd', '', value));
    list.append(row);
  });
  return list;
}

function inspectDeed(detail, s, i, acting, name, send) {
  const title = s.board[i], owner = s.owners[i];
  detail.replaceChildren(el('strong', 'mn-deed-name', title.name));
  if (!title.group) {
    detail.append(el('p', '', title.text));
    return;
  }
  detail.dataset.group = title.group;
  detail.append(el('p', 'mn-muted', `${colorLabel(title.group)} · ${owner === null ? 'Unowned' : name(owner)}${s.mortgaged[i] ? ' · Mortgaged, no rent due' : ''}`));
  detail.append(el('p', '', `Price ${money(title.price)} · Mortgage ${money(title.mortgage)}${title.houseCost ? ` · Build ${money(title.houseCost)}` : ''}`));
  detail.append(rentTable(s, i));
  if (!acting || !s.manage[i].length) return;
  const row = el('div', 'mn-actions');
  const labels = {
    mortgage: `Mortgage +${money(title.mortgage)}`,
    unmortgage: `Lift mortgage ${money(title.mortgage + interest(title.mortgage))}`,
    build: `Build ${s.buildings[i] === 4 ? 'hotel' : 'house'} ${money(title.houseCost ?? 0)}`,
    'sell-building': `Sell ${s.buildings[i] === 5 ? 'hotel' : 'house'} +${money((title.houseCost ?? 0) / 2)}`,
    'clear-buildings': 'Sell all buildings in set',
  };
  for (const type of s.manage[i]) row.append(button(labels[type], () => send(type, { index: i })));
  detail.append(row);
}

function cashInput(label, available) {
  const wrapper = el('label', '', label);
  const input = el('input');
  Object.assign(input, { type: 'number', inputMode: 'numeric', min: '0', max: available, value: '0', required: true });
  wrapper.append(input);
  return [wrapper, input];
}

function tradeForm(s, name, send) {
  const deeds = s.tradable.flatMap((ok, i) => ok ? [i] : []);
  const others = s.players.flatMap((p, i) => i !== s.turn && !p.out ? [i] : []);
  if (!deeds.length || !others.length) return null;
  const box = el('details', 'mn-trade');
  box.append(el('summary', '', 'Propose a trade'));
  const form = el('form', 'mn-form');
  const partnerLabel = el('label', '', 'Trade with');
  const partner = el('select');
  for (const seat of others) {
    const option = el('option', '', name(seat));
    option.value = seat;
    partner.append(option);
  }
  partnerLabel.append(partner);
  const give = el('fieldset'), take = el('fieldset');
  const [giveLabel, giveCash] = cashInput('Cash you offer', s.players[s.turn].cash);
  const [takeLabel, takeCash] = cashInput('Cash you request', s.players[others[0]].cash);
  const redeemLabel = el('label', 'mn-checkbox');
  const redeem = el('input');
  redeem.type = 'checkbox';
  redeemLabel.append(redeem, 'Lift any incoming mortgages now (principal plus interest)');
  const terms = el('p', 'mn-muted');
  function setDeeds(group, legend, seat) {
    group.replaceChildren(el('legend', '', legend));
    for (const i of deeds) if (s.owners[i] === seat) {
      const option = el('label', 'mn-checkbox');
      const input = el('input');
      input.type = 'checkbox';
      input.value = i;
      option.append(input, `${s.board[i].name}${s.mortgaged[i] ? ' (mortgaged)' : ''}`);
      group.append(option);
    }
    if (group.children.length === 1) group.append(el('small', 'mn-muted', 'No eligible deeds.'));
  }
  const selected = group => Array.from(group.querySelectorAll('input:checked'), input => Number(input.value));
  function updateTerms() {
    const offered = selected(give), requested = selected(take);
    const ownCost = costOfLien(s, requested) + (redeem.checked ? principal(s, requested) : 0);
    const otherCost = costOfLien(s, offered);
    terms.textContent = ownCost || otherCost
      ? `Bank fees on receipt: you pay ${money(ownCost)}; ${name(Number(partner.value))} pays at least ${money(otherCost)}.`
      : 'A trade needs at least one deed. Deeds in sets with buildings cannot be traded.';
    submit.disabled = !offered.length && !requested.length;
  }
  function updatePartner() {
    const seat = Number(partner.value);
    takeCash.max = s.players[seat].cash;
    takeCash.value = '0';
    setDeeds(take, 'Deeds you request', seat);
    updateTerms();
  }
  const submit = button('Send trade offer', undefined, 'primary');
  submit.type = 'submit';
  setDeeds(give, 'Deeds you offer', s.turn);
  updatePartner();
  partner.addEventListener('change', updatePartner);
  form.addEventListener('change', updateTerms);
  form.addEventListener('submit', event => {
    event.preventDefault();
    send('offer', { to: Number(partner.value), give: selected(give), take: selected(take),
      giveCash: giveCash.valueAsNumber, takeCash: takeCash.valueAsNumber, redeem: redeem.checked });
  });
  form.append(partnerLabel, give, giveLabel, take, takeLabel, redeemLabel, terms, submit);
  box.append(form);
  return box;
}

function tradeResponse(s, controls, row, acting, name, send) {
  const { from, to, give, take, giveCash, takeCash, redeem } = s.offer;
  const describe = (indices, cash) => [...(cash ? [money(cash)] : []), ...indices.map(i => `${s.board[i].name}${s.mortgaged[i] ? ' (mortgaged)' : ''}`)].join(' + ') || 'nothing';
  controls.append(el('p', '', `${name(from)} offers ${describe(give, giveCash)} in exchange for ${describe(take, takeCash)}.`));
  const fee = costOfLien(s, give), proposerFee = costOfLien(s, take) + (redeem ? principal(s, take) : 0);
  if (fee || proposerFee) controls.append(el('p', 'mn-muted', `Bank fees: ${name(to)} pays ${money(fee)}; ${name(from)} pays ${money(proposerFee)}.`));
  if (!acting) return;
  row.append(button('Accept trade', () => send('accept'), 'primary'), button('Decline', () => send('decline')));
  const lift = principal(s, give);
  if (lift && s.players[to].cash + giveCash - takeCash >= lift + fee) {
    row.append(button(`Accept & lift mortgages · ${money(lift + fee)}`, () => send('accept', { redeem: true })));
  }
}

function auctionControls(s, controls, row, acting, name, send) {
  const { index, highest, bid } = s.auction, cash = s.players[s.turn].cash;
  controls.append(el('p', '', `${s.board[index].name} · ${highest === null ? 'Opening bid $1' : `${name(highest)} leads at ${money(bid)}`}.`));
  if (!acting) return;
  if (cash > bid) {
    const form = el('form', 'mn-bid');
    const label = el('label', '', 'Bid amount');
    const input = el('input');
    Object.assign(input, { type: 'number', inputMode: 'numeric', min: bid + 1, max: cash, value: bid + 1, required: true });
    label.append(input);
    const submit = button('Bid', undefined, 'primary');
    submit.type = 'submit';
    form.append(label, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      send('bid', { amount: input.valueAsNumber });
    });
    row.append(form);
  }
  row.append(button('Withdraw', () => send('withdraw')));
}

function turnControls(s, acting, name, send, rollStarted) {
  const header = { roll: 'Roll', buy: 'Unowned deed', auction: 'Bank auction', offer: 'Trade offer', end: 'End of turn', debt: 'Payment due', done: 'Game over' };
  const controls = panel(`Round ${s.round} · ${header[s.phase]}`, 'mn-controls');
  const heading = el('div', 'mn-turn');
  const dice = el('div', 'mn-dice');
  for (let i = 0; i < 2; i++) drawDie(dice, s.roll?.dice[i], rollStarted);
  if (s.roll) dice.append(el('span', 'mn-sr', `Last roll: ${s.roll.dice.join(' and ')}`));
  heading.append(dice, el('strong', '', s.winner !== null ? `${name(s.winner)} wins!`
    : s.phase === 'auction' ? `${name(s.turn)} to bid`
    : s.phase === 'offer' ? `${name(s.turn)} to respond`
    : s.phase === 'debt' ? `${name(s.turn)} must pay`
    : `${name(s.turn)}’s turn`));
  controls.append(heading);
  const status = el('p', 'mn-latest', s.log.at(-1));
  status.setAttribute('role', 'status');
  controls.append(status);
  const row = el('div', 'mn-actions');
  const p = s.players[s.turn];
  let roll;
  if (s.phase === 'roll') {
    if (p.jail !== null) controls.append(el('p', '', `In Jail · attempt ${p.jail + 1} of 3. Roll doubles, pay $50 before rolling, or use a release card.`));
    else if (s.streak) controls.append(el('p', '', 'Doubles! Roll again. Three consecutive doubles send you to Jail.'));
    if (acting) {
      roll = button(p.jail === null ? 'Roll dice' : 'Try for doubles', () => send('roll'), 'primary');
      row.append(roll);
      if (p.jail !== null && p.cash >= 50) row.append(button('Pay $50 bail', () => send('bail')));
      if (p.jail !== null && p.cards.length) row.append(button('Use release card', () => send('use-card')));
    }
  } else if (s.phase === 'buy') {
    const t = s.board[p.pos];
    controls.append(el('p', '', `${t.name} is available for ${money(t.price)}. ${name(s.turn)} has ${money(p.cash)} in cash.`));
    if (acting) {
      const buy = button(`Buy · ${money(t.price)}`, () => send('buy'), 'primary');
      buy.disabled = p.cash < t.price;
      row.append(buy, button('Send to auction', () => send('pass')));
    }
  } else if (s.phase === 'auction') auctionControls(s, controls, row, acting, name, send);
  else if (s.phase === 'offer') tradeResponse(s, controls, row, acting, name, send);
  else if (s.phase === 'end' && acting) row.append(button('End turn', () => send('end'), 'primary'));
  else if (s.phase === 'debt') {
    const { amount, reason, creditor } = s.debt;
    controls.append(el('p', '', `${money(amount)} for ${reason}, owed to ${creditor === null ? 'the bank' : name(creditor)}. Cash: ${money(p.cash)}.`));
    if (acting) controls.append(el('p', 'mn-muted', 'Choose an owned deed to mortgage it or sell buildings, or propose a trade. Your bill is paid automatically once you have enough cash.'));
    if (acting && s.canBankrupt) row.append(button('Declare bankruptcy', () => send('bankrupt')));
  }
  if (row.childElementCount) controls.append(row);
  if (acting && ['roll', 'buy', 'end', 'debt'].includes(s.phase)) {
    const trade = tradeForm(s, name, send);
    if (trade) controls.append(trade);
  }
  return { controls, roll };
}

function accounts(s, name, inspect) {
  const box = panel('Players', 'mn-accounts');
  for (const [i, p] of s.players.entries()) {
    const seat = el('div', `mn-account${s.winner === null && i === s.turn ? ' mn-current' : ''}`);
    const who = el('div', 'mn-who');
    const own = s.board.flatMap((_, j) => s.owners[j] === i ? [j] : []);
    const details = p.out ? 'Bankrupt' : `${tokenNames[i]} · ${own.length} ${own.length === 1 ? 'deed' : 'deeds'}${p.jail !== null ? ' · In Jail' : ''}${p.cards.length ? ` · ${p.cards.length} release ${p.cards.length === 1 ? 'card' : 'cards'}` : ''}`;
    who.append(el('b', '', name(i)), el('small', 'mn-muted', details));
    seat.append(marker(i), who, el('strong', 'mn-balance', money(p.cash)));
    if (own.length) {
      const portfolio = el('details', 'mn-portfolio');
      portfolio.append(el('summary', '', 'View deeds'));
      const list = el('div', 'mn-deeds');
      for (const index of own) {
        const tile = s.board[index];
        list.append(button(tile.name, () => inspect(index, true), `deed mn-group-${tile.group}`));
      }
      portfolio.append(list);
      seat.append(portfolio);
    }
    box.append(seat);
  }
  return box;
}

function rules(s) {
  const guide = el('details', 'mn-panel mn-guide');
  guide.append(el('summary', '', 'Classic rules at a glance'));
  const list = el('ul');
  for (const text of [
    'Start with $1,500 and collect $200 when passing or landing on GO. Free Parking pays nothing. The last player solvent wins.',
    'Buy an unowned deed or send it to auction. Every active player can bid, even the player who sent it to auction.',
    'Roll doubles to go again. Three in a row send you straight to Jail. Leave with doubles, $50, or a release card. After three failed rolls you must pay and move.',
    'Own a full color set to build evenly. Four houses can be upgraded to a hotel. Streets in a set with buildings cannot be mortgaged or traded.',
    'Mortgaged deeds collect no rent. Lift a mortgage at principal plus 10% interest (rounded up). Incoming mortgaged deeds incur interest even when you keep the loan.',
    'Raise cash by selling buildings evenly at half price, mortgaging deeds, or trading. Bankruptcy transfers assets to the creditor, or sends deeds back to auction if the bank is owed.',
  ]) list.append(el('li', '', text));
  guide.append(list);
  const journal = panel('Game journal', 'mn-journal');
  const history = el('ol', 'mn-log');
  for (let i = s.log.length - 1; i >= 0; i--) history.append(el('li', '', s.log[i]));
  journal.append(history);
  return [guide, journal];
}

export function render(root, s, ctx) {
  const key = ctx.renderKey ?? root, previous = screens.get(key), now = performance.now();
  const newRoll = s.rolls !== previous?.rolls, route = s.roll?.route ?? [];
  const routeGrew = !newRoll && route.length > previous.routeLength;
  const shifted = s.phase === 'auction' && s.auction.index !== previous?.auction;
  const selected = shifted ? s.auction.index : (newRoll || routeGrew ? route.at(-1) ?? 0 : previous.selected);
  const motion = !!previous && motionAllowed();
  const rollStarted = motion ? (newRoll ? now : previous.rollStarted) : undefined;
  let journey = !newRoll && !routeGrew && motion ? previous.journey : undefined;
  if (motion && (newRoll || routeGrew)) {
    const from = newRoll ? 0 : previous.routeLength - 1;
    if (route.length - from > 1) journey = { from, start: newRoll ? now + ROLL_MS : now, duration: Math.min(900, (route.length - from - 1) * 85) };
  }
  const deadline = Math.max((rollStarted ?? -Infinity) + ROLL_MS, journey ? journey.start + journey.duration : -Infinity);
  if (deadline > now) ctx.animate?.(deadline - now);
  const memory = { selected, rolls: s.rolls, routeLength: route.length, rollStarted, journey, auction: s.auction?.index };
  screens.set(key, memory);
  const acting = ctx.canAct && ctx.seat === s.turn && s.winner === null;
  const name = seat => ctx.names[seat] ?? s.players[seat].name;
  const send = (type, extras) => ctx.send({ type, ...extras });
  const shell = el('section', 'mn-game');
  const map = el('div', 'mn-map');
  map.setAttribute('role', 'group');
  map.setAttribute('aria-label', 'Monopoly board, 40 squares. Select any square to inspect it.');
  map.append(boardCenter());
  const inspector = panel('Title deeds & squares', 'mn-inspector');
  const detail = el('div', 'mn-detail');
  detail.setAttribute('aria-live', 'polite');
  detail.tabIndex = -1;
  const chooser = el('label', 'mn-chooser', 'Inspect a square');
  const square = el('select');
  s.board.forEach(({ name }, i) => {
    const option = el('option', '', `${i + 1}. ${name}`);
    option.value = i;
    square.append(option);
  });
  square.addEventListener('change', () => inspect(Number(square.value)));
  chooser.append(square);
  inspector.append(chooser, detail, el('p', 'mn-bank', `Bank stock: ${s.bank.houses}${nbsp}houses · ${s.bank.hotels}${nbsp}hotels`));
  const tiles = s.board.map((_, i) => boardTile(s, i, inspect, name));
  function inspect(i, focus = false) {
    tiles[memory.selected].setAttribute('aria-pressed', 'false');
    memory.selected = i;
    tiles[i].setAttribute('aria-pressed', 'true');
    square.value = i;
    delete detail.dataset.group;
    inspectDeed(detail, s, i, acting, name, send);
    if (focus) detail.focus();
  }
  map.append(...tiles);
  inspect(selected);
  const { controls, roll } = turnControls(s, acting, name, send, rollStarted);
  for (const [seat, p] of s.players.entries()) {
    if (p.out) continue;
    const piece = marker(seat, true);
    piece.setAttribute('aria-label', `${name(seat)}’s ${tokenNames[seat]} at ${s.board[p.pos].name}`);
    piece.setAttribute('role', 'img');
    Object.assign(piece.style, tokenPoint(p.pos, seat));
    map.append(piece);
    if (roll && seat === s.turn) bindPieceDrag(piece, { target: hit => roll.contains(hit) ? roll : null, drop: () => roll.click() });
    if (journey && s.roll.seat === seat && journey.start + journey.duration > now) {
      const frames = route.slice(journey.from).map(i => tokenPoint(i, seat));
      piece.animate(frames, { duration: journey.duration, delay: journey.start - now, fill: 'backwards' });
    }
  }
  if (s.roll?.cards.length) {
    const draws = el('div', 'mn-draws');
    for (const { deck, text } of s.roll.cards) {
      const slip = el('div', `mn-drawn mn-drawn-${deck}`);
      slip.append(icon(deck), el('p', '', `${deckNames[deck]}: ${text}`));
      draws.append(slip);
    }
    controls.append(draws);
  }
  shell.append(controls, map, inspector, accounts(s, name, inspect), ...rules(s));
  root.append(shell);
}
