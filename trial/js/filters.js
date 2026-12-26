// filters.js — しぼりこみの条件。この配列を書き換えるだけで、条件の増減・名前の変更ができる。
//
//   type: 'chips'    … いくつでも選べるチップ。同じ kind の中は「どれか」、kind がちがえば「どれも」
//   type: 'segment'  … 区切りボタン。1つだけ選べる。test が無い選択肢は「条件なし」
//   type: 'switches' … オン／オフのスイッチ。value がそのまま条件の名前になる
//
// test(shop, ctx) が true の店だけ残る。ctx には { now, openState } が入る。

import { STR } from './strings.js';
import { priceFit } from './data.js';

const F = STR.filter;
const hasText = (v) => typeof v === 'string' && v.trim() !== '';

export const FILTER_SECTIONS = [
  {
    id: 'mood',
    type: 'chips',
    label: F.mood,
    options: [
      { value: 'gattsuri', kind: 'feel', label: F.moodOptions.gattsuri, test: (s) => s.appetite === 'がっつり' || (!s.appetite && s.group.startsWith('g')) },
      { value: 'assari', kind: 'feel', label: F.moodOptions.assari, test: (s) => s.group.startsWith('a') || s.appetite === 'かるめ' },
      { value: 'men', kind: 'style', label: F.moodOptions.men, test: (s) => s.style === '麺' },
      { value: 'don', kind: 'style', label: F.moodOptions.don, test: (s) => s.style === '丼' },
      { value: 'teishoku', kind: 'style', label: F.moodOptions.teishoku, test: (s) => s.style === '定食' },
      { value: 'cafe', kind: 'style', label: F.moodOptions.cafe, test: (s) => s.cafe },
    ],
  },
  {
    id: 'budget',
    type: 'segment',
    label: F.budget,
    // max：表示している一品の値段（学割があれば学割）で決める。値段が未確認の店は、一覧の下に分けて出す
    options: [
      { value: 'u800', max: 800, label: F.budgetOptions.u800, test: (s) => priceFit(s, 800) === 'in' },
      { value: 'u1000', max: 1000, label: F.budgetOptions.u1000, test: (s) => priceFit(s, 1000) === 'in' },
      { value: 'u1500', max: 1500, label: F.budgetOptions.u1500, test: (s) => priceFit(s, 1500) === 'in' },
      { value: 'any', label: F.budgetOptions.any },
    ],
  },
  {
    id: 'with',
    type: 'segment',
    label: F.with,
    options: [
      { value: 'solo', label: F.withOptions.solo, test: (s) => s.solo === true },
      // 「大人数に向かない」（party: false）と書かれた店だけ外す
      { value: 'small', label: F.withOptions.small, test: (s) => s.party !== false },
      { value: 'large', label: F.withOptions.large, test: (s) => s.party === true },
    ],
  },
  {
    id: 'walk',
    type: 'segment',
    label: F.walk,
    options: [
      { value: 'w5', label: F.walkOptions.w5, test: (s) => s.walkMin <= 5 },
      { value: 'w10', label: F.walkOptions.w10, test: (s) => s.walkMin <= 10 },
      { value: 'w15', label: F.walkOptions.w15, test: (s) => s.walkMin <= 15 },
    ],
  },
  {
    id: 'switches',
    type: 'switches',
    options: [
      // 営業時間が分からない店（openHours なし）は外さない
      { value: 'openNow', label: F.openNow, test: (s, ctx) => ctx.openState(s, ctx.now) !== 'closed' },
      { value: 'student', label: F.student, test: (s) => hasText(s.studentDiscount) },
      {
        value: 'cashless', label: F.cashless, note: F.cashlessNote,
        test: (s) => /カード|電子|QR|Pay|交通系|iD|QUICPay|Suica|ICOCA/i.test(String(s.payment || '')),
      },
    ],
  },
];

// マップの上のチップ。しぼりこみのシートと同じ状態を使う。
//   set: 押したときに入れる値（もう一度押すと外れる）
export const QUICK_CHIPS = [
  { id: 'openNow', label: F.quickOpen, set: { openNow: true } },
  { id: 'u1000', label: F.quick1000, set: { budget: 'u1000' } },
  { id: 'solo', label: F.quickSolo, set: { with: 'solo' } },
  { id: 'student', label: F.quickStudent, set: { student: true } },
];

/** スマホの地図の上のチップ。4つまで（ほかは「条件」から） */
export const QUICK_CHIPS_PHONE = [
  { id: 'p-saved', label: F.quickSaved, set: { savedOnly: true }, onlyWhenOn: true },
  { id: 'p-openNow', label: F.quickOpenShort, set: { openNow: true } },
  { id: 'p-u800', label: F.quick800, set: { budget: 'u800' } },
  { id: 'p-w10', label: F.quickWalk, set: { walk: 'w10' } },
  { id: 'p-student', label: F.quickStudent, set: { student: true } },
];

/** そのチップの条件が、今の選択に入っているか */
export function quickChipOn(chip, values) {
  return Object.entries(chip.set).every(([k, v]) => values[k] === v);
}

/** 選んでいる予算の上限（円）。選んでいなければ null */
export const budgetMaxOf = (values) => FILTER_SECTIONS.find((x) => x.id === 'budget').options.find((o) => o.value === values.budget)?.max ?? null;

/** 選んでいる条件の数（しぼりこみボタンの赤い丸） */
export function countActive(values) {
  let n = 0;
  FILTER_SECTIONS.forEach((sec) => {
    if (sec.type === 'chips') n += (values[sec.id] || []).length;
    else if (sec.type === 'segment') n += values[sec.id] && values[sec.id] !== 'any' ? 1 : 0;
    else sec.options.forEach((o) => { if (values[o.value]) n += 1; });
  });
  return n;
}
