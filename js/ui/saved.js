// ui/saved.js — 保存した店の画面
import { esc } from './dom.js';

/** props: { title, hint, warning?, bodyHtml } */
export function savedTemplate({ title, hint, warning, bodyHtml }) {
  return `<div class="screen saved-screen">
    <header class="screen__header">
      <h1 class="screen__title">${esc(title)}</h1>
      <p class="saved-screen__hint">${esc(warning || hint)}</p>
    </header>
    ${bodyHtml}
  </div>`;
}
