// ui/confetti.js — 記録したときの4色の小さな紙ふぶき（0.8秒）。動きを減らす設定では出さない。
const TONES = ['tomato', 'sun', 'mint', 'pink'];

export function confetti(count = 28) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i += 1) {
    const p = document.createElement('span');
    p.className = `confetti__piece tone--${TONES[i % 4]}`;
    // 1枚ずつ飛ぶ方向が変わる値なので、インラインで入れる（例外）
    p.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 320)}px`);
    p.style.setProperty('--y', `${Math.round(-120 - Math.random() * 260)}px`);
    p.style.setProperty('--r', `${Math.round(Math.random() * 540)}deg`);
    p.style.left = `${40 + Math.random() * 20}%`;
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1000);
}
