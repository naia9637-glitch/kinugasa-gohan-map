// ui/detail.js — お店のページ。空の項目は行ごと出さない。
import { esc, icon, isBlank } from './dom.js';
import { shopArt } from './art.js';
import { openText, saveButton } from './shop.js';
import { STR } from '../strings.js';

const D = STR.detail;

function facts(shop) {
  const ease = [];
  if (shop.solo === true) ease.push(D.soloYes);
  if (shop.solo === false) ease.push(D.soloNo);
  if (shop.party === true) ease.push(D.partyYes);
  if (shop.party === false) ease.push(D.partyNo);
  const rows = [
    [D.budget, shop.budget !== null ? D.budgetText(shop.budget) : ''], [D.specialty, shop.specialty], [D.payment, shop.payment],
    [D.hours, shop.hours], [D.closedDays, shop.closed], [D.student, shop.studentDiscount], [D.ease, ease.join('、')],
  ].filter(([, v]) => !isBlank(v));
  return rows.length ? `<dl class="facts" aria-label="${esc(D.info)}">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
}

/** props: { shop, info, saved, showMap, mapsUrl, routeUrl, checkedAt } */
export function detailTemplate({ shop, info, saved, showMap, mapsUrl, routeUrl, checkedAt }) {
  return `<article class="detail">
    <div class="detail__top">${shopArt(shop)}
      <button type="button" class="round" data-action="back" aria-label="${esc(D.back)}">${icon('chevron-left')}</button>
      <button type="button" class="round" data-action="share-shop" data-id="${esc(shop.id)}" aria-label="${esc(D.share)}">${icon('share')}</button>
    </div>
    <div class="detail__body">
      <h1>${esc(shop.name)}</h1>
      <p class="pick__facts"><span>${esc(STR.common.walk(shop.walkMin))}</span>${openText(info) ? `<span>${esc(openText(info))}</span>` : ''}${shop.genre ? `<span>${esc(shop.genre)}</span>` : ''}</p>
      ${shop.picks.length ? `<ul class="menu" aria-label="${esc(D.picks)}">${shop.picks.map((p) => `<li><p><b>${esc(p.item)}</b>${p.price !== null ? `<b class="price">${esc(STR.yen(p.price))}</b>` : ''}</p>${isBlank(p.note) ? '' : `<p>${esc(p.note)}</p>`}</li>`).join('')}</ul>` : ''}
      ${isBlank(shop.comment) ? '' : `<blockquote><p>${esc(shop.comment)}</p>${isBlank(shop.by) ? '' : `<footer>${esc(shop.by)}</footer>`}</blockquote>`}
      ${facts(shop)}
      ${showMap ? `<div class="detail__map" data-map-slot role="region" aria-label="${esc(D.mapLabel(shop.name))}"></div>` : ''}
      <a class="link" href="${esc(mapsUrl)}" target="_blank" rel="noopener">${esc(D.openInMaps)}${icon('external', 'icon--sm')}</a>
      ${checkedAt ? `<p class="sub">${esc(D.note(checkedAt))}</p>` : ''}
    </div>
    <div class="actionbar pick__act">
      <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener">${esc(STR.pick.go)}</a>
      ${saveButton(shop, saved)}
      <a class="iconbtn" href="#visit=${encodeURIComponent(shop.id)}">${icon('check')}<span>${esc(D.visited)}</span></a>
    </div>
  </article>`;
}
