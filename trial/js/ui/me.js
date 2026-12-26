// ui/me.js — わたし
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { dishOfFood, toneOf } from '../dishes.js';
import { docLinks } from './news.js';
import { myPosts } from './mypost.js';
import { progressBlock } from './stickerbook.js';
import { STR } from '../strings.js';

const M = STR.me;

function bar(left, right, pos, id) {
  return `<div class="balance"><span>${esc(left)}</span>
    <div class="balance__track" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pos}" aria-label="${esc(M.balanceValue(left, right, pos))}" data-balance="${id}"><i style="--pos:${pos}%"></i></div>
    <span>${esc(right)}</span></div>`;
}
function row({ href, action, label, value = '' }) {
  const inner = `<span>${esc(label)}</span>${value ? `<small>${esc(value)}</small>` : ''}${icon('chevron-right', 'icon--sm')}`;
  return `<li>${href ? `<a class="setrow" href="${esc(href)}">${inner}</a>` : `<button type="button" class="setrow" data-action="${esc(action)}">${inner}</button>`}</li>`;
}

/** props: { type|null, stats, balance, budgetText, changed, month, warning, posts } */
export function meTemplate({ type, stats, balance, budgetText, changed, month, warning, posts = [], progress = null }) {
  const R = M.rows;
  const dish = type ? (dishOfFood(type.dish) || 'plate') : 'don';
  const rows = [
    stats.thisMonth ? { href: '#month', label: R.month(month) } : null,
    { href: '#compare', label: R.compare },
    type ? { action: 'open-budget', label: R.budget, value: budgetText } : null,
    type ? { action: 'redo-welcome', label: changed ? M.typeChanged : R.redo } : null,
  ].filter(Boolean);
  const reset = row({ action: 'open-reset', label: R.reset });
  const first = `<section class="me__first"><h2>${esc(M.firstTitle)}</h2><p>${esc(M.firstText)}</p><button type="button" class="btn" data-action="pick-shop">${icon('check', 'icon--sm')}${esc(M.firstAction)}</button></section>`;
  const stat = (tab, n, unit, label) => `<button type="button" class="stat" data-action="go-saved" data-tab="${tab}" data-id="${esc(label)}"><b>${n}<small>${esc(unit)}</small></b>${esc(label)}</button>`;
  return `<div class="me">
    ${type
      ? `<a class="me__type tone--${toneOf(dish)}" href="#type"><span>${esc(type.code)}</span><h1>${esc(type.name)}</h1>${dishSvg(dish)}</a>`
      : `<button type="button" class="me__type tone--sun" data-action="redo-welcome"><span>${esc(M.noTypeText)}</span><h1>${esc(M.startLines[0])}<span class="nowrap">${esc(M.startLines[1])}</span></h1>${dishSvg(dish)}</button>`}
    ${warning ? `<p class="warn">${esc(warning)}</p>` : ''}
    ${stats.visitedShops ? `<div class="stats">${stat('went', stats.visitedShops, M.unitShop, M.visitedShops)}${stat('want', stats.saved, M.unitShop, M.savedShops)}${stat('went', stats.thisMonth, M.unitTimes, M.thisMonth)}</div>` : first}
    ${type ? `<div class="balances">${bar(M.gaLeft, M.gaRight, balance.ga, 'ga')}${bar(M.btLeft, M.btRight, balance.bt, 'bt')}</div>` : ''}
    ${progress ? `<div class="me__side">${progressBlock(progress)}</div>` : ''}
    <ul class="setrows">${rows.map(row).join('')}<li class="pc">${reset.slice(4, -5)}</li></ul>
    ${myPosts(posts)}
    <h2 class="me__docs">${esc(STR.news.docs)}</h2>
    ${docLinks()}
    <h2 class="me__docs sp">${esc(M.settings)}</h2>
    <ul class="setrows sp">${reset}</ul>
    <div data-trial></div>
  </div>`;
}
