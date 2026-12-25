// post.js — 投稿の中身を作る。DOMは触らない。
// 投稿は押した人の端末の中に入る。サーバーには送らない。みんなに見せるときは、画像か文字を班に送る。
import { normalizeShop } from './data.js';
import { styleOfFood } from './dishes.js';
import { makeKey, makeRef, showKey } from './secret.js';

export const GRADES = ['1回生', '2回生', '3回生', '4回生', '院生'];
export const COMMENT_MAX = 60;

/** Googleマップのリンクから緯度・経度を読む。読めなければ null */
export function parseLatLng(url) {
  let s = String(url || '');
  try { s = decodeURIComponent(s); } catch { /* そのまま読む */ }
  const pats = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/];
  for (const p of pats) {
    const m = p.exec(s);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    }
  }
  return null;
}

/** イニシャルの1文字。全角や小文字は直す。英字でなければ '' */
export function initialLetter(v) {
  const m = String(v ?? '').normalize('NFKC').toUpperCase().match(/[A-Z]/g);
  return m ? m[m.length - 1] : '';
}

const text = (v) => String(v ?? '').trim();
const yen = (v) => {
  const n = Number(text(v).normalize('NFKC').replace(/[,円¥\s]/g, ''));
  return text(v) && Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n) : null;
};

/** 投稿番号：この端末の持ち主だけが知っている番号。画像にも、公開するデータにも書かない */
export const postNo = (p) => showKey(p.key);

/** 足りない項目の名前（画面の上から順）。空ならそろっている */
export function missingFields(d) {
  const out = [];
  if (!text(d.name)) out.push('name');
  if (!text(d.item)) out.push('item');
  if (!initialLetter(d.i1) || !initialLetter(d.i2)) out.push('initials');
  if (!GRADES.includes(d.grade)) out.push('grade');
  return out;
}

/** 入力から、端末に残す投稿を作る */
export function makePost(d, photo = '', now = Date.now()) {
  const loc = Number.isFinite(d.lat) && Number.isFinite(d.lng) ? { lat: d.lat, lng: d.lng } : parseLatLng(d.mapUrl);
  return {
    id: `p${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    key: makeKey(),   // 投稿番号（秘密）
    ref: makeRef(),   // 公開してもよい番号
    at: now,
    shopId: d.shopId || '',
    name: text(d.name),
    ...(d.shopId || !loc ? {} : { lat: Number(loc.lat.toFixed(6)), lng: Number(loc.lng.toFixed(6)) }),
    item: text(d.item),
    price: yen(d.price),
    comment: text(d.comment).slice(0, COMMENT_MAX),
    by: `${initialLetter(d.i1)}.${initialLetter(d.i2)}.（${d.grade}）`,
    photo,
  };
}

/** 投稿をお店に重ねる。リストに無いお店は、場所があれば新しいお店として足す */
export function mergePosts(shops, posts) {
  if (!posts.length) return shops;
  const sorted = [...posts].sort((a, b) => b.at - a.at);
  const withMine = shops.map((s) => {
    const mine = sorted.filter((p) => p.shopId === s.id);
    return mine.length ? { ...s, mine, myPhoto: mine.find((p) => p.photo)?.photo || '' } : s;
  });
  const added = new Map();
  sorted.filter((p) => !p.shopId && Number.isFinite(p.lat)).forEach((p) => {
    const same = added.get(p.name);
    if (same) { same.mine.push(p); same.myPhoto ||= p.photo; return; }
    const style = styleOfFood(p.item);
    added.set(p.name, {
      ...normalizeShop({ id: `mine-${p.id}`, name: p.name, genre: '', style, lat: p.lat, lng: p.lng, budget: p.price, picks: [{ item: p.item, price: p.price }] }),
      mine: [p], myPhoto: p.photo,
    });
  });
  return [...withMine, ...added.values()];
}

/** shops.json に貼れる形（班の人むけ） */
export function entryJson(p) {
  const d = new Date(p.at);
  return JSON.stringify({
    id: p.shopId || `post-${p.ref}`, name: p.name, style: styleOfFood(p.item) || undefined,
    picks: [{ item: p.item, price: p.price ?? undefined }], budget: p.price ?? undefined,
    lat: p.lat, lng: p.lng, comment: p.comment || undefined, by: p.by,
    checkedAt: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
  }, null, 2);
}
