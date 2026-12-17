// app.js — 起動と画面の切り替え（ルーティング）、操作のつなぎ込み
// URL の # で画面を切り替える：
//   #welcome #type #today #map #list #filter #shop=ID #visit=ID #saved #compare #me #month #post

import { STR } from './strings.js';
import { TABS } from './tabs.js';
import { FILTER_SECTIONS, QUICK_CHIPS, quickChipOn, countActive } from './filters.js';
import { GROUPS, groupOfType, groupTone } from './groups.js';
import { CAMPUS } from './campus.js';
import {
  loadConfig, loadShops, loadTypes, filterShops, sortShops, searchShops, openInfo, openState, shopPrice,
  jst, dayKey, monthKey, weekKey,
} from './data.js';
import { rankShops, matchesMood } from './recommend.js';
import { QUESTIONS, profileFromAnswers } from './quiz.js';
import { makePairs, applyChoice, COMPARE_ROUNDS } from './compare.js';
import { balance, typeMayHaveChanged, meStats, lastRatings, monthSummary, visitsInMonth } from './stats.js';
import { buildEntry, issueUrl } from './post.js';
import * as S from './state.js';
import * as MapApi from './map.js';
import { bindActions } from './actions.js';
import { esc, loadIconSprite, useInlineSprite } from './ui/dom.js';
import { tabbarTemplate } from './ui/tabbar.js';
import { asideTemplate } from './ui/aside.js';
import { emptyTemplate } from './ui/empty.js';
import { shopRows, shopRow } from './ui/row.js';
import { todayTemplate } from './ui/today.js';
import { detailTemplate } from './ui/detail.js';
import { visitTemplate } from './ui/visit.js';
import { savedTemplate } from './ui/saved.js';
import { questionTemplate, typeResultTemplate } from './ui/welcome.js';
import { compareTemplate } from './ui/compare.js';
import { meTemplate } from './ui/me.js';
import { monthTemplate } from './ui/month.js';
import { postTemplate, postOutputTemplate, postSuggestTemplate, postPlaceTemplate } from './ui/post.js';
import { placesUsable, suggestPlaces, placeDetail, placeUrl, searchUrl, SEARCH_MIN_CHARS, SEARCH_DELAY_MS } from './places.js';
import { filterSheetTemplate } from './ui/filter.js';
import { newListDialog, pickListDialog, pickShopDialog, pickShopRows, budgetDialog, resetDialog } from './ui/dialog.js';
import { pineditTemplate, pineditValue } from './ui/pinedit.js';
import { createSheet } from './ui/sheet.js';
import {
  topbarTemplate, badgeTemplate, quickChipsTemplate, controlsTemplate, loadingTemplate, fallbackTemplate,
  peekTemplate, listSheetTemplate,
} from './ui/mapview.js';
import { showToast } from './ui/toast.js';
import { confetti } from './ui/confetti.js';
import { drawMonthCard, drawTypeCard, saveCanvas, shareCanvas } from './ui/share-image.js';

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
  overlay: $('overlay'), aside: $('aside'), dialog: $('dialog-layer'), pinedit: $('pinedit'),
};

// 画面の一覧。view：スマホで地図を出すか（map）ページを出すか（page）
//   split：PC で左に一覧・右に地図を並べるか ／ bare：メニューバーを出さないか
const SCREENS = {
  welcome: { view: 'page', bare: true, render: renderWelcome },
  type: { view: 'page', render: renderType },
  today: { view: 'page', split: true, render: renderToday },
  map: { view: 'map', split: true, render: renderMapSide },
  list: { view: 'map', split: true, render: renderMapSide },
  filter: { view: 'map', split: true, render: renderMapSide },
  shop: { view: 'page', split: true, bare: true, render: renderDetail },
  visit: { view: 'page', bare: true, render: renderVisit },
  saved: { view: 'page', split: true, render: renderSaved },
  compare: { view: 'page', bare: true, render: renderCompare },
  me: { view: 'page', render: renderMe },
  month: { view: 'page', bare: true, render: renderMonth },
  post: { view: 'page', bare: true, render: renderPost },
};
const MAP_ROUTES = new Set(['map', 'list', 'filter']);

