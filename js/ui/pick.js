// ui/pick.js — お店を1軒ずつ。上にスワイプすると次のお店
import { esc, icon, isBlank } from './dom.js';
import { shopArt } from './art.js';
import { openText, saveButton, originButton } from './shop.js';
import { STR } from '../strings.js';

const P = STR.pick;

function card({ shop, info, saved, routeUrl, fromHere }) {
  const p = shop.picks[0];
  const say = [p?.note, shop.comment].find((x) => !isBlank(x));
  const href = `#shop=${encodeURIComponent(shop.id)}`;
  return `<section class="pick" data-id="${esc(shop.id)}">
    <a class="pick__art" href="${href}" tabindex="-1" aria-hidden="true">${shopArt(shop)}</a>
    <div class="pick__info">
      <a class="pick__main" href="${href}">
        <h2 class="pick__dish">${esc(p?.item || shop.name)}</h2>
        <p class="pick__shop">${p ? `<b>${esc(shop.name)}</b>` : ''}</p>
        <p class="pick__facts">${p?.price != null ? `<b>${esc(STR.yen(p.price))}</b>` : ''}<span>${esc(STR.common.walkFrom(shop.walkMin, fromHere))}</span>${openText(info) ? `<span>${esc(openText(info))}</span>` : ''}</p>
        ${say ? `<p class="pick__say">${esc(say)}${isBlank(shop.by) ? '' : `<span>${esc(shop.by)}</span>`}</p>` : ''}
      </a>
      <div class="pick__act">
        <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener">${esc(P.go)}</a>
        ${saveButton(shop, saved)}
        <a class="iconbtn" href="#visit=${encodeURIComponent(shop.id)}">${icon('check')}<span>${esc(STR.detail.visited)}</span></a>
      </div>
    </div>
  </section>`;
}

/** props: { items, label, emptyHtml, fromHere } */
export function pickTemplate({ items, label, emptyHtml, fromHere }) {
  return `<div class="picks">
    <header class="picks__bar"><div class="picks__tools"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>${items.length ? originButton(fromHere) : ''}<p>${esc(label)}</p></div></header>
    ${items.length ? items.map((x) => card({ ...x, fromHere })).join('') : emptyHtml}
  </div>`;
}
