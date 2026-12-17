// ui/compare.js — どっち派？（好みを育てる）
import { esc, icon, lines } from './dom.js';
import { dishTemplate } from './dish.js';
import { groupOfType, groupTone } from '../groups.js';
import { STR } from '../strings.js';

const C = STR.compare;

function axisText(code) {
  return [C.mainWord[code[0]], C.axisWords[code[0]], C.axisWords[code[1]]].join('・');
}

function card(type) {
  return `<button type="button" class="vscard" data-action="compare-pick" data-code="${esc(type.code)}" aria-label="${esc(C.pick(type.dish))}">
    <span class="vscard__text">
      <span class="vscard__name">${esc(type.dish)}</span>
      <span class="vscard__axis"><span class="gtag__dot tone--${groupTone(groupOfType(type.code))}" aria-hidden="true"></span>${esc(axisText(type.code))}</span>
    </span>
    ${dishTemplate({ size: 'md', alt: type.dish, extra: 'vscard__dish' })}
  </button>`;
}

/** props: { pair, index, total } */
export function compareTemplate({ pair, index, total }) {
  return `<div class="page page--compare compare">
    <header class="topbar">
      <button type="button" class="iconbtn iconbtn--white" data-action="compare-quit" aria-label="${esc(STR.common.close)}">${icon('close')}</button>
      <span class="progress" aria-label="${esc(C.progress(index + 1, total))}">
        <span class="progress__bar">${Array.from({ length: total }, (_, i) => `<span class="progress__seg ${i <= index ? 'is-done' : ''}"></span>`).join('')}</span>
        <span class="progress__text">${esc(C.progress(index + 1, total))}</span>
      </span>
    </header>
    <p class="compare__label">${esc(C.label)}</p>
    <h1 class="page__title">${lines(C.title)}</h1>
    <div class="compare__cards">
      ${card(pair[0])}
      <span class="vs" aria-hidden="true">${esc(C.vs)}</span>
      ${card(pair[1])}
    </div>
    <div class="compare__foot">
      <button type="button" class="btn btn--light" data-action="compare-both">${esc(C.both)}</button>
      <button type="button" class="btn btn--text" data-action="compare-quit">${esc(C.quit)}</button>
    </div>
  </div>`;
}
