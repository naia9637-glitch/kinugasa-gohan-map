// stats.js — 記録から出す数字（わたし・月まとめ）。DOMは触らない。

import { monthKey } from './data.js';
import { AXES, PREF_LIMIT } from './compare.js';

const TYPE_BASE = 4;        // タイプの文字が、好みのバランスの位置をどれだけ動かすか
const SHIFT_THRESHOLD = 6;  // 好みの点がこれ以上反対に寄ったら「タイプが変わったかも」

/** 好みのバランス。それぞれ 0〜100（左の言葉に近いほど小さい） */
export function balance(profile, prefs = {}) {
  const code = String(profile?.code || '');
  const pos = (axisIndex, axis) => {
    const base = code[axisIndex] === axis[0] ? TYPE_BASE : code[axisIndex] === axis[1] ? -TYPE_BASE : 0;
    const v = Math.max(-PREF_LIMIT, Math.min(PREF_LIMIT, base + (prefs[axis] || 0)));
    return Math.round(50 - v * 4.5); // ＋（左の文字）に寄るほど左へ
  };
  return { ga: pos(0, 'GA'), bt: pos(1, 'BT') };
}

/** 好みの点が、タイプと反対の側に大きく寄っているか */
export function typeMayHaveChanged(profile, prefs = {}) {
  const code = String(profile?.code || '');
  return AXES.some((axis, i) => {
    const v = prefs[axis] || 0;
    if (Math.abs(v) < SHIFT_THRESHOLD) return false;
    const side = v > 0 ? axis[0] : axis[1];
    return code[i] && side !== code[i];
  });
}

/** その月の記録だけ */
export function visitsInMonth(visits, now = new Date()) {
  const key = monthKey(now);
  return visits.filter((v) => monthKey(new Date(v.at)) === key);
}

/** わたしの数字 */
export function meStats(visits, saved, now = new Date()) {
  return {
    visitedShops: new Set(visits.map((v) => v.shopId)).size,
    saved: saved.length,
    thisMonth: visitsInMonth(visits, now).length,
  };
}

/** 店ごとの最後の評価 { 店id: 'again' | 'ok' | 'no' } */
export function lastRatings(visits) {
  const out = {};
  [...visits].sort((a, b) => a.at - b.at).forEach((v) => { if (v.rating) out[v.shopId] = v.rating; });
  return out;
}

/** 月まとめ。その月に記録が無ければ null */
export function monthSummary(visits, shops, now = new Date()) {
  const inMonth = visitsInMonth(visits, now);
  if (!inMonth.length) return null;
  const byShop = new Map(shops.map((s) => [s.id, s]));

  const counts = {};
  inMonth.forEach((v) => { counts[v.shopId] = (counts[v.shopId] || 0) + 1; });
  const [topId, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const styles = {};
  inMonth.forEach((v) => {
    const st = byShop.get(v.shopId)?.style || 'その他';
    styles[st] = (styles[st] || 0) + 1;
  });
  const topStyle = Object.entries(styles).sort((a, b) => b[1] - a[1])[0][0];

  // はじめての味：この月に記録した品のうち、前の月までに記録していない品の数
  const start = new Date(Math.min(...inMonth.map((v) => v.at)));
  const before = new Set(visits.filter((v) => v.at < start.getTime()).flatMap((v) => v.items || []));
  const firsts = new Set(inMonth.flatMap((v) => v.items || []).filter((it) => !before.has(it)));

  return {
    shopCount: Object.keys(counts).length,
    topShop: byShop.get(topId) || { id: topId, name: inMonth.find((v) => v.shopId === topId)?.shopName || '', picks: [] },
    topCount,
    topStyle,
    firstTastes: firsts.size,
  };
}
