// ui/dish.js — 料理の面。絵が入る場所はすべてこの部品で描く。
//   size: 'xs'(44px) | 'sm'(76px) | 'md'(118px) | 'lg'(200px以上)
//   image: 画像のパス（shops.json の picks[].image）。空なら絵の代わりの面だけ
//   alt:   料理名（画像の alt 用）
//   onColor: 色の面の上に置くとき。画像が無ければ何も出さない
// 絵の代わりの面は色を付けない（生成りのグレー）。飾りなので読み上げには出さない。
import { esc } from './dom.js';

export function dishTemplate({ size = 'sm', image = '', alt = '', onColor = false, extra = '' } = {}) {
  if (image) {
    return `<span class="dish dish--${size} dish--image ${extra}"><img class="dish__img" src="${esc(image)}" alt="${esc(alt)}" loading="lazy" decoding="async"></span>`;
  }
  if (onColor) return '';
  return `<span class="dish dish--${size} ${extra}" aria-hidden="true"></span>`;
}

/** 店の1品目の料理の面 */
export function shopDish(shop, size, opts = {}) {
  const pick = shop?.picks?.[0];
  return dishTemplate({ size, image: pick?.image || '', alt: pick?.item || shop?.name || '', ...opts });
}
