// ui/filter.js — しぼりこみのシート（filters.js の配列から描く）
import { esc, icon } from './dom.js';
import { STR } from '../strings.js';

const F = STR.filter;

function sectionTemplate(sec, values) {
  if (sec.type === 'chips') {
    const v = values[sec.id] || [];
    return `<fieldset class="fsec"><legend class="fsec__label">${esc(sec.label)}</legend>
      <div class="fsec__chips">${sec.options.map((o) => {
        const on = v.includes(o.value);
        return `<button type="button" class="chip ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="draft-chip" data-section="${esc(sec.id)}" data-value="${esc(o.value)}">${on ? icon('check', 'icon--sm') : ''}${esc(o.label)}</button>`;
      }).join('')}</div></fieldset>`;
  }
  if (sec.type === 'segment') {
    const v = values[sec.id] || '';
    return `<fieldset class="fsec"><legend class="fsec__label">${esc(sec.label)}</legend>
      <div class="segment" role="radiogroup" aria-label="${esc(sec.label)}">${sec.options.map((o) => {
        const on = v === o.value;
        return `<button type="button" role="radio" class="segment__opt ${on ? 'is-on' : ''}" aria-checked="${on}" data-action="draft-segment" data-section="${esc(sec.id)}" data-value="${esc(o.value)}">${esc(o.label)}</button>`;
      }).join('')}</div></fieldset>`;
  }
  return `<div class="fsec fsec--switches">${sec.options.map((o) => {
    const on = !!values[o.value];
    return `<button type="button" role="switch" class="switchrow" aria-checked="${on}" data-action="draft-switch" data-value="${esc(o.value)}">
      <span class="switchrow__text"><span class="switchrow__label">${esc(o.label)}</span>${o.note ? `<span class="switchrow__note">${esc(o.note)}</span>` : ''}</span>
      <span class="switch ${on ? 'is-on' : ''}" aria-hidden="true"><span class="switch__knob"></span></span>
    </button>`;
  }).join('')}</div>`;
}

export function filterSheetTemplate({ sections, values, count }) {
  return `<div class="fsheet" role="dialog" aria-modal="true" aria-labelledby="fsheet-title">
    <div class="fsheet__grip" aria-hidden="true"></div>
    <header class="fsheet__head">
      <button type="button" class="iconbtn" data-action="close-filter" aria-label="${esc(STR.common.close)}">${icon('close')}</button>
      <h2 class="fsheet__title" id="fsheet-title">${esc(F.title)}</h2>
      <button type="button" class="btn btn--link" data-action="reset-filter">${esc(F.reset)}</button>
    </header>
    <div class="fsheet__body">${sections.map((s) => sectionTemplate(s, values)).join('')}</div>
    <footer class="fsheet__foot">
      <button type="button" class="btn btn--primary btn--block" data-action="apply-filter" ${count ? '' : 'disabled'}>${esc(count ? F.show(count) : F.none)}</button>
    </footer>
  </div>`;
}
