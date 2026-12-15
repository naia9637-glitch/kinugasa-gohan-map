// tabs.js — メニューバーのタブ。1行が1つのタブ。
//   route: URL の #の後ろ（app.js の SCREENS に同じ名前の画面がある）
//   href:  別のページへ飛ぶタブにしたいときだけ書く（例：診断サイト）
//   icon:  assets/icons.svg の symbol の id
import { STR } from './strings.js';

export const TABS = [
  { route: 'map', label: STR.tabs.map, icon: 'map' },
  { route: 'list', label: STR.tabs.list, icon: 'list' },
  { route: 'saved', label: STR.tabs.saved, icon: 'bookmark' },
  // 診断を足すときの例： { route: 'shindan', label: STR.tabs.shindan, icon: 'spark', href: './shindan/' },
];
