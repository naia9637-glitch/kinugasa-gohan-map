// ui/news.js — お知らせ（ホームのベルから開く）
import { esc, icon } from './dom.js';
import { emptyTemplate } from './empty.js';
import { STR } from '../strings.js';

const N = STR.news;

/** ホームのベル。まだ読んでいないお知らせがあるときだけ、赤い丸に数を出す */
export function bellTemplate(unread) {
  return `<a class="bell ${unread ? 'is-unread' : ''}" href="#news" aria-label="${esc(N.bell(unread))}">${icon('bell')}${unread ? `<span class="badge bell__badge">${unread > 9 ? '9+' : unread}</span>` : ''}</a>`;
}

/** props: { items: [{ id, date, title, text, href, isNew }] } */
export function newsTemplate({ items }) {
  const row = (n) => {
    const body = `<span class="news__text"><time datetime="${esc(n.date)}">${esc(N.date(n.date))}</time><b>${esc(n.title)}</b><span>${esc(n.text)}</span></span>${n.href ? icon('chevron-right', 'icon--sm') : ''}`;
    const cls = `news__row ${n.isNew ? 'is-new' : ''}`;
    return `<li>${n.href ? `<a class="${cls}" href="${esc(n.href)}">${body}</a>` : `<div class="${cls}">${body}</div>`}</li>`;
  };
  return `<div class="page page--news">
    <header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(N.title)}</h1></header>
    ${items.length ? `<ul>${items.map(row).join('')}</ul>` : emptyTemplate({ dish: 'don', title: N.empty })}
  </div>`;
}