let config = { mapsApiKey: '', mapId: '' };
let configLoaded = false;   // config.json を読み終えるまで、地図は始めない
let booted = false;
let depth = 0;              // このサイトの中で何画面すすんだか（「戻る」ボタン用）
let replacingHash = false;  // location.replace で移ったとき（履歴の数を変えない）
let prevRoute = null;
let flipNext = false;
let mapRequested = false;
let markersKey = '';
let pinEditOffset = null;
let dialogDraft = {};
let sheet = null;
let lastTabName = 'today';   // 詳細を開いたときに、メニューバーで光らせておくタブ
const TAB_ROUTES = new Set(TABS.flatMap((t) => [t.route, ...(t.also || [])]));
const scrollMemory = {};

// ---------- ルーティング ----------
function parseRoute(hash) {
  let h = (hash || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch { /* そのまま使う */ }
  const m = /^(shop|visit)=(.+)$/.exec(h);
  if (m) return { name: m[1], id: m[2] };
  if (Object.prototype.hasOwnProperty.call(SCREENS, h)) return { name: h };
  return { name: S.getState().profile ? 'today' : 'welcome' };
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

  if (route.name === 'shop' && from?.name === 'today') {
    S.setMeta({ todayOpened: { date: dayKey(), id: route.id } }, { silent: true });
  }
  if (route.name === 'visit') S.startVisit(route.id);
  if (route.name === 'filter' && !st.filterDraft) S.openFilterDraft();
  if (route.name !== 'filter' && st.filterDraft) S.dropFilterDraft();
  if (route.name === 'compare' && (!st.compare || st.compare.index >= st.compare.pairs.length)) {
    S.setCompare(st.types.length ? { pairs: makePairs(st.types), index: 0 } : null);
  }
  if (route.name === 'welcome' && from && from.name !== 'welcome' && st.welcome.step >= QUESTIONS.length) {
    S.setWelcome({ step: 0, answers: {} });
  }
  if (st.dialog) S.setDialog(null);
  if (TAB_ROUTES.has(route.name)) lastTabName = route.name;
  prevRoute = route;
  S.setRoute(route);
}

const routeKey = (r) => (r.id ? `${r.name}=${r.id}` : r.name);

// ---------- 計算済みのデータ ----------
function visibleShops(state, values = state.filters) {
  const filtered = filterShops(state.shops, FILTER_SECTIONS, values, new Date());
  return sortShops(searchShops(filtered, state.query), state.sort);
}

const shopById = (state, id) => state.shops.find((s) => s.id === id) || null;
const typeOf = (state, code) => state.types.find((t) => t.code === code)
  || (code ? { code, name: code, axes: '', dish: '', catch: '', desc: '' } : null);

function rowItems(state, shops) {
  const now = new Date();
  return shops.map((shop) => ({ shop, info: openInfo(shop, now), saved: state.saved.includes(shop.id) }));
}

function listBody(state, shops) {
  if (state.loadError) return emptyTemplate({ title: STR.map.loadErrorTitle, text: STR.map.loadErrorText, tone: 'sun' });
  if (!state.shops.length) return emptyTemplate({ title: STR.map.noDataTitle, text: STR.map.noDataText, tone: 'sun' });
  if (!shops.length) {
    return emptyTemplate({
      title: STR.map.noneTitle, text: STR.map.noneText, tone: 'mint',
      actions: [{ href: '#filter', label: STR.map.filterButton, primary: true }],
    });
  }
  return shopRows(rowItems(state, shops));
}

function daypart(hour) {
  if (hour < 11) return 'morning';
  if (hour < 15) return 'lunch';
  if (hour < 17) return 'afternoon';
  return 'night';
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
    title: STR.me.noTypeTitle, text: STR.me.noTypeText, tone: 'sun',
    actions: [{ action: 'redo-welcome', label: STR.me.start, primary: true }],
  })}</div>`;
}

/** 今日のおすすめの順番（気分に合う店だけ、点数の高い順） */
function todayRanking(state) {
  const now = new Date();
  const candidates = state.shops.filter((s) => matchesMood(s, state.mood));
  const ranked = rankShops(candidates, {
    now, mood: state.mood, profile: state.profile, prefs: state.prefs,
    lastRating: lastRatings(state.visits), yesterdayId: state.meta.yesterdayId,
  });
  const pick = state.todayPickId && ranked.find((s) => s.id === state.todayPickId);
  return pick ? [pick, ...ranked.filter((s) => s !== pick)] : ranked;
}

function renderToday(state) {
  const now = new Date();
  const t = jst(now);
  const T = STR.today;
  const ranked = todayRanking(state);
  const info = (shop) => ({ shop, info: openInfo(shop, now) });
  const type = typeOf(state, state.profile?.code);

  // 毎日の「いちばん」を覚えておく（前の日と同じ店を少し下げるため）
  const today = dayKey(now);
  if (ranked[0] && !state.mood.appetite && !state.mood.style && state.meta.daily?.date !== today) {
    const prev = state.meta.daily;
    S.setMeta({ daily: { date: today, id: ranked[0].id }, yesterdayId: prev?.id || '' }, { silent: true });
  }

  let emptyHtml = '';
  if (!ranked.length) {
    if (state.loadError) emptyHtml = emptyTemplate({ title: STR.map.loadErrorTitle, text: STR.map.loadErrorText, tone: 'sun' });
    else if (!state.shops.length) emptyHtml = emptyTemplate({ title: STR.map.noDataTitle, text: STR.map.noDataText, tone: 'sun' });
    else emptyHtml = emptyTemplate({ title: T.noMatchTitle, text: T.noMatchText, tone: 'mint' });
  }

  const banners = {
    visit: state.visitPrompt ? shopById(state, state.visitPrompt) : null,
    month: visitsInMonth(state.visits, now).length && state.meta.monthDismissed !== monthKey(now) ? t.m : null,
    compare: !!state.profile && state.types.length > 0 && state.meta.compareWeek !== weekKey(now),
  };
  const html = todayTemplate({
    dateText: T.date(new Date(t.y, t.m - 1, t.d), T.dayparts[daypart(t.hour)]),
    type: type ? { code: type.code, name: type.name } : null,
    mood: state.mood,
    top: ranked[0] ? info(ranked[0]) : null,
    others: ranked.slice(1, 3).map(info),
    emptyHtml,
    banners,
    flip: flipNext && !reducedMotion(),
  });
  flipNext = false;
  return html;
}

function renderMapSide(state) {
  // スマホではシートに、PC では左の一覧に出す
  const shops = visibleShops(state);
  return `<div class="page page--list">
    ${listSheetTemplate({ count: shops.length, sort: state.sort, bodyHtml: listBody(state, shops) })}
  </div>`;
}

function renderSheet(state) {
  const shops = visibleShops(state);
  const route = state.route.name;
  const selected = state.selectedId && shops.find((s) => s.id === state.selectedId);
  if (route === 'map' && sheet?.state !== 'full') {
    if (selected) {
      return `<ul class="rows">${shopRow(rowItems(state, [selected])[0])}</ul>`;
    }
    const now = new Date();
    return peekTemplate({
      total: state.shops.length,
      count: shops.length,
      open: shops.filter((s) => openState(s, now) === 'open').length,
      walk: shops.length ? Math.max(...shops.map((s) => s.walkMin)) : 0,
    });
  }
  return listSheetTemplate({ count: shops.length, sort: state.sort, bodyHtml: listBody(state, shops) });
}

function renderDetail(state) {
  const shop = shopById(state, state.route.id);
  if (!shop) {
    if (!state.shops.length && !state.loadError && !booted) return '<p class="boot">…</p>';
    return `<div class="page">${emptyTemplate({
      title: STR.detail.notFoundTitle, text: STR.detail.notFoundText, tone: 'pink',
      actions: [{ href: '#map', label: STR.detail.toMap, primary: true }],
    })}</div>`;
  }
  return detailTemplate({
    shop,
    info: openInfo(shop, new Date()),
    saved: state.saved.includes(shop.id),
    showMap: !isWide() && !!config.mapsApiKey && state.mapStatus !== 'unavailable',
    mapsUrl: MapApi.mapsSearchUrl(shop),
    routeUrl: MapApi.directionsUrl(CAMPUS, shop),
    checkedAt: shop.checkedAt ? STR.checkedAt(shop.checkedAt) : '',
  });
}

function renderVisit(state) {
  const shop = shopById(state, state.route.id);
  if (!shop || !state.visitDraft) {
    if (!booted) return '<p class="boot">…</p>';
    return `<div class="page">${emptyTemplate({
      title: STR.visit.notFound, text: STR.detail.notFoundText, tone: 'pink',
      actions: [{ href: '#map', label: STR.detail.toMap, primary: true }],
    })}</div>`;
  }
  return visitTemplate({ shop, draft: state.visitDraft, now: new Date() });
}

function renderSaved(state) {
  const Sv = STR.saved;
  const tab = state.savedTab;
  const list = state.lists.find((l) => l.id === state.savedList);
  const ids = list ? list.shopIds : state.saved;
  const shops = ids.map((id) => shopById(state, id)).filter(Boolean);
  const visits = [...state.visits].sort((a, b) => b.at - a.at).map((visit) => ({ visit, shop: shopById(state, visit.shopId) }));
  let emptyHtml = '';
  if (tab === 'want' && !shops.length) {
    emptyHtml = list
      ? emptyTemplate({ title: Sv.listEmptyTitle, text: Sv.listEmptyText, tone: groupTone(list.group) })
      : emptyTemplate({ title: Sv.wantEmptyTitle, text: Sv.wantEmptyText, tone: 'pink', actions: [{ href: '#map', label: Sv.findNearby, primary: true }] });
  }
  if (tab === 'went' && !visits.length) {
    emptyHtml = emptyTemplate({
      title: Sv.wentEmptyTitle, text: Sv.wentEmptyText, tone: 'sun',
      actions: [{ href: '#map', label: Sv.findNearby, primary: true }, { action: 'pick-shop', label: Sv.addPast }],
    });
  }
  return savedTemplate({
    tab,
    wantCount: state.saved.length,
    wentCount: state.visits.length,
    lists: state.lists,
    currentList: state.savedList,
    shops,
    visits,
    emptyHtml,
    warning: state.storageOk ? '' : STR.common.storageError,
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
  if (!type) return noTypeEmpty();
  const max = state.profile.budgetMax;
  return meTemplate({
    type,
    stats: meStats(state.visits, state.saved),
    balance: balance(state.profile, state.prefs),
    budgetText: STR.me.budgetValue[max ?? 'any'] || STR.yen(max),
    changed: typeMayHaveChanged(state.profile, state.prefs),
    warning: state.storageOk ? '' : STR.common.storageError,
  });
}

function renderMonth(state) {
  const now = new Date();
  const summary = monthSummary(state.visits, state.shops, now);
  const t = jst(now);
  if (!summary) {
    return `<div class="page">${emptyTemplate({
      title: STR.month.emptyTitle, text: STR.month.emptyText, tone: 'sun',
      actions: [{ href: '#today', label: STR.month.toToday, primary: true }],
    })}</div>`;
  }
  return monthTemplate({ y: t.y, m: t.m, summary, typeName: typeOf(state, state.profile?.code)?.name || '' });
}

function renderPost(state) {
  return postTemplate({ draft: state.postDraft, built: buildEntry(state.postDraft), suggestHtml: postSuggestTemplate(postSuggest) });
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

  const current = route.name === 'shop' || route.name === 'visit' ? lastTabName : route.name;
  setHtml(els.tabbar, tabbarTemplate({ tabs: TABS, current, label: STR.tabs.navLabel, brand: STR.siteName, post: STR.tabs.post }));

  // ページ（スマホで地図の画面のときは描かない。PC では左の一覧として描く）
  const showPage = screen.view === 'page' || (wide && screen.split);
  if (showPage) {
    const changedPage = setHtml(els.page, screen.render(state));
    if (changed === 'route' && changedPage) {
      els.page.scrollTop = scrollMemory[routeKey(route)] || 0;
    }
  }

  // PC の右の列：地図を出さない画面では、おすすめのカード
  if (wide && !screen.split) {
    const type = typeOf(state, state.profile?.code);
    const top = state.shops.length ? todayRanking(state)[0] : null;
    setHtml(els.aside, asideTemplate({ type: ['me', 'type'].includes(route.name) ? null : type, hasType: !!type, top, showPost: route.name !== 'post' }));
  }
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
  setHtml(els.mapChips, quickChipsTemplate({ chips: QUICK_CHIPS, isOn: (c) => quickChipOn(c, state.filters) }));
  setHtml(els.mapControls, state.mapStatus === 'unavailable' ? '' : controlsTemplate());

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
  if (!config.mapsApiKey) { S.setMapStatus('unavailable', 'nokey'); return; }
  S.setMapStatus('loading');
  try {
    const el = await MapApi.initMap({
      apiKey: config.mapsApiKey,
      mapId: config.mapId,
      center: CAMPUS,
      campusLabel: STR.campusPinLabel,
      wide: isWide(),
      pinEdit: PIN_EDIT,
      onPinClick: onPinClick,
      onMapClick: () => S.selectShop(null),
      onFailure: (reason) => S.setMapStatus('unavailable', reason),
      onCampusMove: () => renderPinEdit(),
    });
    els.mapStage.append(el);
    if (S.getState().mapStatus !== 'unavailable') S.setMapStatus('ready');
    markersKey = '';
    placeMap(S.getState(), isWide());
    if (PIN_EDIT) renderPinEdit();
  } catch (err) {
    console.warn(err);
    S.setMapStatus('unavailable', err.reason || 'loadfail');
  }
}

function onPinClick(id) {
  const st = S.getState();
  if (isWide() || st.selectedId === id || st.route.name === 'shop') {
    location.hash = `#shop=${encodeURIComponent(id)}`;
    return;
  }
  S.selectShop(id);
  const shop = shopById(st, id);
  if (shop) MapApi.focus(shop);
}

