// ui/saved.js — 保存（行きたい／行った）
import { esc, icon } from './dom.js';
import { shopRows } from './row.js';
import { listTone } from '../groups.js';
import { STR } from '../strings.js';

const S = STR.saved;

function lists({ lists: all, current }) {
  return `<div class="lists">
    ${all.map((l) => {
      const on = current === l.id;
      return `<button type="button" class="chip listtile ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="saved-list" data-id="${esc(l.id)}"><i class="mark mark--${listTone(l.group)}"></i>${esc(l.name)} ${l.shopIds.length}</button>`;
    }).join('')}
    <button type="button" class="chip listtile--new" data-action="new-list">${icon('plus', 'icon--sm')}${esc(S.makeList)}</button>
  </div>`;
}

function visitRow({ visit, shop }) {
  const inner = `<span class="row__text"><span class="row__name">${esc(shop?.name || visit.shopName)}</span>
      <span class="meta"><span>${esc(S.visitDate(new Date(visit.at)))}</span>${visit.items?.length ? `<span>${esc(visit.items.join('、'))}</span>` : ''}</span>
      ${visit.note ? `<span class="vrow__note">${esc(visit.note)}</span>` : ''}</span>
      ${visit.rating ? `<span class="vrow__rate">${esc(STR.visit.ratingLabels[visit.rating])}</span>` : ''}`;
  return `<li class="row vrow">${shop ? `<a class="row__link" href="#shop=${encodeURIComponent(shop.id)}">${inner}</a>` : `<div class="row__link">${inner}</div>`}</li>`;
}

const SORTS = ['added', 'distance', 'price'];
/** スマホ：並べ替え・営業中のみ・抽選・地図・友達と決める */
function tools({ sort, openOnly, count }) {
  return `<div class="savedtools sp">
    <div class="lists">${SORTS.map((k) => `<button type="button" class="chip ${sort === k ? 'is-on' : ''}" aria-pressed="${sort === k}" data-action="saved-sort" data-value="${k}">${esc(S.order[k])}</button>`).join('')}<button type="button" class="chip ${openOnly ? 'is-on' : ''}" aria-pressed="${openOnly}" data-action="saved-open">${esc(S.openOnly)}</button></div>
    <div class="savedtools__acts"><button type="button" class="btn btn--sm" data-action="saved-lottery" ${count > 1 ? '' : 'disabled'}>${icon('dice', 'icon--sm')}${esc(S.lottery)}</button><button type="button" class="btn btn--sm" data-action="saved-map">${icon('pin', 'icon--sm')}${esc(S.onMap)}</button><a class="btn btn--sm" href="#decide">${icon('friends', 'icon--sm')}${esc(STR.decide.entry)}</a></div>
  </div>`;
}

/** props: { tab, wantCount, wentCount, lists, currentList, items, visits, emptyHtml, warning, sort, openOnly } */
export function savedTemplate({ tab, wantCount, wentCount, lists: all, currentList, items, visits, emptyHtml, warning, sort, openOnly }) {
  const tabBtn = (id, label, n) => `<button type="button" role="tab" class="${tab === id ? 'is-on' : ''}" aria-selected="${tab === id}" data-action="saved-tab" data-tab="${id}">${esc(label)} ${n}</button>`;
  const body = tab === 'want'
    ? `${wantCount || all.length ? lists({ lists: all, current: currentList }) : ''}${wantCount ? tools({ sort, openOnly, count: items.length }) : ''}${items.length ? shopRows(items) : emptyHtml}`
    : (visits.length ? `<ul class="rows">${visits.map(visitRow).join('')}</ul>` : emptyHtml);
  return `<div class="page saved">
    <h1 class="sr-only">${esc(S.title)}</h1>
    <div class="tabs" role="tablist">${tabBtn('want', S.want, wantCount)}${tabBtn('went', S.went, wentCount)}</div>
    ${warning ? `<p class="warn">${esc(warning)}</p>` : ''}
    ${body}
  </div>`;
}
