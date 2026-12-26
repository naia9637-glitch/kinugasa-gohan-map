// ui/detail.js — お店のページ。空の項目は行ごと出さない。
import { esc, icon, isBlank } from './dom.js';
import { shopArt } from './art.js';
import { openText, saveButton, originButton, statusHtml, arriveHtml, payText } from './shop.js';
import { STR } from '../strings.js';

const D = STR.detail;

/** 自由に使える写真は、撮った人と条件を必ず出す */
export function credit(shop) {
  const c = !shop.myPhoto && shop.picks.find((x) => x.image)?.credit;
  if (!c) return '';
  return `<p class="detail__credit">${esc(c.note || '')} ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(D.photoBy(c.by, c.license))}</a>` : esc(D.photoBy(c.by, c.license))}</p>`;
}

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

/** 1品：学割・通常・条件を、同じ場所にまとめる */
function dish(shop, p, serve) {
  const price = p.studentPrice ?? p.price;
  const sub = p.studentPrice !== null ? [p.price !== null ? STR.common.regularPrice(p.price) : '', p.studentNote].filter(Boolean).join('・') : '';
  return `<li><p><b>${esc(p.item)}</b>${price !== null ? `<b class="price">${esc(payText(p))}</b>` : `<span class="price price--none sp">${esc(shop.priceNote || STR.common.noPrice)}</span>`}</p>${sub ? `<p class="menu__sub">${esc(sub)}</p>` : ''}${isBlank(p.note) ? '' : `<p>${esc(p.note)}</p>`}${serve ? `<p class="arrive">${esc(STR.common.serveUnsure)}</p>` : ''}</li>`;
}

/** props: { shop, info, arr, serve, saved, showMap, mapsUrl, routeUrl, checkedAt, fromHere } */
export function detailTemplate({ shop, info, arr, serve, saved, showMap, mapsUrl, routeUrl, checkedAt, fromHere }) {
  return `<article class="detail">
    <div class="detail__top">${shopArt(shop)}
      <button type="button" class="round" data-action="back" aria-label="${esc(D.back)}">${icon('chevron-left')}</button>
      <button type="button" class="round" data-action="share-shop" data-id="${esc(shop.id)}" aria-label="${esc(D.share)}">${icon('share')}</button>
      ${shop.myPhoto || shop.picks.some((p) => p.image) ? `<button type="button" class="navbtn detail__photo sp" data-action="see-photo" data-id="${esc(shop.id)}">${esc(D.seePhoto)}</button>` : `<span class="detail__illust sp">${esc(D.illust)}</span>`}
    </div>
    <div class="detail__body">
      ${credit(shop)}
      <h1>${esc(shop.name)}</h1>
      <p class="pick__line sp">${statusHtml(info)}${shop.genre ? `<span>${esc(shop.genre)}</span>` : ''}</p>
      <p class="pick__facts pc">${openText(info) ? `<span>${esc(openText(info))}</span>` : ''}${shop.genre ? `<span>${esc(shop.genre)}</span>` : ''}</p>
      ${arriveHtml(info, arr)}
      ${originButton(fromHere, '', STR.common.walkFrom(shop.walkMin, fromHere))}
      ${shop.picks.length ? `<ul class="menu" aria-label="${esc(D.picks)}">${shop.picks.map((p, i) => dish(shop, p, serve && i === 0)).join('')}</ul>` : ''}
      ${isBlank(shop.comment) ? '' : `<blockquote><p>${esc(shop.comment)}</p>${isBlank(shop.by) ? '' : `<footer>${esc(shop.by)}</footer>`}</blockquote>`}
      ${(shop.mine || []).map((p) => `<blockquote class="is-mine"><p><b>${esc(p.item)}</b>${p.price !== null ? ` ${esc(STR.yen(p.price))}` : ''}</p>${isBlank(p.comment) ? '' : `<p>${esc(p.comment)}</p>`}<footer>${esc(p.by)}</footer></blockquote>`).join('')}
      ${facts(shop)}
      ${showMap ? `<div class="detail__map" data-map-slot role="region" aria-label="${esc(D.mapLabel(shop.name))}"></div>` : ''}
      <a class="link" href="${esc(mapsUrl)}" target="_blank" rel="noopener">${esc(D.openInMaps)}${icon('external', 'icon--sm')}</a>
      ${checkedAt ? `<p class="sub">${esc(D.note(checkedAt))}</p>` : ''}
      <button type="button" class="btn" data-action="post-for" data-id="${esc(shop.id)}">${icon('plus', 'icon--sm')}${esc(D.postHere)}</button>
      <button type="button" class="link detail__report" data-action="request-shop" data-id="${esc(shop.id)}">${esc(D.report)}</button>
    </div>
    <div class="actionbar pick__act">
      <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener" aria-label="${esc(STR.pick.goLabel(shop.name))}">${esc(STR.pick.go)}${icon('external', 'icon--sm sp')}</a>
      ${saveButton(shop, saved)}
      <a class="iconbtn" href="#visit=${encodeURIComponent(shop.id)}">${icon('check')}<span>${esc(D.visited)}</span></a>
    </div>
  </article>`;
}
