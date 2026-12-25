// ui/pin.js — 地図のピンの HTML（見た目は css/components/pin.css）
//   店：料理の絵と値段。値段は、となりのピンと重ならないときだけ出す（js/map.js の layoutPins）
//   キャンパス：墨色の角丸の札＋小さな三角。引いた地図では小さな丸
import { esc, lines, toElement } from './dom.js';
import { dishSvg } from './art.js';
import { STR } from '../strings.js';

export function createShopPin({ shop, label, closed, iconName }) {
  return toElement(`<div class="pin ${closed ? 'pin--closed' : ''}" role="img" aria-label="${esc([shop.name, label, closed ? STR.map.pinClosed : ''].filter(Boolean).join(' '))}">
    <span class="pin__bubble">${dishSvg(iconName)}<span class="pin__label">${esc(label)}</span></span>
  </div>`);
}

/** 近いお店をまとめたピン（絵は、いちばん大学に近いお店のもの） */
export function createClusterPin({ iconName, count, label, closed }) {
  return toElement(`<div class="pin pin--cluster ${closed ? 'pin--closed' : ''}" role="img" aria-label="${esc(label)}">
    <span class="pin__bubble">${dishSvg(iconName)}<b class="pin__count">${count}<small class="sp">${esc(STR.map.clusterUnit)}</small></b></span>
  </div>`);
}

/** offset: { x, y } 札の下の三角の先が、地点から右へ x、下へ y の位置に来る */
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

/** 徒歩○分の輪に付ける小さな文字 */
export const createRingLabel = (text) => toElement(`<div class="ring-label">${esc(text)}</div>`);

/** ピンを上下にずらす量（px）。ずらしたら、本当の場所まで線を出す */
export function setPinShift(el, dy) {
  el.classList.toggle('pin--shift', dy !== 0);
  el.style.setProperty('--dy', `${dy}px`);
  el.style.setProperty('--len', `${Math.abs(dy)}px`);
  el.style.setProperty('--from', `${Math.min(0, dy)}px`);
}

export const createUserPin = () => toElement('<div class="pin-user"></div>');
