// app.js — 起動と画面の切り替え（ルーティング）、操作のつなぎ込み
// URL の # で画面を切り替える：
//   #welcome #type #today #map #list #filter #shop=ID #visit=ID #saved #compare #me #month #post

import { STR } from './strings.js';
import { TABS } from './tabs.js';
import { FILTER_SECTIONS, QUICK_CHIPS, QUICK_CHIPS_PHONE, quickChipOn, countActive, budgetMaxOf } from './filters.js';
import { WITH, FOODS, askFilter } from './ask.js';
import { dishOf, dishOfFood, toneOf } from './dishes.js';
import { CAMPUS, HERE_MAX_M } from './campus.js';
import {
  loadConfig, loadShops, loadTypes, loadNews, filterShops, sortShops, searchShops, openInfo, openState, shopPrice, payPrice, priceFit, isSideDish, arrival, goTier, serveUnsure,
  jst, dayKey, weekKey, walkRadius, distanceMeters, walkMinutes,
} from './data.js';
import { rankShops } from './recommend.js';
import { QUESTIONS, profileFromAnswers } from './quiz.js';
import { makePairs, applyChoice, COMPARE_ROUNDS } from './compare.js';
import { balance, typeMayHaveChanged, meStats, lastRatings, monthSummary, visitsInMonth } from './stats.js';
import { missingFields, makePost, entryJson, initialLetter, parseLatLng, postNo } from './post.js';
import { shrinkPhoto } from './photo.js';
import { checkCode } from './secret.js';
import * as S from './state.js';
import * as MapApi from './map.js';
import { bindActions } from './actions.js';
import { esc, loadIconSprite, useInlineSprite } from './ui/dom.js';
import { tabbarTemplate } from './ui/tabbar.js';
import { emptyTemplate } from './ui/empty.js';
import { shopRows } from './ui/row.js';
import { payText } from './ui/shop.js';
import { askTemplate } from './ui/ask.js';
import { pickTemplate } from './ui/pick.js';
import { detailTemplate, credit as creditHtml } from './ui/detail.js';
import { visitTemplate } from './ui/visit.js';
import { savedTemplate } from './ui/saved.js';
import { questionTemplate, typeResultTemplate } from './ui/welcome.js';
import { compareTemplate } from './ui/compare.js';
import { meTemplate } from './ui/me.js';
import { monthTemplate } from './ui/month.js';
import { postTemplate, postDoneTemplate, postSuggestTemplate, postPlaceTemplate } from './ui/post.js';
import { placesUsable, suggestPlaces, placeDetail, SEARCH_MIN_CHARS, SEARCH_DELAY_MS } from './places.js';
import { filterSheetTemplate } from './ui/filter.js';
import { newListDialog, pickListDialog, pickShopDialog, fillListDialog, pickShopRows, budgetDialog, resetDialog, photoDialog, stickerDialog } from './ui/dialog.js';
import { pineditTemplate, pineditValue } from './ui/pinedit.js';
import { createSheet } from './ui/sheet.js';
import {
  topbarTemplate, badgeTemplate, quickChipsTemplate, controlsTemplate, loadingTemplate, fallbackTemplate,
  peekTemplate, listSheetTemplate, selectedTemplate,
} from './ui/mapview.js';
import { newsTemplate, newsDetailTemplate, newsDeskTemplate } from './ui/news.js';
import { docTemplate } from './ui/doc.js';
import { requestTemplate, requestText, missingRequest } from './ui/request.js';
import { myPostTemplate } from './ui/mypost.js';
import { timeTemplate } from './ui/time.js';
import { decideTemplate, sharedTemplate, voteTemplate } from './ui/decide.js';
import { stickerBookTemplate } from './ui/stickerbook.js';
import { stickerArt, loadStickerFonts } from './ui/stickerart.js';
import { QUESTIONS_TODAY, MATCH_SIZE, matchShops } from './match.js';
import { spotlight, reasonsFor, compareShops } from './reasons.js';
import { matchQuestionTemplate, matchResultTemplate } from './ui/match.js';
import { TIME_LIMITS, cleanTime, timeBack, timeShops, timeRescue } from './timeplan.js';
import { STICKERS, stickerState, stickerShops, stickerOrigin, conquest } from './stickers.js';
import { showToast, hideToast, hideStaleToast } from './ui/toast.js';
import { drawMonthCard, drawTypeCard, drawPostCard, saveCanvas, shareCanvas } from './ui/share-image.js';

// ---------- 準備 ----------
const params = new URLSearchParams(location.search);
const USE_SAMPLE = params.get('sample') === '1';
const PIN_EDIT = params.get('pinedit') === '1';
// PC の切り替え幅は index.html の <link id="bp-wide" media="..."> の1か所だけ
const wideQuery = window.matchMedia(document.getElementById('bp-wide').media);
const isWide = () => wideQuery.matches;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (id) => document.getElementById(id);
const els = {
  app: $('app'), tabbar: $('tabbar'), page: $('page'),
  mapview: $('mapview'), mapStage: $('map-stage'), mapBar: $('map-bar'), mapChips: $('map-chips'),
  mapStatus: $('map-status'), mapControls: $('map-controls'), sheet: $('sheet'), sheetBody: $('sheet-body'),
  overlay: $('overlay'), dialog: $('dialog-layer'), pinedit: $('pinedit'),
};

// 画面の一覧。view：スマホで地図を出すか（map）ページを出すか（page）
//   split：PC で左に一覧・右に地図を並べるか ／ bare：メニューバーを出さないか
const SCREENS = {
  // bare は「途中で抜けると入力が無駄になる画面」だけ。ほかはメニューを必ず出す
  welcome: { view: 'page', bare: true, render: renderWelcome },
  type: { view: 'page', render: renderType },
  today: { view: 'page', split: true, render: renderToday },
  pick: { view: 'page', split: true, render: renderPick },
  map: { view: 'map', split: true, render: renderMapSide },
  list: { view: 'map', split: true, render: renderMapSide },
  filter: { view: 'map', split: true, render: renderMapSide },
  shop: { view: 'page', split: true, render: renderDetail },
  visit: { view: 'page', bare: true, render: renderVisit },
  saved: { view: 'page', split: true, render: renderSaved },
  compare: { view: 'page', bare: true, render: renderCompare },
  me: { view: 'page', render: renderMe },
  month: { view: 'page', render: renderMonth },
  post: { view: 'page', render: renderPost },
  news: { view: 'page', render: renderNews },
  rules: { view: 'page', render: renderDoc },
  privacy: { view: 'page', render: renderDoc },
  terms: { view: 'page', render: renderDoc },
  request: { view: 'page', render: renderRequest },
  mypost: { view: 'page', render: renderMyPost },
  match: { view: 'page', split: true, render: renderMatch },
  time: { view: 'page', split: true, render: renderTime },
  decide: { view: 'page', split: true, render: renderDecide },
  share: { view: 'page', split: true, render: renderShared },
  vote: { view: 'page', bare: true, render: renderVote },
  stickers: { view: 'page', render: renderStickers },
};
const MAP_ROUTES = new Set(['map', 'list', 'filter']);

let config = { mapsApiKey: '', mapId: '' };
let configLoaded = false;   // config.json を読み終えるまで、地図は始めない
let booted = false;
let depth = 0;              // このサイトの中で何画面すすんだか（「戻る」ボタン用）
let replacingHash = false;  // location.replace で移ったとき（履歴の数を変えない）
let prevRoute = null;
let mapRequested = false;
let zoomFrom = null;         // ホームで押した絵（広がる動きに使う）
let markersKey = '';
let pinEditOffset = null;
let dialogDraft = {};
let sheet = null;
let lastTabName = 'today';   // 詳細を開いたときに、メニューバーで光らせておくタブ
const TAB_ROUTES = new Set(TABS.flatMap((t) => [t.route, ...(t.also || [])]));
const scrollMemory = {};
let enterTimer = null;

