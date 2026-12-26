// ui/decide.js — 友達と決める：候補を選ぶ・リンクで送る・1台のスマホを回して投票する
import { esc, icon } from './dom.js';
import { shopThumb } from './art.js';
import { priceHtml, statusHtml } from './shop.js';
import { stickerArt } from './stickerart.js';
import { STR } from '../strings.js';

const D = STR.decide;
/** スマホは「渡す」、PCは「交代する」 */
const both = (phone, wide) => `<span class="sp">${esc(phone)}</span><span class="pc">${esc(wide)}</span>`;
const head = (title) => `<header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(title)}</h1></header>`;
const info = ({ shop, info: i }) => `${shopThumb(shop)}<span class="row__text"><span class="row__name">${esc(shop.name)}</span><span class="row__item">${esc(shop.picks[0]?.item || shop.genre || '')}</span><span class="meta">${priceHtml(shop)}<span>${esc(STR.common.walk(shop.walkMin))}</span></span>${statusHtml(i)}</span>`;

/** 候補を選ぶ props: { items, picked: [id], max, auto（まだ自分で選び直していない） } */
export function decideTemplate({ items, picked, max, auto }) {
  const n = picked.length;
  return `<div class="page decide">${head(D.title)}
    <p>${esc((auto && D.leadAuto(n, max)) || D.lead(max))}</p>
    <ul class="decide__list">${items.map((x) => {
      const on = picked.includes(x.shop.id);
      return `<li><button type="button" role="checkbox" aria-checked="${on}" class="decide__row ${on ? 'is-on' : ''}" data-action="decide-toggle" data-id="${esc(x.shop.id)}">${info(x)}<span class="checkbox ${on ? 'is-on' : ''}" aria-hidden="true">${on ? icon('check', 'icon--sm') : ''}</span></button></li>`;
    }).join('')}</ul>
    <div class="decide__foot">${n < 2 ? '' : `<button type="button" class="btn btn--primary" data-action="vote-start">${both(D.vote(n), D.voteWide(n))}</button>`}
      <button type="button" class="btn ${n < 2 ? 'btn--primary' : ''}" data-action="decide-share" ${n ? '' : 'disabled'}>${icon('share')}${esc(D.share(n))}</button>
      ${n < 2 ? `<p class="field__note">${esc(D.vote(n))}</p>` : ''}
      <p class="field__note">${esc(D.note)}</p></div>
  </div>`;
}

/** 友達から届いた候補 props: { items, saved（全部保存ずみか） } */
export function sharedTemplate({ items, saved }) {
  return `<div class="page decide">${head(D.sharedTitle(items.length))}
    <p>${esc(D.sharedLead)}</p>
    <ul class="decide__list">${items.map((x) => `<li><a class="decide__row" href="#shop=${encodeURIComponent(x.shop.id)}">${info(x)}${icon('chevron-right', 'icon--sm')}</a></li>`).join('')}</ul>
    <div class="decide__foot">${items.length > 1 ? `<button type="button" class="btn btn--primary" data-action="vote-shared">${both(D.vote(items.length), D.voteWide(items.length))}</button>` : ''}
      <button type="button" class="btn" data-action="shared-save" ${saved ? 'disabled' : ''}>${icon('bookmark')}${esc(saved ? D.savedAll : D.saveAll)}</button></div>
  </div>`;
}

/** 投票 props: { vote: { ids, people, turn, votes, handing, winner }, items, routeUrl } */
export function voteTemplate({ vote, items, routeUrl }) {
  if (vote.step === 'people') {
    return `<div class="page decide">${head(D.peopleTitle)}<div class="time__free"><button type="button" class="time__big" data-action="vote-people" data-dir="-1" aria-label="${esc(D.fewer)}">−</button><p aria-live="polite"><b>${vote.people}</b>${esc(D.person)}</p><button type="button" class="time__big" data-action="vote-people" data-dir="1" aria-label="${esc(D.moreP)}">＋</button></div>
      <p class="field__note">${both(D.peopleNote, D.peopleNoteWide)}</p><button type="button" class="btn btn--primary btn--block" data-action="vote-begin">${esc(D.begin)}</button></div>`;
  }
  if (vote.step === 'hand') {
    return `<div class="vote__hand"><p>${esc(D.handed(vote.turn))}</p><h1>${both(D.next(vote.turn + 1), D.nextWide(vote.turn + 1))}</h1><button type="button" class="btn" data-action="vote-ready">${both(D.ready, D.readyWide)}</button></div>`;
  }
  if (vote.step === 'result') {
    const win = items.find((x) => x.shop.id === vote.winner);
    const rest = items.map((x) => ({ x, n: vote.votes[x.shop.id] || 0 })).sort((a, b) => b.n - a.n);
    return `<div class="page decide vote__result"><div class="vote__seal">${stickerArt('vote')}</div>
      <h1>${esc(win.shop.name)}</h1><p class="pick__line">${esc(win.shop.picks[0]?.item || '')} ${priceHtml(win.shop)}${statusHtml(win.info)}</p>${vote.tie ? `<p class="field__note">${esc(D.tie)}</p>` : ''}
      <ul class="vote__count">${rest.map(({ x, n }) => `<li><span>${esc(x.shop.name)}</span><i style="--n:${vote.people ? (n / vote.people) * 100 : 0}%"></i><b>${n}${esc(D.votes)}</b></li>`).join('')}</ul>
      <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener" aria-label="${esc(STR.pick.goLabel(win.shop.name))}">${esc(STR.pick.go)}${icon('external', 'icon--sm')}</a>
      <a class="btn" href="#shop=${encodeURIComponent(win.shop.id)}">${esc(STR.post.seeShop)}</a><button type="button" class="link" data-action="vote-again">${esc(D.again)}</button></div>`;
  }
  return `<div class="page decide">${head(D.turn(vote.turn + 1, vote.people))}<p>${esc(D.turnLead)}</p>
    <ul class="decide__list">${items.map((x) => `<li><button type="button" class="decide__row" data-action="vote-cast" data-id="${esc(x.shop.id)}">${info(x)}</button></li>`).join('')}</ul></div>`;
}