function pinOf(shop) {
  const now = new Date();
  const closed = openState(shop, now) === 'closed';
  const price = shopPrice(shop);
  return {
    label: closed ? STR.map.pinClosed : (price !== null ? STR.yen(price) : shop.name),
    color: closed ? '' : (GROUPS[shop.group]?.color || '--c-surface-2'),
    closed,
  };
}

/** 地図を今の画面の場所に動かし、出すピンを決める */
function placeMap(state, wide) {
  if (!MapApi.isReady()) return;
  const route = state.route.name;
  const key = `${state.shops.length}:${new Date().getHours()}`;
  if (key !== markersKey) { MapApi.setMarkers(state.shops, pinOf); markersKey = key; }

  if (route === 'shop' && !wide) {
    const slot = els.page.querySelector('[data-map-slot]');
    if (slot) MapApi.attachTo(slot);
  } else {
    MapApi.attachTo(els.mapStage);
  }

  let ids;
  if (MAP_ROUTES.has(route)) ids = visibleShops(state).map((s) => s.id);
  else if (route === 'saved') ids = state.saved;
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

function downloadText(text, fileName) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function bounce(el) {
  if (!el || reducedMotion()) return;
  el.classList.remove('is-bounce');
  void el.offsetWidth;
  el.classList.add('is-bounce');
}

function toggleArr(arr, v) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

// ---------- 操作 ----------
const handlers = {
  back: () => goBack(),

  // 保存・リスト
  'toggle-save': ({ id }) => {
    const nowSaved = S.toggleSaved(id);
    requestAnimationFrame(() => bounce(document.querySelector(`.savebtn[data-id="${CSS.escape(id)}"]`)));
    if (!S.getState().storageOk) { showToast(STR.common.storageError); return; }
    showToast(nowSaved ? STR.detail.savedToast : STR.detail.unsavedToast,
      nowSaved ? { action: { action: 'pick-list', id, label: STR.detail.addToList } } : {});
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
    replaceRoute('#welcome');
  },
  'redo-welcome': () => { S.setWelcome({ step: 0, answers: {} }); location.hash = '#welcome'; },

  // 今日
  mood: ({ row, value }) => {
    const mood = { ...S.getState().mood };
    mood[row] = mood[row] === value ? '' : value;
    S.setMood(mood);
  },
  omakase: () => {
    const st = S.getState();
    const ranked = todayRanking(st).filter((s) => openState(s) !== 'closed').slice(0, 5);
    if (!ranked.length) return;
    const pool = ranked.length > 1 ? ranked.filter((s) => s.id !== todayRanking(st)[0]?.id) : ranked;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    flipNext = true;
    S.setTodayPick(pick.id);
    showToast(STR.today.omakaseDone(pick.name));
  },
  'dismiss-banner': ({ banner }) => {
    if (banner === 'visit') S.setVisitPrompt(null);
    if (banner === 'month') S.setMeta({ monthDismissed: monthKey() });
    if (banner === 'compare') S.setMeta({ compareWeek: weekKey() });
  },

  // マップ
  'quick-chip': ({ chip }) => {
    const c = QUICK_CHIPS.find((x) => x.id === chip);
    const values = { ...S.getState().filters };
    const on = quickChipOn(c, values);
    Object.entries(c.set).forEach(([k, v]) => { values[k] = on ? undefined : v; });
    S.setFilters(values);
  },
  sort: ({ sort }) => S.setSort(sort),
  locate: async () => {
    showToast(STR.map.locating);
    try {
      await MapApi.showUserLocation();
    } catch (err) {
      showToast(err.code === 'denied' ? STR.map.locateDenied : err.code === 'unsupported' ? STR.map.locateUnsupported : STR.map.locateFailed);
    }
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
  'apply-filter': () => { S.commitFilterDraft(); goBack('#map'); },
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
    confetti();
    showToast(S.getState().storageOk ? STR.visit.done : STR.common.storageError);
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
        label: `${STR.welcome.resultLabel}・${type.code}`, name: type.name, axes: type.axes, catchText: type.catch,
        dishName: type.dish, desc: type.desc, tone: groupTone(groupOfType(type.code)), footer: STR.siteName,
      });
      await saveCanvas(canvas, `kinugasa-gohan-type-${type.code}.png`);
      showToast(STR.welcome.imageSaved);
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
  'post-choice': ({ field, value }) => {
    const cur = S.getState().postDraft[field] || '';
    S.updatePostDraft({ [field]: cur === value ? '' : value });
  },
  'post-copy': async () => {
    const built = buildEntry(S.getState().postDraft);
    if (!built.ok) return;
    showToast(await copyText(built.json) ? STR.post.copied : STR.post.copyFailed);
  },
  'post-download': () => {
    const built = buildEntry(S.getState().postDraft);
    if (!built.ok) return;
    downloadText(`${built.json}\n`, `${built.entry.id}.json`);
    showToast(STR.post.downloaded);
  },
  'post-issue': () => {
    const built = buildEntry(S.getState().postDraft);
    if (!built.ok) return;
    window.open(issueUrl(STR.post.issueTitle(built.entry.name), STR.post.issueBody(built.json)), '_blank', 'noopener');
  },
  'post-clear': () => { postSuggest = { status: 'idle', items: [] }; S.clearPostDraft(); showToast(STR.post.cleared); },
  'post-pick-place': async ({ index }) => {
    const s = postSuggest.items[Number(index)];
    if (!s) return;
    try {
      const d = await placeDetail(s);
      postSuggest = { status: 'idle', items: [] };
      S.updatePostDraft({ name: s.name, mapUrl: placeUrl(s.name, s.id), mapAuto: 'place', placeId: s.id, lat: d.lat, lng: d.lng, address: d.address });
      refreshPostParts();
      showToast(STR.post.placeChosen(s.name));
    } catch (err) {
      console.warn('places:', err?.message || err);
      showToast(STR.post.placeFailed);
    }
  },
  'post-reset-place': () => {
    const name = String(S.getState().postDraft.name || '').trim();
    S.updatePostDraft({ mapUrl: name ? searchUrl(name) : '', mapAuto: name ? 'search' : '', lat: undefined, lng: undefined, address: '', placeId: '' });
    $('post-name')?.focus();
    if (name) onPostNameInput(name);
    refreshPostParts();
  },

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
      title: M.cardTitle(t.y, t.m),
      count: summary.shopCount,
      countUnit: M.countUnit,
      top: [M.topShop, summary.topShop.name, M.topCount(summary.topCount)],
      facts: [
        [M.style, M.styleValue[summary.topStyle] || summary.topStyle],
        [M.firstTastes, M.firstValue(summary.firstTastes)],
      ],
      typeName: typeOf(st, st.profile?.code)?.name || '',
      footer: M.footer,
      image: summary.topShop.picks?.[0]?.image || '',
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
  if (kind === 'search') S.setQuery(el.value);
  else if (kind === 'visit-other') S.updateVisitDraft({ other: el.value }, { silent: true });
  else if (kind === 'visit-note') S.updateVisitDraft({ note: el.value }, { silent: true });
  else if (kind === 'dialog-name') dialogDraft.name = el.value;
  else if (kind === 'dialog-shop-q') {
    dialogDraft.q = el.value;
    setHtml($('dlg-shop-list'), pickShopRows(pickShopResults(st, el.value)));
  } else if (el.dataset.post) {
    const field = el.dataset.post;
    const patch = { [field]: el.value };
    // リンクを自分で書き替えたら、自動で入れた場所は使わない
    if (field === 'mapUrl') Object.assign(patch, { mapAuto: '', lat: undefined, lng: undefined, address: '', placeId: '' });
    S.updatePostDraft(patch, { silent: true });
    if (field === 'name') onPostNameInput(el.value);
    refreshPostParts();
  }
}