// ---------- ルーティング ----------
function parseRoute(hash) {
  let h = (hash || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch { /* そのまま使う */ }
  const m = /^(shop|visit|news|mypost|share)=(.+)$/.exec(h);
  if (m) return { name: m[1], id: m[2] };
  if (Object.prototype.hasOwnProperty.call(SCREENS, h)) return { name: h };
  return { name: 'today' };
}

function onHashChange() {
  if (replacingHash) {
    replacingHash = false;
    history.replaceState({ kgmDepth: depth }, '');
  } else {
    const d = history.state?.kgmDepth;
    if (typeof d === 'number') depth = d;
    else { depth += 1; history.replaceState({ kgmDepth: depth }, ''); }
  }
  enterRoute(parseRoute(location.hash));
}

/** 履歴を増やさずに移る（シートを引っぱったとき、5問を終えたときなど） */
function replaceRoute(hash) {
  if (location.hash === hash) return;
  replacingHash = true;
  location.replace(hash);
}

function goBack(fallback = '#today') {
  if (depth > 0) history.back();
  else replaceRoute(fallback);
}

/** 画面に入るときの準備（描画の前に1回だけ） */
function enterRoute(route) {
  const st = S.getState();
  const from = prevRoute;
  // スクロール位置を覚えておく
  if (from) scrollMemory[routeKey(from)] = els.page.scrollTop;

  if (route.name === 'shop' && ['today', 'pick'].includes(from?.name)) {
    S.setMeta({ todayOpened: { date: dayKey(), id: route.id } }, { silent: true });
  }
  if (route.name === 'pick' && booted && !st.deck.length) dealAsk(st);
  if (route.name === 'visit') S.startVisit(route.id);
  if (['me', 'stickers', 'vote'].includes(route.name)) loadStickerFonts();
  if (route.name === 'stickers') {
    const have = stickersNow(st).filter((s) => s.have).map((s) => s.id);
    freshStickers = have.filter((id) => !(st.meta.stickersSeen || []).includes(id));
    if (have.length) S.setMeta({ stickersSeen: have, stickersTold: have }, { silent: true });
  }
  // 結果の画面ではボタンを隠さないように、出るときに知らせる
  if (from?.name === 'vote' && vote?.step === 'result') setTimeout(announceStickers, 700);
  if (from?.name === 'vote' && !['vote', 'shop'].includes(route.name)) vote = null;
  if (route.name === 'match' && !['match', 'shop', 'visit', 'vote'].includes(from?.name)) { match = freshMatch(st); delete scrollMemory.match; }
  if (route.name === 'saved' && from?.name !== 'decide') decidePicked = null;
  if (route.name !== 'time') timeUndo = null;
  if (!MAP_ROUTES.has(route.name) && route.name !== 'shop') { relaxUndo = null; unknownOpen = false; }
  if (route.name === 'news') S.openNews(route.id);
  if (route.name === 'filter' && !st.filterDraft) S.openFilterDraft();
  if (route.name !== 'filter' && st.filterDraft) S.dropFilterDraft();
  if (route.name === 'compare' && (!st.compare || st.compare.index >= st.compare.pairs.length)) {
    S.setCompare(st.types.length ? { pairs: makePairs(st.types), index: 0 } : null);
  }
  if (route.name === 'welcome' && from && from.name !== 'welcome' && st.welcome.step >= QUESTIONS.length) {
    S.setWelcome({ step: 0, answers: {} });
  }
  if (st.dialog) S.setDialog(null);
  if (from) hideStaleToast();
  if (from?.name === 'request' && route.name !== 'request') { reqDraft = {}; reqErrors = []; reqDone = false; }
  if (from?.name === 'post' && route.name !== 'post') { postDone = ''; postErrors = []; }
  if (TAB_ROUTES.has(route.name)) lastTabName = route.name;
  prevRoute = route;
  // 押した絵が、そのままお店の画面に広がる
  const zoom = route.name === 'pick' && zoomFrom && document.startViewTransition && !reducedMotion() ? zoomFrom : null;
  zoomFrom = null;
  if (zoom) {
    zoom.classList.add('is-zoom');
    document.startViewTransition(() => S.setRoute(route));
  } else S.setRoute(route);
}

const routeKey = (r) => (r.id ? `${r.name}=${r.id}` : r.name);

// ---------- 計算済みのデータ ----------
function visibleShops(state, values = state.filters) {
  const base = values.savedOnly ? state.shops.filter((s) => state.saved.includes(s.id)) : state.shops;
  const filtered = filterShops(base, FILTER_SECTIONS, values, new Date());
  return sortShops(searchShops(filtered, state.query), state.sort);
}

const shopById = (state, id) => state.shops.find((s) => s.id === id) || null;
const typeOf = (state, code) => state.types.find((t) => t.code === code)
  || (code ? { code, name: code, axes: '', dish: '', catch: '', desc: '' } : null);

function rowItems(state, shops) {
  const now = new Date();
  return shops.map((shop) => ({ shop, info: openInfo(shop, now), arr: arrival(shop, now), serve: serveUnsure(shop, now), saved: state.saved.includes(shop.id) }));
}

function listBody(state, shops) {
  if (state.loadError) return emptyTemplate({ title: STR.map.loadErrorTitle, text: STR.map.loadErrorText });
  if (!state.shops.length) return emptyTemplate({ title: STR.map.noDataTitle, text: STR.map.noDataText });
  if (!shops.length) {
    const relax = relaxOptions(state);
    return emptyTemplate({
      title: relax[0]?.note || STR.map.noneTitle, text: relax.length ? STR.map.relaxTitle : STR.map.noneText,
      actions: relax.length
        ? relax.map((o, i) => ({ action: 'relax', value: o.key, label: o.label, primary: i === 0 }))
        : [{ href: '#filter', label: STR.map.filterButton, primary: true }],
    }) + unknownHtml(state);
  }
  // 閉まっている店は、見出しで分ける（「近い順」なのに順番が飛んで見えないように）
  const rows = rowItems(state, shops);
  const open = rows.filter((x) => x.info.state !== 'closed');
  const closed = rows.filter((x) => x.info.state === 'closed');
  return (open.length ? shopRows(open) : '')
    + (closed.length ? `<h3 class="rows__head">${esc(STR.map.closedHead(closed.length))}</h3>${shopRows(closed)}` : '') + unknownHtml(state);
}

/** 予算を選んだとき：ほかの条件には合うが、値段だけ未確認の店（目安が予算を超える店は入れない）。見たい人だけが開く */
let unknownOpen = false;
function unknownPriceShops(state) {
  const max = budgetMaxOf(state.filters);
  if (!max) return [];
  return visibleShops(state, { ...state.filters, budget: undefined }).filter((s) => priceFit(s, max) === 'unknown' && (s.budget === null || s.budget <= max));
}
function unknownHtml(state) {
  const list = unknownPriceShops(state);
  if (!list.length) return '';
  const button = `<button type="button" class="link rows__more" data-action="toggle-unknown" aria-expanded="${unknownOpen}">${esc(unknownOpen ? STR.map.unknownPriceHide : STR.map.unknownPrice(list.length))}</button>`;
  return unknownOpen ? `<h3 class="rows__head">${esc(STR.map.unknownPriceHead)}</h3>${shopRows(rowItems(state, list))}${button}` : button;
}

/** 0件のとき：条件を1つだけゆるめると、何軒になるか（増えるものだけ、多い順に3つ） */
let relaxUndo = null; // ゆるめる前の条件 { filters, query }
/** 1つだけゆるめた条件。予算と徒歩は、お店が見つかるところまで1段ずつ広げる */
function relaxed(state, key) {
  const f = state.filters;
  if (key !== 'budget' && key !== 'walk') return { values: { ...f, [key]: key === 'mood' ? [] : undefined }, label: STR.map.relax[key] };
  const options = FILTER_SECTIONS.find((x) => x.id === key).options.filter((o) => o.test);
  const steps = [...options.slice(options.findIndex((o) => o.value === f[key]) + 1), { value: undefined, label: '' }];
  const step = steps.find((o) => visibleShops(state, { ...f, [key]: o.value }).length) || steps[steps.length - 1];
  return { values: { ...f, [key]: step.value }, label: (key === 'budget' ? STR.map.relaxBudget : STR.map.relaxWalk)(step.label.replace('〜', '')) };
}
/** あといくら出せば見つかるか（予算のほかの条件は変えない） */
function yenMore(state) {
  const max = budgetMaxOf(state.filters);
  const over = max ? visibleShops(state, { ...state.filters, budget: undefined }).map(payPrice).filter((n) => n !== null && n > max) : [];
  return over.length ? Math.min(...over) - max : 0;
}
function relaxOptions(state) {
  const f = state.filters;
  const keys = ['budget', 'walk', 'openNow', 'with', 'student', 'cashless', 'mood'].filter((k) => (k === 'mood' ? f.mood?.length : f[k] && f[k] !== 'any'));
  const more = yenMore(state);
  const out = keys.map((key) => { const r = relaxed(state, key); return { key, values: r.values, label: r.label, count: visibleShops(state, r.values).length, note: key === 'budget' && more ? STR.map.yenMore(more) : '' }; });
  if (state.query) out.push({ key: 'query', values: f, label: STR.map.relax.query, count: visibleShops({ ...state, query: '' }).length, note: '' });
  // あと少しのお金で見つかるときは、それを先に。ほかは、増える軒数の多い順
  const near = (o) => (o.key === 'budget' && more && more <= 200 ? 1 : 0);
  return out.filter((o) => o.count).sort((a, b) => near(b) - near(a) || b.count - a.count).slice(0, 3)
    .map((o) => ({ ...o, label: STR.map.relaxCount(o.label, o.count) }));
}

// ---------- 画面ごとの描画（HTML の文字列を返す） ----------
function renderWelcome(state) {
  const { step, answers } = state.welcome;
  if (step >= QUESTIONS.length) {
    const type = typeOf(state, state.profile?.code);
    if (!type) return emptyTemplate({ title: STR.me.noTypeTitle, text: STR.me.noTypeText });
    return typeResultTemplate({ type, fromWelcome: true });
  }
  const q = QUESTIONS[step];
  return questionTemplate({ step, total: QUESTIONS.length, question: q, answer: answers[q.id] });
}

function renderType(state) {
  const type = typeOf(state, state.profile?.code);
  if (!type) return noTypeEmpty();
  return typeResultTemplate({ type, fromWelcome: false });
}

function noTypeEmpty() {
  return `<div class="page">${emptyTemplate({
    title: STR.me.noTypeTitle, text: STR.me.noTypeText,
    actions: [{ action: 'redo-welcome', label: STR.me.start, primary: true }],
  })}</div>`;
}

/** 質問の答えに合うお店を、おすすめの順に並べる */
function askRanking(state) {
  return rankShops(askFilter(state.shops, state.ask), {
    ...rankContext(state), confirmed: { solo: (s) => s.solo === true, many: (s) => s.party === true }[state.ask.with],
  });
}
/** おすすめの順番に使う、いつもの好みと記録 */
function rankContext(state) {
  const since = Date.now() - 3 * 86400000;
  return {
    now: new Date(), profile: state.profile, prefs: state.prefs, lastRating: lastRatings(state.visits), yesterdayId: state.meta.yesterdayId,
    recentStyles: state.visits.filter((v) => v.at > since).map((v) => shopById(state, v.shopId)?.style).filter((x) => x && x !== 'その他'),
  };
}
/** 最初の3軒に、いちばん合う店・近い店・安い店を並べる */
const withSpotlight = (state, ranked) => spotlight(ranked, { now: new Date(), lastRating: lastRatings(state.visits) });

/** ホームの答えから、1軒ずつの画面に出す順番を決める */
function dealAsk(st) {
  const ids = withSpotlight(st, askRanking(st)).map((s) => s.id);
  // きょう最初に出したお店を覚えて、あしたは少し下げる（毎日同じにならないように）
  const today = dayKey();
  if (ids.length && st.meta.daily?.date !== today) S.setMeta({ daily: { date: today, id: ids[0] }, yesterdayId: st.meta.daily?.id || '' }, { silent: true });
  openDeck(ids);
}

function renderToday(state) {
  return askTemplate({ withs: WITH, foods: FOODS, answers: state.ask, visitShop: state.visitPrompt ? shopById(state, state.visitPrompt) : null, unread: S.unreadNews().length });
}

function renderNews(state) {
  if (!booted) return '<p class="boot"></p>';
  const items = state.news.map((n) => ({ ...n, isNew: state.newsNew.includes(n.id) }));
  // PC では、一覧を左に出したまま、右に記事を開く（はじめは一番新しい記事）
  const id = state.route.id || (isWide() ? items[0]?.id : '');
  if (!id) return newsTemplate({ items });
  const i = items.findIndex((n) => n.id === id);
  const bodyHtml = i < 0
    ? `<div class="page">${emptyTemplate({ title: STR.news.notFound, actions: [{ href: '#news', label: STR.news.title, primary: true }] })}</div>`
    : newsDetailTemplate({ item: items[i], next: items[i + 1] || null });
  return isWide() ? newsDeskTemplate({ items, current: id, bodyHtml }) : bodyHtml;
}

/** 投稿ガイドライン・プライバシーポリシー・利用規約 */
function renderDoc(state) {
  const name = state.route.name;
  return isWide() ? newsDeskTemplate({ items: state.news.map((n) => ({ ...n, isNew: false })), current: name, bodyHtml: docTemplate(name) }) : docTemplate(name);
}

/** 削除・異議申し立てのフォーム。書いた内容は、端末にも残さない（画面を離れたら消える） */
let reqDraft = {};
let reqErrors = [];
let reqDone = false;
function renderRequest(state) {
  const bodyHtml = requestTemplate({
    draft: reqDraft, errors: reqErrors, done: reqDone, canShare: !!navigator.share, known: state.posts.map((p) => p.key),
    posts: sortedPosts(state).slice(0, 6).map((p) => ({ id: p.id, label: p.item })),
  });
  return isWide() ? newsDeskTemplate({ items: state.news.map((n) => ({ ...n, isNew: false })), current: 'request', bodyHtml }) : bodyHtml;
}

const sortedPosts = (state) => [...state.posts].sort((a, b) => b.at - a.at);
const shopOfPost = (state, id) => state.shops.find((s) => s.mine?.some((p) => p.id === id));

function renderMyPost(state) {
  const post = state.posts.find((p) => p.id === state.route.id);
  if (!post) return booted ? `<div class="page">${emptyTemplate({ title: STR.mypost.notFound, actions: [{ href: '#me', label: STR.tabs.me, primary: true }] })}</div>` : '<p class="boot"></p>';
  const shop = shopOfPost(state, post.id);
  return myPostTemplate({ post, shopHref: shop ? `#shop=${encodeURIComponent(shop.id)}` : '' });
}

function renderPick(state) {
  const { food, with: w } = state.ask;
  // 順番は入った時に決めたまま（見ている途中で並びが変わらないように）
  const all = state.deck.map((id) => shopById(state, id)).filter(Boolean);
  const shops = all.slice(0, deckShown);
  const now = new Date();
  const why = reasonsFor(all, { now, company: w || '', profile: state.profile, lastRating: lastRatings(state.visits), visited: new Set(state.visits.map((v) => v.shopId)) });
  const emptyHtml = !booted ? '' : state.loadError
    ? emptyTemplate({ title: STR.map.loadErrorTitle, text: STR.map.loadErrorText })
    : emptyTemplate({
      dish: food || 'plate', title: STR.pick.noneTitle, text: STR.pick.noneText,
      actions: [{ href: '#post', label: STR.pick.noneAction, primary: true }, { action: 'back', label: STR.pick.noneOther }],
    });
  return pickTemplate({
    items: rowItems(state, shops).map((x) => ({ ...x, routeUrl: MapApi.directionsUrl(x.shop), why: deckNote?.id === x.shop.id ? [deckNote.text, ...(why.get(x.shop.id) || [])].slice(0, 2) : why.get(x.shop.id) || [], plan: planOf(x.shop, now, !!state.here) })),
    rest: all.length - shops.length,
    fromHere: !!state.here,
    label: deckLabel || STR.pick.label(FOODS.find((f) => f.value === food)?.label, WITH.find((o) => o.value === w)?.label),
    emptyHtml,
    first: !state.meta.swiped,
    canShuffle: !!deckLabel || !food,
    wishes: deckAgain && all.length > 1,
  });
}
/** 空き時間から来たとき：大学に戻る時刻と、次の授業までの分 */
function planOf(shop, now, here) {
  if (!deckPlan) return null;
  const b = timeBack(shop, deckPlan, now);
  return { roomy: b.roomy, label: b.roomy ? STR.time.roomy : STR.time.tight, back: STR.time.back(b.at, here), rest: STR.time.rest(b.rest, deckPlan.spare) };
}

function renderMapSide(state) {
  // スマホではシートに、PC では左の一覧に出す
  const shops = visibleShops(state);
  return `<div class="page page--list">
    ${listSheetTemplate({ count: shops.length, sort: state.sort, bodyHtml: listBody(state, shops), fromHere: !!state.here, canUndo: !!relaxUndo })}
  </div>`;
}

function renderSheet(state) {
  const shops = visibleShops(state);
  const route = state.route.name;
  const selected = state.selectedId && shops.find((s) => s.id === state.selectedId);
  if (route === 'map' && sheet?.state !== 'full') {
    if (selected) {
      return selectedTemplate({ ...rowItems(state, [selected])[0], fromHere: !!state.here });
    }
    const now = new Date();
    return peekTemplate({
      only: shops.length === 1 ? shops[0] : null, relax: shops.length ? null : relaxOptions(state)[0] || null, canUndo: !!relaxUndo,
      total: state.shops.length,
      count: shops.length,
      open: shops.filter((s) => openState(s, now) === 'open').length,
    });
  }
  return listSheetTemplate({ count: shops.length, sort: state.sort, bodyHtml: listBody(state, shops), fromHere: !!state.here, canUndo: !!relaxUndo });
}

function renderDetail(state) {
  const shop = shopById(state, state.route.id);
  if (!shop) {
    if (!state.shops.length && !state.loadError && !booted) return '<p class="boot">…</p>';
    return `<div class="page">${emptyTemplate({
      title: STR.detail.notFoundTitle, text: STR.detail.notFoundText,
      actions: [{ href: '#map', label: STR.detail.toMap, primary: true }],
    })}</div>`;
  }
  return detailTemplate({
    ...rowItems(state, [shop])[0],
    showMap: !isWide() && !!config.mapsApiKey && state.mapStatus !== 'unavailable',
    mapsUrl: MapApi.mapsSearchUrl(shop),
    routeUrl: MapApi.directionsUrl(shop),
    fromHere: !!state.here,
    checkedAt: shop.checkedAt ? STR.checkedAt(shop.checkedAt) : '',
  });
}

function renderVisit(state) {
  const shop = shopById(state, state.route.id);
  if (!shop || !state.visitDraft) {
    if (!booted) return '<p class="boot">…</p>';
    return `<div class="page">${emptyTemplate({
      title: STR.visit.notFound, text: STR.detail.notFoundText,
      actions: [{ href: '#map', label: STR.detail.toMap, primary: true }],
    })}</div>`;
  }
  return visitTemplate({ shop, draft: state.visitDraft });
}

/** 1軒ずつの画面に出すお店を決める。label は右上の文字、plan は空き時間の内訳 */
let deckLabel = '';
let deckPlan = null;
let deckShown = Infinity;  // はじめに出す軒数。残りは「ほかの○軒も見る」で出す
let deckAgain = false;     // 「もう一回」を押したか（押したら、次の選び方を出す）
let deckNote = null;       // 「さっきより○円安い」など { id, text }
let deckSeen = new Set();
const DECK_FIRST = 3;
function openDeck(ids, { label = '', plan = null, first = DECK_FIRST } = {}) {
  S.setDeck(ids);
  deckLabel = label;
  deckPlan = plan;
  deckShown = first;
  deckAgain = false;
  deckNote = null;
  deckSeen = new Set(ids.slice(0, 1));
  delete scrollMemory.pick;
}

// ---------- 4問で3軒を比べる ----------
/** ホームで人数を選んでいたら、1問目は聞かない（上の「ひとり・変更」から変えられる） */
function freshMatch(state) {
  const w = state.ask.with;
  return w ? { step: 1, answers: { company: w }, page: 0, extra: false, carried: true } : { step: 0, answers: {}, page: 0, extra: false, carried: false };
}
let match = freshMatch({ ask: {} });
let matchCache = { key: '', list: { main: [], rest: [] } };
/** 答えに合う順の全部。画面を描き直しても順番が変わらないように、答えが同じ間は、10分ごとにだけ作り直す */
function matchAll(state) {
  const now = new Date();
  const key = JSON.stringify([match.answers, dayKey(now), Math.floor(now.getTime() / 600000), state.shops.length, !!state.here, state.visits.length]);
  if (matchCache.key !== key) matchCache = { key, list: matchShops(state.shops, match.answers, { now, day: dayKey(now), lastRating: lastRatings(state.visits) }) };
  return matchCache.list;
}
const matchDone = () => match.step >= QUESTIONS_TODAY.length;
const matchList = (state) => matchAll(state)[match.extra ? 'rest' : 'main'];
const matchNow = (state) => (matchDone() ? matchList(state).slice(match.page * MATCH_SIZE, (match.page + 1) * MATCH_SIZE) : []);
function renderMatch(state) {
  if (!matchDone()) {
    const question = QUESTIONS_TODAY[match.step];
    return matchQuestionTemplate({ step: match.step, total: QUESTIONS_TODAY.length, question, answer: match.answers[question.id], carried: match.carried && match.step === 1 ? STR.ask.with[match.answers.company] : '' });
  }
  if (!state.shops.length) return booted ? `<div class="page">${emptyTemplate({ title: STR.map.noDataTitle, text: STR.map.noDataText })}</div>` : '<p class="boot"></p>';
  const picked = matchNow(state);
  const rows = rowItems(state, picked.map((x) => x.shop));
  const cmp = compareShops(picked, { now: new Date(), answers: match.answers });
  const list = matchAll(state);
  return matchResultTemplate({
    items: rows.map((x, i) => ({ ...x, ...cmp.each[i] })),
    common: cmp, all: list.main.length, rest: list.rest.length, extra: match.extra, company: match.answers.company,
    labels: QUESTIONS_TODAY.map((q) => q.options.find((o) => o.value === match.answers[q.id])?.label || ''),
    more: (match.page + 1) * MATCH_SIZE < Math.min(MATCH_SIZE * 4, matchList(state).length),
  });
}
function showMatch() {
  render(S.getState());
  els.page.scrollTop = 0;
  requestAnimationFrame(() => document.getElementById('match-q')?.focus({ preventScroll: true }));
}

// ---------- 空き時間から探す ----------
const timeSet = (state) => cleanTime(state.meta.time);
let timeUndo = null; // 「○分あれば」を押す前の条件
function setTime(patch) { timeUndo = null; S.setMeta({ time: { ...timeSet(S.getState()), ...patch } }); }
/** 間に合うお店を、おすすめの順に */
function timeRanking(state) {
  return withSpotlight(state, rankShops(timeShops(state.shops, timeSet(state)), rankContext(state)));
}
function renderTime(state) {
  const t = timeSet(state);
  const count = timeShops(state.shops, t).length;
  return timeTemplate({ t, count, walk: t.free - t.wait - t.eat - t.spare, rescue: count ? [] : timeRescue(state.shops, t), canUndo: !!timeUndo });
}

// ---------- 友達と決める ----------
const DECIDE_MAX = 5;
let decidePicked = null;  // えらんだ候補の id。null のときは、保存の新しい順に3つ
let vote = null;          // { step, ids, people, turn, votes, winner, tie }
const pickedIds = (state) => (decidePicked || [...state.saved].reverse().slice(0, 3)).filter((id) => shopById(state, id));
const itemsOf = (state, ids) => rowItems(state, ids.map((id) => shopById(state, id)).filter(Boolean));
const sharedIds = (state) => [...new Set(String(state.route.id || '').split(','))].filter((id) => shopById(state, id)).slice(0, DECIDE_MAX);
function renderDecide(state) {
  if (!state.saved.some((id) => shopById(state, id))) return `<div class="page">${emptyTemplate({ dish: 'don', title: STR.saved.wantEmptyTitle, text: STR.saved.wantEmptyText, actions: [{ href: '#today', label: STR.saved.findNearby, primary: true }] })}</div>`;
  return decideTemplate({ items: itemsOf(state, [...state.saved].reverse()), picked: pickedIds(state), max: DECIDE_MAX, auto: !decidePicked });
}
function renderShared(state) {
  const ids = sharedIds(state);
  if (!ids.length) return booted ? `<div class="page">${emptyTemplate({ title: STR.decide.sharedNone, actions: [{ href: '#today', label: STR.saved.findNearby, primary: true }] })}</div>` : '<p class="boot"></p>';
  return sharedTemplate({ items: itemsOf(state, ids), saved: ids.every((id) => state.saved.includes(id)) });
}
function renderVote(state) {
  if (!vote) return `<div class="page">${emptyTemplate({ dish: 'don', title: STR.decide.title, actions: [{ href: '#decide', label: STR.decide.title, primary: true }] })}</div>`;
  const win = vote.winner && shopById(state, vote.winner);
  return voteTemplate({ vote, items: itemsOf(state, vote.ids), routeUrl: win ? MapApi.directionsUrl(win) : '' });
}
function startVote(ids) { vote = { step: 'people', ids, people: 3, turn: 0, votes: {}, winner: '', tie: false }; location.hash = '#vote'; }
function finishVote() {
  const top = Math.max(...vote.ids.map((id) => vote.votes[id] || 0));
  const best = vote.ids.filter((id) => (vote.votes[id] || 0) === top);
  vote = { ...vote, step: 'result', tie: best.length > 1, winner: best[Math.floor(Math.random() * best.length)] };
  S.setMeta({ votes: (S.getState().meta.votes || 0) + 1 }, { silent: true });
}

// ---------- ステッカー ----------
const campusShops = (state) => state.shops.map((s) => ({ ...s, campusMin: walkMinutes(distanceMeters(CAMPUS, s)) }));
function stickersNow(state) {
  const shops = campusShops(state);
  return stickerState({ visits: state.visits, shops, saved: state.saved, posts: state.posts, meta: state.meta });
}
/** 新しくもらえたステッカーがあれば知らせる */
function announceStickers() {
  const state = S.getState();
  const seen = state.meta.stickersTold || [];
  const got = stickersNow(state).filter((s) => s.have && !seen.includes(s.id));
  if (!got.length) return;
  S.setMeta({ stickersTold: [...seen, ...got.map((s) => s.id)] }, { silent: true });
  showToast(STR.stickers.toast(got[got.length - 1].name), { check: true, action: { action: 'open-stickers', label: STR.stickers.see } });
}
let freshStickers = [];
function renderStickers(state) { return stickerBookTemplate({ list: stickersNow(state), rate: conquest(state.visits, state.shops), fresh: freshStickers }); }
function progressOf(state) {
  const shopVisits = [...state.visits].sort((a, b) => b.at - a.at).map((visit) => ({ visit, shop: shopById(state, visit.shopId) })).filter((x) => x.shop);
  const recent = shopVisits.filter((x, i) => shopVisits.findIndex((y) => y.shop.id === x.shop.id) === i).slice(0, 3);
  const count = {};
  shopVisits.forEach(({ shop }) => { if (shop.style) count[shop.style] = (count[shop.style] || 0) + 1; });
  const top = Object.entries(count).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  return { list: stickersNow(state), top: STR.month.styleValue[top] || top, recent };
}

/** 保存の一覧（並べ替えと、営業中のしぼりこみ） */
function savedShops(state, ids) {
  let shops = ids.map((id) => shopById(state, id)).filter(Boolean);
  const few = state.saved.length < 3; // 並べ替えのボタンが出ない軒数では、前の設定を使わない
  const sort = few ? 'added' : state.meta.savedSort || 'added';
  shops = sort === 'added' ? shops.reverse() : sortShops(shops, sort);
  return state.meta.savedOpen && !few ? shops.filter((s) => openState(s, new Date()) === 'open') : shops;
}

function renderSaved(state) {
  const Sv = STR.saved;
  const tab = state.savedTab;
  const list = state.lists.find((l) => l.id === state.savedList);
  const ids = list ? list.shopIds : state.saved;
  const shops = savedShops(state, ids);
  const visits = [...state.visits].sort((a, b) => b.at - a.at).map((visit) => ({ visit, shop: shopById(state, visit.shopId) }));
  let emptyHtml = '';
  if (tab === 'want' && !shops.length) {
    emptyHtml = ids.length && state.meta.savedOpen ? emptyTemplate({ title: Sv.openNone, text: Sv.openNoneText })
      : list
      ? emptyTemplate({ title: Sv.listEmptyTitle, text: Sv.listEmptyText })
      : emptyTemplate({ dish: 'don', title: Sv.wantEmptyTitle, text: Sv.wantEmptyText, actions: [{ href: '#today', label: Sv.findNearby, primary: true }] });
  }
  if (tab === 'went' && !visits.length) {
    emptyHtml = emptyTemplate({
      dish: 'men', title: Sv.wentEmptyTitle, text: Sv.wentEmptyText,
      actions: [{ href: '#today', label: Sv.findNearby, primary: true }, { action: 'pick-shop', label: Sv.addPast }],
    });
  }
  return savedTemplate({
    tab,
    wantCount: state.saved.length,
    wentCount: state.visits.length,
    lists: state.lists,
    currentList: state.savedList,
    items: rowItems(state, shops),
    visits,
    emptyHtml,
    warning: state.storageOk ? '' : STR.common.storageError,
    sort: state.meta.savedSort || 'added',
    openOnly: !!state.meta.savedOpen,
  });
}

function renderCompare(state) {
  const c = state.compare;
  if (!c || !c.pairs.length) {
    return `<div class="page">${emptyTemplate({ title: STR.me.noTypeTitle, text: STR.map.loadErrorText, actions: [{ href: '#me', label: STR.common.back, primary: true }] })}</div>`;
  }
  const i = Math.min(c.index, c.pairs.length - 1);
  return compareTemplate({ pair: c.pairs[i], index: i, total: c.pairs.length });
}

function renderMe(state) {
  const type = typeOf(state, state.profile?.code);
  const max = state.profile?.budgetMax;
  return meTemplate({
    type,
    stats: meStats(state.visits, state.saved),
    balance: balance(state.profile, state.prefs),
    month: jst().m,
    budgetText: STR.me.budgetValue[max ?? 'any'] || STR.yen(max),
    changed: typeMayHaveChanged(state.profile, state.prefs),
    posts: sortedPosts(state),
    progress: progressOf(state),
    warning: state.storageOk ? '' : STR.common.storageError,
  });
}

function renderMonth(state) {
  const now = new Date();
  const summary = monthSummary(state.visits, state.shops, now);
  const t = jst(now);
  if (!summary) {
    return `<div class="page">${emptyTemplate({
      title: STR.month.emptyTitle, text: STR.month.emptyText,
      actions: [{ href: '#today', label: STR.month.toToday, primary: true }],
    })}</div>`;
  }
  return monthTemplate({ m: t.m, summary, dishes: monthDishes(state, now) });
}

/** その月に食べたお皿の絵（新しい順） */
function monthDishes(state, now) {
  return visitsInMonth(state.visits, now).sort((a, b) => b.at - a.at).map((v) => dishOf(shopById(state, v.shopId)));
}

function renderPost(state) {
  const done = postDone && state.posts.find((p) => p.id === postDone);
  if (done) {
    const shop = state.shops.find((s) => s.mine?.some((p) => p.id === done.id));
    return postDoneTemplate({ post: done, shopHref: shop ? `#shop=${encodeURIComponent(shop.id)}` : '', json: entryJson(done) });
  }
  return postTemplate({
    draft: state.postDraft, shop: shopById(state, state.postDraft.shopId), photo: state.photo, photoBusy,
    suggest: postSuggest, errors: postErrors, posts: [...state.posts].sort((a, b) => b.at - a.at),
  });
}

// ---------- 描画 ----------
/** 中身が変わったときだけ描き直す。押していたボタンや入力欄のフォーカスは戻す */
function setHtml(el, html) {
  if (el.__html === html) return false;
  const active = document.activeElement;
  const key = active && el.contains(active) ? focusKey(active) : '';
  el.innerHTML = html;
  el.__html = html;
  if (key) {
    const again = el.querySelector(key);
    if (again) again.focus({ preventScroll: true });
  }
  return true;
}

function focusKey(node) {
  if (node.id) return `#${CSS.escape(node.id)}`;
  const attrs = ['data-action', 'data-value', 'data-field', 'data-section', 'data-id', 'data-tab', 'data-row', 'data-chip', 'data-code', 'data-dir', 'href'];
  const sel = attrs.filter((a) => node.hasAttribute(a)).map((a) => `[${a}="${CSS.escape(node.getAttribute(a))}"]`).join('');
  return sel ? `${node.tagName.toLowerCase()}${sel}` : '';
}

function render(state, changed) {
  const route = state.route;
  const screen = SCREENS[route.name] || SCREENS.today;
  const wide = isWide();
  const app = els.app;

  app.dataset.route = route.name;
  app.dataset.view = screen.view;
  app.dataset.split = screen.split ? '1' : '0';
  app.dataset.chrome = screen.bare ? 'bare' : 'tab';
  if (MAP_ROUTES.has(route.name)) els.mapview.dataset.maproute = '1';
  else delete els.mapview.dataset.maproute;

  const current = ['shop', 'visit', 'news', 'rules', 'privacy', 'terms', 'request', 'mypost', 'match', 'time', 'decide', 'share', 'vote', 'stickers'].includes(route.name) ? lastTabName : route.name;
  setHtml(els.tabbar, tabbarTemplate({ tabs: TABS, current, label: STR.tabs.navLabel, brand: STR.siteName }));

  // ページ（スマホで地図の画面のときは描かない。PC では左の一覧として描く）
  const showPage = screen.view === 'page' || (wide && screen.split);
  if (showPage) {
    const changedPage = setHtml(els.page, screen.render(state));
    if (changed === 'route' && changedPage) {
      els.page.scrollTop = scrollMemory[routeKey(route)] || 0;
      // 画面に入ったときの1回だけの動き（ベルが鳴る など）
      els.page.classList.add('is-enter');
      clearTimeout(enterTimer);
      enterTimer = setTimeout(() => els.page.classList.remove('is-enter'), 1000);
    }
  }

  if (route.name === 'pick') updatePickCount();
  renderMapPane(state, screen, wide);
  renderOverlay(state);
  renderDialog(state);
  updateTitle(state);
}


function updateTitle(state) {
  const r = state.route.name;
  const shop = (r === 'shop' || r === 'visit') ? shopById(state, state.route.id) : null;
  const tab = TABS.find((t) => t.route === r);
  const part = shop ? shop.name : tab ? tab.label : '';
  document.title = part ? `${part}｜${STR.siteNameLong}` : STR.siteNameLong;
}

// ---------- 地図の部分 ----------
function needsMap(state, screen, wide) {
  if (screen.view === 'map') return true;
  if (wide && screen.split) return true;
  return state.route.name === 'shop' && !!config.mapsApiKey;
}

function renderMapPane(state, screen, wide) {
  const route = state.route.name;
  // 検索の段は1回だけ描く（入力中の文字を消さないため）。件数の丸とチップだけ描き直す
  if (!els.mapBar.__done) { els.mapBar.innerHTML = topbarTemplate(); els.mapBar.__done = true; }
  setHtml($('filter-badge'), badgeTemplate(countActive(state.filters)));
  setHtml(els.mapChips, quickChipsTemplate({ chips: wide ? QUICK_CHIPS : QUICK_CHIPS_PHONE.filter((c) => !c.onlyWhenOn || quickChipOn(c, state.filters)), isOn: (c) => quickChipOn(c, state.filters) }));
  setHtml(els.mapControls, state.mapStatus === 'unavailable' ? '' : controlsTemplate({ rings: state.meta.rings !== false }));

  // 地図が使えないときは、地図の面に代わりの表示
  els.mapview.dataset.map = state.mapStatus;
  if (state.mapStatus === 'unavailable') {
    setHtml(els.mapStatus, fallbackTemplate({ reason: state.mapReason, areaUrl: MapApi.mapsSearchUrl(CAMPUS) }));
  } else if (state.mapStatus === 'loading') {
    setHtml(els.mapStatus, loadingTemplate());
  } else setHtml(els.mapStatus, '');

  // シート（スマホだけ）
  if (!wide) {
    if (!sheet) {
      sheet = createSheet(els.sheet, { onSettle: onSheetSettle });
    }
    if (screen.view === 'map') {
      if (route === 'map') sheet.set('peek');
      else if (route === 'list' && sheet.state === 'peek') sheet.set('half');
      els.mapview.dataset.sheet = sheet.state;
    }
    setHtml(els.sheetBody, renderSheet(state));
    // ピンを選んでいる間は、カードが全部見える高さまでシートを上げる
    // 0軒のとき・条件をゆるめたあとは、ボタンの段の分だけ上げる
    const card = route !== 'map' ? '0' : els.sheetBody.querySelector('.spot') ? '1' : els.sheetBody.querySelector('.peek--none, .peek--two') ? '2' : '0';
    if ((els.mapview.dataset.card || '0') !== card) { els.mapview.dataset.card = card; sheet.refresh(); }
  }

  if (configLoaded && needsMap(state, screen, wide)) ensureMap();
  placeMap(state, wide);
}

function onSheetSettle(next) {
  els.mapview.dataset.sheet = next;
  const route = S.getState().route.name;
  if (next === 'peek' && route === 'list') replaceRoute('#map');
  else if (next !== 'peek' && route === 'map') { S.selectShop(null); replaceRoute('#list'); }
  else setHtml(els.sheetBody, renderSheet(S.getState()));
}

async function ensureMap() {
  if (mapRequested) return;
  mapRequested = true;
  if (!config.mapsApiKey) { mapFailed('nokey'); return; }
  S.setMapStatus('loading');
  try {
    const el = await MapApi.initMap({
      apiKey: config.mapsApiKey,
      mapId: config.mapId,
      center: CAMPUS,
      campusLabel: STR.campusPinLabel,
      clusterLabel: STR.map.cluster,
      wide: isWide(),
      pinEdit: PIN_EDIT,
      onPinClick: onPinClick,
      onMapClick: () => S.selectShop(null),
      onFailure: mapFailed,
      onCampusMove: () => renderPinEdit(),
      rings: [5, 10].map((min) => ({ meters: walkRadius(min), label: STR.map.ring(min) })),
    });
    els.mapStage.append(el);
    if (S.getState().mapStatus !== 'unavailable') S.setMapStatus('ready');
    markersKey = '';
    placeMap(S.getState(), isWide());
    if (PIN_EDIT) renderPinEdit();
  } catch (err) {
    console.warn(err);
    mapFailed(err.reason || 'loadfail');
  }
}
/** 地図が出せないとき：条件はそのままで、一覧を開いておく（スマホ） */
function mapFailed(reason) {
  S.setMapStatus('unavailable', reason);
  if (!isWide() && S.getState().route.name === 'map') replaceRoute('#list');
}
/** 地図の上で、そのお店を選んだ状態にする。下のカードに名前と徒歩が出る */
function showOnMap(id) {
  const shop = shopById(S.getState(), id);
  if (!shop) return;
  if (!MapApi.isReady()) { location.hash = `#shop=${encodeURIComponent(id)}`; return; }
  S.selectShop(id);
  MapApi.focus(shop, 17, isWide() ? 0 : (cardHeight() - $('map-top').offsetHeight) / 2);
}
/** 検索を確定したとき：見つかった店が、地図の外にあっても見えるようにする */
function showFound() {
  const st = S.getState();
  if (!st.query || !MAP_ROUTES.has(st.route.name)) return;
  const shops = visibleShops(st);
  if (shops.length === 1 && st.route.name === 'map') showOnMap(shops[0].id);
  else if (shops.length && shops.length <= 12) MapApi.fit(shops, isWide() ? 0 : cardHeight());
}

function onPinClick(id) {
  const st = S.getState();
  if (isWide() || st.selectedId === id || st.route.name === 'shop') {
    location.hash = `#shop=${encodeURIComponent(id)}`;
    return;
  }
  S.selectShop(id);
  const shop = shopById(st, id);
  // 上の検索と、下から出るカードのあいだの、まん中に置く
  if (shop) MapApi.focus(shop, undefined, (cardHeight() - $('map-top').offsetHeight) / 2);
}

const cardHeight = () => parseFloat(getComputedStyle(els.sheet).getPropertyValue('--sheet-peek')) || 0;

function pinOf(shop) {
  const now = new Date();
  const closed = openState(shop, now) === 'closed';
  const price = shopPrice(shop);
  return {
    label: (price === null ? shop.name : payPrice(shop) !== null ? payText(shop.picks[0]) : STR.detail.budgetText(price)),
    iconName: dishOf(shop),
    closed,
  };
}

/** 地図を今の画面の場所に動かし、出すピンを決める */
function placeMap(state, wide) {
  if (!MapApi.isReady()) return;
  const route = state.route.name;
  const key = `${state.shops.map((s) => s.id).join()}:${new Date().getHours()}`;
  if (key !== markersKey) { MapApi.setMarkers(state.shops, pinOf); markersKey = key; }

  if (route === 'shop' && !wide) {
    const slot = els.page.querySelector('[data-map-slot]');
    if (slot) MapApi.attachTo(slot);
  } else {
    MapApi.attachTo(els.mapStage);
  }

  MapApi.setRings(wide || state.meta.rings !== false);

  let ids;
  if (MAP_ROUTES.has(route)) ids = [...visibleShops(state), ...(unknownOpen ? unknownPriceShops(state) : [])].map((s) => s.id);
  else if (route === 'saved') ids = savedShops(state, state.saved).map((s) => s.id);
  else if (route === 'match' && matchDone()) ids = matchNow(state).map((x) => x.shop.id);
  else if (route === 'time') ids = timeShops(state.shops, timeSet(state)).map((s) => s.id);
  else if (route === 'decide') ids = pickedIds(state);
  else if (route === 'share') ids = sharedIds(state);
  else if (route === 'pick' && deckLabel) ids = state.deck; // 空き時間・抽選・ステッカーから来たときは、その候補だけ
  else ids = state.shops.map((s) => s.id);
  MapApi.showOnly(ids);

  if (route === 'shop') {
    const shop = shopById(state, state.route.id);
    MapApi.setActive(shop?.id || null);
    if (shop && state.__focused !== shop.id) { MapApi.focus(shop, 17); state.__focused = shop.id; }
  } else {
    MapApi.setActive(state.selectedId);
    state.__focused = null;
  }
}

function renderPinEdit() {
  if (!PIN_EDIT) return;
  pinEditOffset ||= { ...MapApi.campusOffsetDefault() };
  els.pinedit.innerHTML = pineditTemplate({ pin: MapApi.campusPosition(), offset: pinEditOffset });
}

// ---------- 重ねる画面（しぼりこみ・ダイアログ） ----------
function renderOverlay(state) {
  if (state.route.name !== 'filter' || !state.filterDraft) { setHtml(els.overlay, ''); els.overlay.hidden = true; return; }
  els.overlay.hidden = false;
  const count = visibleShops(state, state.filterDraft).length;
  const html = `<div class="overlay__scrim" data-action="close-filter"></div>
    ${filterSheetTemplate({ sections: FILTER_SECTIONS, values: state.filterDraft, count })}`;
  const first = !els.overlay.__html;
  // 開いたときだけ下から出す。条件を押して描き直すときは動かさず、スクロール位置も保つ
  els.overlay.classList.toggle('no-enter', !first);
  const scroll = els.overlay.querySelector('.fsheet__body')?.scrollTop || 0;
  setHtml(els.overlay, html);
  const body = els.overlay.querySelector('.fsheet__body');
  if (body && !first) body.scrollTop = scroll;
  if (first) els.overlay.querySelector('.fsheet__title')?.closest('.fsheet')?.querySelector('button')?.focus({ preventScroll: true });
}

function renderDialog(state) {
  const d = state.dialog;
  if (!d) { setHtml(els.dialog, ''); els.dialog.hidden = true; return; }
  els.dialog.hidden = false;
  let html = '';
  if (d.type === 'newList') html = newListDialog({ name: dialogDraft.name || '', group: d.group });
  if (d.type === 'pickList') html = pickListDialog({ lists: state.lists, shopId: d.shopId });
  if (d.type === 'pickShop') html = pickShopDialog({ query: dialogDraft.q || '', shops: pickShopResults(state, dialogDraft.q) });
  if (d.type === 'budget') html = budgetDialog({ value: state.profile?.budgetMax ?? null });
  if (d.type === 'reset') html = resetDialog();
  if (d.type === 'sticker') { const s = STICKERS.find((x) => x.id === d.id); if (s) { const o = stickerOrigin(s.id, { visits: state.visits, shops: campusShops(state), posts: state.posts, meta: state.meta }); html = stickerDialog({ ...s, artHtml: stickerArt(s.id), got: o ? STR.stickers.got(new Date(o.at), o.name) : '' }); } }
  if (d.type === 'fillList') { const l = state.lists.find((x) => x.id === d.id); if (l) html = fillListDialog({ list: l, shops: [...state.saved].reverse().map((id) => shopById(state, id)).filter(Boolean) }); }
  if (d.type === 'photo') {
    const shop = shopById(state, d.shopId);
    const p = shop?.myPhoto ? { image: shop.myPhoto, item: shop.mine[0].item } : shop?.picks.find((x) => x.image);
    if (p) html = photoDialog({ ...p, creditHtml: creditHtml(shop) });
  }
  const first = els.dialog.dataset.type !== d.type;
  els.dialog.dataset.type = d.type;
  els.dialog.classList.toggle('no-enter', !first);
  const scroll = els.dialog.querySelector('.dialog')?.scrollTop || 0;
  setHtml(els.dialog, html);
  if (!first && els.dialog.querySelector('.dialog')) els.dialog.querySelector('.dialog').scrollTop = scroll;
  if (first) (els.dialog.querySelector('input') || els.dialog.querySelector('.dialog button'))?.focus({ preventScroll: true });
}

function pickShopResults(state, q) {
  return searchShops(state.shops, q || '').slice(0, 30);
}

function openDialog(d) {
  dialogDraft = {};
  delete els.dialog.dataset.type;
  S.setDialog(d);
}

function closeDialog() {
  dialogDraft = {};
  delete els.dialog.dataset.type;
  S.setDialog(null);
}

// ---------- 小さな道具 ----------
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function toggleArr(arr, v) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

// ---------- 操作 ----------
const handlers = {
  back: () => goBack(),

  // 保存・リスト
  // 結果は、押したしおりの色と文字で返す（通知で値段や営業時間を隠さない）。保存の画面で外したときだけ、元に戻すを出す
  'toggle-save': ({ id }) => {
    const { saved, lists, route } = S.getState();
    const nowSaved = S.toggleSaved(id);
    if (!S.getState().storageOk) { showToast(STR.common.storageError); return; }
    if (nowSaved) bounce(id);
    say(nowSaved ? STR.detail.savedToast : STR.detail.unsavedToast);
    if (nowSaved || route.name !== 'saved') return;
    unsaved = { saved, lists };
    showToast(STR.detail.unsavedToast, { action: { action: 'unsave-undo', label: STR.post.undo } });
  },
  'unsave-undo': () => { if (unsaved) S.restoreSaved(unsaved); unsaved = null; hideToast(); },
  'list-fill': ({ id }) => openDialog({ type: 'fillList', id }),
  'dialog-fill': ({ id }) => {
    const st = S.getState();
    const list = st.lists.find((l) => l.id === st.dialog.id);
    if (list) S.setShopInList(list.id, id, !list.shopIds.includes(id));
  },
  'pick-list': ({ id }) => openDialog({ type: 'pickList', shopId: id }),
  'new-list': ({ then }) => openDialog({ type: 'newList', group: 'gb', then: then || '' }),
  'dialog-color': ({ value }) => S.setDialog({ ...S.getState().dialog, group: value }),
  'dialog-create-list': () => {
    const d = S.getState().dialog;
    const name = String(dialogDraft.name || '').trim();
    if (!name) { showToast(STR.dialog.listNameNeeded); $('dlg-list-name')?.focus(); return; }
    const list = S.createList(name, d.group);
    if (d.then) S.setShopInList(list.id, d.then, true);
    closeDialog();
    // 保存の画面で作ったときは、続けて中に入れるお店を選ぶ
    if (!d.then && S.getState().route.name === 'saved' && S.getState().saved.length) { if (S.getState().savedList !== list.id) S.setSavedList(list.id); openDialog({ type: 'fillList', id: list.id }); return; }
    showToast(STR.dialog.listCreated(name));
  },
  'dialog-toggle-list': ({ id }) => {
    const st = S.getState();
    const list = st.lists.find((l) => l.id === id);
    if (list) S.setShopInList(id, st.dialog.shopId, !list.shopIds.includes(st.dialog.shopId));
  },
  'close-dialog': () => closeDialog(),
  'close-dialog-link': (_, el) => { closeDialog(); location.hash = el.getAttribute('href'); },
  'pick-shop': () => openDialog({ type: 'pickShop' }),
  'saved-tab': ({ tab }) => S.setSavedTab(tab),
  'saved-list': ({ id }) => S.setSavedList(id),

  // わたし
  'open-budget': () => openDialog({ type: 'budget' }),
  'dialog-budget': ({ value }) => { S.setBudgetMax(value === 'any' ? null : Number(value)); closeDialog(); },
  'open-reset': () => openDialog({ type: 'reset' }),
  'confirm-reset': () => {
    closeDialog();
    S.resetAll();
    showToast(STR.dialog.resetDone);
    replaceRoute('#today');
  },
  'go-saved': ({ tab }) => { S.setSavedTab(tab); location.hash = '#saved'; },
  'redo-welcome': () => { S.setWelcome({ step: 0, answers: {} }); location.hash = '#welcome'; },

  // ホーム
  'ask-with': ({ value }) => {
    const { ask } = S.getState();
    S.setAsk({ ...ask, with: ask.with === value ? '' : value });
  },
  'ask-food': ({ value }, el) => {
    S.setAsk({ ...S.getState().ask, food: value });
    dealAsk(S.getState());
    zoomFrom = value ? el : null;
    location.hash = '#pick';
  },
  'dismiss-visit': () => S.setVisitPrompt(null),
  'share-shop': async ({ id }) => {
    const shop = shopById(S.getState(), id);
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title: shop?.name, url }); return; } catch (err) { if (err?.name === 'AbortError') return; }
    }
    if (await copyText(url)) showToast(STR.detail.shareCopied);
  },

  // マップ
  'quick-chip': ({ chip }) => {
    const c = [...QUICK_CHIPS, ...QUICK_CHIPS_PHONE].find((x) => x.id === chip);
    relaxUndo = null;
    const values = { ...S.getState().filters };
    const on = quickChipOn(c, values);
    Object.entries(c.set).forEach(([k, v]) => { values[k] = on ? undefined : v; });
    const css = getComputedStyle(document.documentElement);
    const colors = [css.getPropertyValue('--c-bg'), css.getPropertyValue('--c-cta') || css.getPropertyValue('--c-ink')];
    S.setFilters(values);
    // 描き直した後のボタンに、色が変わる動きを付ける（スマホだけ）
    const el = isWide() || reducedMotion() ? null : els.mapChips.querySelector(`[data-chip="${CSS.escape(chip)}"]`);
    el?.animate((on ? [...colors].reverse() : colors).map((backgroundColor) => ({ backgroundColor })), { duration: 150, pseudoElement: '::before' });
  },
  relax: ({ value }) => {
    const st = S.getState();
    relaxUndo = { filters: st.filters, query: st.query };
    if (value === 'query') { $('map-search').value = ''; S.setQuery(''); } else S.setFilters(relaxed(st, value).values);
  },
  'relax-undo': () => {
    if (!relaxUndo) return;
    const { filters, query } = relaxUndo;
    relaxUndo = null;
    $('map-search').value = query;
    S.setQuery(query, { silent: true });
    S.setFilters(filters);
  },
  'toggle-unknown': () => { unknownOpen = !unknownOpen; render(S.getState()); },
  'show-on-map': ({ id }) => showOnMap(id),
  'toggle-rings': () => S.setMeta({ rings: S.getState().meta.rings === false }),
  'see-photo': ({ id }) => openDialog({ type: 'photo', shopId: id }),
  // 1軒ずつ：ボタンでも前後に動ける
  'pick-step': ({ dir }) => movePick(currentPick() + Number(dir)),
  'pick-rest': () => { const at = currentPick(); deckShown = Infinity; render(S.getState()); movePick(at + 1); },
  // もう一回：今と違うお店を、開いている店を優先して選ぶ
  'pick-again': () => {
    const st = S.getState();
    const now = new Date();
    const cur = st.deck[currentPick()];
    const rest = st.deck.filter((id) => id !== cur && shopById(st, id));
    const open = rest.filter((id) => goTier(shopById(st, id), now) === 0);
    const pool = open.length ? open : rest;
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (id) redeal(id);
  },
  // もう一回のあと：今のお店より安い・近い・ちがう種類の中から、おすすめの順でいちばん上
  'pick-wish': ({ value }) => {
    const st = S.getState();
    const now = new Date();
    const cur = shopById(st, st.deck[currentPick()]);
    if (!cur) return;
    const price = payPrice(cur);
    const better = {
      price: (s) => !isSideDish(s) && payPrice(s) !== null && payPrice(s) < (price ?? cur.budget ?? Infinity),
      near: (s) => s.walkMin < cur.walkMin,
      other: (s) => s.genre !== cur.genre && dishOf(s) !== dishOf(cur),
    }[value];
    const pool = rankShops(st.deck.map((x) => shopById(st, x)).filter((s) => s && s.id !== cur.id), rankContext(st))
      .filter((s) => goTier(s, now) === 0 && better(s) && s.walkMin <= Math.max(15, cur.walkMin));
    const next = pool.find((s) => !deckSeen.has(s.id)) || (value === 'other' ? null : pool[0]);
    if (!next) { showToast(STR.pick.wishNone[value]); return; }
    const gap = value === 'price' ? (price !== null ? price - payPrice(next) : 0) : cur.walkMin - next.walkMin;
    redeal(next.id, value === 'other' || gap > 0 ? STR.pick.wishGot[value](gap) : '');
  },
  sort: ({ sort }) => S.setSort(sort),
  locate: async () => {
    showToast(STR.map.locating);
    await useHere();
  },
  'toggle-origin': async () => {
    if (S.getState().here) { S.setHere(null); showToast(STR.map.hereOff); return; }
    showToast(STR.map.locating);
    await useHere({ move: false });
  },

  // しぼりこみ
  'draft-chip': ({ section, value }) => {
    const d = S.getState().filterDraft;
    S.setFilterDraft({ ...d, [section]: toggleArr(d[section] || [], value) });
  },
  'draft-segment': ({ section, value }) => {
    const d = S.getState().filterDraft;
    S.setFilterDraft({ ...d, [section]: d[section] === value ? undefined : value });
  },
  'draft-switch': ({ value }) => {
    const d = S.getState().filterDraft;
    S.setFilterDraft({ ...d, [value]: !d[value] });
  },
  'reset-filter': () => S.setFilterDraft({}),
  'apply-filter': () => { relaxUndo = null; S.commitFilterDraft(); goBack('#map'); },
  'close-filter': () => goBack('#map'),

  // 行った記録
  'visit-rating': ({ value }) => S.updateVisitDraft({ rating: value }),
  'visit-item': ({ value }) => S.updateVisitDraft({ items: toggleArr(S.getState().visitDraft.items, value) }),
  'visit-other': () => {
    S.updateVisitDraft({ showOther: !S.getState().visitDraft.showOther });
    $('visit-other')?.focus();
  },
  'visit-other-add': () => {
    const d = S.getState().visitDraft;
    const v = d.other.trim();
    if (!v) return;
    S.updateVisitDraft({ items: d.items.includes(v) ? d.items : [...d.items, v], other: '', showOther: false });
  },
  'visit-submit': () => {
    const st = S.getState();
    const d = st.visitDraft;
    if (!d.rating) { showToast(STR.visit.needRating); return; }
    const shop = shopById(st, d.shopId);
    const extra = d.other.trim();
    S.addVisit({ shopId: d.shopId, shopName: shop?.name || '', rating: d.rating, items: extra && !d.items.includes(extra) ? [...d.items, extra] : d.items, note: d.note.trim() });
    if (st.visitPrompt === d.shopId) S.setVisitPrompt(null);
    showToast(S.getState().storageOk ? STR.visit.done : STR.common.storageError, { check: S.getState().storageOk });
    setTimeout(announceStickers, 1400);
    goBack();
  },

  // はじめの5問
  'welcome-answer': ({ value }) => {
    const st = S.getState();
    const { step, answers } = st.welcome;
    const q = QUESTIONS[step];
    const next = { ...answers, [q.id]: value };
    S.setWelcome({ answers: next });
    setTimeout(() => {
      if (S.getState().welcome.step !== step) return;
      if (step + 1 >= QUESTIONS.length) {
        const profile = profileFromAnswers(next);
        if (profile) S.setProfile(profile);
        // 履歴の「診断」を「結果」に置きかえる（あとで戻ったときに、1問目からやり直しにならない）
        if (profile) { replaceRoute('#type'); return; }
      }
      S.setWelcome({ step: step + 1 });
      requestAnimationFrame(() => (document.getElementById('welcome-q') || els.page.querySelector('h1'))?.focus({ preventScroll: true }));
    }, reducedMotion() ? 0 : 300);
  },
  'welcome-back': () => {
    const { step } = S.getState().welcome;
    S.setWelcome({ step: Math.max(0, step - 1) });
  },
  'welcome-done': () => {
    if (S.getState().route.name === 'welcome') {
      replaceRoute('#today');
      setTimeout(() => S.setWelcome({ step: 0, answers: {} }), 0);
    } else location.hash = '#today';
  },
  'save-type-image': async () => {
    const st = S.getState();
    const type = typeOf(st, st.profile?.code);
    if (!type) return;
    try {
      const canvas = await drawTypeCard({
        label: STR.me.typeLabel(), name: type.name, code: type.code, catchText: type.catch, dish: dishOfFood(type.dish) || 'plate', tone: toneOf(dishOfFood(type.dish) || 'plate'), footer: STR.siteName,
      });
      const result = await shareCanvas(canvas, `kinugasa-gohan-type-${type.code}.png`, type.name);
      if (result === 'saved') showToast(STR.welcome.imageSaved);
    } catch (err) {
      console.warn(err);
      showToast(STR.welcome.imageFailed);
    }
  },

  // どっち派？
  'compare-pick': ({ code }) => compareNext(code),
  'compare-both': () => compareNext(null),
  'compare-quit': () => { S.setCompare(null); goBack('#me'); },

  // 月まとめ
  'month-save': () => monthImage('save'),
  'month-share': () => monthImage('share'),

  // 投稿
  'post-for': ({ id }) => { pickPostShop(shopById(S.getState(), id)); location.hash = '#post'; },
  'post-pick-shop': ({ id }) => pickPostShop(shopById(S.getState(), id)),
  'post-shop-clear': () => {
    resetSuggest();
    S.updatePostDraft({ shopId: '', name: '', item: '', price: '' });
    $('post-name')?.focus();
  },
  'post-pick-item': ({ index }) => {
    const st = S.getState();
    const p = shopById(st, st.postDraft.shopId)?.picks[Number(index)];
    if (p) S.updatePostDraft({ item: p.item, price: p.studentPrice ?? p.price ?? '' });
  },
  'post-pick-place': async ({ index }) => {
    const s = postSuggest.places[Number(index)];
    if (!s) return;
    try {
      const d = await placeDetail(s);
      resetSuggest();
      S.updatePostDraft({ name: s.name, lat: d.lat, lng: d.lng });
    } catch (err) {
      console.warn('places:', err?.message || err);
      showToast(STR.post.placeFailed);
    }
  },
  'post-place-here': async () => {
    showToast(STR.map.locating);
    try {
      const p = await MapApi.showUserLocation({ move: false });
      S.updatePostDraft({ lat: p.lat, lng: p.lng });
      showToast(STR.post.placeOk);
    } catch (err) { showToast(locateError(err)); }
  },
  'post-place-clear': () => S.updatePostDraft({ lat: undefined, lng: undefined, mapUrl: '' }),
  'post-photo-clear': () => S.setPhoto(''),
  'post-grade': ({ value }) => { postErrors = postErrors.filter((k) => k !== 'grade'); S.updatePostDraft({ grade: value }); },
  'post-submit': () => {
    const st = S.getState();
    postErrors = missingFields(st.postDraft);
    if (postErrors.length) {
      S.updatePostDraft({});
      const first = { name: 'post-name', item: 'post-item', initials: initialLetter(st.postDraft.i1) ? 'post-i2' : 'post-i1' }[postErrors[0]];
      const el = first ? $(first) : $('post-grade');
      el?.scrollIntoView({ block: 'center' });
      if (first) el?.focus({ preventScroll: true });
      return;
    }
    const post = makePost(st.postDraft, st.photo);
    postDone = post.id;
    if (!S.addPost(post)) { postDone = ''; S.updatePostDraft({}); showToast(STR.post.full); return; }
    resetSuggest();
    setTimeout(announceStickers, 1200);
    S.clearPostDraft();
    els.page.scrollTop = 0;
  },
  'post-again': () => { postDone = ''; S.updatePostDraft({}); els.page.scrollTop = 0; },
  'post-share': async ({ id }) => {
    const p = S.getState().posts.find((x) => x.id === id);
    if (!p) return;
    const dish = dishOfFood(p.item) || 'plate';
    try {
      const canvas = await drawPostCard({
        photo: p.photo, dish, tone: toneOf(dish), item: p.item, price: p.price !== null ? STR.yen(p.price) : '',
        shop: p.name, comment: p.comment, by: p.by, footer: STR.siteName, no: `${STR.mypost.code} ${await checkCode(p.key)}`,
      });
      const result = await shareCanvas(canvas, `kinugasa-gohan-${p.ref}.jpg`, `${p.name} ${p.item}`, 'image/jpeg');
      if (result === 'saved') showToast(STR.post.imageSaved);
    } catch (err) {
      console.warn(err);
      showToast(STR.post.imageFailed);
    }
  },
  'post-copy': async ({ id }) => {
    const p = S.getState().posts.find((x) => x.id === id);
    if (p) showToast(await copyText(entryJson(p)) ? STR.post.copied : STR.post.copyFailed);
  },
  'post-delete': ({ id }) => {
    removedPost = S.removePost(id) || null;
    showToast(STR.post.deleted, { action: { action: 'post-undo', label: STR.post.undo } });
  },
  'mypost-delete': ({ id }) => { handlers['post-delete']({ id }); goBack('#me'); },

  // 削除・異議申し立て
  'time-step': ({ key, dir }) => {
    const [min, max, step] = TIME_LIMITS[key];
    setTime({ [key]: Math.min(max, Math.max(min, timeSet(S.getState())[key] + Number(dir) * step)) });
  },
  'time-free': ({ value }) => setTime({ free: Number(value) }),
  'time-budget': ({ value }) => setTime({ budget: Number(value) }),
  'time-rescue': ({ index }) => {
    const st = S.getState();
    const before = timeSet(st);
    const r = timeRescue(st.shops, before)[Number(index)];
    if (!r) return;
    setTime(r.patch);
    timeUndo = before;
    render(S.getState());
  },
  'time-undo': () => { if (timeUndo) setTime(timeUndo); },
  'time-go': () => {
    const st = S.getState();
    const t = timeSet(st);
    openDeck(timeRanking(st).map((s) => s.id), { label: STR.time.label(t.free, t.budget), plan: t });
    location.hash = '#pick';
  },
  // 4問で3軒を比べる
  'match-answer': ({ value }) => {
    const { step } = match;
    match = { ...match, answers: { ...match.answers, [QUESTIONS_TODAY[step].id]: value } };
    render(S.getState());
    // 選んだ印が見えてから、次へ
    setTimeout(() => { if (match.step === step && S.getState().route.name === 'match') { match = { ...match, step: step + 1, page: 0, extra: false }; showMatch(); } }, 160);
  },
  'match-back': () => { match = { ...match, step: Math.max(0, match.step - 1), carried: false }; showMatch(); },
  'match-again': () => { match = freshMatch(S.getState()); showMatch(); },
  'match-extra': () => { match = { ...match, extra: !match.extra, page: 0 }; showMatch(); },
  'match-more': () => { match = { ...match, page: match.page + 1 }; showMatch(); },
  'match-vote': () => startVote(matchNow(S.getState()).map((x) => x.shop.id)),
  'saved-sort': ({ value }) => S.setMeta({ savedSort: value }),
  'saved-open': () => S.setMeta({ savedOpen: !S.getState().meta.savedOpen }),
  'saved-lottery': () => {
    const st = S.getState();
    const list = st.lists.find((l) => l.id === st.savedList);
    const ids = savedShops(st, list ? list.shopIds : st.saved).map((s) => s.id);
    for (let i = ids.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    openDeck(ids, { label: STR.saved.lottery, first: Infinity });
    location.hash = '#pick';
    setTimeout(shuffleDish, 60);
  },
  'saved-map': () => { S.setFilters({ savedOnly: true }); location.hash = '#map'; },
  // まだ持っていないステッカー：当てはまるお店を、おすすめの順に出す
  'sticker-find': ({ id }) => {
    if (id === 'post' || id === 'vote') { location.hash = id === 'post' ? '#post' : '#decide'; return; }
    const st = S.getState();
    const ids = withSpotlight(st, rankShops(stickerShops(id, campusShops(st), st.visits), rankContext(st))).map((s) => s.id);
    if (!ids.length) { showToast(STR.stickers.findNone); return; }
    openDeck(ids, { label: STICKERS.find((s) => s.id === id).name });
    location.hash = '#pick';
  },
  'see-sticker': ({ id }) => openDialog({ type: 'sticker', id }),
  'open-stickers': () => { hideToast(); location.hash = '#stickers'; },
  // 友達と決める
  'decide-toggle': ({ id }) => {
    const now = pickedIds(S.getState());
    if (now.includes(id)) decidePicked = now.filter((x) => x !== id);
    else if (now.length >= DECIDE_MAX) { showToast(STR.decide.max(DECIDE_MAX)); return; } else decidePicked = [...now, id];
    render(S.getState());
  },
  'decide-share': async () => {
    const st = S.getState();
    const ids = pickedIds(st);
    const url = `${location.href.split('#')[0]}#share=${ids.map(encodeURIComponent).join(',')}`;
    const text = STR.decide.shareText(ids.map((id) => shopById(st, id).name));
    if (navigator.share) {
      try { await navigator.share({ text, url }); return; } catch (err) { if (err?.name === 'AbortError') return; }
    }
    showToast(await copyText(`${text}\n${url}`) ? STR.decide.copied : STR.post.copyFailed);
  },
  'shared-save': () => { const st = S.getState(); sharedIds(st).filter((id) => !st.saved.includes(id)).forEach((id) => S.toggleSaved(id)); showToast(STR.detail.savedToast, { check: true }); },
  'vote-start': () => startVote(pickedIds(S.getState())),
  'vote-shared': () => startVote(sharedIds(S.getState())),
  'vote-people': ({ dir }) => { vote.people = Math.min(8, Math.max(2, vote.people + Number(dir))); render(S.getState()); },
  'vote-begin': () => { vote.step = 'cast'; render(S.getState()); els.page.scrollTop = 0; },
  'vote-cast': ({ id }) => {
    vote.votes[id] = (vote.votes[id] || 0) + 1;
    vote.turn += 1;
    if (vote.turn >= vote.people) finishVote(); else vote.step = 'hand';
    render(S.getState());
    els.page.scrollTop = 0;
  },
  'vote-ready': () => { vote.step = 'cast'; render(S.getState()); els.page.scrollTop = 0; },
  'vote-again': () => { vote = { ...vote, step: 'people', turn: 0, votes: {}, winner: '', tie: false }; render(S.getState()); els.page.scrollTop = 0; },
  'request-for': ({ id }) => {
    const p = S.getState().posts.find((x) => x.id === id);
    if (p) reqDraft = { kind: 'remove', postId: id, target: STR.request.postLabel(p.item, postNo(p)) };
    location.hash = '#request';
  },
  'request-kind': ({ value }) => { reqDraft.kind = value; reqErrors = reqErrors.filter((k) => k !== 'kind'); render(S.getState()); },
  'request-post': ({ id }) => {
    const p = S.getState().posts.find((x) => x.id === id);
    if (!p) return;
    reqDraft = { ...reqDraft, postId: id, target: STR.request.postLabel(p.item, postNo(p)) };
    reqErrors = reqErrors.filter((k) => k !== 'target');
    render(S.getState());
  },
  'request-submit': () => {
    reqErrors = missingRequest(reqDraft);
    reqDone = !reqErrors.length;
    render(S.getState());
    if (reqDone) { els.page.scrollTop = 0; return; }
    const el = $(`req-${reqErrors[0]}`);
    el?.scrollIntoView({ block: 'center' });
    if (reqErrors[0] !== 'kind') el?.focus({ preventScroll: true });
  },
  'request-edit': () => { reqDone = false; render(S.getState()); els.page.scrollTop = 0; },
  'request-copy': async () => showToast(await copyText(requestText(reqDraft)) ? STR.request.copied : STR.post.copyFailed),
  'request-share': async () => {
    try { await navigator.share({ text: requestText(reqDraft) }); } catch (err) { if (err?.name !== 'AbortError') handlers['request-copy'](); }
  },
  'request-shop': ({ id }) => { reqDraft = { kind: 'fix', target: shopById(S.getState(), id)?.name || '' }; location.hash = '#request'; },
  // だれでも見られるページに貼る用：連絡先も投稿番号も入れない
  'request-github': async () => { showToast(await copyText(requestText(reqDraft, { isPublic: true, known: S.getState().posts.map((p) => p.key) })) ? STR.request.copied : STR.post.copyFailed); },
  'post-undo': () => { if (removedPost) S.addPost(removedPost); removedPost = null; hideToast(); },

  // キャンパスのピンの位置合わせ（?pinedit=1）
  'pinedit-move': ({ dir }) => {
    const o = pinEditOffset || { ...MapApi.campusOffsetDefault() };
    const step = 2;
    // 札を上へ動かす＝札の右下の角が上へ来る＝y を減らす
    if (dir === 'up') o.y -= step;
    if (dir === 'down') o.y += step;
    if (dir === 'left') o.x -= step;
    if (dir === 'right') o.x += step;
    pinEditOffset = o;
    MapApi.setCampusPinOffset(o);
    renderPinEdit();
  },
  'pinedit-copy': async () => {
    const text = pineditValue({ pin: MapApi.campusPosition(), offset: pinEditOffset || MapApi.campusOffsetDefault() });
    showToast(await copyText(text) ? STR.pinedit.copied : STR.post.copyFailed);
  },
};

