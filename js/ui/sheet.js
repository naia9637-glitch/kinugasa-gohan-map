// ui/sheet.js — マップの下から出るシート。3段（少し・半分・全部）を指で引っぱって切り替える。
//   少し：件数だけ ／ 半分：リスト ／ 全部：上に地図が少し残る
// el は .sheet の要素。中の [data-sheet-grip] をつかんで動かす。

export const SHEET_STATES = ['peek', 'half', 'full'];

export function createSheet(el, { onSettle } = {}) {
  let state = 'peek';
  let drag = null;

  const css = (name) => parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
  const offsets = () => {
    const h = el.offsetHeight;
    const parent = el.parentElement?.offsetHeight || h;
    return {
      full: 0,
      half: Math.max(0, h - parent * css('--sheet-half-ratio')),
      peek: Math.max(0, h - css('--sheet-peek')),
    };
  };

  // 位置は指で動く値なので、インラインの CSS 変数で入れる（例外）
  const place = (y) => el.style.setProperty('--sheet-y', `${Math.round(y)}px`);

  const setState = (next, { notify = false } = {}) => {
    state = next;
    el.dataset.state = next;
    place(offsets()[next]);
    if (notify) onSettle?.(next);
  };

  el.addEventListener('pointerdown', (e) => {
    // 取っ手をつかむか、「少し」のときはシートのどこでも引っぱれる
    const onGrip = e.target.closest('[data-sheet-grip]') || (state === 'peek' && !e.target.closest('a, button, input'));
    if (!onGrip || e.target.closest('a, button:not([data-sheet-toggle]), input')) return;
    if (e.button !== undefined && e.button !== 0) return;
    const start = offsets()[state];
    drag = { startY: e.clientY, start, lastY: e.clientY, lastT: e.timeStamp, v: 0, moved: false, toggle: !!e.target.closest('[data-sheet-toggle]') };
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('is-dragging');
  });

  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dy) > 4) drag.moved = true;
    const o = offsets();
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.v = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    place(Math.min(o.peek, Math.max(0, drag.start + dy)));
  });

  const end = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    el.classList.remove('is-dragging');
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (!d.moved) {
      // つかんだ時点で決める（指を離したときの e.target は、つかんでいるシート全体になるため）
      if (e.type === 'pointerup' && (d.toggle || state === 'peek')) setState(state === 'peek' ? 'half' : state === 'half' ? 'full' : 'half', { notify: true });
      else setState(state);
      return;
    }
    const o = offsets();
    const y = Math.min(o.peek, Math.max(0, d.start + (e.clientY - d.startY)));
    let next;
    const order = ['full', 'half', 'peek'];
    if (Math.abs(d.v) > 0.5) {
      // 勢いよく動かしたら、その向きの次の段へ
      const i = order.indexOf(state);
      next = d.v > 0 ? order[Math.min(2, i + 1)] : order[Math.max(0, i - 1)];
    } else {
      next = order.sort((a, b) => Math.abs(o[a] - y) - Math.abs(o[b] - y))[0];
    }
    setState(next, { notify: true });
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  // キーボード：取っ手のボタンで切り替え
  el.addEventListener('click', (e) => {
    if (e.detail === 0 && e.target.closest('[data-sheet-toggle]')) setState(state === 'full' ? 'half' : state === 'half' ? 'full' : 'half', { notify: true });
  });

  window.addEventListener('resize', () => setState(state));

  return {
    set(next) { if (next !== state || !el.style.getPropertyValue('--sheet-y')) setState(next); },
    refresh() { setState(state); },
    get state() { return state; },
  };
}
