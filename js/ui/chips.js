// ui/chips.js — 絞り込みのチップ（定義は js/filters.js）と並べ替えの切り替え
import { esc, icon } from './dom.js';

/**
 * props: { filters, values, shops, labels: { group, clear } }
 */
export function chipsTemplate({ filters, values, shops, labels }) {
  const anyOn = Object.values(values).some(Boolean);
  const chips = filters.map((f) => {
    const v = values[f.id];
    if (f.type === 'toggle') {
      return `<button type="button" class="chip${v ? ' chip--on' : ''}" aria-pressed="${v ? 'true' : 'false'}"
        data-action="toggle-filter" data-filter="${esc(f.id)}">${esc(f.label)}</button>`;
    }
    const options = f.options(shops);
    const current = options.find((o) => o.value === v);
    return `<label class="chip chip--select${current ? ' chip--on' : ''}">
      <span class="chip__label">${esc(current ? current.label : f.label)}</span>${icon('chevron-down', 'icon--sm')}
      <select class="chip__select" data-action="set-filter" data-filter="${esc(f.id)}" aria-label="${esc(f.label)}">
        <option value="">${esc(f.allLabel)}</option>
        ${options.map((o) => `<option value="${esc(o.value)}"${o.value === v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>
    </label>`;
  }).join('');
  const clear = anyOn
    ? `<button type="button" class="chip chip--clear" data-action="clear-filters">${esc(labels.clear)}</button>`
    : '';
  return `<div class="chips" role="group" aria-label="${esc(labels.group)}"><div class="chips__track">${chips}${clear}</div></div>`;
}

/** 並べ替え（近い順／安い順）。props: { sort, options: [{value,label}], label } */
export function sortTemplate({ sort, options, label }) {
  return `<div class="chip-group" role="radiogroup" aria-label="${esc(label)}">
    ${options.map((o) => `<button type="button" role="radio" class="chip${o.value === sort ? ' chip--on' : ''}"
      aria-checked="${o.value === sort ? 'true' : 'false'}" data-action="sort" data-sort="${esc(o.value)}">${esc(o.label)}</button>`).join('')}
  </div>`;
}
