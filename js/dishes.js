// dishes.js — 料理の絵（assets/dishes.svg）と、下に敷く色の対応。DOMは触らない。
//   色は「料理の種類」の意味で使う。色そのものは tokens.css の --c-tomato など。

export const DISH_TONE = {
  men: 'tomato', don: 'sun', teishoku: 'mint', cafe: 'pink', plate: 'sky',
  udon: 'sky', kaisen: 'mint', nabe: 'sun', sushi: 'mint', konomi: 'tomato', yakitori: 'sun', inari: 'pink',
};

/** 料理の名前 → 絵の名前。当てはまる絵が無ければ '' */
export function dishOfFood(name) {
  const n = String(name || '');
  if (/カレー|オムライス|ハンバーグ/.test(n)) return 'plate';
  if (/いなり/.test(n)) return 'inari';
  if (/うどん/.test(n)) return 'udon';
  if (/焼きそば|ラーメン|中華そば/.test(n)) return 'men';
  if (/海鮮丼|まぐろ丼|鉄火丼/.test(n)) return 'kaisen';
  if (/寿司|鮨/.test(n)) return 'sushi';
  if (/丼/.test(n)) return 'don';
  if (/焼き鳥/.test(n)) return 'yakitori';
  if (/ねぎ焼き|お好み/.test(n)) return 'konomi';
  if (/鍋|すき焼き|湯豆腐/.test(n)) return 'nabe';
  if (/定食/.test(n)) return 'teishoku';
  if (/コーヒー|ラテ|カフェ/.test(n)) return 'cafe';
  return '';
}

/** お店の絵：おすすめの品名から。分からなければ種類から */
export function dishOf(shop) {
  const byName = dishOfFood(shop?.picks?.[0]?.item);
  if (byName) return byName;
  if (shop?.cafe) return 'cafe';
  return { 麺: 'men', 丼: 'don', 定食: 'teishoku' }[shop?.style] || 'plate';
}
export const toneOf = (dish) => DISH_TONE[dish] || 'sky';
