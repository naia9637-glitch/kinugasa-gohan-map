// ui/doc.js — サイトのきまりのページ（投稿の注意・プライバシーポリシー・利用規約）。文は js/docs.js
import { esc, icon } from './dom.js';
import { DOCS, DOC_ORDER, DOCS_UPDATED } from '../docs.js';
import { STR } from '../strings.js';

const D = STR.doc;
const ext = (label, url) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}${icon('external', 'icon--sm')}</a>`;

export function docTemplate(name) {
  const doc = DOCS[name];
  return `<article class="page doc">
    <header class="news__head"><button type="button" class="round" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button><h1 class="page__title">${esc(doc.title)}</h1></header>
    <p class="doc__lead">${esc(doc.lead)}</p>
    ${doc.sections.map((s) => `<section class="${s.tone ? `doc__block tone--${s.tone}` : ''}"><h2>${esc(s.title)}</h2>
      ${s.text ? `<p>${esc(s.text)}</p>` : ''}${s.list ? `<ul>${s.list.map((t) => `<li>${s.tone ? icon(s.tone === 'mint' ? 'check' : 'close', 'icon--sm') : ''}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
      ${(s.links || []).map(([label, url]) => ext(label, url)).join('')}${(s.actions || []).map(([label, href]) => `<a class="btn btn--sm" href="${esc(href)}">${esc(label)}${icon('chevron-right', 'icon--sm')}</a>`).join('')}</section>`).join('')}
    <section><h2>${esc(D.contact)}</h2><p>${esc(D.contactText)}</p><a class="btn btn--sm" href="#request">${esc(STR.request.title)}${icon('chevron-right', 'icon--sm')}</a></section>
    <nav class="doc__others" aria-label="${esc(STR.news.docs)}">${DOC_ORDER.filter((k) => k !== name).map((k) => `<a class="chip" href="#${k}">${esc(DOCS[k].title)}</a>`).join('')}</nav>
    <p class="sub">${esc(D.updated(DOCS_UPDATED))}</p>
  </article>`;
}
