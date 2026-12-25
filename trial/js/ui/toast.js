// ui/toast.js — 画面の下に少しだけ出る通知。action を渡すとボタンも出る。
import { esc } from './dom.js';

let el = null;
let timer = null;
let shownAt = 0;

export function showToast(text, { ms = 2600, action = null, check = false } = {}) {
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.append(el);
  }
  el.innerHTML = `${check ? '<svg class="toast__check sp" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12.500l5 5 10-11"/></svg>' : ''}<span class="toast__text">${esc(text)}</span>${action
    ? `<button type="button" class="toast__action" data-action="${esc(action.action)}" data-id="${esc(action.id || '')}">${esc(action.label)}</button>` : ''}`;
  el.classList.add('is-visible');
  shownAt = performance.now();
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('is-visible'), action ? Math.max(ms, 4500) : ms);
}

/** 画面が変わったとき：前の画面のお知らせだけ消す（今出したばかりのものは残す） */
export function hideStaleToast() { if (performance.now() - shownAt > 500) hideToast(); }

export function hideToast() { el?.classList.remove('is-visible'); }
