const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const motionAllowed = () => !reducedMotion.matches;

const svgNS = 'http://www.w3.org/2000/svg';
const settleEase = 'cubic-bezier(.2,.8,.25,1)';
let dragging = false;

function preview(visual, rect) {
  const ghost = document.createElement('div');
  ghost.className = 'piece-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  Object.assign(ghost.style, { width: `${rect.width}px`, height: `${rect.height}px` });
  const copy = visual.cloneNode(true);
  copy.removeAttribute('id');
  for (const item of copy.querySelectorAll('[id]')) item.removeAttribute('id');
  if (visual instanceof SVGGraphicsElement) {
    const svg = document.createElementNS(svgNS, 'svg');
    const { x, y, width, height } = visual.getBBox();
    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
    svg.setAttribute('overflow', 'visible');
    copy.removeAttribute('transform');
    svg.append(copy);
    ghost.append(svg);
  } else {
    const { fontSize } = getComputedStyle(visual);
    Object.assign(copy.style, { position: 'static', transform: 'none', width: '100%', height: '100%', fontSize });
    ghost.append(copy);
  }
  document.body.append(ghost);
  return ghost;
}

// Pointer input is additive: normal clicks and keyboard activation keep their own handlers.
export function bindPieceDrag(source, { visual = source, target, drop, start, enabled = () => true }) {
  source.classList.add('piece-draggable');
  let suppressClick = false;
  source.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  source.addEventListener('dragstart', event => event.preventDefault());
  source.addEventListener('pointerdown', down => {
    if (!down.isPrimary || down.button !== 0 || dragging || !enabled()) return;
    suppressClick = false;
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    let ghost, zone, point = down, frame = 0;
    let offsetX, offsetY;

    function position(e) {
      return `translate3d(${e.clientX - offsetX}px, ${e.clientY - offsetY}px, 0)`;
    }
    function highlight(next) {
      if (next === zone) return;
      zone?.classList.remove('piece-drop-target');
      zone = next;
      zone?.classList.add('piece-drop-target');
    }
    function destination(e) {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      return source.isConnected && enabled() && hit ? target(hit, e) : null;
    }
    function draw() {
      frame = 0;
      if (!source.isConnected) return release(null);
      const edge = 52, speed = 14;
      const scroll = Math.round(speed * (Math.max(0, point.clientY - innerHeight + edge) - Math.max(0, edge - point.clientY)) / edge);
      if (scroll) window.scrollBy({ top: scroll, behavior: 'instant' });
      ghost.style.transform = position(point);
      highlight(destination(point));
      if (scroll && (scroll < 0 ? scrollY > 0 : scrollY + innerHeight < document.documentElement.scrollHeight)) frame = requestAnimationFrame(draw);
    }
    function move(event) {
      if (event.pointerId !== down.pointerId) return;
      point = event;
      if (!ghost) {
        if (dragging || !source.isConnected || !enabled() || Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < 6) return;
        const rect = visual.getBoundingClientRect();
        offsetX = down.clientX - rect.x;
        offsetY = down.clientY - rect.y;
        ghost = preview(visual, rect);
        dragging = suppressClick = true;
        visual.classList.add('piece-drag-origin');
        start?.();
      }
      event.preventDefault();
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function release(to, event = point) {
      controller.abort();
      if (!ghost) return;
      cancelAnimationFrame(frame);
      highlight(to);
      const finish = () => {
        highlight(null);
        visual.classList.remove('piece-drag-origin');
        ghost.remove();
        dragging = false;
        if (to?.isConnected && source.isConnected && enabled()) drop(to);
      };
      // Invalid drops ease back to the original piece instead of submitting a move.
      const rect = (to || visual).getBoundingClientRect();
      if (!motionAllowed() || !source.isConnected) return finish();
      const x = rect.x + (rect.width - ghost.offsetWidth) / 2;
      const y = rect.y + (rect.height - ghost.offsetHeight) / 2;
      ghost.animate([
        { transform: position(event) },
        { transform: `translate3d(${x}px, ${y}px, 0)` },
      ], { duration: to ? 125 : 175, easing: settleEase, fill: 'forwards' }).finished.then(finish, finish);
    }

    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', event => {
      if (event.pointerId === down.pointerId) release(ghost ? destination(event) : null, event);
    }, options);
    window.addEventListener('pointercancel', event => {
      if (event.pointerId === down.pointerId) release(null);
    }, options);
    window.addEventListener('keydown', event => {
      if (ghost && event.key === 'Escape') { event.preventDefault(); release(null); }
    }, options);
    window.addEventListener('blur', () => release(null), { signal: controller.signal });
  });
}
