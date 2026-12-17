// ui/pinedit.js — キャンパスのピンの位置合わせの箱（?pinedit=1 のときだけ出す）
import { esc, icon } from './dom.js';
import { STR } from '../strings.js';

const P = STR.pinedit;

export function pineditValue({ pin, offset }) {
  return `export const CAMPUS_PIN = { lat: ${pin.lat.toFixed(6)}, lng: ${pin.lng.toFixed(6)} };\nexport const CAMPUS_PIN_OFFSET = { x: ${offset.x}, y: ${offset.y} };`;
}

export function pineditTemplate({ pin, offset }) {
  const arrow = (dir, ic) => `<button type="button" class="iconbtn iconbtn--soft" data-action="pinedit-move" data-dir="${dir}" aria-label="${esc(P[dir])}">${icon(ic)}</button>`;
  return `<div class="pinedit" role="region" aria-label="${esc(P.title)}">
    <p class="pinedit__title">${esc(P.title)}</p>
    <p class="pinedit__hint">${esc(P.hint)}</p>
    <pre class="pinedit__value" id="pinedit-value">${esc(pineditValue({ pin, offset }))}</pre>
    <div class="pinedit__row">
      <div class="pinedit__arrows">${arrow('up', 'chevron-up')}${arrow('left', 'chevron-left')}${arrow('right', 'chevron-right')}${arrow('down', 'chevron-down')}</div>
      <button type="button" class="btn btn--primary btn--sm" data-action="pinedit-copy">${icon('copy', 'icon--sm')}${esc(P.copy)}</button>
    </div>
  </div>`;
}
