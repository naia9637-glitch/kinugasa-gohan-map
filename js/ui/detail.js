// ui/detail.js — お店の詳細の画面
// 空の項目は行ごと出さない（rows に入れない）。
import { esc, icon, isBlank } from './dom.js';

/**
 * props: {
 *   shop, saved, status, showMap, mapsUrl, routeUrl, checkedAt, t (strings.detail), s (STR)
 * }
 */
export function detailTemplate({ shop, saved, status, showMap, mapsUrl, routeUrl, checkedAt, t, s }) {
  const hasPrice = (p) => !isBlank(p.price) && Number.isFinite(Number(p.price));

  const rows = [];
  const add = (label, valueHtml) => { if (valueHtml) rows.push({ label, valueHtml }); };
  if (!isBlank(shop.specialty)) add(t.specialty, esc(shop.specialty));
  if (shop.budget !== null) add(t.budget, esc(s.budgetPerPerson(shop.budget)));
  if (!isBlank(shop.hours) || status !== 'unknown') {
    const sub = status !== 'unknown'
      ? `<span class="shop-detail__fact-sub${status === 'open' ? ' shop-detail__fact-sub--open' : ''}">${esc(s.status[status])}</span>` : '';
    add(t.hours, `${esc(shop.hours || '')}${sub}`);
  }
  if (!isBlank(shop.closed)) add(t.closed, esc(shop.closed));
  if (typeof shop.solo === 'boolean') add(t.solo, esc(shop.solo ? t.soloYes : t.soloNo));
  if (typeof shop.group === 'boolean') add(t.group, esc(shop.group ? t.groupYes : t.groupNo));
  if (!isBlank(shop.payment)) add(t.payment, esc(shop.payment));
  if (!isBlank(shop.studentDiscount)) add(t.studentDiscount, esc(shop.studentDiscount));
  add(t.walk, esc(s.walk(shop.walkMin)));

  return `<div class="screen detail-screen">
    <div class="detail-screen__bar">
      <button type="button" class="btn btn--light btn--icon" data-action="back" aria-label="${esc(t.back)}">${icon('chevron-left')}</button>
      <button type="button" class="btn ${saved ? 'btn--dark' : 'btn--light'}" data-action="toggle-save" data-id="${esc(shop.id)}" aria-pressed="${saved ? 'true' : 'false'}">
        ${icon('bookmark', saved ? 'icon--filled' : '')}<span>${esc(saved ? t.saved : t.save)}</span>
      </button>
    </div>

    <article class="shop-detail">
      <header class="shop-detail__hero">
        ${!isBlank(shop.genre) ? `<p class="shop-detail__genre">${esc(shop.genre)}</p>` : ''}
        <h1 class="shop-detail__title">${esc(shop.name)}</h1>
        <p class="shop-detail__lead">
          <span>${esc(s.walkFromCampus(shop.walkMin))}</span>
          ${status === 'open' ? `<span class="shop-detail__open">${esc(s.status.open)}</span>` : ''}
          ${status === 'closed' ? `<span>${esc(s.status.closed)}</span>` : ''}
        </p>
      </header>

      ${shop.picks.length ? `<section class="shop-detail__section">
        <h2 class="shop-detail__heading">${esc(t.picks)}</h2>
        <ul class="shop-detail__picks">
          ${shop.picks.map((p) => `<li class="shop-detail__pick">
            <p class="shop-detail__pick-row"><span class="shop-detail__pick-name">${esc(p.item)}</span>${
              hasPrice(p) ? `<span class="shop-detail__pick-price">${esc(s.yen(p.price))}</span>` : ''}</p>
            ${!isBlank(p.note) ? `<p class="shop-detail__pick-note">${esc(p.note)}</p>` : ''}
          </li>`).join('')}
        </ul>
      </section>` : ''}

      ${!isBlank(shop.comment) ? `<section class="shop-detail__section">
        <h2 class="shop-detail__heading">${esc(t.comment)}</h2>
        <figure class="shop-detail__quote">
          <blockquote class="shop-detail__quote-text">${esc(shop.comment)}</blockquote>
          ${!isBlank(shop.by) ? `<figcaption class="shop-detail__quote-by">${esc(t.by(shop.by))}</figcaption>` : ''}
        </figure>
      </section>` : ''}

      <section class="shop-detail__section">
        <h2 class="shop-detail__heading">${esc(t.info)}</h2>
        <dl class="shop-detail__facts">
          ${rows.map((r) => `<div class="shop-detail__fact"><dt class="shop-detail__fact-label">${esc(r.label)}</dt><dd class="shop-detail__fact-value">${r.valueHtml}</dd></div>`).join('')}
        </dl>
      </section>

      ${showMap ? `<div class="shop-detail__map" data-map-slot role="region" aria-label="${esc(t.mapLabel(shop.name))}"></div>` : ''}

      <div class="shop-detail__actions">
        <a class="btn btn--light" href="${esc(mapsUrl)}" target="_blank" rel="noopener">${icon('external')}<span>${esc(t.openInMaps)}</span></a>
        <a class="btn btn--dark" href="${esc(routeUrl)}" target="_blank" rel="noopener">${icon('route')}<span>${esc(t.route)}</span></a>
      </div>

      <p class="shop-detail__note">${esc(t.note(checkedAt))}</p>
    </article>
  </div>`;
}

/** お店が見つからないとき */
export function detailNotFoundTemplate({ t, emptyHtml }) {
  return `<div class="screen detail-screen">
    <div class="detail-screen__bar">
      <button type="button" class="btn btn--light btn--icon" data-action="back" aria-label="${esc(t.back)}">${icon('chevron-left')}</button>
    </div>
    ${emptyHtml}
  </div>`;
}
