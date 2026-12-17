// ui/detail.js — お店の詳細。空の項目は行ごと出さない。
import { esc, icon, isBlank } from './dom.js';
import { shopDish } from './dish.js';
import { groupTag, openText, saveButton } from './shop.js';
import { STR } from '../strings.js';

const D = STR.detail;

function pickCard(p) {
  return `<div class="pickcard">
    <p class="pickcard__item">${esc(p.item)}</p>
    ${p.price !== null ? `<p class="pickcard__price">${esc(STR.yen(p.price))}</p>` : ''}
    ${p.image ? `<img class="pickcard__img" src="${esc(p.image)}" alt="${esc(p.item)}" loading="lazy">` : ''}
    ${isBlank(p.note) ? '' : `<p class="pickcard__note">${esc(p.note)}</p>`}
  </div>`;
}

function infoRows(shop) {
  const ease = [];
  if (shop.solo === true) ease.push(D.soloYes);
  if (shop.solo === false) ease.push(D.soloNo);
  if (shop.party === true) ease.push(D.partyYes);
  if (shop.party === false) ease.push(D.partyNo);
  const rows = [
    [D.hours, shop.hours],
    [D.closedDays, shop.closed],
    [D.budget, shop.budget !== null ? D.budgetText(shop.budget) : ''],
    [D.payment, shop.payment],
    [D.ease, ease.join('・')],
    [D.student, shop.studentDiscount],
    [D.specialty, shop.specialty],
  ].filter(([, v]) => !isBlank(v));
  if (!rows.length) return '';
  return `<section class="card infocard" aria-label="${esc(D.info)}"><dl class="info">${rows.map(([k, v]) => `<div class="info__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`;
}

/** props: { shop, info, saved, showMap, mapsUrl, routeUrl, checkedAt } */
export function detailTemplate({ shop, info, saved, showMap, mapsUrl, routeUrl, checkedAt }) {
  const status = `${STR.common.walk(shop.walkMin)}・${openText(info)}`;
  return `<article class="page page--detail detail">
    <header class="hero">
      <div class="hero__bar">
        <button type="button" class="iconbtn iconbtn--soft" data-action="back" aria-label="${esc(D.back)}">${icon('chevron-left')}</button>
        ${saveButton(shop, saved, { extra: 'iconbtn iconbtn--soft', longpress: true })}
      </div>
      <div class="hero__body">
        <div class="hero__text">
          <div class="hero__chips">${shop.genre ? `<span class="tag tag--genre">${esc(shop.genre)}</span>` : ''}${groupTag(shop)}</div>
          <h1 class="hero__name">${esc(shop.name)}</h1>
          <p class="hero__status ${info.state === 'open' ? 'is-open' : ''}">${esc(status)}</p>
        </div>
        ${shopDish(shop, 'lg', { extra: 'hero__dish' })}
      </div>
      <p class="hero__hint">${esc(D.saveHint)}</p>
    </header>

    ${shop.picks.length ? `<section class="card pickbox">
      <h2 class="card__title">${esc(D.picks)}</h2>
      <div class="pickbox__list pickbox__list--${shop.picks.length}">${shop.picks.map(pickCard).join('')}</div>
      ${isBlank(shop.comment) ? '' : `<p class="pickbox__comment">${esc(shop.comment)}</p>`}
      ${isBlank(shop.by) ? '' : `<p class="pickbox__by">${esc(shop.by)}</p>`}
    </section>` : ''}

    ${infoRows(shop)}

    ${showMap ? `<div class="detail__map" data-map-slot role="region" aria-label="${esc(D.mapLabel(shop.name))}"></div>` : ''}

    <a class="detail__gmaps" href="${esc(mapsUrl)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(D.openInMaps)}</a>
    <p class="detail__note">${esc(D.note(checkedAt))}</p>

    <div class="actionbar">
      <a class="btn btn--light" href="#visit=${encodeURIComponent(shop.id)}">${esc(D.visited)}</a>
      <a class="btn btn--primary" href="${esc(routeUrl)}" target="_blank" rel="noopener">${icon('route', 'icon--sm')}${esc(D.route)}</a>
    </div>
  </article>`;
}
