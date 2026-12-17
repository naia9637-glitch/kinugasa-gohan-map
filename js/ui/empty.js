// ui/empty.js — 空のとき・見つからないときの表示（大きな丸い色の面＋なぜ空か＋次にすること）
import { esc } from './dom.js';

/** props: { title, text, tone?, actions?: [{ href?, action?, label, primary? , data? }] } */
export function emptyTemplate({ title, text, tone = '', actions = [] }) {
  const btn = (a) => {
    const cls = a.primary ? 'btn btn--primary btn--block' : 'btn btn--text';
    const data = Object.entries(a.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
    return a.href
      ? `<a class="${cls}" href="${esc(a.href)}">${esc(a.label)}</a>`
      : `<button type="button" class="${cls}" data-action="${esc(a.action)}"${data}>${esc(a.label)}</button>`;
  };
  return `<div class="empty">
    ${tone ? `<span class="empty__face tone--${tone}" aria-hidden="true"></span>` : ''}
    <h2 class="empty__title">${esc(title)}</h2>
    ${text ? `<p class="empty__text">${esc(text)}</p>` : ''}
    ${actions.length ? `<div class="empty__actions">${actions.map(btn).join('')}</div>` : ''}
  </div>`;
}
