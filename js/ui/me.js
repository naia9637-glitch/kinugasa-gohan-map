// ui/me.js — わたし
import { esc, icon } from './dom.js';
import { dishTemplate } from './dish.js';
import { groupOfType, groupTone } from '../groups.js';
import { STR } from '../strings.js';

const M = STR.me;

function bar(left, right, pos, id, tone) {
  return `<div class="balance__row">
    <div class="balance__words"><span>${esc(left)}</span><span>${esc(right)}</span></div>
    <div class="balance__track" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pos}" aria-label="${esc(M.balanceValue(left, right, pos))}" data-balance="${id}">
      <span class="balance__fill tone--${tone}" style="--pos:${pos}%"></span>
      <span class="balance__knob" style="--pos:${pos}%"></span>
    </div>
  </div>`;
}

function row(href, action, label, value = '', danger = false) {
  const inner = `<span class="setrow__label">${esc(label)}</span>${value ? `<span class="setrow__value">${esc(value)}</span>` : ''}${icon('chevron-right', 'setrow__chev')}`;
  return `<li>${href
    ? `<a class="setrow" href="${esc(href)}">${inner}</a>`
    : `<button type="button" class="setrow ${danger ? 'setrow--danger' : ''}" data-action="${esc(action)}">${inner}</button>`}</li>`;
}

/** props: { type, stats, balance, budgetText, changed, warning } */
export function meTemplate({ type, stats, balance, budgetText, changed, warning }) {
  const tone = groupTone(groupOfType(type.code));
  return `<div class="page page--me me">
    <section class="mepanel tone--${tone}">
      <div class="mepanel__text">
        <p class="mepanel__label">${esc(M.typeLabel(type.code))}</p>
        <h1 class="mepanel__name">${esc(type.name)}</h1>
        <a class="btn btn--light btn--sm" href="#type">${esc(M.seeType)}</a>
      </div>
      ${dishTemplate({ size: 'md', onColor: true, alt: type.dish })}
    </section>
    ${warning ? `<p class="notice">${esc(warning)}</p>` : ''}
    ${changed ? `<div class="banner tone--sun"><a class="banner__link" href="#welcome" data-action="redo-welcome"><span class="banner__title">${esc(M.typeChanged)}</span>${icon('chevron-right', 'banner__chev')}</a></div>` : ''}
    <div class="stats">
      <div class="stat tone--sun"><span class="stat__num">${stats.visitedShops}<small>${esc(M.unitShop)}</small></span><span class="stat__label">${esc(M.visitedShops)}</span></div>
      <div class="stat tone--pink"><span class="stat__num">${stats.saved}<small>${esc(M.unitShop)}</small></span><span class="stat__label">${esc(M.savedShops)}</span></div>
      <div class="stat tone--white"><span class="stat__num">${stats.thisMonth}<small>${esc(M.unitTimes)}</small></span><span class="stat__label">${esc(M.thisMonth)}</span></div>
    </div>
    <section class="card balance">
      <h2 class="card__title">${esc(M.balance)}<small>${esc(M.balanceNote)}</small></h2>
      ${bar(M.gaLeft, M.gaRight, balance.ga, 'ga', tone)}
      ${bar(M.btLeft, M.btRight, balance.bt, 'bt', tone)}
    </section>
    <ul class="card setrows">
      ${row('#compare', '', M.rows.compare)}
      ${row('', 'open-budget', M.rows.budget, budgetText)}
      ${row('#post', '', M.rows.post)}
      ${row('', 'redo-welcome', M.rows.redo)}
      ${row('', 'open-reset', M.rows.reset, '', true)}
    </ul>
  </div>`;
}
