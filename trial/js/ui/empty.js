// ui/empty.js — 空のとき（絵・ひとこと・次に押すもの）
import { esc } from './dom.js';
import { dishSvg } from './art.js';

/** props: { title, text, dish?, actions?: [{ href?, action?, value?, label, primary? }] } */
export function emptyTemplate({ title, text, dish = 'plate', actions = [] }) {
  const btn = (a) => {
    const cls = `btn ${a.primary ? 'btn--primary' : ''}`;
    return a.href ? `<a class="${cls}" href="${esc(a.href)}">${esc(a.label)}</a>` : `<button type="button" class="${cls}" data-action="${esc(a.action)}" ${a.value ? `data-value="${esc(a.value)}"` : ''}>${esc(a.label)}</button>`;
  };
  return `<div class="empty">${dishSvg(dish)}<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
    ${actions.length ? `<div class="stack">${actions.map(btn).join('')}</div>` : ''}</div>`;
}