function compareNext(code) {
  const st = S.getState();
  const c = st.compare;
  if (!c) return;
  const pair = c.pairs[c.index];
  if (code) {
    const other = pair[0].code === code ? pair[1].code : pair[0].code;
    S.setPrefs(applyChoice(st.prefs, code, other));
  }
  if (c.index + 1 >= c.pairs.length) {
    S.setMeta({ compareWeek: weekKey() }, { silent: true });
    S.setCompare(null);
    showToast(STR.compare.done);
    replaceRoute('#me');
    return;
  }
  S.setCompare({ ...c, index: c.index + 1 });
}

async function monthImage(mode) {
  const st = S.getState();
  const now = new Date();
  const summary = monthSummary(st.visits, st.shops, now);
  if (!summary) return;
  const t = jst(now);
  const M = STR.month;
  try {
    const canvas = await drawMonthCard({
      title: M.title(t.m),
      count: summary.shopCount,
      countUnit: M.countUnit,
      topLabel: M.topShop,
      topShop: summary.topShop.name,
      dishes: monthDishes(st, now),
      footer: M.footer,
    });
    const fileName = M.fileName(t.y, t.m);
    const result = mode === 'share' ? await shareCanvas(canvas, fileName, M.shareTitle(t.m)) : await saveCanvas(canvas, fileName);
    if (result === 'saved') showToast(STR.welcome.imageSaved);
  } catch (err) {
    console.warn(err);
    showToast(STR.welcome.imageFailed);
  }
}

