// compare.js — 「どっち派？」の問題の作り方と、好みの点の足し方。DOMは触らない。

export const COMPARE_ROUNDS = 5;   // 1回の問題数
export const PREF_LIMIT = 10;      // 好みの点の上限（±）
export const AXES = ['GA', 'BT', 'SW', 'CR']; // 軸の名前。前の文字の側が＋

const diffCount = (a, b) => [...a].filter((c, i) => c !== b[i]).length;

/** types.json の16品から、軸が1つか2つ違う組み合わせを n 問つくる */
export function makePairs(types, n = COMPARE_ROUNDS, random = Math.random) {
  const pairs = [];
  for (let i = 0; i < types.length; i += 1) {
    for (let j = i + 1; j < types.length; j += 1) {
      const d = diffCount(types[i].code, types[j].code);
      if (d >= 1 && d <= 2) pairs.push([types[i], types[j]]);
    }
  }
  // 混ぜて、同じ料理が続けて出すぎないように選ぶ
  for (let i = pairs.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  // 「わたし」のバランスの帯（ガッツリ↔あっさり・冒険↔定番）が動く問題を先に出す
  const touchesBar = (p) => p[0].code[0] !== p[1].code[0] || p[0].code[1] !== p[1].code[1];
  pairs.sort((a, b) => touchesBar(b) - touchesBar(a));
  const used = new Set();
  const out = [];
  for (const p of pairs) {
    if (out.length >= n) break;
    if (used.has(p[0].code) || used.has(p[1].code)) continue;
    used.add(p[0].code); used.add(p[1].code);
    out.push(random() < 0.5 ? p : [p[1], p[0]]);
  }
  return out;
}

/** 選んだ料理と、もう一方の料理を比べて、違う軸だけ選んだ側へ1点ずつ動かす */
export function applyChoice(prefs, chosenCode, otherCode) {
  const next = { GA: 0, BT: 0, SW: 0, CR: 0, ...prefs };
  AXES.forEach((axis, i) => {
    const c = chosenCode[i];
    if (c === otherCode[i]) return;
    const delta = c === axis[0] ? 1 : -1;
    next[axis] = Math.max(-PREF_LIMIT, Math.min(PREF_LIMIT, (next[axis] || 0) + delta));
  });
  return next;
}
