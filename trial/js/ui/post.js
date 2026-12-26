// ui/post.js — 食べたものを投稿する。お店を選ぶと、わかっていることは全部入る。
import { esc, icon } from './dom.js';
import { dishSvg, shopThumb } from './art.js';
import { dishOfFood, toneOf } from '../dishes.js';
import { GRADES, COMMENT_MAX } from '../post.js';
import { STR } from '../strings.js';

const P = STR.post;
const err = (errors, key) => `<p class="post__err" id="err-${key}" role="alert">${errors.includes(key) ? esc(P.need[key]) : ''}</p>`;
const req = `<span class="field__req">${esc(P.required)}</span>`;

/** 店名の下の候補。先に自分たちのリスト、無ければ Googleマップ props: { shops, places, loading } */
export function postSuggestTemplate({ shops = [], places = [], loading = false }) {
  const rows = [
    ...shops.map((s) => `<li><button type="button" class="post__suggest-item" data-action="post-pick-shop" data-id="${esc(s.id)}">${shopThumb(s)}
      <span><b>${esc(s.name)}</b><small>${esc([s.genre, STR.common.walk(s.walkMin)].filter(Boolean).join('　'))}</small></span></button></li>`),
    ...places.map((s, i) => `<li><button type="button" class="post__suggest-item" data-action="post-pick-place" data-index="${i}">${icon('pin')}
      <span><b>${esc(s.name)}</b><small>${esc(s.sub)}</small></span></button></li>`),
  ];
  if (rows.length) return `<ul class="post__suggest-list">${rows.join('')}</ul>`;
  return loading ? `<p class="field__note">${esc(P.searching)}</p>` : '';
}

/** リストに無いお店の、場所の入れ方 */
export function postPlaceTemplate({ draft, suggest }) {
  if (suggest?.shops.length || draft.shopId || !String(draft.name || '').trim()) return '';
  if (Number.isFinite(draft.lat)) return `<p class="post__place"><b>${esc(P.placeOk)}</b><button type="button" class="textbtn" data-action="post-place-clear">${esc(P.placeRedo)}</button></p>`;
  return `<div class="post__place"><p>${esc(P.newShop)}</p>
    <button type="button" class="btn btn--sm" data-action="post-place-here">${icon('locate', 'icon--sm')}${esc(P.placeHere)}</button>
    <details><summary>${esc(P.placeLink)}</summary><label><span class="sr-only">${esc(P.placeLink)}</span>
      <input class="field__input" type="url" id="post-mapUrl" data-post="mapUrl" value="${esc(draft.mapUrl || '')}" placeholder="https://www.google.com/maps/…" autocomplete="off"></label></details></div>`;
}

function shopField(draft, shop, suggest, errors) {
  if (shop) {
    return `<div class="field"><span class="field__label">${esc(P.shop)}</span>
      <div class="post__shop">${shopThumb(shop)}<b>${esc(shop.name)}</b><button type="button" class="textbtn" data-action="post-shop-clear">${esc(P.change)}</button></div></div>`;
  }
  return `<div class="field"><label class="field__label" for="post-name">${esc(P.shop)}${req}</label>
    <input class="field__input" id="post-name" type="text" data-post="name" value="${esc(draft.name || '')}" placeholder="${esc(P.shopPlaceholder)}" maxlength="40" autocomplete="off" aria-describedby="err-name">
    ${err(errors, 'name')}
    <div id="post-suggest" aria-live="polite">${postSuggestTemplate(suggest)}</div>
    <div id="post-place">${postPlaceTemplate({ draft, suggest })}</div></div>`;
}

function itemField(draft, shop, errors) {
  const chips = shop?.picks || [];
  return `<div class="field"><label class="field__label" for="post-item">${esc(P.item)}${req}</label>
    ${chips.length ? `<div class="fsec__chips">${chips.map((p, i) => {
      const on = draft.item === p.item;
      return `<button type="button" class="chip ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="post-pick-item" data-index="${i}">${esc(p.item)}</button>`;
    }).join('')}</div>` : ''}
    <div class="post__item"><input class="field__input" id="post-item" type="text" data-post="item" value="${esc(draft.item || '')}" placeholder="${esc(P.itemPlaceholder)}" maxlength="30" autocomplete="off" aria-describedby="err-item">
    <label class="post__price"><span class="sr-only">${esc(P.price)}</span><input class="field__input" id="post-price" type="text" inputmode="numeric" data-post="price" value="${esc(draft.price ?? '')}" placeholder="${esc(P.price)}" maxlength="6" autocomplete="off"><span aria-hidden="true">円</span></label></div>
    ${err(errors, 'item')}</div>`;
}

