// ui/match.js — 4問で、今日の3軒：質問の画面と、結果の画面
import { esc, icon } from './dom.js';
import { dishSvg, shopArt, shopThumb } from './art.js';
import { priceHtml, statusHtml, saveButton } from './shop.js';
import { STR } from '../strings.js';

const M = STR.match;
const LOOK = [['sky', 'nabe'], ['sun', 'don'], ['tomato', 'men'], ['mint', 'teishoku']];

/** props: { step, total, question, answer } */
export function matchQuestionTemplate({ step, total, question, answer }) {
  const [tone, dish] = LOOK[step % LOOK.length];
  return `<div class="quiz quiz--today tone--${tone}">
    <header class="quiz__bar"><button type="button" class="round" data-action="${step > 0 ? 'match-back' : 'back'}" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
      <p class="quiz__pos" role="img" aria-label="${esc(M.progress(step + 1, total))}">${Array.from({ length: total }, (_, i) => `<i class="${i <= step ? 'is-on' : ''}"></i>`).join('')}</p></header>
    ${dishSvg(dish, 'quiz__dish')}
    <h1 id="match-q" tabindex="-1">${esc(question.title)}</h1>
    <div class="quiz__opts ${question.options.length > 3 ? 'quiz__opts--four' : ''}" role="radiogroup" aria-labelledby="match-q">${question.options.map((o) => {
      const on = answer === o.value;
      return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'is-on' : ''}" data-action="match-answer" data-value="${esc(o.value)}">${esc(o.label)}</button>`;
    }).join('')}</div>
  </div>`;
}

function card({ shop, info, saved, why, but }, first, answers) {
  const food = shop.picks[0]?.item || shop.genre || '';
  return `<li class="match__card ${first ? 'match__card--first' : ''}">
    <a class="match__link" href="#shop=${encodeURIComponent(shop.id)}">${first ? shopArt(shop, 'match__art') : shopThumb(shop)}
      <span class="match__text"><b class="match__name">${esc(shop.name)}</b><span class="match__food">${esc(food)}</span>
        <span class="match__meta">${priceHtml(shop)}<span>${esc(STR.common.walk(shop.walkMin))}</span></span>${statusHtml(info)}</span></a>
    ${saveButton(shop, saved, { extra: 'match__save' })}
    <ul class="match__why" aria-label="${esc(M.whyLabel)}">${why.map((k) => `<li>${icon('check', 'icon--sm')}${esc(M.why[k](answers))}</li>`).join('')}${but.map((k) => `<li class="is-but">${esc(M.but[k](answers))}</li>`).join('')}</ul>
  </li>`;
}

/** props: { items: [{ shop, info, saved, why, but }], answers, labels: [答えの文字], more } */
export function matchResultTemplate({ items, answers, labels, more }) {
  return `<div class="page match">
    <header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title" id="match-q" tabindex="-1">${esc(M.result)}</h1></header>
    <p class="match__answers">${labels.map((l) => `<span>${esc(l)}</span>`).join('')}<button type="button" class="link" data-action="match-again">${esc(M.again)}</button></p>
    <ul class="match__list">${items.map((x, i) => card(x, i === 0, answers)).join('')}</ul>
    <div class="match__foot">${answers.company === 'many' ? `<button type="button" class="btn btn--primary" data-action="match-vote">${icon('friends')}${esc(M.vote(items.length))}</button>` : ''}
      ${more ? `<button type="button" class="btn ${answers.company === 'many' ? '' : 'btn--primary'}" data-action="match-more">${icon('dice')}${esc(M.more)}</button>` : ''}
      <p class="field__note">${esc(M.note)}</p></div>
  </div>`;
}
