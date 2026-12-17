// ui/dom.js — 描画で共通に使う小さな道具

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML に入れる文字を安全にする */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** 空の項目かどうか（空なら行ごと出さない） */
export const isBlank = (v) =>
  v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

export const ICON_SPRITE = 'assets/icons.svg';

/** アイコン（assets/icons.svg のスプライトから <use> で呼ぶ） */
export function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true" focusable="false"><use href="${ICON_SPRITE}#${name}"></use></svg>`;
}

/** HTML 文字列から要素を1つ作る */
export function toElement(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** 文字の配列を <br> でつなぐ（文言を2行に分けたいとき） */
export const lines = (arr) => (Array.isArray(arr) ? arr : [arr]).map(esc).join('<br>');
