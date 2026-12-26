// ui/stickerbook.js — 制覇率と、ステッカー帳
import { esc, icon } from './dom.js';
import { stickerArt } from './stickerart.js';
import { STR } from '../strings.js';

const K = STR.stickers;

/** 制覇率。ステッカー帳の中だけに出す */
const rateHtml = (rate) => `<div class="progress__rate"><p>${esc(K.rate)}</p><b>${rate.rate}<small>%</small></b><span>${esc(K.rateOf(rate.n, rate.total))}</span><i role="img" aria-label="${esc(K.rateOf(rate.n, rate.total))}"><u style="--w:${rate.rate}%"></u></i></div>`;

/** わたしの画面に出す部分 props: { list, top（よく食べる種類）, recent: [{ shop, visit }] } */
export function progressBlock({ list, top, recent }) {
  const have = list.filter((s) => s.have);
  // スマホは4枚まで。PCは広いので、まだのものも足して6枚
  const show = [...[...have].reverse(), ...list.filter((s) => !s.have)].slice(0, 6);
  const onlyWide = (s, i) => i >= 4 || (have.length > 0 && !s.have);
  return `<section class="progress">
    <a class="progress__book" href="#stickers"><span class="progress__seals">${show.map((s, i) => stickerArt(s.id, { off: !s.have, cls: onlyWide(s, i) ? 'pc' : '' })).join('')}</span><span class="progress__link">${esc(K.title)} ${have.length} / ${list.length}${icon('chevron-right', 'icon--sm')}</span></a>
    ${top ? `<p class="progress__top">${esc(K.top)}<b>${esc(top)}</b></p>` : ''}
    ${recent.length ? `<h2 class="me__docs">${esc(K.recent)}</h2><ul class="setrows">${recent.map(({ shop, visit }) => `<li><a class="setrow" href="#shop=${encodeURIComponent(shop.id)}"><span>${esc(shop.name)}</span><small>${esc(STR.saved.visitDate(new Date(visit.at)))}</small>${icon('chevron-right', 'icon--sm')}</a></li>`).join('')}</ul>` : ''}
  </section>`;
}

const TILT = [-9, 6, -4, 8, -6, 4, 10, -7, 3, -10, 5, -3];
/** ステッカー帳 props: { list, rate: { n, total, rate }, fresh: [id]（今回はじめて見る） } */
export function stickerBookTemplate({ list, rate, fresh }) {
  const have = list.filter((s) => s.have);
  const rest = list.filter((s) => !s.have).sort((a, b) => b.n / b.goal - a.n / a.goal);
  return `<div class="page stickers"><header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(K.title)}</h1><p class="stickers__count"><b>${have.length}</b> / ${list.length}</p></header>
    <ul class="board ${have.length ? '' : 'board--none'}">${have.length
      ? have.map((s, i) => `<li class="${fresh.includes(s.id) ? 'is-fresh' : ''}" style="--r:${TILT[i % 12]}deg;--i:${i}"><button type="button" data-action="see-sticker" data-id="${s.id}" aria-label="${esc(s.name)}">${stickerArt(s.id)}</button></li>`).join('')
      : `<li class="board__text">${esc(K.leadNone)}</li>`}</ul>
    <div class="stickers__side">${rate.n ? rateHtml(rate) : ''}${have.length ? `<p class="field__note">${esc(K.gotNote)}</p>` : ''}
    ${rest.length ? `<h2>${esc(K.next)}</h2><p class="field__note">${esc(K.nextNote)}</p><ul class="todo">${rest.map((s) => `<li><button type="button" data-action="sticker-find" data-id="${s.id}">${stickerArt(s.id, { off: true })}<span><b>${esc(s.name)}</b><span>${esc(s.how)}</span><i aria-hidden="true"><u style="--w:${(s.n / s.goal) * 100}%"></u></i></span><small>${s.n} / ${s.goal}</small></button></li>`).join('')}</ul>` : ''}</div></div>`;
}
