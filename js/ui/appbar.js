// ui/appbar.js — PC の上のバー（サイト名とキャッチコピー）
import { esc } from './dom.js';

export function appbarTemplate({ name, catchText, badge }) {
  return `<a class="appbar__name" href="#map">${esc(name)}</a>
    <span class="appbar__catch">${esc(catchText)}${badge ? `（${esc(badge)}）` : ''}</span>`;
}
