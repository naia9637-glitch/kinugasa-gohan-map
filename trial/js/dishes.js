// dishes.js — 料理の絵（assets/dishes.svg）と、下に敷く色の対応。DOMは触らない。
//   色は「料理の種類」の意味で使う。色そのものは tokens.css の --c-tomato など。

export const DISH_TONE = {
  men: 'tomato', don: 'sun', teishoku: 'mint', cafe: 'pink', plate: 'sky',
  udon: 'sky', kaisen: 'mint', nabe: 'sun', sushi: 'mint', konomi: 'tomato', yakitori: 'sun', inari: 'pink',
  abura: 'sun', burger: 'tomato', gyoza: 'sun', cake: 'mint', pan: 'pink', onigiri: 'sun',
  omurice: 'tomato', pasta: 'sky', hamburg: 'mint', donut: 'sky', yakiniku: 'sun',
};

// 上から順に見て、最初に当てはまった絵を使う（「カレーうどん」は、うどん。「カツ丼」は、丼）
const RULES = [
  [/いなり/, 'inari'],
  [/うどん/, 'udon'],
  [/カレー|ビリヤニ|ピラフ|ガパオ/, 'plate'],
  [/オムライス/, 'omurice'],
  [/バーガー|ビッグマック/, 'burger'],
  [/ハンバーグ/, 'hamburg'],
  [/ドーナツ/, 'donut'],
  [/ケーキ|シュー|タルト|パフェ|プディング|ガトー|シフォン|スイーツ/, 'cake'],
  [/パスタ|スパゲ|カルボナーラ/, 'pasta'],
  // 麺は、汁なし・うどん・汁あり（men）の3つに描き分ける
  [/油そば|まぜそば|焼きそば|チョウミン/, 'abura'],
  [/ラーメン|らーめん|らぁ麺|そば|冷やし中華/, 'men'],
  [/海鮮丼|まぐろ丼|鉄火丼/, 'kaisen'],
  [/寿司|鮨/, 'sushi'],
  [/丼/, 'don'],
  [/餃子/, 'gyoza'],
  [/焼き鳥|焼鳥|貴族焼|串/, 'yakitori'],
  [/ねぎ焼き|お好み/, 'konomi'],
  [/鍋|すき焼き|湯豆腐|麻辣湯/, 'nabe'],
  [/焼肉|カルビ/, 'yakiniku'],
  [/おむすび|おにぎり/, 'onigiri'],
  [/パン|クロワッサン|ベーグル|トースト|サンド/, 'pan'],
  [/定食|唐揚げ|カツ|かつ|コロッケ/, 'teishoku'],
  [/コーヒー|ラテ|カフェ/, 'cafe'],
];

/** 料理の名前 → 絵の名前。当てはまる絵が無ければ '' */
export function dishOfFood(name) {
  const n = String(name || '');
  return RULES.find(([re]) => re.test(n))?.[1] || '';
}

/** お店の絵：おすすめの品名から。分からなければ種類から */
export function dishOf(shop) {
  const byName = dishOfFood(shop?.picks?.[0]?.item) || dishOfFood(shop?.genre);
  if (byName) return byName;
  if (shop?.cafe) return 'cafe';
  return { 麺: 'men', 丼: 'don', 定食: 'teishoku', カフェ: 'cafe' }[shop?.style] || 'plate';
}
export const toneOf = (dish) => DISH_TONE[dish] || 'sky';

/** 料理の絵 → お店の種類（投稿で、食べたものから種類を決める） */
export function styleOfFood(name) {
  const d = dishOfFood(name);
  if (['men', 'abura', 'udon', 'pasta'].includes(d)) return '麺';
  if (['don', 'kaisen'].includes(d)) return '丼';
  if (['teishoku', 'hamburg'].includes(d)) return '定食';
  if (['cafe', 'cake', 'pan', 'donut'].includes(d)) return 'カフェ';
  return '';
}
