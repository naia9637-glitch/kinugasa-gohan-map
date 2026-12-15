// ui/mapview.js — 地図の上の部品：読み込み中、「今いる場所」ボタン、地図が出ないときの代わり
import { esc, icon } from './dom.js';

export function loadingTemplate({ text }) {
  return `<div class="loading" role="status">${esc(text)}</div>`;
}

export function controlsTemplate({ locateLabel }) {
  return `<button type="button" class="btn btn--light btn--icon btn--float" data-action="locate" aria-label="${esc(locateLabel)}" title="${esc(locateLabel)}">${icon('locate')}</button>`;
}

/** props: { title, text, linkHref, linkLabel, listHtml } */
export function fallbackTemplate({ title, text, linkHref, linkLabel, listHtml }) {
  return `<div class="fallback">
    <div class="fallback__notice" role="status">
      <p class="fallback__title">${esc(title)}</p>
      <p class="fallback__text">${esc(text)}</p>
      <a class="btn btn--light" href="${esc(linkHref)}" target="_blank" rel="noopener">${icon('external')}<span>${esc(linkLabel)}</span></a>
    </div>
    <div class="fallback__list">${listHtml}</div>
  </div>`;
}
