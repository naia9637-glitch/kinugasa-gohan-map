// ui/share-image.js — 月まとめ・タイプのカード（1080×1920 の PNG）と、投稿のカード（1080×1350 の JPEG）
// 色は tokens.css から読む。外部には送らない。保存か、端末の共有シートだけ。

const W = 1080;
const H = 1920;
const FONT = '"LINE Seed JP", "Hiragino Sans", sans-serif';

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

async function fontsReady() {
  try {
    await Promise.all([800, 700, 400].map((w) => document.fonts.load(`${w} 40px "LINE Seed JP"`, '衣笠ごはん')));
    await document.fonts.ready;
  } catch { /* フォントが読めなくても、ほかの書体で描く */ }
}

function setup(h = H) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function text(ctx, str, x, y, { size, weight = 700, color, align = 'left' }) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

/** 日本語を1文字ずつ測って、幅に収まるように折り返す */
function wrap(ctx, str, maxWidth, { size, weight = 500 }) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const out = [];
  let line = '';
  for (const ch of String(str)) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      // 句読点で行を始めない
      if (/[、。」）]/.test(ch)) { line += ch; continue; }
      out.push(line);
      line = ch;
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const M = 84; // 左右の余白

/** 料理の絵を画像にする */
function dishImage(dish) {
  const sym = document.getElementById(`dish-${dish}`);
  if (!sym) return Promise.resolve(null);
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 200 200">${sym.innerHTML}</svg>`)}`);
}

/** 月のまとめ props: { title, count, countUnit, dishes, topLabel, topShop, footer } */
export async function drawMonthCard({ title, count, countUnit, dishes, topLabel, topShop, footer }) {
  await fontsReady();
  const { canvas, ctx } = setup();
  const ink = token('--c-ink');
  ctx.fillStyle = token('--c-sun');
  ctx.fillRect(0, 0, W, H);
  text(ctx, title, M, 210, { size: 58, weight: 800, color: ink });
  text(ctx, String(count), M - 14, 570, { size: 420, weight: 800, color: ink });
  const w = ctx.measureText(String(count)).width;
  text(ctx, countUnit, M + w + 10, 570, { size: 76, weight: 800, color: ink });
  // 食べたお皿を並べる
  const list = dishes.slice(0, 12);
  const cols = list.length <= 1 ? 1 : list.length <= 4 ? 2 : 3;
  const rows = Math.ceil(list.length / cols);
  const size = Math.min((W - M * 2) / cols, 860 / rows);
  const x0 = (W - size * cols) / 2;
  const imgs = await Promise.all(list.map(dishImage));
  imgs.forEach((img, i) => { if (img) ctx.drawImage(img, x0 + (i % cols) * size + size * 0.02, 660 + Math.floor(i / cols) * size, size * 0.96, size * 0.96); });
  text(ctx, topLabel, M, 1660, { size: 42, weight: 700, color: ink });
  text(ctx, wrap(ctx, topShop, W - M * 2, { size: 64, weight: 800 })[0] || '', M, 1742, { size: 64, weight: 800, color: ink });
  text(ctx, footer, W - M, H - 90, { size: 40, weight: 800, color: ink, align: 'right' });
  return canvas;
}

/** タイプ props: { code, name, catchText, dish, tone, footer } */
export async function drawTypeCard({ code, name, catchText, dish, tone, footer }) {
  await fontsReady();
  const { canvas, ctx } = setup();
  const ink = token('--c-ink');
  ctx.fillStyle = token(`--c-${tone}`);
  ctx.fillRect(0, 0, W, H);
  const img = await dishImage(dish);
  if (img) ctx.drawImage(img, 60, 110, 960, 960);
  let y = 1240;
  text(ctx, code, M, y, { size: 52, weight: 800, color: ink });
  y += 140;
  wrap(ctx, name, W - M * 2, { size: 124, weight: 800 }).forEach((l) => { text(ctx, l, M, y, { size: 124, weight: 800, color: ink }); y += 142; });
  y -= 30;
  wrap(ctx, catchText, W - M * 2, { size: 48, weight: 700 }).forEach((l) => { text(ctx, l, M, y, { size: 48, weight: 700, color: ink }); y += 74; });
  text(ctx, footer, W - M, H - 90, { size: 40, weight: 800, color: ink, align: 'right' });
  return canvas;
}

/** 投稿の1枚（写真＋文字） props: { photo, dish, tone, item, price, shop, comment, by, footer } */
export async function drawPostCard({ photo, dish, tone, item, price, shop, comment, by, footer, no = '' }) {
  await fontsReady();
  const h = 1350;
  const { canvas, ctx } = setup(h);
  const ink = token('--c-ink');
  ctx.fillStyle = token(`--c-${tone}`);
  ctx.fillRect(0, 0, W, h);
  const top = 800;
  const img = photo ? await loadImage(photo) : null;
  if (img) {
    const k = Math.max(W / img.width, top / img.height);
    ctx.drawImage(img, (img.width - W / k) / 2, (img.height - top / k) / 2, W / k, top / k, 0, 0, W, top);
  } else {
    const d = await dishImage(dish);
    if (d) ctx.drawImage(d, (W - 760) / 2, 20, 760, 760);
  }
  let y = top + 100;
  wrap(ctx, item, W - M * 2, { size: 76, weight: 800 }).slice(0, 2).forEach((l) => { text(ctx, l, M, y, { size: 76, weight: 800, color: ink }); y += 90; });
  y -= 14;
  text(ctx, [shop, price].filter(Boolean).join('　'), M, y, { size: 44, weight: 800, color: ink });
  y += 76;
  if (comment) wrap(ctx, comment, W - M * 2, { size: 42, weight: 700 }).slice(0, 3).forEach((l) => { text(ctx, l, M, y, { size: 42, weight: 700, color: ink }); y += 60; });
  text(ctx, by, M, h - 68, { size: 40, weight: 800, color: ink });
  if (no) text(ctx, no, M, h - 26, { size: 24, weight: 700, color: ink });
  text(ctx, footer, W - M, h - 68, { size: 40, weight: 800, color: ink, align: 'right' });
  return canvas;
}

function toBlob(canvas, type = 'image/png') {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(type))), type, 0.85));
}

/** 端末に保存（ダウンロード） */
export async function saveCanvas(canvas, fileName, type) {
  const blob = await toBlob(canvas, type);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}

/** ファイルを共有できる端末なら共有シート、できなければ保存 */
export async function shareCanvas(canvas, fileName, title, type = 'image/png') {
  const blob = await toBlob(canvas, type);
  const file = new File([blob], fileName, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'aborted';
    }
  }
  return saveCanvas(canvas, fileName, type);
}
