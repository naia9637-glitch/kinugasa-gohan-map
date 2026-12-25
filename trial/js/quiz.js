// quiz.js — はじめの5問と、答えからタイプを決める計算。DOMは触らない。
// 問いの文と選択肢の文字は strings.js（STR.welcome.questions）にある。

import { STR } from './strings.js';

const Q = STR.welcome.questions;
const opts = (id, values) => values.map((value) => ({ value, label: Q[id].options[value] }));

export const QUESTIONS = [
  { id: 'budget', title: Q.budget.title, options: opts('budget', ['u800', 'u1000', 'u1500', 'over']) },
  { id: 'appetite', title: Q.appetite.title, options: opts('appetite', ['がっつり', 'ふつう', 'かるめ']) },
  { id: 'main', title: Q.main.title, options: opts('main', ['G', 'A']) },
  { id: 'origin', title: Q.origin.title, options: opts('origin', ['B', 'T']) },
  { id: 'company', title: Q.company.title, options: opts('company', ['S', 'W']) },
];

// 予算の答え → 予算の上限（円。null はなんでも）と、節約(C)かごほうび(R)か
const BUDGET = {
  u800: { max: 800, cr: 'C' },
  u1000: { max: 1000, cr: 'C' },
  u1500: { max: 1500, cr: 'R' },
  over: { max: null, cr: 'R' },
};

/** 5つの答えがそろっていれば、保存するプロフィールを返す。足りなければ null */
export function profileFromAnswers(a) {
  if (!QUESTIONS.every((q) => a[q.id])) return null;
  const b = BUDGET[a.budget];
  return {
    code: `${a.main}${a.origin}${a.company}${b.cr}`,
    budgetMax: b.max,
    appetite: a.appetite,
    answers: { ...a },
  };
}
