// photo.js — 投稿の写真を、端末の中で小さくする。どこにも送らない。
//   長い辺を MAX_EDGE まで縮めて JPEG にする。写真は PNG より JPEG のほうがずっと軽い。
//   作り直すので、写真に入っている撮影場所などの情報も消える。
export const MAX_EDGE = 900;
export const MAX_BYTES = 120 * 1024;

export async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let edge = MAX_EDGE;
    for (let q = 0.8; ; q -= 0.12) {
      const k = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', q);
      const bytes = Math.round((data.length - data.indexOf(',') - 1) * 0.75);
      if (bytes <= MAX_BYTES || (q < 0.45 && edge < 500)) return { data, bytes };
      if (q < 0.45) { edge = Math.round(edge * 0.75); q = 0.8; }
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
