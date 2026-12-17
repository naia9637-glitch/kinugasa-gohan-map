// ui/today.js — 今日（ホーム）
import { esc, icon } from './dom.js';
import { shopDish } from './dish.js';
import { groupTag, pickLine, shopTags } from './shop.js';
import { groupTone } from '../groups.js';
import { STR } from '../strings.js';

const T = STR.today;

function bannerTemplate({ href, title, sub, tone = '', dismiss = '' }) {
  return `<div class="banner ${tone ? `tone--${tone}` : ''}">
    <a class="banner__link" href="${esc(href)}"><span class="banner__title">${esc(title)}</span><span class="banner__sub">${esc(sub)}</span>${icon('chevron-right', 'banner__chev')}</a>
    ${dismiss ? `<button type="button" class="iconbtn iconbtn--sm" data-action="dismiss-banner" data-banner="${esc(dismiss)}" aria-label="${esc(T.dismiss)}">${icon('close', 'icon--sm')}</button>` : ''}
  </div>`;
}

function moodTemplate(mood) {
  return `<div class="mood" role="group" aria-label="${esc(T.moodLabel)}">${T.moodRows.map((row) => `<div class="mood__row">${row.options.map((o) => {
    const on = mood[row.id] === o.value;
    return `<button type="button" class="chip ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="mood" data-row="${esc(row.id)}" data-value="${esc(o.value)}">${on ? icon('check', 'icon--sm') : ''}${esc(o.label)}</button>`;
  }).join('')}</div>`).join('')}</div>`;
}

function topCard({ shop, info }, flip) {
  return `<a class="topcard ${flip ? 'is-flipping' : ''}" href="#shop=${encodeURIComponent(shop.id)}" data-from="today" id="today-top">
    <span class="topcard__label">${esc(T.topLabel)}</span>
    <span class="topcard__body">
      <span class="topcard__text">
        ${groupTag(shop)}
        <span class="topcard__name">${esc(shop.name)}</span>
        ${shop.picks[0] ? `<span class="topcard__picklabel">${esc(T.pickLabel)}</span><span class="topcard__pick">${pickLine(shop)}</span>` : ''}
      </span>
      ${shopDish(shop, 'md', { extra: 'topcard__dish' })}
    </span>
    ${shopTags(shop, info, { max: 4 })}
  </a>`;
}

function smallCard({ shop, info }) {
  return `<a class="minicard" href="#shop=${encodeURIComponent(shop.id)}" data-from="today">
    ${shopDish(shop, 'md', { extra: 'minicard__dish' })}
    <span class="minicard__name">${esc(shop.name)}</span>
    <span class="minicard__pick">${pickLine(shop)}</span>
    ${shopTags(shop, info, { max: 2 })}
  </a>`;
}

/**
 * props: { dateText, type: { code, name } | null, mood, top, others, emptyHtml,
 *          banners: { visit: shop|null, month: number|null, compare: bool }, flip }
 */
export function todayTemplate({ dateText, type, mood, top, others, emptyHtml, banners, flip }) {
  return `<div class="page today">
    ${banners.visit ? bannerTemplate({ href: `#visit=${encodeURIComponent(banners.visit.id)}`, title: T.visitPrompt(banners.visit.name), sub: T.visitPromptSub, dismiss: 'visit' }) : ''}
    <div class="today__meta">
      <span class="today__date">${esc(dateText)}</span>
      ${type ? `<a class="typechip" href="#me"><span class="typechip__dot tone--${groupTone(type.code.slice(0, 2).toLowerCase())}" aria-hidden="true"></span>${esc(T.typeChip(type.code, type.name))}</a>` : ''}
    </div>
    <h1 class="page__title">${esc(T.title)}</h1>
    ${moodTemplate(mood)}
    ${top ? topCard(top, flip) : emptyHtml}
    ${others.length ? `<div class="today__minis">${others.map(smallCard).join('')}</div>` : ''}
    ${top ? `<button type="button" class="btn btn--primary btn--block" data-action="omakase">${esc(T.omakase)}</button>` : ''}
    <div class="today__bands">
      ${banners.month ? bannerTemplate({ href: '#month', title: T.monthBanner(banners.month), sub: T.monthBannerSub, tone: 'sun', dismiss: 'month' }) : ''}
      ${banners.compare ? bannerTemplate({ href: '#compare', title: T.compareBanner, sub: T.compareBannerSub, dismiss: 'compare' }) : ''}
    </div>
    <a class="today__post" href="#post">${icon('send', 'icon--sm')}${esc(T.postLink)}</a>
  </div>`;
}
