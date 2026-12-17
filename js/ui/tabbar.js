// ui/tabbar.js — メニュー（tabs.js の配列から描く）
// スマホ：下のメニューバー（タブだけ）。PC：左の列（ロゴ・タブ・「投稿する」）。どちらも同じ HTML を CSS で切り替える。
import { esc, icon } from './dom.js';

function tabTemplate(tab, current) {
  const on = tab.route === current || (tab.also || []).includes(current);
  return `<a class="tabbar__tab ${on ? 'is-current' : ''}" href="#${esc(tab.route)}" ${on ? 'aria-current="page"' : ''}>
    ${icon(tab.icon, 'tabbar__icon')}<span class="tabbar__label">${esc(tab.label)}</span>
  </a>`;
}

/** props: { tabs, current, label, brand, post } */
export function tabbarTemplate({ tabs, current, label, brand, post }) {
  return `<a class="tabbar__brand" href="#today" aria-label="${esc(brand)}"><span class="tabbar__logo" aria-hidden="true"></span><span class="tabbar__brandtext">${esc(brand)}</span></a>
    <div class="tabbar__inner" role="navigation" aria-label="${esc(label)}">${tabs.map((t) => tabTemplate(t, current)).join('')}</div>
    <a class="tabbar__post ${current === 'post' ? 'is-current' : ''}" href="#post" aria-label="${esc(post)}">${icon('send')}<span class="tabbar__posttext">${esc(post)}</span></a>`;
}
