// ui/shop.js — お店の小さな部品（徒歩と営業の1行・品と値段・保存のボタン）
import { esc, icon } from './dom.js';
import { STR } from '../strings.js';

const C = STR.common;

/** 営業の状態の短い言葉。分からないときは空 */
export function openText(info) {
  if (info.allDay) return C.allDay;
  if (info.state === 'open') return info.until ? C.openUntil(info.until) : C.open;
  if (info.state === 'closed') return info.next ? C.opensAt(info.next) : C.closed;
  return C.unknown;
}

/** 徒歩○分と営業の状態（1行の文字） */
export function shopMeta(shop, info) {
  return `<span class="meta"><span>${esc(C.walk(shop.walkMin))}</span>${openText(info) ? `<span class="${info.state === 'closed' ? 'is-closed' : ''}">${esc(openText(info))}</span>` : ''}</span>`;
}

/** 品と値段（例「衣笠丼 800円」） */
export function pickLine(shop) {
  const p = shop.picks[0];
  if (!p) return shop.genre ? esc(shop.genre) : '';
  return `<span class="row__item">${esc(p.item)}</span>${p.price !== null ? `<span class="price">${esc(STR.yen(p.price))}</span>` : ''}`;
}

/** 写真があるときだけ出す。無いときは場所も取らない */
export function photo(shop, cls) {
  const p = shop.picks?.find((x) => x.image);
  return p ? `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.item)}" loading="lazy" decoding="async">` : '';
}

/** 保存のしおり。アイコンだけだと意味が伝わりにくいので、文字も必ず出す */
export function saveButton(shop, saved, { extra = '' } = {}) {
  const label = saved ? STR.detail.unsave : STR.detail.save;
  return `<button type="button" class="iconbtn savebtn ${saved ? 'is-saved' : ''} ${extra}" data-action="toggle-save" data-id="${esc(shop.id)}"
    data-longpress="pick-list" aria-pressed="${saved}" aria-label="${esc(`${shop.name}：${label}`)}">${icon('bookmark', saved ? 'icon--filled' : '')}<span>${esc(saved ? STR.detail.saved : STR.detail.save)}</span></button>`;
}

/** 徒歩の起点の切り替え（大学から ⇄ 今いる所から） */
export function originButton(fromHere, extra = '', text = fromHere ? C.fromHere : C.fromCampus) {
  return `<button type="button" class="originbtn ${fromHere ? 'is-on' : ''} ${extra}" data-action="toggle-origin" aria-pressed="${fromHere}" aria-label="${esc(C.originLabel(fromHere))}">${icon('locate', 'icon--sm')}${esc(text)}</button>`;
}
