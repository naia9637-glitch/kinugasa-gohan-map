// ui/stickerart.js — ステッカーの絵。テーマは「食の紙もの」（のれん・食券・マッチ箱・切符・割引シール…）
//   食べ物は描かない。文字と印刷物の形だけで作る。1枚 200×200。
//   いちばん外は白いふち（DIE）＝ステッカーを切り抜いた形。
const INK = '#171717';
const RED = '#e5331a';
const YEL = '#ffd22e';
const GRN = '#0b8f62';
const BLU = '#1c3fa8';
const PNK = '#ff8fc0';
const SKY = '#8fc4ff';
const PAPER = '#fffdf7';

const t = (s, x, y, size, font, fill = INK, more = '') => `<text x="${x}" y="${y}" font-size="${size}" class="f-${font}" fill="${fill}" text-anchor="middle" ${more}>${s}</text>`;
/** 縦書き：1文字ずつ置く */
const col = (s, x, y, size, step, font, fill) => [...s].map((c, i) => t(c, x, y + i * step, size, font, fill)).join('');
/** 白いふちを付けて切り抜く */
const die = (d, body, w = 13) => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>${body}`;
const rect = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const ring = (n, r, fn) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} 100 100) translate(100 ${100 - r})">${fn(i)}</g>`).join('');

