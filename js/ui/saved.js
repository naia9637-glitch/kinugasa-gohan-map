// ui/saved.js — 保存（行きたい／行った）
import { esc, icon } from './dom.js';
import { shopDish } from './dish.js';
import { pickLine, saveButton } from './shop.js';
import { groupTone } from '../groups.js';
import { STR } from '../strings.js';

const S = STR.saved;
const RATING_TONE = { again: 'tomato', ok: 'sun', no: 'white' };

function listTiles({ lists, current }) {
  return `<div class="listtiles" role="group" aria-label="${esc(S.makeList)}">
    ${lists.map((l) => {
      const on = current === l.id;
      return `<button type="button" class="listtile tone--${groupTone(l.group)} ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="saved-list" data-id="${esc(l.id)}">
        ${on ? `<span class="listtile__check">${icon('check', 'icon--sm')}</span>` : ''}
        <span class="listtile__name">${esc(l.name)}</span><span class="listtile__count">${esc(S.listCount(l.shopIds.length))}</span>
      </button>`;
    }).join('')}
    <button type="button" class="listtile listtile--new" data-action="new-list">${icon('plus')}<span class="listtile__name">${esc(S.makeList)}</span></button>
  </div>`;
}

function savedCard(shop) {
  return `<li class="scard">
    <a class="scard__link" href="#shop=${encodeURIComponent(shop.id)}">
      ${shopDish(shop, 'md', { extra: 'scard__dish' })}
      <span class="scard__name">${esc(shop.name)}</span>
      <span class="scard__pick">${pickLine(shop)}</span>
    </a>
    ${saveButton(shop, true, { extra: 'scard__save' })}
  </li>`;
}

function visitRow({ visit, shop }) {
  const d = new Date(visit.at);
  const name = shop?.name || visit.shopName;
  const inner = `${shop ? shopDish(shop, 'xs') : '<span class="dish dish--xs" aria-hidden="true"></span>'}
      <span class="vrow__text">
        <span class="vrow__name">${esc(name)}</span>
        <span class="vrow__meta">${esc(S.visitDate(d))}${visit.items?.length ? `・${esc(visit.items.join('、'))}` : ''}</span>
        ${visit.note ? `<span class="vrow__note">${esc(visit.note)}</span>` : ''}
      </span>
      ${visit.rating ? `<span class="rtag tone--${RATING_TONE[visit.rating]}">${esc(STR.visit.ratingLabels[visit.rating])}</span>` : ''}`;
  return `<li class="vrow">${shop ? `<a class="vrow__link" href="#shop=${encodeURIComponent(shop.id)}">${inner}</a>` : `<div class="vrow__link">${inner}</div>`}</li>`;
}

/** props: { tab, wantCount, wentCount, lists, currentList, shops, visits, emptyHtml, warning } */
export function savedTemplate({ tab, wantCount, wentCount, lists, currentList, shops, visits, emptyHtml, warning }) {
  const tabBtn = (id, label, n) => `<button type="button" role="tab" class="segment__opt ${tab === id ? 'is-on' : ''}" aria-selected="${tab === id}" data-action="saved-tab" data-tab="${id}">${esc(label)}<span class="segment__count">${n}</span></button>`;
  let body;
  if (tab === 'want') {
    body = `${listTiles({ lists, current: currentList })}
      ${shops.length ? `<ul class="scards">${shops.map(savedCard).join('')}</ul>` : emptyHtml}`;
  } else {
    body = visits.length ? `<ul class="vrows">${visits.map(visitRow).join('')}</ul>` : emptyHtml;
  }
  return `<div class="page saved">
    <h1 class="page__title">${esc(S.title)}</h1>
    ${warning ? `<p class="notice">${esc(warning)}</p>` : ''}
    <div class="segment segment--tabs" role="tablist">${tabBtn('want', S.want, wantCount)}${tabBtn('went', S.went, wentCount)}</div>
    ${body}
  </div>`;
}
