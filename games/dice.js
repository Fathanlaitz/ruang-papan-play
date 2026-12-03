export const ROLL_MS = 420;

const ns = 'http://www.w3.org/2000/svg';
const pips = [[12,12],[36,12],[12,24],[24,24],[36,24],[12,36],[36,36]];
const faces = [3,1,4,2,5];
const faceMs = ROLL_MS / faces.length;

export function drawDie(parent, value, startedAt) {
  const die = document.createElement('span');
  die.className = 'race-die';
  die.setAttribute('aria-hidden', 'true');
  parent.append(die);
  if (value == null) {
    die.textContent = '—';
    return;
  }
  const face = document.createElementNS(ns, 'svg');
  face.setAttribute('viewBox', '0 0 48 48');
  for (const [x,y] of pips) {
    const pip = document.createElementNS(ns, 'circle');
    pip.setAttribute('cx', x);
    pip.setAttribute('cy', y);
    pip.setAttribute('r', 3.4);
    face.append(pip);
  }
  die.append(face);
  const elapsed = startedAt === undefined ? Infinity : performance.now() - startedAt;
  if (elapsed >= ROLL_MS) {
    die.dataset.face = value;
    return;
  }
  die.classList.add('race-die-rolling');
  die.style.animationDuration = `${ROLL_MS}ms`;
  die.style.animationDelay = `${-elapsed}ms`;
  function revealFace(t) {
    if (t >= ROLL_MS) {
      die.dataset.face = value;
      die.classList.remove('race-die-rolling');
      return;
    }
    const beat = Math.floor(t / faceMs);
    die.dataset.face = (value - 1 + faces[beat]) % 6 + 1;
    setTimeout(() => {
      if (die.isConnected) revealFace(performance.now() - startedAt);
    }, (beat + 1) * faceMs - t);
  }
  revealFace(elapsed);
}

export function settleAfter(root, ctx, deadline, settle) {
  const remaining = deadline - performance.now();
  if (remaining <= 0) {
    settle();
    return;
  }
  ctx.animate?.(remaining);
  setTimeout(() => {
    if (root.isConnected) settle();
  }, Math.ceil(remaining));
}
