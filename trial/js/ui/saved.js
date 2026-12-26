// ui/saved.js — 保存（行きたい／行った）
import { esc, icon } from './dom.js';
import { shopRows } from './row.js';
import { listTone } from '../groups.js';
import { STR } from '../strings.js';

const S = STR.saved;

function lists({ lists: all, current }) {
  return `<div class="lists">
    ${all.length ? `<button type="button" class="chip ${current ? '' : 'is-on'}" aria-pressed="${!current}" data-action="saved-list" data-id="">${esc(S.allShops)}</button>` : ''}${all.map((l) => {
      const on = current === l.id;
      return `<button type="button" class="chip listtile ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="saved-list" data-id="${esc(l.id)}"><i class="mark mark--${listTone(l.group)}"></i>${esc(l.name)} ${l.shopIds.length}</button>`;
    }).join('')}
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
const SORT_FROM = 3; // この軒数から、並べ替えと「営業中」を出す
/** 道具は、使える軒数になってから出す。1軒：地図とリンク ／ 2軒から：抽選と、友達と決める ／ 3軒から：並べ替え */
function tools({ sort, openOnly, count, total }) {
  const next = SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length];
  const map = `<button type="button" class="btn btn--sm sp" data-action="saved-map">${icon('pin', 'icon--sm')}${esc(S.onMap)}</button>`;
  return `<div class="savedtools">
    <div class="savedtools__acts">${total > 1 ? `${count > 1 ? `<button type="button" class="btn btn--sm" data-action="saved-lottery">${icon('dice', 'icon--sm')}${esc(S.lottery)}</button>` : ''}<a class="btn btn--sm" href="#decide">${icon('friends', 'icon--sm')}${esc(STR.decide.entry)}</a>${map}` : `${map}<button type="button" class="btn btn--sm" data-action="decide-share">${icon('share', 'icon--sm')}${esc(S.share)}</button>`}</div>
    ${total >= SORT_FROM ? `<div class="savedtools__sort"><button type="button" class="chip ${openOnly ? 'is-on' : ''}" aria-pressed="${openOnly}" data-action="saved-open">${esc(S.openOnly)}</button><button type="button" class="textbtn" data-action="saved-sort" data-value="${next}" aria-label="${esc(`${S.sortLabel}：${S.order[sort]}`)}">${esc(S.order[sort])}${icon('chevron-down', 'icon--sm')}</button></div>` : ''}
  </div>`;
}

/** props: { tab, wantCount, wentCount, lists, currentList, items, visits, emptyHtml, warning, sort, openOnly } */
export function savedTemplate({ tab, wantCount, wentCount, lists: all, currentList, items, visits, emptyHtml, warning, sort, openOnly }) {
  const tabBtn = (id, label, n) => `<button type="button" role="tab" class="${tab === id ? 'is-on' : ''}" aria-selected="${tab === id}" data-action="saved-tab" data-tab="${id}">${esc(label)} ${n}</button>`;
  const body = tab === 'want'
    ? `${all.length ? lists({ lists: all, current: currentList }) : ''}${wantCount && (items.length || !currentList || openOnly) ? tools({ sort, openOnly, count: items.length, total: wantCount }) : ''}${items.length ? shopRows(items) : emptyHtml}
      ${wantCount || all.length ? `<div class="saved__more">${currentList ? `<button type="button" class="link" data-action="list-fill" data-id="${esc(currentList)}">${icon('check', 'icon--sm')}${esc(S.fill)}</button>` : ''}<button type="button" class="link" data-action="new-list">${icon('plus', 'icon--sm')}${esc(S.makeList)}</button></div>` : ''}`
    : (visits.length ? `<ul class="rows">${visits.map(visitRow).join('')}</ul>` : emptyHtml);
  return `<div class="page saved">
    <h1 class="sr-only">${esc(S.title)}</h1>
    <div class="tabs" role="tablist">${tabBtn('want', S.want, wantCount)}${tabBtn('went', S.went, wentCount)}</div>
    ${warning ? `<p class="warn">${esc(warning)}</p>` : ''}
    ${body}
  </div>`;
}
