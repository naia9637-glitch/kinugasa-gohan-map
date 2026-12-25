// ui/row.js — お店の一覧の1行（マップのシート・PCの一覧・保存）
import { esc } from './dom.js';
import { shopThumb } from './art.js';
import { pickLine, shopMeta, saveButton } from './shop.js';

/** props: { shop, info, saved } */
export function shopRow({ shop, info, saved }) {
  return `<li class="row ${info.state === 'closed' ? 'row--closed' : ''}">
    <a class="row__link" href="#shop=${encodeURIComponent(shop.id)}">
      ${shopThumb(shop)}
      <span class="row__text"><span class="row__name">${esc(shop.name)}</span><span class="row__pick">${pickLine(shop)}</span>${shopMeta(shop, info)}</span>
    </a>
    ${saveButton(shop, saved, { extra: 'row__save' })}
  </li>`;
}
export const shopRows = (items) => `<ul class="rows">${items.map(shopRow).join('')}</ul>`;
