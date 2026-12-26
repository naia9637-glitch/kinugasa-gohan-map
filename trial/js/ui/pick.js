// ui/pick.js — お店を1軒ずつ。上にスワイプすると次のお店
import { esc, icon, isBlank } from './dom.js';
import { shopArt } from './art.js';
import { openText, saveButton, originButton, statusHtml, priceHtml, arriveHtml } from './shop.js';
import { STR } from '../strings.js';

const P = STR.pick;

/** スマホ：前へ・次へ・もう一回。スワイプが苦手な人も、ボタンだけで見比べられる */
function nav({ index, total, rest, first, canShuffle, wishes }) {
  if (total < 2 && !rest) return '';
  return `<div class="pick__nav">
    ${wishes ? `<div class="pick__wish" role="group" aria-label="${esc(P.wishLabel)}">${Object.entries(P.wish).map(([k, v]) => `<button type="button" class="navbtn" data-action="pick-wish" data-value="${k}">${esc(v)}</button>`).join('')}</div>` : first && index === 0 && total > 1 && !canShuffle ? `<p class="pick__hint sp">${esc(P.swipeHint)}</p>` : ''}
    ${canShuffle ? `<button type="button" class="navbtn navbtn--left" data-action="pick-again">${icon('dice', 'icon--sm')}${esc(P.again)}</button>` : ''}
    <span class="pick__steps">${index > 0 ? `<button type="button" class="navbtn navbtn--icon" data-action="pick-step" data-dir="-1" aria-label="${esc(P.prev)}">${icon('chevron-up', 'icon--sm')}</button>` : ''}
    ${index < total - 1 ? `<button type="button" class="navbtn" data-action="pick-step" data-dir="1">${esc(P.next)}${icon('chevron-down', 'icon--sm')}</button>` : rest ? `<button type="button" class="navbtn" data-action="pick-rest">${esc(P.rest(rest))}${icon('chevron-down', 'icon--sm')}</button>` : ''}</span>
  </div>`;
}

/** 空き時間から来たとき：大学に戻る時刻と、次の授業までの分 */
function planHtml(plan) {
  if (!plan) return '';
  return `<p class="pick__plan"><b class="${plan.roomy ? 'is-roomy' : 'is-tight'}">${esc(plan.label)}</b><span>${esc(plan.back)}</span><span>${esc(plan.rest)}</span></p>`;
}

function card({ shop, info, arr, serve, why = [], saved, routeUrl, fromHere, ...at }) {
  const p = shop.picks[0];
  const say = [p?.note, shop.comment].find((x) => !isBlank(x));
  const href = `#shop=${encodeURIComponent(shop.id)}`;
  return `<section class="pick" data-id="${esc(shop.id)}">
    <a class="pick__art" href="${href}" tabindex="-1" aria-hidden="true">${shopArt(shop)}</a>
    ${nav(at)}
    <div class="pick__info">
      <a class="pick__main" href="${href}">
        ${why.length ? `<p class="pick__why"><span class="sr-only">${esc(P.whyLabel)}：</span>${why.map((w) => `<span>${icon('check', 'icon--sm')}${esc(w)}</span>`).join('')}</p>` : ''}
        <h2 class="pick__dish">${esc(p?.item || shop.name)}</h2>
        <p class="pick__shop">${p ? `<b>${esc(shop.name)}</b>` : ''}<span class="pick__more sp">${esc(P.detail)}${icon('chevron-right', 'icon--sm')}</span></p>
        <p class="pick__line sp">${priceHtml(shop)}<span>${esc(STR.common.walkFrom(shop.walkMin, fromHere))}</span></p>
        <p class="pick__line sp">${statusHtml(info)}</p>
        <p class="pick__facts pc">${priceHtml(shop)}<span>${esc(STR.common.walkFrom(shop.walkMin, fromHere))}</span>${openText(info) ? `<span>${esc(openText(info))}</span>` : ''}</p>
        ${at.plan ? planHtml(at.plan) : arriveHtml(info, arr)}${serve ? `<p class="arrive">${esc(STR.common.serveUnsure)}</p>` : ''}
        ${say ? `<p class="pick__say">${esc(say)}${isBlank(shop.by) ? '' : `<span>${esc(shop.by)}</span>`}</p>` : ''}
      </a>
      <div class="pick__act">
        <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener" aria-label="${esc(P.goLabel(shop.name))}">${esc(P.go)}${icon('external', 'icon--sm sp')}</a>
        ${saveButton(shop, saved)}
        <a class="iconbtn" href="#visit=${encodeURIComponent(shop.id)}">${icon('check')}<span>${esc(STR.detail.visited)}</span></a>
      </div>
    </div>
  </section>`;
}

/** props: { items, rest（まだ出していない軒数）, label, emptyHtml, fromHere, first（まだスワイプしたことがない）, canShuffle, wishes（もう一回のあとの選び方を出す） } */
export function pickTemplate({ items, rest = 0, label, emptyHtml, fromHere, first, canShuffle, wishes }) {
  return `<div class="picks">
    <header class="picks__bar"><div class="picks__tools"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>${items.length ? originButton(fromHere) : ''}<p><span>${esc(label)}</span>${items.length ? `<span class="pick__count sp" id="pick-count" aria-live="polite">${esc(P.count(1, items.length))}</span>` : ''}</p></div></header>
    ${items.length ? items.map((x, i) => card({ ...x, fromHere, index: i, total: items.length, rest, first, canShuffle, wishes: wishes && i === 0 })).join('') : emptyHtml}
  </div>`;
}