function photoField(photo, busy) {
  return `<div class="field"><span class="field__label">${esc(P.photo)}</span>
    ${photo
      ? `<div class="post__photo"><img src="${esc(photo)}" alt="${esc(P.photoAlt)}"><button type="button" class="round" data-action="post-photo-clear" aria-label="${esc(P.photoClear)}">${icon('close')}</button></div>`
      : `<label class="post__add">${icon('plus')}<span>${esc(busy ? P.photoBusy : P.photoAdd)}</span><input class="post__file" type="file" id="post-photo" accept="image/*" data-post-photo></label>`}</div>`;
}

function byField(draft, errors) {
  const box = (key, label) => `<input class="field__input post__initial" id="post-${key}" type="text" inputmode="email" lang="en" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" maxlength="2" data-initial="${key}" value="${esc(draft[key] || '')}" aria-label="${esc(label)}" aria-describedby="err-initials">`;
  return `<div class="field"><span class="field__label">${esc(P.initials)}${req}</span>
      <div class="post__initials">${box('i1', P.initial1)}<span aria-hidden="true">.</span>${box('i2', P.initial2)}<span aria-hidden="true">.</span></div>${err(errors, 'initials')}</div>
    <fieldset class="fsec" id="post-grade"><legend class="fsec__label">${esc(P.grade)}${req}</legend>
      <div class="post__grades">${GRADES.map((g) => `<button type="button" class="chip ${draft.grade === g ? 'is-on' : ''}" aria-pressed="${draft.grade === g}" data-action="post-grade" data-value="${esc(g)}">${esc(g)}</button>`).join('')}</div>${err(errors, 'grade')}</fieldset>`;
}

function mineList(posts) {
  if (!posts.length) return '';
  return `<section class="post__mine"><h2>${esc(P.mine)}</h2><ul class="rows">${posts.map((p) => `<li class="post__row">
      <span class="thumb">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : dishSvg(dishOfFood(p.item) || 'plate')}</span>
      <span class="row__text"><span class="row__name">${esc(p.item)}</span><span class="row__pick">${esc(p.name)}</span></span>
      <button type="button" class="textbtn" data-action="post-share" data-id="${esc(p.id)}">${esc(P.send)}</button>
      <button type="button" class="textbtn" data-action="post-delete" data-id="${esc(p.id)}" aria-label="${esc(P.deleteLabel(p.item))}">${esc(P.delete)}</button></li>`).join('')}</ul></section>`;
}

/** props: { draft, shop, photo, photoBusy, suggest, errors, posts } */
export function postTemplate({ draft, shop, photo, photoBusy, suggest, errors = [], posts }) {
  return `<div class="page page--post post">
    <h1 class="page__title">${esc(P.title)}</h1>
    <p class="post__lead">${esc(P.lead)}</p>
    <div class="post__form">
      ${shopField(draft, shop, suggest, errors)}
      ${itemField(draft, shop, errors)}
      ${photoField(photo, photoBusy)}
      <label class="field" for="post-comment"><span class="field__label">${esc(P.comment)}</span>
        <input class="field__input" id="post-comment" type="text" data-post="comment" value="${esc(draft.comment || '')}" placeholder="${esc(P.commentPlaceholder)}" maxlength="${COMMENT_MAX}" autocomplete="off"></label>
      ${byField(draft, errors)}
      <button type="button" class="btn btn--primary btn--block" data-action="post-submit">${esc(P.submit)}</button>
      <p class="post__agree">${esc(P.agree[0])}<a href="#terms">${esc(P.agree[1])}</a>${esc(P.agree[2])}<a class="post__rules" href="#rules">${esc(P.agree[3])}</a>${esc(P.agree[4])}</p>
    </div>
    ${mineList(posts)}
  </div>`;
}

/** 投稿したあと props: { post, shopHref, json } */
export function postDoneTemplate({ post, shopHref, json }) {
  const dish = dishOfFood(post.item) || 'plate';
  return `<div class="page page--post post post--done">
    <div class="post__card"><div class="art tone--${toneOf(dish)}">${post.photo ? `<img class="art__photo" src="${esc(post.photo)}" alt="${esc(post.item)}">` : dishSvg(dish)}</div>
      <h1>${esc(P.done)}</h1>
      <p>${esc(P.doneSub)}</p>
      <p><b>${esc(post.item)}</b>${post.price !== null ? ` ${esc(STR.yen(post.price))}` : ''}<br>${esc(post.name)}<br><small>${esc(post.by)}</small></p></div>
    <p class="field__note">${esc(P.doneNote)}</p>
    <button type="button" class="btn btn--primary btn--block" data-action="post-share" data-id="${esc(post.id)}">${icon('share')}${esc(P.sendImage)}</button>
    <div class="post__next">${shopHref ? `<a class="btn" href="${esc(shopHref)}">${esc(P.seeShop)}</a>` : ''}<button type="button" class="btn" data-action="post-again">${esc(P.again)}</button></div>
    <details class="post__raw"><summary>${esc(P.raw)}</summary><pre class="post__json" tabindex="0">${esc(json)}</pre><button type="button" class="btn btn--sm" data-action="post-copy" data-id="${esc(post.id)}">${esc(P.copy)}</button></details>
  </div>`;
}
