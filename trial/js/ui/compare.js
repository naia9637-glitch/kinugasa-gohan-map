// ui/compare.js — どっち派？ 画面を半分ずつ
import { esc, icon } from './dom.js';
import { dishSvg } from './art.js';
import { dishOfFood, toneOf } from '../dishes.js';
import { STR } from '../strings.js';

const C = STR.compare;

/** props: { pair, index, total } */
export function compareTemplate({ pair, index, total }) {
  const dishes = pair.map((t) => (dishOfFood(t.dish) || 'plate'));
  const tones = dishes.map(toneOf);
  if (tones[0] === tones[1]) tones[1] = tones[0] === 'sky' ? 'pink' : 'sky'; // 隣どうしが同じ色にならないように
  return `<div class="versus">
    <button type="button" class="round" data-action="compare-quit" aria-label="${esc(C.quit)}">${icon('close')}</button>
    <h1 class="sr-only">${esc(C.title[0])}</h1>
    ${pair.map((t, i) => `<button type="button" class="versus__side tone--${tones[i]}" data-action="compare-pick" data-code="${esc(t.code)}"><b>${esc(t.dish)}</b>${dishSvg(dishes[i])}</button>`).join('')}
    <p class="versus__pos">${esc(C.progress(index + 1, total))}</p>
    <button type="button" class="ask__any" data-action="compare-both">${esc(C.both)}</button>
  </div>`;
}
