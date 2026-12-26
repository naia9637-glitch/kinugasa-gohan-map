// ui/welcome.js — タイプ診断（5問）と、その結果
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { dishOfFood, toneOf } from '../dishes.js';
import { STR } from '../strings.js';

const W = STR.welcome;
const TONES = ['tomato', 'sun', 'mint', 'pink', 'sky'];
const DISHES = ['don', 'men', 'yakitori', 'inari', 'nabe'];

/** props: { step, total, question, answer } */
export function questionTemplate({ step, total, question, answer }) {
  return `<div class="quiz tone--${TONES[step % 5]}">
    <header class="quiz__bar"><button type="button" class="round" data-action="${step > 0 ? 'welcome-back' : 'back'}" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
      <p class="quiz__pos" aria-label="${esc(W.progress(step + 1, total))}">${Array.from({ length: total }, (_, i) => `<i class="${i <= step ? 'is-on' : ''}"></i>`).join('')}</p></header>
    ${dishSvg(DISHES[step % 5], 'quiz__dish')}
    <h1 id="welcome-q" tabindex="-1">${esc(question.title)}</h1>
    <div class="quiz__opts" role="radiogroup" aria-labelledby="welcome-q">${question.options.map((o) => {
      const on = answer === o.value;
      return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'is-on' : ''}" data-action="welcome-answer" data-value="${esc(o.value)}">${esc(o.label)}</button>`;
    }).join('')}</div>
  </div>`;
}

/** props: { type, fromWelcome } */
export function typeResultTemplate({ type, fromWelcome }) {
  const dish = (dishOfFood(type.dish) || 'plate');
  return `<div class="typecard tone--${toneOf(dish)}">
    ${fromWelcome ? '' : `<button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>`}
    ${dishSvg(dish, 'typecard__dish')}
    <p class="typecard__code">${esc(type.code)}</p>
    <h1>${esc(type.name)}</h1>
    <p class="typecard__catch">${esc(type.catch)}</p>
    <div class="typecard__more"><p>${esc(type.desc)}</p><p class="typecard__use">${esc(STR.me.typeUse)}</p>
      <div class="stack"><button type="button" class="btn btn--primary" data-action="save-type-image">${icon('share')}${esc(W.saveImage)}</button>
      <button type="button" class="btn" data-action="welcome-done">${esc(W.toToday)}</button></div></div>
  </div>`;
}
