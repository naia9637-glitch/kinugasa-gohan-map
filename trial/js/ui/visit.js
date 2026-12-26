// ui/visit.js — 行った記録
import { esc, icon } from './dom.js';
import { STR } from '../strings.js';

const V = STR.visit;

/** props: { shop, draft } */
export function visitTemplate({ shop, draft }) {
  const items = shop.picks.map((p) => p.item);
  const extra = draft.items.filter((it) => !items.includes(it));
  return `<div class="page page--visit visit">
    <header class="topbar">
      <button type="button" class="iconbtn" data-action="back" aria-label="${esc(STR.common.close)}">${icon('close')}<span>${esc(STR.common.close)}</span></button>
    </header>
    <h1 class="page__title">${esc(shop.name)}</h1>
    <div class="fsec" role="radiogroup" aria-label="${esc(V.title)}"><p class="fsec__label">${esc(V.title)}</p>
      <div class="segment">${Object.keys(V.ratings).map((r) => {
        const on = draft.rating === r;
        return `<button type="button" role="radio" aria-checked="${on}" class="segment__opt ${on ? 'is-on' : ''}" data-action="visit-rating" data-value="${r}">${esc(V.ratingLabels[r])}</button>`;
      }).join('')}</div>
    </div>
    <fieldset class="fsec">
      <legend class="fsec__label">${esc(V.ate)}</legend>
      <div class="fsec__chips">
        ${[...items, ...extra].map((it) => {
          const on = draft.items.includes(it);
          return `<button type="button" class="chip ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="visit-item" data-value="${esc(it)}">${esc(it)}</button>`;
        }).join('')}
        <button type="button" class="chip" data-action="visit-other" aria-expanded="${draft.showOther}">${icon('plus', 'icon--sm')}${esc(V.other)}</button>
      </div>
      ${draft.showOther ? `<div class="field field--inline">
        <input class="field__input" type="text" id="visit-other" data-input="visit-other" value="${esc(draft.other)}" placeholder="${esc(V.otherPlaceholder)}" aria-label="${esc(V.otherPlaceholder)}" maxlength="40">
        <button type="button" class="btn" data-action="visit-other-add">${esc(V.otherAdd)}</button>
      </div>` : ''}
    </fieldset>
    <label class="field"><span class="field__label">${esc(V.note)}</span>
      <textarea class="field__input field__input--area" data-input="visit-note" placeholder="${esc(V.notePlaceholder)}" maxlength="200">${esc(draft.note)}</textarea></label>
    <p class="field__note">${esc(V.ratingNote)}</p>
    <div class="actionbar actionbar--1">
      <button type="button" class="btn btn--primary" data-action="visit-submit">${esc(V.submit)}</button>
    </div>
  </div>`;
}
