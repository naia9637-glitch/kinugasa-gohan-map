// ui/post.js — お店とご飯を投稿する（先輩向け）
// アプリは自分では送らない。押した人が「コピー」「ファイルで保存」「GitHubのIssue」を選ぶ。
import { esc, icon } from './dom.js';
import { GROUPS, GROUP_IDS } from '../groups.js';
import { distanceMeters, walkMinutes, CAMPUS } from '../data.js';
import { STR } from '../strings.js';

const P = STR.post;

function text(name, draft, { type = 'text', required = false, note = '', inputmode = '', max = 80 } = {}) {
  const id = `post-${name}`;
  return `<label class="field" for="${id}">
    <span class="field__label">${esc(P.fields[name])}${required ? `<span class="field__req">${esc(P.required)}</span>` : ''}</span>
    <input class="field__input" id="${id}" type="${type}" data-post="${name}" value="${esc(draft[name] || '')}"
      placeholder="${esc(P.placeholders[name] || '')}" maxlength="${max}" ${inputmode ? `inputmode="${inputmode}"` : ''} ${required ? 'aria-required="true"' : ''} autocomplete="off">
    ${note ? `<span class="field__note">${esc(note)}</span>` : ''}
  </label>`;
}

function area(name, draft) {
  return `<label class="field" for="post-${name}"><span class="field__label">${esc(P.fields[name])}</span>
    <textarea class="field__input field__input--area" id="post-${name}" data-post="${name}" placeholder="${esc(P.placeholders[name] || '')}" maxlength="300">${esc(draft[name] || '')}</textarea></label>`;
}

function choice(name, draft, options) {
  return `<fieldset class="fsec"><legend class="fsec__label">${esc(P.fields[name])}</legend>
    <div class="fsec__chips">${options.map((o) => {
      const on = (draft[name] || '') === o.value;
      return `<button type="button" class="chip ${on ? 'is-on' : ''}" aria-pressed="${on}" data-action="post-choice" data-field="${name}" data-value="${esc(o.value)}">
        ${esc(o.label)}</button>`;
    }).join('')}</div></fieldset>`;
}

const yesNo = [{ value: 'yes', label: P.yes }, { value: 'no', label: P.no }];

/** 店名の下の、Googleマップの候補 props: { status: 'idle'|'loading'|'list'|'none', items } */
export function postSuggestTemplate({ status, items = [] }) {
  if (status === 'idle') return '';
  if (status === 'loading') return `<p class="post__suggest-note">${esc(P.suggestLoading)}</p>`;
  if (status === 'none') return `<p class="post__suggest-note">${esc(P.suggestNone)}</p>`;
  return `<p class="post__suggest-title">${esc(P.suggestTitle)}</p>
    <ul class="post__suggest-list">${items.map((s, i) => `<li><button type="button" class="post__suggest-item" data-action="post-pick-place" data-index="${i}">
      <span class="post__suggest-name">${esc(s.name)}</span>
      <span class="post__suggest-sub">${esc([s.sub, s.meters !== null ? P.suggestDistance(s.meters) : ''].filter(Boolean).join('・'))}</span>
    </button></li>`).join('')}</ul>`;
}

/** リンク欄の下の、場所の状態（選んだ場所・自動で作ったリンク） props: { draft } */
export function postPlaceTemplate({ draft }) {
  const url = String(draft.mapUrl || '').trim();
  if (draft.mapAuto === 'place' && Number.isFinite(draft.lat)) {
    const min = walkMinutes(distanceMeters(CAMPUS, { lat: draft.lat, lng: draft.lng }));
    return `<p class="post__place is-ok">${esc(P.placePicked(draft.address, min))}</p>
      <div class="post__place-actions">
        <a class="btn btn--sm" href="${esc(url)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(P.placeCheck)}</a>
        <button type="button" class="textbtn" data-action="post-reset-place">${esc(P.placeReset)}</button>
      </div>`;
  }
  if (draft.mapAuto === 'search' && url) {
    return `<div class="post__place-actions">
        <a class="btn btn--sm" href="${esc(url)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(P.placeCheck)}</a>
      </div>`;
  }
  return '';
}

/** 班に届く内容と、3つのボタン（入力のたびにここだけ描き直す） props: { built } */
export function postOutputTemplate({ built }) {
  const off = built.ok ? '' : 'disabled';
  return `<h2>${esc(P.send)}</h2>
    ${built.ok ? '' : `<p class="post__need" role="status">${esc(P.needName)}</p>`}
    <div class="stack">
      <button type="button" class="btn btn--primary btn--block" data-action="post-copy" ${off}>${esc(P.copy)}</button>
      <button type="button" class="btn btn--block" data-action="post-issue" ${off}>${esc(P.issue)}${icon('external', 'icon--sm')}</button>
      <button type="button" class="btn btn--block" data-action="post-download" ${off}>${esc(P.download)}</button>
    </div>
    <p class="field__note">${esc(P.issueNote)}</p>
    <details class="post__raw"><summary>${esc(P.preview)}</summary><pre class="post__json" tabindex="0">${esc(built.json)}</pre></details>`;
}

/** props: { draft, built, suggestHtml } */
export function postTemplate({ draft, built, suggestHtml = '' }) {
  return `<div class="page page--post post">
    <h1 class="page__title">${esc(P.title)}</h1>
    <div class="post__form">
      <div class="post__namebox">
        ${text('name', draft, { required: true, max: 40 })}
        <div class="post__suggest" id="post-suggest" aria-live="polite">${suggestHtml}</div>
      </div>
      <div class="post__mapbox">
        ${text('mapUrl', draft, { type: 'url', note: P.fields.mapUrlNote, max: 600 })}
        <div class="post__placebox" id="post-place">${postPlaceTemplate({ draft })}</div>
      </div>
      ${text('item', draft, { required: true, max: 40 })}
      ${text('price', draft, { inputmode: 'numeric', max: 6 })}
      ${area('comment', draft)}
      ${text('by', draft, { max: 30 })}
      <details class="post__more" id="post-more"><summary>${esc(P.more)}</summary><div class="post__form">
        ${text('itemNote', draft, { max: 80 })}
        ${text('item2', draft, { max: 40 })}
        ${text('price2', draft, { inputmode: 'numeric', max: 6 })}
        ${choice('style', draft, P.styleOptions.map((v) => ({ value: v, label: v })))}
        ${choice('group', draft, GROUP_IDS.map((g) => ({ value: g, label: GROUPS[g].label })))}
        ${choice('appetite', draft, P.appetiteOptions.map((v) => ({ value: v, label: v })))}
        ${text('hours', draft)}
        ${text('closed', draft)}
        ${text('payment', draft)}
        ${text('studentDiscount', draft)}
        ${choice('solo', draft, yesNo)}
        ${choice('party', draft, yesNo)}
      </div></details>
    </div>
    <section class="post__out" id="post-out">${postOutputTemplate({ built })}</section>
    <button type="button" class="textbtn" data-action="post-clear">${esc(P.clear)}</button>
  </div>`;
}
