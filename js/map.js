// map.js — Googleマップ（Maps JavaScript API）まわりだけ
// 診断サイトに移すときは、このファイルと ui/pin.js、css/components/pin.css を持っていけば動く。
//
// 使い方：
//   await initMap({ apiKey, mapId, center, campusLabel, onPinClick, onMapClick, onFailure })
//   setMarkers(shops, pinOf)          店のピンを立てる。pinOf(shop) → { label, closed, iconName }
//   showOnly(ids)                     見せるピンを絞る
//   attachTo(element)                 地図をその要素の中へ動かす（地図は1つを使い回す）
//   focus({lat,lng}, zoom) / setActive(id) / showUserLocation()

import { createShopPin, createCampusPin, createUserPin, createRingLabel, setCampusOffset } from './ui/pin.js';
import { CAMPUS_PIN, CAMPUS_PIN_OFFSET, CAMPUS_LABEL_MIN_ZOOM } from './campus.js';

let map = null;
let mapEl = null;
let AdvancedMarker = null;
const markers = new Map(); // id -> { marker, el }
let userMarker = null;
let activeId = null;
let failed = false;
let onFailureCb = () => {};
let pinClickCb = () => {};
let placesBusy = false;
/** 店名の候補を探している間は、キーの問題を地図の失敗として扱わない（places.js が使う） */
export function setPlacesBusy(on) { placesBusy = on; }
let campusMarker = null;
let campusEl = null;
let campusOffset = { ...CAMPUS_PIN_OFFSET };

const LOAD_TIMEOUT_MS = 15000;

/** tokens.css の CSS 変数の値を読む */
function readToken(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function fail(reason) {
  if (failed) return;
  failed = true;
  onFailureCb(reason);
}

/** Maps JavaScript API の読み込みだけ（地図は作らない。地図の読み込み回数には数えられない） */
export function loadMapsScript(apiKey) {
  return new Promise((resolve, reject) => {
    if (window.google?.maps?.importLibrary) { resolve(); return; }
    const cb = `__kgmReady${Date.now()}`;
    window[cb] = () => { delete window[cb]; resolve(); };
    const params = new URLSearchParams({
      key: apiKey, v: 'weekly', loading: 'async', libraries: 'marker', language: 'ja', region: 'JP', callback: cb,
    });
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    s.async = true;
    s.onerror = () => reject(Object.assign(new Error('script'), { reason: 'loadfail' }));
    document.head.append(s);
  });
}

/** Google が地図の中に出すエラー表示（上限超え・キーの問題など）を見張る */
function watchForErrors(el) {
  const check = () => {
    const err = el.querySelector('.gm-err-container, .gm-err-content, .dismissButton');
    if (err) {
      const text = el.textContent || '';
      fail(/quota|上限|exceeded/i.test(text) ? 'quota' : 'auth');
      return true;
    }
    return false;
  };
  const obs = new MutationObserver(() => { if (check()) obs.disconnect(); });
  obs.observe(el, { childList: true, subtree: true });
}

export async function initMap({ apiKey, mapId, center, zoom = 16, campusLabel, wide = false, pinEdit = false, onPinClick, onMapClick, onFailure, onCampusMove, rings = [] }) {
  onFailureCb = onFailure || onFailureCb;
  // キーが使えないとき（制限・無効・請求の問題など）に Google が呼ぶ関数
  window.gm_authFailure = () => { if (!placesBusy) fail('auth'); };

  await loadMapsScript(apiKey);
  const [{ Map: GMap, Circle }, { AdvancedMarkerElement }] = await Promise.all([
    google.maps.importLibrary('maps'),
    google.maps.importLibrary('marker'),
  ]);
  AdvancedMarker = AdvancedMarkerElement;

  mapEl = document.createElement('div');
  mapEl.className = 'gmap';
  watchForErrors(mapEl);

  map = new GMap(mapEl, {
    center,
    zoom,
    // Map ID が空のときは Google の見本の ID を使う（スタイルは効かない）
    mapId: mapId || 'DEMO_MAP_ID',
    disableDefaultUI: true,
    zoomControl: wide,
    clickableIcons: false,
    gestureHandling: 'greedy',
  });

  const timer = setTimeout(() => fail('loadfail'), LOAD_TIMEOUT_MS);
  map.addListener('tilesloaded', () => clearTimeout(timer));
  map.addListener('click', () => onMapClick?.());

  // キャンパスのピン（店とは違う形）。
  // collisionBehavior は REQUIRED（何も指定しないときと同じ）。地図の「立命館大学」の文字を消さないため、
  // REQUIRED_AND_HIDES_OPTIONAL は使わない。
  campusEl = createCampusPin({ label: campusLabel, offset: campusOffset });
  campusMarker = new AdvancedMarker({
    map,
    position: CAMPUS_PIN,
    title: campusLabel.join(''),
    content: campusEl,
    zIndex: 1000,
    collisionBehavior: google.maps.CollisionBehavior?.REQUIRED ?? 'REQUIRED',
    gmpDraggable: pinEdit,
  });
  map.addListener('zoom_changed', layoutLabels);
  const updateCampusSize = () => campusEl.classList.toggle('campus-pin--small', (map.getZoom() ?? zoom) < CAMPUS_LABEL_MIN_ZOOM);
  map.addListener('zoom_changed', updateCampusSize);
  updateCampusSize();
  if (pinEdit) {
    campusMarker.addListener('dragend', () => onCampusMove?.(campusPosition()));
  }

  // 徒歩○分で行ける範囲の輪（rings: [{ meters, label }]）
  rings.forEach(({ meters, label }) => {
    if (Circle) new Circle({ map, center, radius: meters, strokeColor: readToken('--c-ink'), strokeOpacity: 0.55, strokeWeight: 1.5, fillOpacity: 0, clickable: false });
    const south = { lat: center.lat - meters / 111320, lng: center.lng };
    new AdvancedMarker({ map, position: south, content: createRingLabel(label), zIndex: 1 });
  });

  markers.clear();
  pinClickCb = onPinClick || pinClickCb;
  return mapEl;
}

export function isReady() { return !!map && !failed; }

/** キャンパスのピンの今の位置（?pinedit=1 で動かしたあと） */
export function campusPosition() {
  const p = campusMarker?.position;
  if (!p) return { ...CAMPUS_PIN };
  return { lat: typeof p.lat === 'function' ? p.lat() : p.lat, lng: typeof p.lng === 'function' ? p.lng() : p.lng };
}

/** 今の札をずらす量 */
export function campusOffsetDefault() { return { ...campusOffset }; }

/** 札をずらす量を変える（?pinedit=1 の矢印） */
export function setCampusPinOffset(offset) {
  campusOffset = { ...offset };
  if (campusEl) setCampusOffset(campusEl, campusOffset);
}

export function setMarkers(shops, pinOf) {
  if (!map) return;
  markers.forEach(({ marker }) => { marker.map = null; });
  markers.clear();
  shops.forEach((shop) => {
    const p = pinOf(shop);
    const el = createShopPin({ shop, ...p });
    const marker = new AdvancedMarker({ map, position: { lat: shop.lat, lng: shop.lng }, title: shop.name, content: el });
    marker.addListener('click', () => pinClickCb(shop.id));
    markers.set(shop.id, { marker, el, shop, closed: p.closed, width: 48 + [...p.label].reduce((n, c) => n + (c > '\u007f' ? 14 : 9), 0) });
  });
  setActive(activeId);
  layoutLabels();
}

// 値段の文字は、大学に近い開いている店から順に、ほかのピンと重ならないものだけ出す。
// 拡大すると間があいて、出る数が増える。
const PIN_R = 20;        // 絵だけのピンの半分の大きさ（px）
const CLOSED_R = 15;     // 閉まっている店のピン
function layoutLabels() {
  if (!map) return;
  const size = 256 * 2 ** (map.getZoom() ?? 16);
  const px = ({ lat, lng }) => {
    const s = Math.sin((lat * Math.PI) / 180);
    return { x: size * (lng / 360 + 0.5), y: size * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) };
  };
  const shown = [...markers.values()].filter((m) => m.marker.map).map((m) => ({ ...m, ...px(m.shop) }));
  const campus = px(CAMPUS_PIN);
  const boxes = [{ x: campus.x, y: campus.y - 24, w: 36, h: 24 }];
  const hit = (a, b) => Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h;
  shown.sort((a, b) => a.shop.distance - b.shop.distance).forEach((m) => {
    const box = { x: m.x, y: m.y, w: m.width / 2, h: PIN_R };
    const free = !m.closed && !boxes.some((b) => hit(box, b))
      && !shown.some((o) => o !== m && hit(box, { x: o.x, y: o.y, w: o.closed ? CLOSED_R : PIN_R, h: o.closed ? CLOSED_R : PIN_R }));
    m.el.classList.toggle('pin--label', free);
    if (free) boxes.push(box);
  });
}

