// ui/ask.js — ホーム。食べたい絵を押すだけ
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { toneOf } from '../dishes.js';
import { bellTemplate } from './news.js';
import { STR } from '../strings.js';

const A = STR.ask;

/** props: { withs, foods: [{ value, label, count }], answers, visitShop, unread } */
export function askTemplate({ withs, foods, answers, visitShop, unread }) {
  return `<div class="ask">
    <header class="ask__head">
      <div class="ask__title"><h1>${esc(A.title)}</h1><p>${esc(A.lead)}</p></div>
      ${bellTemplate(unread)}
    </header>
    <div class="ask__sub"><div class="toggle" role="group" aria-label="${esc(A.withLabelOptional)}">${withs.map((o) => {
        const on = answers.with === o.value;
        return `<button type="button" class="${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="ask-with" data-value="${o.value}">${esc(o.label)}</button>`;
      }).join('')}</div>
      <a class="ask__match" href="#match">${esc(STR.match.entry)}${icon('chevron-right', 'icon--sm')}</a></div>
    ${visitShop ? `<div class="notice"><a href="#visit=${encodeURIComponent(visitShop.id)}">${esc(A.visitPrompt(visitShop.name))}</a>
      <button type="button" class="iconbtn" data-action="dismiss-visit" aria-label="${esc(STR.common.close)}">${icon('close')}</button></div>` : ''}
    <div class="ask__foods">${foods.map((f) => `<button type="button" class="food tone--${toneOf(f.value)}" data-action="ask-food" data-value="${f.value}" aria-label="${esc(f.label)}">
      <span class="food__name">${esc(f.label)}</span>${dishSvg(f.value)}</button>`).join('')}</div>
    <div class="ask__foot"><button type="button" class="ask__any" data-action="ask-food" data-value="">${icon('dice')}${esc(A.any)}</button><a class="ask__any ask__time" href="#time">${icon('clock')}${esc(STR.time.entry)}</a></div>
  </div>`;
}
