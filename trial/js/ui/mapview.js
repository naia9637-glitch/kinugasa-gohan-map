// ui/mapview.js — マップの画面の部品（検索・チップ・現在地・代わりの表示・シートの中身）
import { esc, icon } from './dom.js';
import { shopThumb } from './art.js';
import { originButton, statusHtml, priceHtml, saveButton } from './shop.js';
import { STR } from '../strings.js';

const M = STR.map;

/** 上の検索と、しぼりこみのボタン（1回だけ描く。件数の赤い丸は badgeTemplate で差し替え） */
export function topbarTemplate() {
  return `<form class="mapbar" role="search" data-action-submit="search">
      <label class="mapbar__search">
        ${icon('search')}
        <span class="sr-only">${esc(M.searchLabel)}</span>
        <input class="mapbar__input" type="search" id="map-search" placeholder="${esc(M.searchPlaceholder)}" data-input="search" autocomplete="off" enterkeyhint="search">
      </label>
      <a class="mapbar__filter" href="#filter" aria-label="${esc(M.filterButton)}">${icon('sliders')}<span class="mapbar__label">${esc(M.filterShort)}</span><span class="mapbar__badge" id="filter-badge"></span></a>
    </form>`;
}

export function badgeTemplate(n) {
  return n ? `<span class="badge" aria-label="${esc(M.filterCount(n))}">${n}</span>` : '';
}

/** よく使う条件のチップ（横スクロール） */
export function quickChipsTemplate({ chips, isOn }) {
  return `<div class="chiprow">${chips.map((c) => {
    const on = isOn(c);
    return `<button type="button" class="chip chip--float ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="quick-chip" data-chip="${esc(c.id)}">${esc(c.label)}</button>`;
  }).join('')}</div>`;
}

/** props: { rings } 徒歩圏の円を出しているか（切り替えはスマホだけ） */
export function controlsTemplate({ rings = true } = {}) {
  return `<button type="button" class="fab sp ${rings ? 'is-on' : ''}" data-action="toggle-rings" aria-pressed="${rings}" aria-label="${esc(M.ringsShort)}">${icon('rings')}</button><button type="button" class="fab" data-action="locate" aria-label="${esc(M.locate)}">${icon('locate')}<span>${esc(M.locateShort)}</span></button>`;
}

export function loadingTemplate() {
  return `<p class="mapview__loading" role="status">${esc(M.loading)}</p>`;
}

export function fallbackTemplate({ reason, areaUrl }) {
  return `<div class="fallback" role="status">
    <p class="fallback__title">${esc(M.fallbackTitle)}</p>
    <p class="fallback__text">${esc(M.fallbackText[reason] || M.fallbackText.auth)}</p>
    <a class="btn btn--sm" href="${esc(areaUrl)}" target="_blank" rel="noopener">${esc(M.openArea)}${icon('external', 'icon--sm')}</a>
  </div>`;
}

const undoBtn = (canUndo) => (canUndo ? `<button type="button" class="textbtn" data-action="relax-undo">${esc(STR.common.undo)}</button>` : '');

/** シート「少し」：件数だけ。1軒なら店の名前、0軒なら、ゆるめる条件を1つ
    props: { count, open, total, only（1軒のときのお店）, relax: { key, label, note } | null, canUndo } */
export function peekTemplate({ count, open, total, only = null, relax = null, canUndo = false }) {
  if (total && !count && relax) {
    return `<div class="peek peek--none"><div class="peek__text"><p class="peek__title">${esc(relax.note || M.peekNone)}</p></div>
      <button type="button" class="btn btn--sm btn--primary" data-action="relax" data-value="${esc(relax.key)}">${esc(relax.label)}</button></div>`;
  }
  if (only) {
    return `<div class="peek ${canUndo ? 'peek--two' : ''}"><div class="peek__text"><p class="peek__title peek__title--name">${esc(only.name)}</p><p class="peek__sub">${esc(M.onlySub(only.walkMin))}</p></div>
      <div class="peek__acts">${undoBtn(canUndo)}<button type="button" class="btn btn--sm" data-action="show-on-map" data-id="${esc(only.id)}">${esc(M.showOnMap)}</button></div></div>`;
  }
  const title = !total ? M.peekNoData : !count ? M.peekNone : M.nearby(count, open);
  const sub = !total ? M.peekNoDataSub : !count ? M.peekNoneSub : M.nearbySub(count, open);
  return `<div class="peek ${canUndo ? 'peek--two' : ''}">
    <div class="peek__text">
      <p class="peek__title">${esc(title)}</p>
      ${sub ? `<p class="peek__sub">${esc(sub)}</p>` : ''}
    </div>
    <div class="peek__acts">${undoBtn(canUndo)}<a class="btn btn--sm" href="#list">${esc(M.toList)}</a></div>
  </div>`;
}

/** ピンを選んだときのカード（スマホ） props: { shop, info, saved, fromHere } */
export function selectedTemplate({ shop, info, saved, fromHere }) {
  return `<div class="spot">
    <div class="row"><a class="row__link" href="#shop=${encodeURIComponent(shop.id)}">${shopThumb(shop)}
      <span class="row__text"><span class="row__name">${esc(shop.name)}</span><span class="row__item">${esc(shop.picks[0]?.item || shop.genre || '')}</span><span class="meta">${esc(STR.common.walkFrom(shop.walkMin, fromHere))}</span></span></a>
      ${saveButton(shop, saved, { extra: 'row__save' })}</div>
    <div class="spot__foot"><p class="pick__line">${priceHtml(shop)}${statusHtml(info)}</p><a class="textbtn" href="#list">${esc(M.toList)}</a></div>
  </div>`;
}

/** シート「半分」「全部」：店の一覧 */
export function listSheetTemplate({ count, sort, bodyHtml, fromHere, canUndo = false }) {
  const next = sort === 'distance' ? 'price' : 'distance';
  return `<div class="sheetlist">
    <div class="sheetlist__head">
      <h2 class="sheetlist__title">${esc(M.listTitle(count))}</h2>
      ${count ? originButton(fromHere) : ''}
      <button type="button" class="textbtn" data-action="sort" data-sort="${next}" aria-label="${esc(`${M.sortLabel}：${M.sorts[sort]}`)}">${esc(M.sorts[sort])}${icon('chevron-down', 'icon--sm')}</button>
    </div>
    ${undoBtn(canUndo)}
    ${bodyHtml}
  </div>`;
}
