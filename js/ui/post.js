// ui/post.js — お店とご飯を投稿する（先輩向け）
// アプリは自分では送らない。押した人が「コピー」「ファイルで保存」「GitHubのIssue」を選ぶ。
import { esc, icon } from './dom.js';
import { GROUPS, GROUP_IDS, groupTone } from '../groups.js';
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
        ${on ? icon('check', 'icon--sm') : (o.tone ? `<span class="gtag__dot tone--${o.tone}" aria-hidden="true"></span>` : '')}${esc(o.label)}</button>`;
    }).join('')}</div></fieldset>`;
}

const yesNo = [{ value: 'yes', label: P.yes }, { value: 'no', label: P.no }];

/** 店名の下の、Googleマップの候補 props: { status: 'idle'|'loading'|'list'|'none', items } */
export function postSuggestTemplate({ status, items = [] }) {
  if (status === 'idle') return '';
  if (status === 'loading') return `<p class="post__suggest-note">${esc(P.suggestLoading)}</p>`;
  if (status === 'none') return `<p class="post__suggest-note">${esc(P.suggestNone)}</p>`;
  return `<p class="post__suggest-title">${esc(P.suggestTitle)}<small>${esc(P.suggestHint)}</small></p>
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
        <a class="btn btn--soft btn--sm" href="${esc(url)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(P.placeCheck)}</a>
        <button type="button" class="btn btn--text btn--sm" data-action="post-reset-place">${esc(P.placeReset)}</button>
      </div>`;
  }
  if (draft.mapAuto === 'search' && url) {
    return `<p class="post__place">${esc(P.searchMade)}</p>
      <div class="post__place-actions">
        <a class="btn btn--soft btn--sm" href="${esc(url)}" target="_blank" rel="noopener">${icon('external', 'icon--sm')}${esc(P.placeCheck)}</a>
      </div>`;
  }
  return '';
}

/** 班に届く内容と、3つのボタン（入力のたびにここだけ描き直す） props: { built } */
export function postOutputTemplate({ built }) {
  const loc = built.location
    ? `<p class="post__loc is-ok">${esc(P.locationOk(built.location.lat.toFixed(6), built.location.lng.toFixed(6)))}</p>`
    : (built.entry.mapUrl ? `<p class="post__loc">${esc(P.noLocation)}</p>` : '');
  return `${loc}
    <h2 class="card__title">${esc(P.preview)}</h2>
    <pre class="post__json" tabindex="0" aria-label="${esc(P.preview)}">${esc(built.json)}</pre>
    ${built.ok ? '' : `<p class="post__need" role="status">${esc(P.needName)}</p>`}
    <div class="post__send">
      <button type="button" class="btn btn--light" data-action="post-copy" ${built.ok ? '' : 'disabled'}>${icon('copy', 'icon--sm')}${esc(P.copy)}</button>
      <button type="button" class="btn btn--light" data-action="post-download" ${built.ok ? '' : 'disabled'}>${icon('download', 'icon--sm')}${esc(P.download)}</button>
      <button type="button" class="btn btn--primary btn--block" data-action="post-issue" ${built.ok ? '' : 'disabled'}>${icon('external', 'icon--sm')}${esc(P.issue)}</button>
    </div>
    <p class="field__note">${esc(P.issueNote)}</p>`;
}

/** props: { draft, built, suggestHtml } */
export function postTemplate({ draft, built, suggestHtml = '' }) {
  return `<div class="page page--post post">
    <header class="topbar">
      <button type="button" class="iconbtn iconbtn--white" data-action="back" aria-label="${esc(STR.common.back)}">${icon('chevron-left')}</button>
      <span class="topbar__spacer"></span>
      <button type="button" class="btn btn--text" data-action="post-clear">${esc(P.clear)}</button>
    </header>
    <h1 class="page__title">${esc(P.title)}</h1>
    <p class="page__lead">${esc(P.lead)}</p>

    <section class="card post__form">
      <div class="post__namebox">
        ${text('name', draft, { required: true, max: 40 })}
        <div class="post__suggest" id="post-suggest" aria-live="polite">${suggestHtml}</div>
      </div>
      <div class="post__mapbox">
        ${text('mapUrl', draft, { type: 'url', note: P.fields.mapUrlNote, max: 600 })}
        <div class="post__placebox" id="post-place">${postPlaceTemplate({ draft })}</div>
      </div>
      ${text('item', draft, { required: true, max: 40 })}
      ${text('price', draft, { type: 'text', inputmode: 'numeric', max: 6 })}
      ${text('itemNote', draft, { max: 80 })}
      ${text('item2', draft, { max: 40 })}
      ${text('price2', draft, { type: 'text', inputmode: 'numeric', max: 6 })}
      ${choice('style', draft, P.styleOptions.map((v) => ({ value: v, label: v })))}
      ${choice('group', draft, [...GROUP_IDS.map((g) => ({ value: g, label: GROUPS[g].label, tone: groupTone(g) })), { value: '', label: P.unknown }])}
      ${choice('appetite', draft, P.appetiteOptions.map((v) => ({ value: v, label: v })))}
      ${text('hours', draft)}
      ${text('closed', draft)}
      ${text('payment', draft)}
      ${text('studentDiscount', draft)}
      ${choice('solo', draft, yesNo)}
      ${choice('party', draft, yesNo)}
      ${area('comment', draft)}
      ${text("by", draft, { max: 30 })}
      <p class="field__note">${esc(P.photoNote)}</p>
    </section>

    <section class="card post__out" id="post-out" aria-live="polite">${postOutputTemplate({ built })}</section>
  </div>`;
}
