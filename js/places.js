// places.js — 店名から Googleマップの場所を探す（投稿の画面で使う）。DOMは触らない。
//
// ・Places API（New）の「オートコンプリート」で、衣笠のまわりの店だけを候補に出す。
//   候補を選んだときだけ、その場所の緯度・経度と住所を1回だけ取る（料金の区分はいちばん安い Essentials）。
// ・Places API が使えないとき（キーが空・API が有効でないなど）は、APIを使わずに
//   「店名＋衣笠」の Googleマップ検索のリンクを作る（お金はかからない）。
// ・どちらも間違っている可能性があるので、画面ではリンクをあとから直せるようにしている。

import { CAMPUS } from './campus.js';
import { loadMapsScript, setPlacesBusy } from './map.js';

// 候補を出す範囲（キャンパスから南北に約4km・東西に約4km）
export const SEARCH_AREA = {
  north: CAMPUS.lat + 0.036,
  south: CAMPUS.lat - 0.036,
  east: CAMPUS.lng + 0.044,
  west: CAMPUS.lng - 0.044,
};
export const SEARCH_MIN_CHARS = 2;   // この文字数から探す
export const SEARCH_DELAY_MS = 400;  // 打ち終わってから探すまでの待ち時間（呼び出しの回数を減らす）
const AREA_WORDS = '京都市北区 衣笠';

let lib = null;
let broken = false;
let token = null;

/** Places API を使えるか（一度失敗したら、その後は使わない） */
export const placesUsable = (apiKey) => !!apiKey && !broken;

async function ensure(apiKey) {
  await loadMapsScript(apiKey);
  lib ||= await google.maps.importLibrary('places');
  return lib;
}

/** 店名から候補を探す。使えないときは例外を投げる */
export async function suggestPlaces(apiKey, input) {
  if (!placesUsable(apiKey)) throw new Error('places unavailable');
  setPlacesBusy(true);
  try {
    const { AutocompleteSuggestion, AutocompleteSessionToken } = await ensure(apiKey);
    token ||= new AutocompleteSessionToken();
    const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input,
      sessionToken: token,
      locationRestriction: SEARCH_AREA,
      origin: CAMPUS,
      language: 'ja',
      region: 'jp',
    });
    return (suggestions || [])
      .map((s) => s.placePrediction)
      .filter(Boolean)
      .slice(0, 5)
      .map((p) => ({
        id: p.placeId,
        name: p.mainText?.text || p.text?.text || '',
        sub: p.secondaryText?.text || '',
        meters: Number.isFinite(p.distanceMeters) ? p.distanceMeters : null,
        prediction: p,
      }));
  } catch (err) {
    broken = true;
    throw err;
  } finally {
    setPlacesBusy(false);
  }
}

/** 選んだ候補の緯度・経度と住所を取る（ここで1回の検索がおわる） */
export async function placeDetail(suggestion) {
  setPlacesBusy(true);
  try {
    const place = suggestion.prediction.toPlace();
    await place.fetchFields({ fields: ['location', 'formattedAddress'] });
    token = null;
    const loc = place.location;
    return {
      lat: Number((typeof loc.lat === 'function' ? loc.lat() : loc.lat).toFixed(6)),
      lng: Number((typeof loc.lng === 'function' ? loc.lng() : loc.lng).toFixed(6)),
      address: place.formattedAddress || '',
    };
  } finally {
    setPlacesBusy(false);
  }
}

/** その場所を指す Googleマップのリンク（APIは使わない） */
export function placeUrl(name, placeId) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&query_place_id=${encodeURIComponent(placeId)}`;
}

/** 店名＋衣笠で検索する Googleマップのリンク（APIは使わない） */
export function searchUrl(name) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${String(name).trim()} ${AREA_WORDS}`)}`;
}
