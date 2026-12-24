// ui/art.js — 料理の絵。お店に写真（picks[].image）があれば写真、無ければ種類の絵
import { esc } from './dom.js';
import { dishOf, toneOf } from '../dishes.js';

export const dishSvg = (dish, cls = '') => `<svg class="dish ${cls}" viewBox="0 0 200 200" aria-hidden="true"><use href="#dish-${dish}"></use></svg>`;

/** 大きな面（色＋料理）。写真があれば写真で埋める */
export function shopArt(shop, cls = '') {
  const p = shop.picks?.find((x) => x.image);
  const dish = dishOf(shop);
  return `<div class="art tone--${toneOf(dish)} ${cls}">${p ? `<img class="art__photo" src="${esc(p.image)}" alt="${esc(p.item)}">` : dishSvg(dish)}</div>`;
}

/** 一覧の小さな丸い絵 */
export function shopThumb(shop) {
  const p = shop?.picks?.find((x) => x.image);
  return `<span class="thumb">${p ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : dishSvg(dishOf(shop))}</span>`;
}
