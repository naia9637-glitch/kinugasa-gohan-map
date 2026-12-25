// ui/news.js — お知らせ（ホームのベルから開く一覧と、1件ずつのページ）
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { emptyTemplate } from './empty.js';
import { DOCS, DOC_ORDER } from '../docs.js';
import { STR } from '../strings.js';

const N = STR.news;
/** きまりと、依頼フォーム */
const DOC_LINKS = [...DOC_ORDER.map((k) => [k, DOCS[k].title]), ['request', STR.request.title]];
const back = `<button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>`;

/** ホームのベル。まだ読んでいないお知らせがあるときだけ、赤い丸に数を出す */
export function bellTemplate(unread) {
  return `<a class="bell ${unread ? 'is-unread' : ''}" href="#news" aria-label="${esc(N.bell(unread))}">${icon('bell')}${unread ? `<span class="badge bell__badge">${unread > 9 ? '9+' : unread}</span>` : ''}</a>`;
}

/** 色の面に、スクショ（無ければ料理の絵）を置く */
const cover = (n, cls, alt = '') => `<span class="${cls} tone--${esc(n.tone)}">${n.image ? `<img src="${esc(n.image)}" alt="${esc(alt)}">` : dishSvg(esc(n.dish))}</span>`;

/** 投稿の注意・プライバシーポリシー・利用規約への行 */
export const docLinks = () => `<ul class="setrows doclinks">${DOC_LINKS.map(([k, title]) => `<li><a class="setrow" href="#${k}"><span>${esc(title)}</span>${icon('chevron-right', 'icon--sm')}</a></li>`).join('')}</ul>`;

const newsRow = (n, current) => `<li><a class="news__row ${n.isNew ? 'is-new' : ''}" href="#news=${encodeURIComponent(n.id)}" ${n.id === current ? 'aria-current="page"' : ''}>
  ${cover(n, 'news__thumb')}
  <span class="news__text"><time datetime="${esc(n.date)}">${esc(N.date(n.date))}</time><b>${esc(n.title)}</b></span>${icon('chevron-right', 'icon--sm')}</a></li>`;

/** スマホの一覧 props: { items: [{ id, date, title, text, tone, image, dish, isNew }] } */
export function newsTemplate({ items }) {
  return `<div class="page page--news">
    <header class="news__head">${back}<h1 class="page__title">${esc(N.title)}</h1></header>
    ${items.length ? `<ul>${items.map((n) => newsRow(n)).join('')}</ul>` : emptyTemplate({ dish: 'don', title: N.empty })}
    <h2 class="news__docs">${esc(N.docs)}</h2>
    ${docLinks()}
  </div>`;
}

/** PC：左に一覧、右に選んだ記事やきまり props: { items, current, bodyHtml } */
export function newsDeskTemplate({ items, current, bodyHtml }) {
  return `<div class="desk">
    <nav class="desk__side" aria-label="${esc(N.title)}">
      <p class="desk__title">${esc(N.title)}</p>
      <ul>${items.map((n) => newsRow(n, current)).join('')}</ul>
      <p class="desk__label">${esc(N.docs)}</p>
      <ul>${DOC_LINKS.map(([k, title]) => `<li><a class="setrow" href="#${k}" ${k === current ? 'aria-current="page"' : ''}><span>${esc(title)}</span></a></li>`).join('')}</ul>
    </nav>
    <div class="desk__main">${bodyHtml}</div>
  </div>`;
}

/** 1件のページ props: { item, next|null } */
export function newsDetailTemplate({ item, next }) {
  return `<article class="newsone">
    <header class="newsone__top tone--${esc(item.tone)}">
      ${cover(item, 'newsone__cover', item.alt)}${item.caption ? `<small>${esc(item.caption)}</small>` : ''}${back}
      <div class="newsone__title"><time datetime="${esc(item.date)}">${esc(N.date(item.date))}</time><h1>${esc(item.title)}</h1><p>${esc(item.text)}</p></div>
    </header>
    <div class="newsone__body">
      ${item.sections.map((s) => `<section class="${s.image ? 'has-shot' : ''}"><div><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>
        ${s.href ? `<a class="btn" href="${esc(s.href)}">${esc(s.link)}${icon('chevron-right', 'icon--sm')}</a>` : ''}</div>
        ${s.image ? `<img class="newsone__shot" src="${esc(s.image)}" alt="${esc(s.alt || '')}" loading="lazy">` : ''}</section>`).join('')}
      ${next ? `<a class="news__row newsone__next" href="#news=${encodeURIComponent(next.id)}">${cover(next, 'news__thumb')}<span class="news__text"><time>${esc(N.next)}</time><b>${esc(next.title)}</b></span>${icon('chevron-right', 'icon--sm')}</a>` : ''}
    </div>
  </article>`;
}
