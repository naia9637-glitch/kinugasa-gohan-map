import { withOrigin } from './data.js';
import { mergePosts } from './post.js';
import { makeKey, makeRef } from './secret.js';

// state.js — アプリの状態と、それを変える関数。端末への保存（localStorage）もここだけ。
// 画面（DOM）は触らない。変わったら subscribe した関数を呼ぶ。

// 端末に保存するもの（README の「端末に保存しているもの」と同じ）
export const STORAGE_KEYS = {
  saved: 'kinugasa-gohan-trial:saved',       // 保存した店の id
  lists: 'kinugasa-gohan-trial:lists',       // 自分のリスト
  visits: 'kinugasa-gohan-trial:visits',     // 行った記録
  profile: 'kinugasa-gohan-trial:profile',   // はじめの5問の結果（タイプ・予算の上限）
  prefs: 'kinugasa-gohan-trial:prefs',       // 「どっち派？」で育った好みの点
  meta: 'kinugasa-gohan-trial:meta',         // 帯を出したか、前の日のおすすめ など
  postDraft: 'kinugasa-gohan-trial:post-draft', // 投稿の書きかけ
  posts: 'kinugasa-gohan-trial:posts',       // 自分の投稿（小さくした写真も）
};

const state = {
  base: [],           // shops.json のお店
  shops: [],          // 画面に出すお店（自分の投稿を重ね、徒歩を計算したもの）
  here: null,         // 今いる所 { lat, lng }。端末にも残さない
  photo: '',          // 投稿の写真（送るまでの間だけ）
  loadError: false,
  news: [],           // お知らせ
  newsNew: [],        // お知らせの画面を開いたときに、まだ読んでいなかった id
  types: [],
  meanings: [],
  route: { name: 'today' },

  // 端末に保存するもの
  saved: [],
  lists: [],          // [{ id, name, group, shopIds: [] }]
  visits: [],         // [{ id, shopId, shopName, at, rating, items: [], note }]
  profile: null,      // { code, budgetMax, appetite, answers }
  prefs: { GA: 0, BT: 0, SW: 0, CR: 0 },
  meta: {},
  postDraft: {},
  posts: [],          // [{ id, at, shopId, name, lat, lng, item, price, comment, by, photo }]
  storageOk: true,

  // 画面の中だけの状態
  filters: {},        // { mood: [], budget, with, walk, openNow, student, cashless }
  filterDraft: null,  // しぼりこみのシートで編集中の条件
  query: '',
  sort: 'distance',
  selectedId: null,
  ask: {},            // ホームの答え { with, food }
  deck: [],           // 答えから出したお店の id（おすすめの順）
  welcome: { step: 0, answers: {} },
  compare: null,      // { pairs, index }
  visitDraft: null,   // { shopId, rating, items: [], other, showOther, note }
  savedTab: 'want',
  savedList: '',      // 保存の画面で選んでいるリスト
  dialog: null,       // { type: 'newList' | 'pickList' | 'pickShop' | 'budget' | 'reset', ... }
  visitPrompt: null,  // 「○○、行った？」の帯に出す店の id
  mapStatus: 'idle',  // 'idle' | 'loading' | 'ready' | 'unavailable'
  mapReason: '',      // 'nokey' | 'loadfail' | 'quota' | 'auth'
};

const listeners = new Set();

export function getState() { return state; }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(changed) { listeners.forEach((fn) => fn(state, changed)); }

// ---------- 端末への保存（使えないときも画面は動くように、すべて try/catch） ----------
function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (raw === null) return fallback;
    const v = JSON.parse(raw);
    return v ?? fallback;
  } catch {
    state.storageOk = false;
    return fallback;
  }
}
function write(key) {
  try {
    window.localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(state[key]));
    state.storageOk = true;
  } catch {
    state.storageOk = false;
  }
}

export function initStorage() {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  state.saved = arr(read('saved', [])).map(String);
  state.lists = arr(read('lists', [])).filter((l) => l && l.id && l.name).map((l) => ({ ...l, shopIds: arr(l.shopIds).map(String) }));
  state.visits = arr(read('visits', [])).filter((v) => v && v.shopId && Number.isFinite(v.at));
  const p = read('profile', null);
  state.profile = p && typeof p.code === 'string' && p.code.length === 4 ? p : null;
  state.prefs = { GA: 0, BT: 0, SW: 0, CR: 0, ...obj(read('prefs', {})) };
  state.meta = obj(read('meta', {}));
  state.postDraft = obj(read('postDraft', {}));
  // 写真は、自分で小さくした JPEG だけを信じる（保存された中身が書きかえられていても、ほかの物は開かない）
  state.posts = arr(read('posts', [])).filter((p) => p && p.id && p.item)
    .map((p) => ({ ...p, key: /^[0-9A-Z]{16}$/.test(p.key || '') ? p.key : makeKey(), ref: /^[0-9a-z]{8}$/.test(p.ref || '') ? p.ref : makeRef(), photo: /^data:image\/jpeg;base64,/.test(p.photo || '') ? p.photo : '' }));
  if (state.posts.length) write('posts'); // 番号の無い古い投稿にも、番号を付けて残す
}

