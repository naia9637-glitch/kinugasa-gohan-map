// app.js — 起動と画面の切り替え（ルーティング）
// URL の # で画面を切り替える：#map / #list / #saved / #shop=店ID

import { STR } from './strings.js';
import { TABS } from './tabs.js';
import { FILTERS, genreColor } from './filters.js';
import { CAMPUS, loadConfig, loadShops, filterShops, sortShops, openState } from './data.js';
import * as S from './state.js';
import * as MapApi from './map.js';
import { bindActions } from './actions.js';
import { renderTabbar } from './ui/tabbar.js';
import { chipsTemplate, sortTemplate } from './ui/chips.js';
import { cardsTemplate } from './ui/card.js';
import { emptyTemplate } from './ui/empty.js';
import { listTemplate } from './ui/list.js';
import { savedTemplate } from './ui/saved.js';
import { detailTemplate, detailNotFoundTemplate } from './ui/detail.js';
import { sheetTemplate, createSheet } from './ui/sheet.js';
import { loadingTemplate, controlsTemplate, fallbackTemplate } from './ui/mapview.js';
import { appbarTemplate } from './ui/appbar.js';
import { showToast } from './ui/toast.js';

// ---------- 準備 ----------
const USE_SAMPLE = new URLSearchParams(location.search).get('sample') === '1';
// PC の切り替え幅は index.html の <link id="bp-wide" media="..."> の1か所だけ
const wideQuery = window.matchMedia(document.getElementById('bp-wide').media);
const isWide = () => wideQuery.matches;

const $ = (id) => document.getElementById(id);
const els = {
  app: $('app'), appbar: $('appbar'), tabbar: $('tabbar'), side: $('side'),
  mapview: $('mapview'), mapChips: $('map-chips'), mapStage: $('map-stage'),
  mapStatus: $('map-status'), mapControls: $('map-controls'), sheet: $('sheet'),
};

let config = { mapsApiKey: '', mapId: '' };
let lastTab = 'map';
let depth = 0;                   // このサイトの中で何画面すすんだか（「戻る」ボタン用）
let renderedSide = '';           // 今、左（一覧側）に出している画面
let renderedSheetKey = '';
const scrollMemory = {};

// 画面の一覧。
// 別ページへ飛ぶタブ（tabs.js で href を書いたもの）は tabs.js に1行足すだけでよい。
// このサイトの中に画面を作るときは、ここにも同じ名前で描画の関数を1つ足す。
const SCREENS = {
  map: null,          // マップはスマホでは地図だけ（PC では左に一覧を出す）
  list: renderList,
  saved: renderSaved,
  shop: renderDetail,
};

