// timeplan.js — 空き時間と予算から探す。DOMは触らない。
import { openInfo, clock, priceFit } from './data.js';

export const TIME_DEFAULT = { free: 45, wait: 5, eat: 15, spare: 5, budget: 0 };
export const TIME_LIMITS = { free: [15, 180, 5], wait: [0, 60, 5], eat: [5, 90, 5], spare: [0, 30, 5] };

/** 端末に残っている値を、使える数字だけにする（壊れた値や、数字でないものは初めの値に戻す） */
export function cleanTime(saved) {
  const v = saved && typeof saved === 'object' ? saved : {};
  const out = { ...TIME_DEFAULT };
  Object.entries(TIME_LIMITS).forEach(([k, [min, max]]) => { if (Number.isFinite(v[k])) out[k] = Math.min(max, Math.max(min, v[k])); });
  if ([0, 500, 800, 1000].includes(v.budget)) out.budget = v.budget;
  return out;
}

/** 往復の徒歩＋待ち時間＋食事＋余裕。left は、それを引いて残る分 */
export function timeCost(shop, t) {
  const total = shop.walkMin * 2 + t.wait + t.eat + t.spare;
  return { total, left: t.free - total };
}

/** 大学に戻る時刻と、次の授業までの分（予備の時間も入れて数える）。roomy：予備とは別に5分以上残る */
export function timeBack(shop, t, now = new Date()) {
  const { total, left } = timeCost(shop, t);
  return { at: clock(new Date(now.getTime() + (total - t.spare) * 60000)), rest: left + t.spare, roomy: left >= 5 };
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
    .filter((s) => !t.budget || priceFit(s, t.budget) === 'in');
}

/** 0軒のとき：条件を1つだけ変えると何軒になるか（予算だけ・時間だけ） */
export function timeRescue(shops, t, now = new Date()) {
  const count = (patch) => timeShops(shops, { ...t, ...patch }, now).length;
  const out = [];
  const budgets = t.budget ? [500, 800, 1000, 0].filter((b) => !b || b > t.budget) : [];
  const b = budgets.find((v) => count({ budget: v }));
  if (b !== undefined) out.push({ patch: { budget: b }, n: count({ budget: b }) });
  for (let free = t.free + 5; free <= Math.min(TIME_LIMITS.free[1], t.free + 45); free += 5) {
    const n = count({ free });
    if (n) { out.push({ patch: { free }, n }); break; }
  }
  return out;
}