export const ART = {
  // 若葉マーク
  first() {
    const l = 'M100 62V186L30 122V34q0-8 8-4z';
    const r = 'M100 62V186l70-64V34q0-8-8-4z';
    return die(`${l}${r}`, `<path d="${l}" fill="${YEL}"/><path d="${r}" fill="${GRN}"/>
      <text x="100" y="140" font-size="82" class="f-dela" text-anchor="middle" fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round">初</text>${t('初', 100, 140, 82, 'dela')}`);
  },
  // どんぶりのふちの雷文
  men() {
    return die('M8 100a92 92 0 1 0 184 0a92 92 0 1 0-184 0z', `<circle cx="100" cy="100" r="92" fill="${RED}"/>
      ${ring(20, 78, () => '<path d="M-9.500 7.500V-7.500H8V6H-4V-2.500H3" fill="none" stroke="#fff" stroke-width="2.800"/>')}
      <circle cx="100" cy="100" r="64" fill="#fff"/><circle cx="100" cy="100" r="59" fill="none" stroke="${RED}" stroke-width="2"/>${t('麺', 100, 134, 98, 'boku')}`, 12);
  },
  // のれん
  don() {
    const cloth = 'M20 44H180V168q-13 5-26 0t-24 0V146l-1.500-6-1.500 6v22q-13 5-27 0t-27 0V146l-1.500-6-1.500 6v22q-12 5-24 0t-26 0z';
    return die(`${rect(4, 30, 192, 11, 5.5)}${cloth}`, `<path d="${cloth}" fill="${BLU}"/>${[30, 65, 100, 135, 170].map((x) => `<rect x="${x - 6}" y="27" width="12" height="20" rx="2" fill="${BLU}"/>`).join('')}
      <rect x="4" y="30" width="192" height="10" rx="5" fill="${INK}"/><rect x="4" y="30" width="192" height="3" rx="1.500" fill="#fff" opacity=".25"/>
      <path d="M20 52H180" stroke="#fff" stroke-width="2" opacity=".55"/>${t('丼', 100, 133, 88, 'dela', '#fff')}`);
  },
  // 食券
  teishoku() {
    const d = 'M38 22H162V178H38z';
    return die(d, `<path d="${d}" fill="${PNK}"/>${Array.from({ length: 13 }, (_, i) => `<circle cx="${38 + i * 10.33}" cy="22" r="3" fill="#fff"/><circle cx="${38 + i * 10.33}" cy="178" r="3" fill="#fff"/>`).join('')}
      ${t('食券', 68, 47, 17, 'dot', INK)}${t('No.003', 132, 47, 15, 'dot', INK)}<path d="M46 55H154" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>
      ${t('定食', 100, 118, 54, 'dela')}<path d="M46 134H154" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>
      ${t('三軒通い 当日限り', 100, 151, 12.5, 'dot')}${t('衣笠食堂街', 100, 168, 12.5, 'dot')}`);
  },
  // 純喫茶のマッチ箱
  cafe() {
    const d = rect(36, 14, 128, 172, 5);
    const rays = Array.from({ length: 20 }, (_, i) => { const a = (i * Math.PI) / 10; const b = a + Math.PI / 20; const p = (z) => `${(100 + 150 * Math.cos(z)).toFixed(1)} ${(90 + 150 * Math.sin(z)).toFixed(1)}`; return `M100 90L${p(a)}L${p(b)}Z`; }).join('');
    return die(d, `<clipPath id="art-cafe"><path d="${rect(36, 14, 128, 146, 5)}"/></clipPath><path d="${d}" fill="${GRN}"/><g clip-path="url(#art-cafe)"><path d="${rays}" fill="${YEL}"/></g>
      <circle cx="100" cy="92" r="47" fill="${RED}"/><circle cx="100" cy="92" r="42" fill="none" stroke="#fff" stroke-width="2"/>${t('茶', 100, 119, 74, 'kaisei', '#fff')}
      <path d="M36 14H164V41H36z" fill="${INK}"/>${t('純喫茶めぐり', 100, 34, 17, 'kaisei', '#fff')}
      <path d="M36 160H164V181q0 5-5 5H41q-5 0-5-5z" fill="#5a3222"/><g fill="#8a5a40">${Array.from({ length: 34 }, (_, i) => `<circle cx="${40 + (i % 17) * 7.5}" cy="${167 + Math.floor(i / 17) * 10}" r="1.300"/>`).join('')}</g>`);
  },
  // 「まいど」の吹き出し
  again() {
    const d = 'M100 28C52 28 14 54 14 90c0 24 17 42 42 53-1 12-8 23-20 31 24-1 43-10 54-23l10 .400c48 0 86-25 86-61S148 28 100 28z';
    return die(d, `<path d="${d}" fill="${RED}"/><g transform="rotate(-6 100 92)">${t('まいど', 102, 115, 58, 'potta', '#8f1505')}${t('まいど', 98, 111, 58, 'potta', '#fff')}</g>${t('二回目', 128, 140, 15, 'potta', YEL)}`);
  },
  // 昔の硬い切符
  far() {
    const d = 'M10 48H190V152H62a9 9 0 0 0-18 0H10z';
    const wave = Array.from({ length: 15 }, (_, i) => `M10 ${50 + i * 7}${Array.from({ length: 12 }, () => 'q3.750-5 7.500 0t7.500 0').join('')}`).join('');
    return die(d, `<path d="${d}" fill="#cdebd6"/><clipPath id="art-far"><path d="${d}"/></clipPath><path d="${wave}" clip-path="url(#art-far)" fill="none" stroke="#a6d9b6" stroke-width="1.500"/>
      <path d="M10 66H190" stroke="${INK}" stroke-width="1.500"/>${t('徒歩十五分以上', 72, 62, 12.5, 'kaisei')}${t('大学発', 169, 62, 11, 'kaisei', RED)}
      ${t('遠征', 100, 121, 58, 'train')}${t('下車前途有効', 124, 143, 12, 'kaisei')}<path d="M10 128H190" stroke="${INK}" stroke-width="1" opacity=".5"/>`);
  },
  // スーパーの割引シール
  cheap() {
    const d = 'M6 100C6 56 46 24 100 24s94 32 94 76-40 76-94 76S6 144 6 100z';
    return die(d, `<path d="${d}" fill="${YEL}"/><path d="M14 100C14 60 51 32 100 32s86 28 86 68-37 68-86 68S14 140 14 100z" fill="none" stroke="${RED}" stroke-width="4"/>
      <path d="M19 66Q100 8 181 66L172 84Q100 36 28 84z" fill="${RED}"/><path id="art-cheap" d="M30 76.500Q100 27 170 76.500" fill="none"/><text font-size="17" class="f-dela" fill="#fff" text-anchor="middle"><textPath href="#art-cheap" startOffset="50%">五百円以内</textPath></text>
      <g transform="skewX(-8) translate(14 0)">${t('安', 74, 143, 76, 'dela', RED)}${t('い', 136, 142, 50, 'dela', INK)}</g>${t('お買得', 100, 163, 14, 'dela', INK)}`);
  },
  // レシート
  post() {
    const zig = (y, up) => Array.from({ length: 12 }, () => `l-5 ${up}l-5 ${-up}`).join('');
    const d = `M40 16H160V178${zig(178, 8)}z`;
    const bars = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 3, 1]; let x = 56;
    return die(d, `<path d="${d}" fill="${PAPER}" stroke="#d9d4c5" stroke-width="1"/>${t('衣笠ごはん', 100, 38, 17, 'dot')}<path d="M50 46H150" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 3"/>
      <rect x="50" y="54" width="100" height="50" fill="${INK}"/>${t('投稿', 100, 96, 44, 'dot', '#fff')}
      <text x="50" y="122" font-size="13" class="f-dot" fill="${INK}">初投稿</text><text x="150" y="122" font-size="13" class="f-dot" fill="${INK}" text-anchor="end">1点</text>
      <path d="M50 129H150" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 3"/><g fill="${INK}">${bars.map((w, i) => { const r = i % 2 ? '' : `<rect x="${x}" y="137" width="${w}" height="24"/>`; x += w + 0.5; x += i % 2 ? 1 : 0; return r; }).join('')}</g><text x="146" y="153" font-size="11" class="f-dot" fill="${INK}" text-anchor="end">感謝</text>`);
  },
  // 黒板の「正」
  vote() {
    const d = rect(8, 32, 184, 136, 6);
    return die(d, `<path d="${d}" fill="#b9814a"/><rect x="17" y="41" width="166" height="112" rx="2" fill="#14573f"/>
      <g opacity=".12" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M30 130L92 60M60 140L150 54M110 140L172 78"/></g>
      ${t('決定', 78, 121, 54, 'magic', '#fff')}<g fill="none" stroke="${YEL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M144 62h26M157 62v28M157 75h10M147 75v15M141 91h32"/><path d="M144 108h26M157 108v28M157 121h10"/></g>
      ${t('みんなの一票', 63, 62, 11.5, 'magic', '#fff')}<path d="M100 157h34" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M142 157h16" stroke="${PNK}" stroke-width="5" stroke-linecap="round"/>`);
  },
  // 千社札
  ten() {
    const d = rect(58, 6, 84, 188, 1);
    return die(d, `<path d="${d}" fill="${PAPER}"/><rect x="62.500" y="10.500" width="75" height="179" fill="none" stroke="${INK}" stroke-width="5"/><rect x="68.500" y="16.500" width="63" height="167" fill="none" stroke="${INK}" stroke-width="1.500"/>
      ${t('衣笠', 100, 39, 21, 'reggae', RED)}<path d="M71 47H129" stroke="${INK}" stroke-width="1.500"/>${t('十', 100, 108, 66, 'reggae')}${t('軒', 100, 174, 62, 'reggae')}`);
  },
  // 御朱印
  master() {
    const d = rect(34, 8, 132, 184, 3);
    return die(d, `<path d="${d}" fill="${PAPER}"/><g opacity=".92"><path d="${rect(66, 62, 70, 70, 6)}" fill="${RED}"/><path d="${rect(71, 67, 60, 60, 3)}" fill="none" stroke="${PAPER}" stroke-width="2.500"/>${t('三十', 101, 94, 25, 'kaisei', PAPER)}${t('軒印', 101, 121, 25, 'kaisei', PAPER)}</g>
      ${col('衣笠通', 100, 66, 58, 54, 'boku', INK)}${col('奉拝', 148, 34, 17, 19, 'boku', INK)}${col('免許皆伝', 50, 116, 16, 18, 'boku', INK)}<path d="M52 24a8 8 0 1 0 .100 0M52 27v10M47 32h10" fill="none" stroke="${RED}" stroke-width="2.500"/>`);
  },
};