// 文字の入力（描き直さずに、状態だけ変える）
function onInput(e) {
  const el = e.target;
  const kind = el.dataset.input;
  const st = S.getState();
  if (kind === 'search') { relaxUndo = null; S.setQuery(el.value); }
  else if (kind === 'visit-other') S.updateVisitDraft({ other: el.value }, { silent: true });
  else if (kind === 'visit-note') S.updateVisitDraft({ note: el.value }, { silent: true });
  else if (kind === 'dialog-name') dialogDraft.name = el.value;
  else if (kind === 'dialog-shop-q') {
    dialogDraft.q = el.value;
    setHtml($('dlg-shop-list'), pickShopRows(pickShopResults(st, el.value)));
  } else if (el.dataset.req) {
    const k = el.dataset.req;
    reqDraft[k] = el.value;
    if (k === 'target') reqDraft.postId = '';
    if (reqErrors.includes(k)) { reqErrors = reqErrors.filter((x) => x !== k); $(`err-req-${k}`).textContent = ''; }
  } else if (el.dataset.initial) onInitialInput(el);
  else if (el.dataset.post) {
    const field = el.dataset.post;
    const patch = { [field]: el.value };
    if (field === 'name') Object.assign(patch, { lat: undefined, lng: undefined });
    if (field === 'mapUrl') Object.assign(patch, parseLatLng(el.value) || {});
    clearPostError(field);
    // リンクから場所が読めたときだけ描き直す（入力中の欄は描き直さない）
    S.updatePostDraft(patch, { silent: !(field === 'mapUrl' && patch.lat) });
    if (field === 'name') onPostNameInput(el.value);
  }
}

