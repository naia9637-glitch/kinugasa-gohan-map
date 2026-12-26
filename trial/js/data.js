// data.js — データの読み込みと計算（徒歩分・営業中・検索・並べ替え）
// 画面（DOM）は触らない。

import { CAMPUS } from './campus.js';
import { normalizeGroup } from './groups.js';

export { CAMPUS };

const CLOSING_SOON_MIN = 45; // 閉店のこの分前から「まもなく閉店」
const WALK_FACTOR = 1.3;   // 直線距離を道のりにするための倍率
const WALK_M_PER_MIN = 80; // 歩く速さ（分速80m）

const APPETITES = ['がっつり', 'ふつう', 'かるめ'];
const STAPLES = ['ご飯', '麺', 'パン', 'その他'];
const STYLES = ['定食', '丼', '麺', 'カフェ', 'その他'];

/** config.json を読む。無い・読めないときはキーなしとして扱う */
export async function loadConfig(url = '../config.json') {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const json = await res.json();
    return { mapsApiKey: String(json.mapsApiKey || '').trim(), mapId: String(json.mapId || '').trim() };
  } catch {
    return { mapsApiKey: '', mapId: '' };
  }
}

/** shops.json（テスト時は test/shops.sample.json）を読む */
export async function loadShops({ sample = false } = {}) {
  const url = sample ? 'test/shops.sample.json' : 'shops.json';
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`shops: ${res.status}`);
  const raw = await res.json();
  if (!Array.isArray(raw)) throw new Error('shops: not an array');
  const seen = new Set();
  return raw
    .filter((s) => s && s.id && s.name && Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng)))
    .filter((s) => (seen.has(String(s.id)) ? false : seen.add(String(s.id))))
    .map(normalizeShop);
}