export function showOnly(ids) {
  if (!map) return;
  const keep = new Set(ids);
  markers.forEach(({ marker }, id) => { marker.map = keep.has(id) ? map : null; });
  layoutLabels();
}

export function setActive(id) {
  activeId = id;
  markers.forEach(({ el, marker, closed }, key) => {
    el.classList.toggle('pin--active', key === id);
    marker.zIndex = key === id ? 999 : closed ? 2 : 3;
  });
}

export function attachTo(container) {
  if (mapEl && container && mapEl.parentElement !== container) container.append(mapEl);
}

export function focus(position, zoom) {
  if (!map) return;
  map.panTo(position);
  if (zoom) map.setZoom(zoom);
}

/** 今いる所を調べて返す。地図があれば丸を置く（move: 地図をそこへ動かす） */
export function showUserLocation({ move = true } = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) { reject(Object.assign(new Error('unsupported'), { code: 'unsupported' })); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (map) {
          if (!userMarker) userMarker = new AdvancedMarker({ map, position, content: createUserPin(), zIndex: 1001 });
          else userMarker.position = position;
          if (move) map.panTo(position);
        }
        resolve(position);
      },
      (err) => reject(Object.assign(new Error('geo'), { code: err.code === 1 ? 'denied' : 'failed' })),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

// ---- 地図を使わずに Googleマップを開くリンク（キーが無くても使える） ----
export function mapsSearchUrl({ lat, lng }) {
  return `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`;
}

/** 出発を書かないので、開いた人の今いる所からの道になる */
export function directionsUrl(to) {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat}%2C${to.lng}&travelmode=walking`;
}
