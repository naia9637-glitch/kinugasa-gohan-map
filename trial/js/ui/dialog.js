// ui/dialog.js — 画面の上に重ねる小さな箱（リストを作る・リストに入れる・店をえらぶ・予算・すべて消す）
import { esc, icon } from './dom.js';
import { LIST_COLORS, listTone } from '../groups.js';
import { STR } from '../strings.js';

const D = STR.dialog;

function frame(title, body, foot, { danger = false } = {}) {
  return `<div class="dialog-backdrop" data-action="close-dialog"></div>
  <div class="dialog ${danger ? 'dialog--danger' : ''}" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <header class="dialog__head">
      <h2 class="dialog__title" id="dialog-title">${esc(title)}</h2>
      <button type="button" class="iconbtn" data-action="close-dialog" aria-label="${esc(STR.common.close)}">${icon('close')}</button>
    </header>
    <div class="dialog__body">${body}</div>
    ${foot ? `<footer class="dialog__foot">${foot}</footer>` : ''}
  </div>`;
}

export function newListDialog({ name = '', group = 'tomato' }) {
  const body = `<label class="field"><span class="field__label">${esc(D.listName)}</span>
      <input class="field__input" type="text" id="dlg-list-name" data-input="dialog-name" value="${esc(name)}" placeholder="${esc(D.listNamePlaceholder)}" maxlength="20" autocomplete="off"></label>
    <fieldset class="fsec"><legend class="fsec__label">${esc(D.listColor)}</legend>
      <div class="swatches" role="radiogroup" aria-label="${esc(D.listColor)}">${Object.entries(LIST_COLORS).map(([g, c]) => {
        const on = group === g;
        return `<button type="button" role="radio" aria-checked="${on}" class="swatch mark--${c.tone} ${on ? 'is-on' : ''}" data-action="dialog-color" data-value="${g}" aria-label="${esc(c.label)}">${on ? icon('check') : ''}</button>`;
      }).join('')}</div></fieldset>`;
  return frame(D.newListTitle, body, `<button type="button" class="btn btn--primary btn--block" data-action="dialog-create-list">${esc(D.create)}</button>`);
}

export function pickListDialog({ lists, shopId }) {
  const body = lists.length
    ? `<ul class="picklist">${lists.map((l) => {
      const on = l.shopIds.includes(shopId);
      return `<li><button type="button" role="checkbox" aria-checked="${on}" class="picklist__row" data-action="dialog-toggle-list" data-id="${esc(l.id)}">
        <i class="mark mark--${listTone(l.group)}"></i><span class="picklist__name">${esc(l.name)}</span>
        <span class="checkbox ${on ? 'is-on' : ''}" aria-hidden="true">${on ? icon('check', 'icon--sm') : ''}</span></button></li>`;
    }).join('')}</ul>`
    : `<p class="dialog__text">${esc(D.noLists)}</p>`;
  const foot = `<button type="button" class="btn" data-action="new-list" data-then="${esc(shopId)}">${icon('plus', 'icon--sm')}${esc(D.newListInline)}</button>
    <button type="button" class="btn btn--primary" data-action="close-dialog">${esc(D.pickListDone)}</button>`;
  return frame(D.pickListTitle, body, foot);
}

/** 保存したお店から、リストに入れるものを選ぶ props: { list, shops } */
export function fillListDialog({ list, shops }) {
  const body = shops.length ? `<ul class="picklist">${shops.map((s) => {
    const on = list.shopIds.includes(s.id);
    return `<li><button type="button" role="checkbox" aria-checked="${on}" class="picklist__row" data-action="dialog-fill" data-id="${esc(s.id)}"><span class="picklist__name">${esc(s.name)}</span>
      <span class="checkbox ${on ? 'is-on' : ''}" aria-hidden="true">${on ? icon('check', 'icon--sm') : ''}</span></button></li>`;
  }).join('')}</ul>` : `<p class="dialog__text">${esc(D.fillNone)}</p>`;
  return frame(D.fillTitle(list.name), body, `<button type="button" class="btn btn--primary btn--block" data-action="close-dialog">${esc(D.pickListDone)}</button>`);
}

export function pickShopDialog({ query, shops }) {
  const body = `<label class="field"><span class="sr-only">${esc(D.pickShopPlaceholder)}</span>
      <input class="field__input" type="search" id="dlg-shop-q" data-input="dialog-shop-q" value="${esc(query)}" placeholder="${esc(D.pickShopPlaceholder)}" autocomplete="off"></label>
    <ul class="picklist" id="dlg-shop-list">${pickShopRows(shops)}</ul>`;
  return frame(D.pickShopTitle, body, '');
}

export function pickShopRows(shops) {
  return shops.length
    ? shops.map((s) => `<li><a class="picklist__row" href="#visit=${encodeURIComponent(s.id)}" data-action="close-dialog-link"><span class="picklist__name">${esc(s.name)}</span>${icon('chevron-right', 'icon--sm')}</a></li>`).join('')
    : `<li class="dialog__text">${esc(D.pickShopNone)}</li>`;
}

export function budgetDialog({ value }) {
  const opts = [800, 1000, 1500, null];
  const body = `<div class="segment segment--stack" role="radiogroup" aria-label="${esc(D.budgetTitle)}">${opts.map((v) => {
    const on = value === v;
    return `<button type="button" role="radio" aria-checked="${on}" class="segment__opt ${on ? 'is-on' : ''}" data-action="dialog-budget" data-value="${v ?? 'any'}">${esc(STR.me.budgetValue[v ?? 'any'])}</button>`;
  }).join('')}</div>`;
  return frame(D.budgetTitle, body, '');
}

export function resetDialog() {
  return frame(D.resetTitle, `<p class="dialog__text">${esc(D.resetText)}</p><ul class="dialog__list">${D.resetItems.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`,
    `<button type="button" class="btn" data-action="close-dialog">${esc(STR.common.cancel)}</button>
     <button type="button" class="btn btn--primary" data-action="confirm-reset">${esc(D.resetConfirm)}</button>`, { danger: true });
}

/** 料理の写真を大きく見る（借りた写真は、撮った人と条件も出す） */
export function photoDialog({ image, item, creditHtml }) {
  return frame(STR.detail.photoTitle, `<img class="dialog__photo" src="${esc(image)}" alt="${esc(item)}"><p class="dialog__text"><b>${esc(item)}</b></p>${creditHtml}`, '');
}

/** ステッカーを大きく見る */
export function stickerDialog({ name, how, artHtml, got = '' }) {
  return frame(name, `<div class="dialog__sticker">${artHtml}</div><p class="dialog__text">${got ? `<b>${esc(got)}</b><br>` : ''}${esc(how)}</p>`, '');
}