// ---------- 1軒ずつの画面 ----------
const pickCards = () => [...els.page.querySelectorAll('.pick')];
const currentPick = () => {
  const top = els.page.scrollTop + els.page.clientHeight / 2;
  return Math.max(0, pickCards().findIndex((c) => c.offsetTop <= top && c.offsetTop + c.offsetHeight > top));
};
function movePick(i) {
  const card = pickCards()[i];
  if (!card) return;
  els.page.scrollTo({ top: card.offsetTop, behavior: reducedMotion() ? 'auto' : 'smooth' });
  card.querySelector('.pick__main')?.focus({ preventScroll: true });
}
/** 「3 / 19」を今のお店に合わせる。1回でも次へ進んだら、スワイプの案内は次から出さない */
function updatePickCount() {
  const el = $('pick-count');
  if (!el) return;
  const n = pickCards().length;
  const i = Math.min(currentPick(), n - 1);
  const text = STR.pick.count(i + 1, n);
  if (el.textContent !== text) { el.textContent = text; el.setAttribute('aria-label', STR.pick.countLabel(i + 1, n)); }
  if (i > 0 && !S.getState().meta.swiped) S.setMeta({ swiped: true }, { silent: true });
}
/** おまかせ：0.5秒だけ料理の絵を切り替えてから、決まった料理で止める */
let shuffleTimer = null;
function shuffleDish() {
  const use = pickCards()[0]?.querySelector('.pick__art .dish use');
  if (!use || reducedMotion()) return;
  clearInterval(shuffleTimer);
  const last = use.getAttribute('href');
  const names = ['men', 'don', 'sushi', 'cafe', 'burger', 'plate', 'gyoza'].filter((n) => `#dish-${n}` !== last);
  let k = Math.floor(Math.random() * names.length);
  const end = performance.now() + 500;
  shuffleTimer = setInterval(() => {
    const done = performance.now() >= end || !use.isConnected;
    use.setAttribute('href', done ? last : `#dish-${names[k % names.length]}`);
    k += 1;
    if (done) clearInterval(shuffleTimer);
  }, 80);
}
/** 「もう一回」と、その次の選び方：選んだお店を先頭にして、最初に戻る */
function redeal(id, note = '') {
  const st = S.getState();
  S.setDeck([id, ...st.deck.filter((x) => x !== id)]);
  deckAgain = true;
  deckSeen.add(id);
  deckNote = note ? { id, text: note } : null;
  render(S.getState());
  els.page.scrollTop = 0;
  updatePickCount();
  shuffleDish();
}

