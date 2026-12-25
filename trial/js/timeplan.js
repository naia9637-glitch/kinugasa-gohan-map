// timeplan.js — 空き時間と予算から探す。DOMは触らない。
import { openInfo } from './data.js';

export const TIME_DEFAULT = { free: 45, wait: 5, eat: 15, spare: 5, budget: 0 };
export const TIME_LIMITS = { free: [15, 180, 5], wait: [0, 60, 5], eat: [5, 90, 5], spare: [0, 30, 5] };

/** 往復の徒歩＋待ち時間＋食事＋余裕 */
export function timeCost(shop, t) {
  const total = shop.walkMin * 2 + t.wait + t.eat + t.spare;
  return { total, left: t.free - total };
}

/** 着いたときから食べ終わるまで開いているか。営業時間がわからない店は入れない */
function openThrough(shop, t, now) {
  const after = (min) => openInfo(shop, new Date(now.getTime() + min * 60000)).state === 'open';
  return after(shop.walkMin) && after(shop.walkMin + t.wait + Math.max(0, t.eat - 1));
}

/** 間に合いそうなお店（近い順ではなく、時間に余りがある順）。予算を選んだら、値段がわからない店は入れない */
export function timeShops(shops, t, now = new Date()) {
  return shops
    .filter((s) => timeCost(s, t).left >= 0 && openThrough(s, t, now))
    .filter((s) => !t.budget || (s.picks[0]?.price != null && s.picks[0].price <= t.budget));
}
