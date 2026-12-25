// ui/mypost.js — 自分の投稿（わたしの一覧と、1件のページ）。端末の中に残っている投稿だけを出す
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { dishOfFood, toneOf } from '../dishes.js';
import { postNo } from '../post.js';
import { STR } from '../strings.js';

const Y = STR.mypost;
const P = STR.post;
const dayText = (at) => { const d = new Date(at); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; };

/** わたしの画面に出す一覧 */
export function myPosts(posts) {
  return `<section class="myposts"><h2 class="me__docs">${esc(Y.title(posts.length))}</h2>
    ${posts.length ? `<ul class="rows">${posts.map((p) => `<li><a class="row__link" href="#mypost=${encodeURIComponent(p.id)}">
      <span class="thumb">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : dishSvg(dishOfFood(p.item) || 'plate')}</span>
      <span class="row__text"><span class="row__name">${esc(p.item)}</span><span class="row__pick">${esc(p.name)}</span><span class="meta">${esc(dayText(p.at))}</span></span>${icon('chevron-right', 'icon--sm')}</a></li>`).join('')}</ul>`
      : `<p class="myposts__none">${esc(Y.none)}</p><a class="setrow" href="#post"><span>${esc(Y.toPost)}</span>${icon('chevron-right', 'icon--sm')}</a>`}</section>`;
}

/** 1件のページ props: { post, shopHref } */
export function myPostTemplate({ post, shopHref }) {
  const dish = dishOfFood(post.item) || 'plate';
  return `<article class="detail mypost">
    <div class="detail__top"><div class="art tone--${toneOf(dish)}">${post.photo ? `<img class="art__photo" src="${esc(post.photo)}" alt="${esc(post.item)}">` : dishSvg(dish)}</div>
      <button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button></div>
    <div class="detail__body">
      <h1>${esc(post.item)}</h1>
      <p><b>${esc(post.name)}</b>${post.price !== null ? `　${esc(STR.yen(post.price))}` : ''}</p>
      ${post.comment ? `<blockquote><p>${esc(post.comment)}</p><footer>${esc(post.by)}</footer></blockquote>` : ''}
      <dl class="facts"><div><dt>${esc(Y.date)}</dt><dd>${esc(dayText(post.at))}</dd></div><div><dt>${esc(Y.name)}</dt><dd>${esc(post.by)}</dd></div><div><dt>${esc(Y.no)}</dt><dd><b>${esc(postNo(post))}</b></dd></div></dl>
      <p class="field__note">${esc(Y.note)}</p>
      <button type="button" class="btn btn--primary" data-action="post-share" data-id="${esc(post.id)}">${icon('share')}${esc(P.sendImage)}</button>
      ${shopHref ? `<a class="btn" href="${esc(shopHref)}">${esc(P.seeShop)}</a>` : ''}
      <button type="button" class="btn" data-action="request-for" data-id="${esc(post.id)}">${esc(Y.request)}</button>
      <button type="button" class="link" data-action="mypost-delete" data-id="${esc(post.id)}">${esc(Y.remove)}</button>
    </div>
  </article>`;
}