// ---------- ルーティング ----------
function parseRoute(hash) {
  let h = (hash || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch { /* そのまま使う */ }
  if (h.startsWith('shop=')) return { name: 'shop', id: h.slice(5) };
  if (Object.prototype.hasOwnProperty.call(SCREENS, h)) return { name: h };
  return { name: 'map' };
}

// 履歴の1つ1つに「何画面目か」を覚えさせる。ブラウザの「戻る」でも正しく数えられる。
function onHashChange() {
  const d = history.state?.kgmDepth;
  if (typeof d === 'number') depth = d;
  else { depth += 1; history.replaceState({ kgmDepth: depth }, ''); }
  S.setRoute(parseRoute(location.hash));
}

function goBack() {
  if (depth > 0) history.back();
  else location.hash = lastTab === 'map' || lastTab === 'shop' ? '#map' : `#${lastTab}`;
}

// ---------- 計算済みのデータ ----------
function visibleShops(state) {
  return sortShops(filterShops(state.shops, FILTERS, state.filters, new Date()), state.sort);
}

const cardText = {
  ...STR.card, walk: STR.walk, budget: STR.budget, yen: STR.yen, status: STR.status, openInMaps: STR.map.openShop,
};

function cardItems(shops, state, { withMapLink = false } = {}) {
  const now = new Date();
  return shops.map((shop) => ({
    shop,
    saved: state.saved.includes(shop.id),
    status: openState(shop, now),
    mapUrl: withMapLink ? MapApi.mapsSearchUrl(shop) : '',
    text: cardText,
  }));
}

function chipsHtml(state) {
  return chipsTemplate({
    filters: FILTERS, values: state.filters, shops: state.shops,
    labels: { group: STR.filters.groupLabel, clear: STR.filters.clear },
  });
}

function shopListBody(state, shops, opts) {
  if (state.loadError) return emptyTemplate({ title: STR.list.loadErrorTitle, text: STR.list.loadErrorText });
  if (!state.shops.length) return emptyTemplate({ title: STR.list.noDataTitle, text: STR.list.noDataText });
  if (!shops.length) return emptyTemplate({ title: STR.list.emptyTitle, text: STR.list.emptyText });
  return cardsTemplate(cardItems(shops, state, opts));
}

// ---------- 画面ごとの描画 ----------
function renderList(state) {
  const shops = visibleShops(state);
  return listTemplate({
    catchText: STR.catch,
    title: STR.list.title,
    countText: state.shops.length ? STR.list.count(shops.length, state.shops.length) : '',
    chipsHtml: chipsHtml(state),
    sortHtml: sortTemplate({
      sort: state.sort, label: STR.sort.label,
      options: [{ value: 'distance', label: STR.sort.distance }, { value: 'price', label: STR.sort.price }],
    }),
    bodyHtml: shopListBody(state, shops),
  });
}

function renderSaved(state) {
  const shops = state.saved.map((id) => state.shops.find((s) => s.id === id)).filter(Boolean);
  return savedTemplate({
    title: STR.saved.title,
    hint: STR.saved.hint,
    warning: state.storageOk ? '' : STR.saved.storageError,
    bodyHtml: shops.length
      ? cardsTemplate(cardItems(shops, state))
      : emptyTemplate({ title: STR.saved.emptyTitle, text: STR.saved.emptyText }),
  });
}

function renderDetail(state) {
  const shop = state.shops.find((s) => s.id === state.route.id);
  if (!shop) {
    return detailNotFoundTemplate({
      t: STR.detail,
      emptyHtml: emptyTemplate({ title: STR.detail.notFoundTitle, text: STR.detail.notFoundText, action: { href: '#list', label: STR.detail.toList } }),
    });
  }
  return detailTemplate({
    shop,
    saved: state.saved.includes(shop.id),
    status: openState(shop, new Date()),
    showMap: state.mapStatus !== 'unavailable',
    mapsUrl: MapApi.mapsSearchUrl(shop),
    routeUrl: MapApi.directionsUrl(CAMPUS, shop),
    checkedAt: STR.checkedAt(shop.checkedAt),
    t: STR.detail,
    s: STR,
  });
}

/** 左（スマホでは画面全体）に出す画面 */
function renderSide(state) {
  const route = state.route;
  const name = route.name === 'map' ? (isWide() ? 'list' : '') : route.name;
  const key = name === 'shop' ? `shop=${route.id}` : name;
  const same = key === renderedSide;
  const prevTop = els.side.scrollTop;
  if (!same && renderedSide) scrollMemory[renderedSide] = prevTop;
  const fn = SCREENS[name];
  els.side.innerHTML = fn ? fn(state) : '';
  els.side.scrollTop = same ? prevTop : (scrollMemory[key] || 0);
  renderedSide = key;
}

/** 地図の側：チップ・読み込み中・代わりの表示・シート */
function renderMapPane(state) {
  const fallback = state.mapStatus === 'unavailable';
  els.mapview.classList.toggle('mapview--fallback', fallback);
  els.mapChips.innerHTML = chipsHtml(state);

  if (fallback) {
    const shops = visibleShops(state);
    els.mapStatus.innerHTML = fallbackTemplate({
      title: STR.map.fallbackTitle,
      text: STR.map.fallbackText[state.mapReason] || STR.map.fallbackText.auth,
      linkHref: MapApi.mapsSearchUrl(CAMPUS),
      linkLabel: STR.map.openArea,
      listHtml: shopListBody(state, shops, { withMapLink: true }),
    });
  } else if (state.mapStatus === 'loading') {
    els.mapStatus.innerHTML = loadingTemplate({ text: STR.map.loading });
  } else {
    els.mapStatus.innerHTML = '';
  }
  els.mapControls.innerHTML = state.mapStatus === 'ready' ? controlsTemplate({ locateLabel: STR.map.locate }) : '';

  // シート
  const shop = state.route.name !== 'shop' && !fallback && state.selectedId
    ? state.shops.find((s) => s.id === state.selectedId) : null;
  if (shop) {
    const key = `${shop.id}`;
    const html = sheetTemplate({ shop, status: openState(shop, new Date()), t: STR.sheet, s: STR });
    if (key !== renderedSheetKey || sheet.state === 'closed') sheet.show(html);
    renderedSheetKey = key;
  } else if (sheet.state !== 'closed') {
    sheet.hide();
    renderedSheetKey = '';
  }
  els.mapview.classList.toggle('mapview--sheet-open', sheet.state !== 'closed');

  if (state.mapStatus === 'ready') {
    MapApi.showOnly(visibleShops(state).map((s) => s.id));
    MapApi.setActive(state.selectedId);
  }
}

// ---------- 地図の読み込み（マップか詳細を開いたときだけ） ----------
function needsMap(route) {
  return route.name === 'map' || route.name === 'shop' || isWide();
}

async function ensureMap() {
  const state = S.getState();
  if (state.mapStatus !== 'idle' || !needsMap(state.route)) return;
  if (!config.mapsApiKey) { S.setMapStatus('unavailable', 'nokey'); return; }
  S.setMapStatus('loading');
  try {
    const el = await MapApi.initMap({
      apiKey: config.mapsApiKey,
      mapId: config.mapId,
      center: CAMPUS,
      campusLabel: STR.campusShort,
      wide: isWide(),
      onPinClick: (id) => S.selectShop(id),
      onMapClick: () => S.selectShop(null),
      onFailure: (reason) => S.setMapStatus('unavailable', reason),
    });
    els.mapStage.append(el);
    MapApi.setMarkers(S.getState().shops, (shop) => genreColor(shop.genre));
    if (S.getState().mapStatus === 'loading') S.setMapStatus('ready');
  } catch (err) {
    S.setMapStatus('unavailable', err?.reason || 'loadfail');
  }
}

/** 地図を置く場所を決める（スマホの詳細では詳細の中の小さな枠へ、それ以外は地図の画面へ） */
function placeMap(state) {
  if (state.mapStatus !== 'ready') return;
  const route = state.route;
  const shop = route.name === 'shop' ? state.shops.find((s) => s.id === route.id) : null;
  const slot = els.side.querySelector('[data-map-slot]');
  if (shop && slot && !isWide()) MapApi.attachTo(slot);
  else MapApi.attachTo(els.mapStage);
  if (shop) {
    MapApi.setActive(shop.id);
    MapApi.focus({ lat: shop.lat, lng: shop.lng }, 17);
  }
}

// ---------- 全体の描画 ----------
function render(state, changed) {
  const route = state.route;
  if (route.name !== 'shop') lastTab = route.name;
  els.app.dataset.route = route.name;
  renderTabbar(els.tabbar, { tabs: TABS, current: route.name === 'shop' ? lastTab : route.name, label: STR.tabs.navLabel });

  // 地図の状態だけが変わったときは、一覧側は描き直さない（詳細の地図枠を保つため）
  if (changed !== 'selected' && (changed !== 'map' || route.name === 'shop')) renderSide(state);
  renderMapPane(state);
  ensureMap();
  if (changed === 'route' || changed === 'map' || changed === 'shops' || changed === 'saved') placeMap(state);
}

// ---------- 操作 ----------
const handlers = {
  'toggle-filter': ({ filter }) => S.toggleFilter(filter),
  'set-filter': ({ filter }, el) => S.setFilter(filter, el.value),
  'clear-filters': () => S.clearFilters(),
  sort: ({ sort }) => S.setSort(sort),
  'toggle-save': ({ id }) => {
    const saved = S.toggleSaved(id);
    if (S.getState().storageOk) showToast(saved ? STR.detail.savedToast : STR.detail.unsavedToast);
    else showToast(STR.saved.storageError);
  },
  back: () => goBack(),
  'close-sheet': () => S.selectShop(null),
  locate: async () => {
    showToast(STR.map.locating);
    try {
      await MapApi.showUserLocation();
    } catch (err) {
      const msg = { denied: STR.map.locateDenied, unsupported: STR.map.locateUnsupported }[err.code] || STR.map.locateFailed;
      showToast(msg, 4000);
    }
  },
};

// ---------- 起動 ----------
let sheet;

async function boot() {
  document.title = USE_SAMPLE ? `${STR.siteName}（${STR.sampleBadge}）` : STR.siteName;
  els.appbar.innerHTML = appbarTemplate({ name: STR.siteName, catchText: STR.catch, badge: USE_SAMPLE ? STR.sampleBadge : '' });
  sheet = createSheet(els.sheet, { onClose: () => S.selectShop(null) });
  bindActions(document.body, handlers);
  S.initSaved();
  depth = typeof history.state?.kgmDepth === 'number' ? history.state.kgmDepth : 0;
  history.replaceState({ kgmDepth: depth }, '');
  S.setRoute(parseRoute(location.hash));

  const [cfg] = await Promise.all([
    loadConfig(),
    loadShops({ sample: USE_SAMPLE }).then(S.setShops).catch((err) => { console.warn(err); S.setLoadError(); }),
  ]);
  config = cfg;

  S.subscribe(render);
  render(S.getState(), 'route');

  window.addEventListener('hashchange', onHashChange);
  wideQuery.addEventListener('change', () => { renderedSide = ''; render(S.getState(), 'route'); });
}

boot();
