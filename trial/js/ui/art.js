// ui/art.js — 料理の絵。自分の写真 → お店の写真（picks[].image）→ 種類の絵 の順に使う
import { esc } from './dom.js';
import { dishOf, toneOf } from '../dishes.js';
import { STR } from '../strings.js';

export const dishSvg = (dish, cls = '') => `<svg class="dish ${cls}" viewBox="0 0 200 200" aria-hidden="true"><use href="#dish-${dish}"></use></svg>`;

const photoOf = (shop) => {
  if (shop?.myPhoto) return { image: shop.myPhoto, item: shop.mine[0].item };
  return shop?.picks?.find((x) => x.image);
};

/** 大きな面（色＋料理）。写真があれば写真で埋める。別の店舗で撮った写真には、写真の上にそう書く */
export function shopArt(shop, cls = '') {
  const p = photoOf(shop);
  const dish = dishOf(shop);
  return `<div class="art tone--${toneOf(dish)} ${cls}">${p ? `<img class="art__photo" src="${esc(p.image)}" alt="${esc(p.item)}">${p.credit?.note ? `<span class="art__ref">${esc(STR.common.chainPhoto)}</span>` : ''}` : dishSvg(dish)}</div>`;
}

/** 一覧の小さな丸い絵 */
export function shopThumb(shop) {
  const p = photoOf(shop);
  return `<span class="thumb">${p ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : dishSvg(dishOf(shop))}</span>`;
}
