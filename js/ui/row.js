// ui/row.js — お店のリストの1行（マップのシート・PCの左の一覧）
import { esc } from './dom.js';
import { shopDish } from './dish.js';
import { pickLine, shopTags, saveButton } from './shop.js';

/** props: { shop, info, saved } */
export function shopRow({ shop, info, saved }) {
  return `<li class="row ${info.state === 'closed' ? 'row--closed' : ''}">
    <a class="row__link" href="#shop=${encodeURIComponent(shop.id)}">
      ${shopDish(shop, 'sm', { extra: 'row__dish' })}
      <span class="row__text">
        <span class="row__name">${esc(shop.name)}</span>
        <span class="row__pick">${pickLine(shop)}</span>
        ${shopTags(shop, info)}
      </span>
    </a>
    ${saveButton(shop, saved, { extra: 'row__save' })}
  </li>`;
}

export function shopRows(items) {
  return `<ul class="rows">${items.map(shopRow).join('')}</ul>`;
}