let unsaved = null; // 保存をやめる前の一覧（元に戻す用）
/** 画面には出さず、読み上げにだけ伝える */
function say(text) {
  let el = $('say');
  if (!el) { el = Object.assign(document.createElement('p'), { id: 'say', className: 'sr-only' }); el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = text;
}
/** 保存したとき：しおりが1回だけはずむ */
function bounce(id) {
  if (reducedMotion()) return;
  document.querySelectorAll('.savebtn .icon').forEach((el) => {
    if (el.closest('.savebtn').dataset.id === id) el.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 0.92 }, { scale: 1 }], { duration: 220, easing: 'ease-out' });
  });
}

// ---------- 徒歩の起点（大学から ⇄ 今いる所から） ----------
const locateError = (err) => (err.code === 'denied' ? STR.map.locateDenied : err.code === 'unsupported' ? STR.map.locateUnsupported : STR.map.locateFailed);

/** 今いる所を調べて、徒歩を計算し直す。大学から遠いときは、大学からのまま。位置は端末にも残さない */
async function useHere(opts) {
  try {
    const p = await MapApi.showUserLocation(opts);
    const far = distanceMeters(CAMPUS, p) > HERE_MAX_M;
    S.setHere(far ? null : p);
    showToast(far ? STR.map.hereFar : STR.map.hereOn);
  } catch (err) { showToast(locateError(err)); }
}

