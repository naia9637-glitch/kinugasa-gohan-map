// map.js — Googleマップ（Maps JavaScript API）まわりだけ
// 診断サイトに移すときは、このファイルと ui/pin.js、css/components/pin.css を持っていけば動く。
//
// 使い方：
//   await initMap({ apiKey, mapId, center, campusLabel, onPinClick, onMapClick, onFailure })
//   setMarkers(shops, pinOf)          店のピンを立てる。pinOf(shop) → { label, closed, iconName }
//   showOnly(ids)                     見せるピンを絞る
//   attachTo(element)                 地図をその要素の中へ動かす（地図は1つを使い回す）
//   focus({lat,lng}, zoom) / setActive(id) / showUserLocation()

import { createShopPin, createClusterPin, createCampusPin, createUserPin, createRingLabel, setCampusOffset, setPinShift } from './ui/pin.js';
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
const ringParts = [];   // 徒歩圏の円と、その文字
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

export async function initMap({ apiKey, mapId, center, zoom = 16, campusLabel, clusterLabel, wide = false, pinEdit = false, onPinClick, onMapClick, onFailure, onCampusMove, rings = [] }) {
  onFailureCb = onFailure || onFailureCb;
  clusterLabelOf = clusterLabel || clusterLabelOf;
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
    zoomControlOptions: { position: google.maps.ControlPosition?.LEFT_BOTTOM }, // 右下は「現在地」のボタン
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
  map.addListener('idle', () => layoutPins());
  map.addListener('zoom_changed', () => { if (Math.abs((map.getZoom() ?? zoom) - layoutZoom) >= 0.5) layoutPins(); });
  const updateCampusSize = () => campusEl.classList.toggle('campus-pin--small', (map.getZoom() ?? zoom) < CAMPUS_LABEL_MIN_ZOOM);
  map.addListener('zoom_changed', updateCampusSize);
  updateCampusSize();
  if (pinEdit) {
    campusMarker.addListener('dragend', () => onCampusMove?.(campusPosition()));
  }

  // 徒歩○分で行ける範囲の輪（rings: [{ meters, label }]）
  rings.forEach(({ meters, label }) => {
    // スマホは、細く薄くして、店のピンを主役にする
    const line = wide ? { strokeOpacity: 0.55, strokeWeight: 1.5 } : { strokeOpacity: 0.28, strokeWeight: 1 };
    if (Circle) ringParts.push(new Circle({ map, center, radius: meters, strokeColor: readToken('--c-ink'), fillOpacity: 0, clickable: false, ...line }));
    const south = { lat: center.lat - meters / 111320, lng: center.lng };
    ringParts.push(new AdvancedMarker({ map, position: south, content: createRingLabel(label), zIndex: 1 }));
  });

  markers.clear();
  clusters.clear();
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
    const marker = new AdvancedMarker({ map: null, position: { lat: shop.lat, lng: shop.lng }, title: shop.name, content: el });
    marker.addListener('click', () => pinClickCb(shop.id));
    const width = 50 + Math.min(140, [...p.label].reduce((n, c) => n + (c > '\u007f' ? 14 : 9), 0));
    markers.set(shop.id, { id: shop.id, marker, el, shop, closed: p.closed, iconName: p.iconName, width });
  });
  visibleIds = new Set(markers.keys());
  setActive(activeId);
  layoutPins(true);
}

export function showOnly(ids) {
  visibleIds = new Set(ids);
  layoutPins();
}

export function setActive(id) {
  activeId = id;
  markers.forEach(({ el, marker, closed }, key) => {
    el.classList.toggle('pin--active', key === id);
    marker.zIndex = key === id ? 1002 : closed ? 2 : 3;
  });
  layoutPins();
}

// ---- ピンの並べ方 ----
// ・重なるほど近いお店は、軒数つきの1つのピンにまとめる。押すと拡大してほどける。
// ・値段の文字は、大学に近い開いている店から順に、ほかのピンと重ならないものだけ出す。
// 並べ直すのは、拡大率が0.5変わるごとと、止まったとき（idle）だけ。動くたびに変えると、ちらつくため。
const CLUSTER_PX = 54;        // これより近いピンをまとめる
const CLUSTER_MAX_ZOOM = 17.5; // この拡大率からは、まとめない。重なる店は上下にずらして全部見せる
const CLOSED_LABEL_ZOOM = 16.5; // この拡大率からは、閉まっている店も値段を出す
const ROW_PX = 42;             // ずらす1段の高さ
const FAR_ZOOM = 15.5;         // これより引いたら、選んだ店も絵だけにする（札がほかの店を隠すため）
const PIN_R = 20;             // 絵だけのピンの半分の大きさ（px）
const CLOSED_R = 15;          // 閉まっている店のピン
let visibleIds = new Set();
let clusterLabelOf = (n) => String(n);
let layoutKey = '';
let layoutZoom = 16;
const clusters = new Map();   // まとめた店の id をつないだもの -> marker

/** 地図に出す・消す。同じなら触らない（触るとちらつく） */
const put = (marker, on) => { if (!!marker.map !== on) marker.map = on ? map : null; };

