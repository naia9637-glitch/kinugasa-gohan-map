// data.js — お店データの読み込みと計算（徒歩分・営業中・絞り込み・並べ替え）
// 画面（DOM）は触らない。

// 立命館大学 衣笠キャンパス（北緯35度02分02.9秒・東経135度43分28.7秒）
export const CAMPUS = { lat: 35.034139, lng: 135.724639 };

const WALK_FACTOR = 1.3;   // 直線距離を道のりにするための倍率
const WALK_M_PER_MIN = 80; // 歩く速さ（分速80m）

/** config.json を読む。失敗したらキーなしとして扱う */
export async function loadConfig(url = 'config.json') {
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

function normalizeShop(s) {
  const lat = Number(s.lat);
  const lng = Number(s.lng);
  const meters = distanceMeters(CAMPUS, { lat, lng });
  return {
    ...s,
    id: String(s.id),
    lat,
    lng,
    budget: Number.isFinite(Number(s.budget)) && s.budget !== '' && s.budget !== null ? Number(s.budget) : null,
    picks: Array.isArray(s.picks) ? s.picks.filter((p) => p && p.item).slice(0, 2) : [],
    types: Array.isArray(s.types) ? s.types : [],
    distance: meters,
    walkMin: walkMinutes(meters),
  };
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

/** 徒歩何分：直線距離 × 1.3 ÷ 分速80m（最低1分） */
export function walkMinutes(meters) {
  return Math.max(1, Math.round((meters * WALK_FACTOR) / WALK_M_PER_MIN));
}

// ---------- 営業中かどうか（日本時間で判断） ----------
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const jstFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
});

function jstNow(now) {
  const parts = Object.fromEntries(jstFormat.formatToParts(now).map((p) => [p.type, p.value]));
  const day = DAY_KEYS.indexOf(parts.weekday.toLowerCase().slice(0, 3));
  return { day, minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
}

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

/**
 * 'open' | 'closed' | 'unknown'
 * openHours が無い店・その曜日が書かれていない店は 'unknown'
 */
export function openState(shop, now = new Date()) {
  const oh = shop.openHours;
  if (!oh || typeof oh !== 'object' || Object.keys(oh).length === 0) return 'unknown';
  const { day, minutes } = jstNow(now);
  const today = oh[DAY_KEYS[day]];
  const yesterday = oh[DAY_KEYS[(day + 6) % 7]];

  for (const r of (Array.isArray(today) ? today : []).map(toRange)) {
    if (r && minutes >= r[0] && minutes < r[1]) return 'open';
  }
  // 前の日から日付をまたいで続いている営業
  for (const r of (Array.isArray(yesterday) ? yesterday : []).map(toRange)) {
    if (r && r[1] > 1440 && minutes + 1440 < r[1]) return 'open';
  }
  return Array.isArray(today) ? 'closed' : 'unknown';
}

// ---------- 絞り込み・並べ替え ----------

/** filters.js の定義と、今の選択（values）で店を絞り込む */
export function filterShops(shops, defs, values, now = new Date()) {
  const ctx = { now, openState };
  const active = defs
    .map((def) => {
      const v = values[def.id];
      if (def.type === 'toggle') return v ? (s) => def.test(s, ctx) : null;
      if (def.type === 'select' && v) {
        const opt = def.options(shops).find((o) => o.value === v);
        if (!opt) return null;
        return opt.test ? (s) => opt.test(s, ctx) : (s) => s[def.id] === v;
      }
      return null;
    })
    .filter(Boolean);
  return shops.filter((s) => active.every((t) => t(s)));
}

export const SORTS = ['distance', 'price'];

export function sortShops(shops, key) {
  const list = [...shops];
  if (key === 'price') {
    return list.sort((a, b) => (a.budget ?? Infinity) - (b.budget ?? Infinity) || a.distance - b.distance);
  }
  return list.sort((a, b) => a.distance - b.distance);
}

export function hasActiveFilter(values) {
  return Object.values(values).some(Boolean);
}
