// ui/sheet.js — 下から出るシート。指で上下に引っぱって「半分」と「全画面」を切り替える。
import { esc, icon } from './dom.js';

/** props: { shop, status, t (strings.sheet), s (STR) } */
export function sheetTemplate({ shop, status, t, s }) {
  const pick = shop.picks[0];
  const hasPrice = pick && pick.price !== '' && pick.price !== null && Number.isFinite(Number(pick.price));
  return `<div class="sheet__grip" data-sheet-grip>
      <button type="button" class="sheet__handle" data-sheet-toggle aria-label="${esc(t.expand)}"></button>
      <div class="sheet__head">
        <div class="sheet__titles">
          ${shop.genre ? `<p class="sheet__genre">${esc(shop.genre)}</p>` : ''}
          <h2 class="sheet__title">${esc(shop.name)}</h2>
        </div>
        <button type="button" class="btn btn--light btn--icon" data-action="close-sheet" aria-label="${esc(t.close)}">${icon('close')}</button>
      </div>
    </div>
    <div class="sheet__body">
      <p class="sheet__facts">
        <span class="sheet__fact">${icon('walk', 'icon--sm')}${esc(s.walk(shop.walkMin))}</span>
        <span class="sheet__fact${status === 'open' ? ' sheet__fact--open' : ''}">${icon('clock', 'icon--sm')}${esc(s.status[status])}</span>
      </p>
      ${pick ? `<div class="sheet__pick">
        <p class="sheet__pick-label">${esc(t.pickLabel)}</p>
        <p class="sheet__pick-row"><span>${esc(pick.item)}</span>${hasPrice ? `<span class="sheet__pick-price">${esc(s.yen(pick.price))}</span>` : ''}</p>
      </div>` : ''}
      <a class="btn btn--dark btn--block" href="#shop=${encodeURIComponent(shop.id)}">${esc(t.more)}</a>
      ${shop.comment ? `<p class="sheet__more">${esc(shop.comment)}${shop.by ? ` ${esc(s.detail.by(shop.by))}` : ''}</p>` : ''}
    </div>`;
}

/**
 * シートの動き。el は .sheet の要素。
 * 戻り値: { show(html), hide(), state }
 */
export function createSheet(el, { onClose } = {}) {
  let state = 'closed';
  let drag = null;

  const setState = (next, { silent = false } = {}) => {
    const prev = state;
    state = next;
    el.classList.toggle('sheet--half', next === 'half');
    el.classList.toggle('sheet--full', next === 'full');
    el.setAttribute('aria-hidden', next === 'closed' ? 'true' : 'false');
    el.inert = next === 'closed';
    if (next === 'closed' && prev !== 'closed' && !silent) onClose?.();
  };

  const peekPx = () => parseFloat(getComputedStyle(el).getPropertyValue('--sheet-peek')) || 0;
  const offsets = () => {
    const h = el.offsetHeight;
    return { full: 0, half: Math.max(0, h - peekPx()), closed: h };
  };
  const currentOffset = () => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;

  el.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-sheet-grip]') || e.target.closest('[data-action]')) return;
    if (e.button !== undefined && e.button !== 0) return;
    drag = { startY: e.clientY, start: currentOffset(), lastY: e.clientY, lastT: e.timeStamp, v: 0, moved: false };
    el.setPointerCapture(e.pointerId);
    el.classList.add('sheet--dragging');
  });

  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dy) > 4) drag.moved = true;
    const o = offsets();
    const y = Math.min(o.closed, Math.max(0, drag.start + dy));
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.v = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    el.style.transform = `translateY(${y}px)`; // 指の位置に合わせる（動きで変わる値なので例外）
  });

  const end = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    el.classList.remove('sheet--dragging');
    el.style.transform = '';
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (!d.moved) {
      if (e.target.closest?.('[data-sheet-toggle]')) setState(state === 'full' ? 'half' : 'full');
      return;
    }
    const o = offsets();
    const y = Math.min(o.closed, Math.max(0, d.start + (e.clientY - d.startY)));
    let next;
    if (d.v > 0.5) next = y < o.half ? 'half' : 'closed';      // 下へ勢いよく
    else if (d.v < -0.5) next = 'full';                          // 上へ勢いよく
    else {
      const near = Object.entries(o).sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0][0];
      next = near;
    }
    setState(next);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  // キーボード：取っ手のボタンで切り替え
  el.addEventListener('click', (e) => {
    if (e.detail === 0 && e.target.closest('[data-sheet-toggle]')) setState(state === 'full' ? 'half' : 'full');
  });

  setState('closed', { silent: true });

  return {
    show(html) {
      el.innerHTML = html;
      if (state === 'closed') setState('half');
    },
    update(html) { el.innerHTML = html; },
    hide() { setState('closed', { silent: true }); },
    get state() { return state; },
  };
}
