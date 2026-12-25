// ui/request.js — 削除・修正・異議申し立てのフォーム
//   サーバーが無いので、このサイトからは送信しない。書いた内容を文にまとめて、本人が選んだ方法で送ってもらう。
import { esc, icon } from './dom.js';
import { CONTACT_URL } from '../docs.js';
import { stripKeys } from '../secret.js';
import { STR } from '../strings.js';

const R = STR.request;
export const REQUEST_KINDS = ['remove', 'object', 'fix', 'unlist', 'other'];
const err = (errors, key) => `<p class="post__err" id="err-req-${key}" role="alert">${errors.includes(key) ? esc(R.need[key]) : ''}</p>`;
const req = `<span class="field__req">${esc(STR.post.required)}</span>`;
const head = `<header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(R.title)}</h1></header>`;

/** 足りない項目 */
export const missingRequest = (d) => [!REQUEST_KINDS.includes(d.kind) && 'kind', !String(d.target || '').trim() && d.kind !== 'other' && 'target', !String(d.body || '').trim() && 'body'].filter(Boolean);

/** 送る文。isPublic は、だれでも見られる所に書くとき用（連絡先も投稿番号も入れない） */
export function requestText(d, { isPublic = false, known = [], now = new Date() } = {}) {
  const safe = isPublic ? (t) => stripKeys(t, known) : String;
  const line = (k, v) => (String(v || '').trim() ? `${k}：${String(v).trim()}` : '');
  return [R.heading, line(R.kind, R.kinds[d.kind]), line(R.target, safe(d.target || '')), `${R.body}：\n${safe(d.body || '').trim()}`, isPublic ? '' : line(R.contact, d.contact),
    `${R.madeAt}：${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`].filter(Boolean).join('\n');
}

/** props: { draft, errors, posts: [{ id, label }], done, canShare, known } */
export function requestTemplate({ draft, errors = [], posts, done, canShare, known }) {
  if (done) {
    return `<article class="page doc request">${head}
      <p class="doc__lead">${esc(R.doneLead)}</p>
      <pre class="request__text" tabindex="0">${esc(requestText(draft))}</pre>
      <div class="request__send">
        ${canShare ? `<button type="button" class="btn btn--primary" data-action="request-share">${icon('share')}${esc(R.share)}</button>` : ''}
        <button type="button" class="btn ${canShare ? '' : 'btn--primary'}" data-action="request-copy">${esc(R.copy)}</button>
        <button type="button" class="btn" data-action="request-edit">${esc(R.edit)}</button>
      </div>
      <section><h2>${esc(R.publicTitle)}</h2><p>${esc(R.publicText)}</p>
        <pre class="request__text request__text--public" tabindex="0" aria-label="${esc(R.publicPreview)}">${esc(requestText(draft, { isPublic: true, known }))}</pre>
        <div class="request__public"><button type="button" class="btn btn--sm" data-action="request-github">${esc(R.publicCopy)}</button><a class="link" href="${esc(CONTACT_URL)}/new" target="_blank" rel="noopener">${esc(R.publicLink)}${icon('external', 'icon--sm')}</a></div></section>
    </article>`;
  }
  return `<article class="page doc request">${head}
    <p class="doc__lead">${esc(R.lead)}</p>
    <fieldset class="fsec" id="req-kind"><legend class="fsec__label">${esc(R.kind)}${req}</legend>
      <div class="request__kinds" role="radiogroup" aria-label="${esc(R.kind)}">${REQUEST_KINDS.map((k) => `<button type="button" role="radio" class="segment__opt ${draft.kind === k ? 'is-on' : ''}" aria-checked="${draft.kind === k}" data-action="request-kind" data-value="${k}">${esc(R.kinds[k])}</button>`).join('')}</div>${err(errors, 'kind')}</fieldset>
    <div class="field"><label class="field__label" for="req-target">${esc(R.target)}</label>
      ${posts.length ? `<div class="fsec__chips">${posts.map((p) => `<button type="button" class="chip ${draft.postId === p.id ? 'is-on' : ''}" aria-pressed="${draft.postId === p.id}" data-action="request-post" data-id="${esc(p.id)}">${esc(p.label)}</button>`).join('')}</div>` : ''}
      <input class="field__input" id="req-target" type="text" data-req="target" value="${esc(draft.target || '')}" placeholder="${esc(R.targetPlaceholder)}" maxlength="80" autocomplete="off" aria-describedby="err-req-target">${err(errors, 'target')}</div>
    <div class="field"><label class="field__label" for="req-body">${esc(R.body)}${req}</label>
      <textarea class="field__input field__input--area" id="req-body" data-req="body" maxlength="1000" placeholder="${esc(R.bodyPlaceholder)}" aria-describedby="err-req-body">${esc(draft.body || '')}</textarea>${err(errors, 'body')}</div>
    <div class="field"><label class="field__label" for="req-contact">${esc(R.contactLabel)}</label>
      <input class="field__input" id="req-contact" type="text" data-req="contact" value="${esc(draft.contact || '')}" placeholder="${esc(R.contactPlaceholder)}" maxlength="80" autocomplete="off">
      <p class="field__note">${esc(R.contactNote)}</p></div>
    <button type="button" class="btn btn--primary btn--block" data-action="request-submit">${esc(R.submit)}</button>
  </article>`;
}
