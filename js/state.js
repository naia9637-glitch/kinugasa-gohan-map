// state.js — 絞り込み・並び順・保存・選んだ店などの状態と、それを変える関数
// 画面（DOM）は触らない。変わったら subscribe した関数を呼ぶ。

const SAVED_KEY = 'kinugasa-gohan:saved';

const state = {
  shops: [],
  loadError: false,
  filters: {},          // { genre: '定食', solo: true, ... }
  sort: 'distance',     // 'distance' | 'price'
  saved: [],            // 保存した店の id（保存した順）
  storageOk: true,
  selectedId: null,     // 地図で選んでいる店
  route: { name: 'map' },
  mapStatus: 'idle',    // 'idle' | 'loading' | 'ready' | 'unavailable'
  mapReason: '',        // unavailable の理由：'nokey' | 'loadfail' | 'quota' | 'auth'
};

const listeners = new Set();

export function getState() { return state; }

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(changed) {
  listeners.forEach((fn) => fn(state, changed));
}

// ---- データ ----
export function setShops(shops) { state.shops = shops; state.loadError = false; emit('shops'); }
export function setLoadError() { state.loadError = true; emit('shops'); }

// ---- 絞り込み・並べ替え ----
export function setFilter(id, value) {
  state.filters = { ...state.filters, [id]: value || undefined };
  emit('filters');
}
export function toggleFilter(id) { setFilter(id, !state.filters[id]); }
export function clearFilters() { state.filters = {}; emit('filters'); }
export function setSort(key) { if (state.sort !== key) { state.sort = key; emit('sort'); } }

// ---- 保存（localStorage） ----
function readSaved() {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    state.storageOk = false;
    return [];
  }
}
function writeSaved() {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(state.saved));
    state.storageOk = true;
  } catch {
    state.storageOk = false;
  }
}
export function initSaved() { state.saved = readSaved(); }
export function isSaved(id) { return state.saved.includes(id); }
export function toggleSaved(id) {
  state.saved = isSaved(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id];
  writeSaved();
  emit('saved');
  return isSaved(id);
}

// ---- 地図 ----
export function selectShop(id) { if (state.selectedId !== id) { state.selectedId = id; emit('selected'); } }
export function setMapStatus(status, reason = '') {
  state.mapStatus = status;
  state.mapReason = reason;
  emit('map');
}

// ---- 画面 ----
export function setRoute(route) { state.route = route; emit('route'); }
