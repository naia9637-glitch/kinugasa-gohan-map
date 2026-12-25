// ui/month.js — 月のまとめ。食べたお皿を並べる
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { STR } from '../strings.js';

const M = STR.month;

/** props: { m, summary, dishes: [絵の名前] } */
export function monthTemplate({ m, summary, dishes }) {
  return `<div class="month tone--sun">
    <button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
    <h1>${esc(M.title(m))}</h1>
    <p class="month__count"><b class="monthcard__num">${summary.shopCount}</b>${esc(M.countUnit)}</p>
    <div class="month__plates" data-n="${Math.min(dishes.length, 12)}">${dishes.slice(0, 12).map((d) => dishSvg(d)).join('')}</div>
    <p class="month__top">${esc(M.topShop)}<b>${esc(summary.topShop.name)}</b></p>
    <div class="month__act"><button type="button" class="btn btn--primary" data-action="month-share">${icon('share')}${esc(M.story)}</button>
      <button type="button" class="btn" data-action="month-save">${esc(M.saveImage)}</button></div>
  </div>`;
}
