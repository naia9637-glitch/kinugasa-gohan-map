// match.js — ホームの「4問で、今日の3軒」。質問と、お店の選び方。DOMは触らない。
//   元は班で考えた質問の案。似た質問をまとめ、お店のデータで答えられるものだけにしてある。
//   質問を変えるときは、ここの QUESTIONS_TODAY と、js/strings.js の match を直す。
import { openState } from './data.js';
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

/** 1軒を見て、点数・合っているところ（why）・ちがうところ（but）を出す。書かれていないことは、理由にしない */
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

  const price = shop.picks[0]?.price ?? null;
  const cost = price ?? shop.budget;
  if (a.budget !== 'any') {
    const max = Number(a.budget);
    if (cost === null) { score -= 14; but.push('noPrice'); }
    else if (cost <= max) { score += 4; why.push(price === null ? 'budgetGuess' : 'budget'); }
    else { score -= 14 + Math.min(10, (cost - max) / 200); but.push('over'); }
  }

  const state = openState(shop, now);
  if (state === 'open') score += 6;
  if (state === 'closed') score -= 18;
  score += Math.max(0, 4 - shop.walkMin / 5) + dayLuck(shop.id, day);
  if (shop.walkMin > FAR_MIN) { score -= 9; but.push('far'); }
  if (lastRating[shop.id] === 'again') score += 2;
  if (lastRating[shop.id] === 'no') score -= 30;
  return { shop, score, why, but };
}

/** 合う順に全部。同じ種類の店が続かないように、少しだけ散らす */
export function matchShops(shops, answers, ctx) {
  const left = shops.map((s) => judge(s, answers, ctx)).sort((a, b) => b.score - a.score || a.shop.walkMin - b.shop.walkMin);
  const out = [];
  while (left.length) {
    const recent = out.slice(-(out.length % MATCH_SIZE || MATCH_SIZE)).map((x) => x.shop.genre);
    const best = out.length % MATCH_SIZE === 0 ? 0 : left.findIndex((x) => !recent.includes(x.shop.genre) && x.score >= left[0].score - 4);
    out.push(...left.splice(Math.max(0, best), 1));
  }
  return out;
}