/** お知らせ（data/news.json、新しい順）。無い・読めないときは空 */
export async function loadNews(url = 'data/news.json') {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const raw = await res.json();
    return (Array.isArray(raw) ? raw : []).filter((n) => n && n.id && n.title)
      .map((n) => ({ id: String(n.id), date: String(n.date || ''), title: String(n.title), text: String(n.text || ''),
        tone: ['tomato', 'sun', 'mint', 'pink', 'sky'].includes(n.tone) ? n.tone : 'sun', dish: String(n.dish || 'don'), image: String(n.image || ''), alt: String(n.alt || ''), caption: String(n.caption || ''),
        sections: (Array.isArray(n.sections) ? n.sections : []).map((s) => ({ ...s, href: /^(#|https:\/\/)/.test(s.href || '') ? s.href : '' })) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (err) {
    console.warn('news:', err?.message || err);
    return [];
  }
}

/** data/types.json（16タイプ）と data/meanings.json（4つの軸の意味）を読む。失敗したら空 */
export async function loadTypes() {
  try {
    const [types, meanings] = await Promise.all(
      ['data/types.json', 'data/meanings.json'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); })),
    );
    return { types: Array.isArray(types) ? types : [], meanings: Array.isArray(meanings) ? meanings : [] };
  } catch (err) {
    console.warn(err);
    return { types: [], meanings: [] };
  }
}

/** リンクは https だけ通す（javascript: などを入れられないように） */
const httpsUrl = (v) => (/^https:\/\//i.test(String(v || '')) ? String(v) : '');

const num = (v) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const oneOf = (v, list) => (list.includes(String(v ?? '').trim()) ? String(v).trim() : '');

/** ジャンルから種類（style）をおおまかに決める（style が書かれていないとき用） */
function styleFromGenre(genre) {
  const g = String(genre || '');
  if (/ラーメン|うどん|そば|麺|パスタ/.test(g)) return '麺';
  if (/丼/.test(g)) return '丼';
  if (/定食|食堂/.test(g)) return '定食';
  if (/カフェ|喫茶|パン|スイーツ/.test(g)) return 'カフェ';
  return g ? 'その他' : '';
}

/** 書かれた値をそろえる（投稿で足した新しいお店にも使う） */
export function normalizeShop(s) {
  const lat = Number(s.lat);
  const lng = Number(s.lng);
  const meters = distanceMeters(CAMPUS, { lat, lng });
  // 前のデータでは group が「大人数OK（true/false）」だった。いまは party に入れる。
  const party = typeof s.party === 'boolean' ? s.party : (typeof s.group === 'boolean' ? s.group : null);
  const style = oneOf(s.style, STYLES) || styleFromGenre(s.genre);
  return {
    ...s,
    id: String(s.id),
    lat,
    lng,
    group: normalizeGroup(s.group),
    party,
    solo: typeof s.solo === 'boolean' ? s.solo : null,
    appetite: oneOf(s.appetite, APPETITES),
    staple: oneOf(s.staple, STAPLES),
    style,
    cafe: s.cafe === true || style === 'カフェ',
    budget: num(s.budget),
    picks: (Array.isArray(s.picks) ? s.picks : [])
      .filter((p) => p && String(p.item || '').trim())
      .slice(0, 2)
      .map((p) => ({ item: String(p.item).trim(), price: num(p.price), studentPrice: num(p.studentPrice), studentNote: String(p.studentNote || '').trim(), note: String(p.note || '').trim(), image: String(p.image || '').trim(), credit: p.credit ? { ...p.credit, url: httpsUrl(p.credit.url) } : null })),
    distance: meters,
    walkMin: walkMinutes(meters),
  };
}

/** 徒歩を origin から計算し直す（null なら大学から） */
export function withOrigin(shops, origin) {
  return shops.map((s) => {
    const meters = distanceMeters(origin || CAMPUS, s);
    return { ...s, distance: meters, walkMin: walkMinutes(meters) };
  });
}

// ---------- 値段。「○○円以内」は、どの画面でもここの payPrice と priceFit で決める ----------
/** 表示している一品に、学生が実際に払う額。学割の値段がわかっていれば学割、わからなければ null */
export function payPrice(shop) {
  const p = shop.picks[0];
  return p?.studentPrice ?? p?.price ?? null;
}
/** 予算に入るか：'in'（入る）| 'over'（超える）| 'unknown'（値段が未確認） */
export function priceFit(shop, max) {
  const price = payPrice(shop);
  if (price === null) return 'unknown';
  return price <= max ? 'in' : 'over';
}
/** 餃子1皿・ケーキ1つなど、その一品だけでは食事の目安に足りない店 */
export function isSideDish(shop) {
  const price = payPrice(shop);
  return price !== null && shop.budget !== null && shop.budget > (shop.picks[0].price ?? price) * 1.2;
}
/** ピンや並べ替えに使う値段：払う額。未確認なら、お店の目安 */
export function shopPrice(shop) {
  return payPrice(shop) ?? shop.budget ?? null;
}

/** 2点間の直線距離（m） */
export function distanceMeters(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** 徒歩○分で行ける直線距離（m）。地図の輪に使う */
export function walkRadius(min) { return (min * WALK_M_PER_MIN) / WALK_FACTOR; }

/** 徒歩何分：直線距離 × 1.3 ÷ 分速80m（最低1分） */
export function walkMinutes(meters) {
  return Math.max(1, Math.round((meters * WALK_FACTOR) / WALK_M_PER_MIN));
}

// ---------- 日本時間 ----------
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const jstFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
});

/** 日本時間の { y, m, d, day(0=日), hour, minutes(0時からの分) } */
export function jst(now = new Date()) {
  const p = Object.fromEntries(jstFormat.formatToParts(now).map((x) => [x.type, x.value]));
  const hour = Number(p.hour) % 24;
  return {
    y: Number(p.year), m: Number(p.month), d: Number(p.day),
    day: DAY_KEYS.indexOf(p.weekday.toLowerCase().slice(0, 3)),
    hour, minutes: hour * 60 + Number(p.minute),
  };
}

/** 日本時間の日付の文字列（2026-12-17） */
export function dayKey(now = new Date()) {
  const t = jst(now);
  return `${t.y}-${String(t.m).padStart(2, '0')}-${String(t.d).padStart(2, '0')}`;
}

/** 日本時間の月の文字列（2026-12） */
export function monthKey(now = new Date()) {
  return dayKey(now).slice(0, 7);
}

/** 週の文字列（その週の月曜の日付） */
export function weekKey(now = new Date()) {
  const t = jst(now);
  const monday = new Date(Date.UTC(t.y, t.m - 1, t.d - ((t.day + 6) % 7)));
  return monday.toISOString().slice(0, 10);
}

// ---------- 営業時間 ----------
function toMinutes(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** 1つの時間帯 ["11:00","15:00"] を [開始分, 終了分] に。日をまたぐ時は終了に +24時間 */
function toRange(pair) {
  if (!Array.isArray(pair) || pair.length < 2) return null;
  const a = toMinutes(pair[0]);
  let b = toMinutes(pair[1]);
  if (a === null || b === null) return null;
  if (b <= a) b += 1440;
  return [a, b];
}

const hhmm = (min) => `${Math.floor((min % 1440) / 60)}:${String(min % 60).padStart(2, '0')}`;

/**
 * 営業の状態をくわしく返す。
 * { state: 'open'|'closed'|'unknown', until: '15:00'（営業中の終わり）, left: 閉まるまでの分, next: '17:00'（今日このあと開く時刻） }
 * openHours が無い店・その曜日が書かれていない店は 'unknown'
 */
export function openInfo(shop, now = new Date()) {
  const oh = shop.openHours;
  if (!oh || typeof oh !== 'object' || Object.keys(oh).length === 0) return { state: 'unknown' };
  const { day, minutes } = jst(now);
  const today = oh[DAY_KEYS[day]];
  const yesterday = oh[DAY_KEYS[(day + 6) % 7]];
  const todayRanges = (Array.isArray(today) ? today : []).map(toRange).filter(Boolean);

  if (todayRanges.some((r) => r[0] === 0 && r[1] >= 1440)) return { state: 'open', allDay: true };
  for (const r of todayRanges) {
    if (minutes >= r[0] && minutes < r[1]) return { state: 'open', until: hhmm(r[1]), left: r[1] - minutes, soon: r[1] - minutes <= CLOSING_SOON_MIN };
  }
  // 前の日から日付をまたいで続いている営業
  for (const r of (Array.isArray(yesterday) ? yesterday : []).map(toRange).filter(Boolean)) {
    if (r[1] > 1440 && minutes + 1440 < r[1]) return { state: 'open', until: hhmm(r[1]), left: r[1] - minutes - 1440, soon: r[1] - minutes - 1440 <= CLOSING_SOON_MIN };
  }
  if (!Array.isArray(today)) return { state: 'unknown' };
  const later = todayRanges.filter((r) => r[0] > minutes).sort((a, b) => a[0] - b[0])[0];
  return { state: 'closed', next: later ? hhmm(later[0]) : '' };
}

/** 'open' | 'closed' | 'unknown' */
export function openState(shop, now = new Date()) {
  return openInfo(shop, now).state;
}

/** 日本時間の「12:52」 */
export const clock = (date) => hhmm(jst(date).minutes);

const EAT_MIN = 15; // 着いてから食べるのに、少なくともほしい分数
/**
 * 今から歩いて着いたときの様子。
 * state：'ok'（食べる時間がある）| 'tight'（着いても閉店が近い）| 'closed'（閉まっている）| 'unknown'
 */
export function arrival(shop, now = new Date(), eat = EAT_MIN) {
  const at = new Date(now.getTime() + shop.walkMin * 60000);
  const i = openInfo(shop, at);
  const state = i.state !== 'open' ? i.state : (i.allDay || i.left >= eat ? 'ok' : 'tight');
  return { state, at: clock(at), left: i.allDay ? Infinity : i.left ?? 0 };
}
/** すすめる順の段：0 今から行って食べられる ／ 1 閉店が近い・まだ開いていない ／ 2 着くころ閉まっている */
export function goTier(shop, now = new Date()) {
  const { state } = arrival(shop, now);
  if (state === 'closed') return 2;
  return state === 'tight' || openInfo(shop, now).state === 'closed' ? 1 : 0;
}
/** 朝だけ・昼だけらしい料理名で、今がその時間でないとき（店は開いていても、出ているかは未確認） */
export function serveUnsure(shop, now = new Date()) {
  const item = shop.picks[0]?.item || '';
  const { hour } = jst(now);
  return (/モーニング/.test(item) && (hour < 5 || hour >= 11)) || (/ランチ/.test(item) && (hour < 10 || hour >= 15));
}

// ---------- 検索・絞り込み・並べ替え ----------

/** 店名・料理名・ジャンル・種類・名物で探す */
export function searchShops(shops, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return shops;
  const words = q.split(/\s+/);
  return shops.filter((s) => {
    const hay = [s.name, s.genre, s.style, s.specialty, ...s.picks.map((p) => p.item)].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/**
 * filters.js の定義（sections）と、今の選択（values）で店を絞り込む。
 * values: { mood: ['gattsuri', 'don'], budget: 'u1000', with: 'solo', walk: 'w10', openNow: true, ... }
 */
export function filterShops(shops, sections, values, now = new Date()) {
  const ctx = { now, openState };
  const tests = [];
  sections.forEach((sec) => {
    const v = values[sec.id];
    if (sec.type === 'chips' && Array.isArray(v) && v.length) {
      // 同じ kind の中は「どれか」、kind がちがえば「どれも」
      const byKind = {};
      sec.options.filter((o) => v.includes(o.value)).forEach((o) => { (byKind[o.kind] ||= []).push(o.test); });
      Object.values(byKind).forEach((list) => tests.push((s) => list.some((t) => t(s, ctx))));
    } else if (sec.type === 'segment' && v) {
      const opt = sec.options.find((o) => o.value === v);
      if (opt?.test) tests.push((s) => opt.test(s, ctx));
    } else if (sec.type === 'switches') {
      sec.options.forEach((o) => { if (values[o.value]) tests.push((s) => o.test(s, ctx)); });
    }
  });
  return shops.filter((s) => tests.every((t) => t(s)));
}

/** 閉まっている店は下へ。そのうえで近い順／安い順 */
export function sortShops(shops, key, now = new Date()) {
  const closedLast = (s) => (openState(s, now) === 'closed' ? 1 : 0);
  const price = (s) => shopPrice(s) ?? Infinity;
  return [...shops].sort((a, b) => closedLast(a) - closedLast(b)
    || (key === 'price' ? price(a) - price(b) : 0)
    || a.distance - b.distance);
}