/** ステッカーの絵 off: まだ持っていない（薄い色で見せる） */
export function stickerArt(id, { off = false, cls = '' } = {}) {
  return `<svg class="stk ${off ? 'stk--off' : ''} ${cls}" viewBox="0 0 200 200" aria-hidden="true">${(ART[id] || ART.first)()}</svg>`;
}

// 書体は Google Fonts（どれも OFL）。ステッカーが出る画面でだけ、その書体で使う文字だけを読み込む。
const FONTS = { dela: 'Dela+Gothic+One', boku: 'Yuji+Boku', dot: 'DotGothic16', kaisei: 'Kaisei+Decol:wght@700', potta: 'Potta+One', train: 'Train+One', magic: 'Yusei+Magic', reggae: 'Reggae+One' };
let fontsAsked = false;
export function loadStickerFonts() {
  if (fontsAsked) return;
  fontsAsked = true;
  const chars = {};
  for (const m of Object.values(ART).map((f) => f()).join('').matchAll(/class="f-(\w+)"[^>]*>(?:<textPath[^>]*>)?([^<]*)/g)) (chars[m[1]] ||= new Set()) && [...m[2]].forEach((c) => c.trim() && chars[m[1]].add(c));
  Object.entries(chars).forEach(([key, set]) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${FONTS[key]}&text=${encodeURIComponent([...set].join(''))}&display=swap`;
    document.head.append(link);
  });
}
