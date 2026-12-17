// ui/welcome.js — はじめの5問と、タイプの結果
import { esc, icon } from './dom.js';
import { dishTemplate } from './dish.js';
import { groupOfType, groupTone } from '../groups.js';
import { STR } from '../strings.js';

const W = STR.welcome;
const TILE_TONES = ['tomato', 'sun', 'mint', 'pink'];

/** props: { step, total, question, answer } */
export function questionTemplate({ step, total, question, answer }) {
  const n = question.options.length;
  return `<div class="page page--welcome welcome">
    <header class="topbar">
      ${step > 0 ? `<button type="button" class="iconbtn iconbtn--white" data-action="welcome-back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>` : '<span class="topbar__spacer"></span>'}
      <span class="progress" aria-label="${esc(W.progress(step + 1, total))}">
        <span class="progress__bar">${Array.from({ length: total }, (_, i) => `<span class="progress__seg ${i <= step ? 'is-done' : ''}"></span>`).join('')}</span>
        <span class="progress__text">${esc(W.progress(step + 1, total))}</span>
      </span>
    </header>
    <h1 class="page__title welcome__q" id="welcome-q" tabindex="-1">${esc(question.title)}</h1>
    <div class="tiles tiles--${n}" role="radiogroup" aria-labelledby="welcome-q">
      ${question.options.map((o, i) => {
        const on = answer === o.value;
        return `<button type="button" role="radio" aria-checked="${on}" class="tile tile--answer tone--${TILE_TONES[i % 4]} ${on ? 'is-on' : ''}" data-action="welcome-answer" data-value="${esc(o.value)}">
          ${on ? `<span class="tile__check">${icon('check', 'icon--sm')}</span>` : ''}<span class="tile__label">${esc(o.label)}</span></button>`;
      }).join('')}
    </div>
  </div>`;
}

/** タイプの結果（はじめの5問のあと・わたしの「タイプを見る」） props: { type, fromWelcome } */
export function typeResultTemplate({ type, fromWelcome }) {
  const tone = groupTone(groupOfType(type.code));
  return `<div class="page page--type typeresult">
    <section class="typepanel tone--${tone}" id="type-card">
      <header class="topbar">
        ${fromWelcome ? '<span class="topbar__spacer"></span>' : `<button type="button" class="iconbtn iconbtn--white" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>`}
      </header>
      <p class="typepanel__label">${esc(W.resultLabel)}・${esc(type.code)}</p>
      <h1 class="typepanel__name">${esc(type.name)}</h1>
      <p class="typepanel__axes">${esc(type.axes)}</p>
      ${dishTemplate({ size: 'lg', onColor: true, alt: type.dish })}
      <p class="typepanel__catch">${esc(type.catch)}</p>
    </section>
    <div class="typeresult__body">
      <p class="typeresult__dish">${esc(type.dish)}</p>
      <p class="typeresult__desc">${esc(type.desc)}</p>
      <div class="stack">
        <a class="btn btn--primary btn--block" href="#today" data-action="welcome-done">${esc(W.toToday)}</a>
        <button type="button" class="btn btn--light btn--block" data-action="save-type-image">${icon('download', 'icon--sm')}${esc(W.saveImage)}</button>
      </div>
    </div>
  </div>`;
}
