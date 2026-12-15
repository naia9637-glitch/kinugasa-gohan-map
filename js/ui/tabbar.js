// ui/tabbar.js — メニューバー（タブは js/tabs.js の配列から作る）
import { esc, icon } from './dom.js';

const template = ({ tabs, current }) => `
<ul class="tabbar__list">
  ${tabs.map((t) => {
    const active = t.route === current;
    const href = t.href ?? `#${t.route}`;
    return `<li class="tabbar__item">
      <a class="tabbar__tab${active ? ' tabbar__tab--active' : ''}" href="${esc(href)}"${active ? ' aria-current="page"' : ''}>
        ${icon(t.icon, 'tabbar__icon')}<span class="tabbar__label">${esc(t.label)}</span>
      </a>
    </li>`;
  }).join('')}
</ul>`;

export function renderTabbar(el, { tabs, current, label }) {
  el.setAttribute('aria-label', label);
  el.innerHTML = template({ tabs, current });
}
