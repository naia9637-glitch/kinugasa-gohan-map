// stickers.js — ステッカー帳：どんなときに、どのステッカーがもらえるか。DOMは触らない。
//   絵は js/ui/stickerart.js（id が同じもの）。count(x) が goal に届いたらもらえる。
//   x には { visits, shops（id→店）, posts, meta, unique（行った店の数） } が入る。
const styleCount = (x, test) => new Set(x.visits.filter((v) => { const s = x.shops.get(v.shopId); return s && test(s); }).map((v) => v.shopId)).size;

export const STICKERS = [
  { id: 'first', name: '若葉マーク', how: 'お店の記録を1つ付ける', goal: 1, count: (x) => x.visits.length },
  { id: 'men', name: '雷文', how: '麺の店に3軒行く', goal: 3, count: (x) => styleCount(x, (s) => s.style === '麺') },
  { id: 'don', name: 'のれん', how: '丼の店に3軒行く', goal: 3, count: (x) => styleCount(x, (s) => s.style === '丼') },
  { id: 'teishoku', name: '食券', how: '定食の店に3軒行く', goal: 3, count: (x) => styleCount(x, (s) => s.style === '定食') },
  { id: 'cafe', name: 'マッチ箱', how: 'カフェに3軒行く', goal: 3, count: (x) => styleCount(x, (s) => s.cafe) },
  { id: 'again', name: 'まいど', how: '同じ店に2回行く', goal: 2, count: (x) => Math.max(0, ...Object.values(x.visits.reduce((o, v) => ({ ...o, [v.shopId]: (o[v.shopId] || 0) + 1 }), {}))) },
  { id: 'far', name: '遠征きっぷ', how: '大学から徒歩15分以上の店に行く', goal: 1, count: (x) => styleCount(x, (s) => s.campusMin >= 15) },
  { id: 'cheap', name: '割引シール', how: '500円以内の料理がある店に行く', goal: 1, count: (x) => styleCount(x, (s) => s.picks[0]?.price != null && s.picks[0].price <= 500) },
  { id: 'post', name: 'レシート', how: '食べたものを投稿する', goal: 1, count: (x) => x.posts.length },
  { id: 'vote', name: '黒板', how: '友達と投票でお店を決める', goal: 1, count: (x) => x.meta.votes || 0 },
  { id: 'ten', name: '千社札', how: 'ちがう店に10軒行く', goal: 10, count: (x) => x.unique },
  { id: 'master', name: '御朱印', how: 'ちがう店に30軒行く', goal: 30, count: (x) => x.unique },
];

/** まだ持っていないステッカーを押したときに出すお店（まだ行っていない店。again だけは、1回行った店） */
export function stickerShops(id, shops, visits) {
  const been = new Set(visits.map((v) => v.shopId));
  const fresh = shops.filter((s) => !been.has(s.id));
  const by = {
    men: (s) => s.style === '麺', don: (s) => s.style === '丼', teishoku: (s) => s.style === '定食', cafe: (s) => s.cafe,
    far: (s) => s.campusMin >= 15, cheap: (s) => s.picks[0]?.price != null && s.picks[0].price <= 500,
  }[id];
  if (id === 'again') return shops.filter((s) => been.has(s.id));
  return by ? fresh.filter(by) : fresh;
}

/** そのステッカーをもらった記録（お店の名前と日）。記録を古い順に足していき、はじめて目標に届いたところ */
export function stickerOrigin(id, { visits, shops, posts, meta }) {
  const s = STICKERS.find((x) => x.id === id);
  const map = new Map(shops.map((x) => [x.id, x]));
  const old = (list) => [...list].sort((a, b) => a.at - b.at);
  if (id === 'post') { const p = old(posts)[0]; return p ? { at: p.at, name: p.name } : null; }
  if (!s || id === 'vote') return null;
  const list = old(visits);
  for (let i = 1; i <= list.length; i += 1) {
    const part = list.slice(0, i);
    if (s.count({ visits: part, shops: map, posts, meta, unique: new Set(part.map((v) => v.shopId)).size }) >= s.goal) return { at: list[i - 1].at, name: map.get(list[i - 1].shopId)?.name || list[i - 1].shopName || '' };
  }
  return null;
}

/** 今の記録から、ステッカーごとの進み具合 */
export function stickerState({ visits, shops, saved, posts, meta }) {
  const map = new Map(shops.map((s) => [s.id, s]));
  const x = { visits, saved, posts, meta, shops: map, unique: new Set(visits.map((v) => v.shopId)).size };
  return STICKERS.map((s) => { const n = Math.min(s.goal, s.count(x)); return { ...s, n, have: n >= s.goal }; });
}

/** 制覇率：行ったことのある、今も載っているお店 ÷ 載っているお店（同じ店に何回行っても1軒） */
export function conquest(visits, shops) {
  const ids = new Set(shops.map((s) => s.id));
  const n = new Set(visits.map((v) => v.shopId).filter((id) => ids.has(id))).size;
  return { n, total: shops.length, rate: shops.length ? Math.round((n / shops.length) * 1000) / 10 : 0 };
}
