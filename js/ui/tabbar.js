// ui/tabbar.js — メニューバー（tabs.js の配列から描く）
import { esc, icon } from './dom.js';

function tabTemplate(tab, current) {
  const on = tab.route === current || (tab.also || []).includes(current);
  return `<a class="tabbar__tab ${on ? 'is-current' : ''}" href="#${esc(tab.route)}" ${on ? 'aria-current="page"' : ''}>
    ${icon(tab.icon, 'tabbar__icon')}<span class="tabbar__label">${esc(tab.label)}</span>
  </a>`;
}

export function tabbarTemplate({ tabs, current, label }) {
  return `<div class="tabbar__inner" role="navigation" aria-label="${esc(label)}">${tabs.map((t) => tabTemplate(t, current)).join('')}</div>`;
}