/** 記録をすべて消す */
export function resetAll() {
  Object.values(STORAGE_KEYS).forEach((k) => { try { window.localStorage.removeItem(k); } catch { /* 使えない端末 */ } });
  Object.assign(state, {
    saved: [], lists: [], visits: [], profile: null, prefs: { GA: 0, BT: 0, SW: 0, CR: 0 }, meta: { newsRead: state.news.map((n) => n.id) }, postDraft: {}, posts: [], photo: '',
    filters: {}, ask: {}, deck: [], welcome: { step: 0, answers: {} }, compare: null, visitDraft: null,
    savedList: '', savedTab: 'want', dialog: null, visitPrompt: null,
  });
  rebuild();
  emit('reset');
}

// ---------- データ ----------
function rebuild() { state.shops = withOrigin(mergePosts(state.base, state.posts), state.here); }
export function setShops(shops) { state.base = shops; state.loadError = false; rebuild(); emit('shops'); }
/** 今いる所。null で大学からに戻す */
export function setHere(here) { state.here = here; rebuild(); emit('shops'); }
export function setLoadError() { state.loadError = true; emit('shops'); }
export function setTypes({ types, meanings }) { state.types = types; state.meanings = meanings; emit('types'); }

// ---------- お知らせ ----------
/** まだ読んでいないお知らせの id。読んだ印は meta.newsRead に残す */
export function unreadNews() {
  const read = Array.isArray(state.meta.newsRead) ? state.meta.newsRead : [];
  return state.news.filter((n) => !read.includes(n.id)).map((n) => n.id);
}
/** はじめて開いた人には、前からあるお知らせを「新しい」と数えない（赤い印は、そのあとに増えた分だけ） */
export function setNews(news) {
  state.news = news;
  if (news.length && !Array.isArray(state.meta.newsRead)) setMeta({ newsRead: news.map((n) => n.id) }, { silent: true });
  emit('news');
}
/** お知らせの画面を開いたとき：全部読んだことにする（新しかった物の印は、開いている間だけ残す） */
export function openNews(id = '') {
  // 1件のページから一覧に戻ったときは、新しい印をそのまま残す
  const unread = unreadNews();
  if (unread.length || !id) state.newsNew = unread.length ? unread : state.newsNew;
  if (unread.length) setMeta({ newsRead: state.news.map((n) => n.id) }, { silent: true });
}

// ---------- 画面 ----------
export function setRoute(route) { state.route = route; emit('route'); }
export function setDialog(dialog) { state.dialog = dialog; emit('dialog'); }

// ---------- しぼりこみ・検索・並べ替え ----------
export function setFilters(values) { state.filters = clean(values); emit('filters'); }
export function setQuery(q, { silent = false } = {}) { state.query = q; if (!silent) emit('filters'); }
export function setSort(key) { if (state.sort !== key) { state.sort = key; emit('filters'); } }
export function openFilterDraft() { state.filterDraft = JSON.parse(JSON.stringify(state.filters)); emit('filterDraft'); }
export function setFilterDraft(values) { state.filterDraft = clean(values); emit('filterDraft'); }
export function commitFilterDraft() { if (state.filterDraft) state.filters = clean(state.filterDraft); state.filterDraft = null; emit('filters'); }
export function dropFilterDraft() { state.filterDraft = null; }

function clean(values) {
  const out = {};
  Object.entries(values || {}).forEach(([k, v]) => {
    if (Array.isArray(v) ? v.length : v) out[k] = v;
  });
  return out;
}

// ---------- 地図 ----------
export function selectShop(id) { if (state.selectedId !== id) { state.selectedId = id; emit('selected'); } }
export function setMapStatus(status, reason = '') { state.mapStatus = status; state.mapReason = reason; emit('map'); }

