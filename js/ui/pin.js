// ui/pin.js — 地図のピンの HTML（見た目は css/components/pin.css）
//   店：値段の丸形。色は店の味のグループ（map.js が tokens.css の値を --pin-fill に入れる）
//       選んだ店だけ、料理の面（sm）と黒い値段の札になる
//   キャンパス：墨色の角丸の札＋小さな三角。引いた地図では小さな丸
import { esc, lines, toElement } from './dom.js';
import { shopDish } from './dish.js';

export function createShopPin({ shop, label, closed }) {
  return toElement(`<div class="pin ${closed ? 'pin--closed' : ''}" role="img" aria-label="${esc(`${shop.name} ${label}`)}">
    <span class="pin__bubble">${esc(label)}</span>
    <span class="pin__dot"></span>
    <span class="pin__selected">${shopDish(shop, 'sm', { extra: 'pin__dish' })}<span class="pin__tag">${esc(label)}</span></span>
  </div>`);
}

/** offset: { x, y } 札の右下の角が、地点から右へ x、下へ y の位置に来る */
export function createCampusPin({ label, offset }) {
  const el = toElement(`<div class="campus-pin" aria-label="${esc(label.join(''))}" role="img">
    <span class="campus-pin__tag">${lines(label)}</span>
    <span class="campus-pin__dot"></span>
  </div>`);
  setCampusOffset(el, offset);
  return el;
}

/** 札をずらす量は位置で変わる値なので、インラインの CSS 変数で入れる（例外） */
export function setCampusOffset(el, { x, y }) {
  el.style.setProperty('--off-x', `${x}px`);
  el.style.setProperty('--off-y', `${y}px`);
}

export const createUserPin = () => toElement('<div class="pin-user"></div>');
