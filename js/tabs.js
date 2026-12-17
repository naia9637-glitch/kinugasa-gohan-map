// tabs.js — メニューバーのタブ。1行が1つのタブ。
//   route: URL の #の後ろ（app.js の SCREENS に同じ名前の画面がある）
//   also:  このタブを「今いる」とみなす、ほかの画面
//   icon:  assets/icons.svg の symbol の id
import { STR } from './strings.js';

export const TABS = [
  { route: 'today', label: STR.tabs.today, icon: 'bowl' },
  { route: 'map', label: STR.tabs.map, icon: 'pin', also: ['list', 'filter'] },
  { route: 'saved', label: STR.tabs.saved, icon: 'bookmark' },
  { route: 'me', label: STR.tabs.me, icon: 'person', also: ['compare', 'month', 'post'] },
];
