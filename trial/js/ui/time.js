// ui/time.js — 空き時間から探す
import { esc, icon } from './dom.js';
import { STR } from '../strings.js';

const T = STR.time;
const stepper = (key, value) => `<div class="stepper"><span>${esc(T[key])}</span>
  <button type="button" class="stepper__btn" data-action="time-step" data-key="${key}" data-dir="-1" aria-label="${esc(T.minus(T[key]))}">−</button>
  <b aria-live="polite">${value}<small>${esc(T.min)}</small></b>
  <button type="button" class="stepper__btn" data-action="time-step" data-key="${key}" data-dir="1" aria-label="${esc(T.plus(T[key]))}">＋</button></div>`;

/** props: { t, count, walk（往復に使える分）, nearest（いちばん近い店の合計） } */
export function timeTemplate({ t, count, walk }) {
  const seg = (key, min) => (min > 0 ? `<span class="timebar__seg timebar__seg--${key}" style="--w:${min}"><b>${min}</b>${esc(T.short[key])}</span>` : '');
  return `<div class="page time">
    <header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(T.title)}</h1></header>
    <div class="time__free"><button type="button" class="time__big" data-action="time-step" data-key="free" data-dir="-1" aria-label="${esc(T.minus(T.free))}">−</button>
      <p aria-live="polite"><b>${t.free}</b>${esc(T.min)}</p>
      <button type="button" class="time__big" data-action="time-step" data-key="free" data-dir="1" aria-label="${esc(T.plus(T.free))}">＋</button></div>
    <div class="time__quick">${[30, 45, 60, 90].map((m) => `<button type="button" class="chip ${t.free === m ? 'is-on' : ''}" aria-pressed="${t.free === m}" data-action="time-free" data-value="${m}">${m}${esc(T.min)}</button>`).join('')}</div>
    <div class="timebar" role="img" aria-label="${esc(T.barLabel(Math.max(0, walk), t.wait, t.eat, t.spare))}">${seg('walk', Math.max(0, walk))}${seg('wait', t.wait)}${seg('eat', t.eat)}${seg('spare', t.spare)}</div>
    <p class="field__note">${esc(walk > 0 ? T.walkNote(Math.floor(walk / 2)) : T.tooShort)}</p>
    <fieldset class="fsec"><legend class="fsec__label">${esc(T.budget)}</legend><div class="segment" role="radiogroup" aria-label="${esc(T.budget)}">${[0, 500, 800, 1000].map((v) => `<button type="button" role="radio" class="segment__opt ${t.budget === v ? 'is-on' : ''}" aria-checked="${t.budget === v}" data-action="time-budget" data-value="${v}">${esc(v ? T.under(v) : T.any)}</button>`).join('')}</div></fieldset>
    <details class="time__more"><summary>${esc(T.more)}</summary>${['wait', 'eat', 'spare'].map((k) => stepper(k, t[k])).join('')}</details>
    <div class="time__go"><button type="button" class="btn btn--primary btn--block" data-action="time-go" ${count ? '' : 'disabled'}>${esc(count ? T.go(count) : T.none)}</button>
      <p class="field__note">${esc(T.caution)}</p></div>
  </div>`;
}
