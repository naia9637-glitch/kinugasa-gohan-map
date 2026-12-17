// ui/share-image.js — 月まとめ・タイプのカードを 1080×1920 の PNG にする（canvas）
// 色は tokens.css から読む。外部には送らない。保存か、端末の共有シートだけ。

const W = 1080;
const H = 1920;
const FONT = '"Zen Kaku Gothic New", system-ui, sans-serif';

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

async function fontsReady() {
  try {
    await Promise.all([900, 700, 500].map((w) => document.fonts.load(`${w} 40px "Zen Kaku Gothic New"`, '衣笠ごはん')));
    await document.fonts.ready;
  } catch { /* フォントが読めなくても、ほかの書体で描く */ }
}

function setup() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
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

/** 料理の面（画像があれば画像、無ければ色の無い角丸の面） */
async function dish(ctx, x, y, size, image) {
  const img = await loadImage(image);
  if (img) {
    const s = Math.min(size / img.width, size / img.height);
    ctx.drawImage(img, x + (size - img.width * s) / 2, y + (size - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    roundRect(ctx, x, y, size, size, 56, token('--c-surface-2'));
  }
}

/** 月まとめ props: { title: [2行], count, countUnit, top: [ラベル, 店名, 回数], facts: [[ラベル, 値], [ラベル, 値]], typeName, footer, image } */
export async function drawMonthCard({ title, count, countUnit, top, facts, typeName, footer, image }) {
  await fontsReady();
  const { canvas, ctx } = setup();
  const ink = token('--c-ink');
  ctx.fillStyle = token('--c-sun');
  ctx.fillRect(0, 0, W, H);

  // 右上：トマトの丸と、いちばん通った店の料理の面
  ctx.beginPath();
  ctx.arc(W - 150, 250, 230, 0, Math.PI * 2);
  ctx.fillStyle = token('--c-tomato');
  ctx.fill();
  await dish(ctx, W - 360, 300, 300, image);

  text(ctx, title[0], 96, 240, { size: 52, weight: 700, color: ink });
  text(ctx, title[1], 96, 320, { size: 64, weight: 900, color: ink });

  text(ctx, String(count), 84, 900, { size: 420, weight: 900, color: ink });
  text(ctx, countUnit, 96, 1010, { size: 64, weight: 900, color: ink });

  // いちばん通った店（白い面。ラベルの下に店名、右に回数）
  const sub = token('--c-ink-sub');
  const surface = token('--c-surface');
  const nameLines = wrap(ctx, top[1], W - 192 - 88 - 170, { size: 56, weight: 900 }).slice(0, 2);
  const topH = 120 + nameLines.length * 72;
  roundRect(ctx, 96, 1090, W - 192, topH, 44, surface);
  text(ctx, top[0], 140, 1160, { size: 34, weight: 700, color: sub });
  nameLines.forEach((l, i) => text(ctx, l, 140, 1240 + i * 72, { size: 56, weight: 900, color: ink }));
  text(ctx, top[2], W - 140, 1240, { size: 56, weight: 900, color: ink, align: 'right' });
  // よく食べた・はじめての味（2つ並べる）
  const y = 1090 + topH + 28;
  const half = (W - 192 - 28) / 2;
  facts.slice(0, 2).forEach(([label, value], i) => {
    const x = 96 + i * (half + 28);
    roundRect(ctx, x, y, half, 190, 44, surface);
    text(ctx, label, x + 44, y + 70, { size: 34, weight: 700, color: sub });
    text(ctx, value, x + 44, y + 150, { size: 60, weight: 900, color: ink });
  });

  if (typeName) {
    ctx.save();
    ctx.translate(120, 1760);
    ctx.rotate(-0.05);
    ctx.font = `900 46px ${FONT}`;
    const w = ctx.measureText(typeName).width + 80;
    roundRect(ctx, 0, -64, w, 96, 48, ink);
    text(ctx, typeName, 40, 0, { size: 46, weight: 900, color: token('--c-bg') });
    ctx.restore();
  }
  text(ctx, footer, W - 96, H - 90, { size: 36, weight: 700, color: ink, align: 'right' });
  return canvas;
}

/** タイプのカード props: { label, name, axes, catchText, dishName, desc, tone, footer } */
export async function drawTypeCard({ label, name, axes, catchText, dishName, desc, tone, footer }) {
  await fontsReady();
  const { canvas, ctx } = setup();
  const ink = token('--c-ink');
  ctx.fillStyle = token('--c-bg');
  ctx.fillRect(0, 0, W, H);
  ctx.beginPath();
  ctx.roundRect(0, 0, W, 1060, [0, 0, 72, 72]);
  ctx.fillStyle = token(`--c-${tone}`) || token('--c-surface-2');
  ctx.fill();

  text(ctx, label, 96, 220, { size: 44, weight: 700, color: ink });
  const nameLines = wrap(ctx, name, W - 192, { size: 120, weight: 900 });
  let y = 400;
  nameLines.forEach((l) => { text(ctx, l, 96, y, { size: 120, weight: 900, color: ink }); y += 140; });
  text(ctx, axes, 96, y + 10, { size: 40, weight: 700, color: ink });
  y += 120;
  wrap(ctx, catchText, W - 192, { size: 54, weight: 900 }).forEach((l) => { text(ctx, l, 96, y, { size: 54, weight: 900, color: ink }); y += 76; });

  y = 1180;
  text(ctx, dishName, 96, y, { size: 52, weight: 900, color: ink });
  y += 90;
  wrap(ctx, desc, W - 192, { size: 38, weight: 500 }).slice(0, 10).forEach((l) => { text(ctx, l, 96, y, { size: 38, weight: 500, color: token('--c-ink-sub') }); y += 64; });
  text(ctx, footer, W - 96, H - 90, { size: 36, weight: 700, color: ink, align: 'right' });
  return canvas;
}

function toBlob(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'));
}

/** 端末に保存（ダウンロード） */
export async function saveCanvas(canvas, fileName) {
  const blob = await toBlob(canvas);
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
export async function shareCanvas(canvas, fileName, title) {
  const blob = await toBlob(canvas);
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'aborted';
    }
  }
  return saveCanvas(canvas, fileName);
}
