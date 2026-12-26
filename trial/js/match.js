// match.js — ホームの「4問で3軒を比べる」。質問と、お店の選び方。DOMは触らない。
//   元は班で考えた質問の案。似た質問をまとめ、お店のデータで答えられるものだけにしてある。
//   質問を変えるときは、ここの QUESTIONS_TODAY と、js/strings.js の match を直す。
import { openState, arrival, goTier, payPrice, priceFit, serveUnsure } from './data.js';
import { STR } from './strings.js';

const Q = STR.match.questions;
const make = (id, values) => ({ id, title: Q[id].title, options: values.map((value) => ({ value, label: Q[id].options[value] })) });
export const QUESTIONS_TODAY = [
  make('company', ['solo', 'many']),
  make('hunger', ['がっつり', 'ふつう', 'かるめ']),
  make('mood', ['rich', 'light', 'sweet', 'any']),
  make('budget', ['800', '1000', '1500', 'any']),
];
export const MATCH_SIZE = 3;
const FAR_MIN = 15; // 歩いてこの分数を超えるお店は、後ろに回す

const SWEET = /ケーキ|スイーツ|ドーナツ|パフェ|シフォン|ショコラ|プディング|シュー|あんぱん|ザマンド/;
const isCafe = (s) => s.style === 'カフェ';
const isSweet = (s) => isCafe(s) && SWEET.test([s.genre, ...s.picks.map((p) => p.item)].join(' '));
/** 同じ答えでも、日によって少し入れ替わるように足す点（0〜3）。同じ日の間は変わらない */
function dayLuck(id, day) {
  let h = 7;
  for (const c of `${id}${day}`) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return (h / 9973) * 3;
}
const SIZE = ['かるめ', 'ふつう', 'がっつり'];

/**
 * 1軒を見て、点数・合っているところ（why）・ちがうところ（but）を出す。書かれていないことは、理由にしない。
 * ok：予算の中で、着いてから食べる時間もある店。そうでない店は、3軒には混ぜない
 */
export function judge(shop, a, { now, day = '', lastRating = {} } = {}) {
  const why = [];
  const but = [];
  let score = 0;

  if (a.company === 'solo' && shop.solo === true) { score += 5; why.push('solo'); }
  if (a.company === 'solo' && shop.solo === false) { score -= 20; but.push('solo'); }
  if (a.company === 'many' && shop.party === true) { score += 5; why.push('many'); }
  if (a.company === 'many' && shop.party === false) { score -= 20; but.push('many'); }

  const gap = SIZE.indexOf(shop.appetite) - SIZE.indexOf(a.hunger);
  if (gap === 0) { score += 6; why.push(shop.appetite); } else { score -= Math.abs(gap) * 3; but.push(gap > 0 ? 'more' : 'less'); }

  if (a.mood === 'sweet') {
    if (isSweet(shop)) { score += 16; why.push('sweet'); } else { score -= 16; but.push('mood'); }
  } else if (isCafe(shop) && a.hunger !== 'かるめ') {
    score -= 8; // ごはんを食べたいときに、カフェを先に出さない
  }
  if (a.mood === 'rich' || a.mood === 'light') {
    const fits = !isCafe(shop) && shop.group?.[0] === (a.mood === 'rich' ? 'g' : 'a');
    if (fits) { score += 10; why.push(a.mood); } else { score -= 8; but.push('mood'); }
  }

  let ok = true;
  let over = 0;
  if (a.budget !== 'any') {
    const max = Number(a.budget);
    const fit = priceFit(shop, max);
    if (fit === 'in') { score += 4; why.push('budget'); } else ok = false;
    if (fit === 'over') { over = payPrice(shop) - max; score -= 14 + Math.min(10, over / 200); but.push('over'); }
    if (fit === 'unknown') { score -= shop.budget !== null && shop.budget <= max ? 8 : 16; but.push('noPrice'); }
  }
  if (serveUnsure(shop, now)) { score -= 8; but.push('serve'); }

  const { state } = arrival(shop, now);
  if (state === 'ok') score += 6;
  if (goTier(shop, now) > 0) {
    ok = false;
    score -= 18;
    but.push(state === 'tight' ? 'tight' : openState(shop, now) === 'closed' && state !== 'closed' ? 'early' : 'closed');
  }
  if (state === 'unknown') { ok = false; score -= 10; but.push('hours'); }
  score += Math.max(0, 4 - shop.walkMin / 5) + dayLuck(shop.id, day);
  if (shop.walkMin > FAR_MIN) { score -= 9; but.push('far'); }
  if (lastRating[shop.id] === 'again') score += 2;
  if (lastRating[shop.id] === 'no') score -= 30;
  return { shop, score, why, but, ok, over };
}

/** main：予算と時間の条件に合う店 ／ rest：予算を超える・値段が未確認・着くころ閉まっている店（見たい人だけが開く） */
export function matchShops(shops, answers, ctx) {
  const all = shops.map((s) => judge(s, answers, ctx)).sort((a, b) => b.score - a.score || a.shop.walkMin - b.shop.walkMin);
  return { main: spread(all.filter((x) => x.ok)), rest: spread(all.filter((x) => !x.ok)) };
}

/** 同じ種類の店が続かないように、少しだけ散らす */
function spread(left) {
  const out = [];
  while (left.length) {
    const recent = out.slice(-(out.length % MATCH_SIZE || MATCH_SIZE)).map((x) => x.shop.genre);
    const best = out.length % MATCH_SIZE === 0 ? 0 : left.findIndex((x) => !recent.includes(x.shop.genre) && x.score >= left[0].score - 4);
    out.push(...left.splice(Math.max(0, best), 1));
  }
  return out;
}
