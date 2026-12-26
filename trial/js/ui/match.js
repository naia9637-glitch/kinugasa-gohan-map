// ui/match.js — 4問で3軒を比べる：質問の画面と、結果の画面
import { esc, icon } from './dom.js';
import { dishSvg, shopArt } from './art.js';
import { priceHtml, statusHtml, arriveHtml, saveButton } from './shop.js';
import { STR } from '../strings.js';

const M = STR.match;
const LOOK = [['sky', 'nabe'], ['sun', 'don'], ['tomato', 'men'], ['mint', 'teishoku']];

/** props: { step, total, question, answer, carried（ホームで選んだ人数の文字。引き継いだときだけ） } */
export function matchQuestionTemplate({ step, total, question, answer, carried = '' }) {
  const [tone, dish] = LOOK[step % LOOK.length];
  return `<div class="quiz quiz--today tone--${tone}">
    <header class="quiz__bar"><button type="button" class="round" data-action="${step > 0 && !carried ? 'match-back' : 'back'}" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
      <p class="quiz__pos" role="img" aria-label="${esc(M.progress(step + 1, total))}">${Array.from({ length: total }, (_, i) => `<i class="${i <= step ? 'is-on' : ''}"></i>`).join('')}</p>
      ${carried ? `<button type="button" class="quiz__carried" data-action="match-back" aria-label="${esc(M.changeLabel(carried))}">${esc(M.change(carried))}</button>` : ''}</header>
    ${dishSvg(dish, 'quiz__dish')}
    <h1 id="match-q" tabindex="-1">${esc(question.title)}</h1>
    <div class="quiz__opts ${question.options.length > 3 ? 'quiz__opts--four' : ''}" role="radiogroup" aria-labelledby="match-q">${question.options.map((o) => {
      const on = answer === o.value;
      return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'is-on' : ''}" data-action="match-answer" data-value="${esc(o.value)}">${esc(o.label)}</button>`;
    }).join('')}</div>
  </div>`;
}

/** 3軒は同じ大きさ・同じ順番（料理・値段・徒歩・営業）で並べる。ちがうところは、1軒に1つ */
function card({ shop, info, arr, saved, diff, but }) {
  return `<li class="match__card">
    <a class="match__link" href="#shop=${encodeURIComponent(shop.id)}">${shopArt(shop, 'match__art')}
      <span class="match__text"><b class="match__name">${esc(shop.name)}</b><span class="match__food">${esc(shop.picks[0]?.item || shop.genre || '')}</span>
        <span class="match__meta">${priceHtml(shop)}</span><span class="match__meta">${esc(STR.common.walk(shop.walkMin))}${statusHtml(info)}</span></span></a>
    ${saveButton(shop, saved, { extra: 'match__save' })}
    ${arriveHtml(info, arr)}
    ${diff || but.length ? `<ul class="match__why">${diff ? `<li>${icon('check', 'icon--sm')}${esc(diff)}</li>` : ''}${but.map((t) => `<li class="is-but">${esc(t)}</li>`).join('')}</ul>` : ''}
  </li>`;
}

/** props: { items: [{ shop, info, arr, saved, diff, but }], common: { why, but }, all（条件に合う軒数）, extra（条件から外れる店を見ているか）, company, labels: [答えの文字], more, rest } */
export function matchResultTemplate({ items, common, all, extra, company, labels, more, rest }) {
  const vote = company === 'many' && items.length > 1;
  const lines = [...common.why, ...common.but];
  return `<div class="page match">
    <header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title" id="match-q" tabindex="-1">${esc(extra ? M.resultRest : M.result(items.length, all))}</h1></header>
    <p class="match__answers">${labels.map((l) => `<span>${esc(l)}</span>`).join('')}<button type="button" class="link" data-action="match-again">${esc(M.again)}</button></p>
    ${lines.length ? `<p class="match__common"><b>${esc(M.common(items.length))}</b>${lines.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
    ${items.length ? `<ul class="match__list">${items.map(card).join('')}</ul>` : ''}
    <div class="match__foot">${vote ? `<button type="button" class="btn btn--primary" data-action="match-vote">${icon('friends')}${esc(M.vote(items.length))}</button>` : ''}
      ${more ? `<button type="button" class="btn ${vote ? '' : 'btn--primary'}" data-action="match-more">${icon('dice')}${esc(M.more)}</button>` : ''}
      ${extra ? (all ? `<button type="button" class="link" data-action="match-extra">${esc(M.showMain)}</button>` : '') : rest ? `<button type="button" class="${items.length ? 'link' : 'btn btn--primary'}" data-action="match-extra">${esc(M.showRest)}</button>` : ''}
      <p class="field__note">${esc(M.note)}</p></div>
  </div>`;
}