// ---------- 保存 ----------
export function isSaved(id) { return state.saved.includes(id); }
export function toggleSaved(id) {
  state.saved = isSaved(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id];
  if (!isSaved(id)) state.lists = state.lists.map((l) => ({ ...l, shopIds: l.shopIds.filter((x) => x !== id) }));
  write('saved'); write('lists');
  emit('saved');
  return isSaved(id);
}
/** 保存をやめたのを元に戻す（入っていたリストと、並び順も） */
export function restoreSaved({ saved, lists }) { state.saved = saved; state.lists = lists; write('saved'); write('lists'); emit('saved'); }
export function setSavedTab(tab) { state.savedTab = tab; emit('saved'); }
export function setSavedList(id) { state.savedList = state.savedList === id ? '' : id; emit('saved'); }

// ---------- リスト ----------
export function createList(name, group) {
  const list = { id: `l${Date.now().toString(36)}`, name, group, shopIds: [] };
  state.lists = [...state.lists, list];
  write('lists');
  emit('saved');
  return list;
}
/** 店をリストに入れる／外す。入れるときは保存もする */
export function setShopInList(listId, shopId, on) {
  state.lists = state.lists.map((l) => {
    if (l.id !== listId) return l;
    const has = l.shopIds.includes(shopId);
    if (on && !has) return { ...l, shopIds: [...l.shopIds, shopId] };
    if (!on && has) return { ...l, shopIds: l.shopIds.filter((x) => x !== shopId) };
    return l;
  });
  if (on && !isSaved(shopId)) { state.saved = [...state.saved, shopId]; write('saved'); }
  write('lists');
  emit('saved');
}

// ---------- 行った記録 ----------
export function startVisit(shopId) {
  if (state.visitDraft?.shopId === shopId) return;
  state.visitDraft = { shopId, rating: '', items: [], other: '', showOther: false, note: '' };
}
export function updateVisitDraft(patch, { silent = false } = {}) {
  if (!state.visitDraft) return;
  state.visitDraft = { ...state.visitDraft, ...patch };
  if (!silent) emit('visitDraft');
}
export function addVisit({ shopId, shopName, rating, items, note }, now = Date.now()) {
  const visit = { id: `v${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`, shopId, shopName, at: now, rating, items, note };
  state.visits = [...state.visits, visit];
  state.visitDraft = null;
  write('visits');
  emit('visits');
  return visit;
}

// ---------- はじめの5問 ----------
export function setWelcome(patch) { state.welcome = { ...state.welcome, ...patch }; emit('welcome'); }
export function setProfile(profile) { state.profile = profile; write('profile'); emit('profile'); }
export function setBudgetMax(max) {
  if (!state.profile) return;
  state.profile = { ...state.profile, budgetMax: max };
  write('profile');
  emit('profile');
}

// ---------- どっち派？ ----------
export function setCompare(c) { state.compare = c; emit('compare'); }
export function setPrefs(prefs) { state.prefs = prefs; write('prefs'); emit('prefs'); }

// ---------- ホーム ----------
export function setAsk(ask) { state.ask = ask; emit('ask'); }
export function setDeck(ids) { state.deck = ids; }
export function setVisitPrompt(id) { state.visitPrompt = id; emit('meta'); }

// ---------- 帯などの覚え書き ----------
export function setMeta(patch, { silent = false } = {}) {
  state.meta = { ...state.meta, ...patch };
  write('meta');
  if (!silent) emit('meta');
}

// ---------- 投稿の書きかけ ----------
export function updatePostDraft(patch, { silent = false } = {}) {
  state.postDraft = { ...state.postDraft, ...patch };
  write('postDraft');
  if (!silent) emit('postDraft');
}
export function setPhoto(data) { state.photo = data; emit('postDraft'); }
/** イニシャルと回生は残して、ほかを空にする */
export function clearPostDraft() {
  const { i1, i2, grade } = state.postDraft;
  state.postDraft = { i1, i2, grade };
  state.photo = '';
  write('postDraft');
  emit('postDraft');
}
/** 投稿を端末に残す。容量がいっぱいなどで残せなかったら false（投稿は足さない） */
export function addPost(post) {
  const before = state.posts;
  state.posts = [...before, post];
  write('posts');
  const ok = state.storageOk;
  if (!ok) state.posts = before;
  rebuild();
  emit('posts');
  return ok;
}
export function removePost(id) {
  const post = state.posts.find((p) => p.id === id);
  state.posts = state.posts.filter((p) => p.id !== id);
  write('posts');
  rebuild();
  emit('posts');
  return post;
}
