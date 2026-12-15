// ui/list.js — お店一覧の画面
import { esc } from './dom.js';

/**
 * props: { catchText, title, countText, chipsHtml, sortHtml, bodyHtml }
 */
export function listTemplate({ catchText, title, countText, chipsHtml, sortHtml, bodyHtml }) {
  return `<div class="screen list-screen">
    <header class="screen__header">
      <p class="screen__catch">${esc(catchText)}</p>
      <h1 class="screen__title">${esc(title)}</h1>
    </header>
    <div class="screen__chips">${chipsHtml}</div>
    <div class="list-screen__tools">
      <p class="screen__count" aria-live="polite">${esc(countText)}</p>
      ${sortHtml}
    </div>
    ${bodyHtml}
  </div>`;
}