function layoutPins(force = false) {
  if (!map) return;
  const zoom = map.getZoom() ?? 16;
  const key = `${zoom.toFixed(2)}|${activeId}|${[...visibleIds].join()}`;
  if (!force && key === layoutKey) return;
  layoutKey = key;
  layoutZoom = zoom;
  if (force) { clusters.forEach((marker) => put(marker, false)); clusters.clear(); }

  const size = 256 * 2 ** zoom;
  const px = ({ lat, lng }) => {
    const s = Math.sin((lat * Math.PI) / 180);
    return { x: size * (lng / 360 + 0.5), y: size * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) };
  };
  const shown = [...markers.values()].filter((m) => visibleIds.has(m.id))
    .map((m) => ({ ...m, ...px(m.shop) }))
    .sort((a, b) => a.closed - b.closed || a.shop.distance - b.shop.distance);

  // まとめる（選んでいる店は、まとめない）
  const groups = [];
  shown.forEach((m) => {
    const near = zoom < CLUSTER_MAX_ZOOM && m.id !== activeId
      && groups.find((g) => g[0].id !== activeId && Math.hypot(g[0].x - m.x, g[0].y - m.y) < CLUSTER_PX);
    if (near) near.push(m); else groups.push([m]);
  });
  const single = new Set(groups.filter((g) => g.length === 1).map((g) => g[0].id));
  markers.forEach((m, id) => put(m.marker, single.has(id)));

  const next = new Map(groups.filter((g) => g.length > 1).map((g) => [g.map((m) => m.id).join(), g]));
  clusters.forEach((marker, k) => { if (!next.has(k)) { put(marker, false); clusters.delete(k); } });
  next.forEach((g, k) => { if (!clusters.has(k)) clusters.set(k, createCluster(g)); });

  // 値段の文字
  mapEl.classList.toggle('gmap--far', zoom < FAR_ZOOM);
  const spread = zoom >= CLUSTER_MAX_ZOOM;
  const campus = px(CAMPUS_PIN);
  const boxes = [{ x: campus.x, y: campus.y - 24, w: 36, h: 24 }];
  const spots = groups.map((g) => {
    const r = g.length > 1 ? PIN_R + 6 : g[0].closed ? CLOSED_R : PIN_R;
    return { m: g[0], x: g[0].x, y: g[0].y, w: r, h: r };
  });
  const hit = (a, b) => Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h;
  const alone = groups.filter((g) => g.length === 1).map((g) => g[0]).sort((a, b) => (b.id === activeId) - (a.id === activeId));
  alone.forEach((m) => {
    const at = (row) => ({ x: m.x, y: m.y + row * ROW_PX, w: m.width / 2, h: PIN_R });
    const fits = (box) => !boxes.some((b) => hit(box, b)) && (spread || !spots.some((o) => o.m !== m && hit(box, o)));
    let row = 0;
    let free = !m.closed || zoom >= CLOSED_LABEL_ZOOM;
    if (m.id !== activeId && free) {
      row = (spread ? [0, -1, 1, -2, 2, -3, 3] : [0]).find((n) => fits(at(n)));
      free = row !== undefined;
    }
    m.el.classList.toggle('pin--label', free);
    setPinShift(m.el, (row || 0) * ROW_PX);
    if (free) boxes.push(at(row));
  });
}

function createCluster(group) {
  const { shop, iconName } = group[0];
  const label = clusterLabelOf(group.length);
  const position = { lat: shop.lat, lng: shop.lng };
  const marker = new AdvancedMarker({
    map, position, title: label, zIndex: 4,
    content: createClusterPin({ iconName, count: group.length, label, closed: group.every((m) => m.closed) }),
  });
  marker.addListener('click', () => {
    const mid = (k) => group.reduce((n, m) => n + m.shop[k], 0) / group.length;
    map.panTo({ lat: mid('lat'), lng: mid('lng') });
    map.setZoom(Math.min(18, Math.round(map.getZoom() ?? 16) + 1));
  });
  return marker;
}

export function attachTo(container) {
  if (mapEl && container && mapEl.parentElement !== container) container.append(mapEl);
}

/** 徒歩圏の円を出す・消す */
export function setRings(on) {
  ringParts.forEach((p) => {
    // 円（Circle）と、文字の札（AdvancedMarker）で、出し入れのしかたが違う
    if (typeof p.getMap === 'function') { if (!!p.getMap() !== on) p.setMap(on ? map : null); } else if (!!p.map !== on) p.map = on ? map : null;
  });
}

/** dy: ピンを、地図のまん中から何px上に置くか（下から出るカードに隠れないように） */
export function focus(position, zoom, dy = 0) {
  if (!map) return;
  let { lat } = position;
  if (dy) {
    const size = 256 * 2 ** (zoom || map.getZoom() || 16);
    const s = Math.sin((lat * Math.PI) / 180);
    const y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) + dy / size;
    lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  }
  map.panTo({ lat, lng: position.lng });
  if (zoom) map.setZoom(zoom);
}

/** 何軒かが全部入るように、地図を合わせる */
export function fit(shops, bottom = 0) {
  if (!map?.fitBounds || !shops.length) return;
  const lat = shops.map((s) => s.lat);
  const lng = shops.map((s) => s.lng);
  map.fitBounds({ north: Math.max(...lat), south: Math.min(...lat), east: Math.max(...lng), west: Math.min(...lng) }, { top: 130, right: 60, bottom: bottom + 40, left: 60 });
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
