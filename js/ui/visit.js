// ui/visit.js — 行った記録（10秒で終わるように）
import { esc, icon, lines } from './dom.js';
import { shopDish } from './dish.js';
import { STR } from '../strings.js';

const V = STR.visit;
const RATING_TONES = { again: 'tomato', ok: 'sun', no: 'white' };

/** props: { shop, draft, now } */
export function visitTemplate({ shop, draft, now }) {
  const items = shop.picks.map((p) => p.item);
  const extra = draft.items.filter((it) => !items.includes(it));
  return `<div class="page page--visit visit">
    <header class="topbar">
      <button type="button" class="iconbtn iconbtn--white" data-action="back" aria-label="${esc(STR.common.close)}">${icon('close')}</button>
      <button type="button" class="btn btn--text" data-action="back">${esc(STR.common.later)}</button>
    </header>
    <p class="visit__shop">${shopDish(shop, 'xs')}<span>${esc(V.when(shop.name, now))}</span></p>
    <h1 class="page__title">${esc(V.title)}</h1>
    <div class="visit__tiles" role="radiogroup" aria-label="${esc(V.title)}">
      ${Object.keys(V.ratings).map((r) => {
        const on = draft.rating === r;
        return `<button type="button" role="radio" aria-checked="${on}" class="tile tone--${RATING_TONES[r]} ${on ? 'is-on' : ''}" data-action="visit-rating" data-value="${r}" aria-label="${esc(V.ratingLabels[r])}">
          ${on ? `<span class="tile__check">${icon('check', 'icon--sm')}</span>` : ''}<span class="tile__label">${lines(V.ratings[r])}</span></button>`;
      }).join('')}
    </div>
    <fieldset class="fsec">
      <legend class="fsec__label">${esc(V.ate)}</legend>
      <div class="fsec__chips">
        ${[...items, ...extra].map((it) => {
          const on = draft.items.includes(it);
          return `<button type="button" class="chip chip--white ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="visit-item" data-value="${esc(it)}">${on ? icon('check', 'icon--sm') : ''}${esc(it)}</button>`;
        }).join('')}
        <button type="button" class="chip chip--soft" data-action="visit-other" aria-expanded="${draft.showOther}">${icon('plus', 'icon--sm')}${esc(V.other)}</button>
      </div>
      ${draft.showOther ? `<div class="field field--inline">
        <input class="field__input" type="text" id="visit-other" data-input="visit-other" value="${esc(draft.other)}" placeholder="${esc(V.otherPlaceholder)}" aria-label="${esc(V.otherPlaceholder)}" maxlength="40">
        <button type="button" class="btn btn--dark btn--sm" data-action="visit-other-add">${icon('plus', 'icon--sm')}</button>
      </div>` : ''}
    </fieldset>
    <label class="field">
      <span class="sr-only">${esc(V.note)}</span>
      <textarea class="field__input field__input--area" data-input="visit-note" placeholder="${esc(`${V.note}\n${V.notePlaceholder}`)}" maxlength="200">${esc(draft.note)}</textarea>
    </label>
    <div class="actionbar actionbar--single">
      <button type="button" class="btn btn--primary btn--block" data-action="visit-submit">${esc(V.submit)}</button>
    </div>
  </div>`;
}