// ---------- 投稿：店名から Googleマップの場所を探す ----------
let postSuggest = { status: 'idle', items: [] };
let postSearchTimer = null;
let postSearchSeq = 0;

/** リンク欄・場所の状態・班に届く内容を、入力欄は描き直さずに更新する */
function refreshPostParts() {
  const draft = S.getState().postDraft;
  const urlInput = $('post-mapUrl');
  if (urlInput && document.activeElement !== urlInput && urlInput.value !== (draft.mapUrl || '')) urlInput.value = draft.mapUrl || '';
  if ($('post-place')) setHtml($('post-place'), postPlaceTemplate({ draft }));
  if ($('post-out')) setHtml($('post-out'), postOutputTemplate({ built: buildEntry(draft) }));
  if ($('post-suggest')) setHtml($('post-suggest'), postSuggestTemplate(postSuggest));
}

function onPostNameInput(value) {
  const name = value.trim();
  const draft = S.getState().postDraft;
  // リンクが空か、自動で作った検索リンクなら、店名から作り直す（お金のかからないリンク）
  if (!draft.mapUrl || draft.mapAuto === 'search') {
    S.updatePostDraft(name ? { mapUrl: searchUrl(name), mapAuto: 'search' } : { mapUrl: '', mapAuto: '' }, { silent: true });
  }
  clearTimeout(postSearchTimer);
  const seq = ++postSearchSeq;
  if (name.length < SEARCH_MIN_CHARS || !placesUsable(config.mapsApiKey)) {
    postSuggest = { status: 'idle', items: [] };
    return;
  }
  postSearchTimer = setTimeout(async () => {
    postSuggest = { status: 'loading', items: [] };
    refreshPostParts();
    try {
      const items = await suggestPlaces(config.mapsApiKey, name);
      if (seq !== postSearchSeq) return;
      postSuggest = { status: items.length ? 'list' : 'none', items };
    } catch (err) {
      console.warn('places:', err?.message || err);
      if (seq !== postSearchSeq) return;
      postSuggest = { status: 'idle', items: [] }; // 使えないときは、店名からの検索リンクだけにする
    }
    refreshPostParts();
  }, SEARCH_DELAY_MS);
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
  useInlineSprite(await loadIconSprite());
  if (USE_SAMPLE) document.body.insertAdjacentHTML('beforeend', `<span class="sample-badge">${esc(STR.sampleBadge)}</span>`);

  const root = els.app;
  bindActions(document.body, handlers);
  bindLongPress(root);
  document.body.addEventListener('input', onInput);
  document.body.addEventListener('submit', (e) => {
    if (e.target.matches('[data-action-submit="search"]')) { e.preventDefault(); document.activeElement?.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (S.getState().dialog) closeDialog();
    else if (S.getState().route.name === 'filter') goBack('#map');
  });
  wideQuery.addEventListener('change', () => { markersKey = ''; render(S.getState(), 'route'); });

  S.subscribe(render);

  // はじめて開いた人は、はじめの5問へ
  const st = S.getState();
  if (!st.profile && (!location.hash || location.hash === '#today')) history.replaceState(null, '', '#welcome');
  history.replaceState({ kgmDepth: 0 }, '');
  window.addEventListener('hashchange', onHashChange);
  enterRoute(parseRoute(location.hash));

  const [cfg, types] = await Promise.all([loadConfig(), loadTypes()]);
  config = cfg;
  configLoaded = true;
  S.setTypes(types);
  try {
    S.setShops(await loadShops({ sample: USE_SAMPLE }));
  } catch (err) {
    console.warn(err);
    S.setLoadError();
  }
  booted = true;
  checkVisitPrompt();
  render(S.getState(), 'route');
}

boot();
