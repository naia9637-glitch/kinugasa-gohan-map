// filters.js — 絞り込みチップの定義
// この配列を書き換えるだけで、チップを増やす・減らす・名前を変えるができる。
//
//   type: 'toggle' … 押すと ON/OFF。test(shop, ctx) が true の店だけ残る
//   type: 'select' … 選ぶタイプ。options(shops) が {value, label, test?} の配列を返す。
//                    option に test があればそれを使い、無ければ shop[id] === value で比べる
//
// ctx には { now, openState } が入る（data.js の計算を使うため）。

import { STR } from './strings.js';

// ジャンルと、地図のピンの色（tokens.css の変数名）
export const GENRES = [
  { name: '定食', color: '--c-genre-teishoku' },
  { name: 'ラーメン', color: '--c-genre-ramen' },
  { name: 'カフェ', color: '--c-genre-cafe' },
  { name: 'カレー', color: '--c-genre-curry' },
  { name: '中華', color: '--c-genre-chuka' },
  { name: '丼', color: '--c-genre-don' },
  { name: '洋食', color: '--c-genre-yoshoku' },
  { name: 'パン・スイーツ', color: '--c-genre-bakery' },
];
export const GENRE_OTHER_COLOR = '--c-genre-other';

export function genreColor(genre) {
  return GENRES.find((g) => g.name === genre)?.color ?? GENRE_OTHER_COLOR;
}

export const FILTERS = [
  {
    id: 'genre',
    type: 'select',
    label: STR.filters.genre,
    allLabel: STR.filters.genreAll,
    // GENRES の順に、データにあるジャンルだけを出す（GENRES に無いジャンルは後ろに足す）
    options: (shops) => {
      const inData = [...new Set(shops.map((s) => s.genre).filter(Boolean))];
      const known = GENRES.map((g) => g.name).filter((n) => inData.includes(n));
      const extra = inData.filter((n) => !known.includes(n));
      return [...known, ...extra].map((n) => ({ value: n, label: n }));
    },
  },
  {
    id: 'budget',
    type: 'select',
    label: STR.filters.budget,
    allLabel: STR.filters.budgetAll,
    options: () => [
      // budget が無い店（null）は、どの予算を選んでも出さない
      { value: 'u800', label: STR.filters.budget800, test: (s) => s.budget !== null && s.budget <= 800 },
      { value: 'u1000', label: STR.filters.budget1000, test: (s) => s.budget !== null && s.budget <= 1000 },
      { value: 'over', label: STR.filters.budgetOver, test: (s) => s.budget !== null && s.budget > 1000 },
    ],
  },
  { id: 'solo', type: 'toggle', label: STR.filters.solo, test: (s) => s.solo === true },
  { id: 'group', type: 'toggle', label: STR.filters.group, test: (s) => s.group === true },
  {
    id: 'openNow',
    type: 'toggle',
    label: STR.filters.openNow,
    // 営業時間が分からない店（openHours なし）は除外しない
    test: (s, ctx) => ctx.openState(s, ctx.now) !== 'closed',
  },
];
