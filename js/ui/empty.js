// ui/empty.js — 空のとき・エラーのときの表示
import { esc } from './dom.js';

export function emptyTemplate({ title, text, action }) {
  return `<div class="empty" role="status">
    <p class="empty__title">${esc(title)}</p>
    ${text ? `<p>${esc(text)}</p>` : ''}
    ${action ? `<p><a class="btn btn--light" href="${esc(action.href)}">${esc(action.label)}</a></p>` : ''}
  </div>`;
}
