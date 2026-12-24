// ui/tabbar.js — メニュー（tabs.js の配列から描く）
// スマホ：下のバー。PC：左の列（ロゴつき）。同じ HTML を CSS で切り替える。
import { esc, icon } from './dom.js';

function tabTemplate(tab, current) {
  const on = tab.route === current || (tab.also || []).includes(current);
  return `<a class="tabbar__tab ${on ? 'is-current' : ''}" href="#${esc(tab.route)}" ${on ? 'aria-current="page"' : ''}>
    ${icon(tab.icon, on && tab.icon !== 'plus' ? 'icon--filled' : '')}<span class="tabbar__label">${esc(tab.label)}</span>
  </a>`;
}

export const logoMark = () => `<svg class="logo" viewBox="0 0 200 200" aria-hidden="true"><use href="#dish-don"></use></svg>`;

/** props: { tabs, current, label, brand } */
export function tabbarTemplate({ tabs, current, label, brand }) {
  return `<a class="tabbar__brand" href="#today">${logoMark()}<span>${esc(brand)}</span></a>
    <div class="tabbar__inner" role="navigation" aria-label="${esc(label)}">${tabs.map((t) => tabTemplate(t, current)).join('')}</div>`;
}