// ---------- 投稿 ----------
let postSuggest = { shops: [], places: [], loading: false };
let postSearchTimer = null;
let postSearchSeq = 0;
let postErrors = [];
let postDone = '';       // 投稿したあとの画面に出す投稿の id
let removedPost = null;  // 「元に戻す」用
let photoBusy = false;

function resetSuggest() {
  clearTimeout(postSearchTimer);
  postSearchSeq += 1;
  postSuggest = { shops: [], places: [], loading: false };
}

/** お店を選んだら、わかっていることを全部入れる（いちばんのおすすめと値段も） */
function pickPostShop(shop) {
  if (!shop) return;
  resetSuggest();
  postDone = '';
  postErrors = postErrors.filter((k) => !['name', 'item'].includes(k));
  const p = shop.picks[0];
  S.updatePostDraft({ shopId: shop.id, name: shop.name, item: p?.item || '', price: p?.studentPrice ?? p?.price ?? '', lat: undefined, lng: undefined, mapUrl: '' });
}

function clearPostError(key) {
  if (!postErrors.includes(key)) return;
  postErrors = postErrors.filter((k) => k !== key);
  const el = $(`err-${key}`);
  if (el) el.textContent = '';
}

/** イニシャルは英字1文字ずつ。全角や小文字は直し、入ったら次のマスへ */
function onInitialInput(el) {
  const key = el.dataset.initial;
  const letters = el.value.normalize('NFKC').toUpperCase().replace(/[^A-Z]/g, '');
  const next = $('post-i2');
  if (key === 'i1' && letters.length > 1) {
    // 2文字まとめて入ったら、2つのマスに分ける
    [el.value, next.value] = [letters[0], letters[1]];
    S.updatePostDraft({ i1: letters[0], i2: letters[1] }, { silent: true });
  } else {
    el.value = initialLetter(el.value);
    S.updatePostDraft({ [key]: el.value }, { silent: true });
  }
  if (key === 'i1' && el.value) next.focus();
  const d = S.getState().postDraft;
  if (d.i1 && d.i2) clearPostError('initials');
}

