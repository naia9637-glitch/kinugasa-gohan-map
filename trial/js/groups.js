// groups.js — 味のグループ（おすすめの点数に使う）と、自分のリストの色
//   1文字目：g＝肉（ガッツリ）／a＝魚・野菜（あっさり）
//   2文字目：b＝関西・京都で出会う味（冒険）／t＝地元でも食べてきた味（定番）
import { STR } from './strings.js';

export const GROUPS = {
  gb: { label: STR.groups.gb },
  gt: { label: STR.groups.gt },
  ab: { label: STR.groups.ab },
  at: { label: STR.groups.at },
};
export const GROUP_IDS = Object.keys(GROUPS);

/** 'gb' などが正しいときだけ返す。無ければ '' */
export function normalizeGroup(v) {
  const g = String(v || '').trim().toLowerCase();
  return GROUPS[g] ? g : '';
}

// 自分で作るリストの色（前から保存されている値 gb/gt/ab/at をそのまま使う）。色は tokens.css の --c-list-*
export const LIST_COLORS = {
  gb: { tone: 'red', label: '赤' },
  gt: { tone: 'yellow', label: '黄' },
  ab: { tone: 'green', label: '緑' },
  at: { tone: 'blue', label: '青' },
};
export const listTone = (group) => LIST_COLORS[group]?.tone || 'red';
