// groups.js — 店の味のグループと、わたしのタイプの色
//   1文字目：g＝肉（ガッツリ）／a＝魚・野菜（あっさり）
//   2文字目：b＝関西・京都で出会う味（冒険）／t＝地元でも食べてきた味（定番）
// 色は tokens.css の変数名。tokens.css の色を変えると、画面と地図のピンに反映される。
import { STR } from './strings.js';

export const GROUPS = {
  gb: { color: '--c-tomato', label: STR.groups.gb },
  gt: { color: '--c-sun', label: STR.groups.gt },
  ab: { color: '--c-mint', label: STR.groups.ab },
  at: { color: '--c-pink', label: STR.groups.at },
};

export const GROUP_IDS = Object.keys(GROUPS);

/** 'gb' などが正しいときだけ返す。無ければ '' */
export function normalizeGroup(v) {
  const g = String(v || '').trim().toLowerCase();
  return GROUPS[g] ? g : '';
}

/** タイプのコード（ABSC など）から、味のグループ（ab）を出す */
export function groupOfType(code) {
  return normalizeGroup(String(code || '').slice(0, 2));
}

/** 色のクラス名に使う短い名前（tomato など） */
export function groupTone(group) {
  return GROUPS[group] ? GROUPS[group].color.replace('--c-', '') : 'none';
}
