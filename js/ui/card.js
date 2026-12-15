// ui/card.js — お店のカード
import { esc, icon } from './dom.js';

/**
 * props: { shop, saved, status: 'open'|'closed'|'unknown', mapUrl?, text }
 *   text は strings.js から渡す文言
 */
export function cardTemplate({ shop, saved, status, mapUrl, text }) {
  const pick = shop.picks[0];
  return `<article class="card${saved ? ' card--saved' : ''}">
    <div class="card__head">
      <h3 class="card__title"><a class="card__link" href="#shop=${encodeURIComponent(shop.id)}">${esc(shop.name)}</a></h3>
      ${saved ? `${icon('bookmark', 'icon--filled card__saved')}<span class="sr-only">${esc(text.savedLabel)}</span>` : ''}
    </div>
    <p class="card__meta">
      ${shop.genre ? `<span class="card__genre">${esc(shop.genre)}</span>` : ''}
      <span>${esc(text.walk(shop.walkMin))}</span>
      ${shop.budget !== null ? `<span>${esc(text.budget(shop.budget))}</span>` : ''}
    </p>
    ${pick ? `<p class="card__pick"><span class="card__pick-label">${esc(text.pickLabel)}</span>${esc(pick.item)}${
      Number.isFinite(Number(pick.price)) && pick.price !== '' ? `<span class="card__price">${esc(text.yen(pick.price))}</span>` : ''}</p>` : ''}
    <p class="card__status card__status--${status}">${esc(text.status[status])}</p>
    ${mapUrl ? `<a class="card__maplink" href="${esc(mapUrl)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(text.openInMaps)}</a>` : ''}
  </article>`;
}

/** カードを並べる。props: { items: [cardTemplate の props] } */
export function cardsTemplate(items) {
  return `<div class="cards">${items.map(cardTemplate).join('')}</div>`;
}