function refreshPostParts() {
  if ($('post-suggest')) setHtml($('post-suggest'), postSuggestTemplate(postSuggest));
  if ($('post-place')) setHtml($('post-place'), postPlaceTemplate({ draft: S.getState().postDraft, suggest: postSuggest }));
}

/** 店名から候補を出す。先に自分たちのリスト。無いときだけ Googleマップ（回数を減らすため） */
function onPostNameInput(value) {
  const name = value.trim();
  const st = S.getState();
  resetSuggest();
  const seq = postSearchSeq;
  if (name) postSuggest.shops = searchShops(st.shops, name).filter((s) => !s.id.startsWith('mine-')).slice(0, 5);
  if (!postSuggest.shops.length && name.length >= SEARCH_MIN_CHARS && placesUsable(config.mapsApiKey)) {
    postSuggest.loading = true;
    postSearchTimer = setTimeout(async () => {
      let places = [];
      try { places = await suggestPlaces(config.mapsApiKey, name); } catch (err) { console.warn('places:', err?.message || err); }
      if (seq !== postSearchSeq) return;
      postSuggest = { shops: [], places, loading: false };
      refreshPostParts();
    }, SEARCH_DELAY_MS);
  }
  refreshPostParts();
}

/** 写真を選んだら、端末の中で小さくする */
async function onPhotoChange(input) {
  const file = input.files?.[0];
  if (!file) return;
  photoBusy = true;
  S.updatePostDraft({});
  try {
    const { data, bytes } = await shrinkPhoto(file);
    photoBusy = false;
    S.setPhoto(data);
    showToast(STR.post.photoDone(Math.max(1, Math.round(bytes / 1024))));
  } catch (err) {
    console.warn(err);
    photoBusy = false;
    S.updatePostDraft({});
    showToast(STR.post.photoFailed);
  }
}

// 保存ボタンの長押しで「リストに入れる」
function bindLongPress(root) {
  let timer = null;
  let fired = false;
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-longpress]');
    if (!el) return;
    fired = false;
    timer = setTimeout(() => {
      fired = true;
      const st = S.getState();
      if (!st.saved.includes(el.dataset.id)) S.toggleSaved(el.dataset.id);
      openDialog({ type: 'pickList', shopId: el.dataset.id });
    }, 550);
  });
  const cancel = () => clearTimeout(timer);
  root.addEventListener('pointerup', cancel);
  root.addEventListener('pointercancel', cancel);
  root.addEventListener('pointerleave', cancel, true);
  root.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-longpress]')) e.preventDefault(); });
  // 長押しのあとの click は、保存の切り替えにしない
  root.addEventListener('click', (e) => {
    if (fired && e.target.closest('[data-longpress]')) { e.stopPropagation(); e.preventDefault(); fired = false; }
  }, true);
}

// 「○○、行った？」の帯：今日から詳細を開いた日の、夕方（17時）以降に開いたとき1回だけ
function checkVisitPrompt() {
  const st = S.getState();
  const opened = st.meta.todayOpened;
  const today = dayKey();
  if (!opened || opened.date !== today || jst().hour < 17 || st.meta.visitPromptShown === today) return;
  if (st.visits.some((v) => v.shopId === opened.id && dayKey(new Date(v.at)) === today)) return;
  S.setMeta({ visitPromptShown: today }, { silent: true });
  S.setVisitPrompt(opened.id);
}

// ---------- 起動 ----------
async function boot() {
  S.initStorage();
  const [icons] = await Promise.all([loadIconSprite(), loadIconSprite('assets/dishes.svg')]);
  useInlineSprite(icons);
  if (USE_SAMPLE) document.body.insertAdjacentHTML('beforeend', `<span class="sample-badge">${esc(STR.sampleBadge)}</span>`);

  const root = els.app;
  bindActions(document.body, handlers);
  bindLongPress(root);
  document.body.addEventListener('input', onInput);
  let ticking = false;
  els.page.addEventListener('scroll', () => {
    if (ticking || S.getState().route.name !== 'pick') return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; updatePickCount(); });
  }, { passive: true });
  document.body.addEventListener('change', (e) => { if (e.target.matches('[data-post-photo]')) onPhotoChange(e.target); });
  document.body.addEventListener('submit', (e) => {
    if (e.target.matches('[data-action-submit="search"]')) { e.preventDefault(); document.activeElement?.blur(); showFound(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (S.getState().dialog) closeDialog();
    else if (S.getState().route.name === 'filter') goBack('#map');
  });
  wideQuery.addEventListener('change', () => { markersKey = ''; render(S.getState(), 'route'); });

  S.subscribe(render);

  history.replaceState({ kgmDepth: 0 }, '');
  window.addEventListener('hashchange', onHashChange);
  enterRoute(parseRoute(location.hash));

  const [cfg, types, news] = await Promise.all([loadConfig(), loadTypes(), loadNews()]);
  config = cfg;
  configLoaded = true;
  S.setTypes(types);
  S.setNews(news);
  if (S.getState().route.name === 'news') S.openNews(S.getState().route.id);
  try {
    S.setShops(await loadShops({ sample: USE_SAMPLE }));
  } catch (err) {
    console.warn(err);
    S.setLoadError();
  }
  booted = true;
  // お店を読み終える前に絵を押したとき・この画面で読み直したとき：ここで選び直す
  if (S.getState().route.name === 'pick' && !S.getState().deck.length) dealAsk(S.getState());
  checkVisitPrompt();
  render(S.getState(), 'route');
}

boot();
