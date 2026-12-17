// ui/shop.js — お店の小さな部品（タグ・味のグループ・推しの品）
import { esc, icon } from './dom.js';
import { GROUPS, groupTone } from '../groups.js';
import { STR } from '../strings.js';

const C = STR.common;

/** 味のグループのタグ（色の点＋言葉）。グループが無い店は出さない */
export function groupTag(shop) {
  if (!shop.group) return '';
  return `<span class="gtag"><span class="gtag__dot tone--${groupTone(shop.group)}" aria-hidden="true"></span>${esc(GROUPS[shop.group].label)}</span>`;
}

/** 営業の状態の短い言葉 */
export function openText(info) {
  if (info.state === 'open') return info.until ? C.openUntil(info.until) : C.open;
  if (info.state === 'closed') return info.next ? C.opensAt(info.next) : C.closed;
  return C.unknown;
}

/** 徒歩・営業・支払い・学割の小さなタグ */
export function shopTags(shop, info, { max = 3 } = {}) {
  const tags = [C.walk(shop.walkMin)];
  if (info.state === 'open') tags.push(C.open);
  else if (info.state === 'closed') tags.push(info.next ? C.opensAt(info.next) : C.closed);
  if (/現金のみ/.test(String(shop.payment || ''))) tags.push(C.cashOnly);
  if (String(shop.studentDiscount || '').trim()) tags.push(C.discount);
  return `<span class="tags">${tags.slice(0, max).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</span>`;
}

/** 推しの品と値段（例「衣笠丼 800円」） */
export function pickLine(shop) {
  const p = shop.picks[0];
  if (!p) return shop.genre ? esc(shop.genre) : '';
  return `${esc(p.item)}${p.price !== null ? `<span class="price">${esc(STR.yen(p.price))}</span>` : ''}`;
}

/** 保存のしおりのボタン */
export function saveButton(shop, saved, { extra = '', longpress = false } = {}) {
  const label = saved ? STR.detail.unsave : STR.detail.save;
  return `<button type="button" class="savebtn ${saved ? 'is-saved' : ''} ${extra}" data-action="toggle-save" data-id="${esc(shop.id)}"
    ${longpress ? 'data-longpress="pick-list"' : ''} aria-pressed="${saved}" aria-label="${esc(`${shop.name}：${label}`)}">${icon('bookmark', saved ? 'icon--filled' : '')}</button>`;
}
