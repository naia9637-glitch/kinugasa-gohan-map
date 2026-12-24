// ask.js — ホームの質問と、答えに合うお店の選び方。DOMは触らない。
//   だれと（ひとり／みんな）を選んで、食べたいものの絵を押すと、お店が1軒ずつ出る。
//   データに書かれていない項目（null）は「合わない」にしない（書き忘れで消えないように）。
import { STR } from './strings.js';

export const WITH = [
  { value: 'solo', label: STR.ask.with.solo, test: (s) => s.solo !== false },
  { value: 'many', label: STR.ask.with.many, test: (s) => s.party !== false },
];
export const FOODS = [
  { value: 'men', label: '麺', test: (s) => s.style === '麺' },
  { value: 'don', label: '丼', test: (s) => s.style === '丼' },
  { value: 'teishoku', label: '定食', test: (s) => s.style === '定食' },
  { value: 'cafe', label: 'カフェ', test: (s) => s.cafe },
];

/** 答えに合うお店。food が空なら種類は問わない */
export function askFilter(shops, { with: w, food } = {}) {
  const tests = [WITH.find((o) => o.value === w)?.test, FOODS.find((o) => o.value === food)?.test].filter(Boolean);
  return shops.filter((s) => tests.every((t) => t(s)));
}
