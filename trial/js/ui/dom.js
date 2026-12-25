// ui/dom.js — 描画で共通に使う小さな道具

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML に入れる文字を安全にする */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** 空の項目かどうか（空なら行ごと出さない） */
export const isBlank = (v) =>
  v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

// アイコンの元は assets/icons.svg。起動時に読み込んでページの中に入れ（loadIconSprite）、#id で呼ぶ。
// （iPhone の Safari で、外部ファイルの <use> が出ないことがあるため）
export const ICON_SPRITE = 'assets/icons.svg';

/** assets/icons.svg を読み込んで、ページの先頭に見えない形で入れる */
export async function loadIconSprite(url = ICON_SPRITE) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const holder = document.createElement('div');
    holder.className = 'sprite';
    holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = await res.text();
    document.body.prepend(holder);
    return true;
  } catch {
    return false;
  }
}
let inlineSprite = false;
export function useInlineSprite(on) { inlineSprite = on; }

/** アイコン（assets/icons.svg のスプライトから <use> で呼ぶ） */
export function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true" focusable="false"><use href="${inlineSprite ? '' : ICON_SPRITE}#${name}"></use></svg>`;
}

/** HTML 文字列から要素を1つ作る */
export function toElement(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** 文字の配列を <br> でつなぐ（文言を2行に分けたいとき） */
export const lines = (arr) => (Array.isArray(arr) ? arr : [arr]).map(esc).join('<br>');
