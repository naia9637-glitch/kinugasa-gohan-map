// map.js — Googleマップ（Maps JavaScript API）まわりだけ
// 診断サイトに移すときは、このファイルと ui/pin.js、css/components/pin.css を持っていけば動く。
//
// 使い方：
//   await initMap({ apiKey, mapId, center, campusLabel, onPinClick, onMapClick, onFailure })
//   setMarkers(shops, colorTokenOf)   店のピンを立てる（色は tokens.css の変数名）
//   showOnly(ids)                     見せるピンを絞る
//   attachTo(element)                 地図をその要素の中へ動かす（地図は1つを使い回す）
//   focus({lat,lng}, zoom) / setActive(id) / showUserLocation()

import { createShopPin, createCampusPin, createUserPin } from './ui/pin.js';

let map = null;
let mapEl = null;
let AdvancedMarker = null;
const markers = new Map(); // id -> { marker, el }
let userMarker = null;
let activeId = null;
let failed = false;
let onFailureCb = () => {};
let pinClickCb = () => {};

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

function loadScript(apiKey) {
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

export async function initMap({ apiKey, mapId, center, zoom = 16, campusLabel, wide = false, onPinClick, onMapClick, onFailure }) {
  onFailureCb = onFailure || onFailureCb;
  // キーが使えないとき（制限・無効・請求の問題など）に Google が呼ぶ関数
  window.gm_authFailure = () => fail('auth');

  await loadScript(apiKey);
  const [{ Map: GMap }, { AdvancedMarkerElement }] = await Promise.all([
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
    // Map ID が空のときは Google の見本の ID を使う（色を落とすスタイルは効かない）
    mapId: mapId || 'DEMO_MAP_ID',
    disableDefaultUI: true,
    zoomControl: wide,
    clickableIcons: false,
    gestureHandling: 'greedy',
  });

  const timer = setTimeout(() => fail('loadfail'), LOAD_TIMEOUT_MS);
  map.addListener('tilesloaded', () => clearTimeout(timer));
  map.addListener('click', () => onMapClick?.());

  // キャンパスのピン（店とは違う形）
  new AdvancedMarker({ map, position: center, title: campusLabel, content: createCampusPin(campusLabel), zIndex: 1000 });

  markers.clear();
  pinClickCb = onPinClick || pinClickCb;
  return mapEl;
}

export function isReady() { return !!map && !failed; }

export function setMarkers(shops, colorTokenOf) {
  if (!map) return;
  markers.forEach(({ marker }) => { marker.map = null; });
  markers.clear();
  shops.forEach((shop) => {
    const el = createShopPin(shop.name);
    // ピンの色は tokens.css の値を読んで使う
    el.style.setProperty('--pin-fill', readToken(colorTokenOf(shop)));
    const marker = new AdvancedMarker({ map, position: { lat: shop.lat, lng: shop.lng }, title: shop.name, content: el });
    marker.addListener('click', () => pinClickCb(shop.id));
    markers.set(shop.id, { marker, el });
  });
  setActive(activeId);
}

export function showOnly(ids) {
  if (!map) return;
  const keep = new Set(ids);
  markers.forEach(({ marker }, id) => { marker.map = keep.has(id) ? map : null; });
}

export function setActive(id) {
  activeId = id;
  markers.forEach(({ el, marker }, key) => {
    el.classList.toggle('pin--active', key === id);
    marker.zIndex = key === id ? 999 : null;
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

export function showUserLocation() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) { reject(Object.assign(new Error('unsupported'), { code: 'unsupported' })); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (map) {
          if (!userMarker) userMarker = new AdvancedMarker({ map, position, content: createUserPin(), zIndex: 1001 });
          else userMarker.position = position;
          map.panTo(position);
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

export function directionsUrl(from, to) {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat}%2C${from.lng}&destination=${to.lat}%2C${to.lng}&travelmode=walking`;
}
