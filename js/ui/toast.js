// ui/toast.js — 短いお知らせ（数秒で消える）
import { esc, toElement } from './dom.js';

const template = (text) => `<div class="toast toast--hidden" role="status" aria-live="polite">${esc(text)}</div>`;

let el = null;
let timer = 0;

export function showToast(text, ms = 2600) {
  if (!el) { el = toElement(template('')); document.body.append(el); }
  el.textContent = text;
  requestAnimationFrame(() => el.classList.remove('toast--hidden'));
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.add('toast--hidden'), ms);
}
