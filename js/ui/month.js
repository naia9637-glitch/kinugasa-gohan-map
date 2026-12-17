// ui/month.js — 月まとめカード
import { esc, icon, lines } from './dom.js';
import { shopDish } from './dish.js';
import { STR } from '../strings.js';

const M = STR.month;

/** props: { y, m, summary, typeName } */
export function monthTemplate({ y, m, summary, typeName }) {
  return `<div class="page page--month month">
    <header class="topbar">
      <button type="button" class="iconbtn iconbtn--white" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
      <h1 class="topbar__title">${esc(M.title(m))}</h1>
      <span class="topbar__spacer"></span>
    </header>
    <section class="monthcard tone--sun" id="month-card">
      <span class="monthcard__dot tone--tomato" aria-hidden="true"></span>
      ${shopDish(summary.topShop, 'md', { extra: 'monthcard__dish' })}
      <p class="monthcard__title">${lines(M.cardTitle(y, m))}</p>
      <p class="monthcard__count"><span class="monthcard__num">${summary.shopCount}</span><span class="monthcard__unit">${esc(M.countUnit)}</span></p>
      <dl class="monthcard__facts">
        <div class="monthcard__fact monthcard__fact--wide"><dt>${esc(M.topShop)}</dt><dd><span class="monthcard__shop">${esc(summary.topShop.name)}</span><span class="monthcard__times">${esc(M.topCount(summary.topCount))}</span></dd></div>
        <div class="monthcard__fact"><dt>${esc(M.style)}</dt><dd>${esc(M.styleValue[summary.topStyle] || summary.topStyle)}</dd></div>
        <div class="monthcard__fact"><dt>${esc(M.firstTastes)}</dt><dd>${esc(M.firstValue(summary.firstTastes))}</dd></div>
      </dl>
      ${typeName ? `<p class="monthcard__type">${esc(typeName)}</p>` : ''}
      <p class="monthcard__foot">${esc(M.footer)}</p>
    </section>
    <div class="actionbar">
      <button type="button" class="btn btn--light" data-action="month-save">${icon('download', 'icon--sm')}${esc(M.saveImage)}</button>
      <button type="button" class="btn btn--primary" data-action="month-share">${icon('share', 'icon--sm')}${esc(M.story)}</button>
    </div>
  </div>`;
}
