// tabs.js — メニューのタブ。1行が1つのタブ。順番と位置は、どの画面でも変えない。
//   route: URL の #の後ろ（app.js の SCREENS に同じ名前の画面がある）
//   also:  このタブを「今いる」とみなす、ほかの画面
//   icon:  assets/icons.svg の symbol の id
import { STR } from './strings.js';

export const TABS = [
  { route: 'today', label: STR.tabs.today, icon: 'home', also: ['pick'] },
  { route: 'map', label: STR.tabs.map, icon: 'pin', also: ['list', 'filter'] },
  { route: 'post', label: STR.tabs.post, icon: 'plus' },
  { route: 'saved', label: STR.tabs.saved, icon: 'bookmark' },
  { route: 'me', label: STR.tabs.me, icon: 'person', also: ['compare', 'month', 'type', 'welcome'] },
];
