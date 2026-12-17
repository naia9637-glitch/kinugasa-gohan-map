// ui/aside.js — PC の右の列（地図を出さない画面のとき）。X や Instagram の右の「おすすめ」の欄のように使う
import { esc, icon } from './dom.js';
import { shopDish } from './dish.js';
import { groupOfType, groupTone } from '../groups.js';
import { STR } from '../strings.js';

const A = STR.aside;

/** props: { type, top, showPost } */
export function asideTemplate({ type, hasType, top, showPost }) {
  const typeCard = hasType && !type ? '' : type
    ? `<a class="asidecard asidecard--type tone--${groupTone(groupOfType(type.code))}" href="#type">
        <span class="asidecard__label">${esc(A.type)}・${esc(type.code)}</span>
        <span class="asidecard__title">${esc(type.name)}</span>
      </a>`
    : `<a class="asidecard" href="#welcome">
        <span class="asidecard__label">${esc(A.startTitle)}</span>
        <span class="asidecard__text">${esc(A.startText)}</span>
      </a>`;
  const topCard = top
    ? `<a class="asidecard asidecard--shop" href="#shop=${encodeURIComponent(top.id)}">
        <span class="asidecard__label">${esc(A.today)}</span>
        <span class="asidecard__row">${shopDish(top, 'xs')}<span class="asidecard__title">${esc(top.name)}</span>${icon('chevron-right', 'icon--sm')}</span>
      </a>`
    : '';
  const postCard = showPost
    ? `<div class="asidecard">
        <span class="asidecard__label">${esc(A.postTitle)}</span>
        <span class="asidecard__text">${esc(A.postText)}</span>
        <a class="btn btn--primary btn--sm" href="#post">${icon('send', 'icon--sm')}${esc(A.postButton)}</a>
      </div>`
    : '';
  return `<div class="aside" role="complementary" aria-label="${esc(A.label)}">
    ${typeCard}${topCard}${postCard}
    <p class="aside__foot">${esc(A.footer)}<br>${esc(A.note)}</p>
  </div>`;
}
