// post.js — 「お店とご飯を投稿する」の中身を作る。DOMは触らない。
// アプリは自分では送らない。押した人が「コピー」「ファイル保存」「GitHubのIssue」を選ぶ。

// GitHub の Issue を開く先（リポジトリを移したら、ここだけ変える）
export const POST_ISSUE_URL = 'https://github.com/naia9637-glitch/kinugasa-gohan-map/issues/new';

export const POST_FIELDS = [
  'name', 'item', 'price', 'itemNote', 'item2', 'price2', 'style', 'group', 'appetite',
  'mapUrl', 'hours', 'closed', 'payment', 'studentDiscount', 'solo', 'party', 'comment', 'by',
];

/** Googleマップのリンクから緯度・経度を読む。読めなければ null */
export function parseLatLng(url) {
  const s = decodeURIComponent(String(url || ''));
  const pats = [/@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/];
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

const num = (v) => (String(v ?? '').trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
const text = (v) => String(v ?? '').trim() || undefined;
const bool = (v) => (v === 'yes' ? true : v === 'no' ? false : undefined);

/** 入力から shops.json の1件分を作る */
export function buildEntry(form, now = new Date()) {
  const ok = Boolean(text(form.name) && text(form.item));
  // 候補から選んだ場所（lat/lng）があればそれを、無ければリストのリンクから読む
  const picked = Number.isFinite(form.lat) && Number.isFinite(form.lng) ? { lat: form.lat, lng: form.lng } : null;
  const loc = picked || parseLatLng(form.mapUrl);
  const picks = [
    { item: text(form.item), price: num(form.price), note: text(form.itemNote), image: '' },
    { item: text(form.item2), price: num(form.price2), note: undefined, image: '' },
  ].filter((p) => p.item);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const entry = {
    id: `post-${y}${m}${String(now.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 7)}`,
    name: text(form.name),
    genre: text(form.style),
    style: text(form.style),
    group: text(form.group),
    appetite: text(form.appetite),
    picks,
    budget: num(form.price),
    hours: text(form.hours),
    closed: text(form.closed),
    payment: text(form.payment),
    studentDiscount: text(form.studentDiscount),
    solo: bool(form.solo),
    party: bool(form.party),
    lat: loc?.lat,
    lng: loc?.lng,
    address: text(form.address),
    mapUrl: text(form.mapUrl),
    comment: text(form.comment),
    by: text(form.by),
    checkedAt: `${y}-${m}`,
  };
  const json = JSON.stringify(entry, null, 2);
  return { ok, entry, json, location: loc };
}

/** GitHub の Issue を開くURL（中身は押した人が GitHub の画面で送る） */
export function issueUrl(title, body) {
  const p = new URLSearchParams({ title, body, labels: 'お店の投稿' });
  return `${POST_ISSUE_URL}?${p}`;
}
