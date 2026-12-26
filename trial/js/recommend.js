// recommend.js — 「今日のおすすめ」の点数。DOMは触らない。
// 点数の重みは、この WEIGHTS の1か所だけで変える。

import { openState, priceFit, goTier } from './data.js';

export const WEIGHTS = {
  moodAppetite: 40,   // 気分のチップ（がっつり／かるめ）に合う
  moodStyle: 40,      // 気分のチップ（麺／丼／定食／カフェ）に合う
  typeMain: 10,       // タイプの1文字目（肉か魚・野菜か）と店のグループが同じ
  typeOrigin: 8,      // タイプの2文字目（冒険か定番か）と店のグループが同じ
  overBudget: -20,    // 予算の上限を超える
  open: 12,           // 営業中
  nearMax: 8,         // 近いほど加点（キャンパスの前で最大）
  nearRangeMin: 15,   // この分数までが「近い」。超えたら減点
  far: -10,           // 徒歩15分を超える
  again: 6,           // 行った記録が「また行く」
  notForMe: -40,      // 行った記録が「合わなかった」
  prefPerPoint: 1.2,  // 「どっち派？」で育った好み（1点あたり）
  yesterday: -8,      // 前の日の「今日のいちばん」と同じ店
  sameStyle: -6,      // この3日に食べたのと同じ種類
};

function moodAppetiteMatch(shop, appetite) {
  if (shop.appetite) return shop.appetite === appetite;
  if (appetite === 'がっつり') return shop.group.startsWith('g');
  if (appetite === 'かるめ') return shop.group.startsWith('a');
  return false;
}

function moodStyleMatch(shop, style) {
  return style === 'カフェ' ? shop.cafe : shop.style === style;
}

/**
 * 1軒の点数。
 * ctx: { now, mood: { appetite, style }, profile: { code, budgetMax }, prefs: { GA, BT, SW, CR },
 *        lastRating: { 店id: 'again'|'ok'|'no' }, yesterdayId, recentStyles: [この3日に食べた種類], confirmed: (shop) => 人数の条件が確認できているか }
 */
export function scoreShop(shop, ctx) {
  const W = WEIGHTS;
  let score = 0;
  const mood = ctx.mood || {};
  if (mood.appetite && moodAppetiteMatch(shop, mood.appetite)) score += W.moodAppetite;
  if (mood.style && moodStyleMatch(shop, mood.style)) score += W.moodStyle;

  const code = String(ctx.profile?.code || '');
  if (code && shop.group) {
    if (shop.group[0] === code[0].toLowerCase()) score += W.typeMain;
    if (shop.group[1] === code[1].toLowerCase()) score += W.typeOrigin;
  }

  const max = ctx.profile?.budgetMax;
  const fit = max ? priceFit(shop, max) : 'in';
  if (fit === 'over' || (fit === 'unknown' && shop.budget !== null && shop.budget > max)) score += W.overBudget;

  if (openState(shop, ctx.now) === 'open') score += W.open;

  if (shop.walkMin > W.nearRangeMin) score += W.far;
  else score += W.nearMax * (1 - shop.walkMin / W.nearRangeMin);

  const rating = ctx.lastRating?.[shop.id];
  if (rating === 'again') score += W.again;
  if (rating === 'no') score += W.notForMe;

  const p = ctx.prefs || {};
  if (shop.group) {
    score += W.prefPerPoint * (shop.group[0] === 'g' ? (p.GA || 0) : -(p.GA || 0));
    score += W.prefPerPoint * (shop.group[1] === 'b' ? (p.BT || 0) : -(p.BT || 0));
  }
  if (shop.solo === true) score += W.prefPerPoint * 0.5 * (p.SW || 0);

  if (ctx.yesterdayId && shop.id === ctx.yesterdayId) score += W.yesterday;
  if (ctx.recentStyles?.includes(shop.style)) score += W.sameStyle;
  return score;
}

/** 点数の高い順。着いて食べる時間がない店・閉まっている店は下に回し、人数を選んだら確認できた店を先にする */
export function rankShops(shops, ctx) {
  return shops
    .map((shop) => ({ shop, score: scoreShop(shop, ctx), tier: goTier(shop, ctx.now), sure: ctx.confirmed?.(shop) ? 0 : 1 }))
    .sort((a, b) => (a.tier - b.tier) || (a.sure - b.sure) || (b.score - a.score) || (a.shop.distance - b.shop.distance))
    .map((x) => x.shop);
}

/** 気分のチップ（各段1つまで）に合う店か。選んでいない段は問わない */
export function matchesMood(shop, mood = {}) {
  if (mood.appetite && !moodAppetiteMatch(shop, mood.appetite)) return false;
  if (mood.style && !moodStyleMatch(shop, mood.style)) return false;
  return true;
}
