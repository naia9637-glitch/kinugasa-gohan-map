// ui/shop.js — お店の小さな部品（徒歩と営業の1行・品と値段・保存のボタン）
import { esc, icon } from './dom.js';
import { payPrice, isSideDish } from '../data.js';
import { STR } from '../strings.js';

const C = STR.common;

/** 営業の状態の短い言葉。分からないときは空 */
export function openText(info) {
  if (info.allDay) return C.allDay;
  if (info.state === 'open') return info.until ? C.openUntil(info.until) : C.open;
  if (info.state === 'closed') return info.next ? C.opensAt(info.next) : C.closed;
  return C.unknown;
}

/** スマホ：営業の状態を、言葉と色の両方で。時刻は折れないように1つのまとまりにする */
export function statusHtml(info) {
  const kind = info.state === 'open' ? (info.soon ? 'soon' : 'open') : info.state;
  const time = info.allDay ? '' : info.until ? C.statusUntil(info.until) : info.next ? C.statusFrom(info.next) : '';
  return `<span class="status status--${kind}"><b>${esc(info.allDay ? C.allDay : C.status[kind])}</b>${time ? `<span>・${esc(time)}</span>` : ''}</span>`;
}

/** 学割があれば「学割750円」、なければ「850円」 */
export const payText = (p) => (p.studentPrice !== null ? `${C.studentPrice}${STR.yen(p.studentPrice)}` : STR.yen(p.price));

/** いちばんのおすすめの値段。学割と通常の値段は、1か所にまとめる。わからないときは、わからないと書く */
export function priceHtml(shop) {
  const p = shop.picks[0];
  if (payPrice(shop) !== null) {
    const sub = p.studentPrice !== null ? (p.price !== null ? C.regularPrice(p.price) : '') : isSideDish(shop) ? C.budgetHint(shop.budget) : '';
    return `<b class="cost">${esc(payText(p))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
  }
  return `<b class="cost cost--none">${esc(shop.priceNote || C.noPrice)}</b>${shop.budget !== null ? `<span>${esc(C.budgetHint(shop.budget))}</span>` : ''}`;
}

/** 閉店が近いとき：着く時刻と、閉店までの分。arr は data.js の arrival() */
export function arriveHtml(info, arr) {
  if (info.state !== 'open' || info.allDay || !arr) return '';
  if (arr.state === 'closed') return `<p class="arrive">${esc(C.arriveClosed(arr.at))}</p>`;
  return arr.state === 'tight' || info.soon ? `<p class="arrive">${esc(C.arrive(arr.at, arr.left))}</p>` : '';
}

/** 徒歩○分と営業の状態（1行の文字） */
export function shopMeta(shop, info) {
  return `<span class="meta sp"><span>${esc(C.walk(shop.walkMin))}</span>${statusHtml(info)}</span><span class="meta pc"><span>${esc(C.walk(shop.walkMin))}</span>${openText(info) ? `<span class="${info.state === 'closed' ? 'is-closed' : ''}">${esc(openText(info))}</span>` : ''}</span>`;
}

/** 品と値段（例「衣笠丼 800円」） */
export function pickLine(shop) {
  const p = shop.picks[0];
  if (!p) return shop.genre ? esc(shop.genre) : '';
  return `<span class="row__item">${esc(p.item)}</span>${payPrice(shop) !== null ? `<span class="price">${esc(payText(p))}</span>` : `<span class="price price--none sp">${esc(shop.priceNote || C.noPrice)}</span>`}`;
}

/** 写真があるときだけ出す。無いときは場所も取らない */
export function photo(shop, cls) {
  const p = shop.picks?.find((x) => x.image);
  return p ? `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.item)}" loading="lazy" decoding="async">` : '';
}

/** 保存のしおり。アイコンだけだと意味が伝わりにくいので、文字も必ず出す */
export function saveButton(shop, saved, { extra = '' } = {}) {
  const label = saved ? STR.detail.unsave : STR.detail.save;
  return `<button type="button" class="iconbtn savebtn ${saved ? 'is-saved' : ''} ${extra}" data-action="toggle-save" data-id="${esc(shop.id)}"
    data-longpress="pick-list" aria-pressed="${saved}" aria-label="${esc(`${shop.name}：${label}`)}">${icon('bookmark', saved ? 'icon--filled' : '')}<span>${esc(saved ? STR.detail.saved : STR.detail.save)}</span></button>`;
}

/** 徒歩の起点の切り替え（大学から ⇄ 今いる所から） */
export function originButton(fromHere, extra = '', text = fromHere ? C.fromHere : C.fromCampus) {
  return `<button type="button" class="originbtn ${fromHere ? 'is-on' : ''} ${extra}" data-action="toggle-origin" aria-pressed="${fromHere}" aria-label="${esc(C.originLabel(fromHere))}">${icon('locate', 'icon--sm')}${esc(text)}${icon('swap', 'icon--sm sp originbtn__swap')}</button>`;
}
