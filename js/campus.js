// campus.js — 衣笠キャンパスの位置と、地図のキャンパスのピンの置き方
// 位置合わせは、公開サイトで ?pinedit=1 を開き、「コピー」した値をここに貼る。

// 徒歩の計算の起点。立命館大学 衣笠キャンパスの中央（存心館のあたり）。
// 地図の輪の中心もここ。ピンとずれると変に見えるので、変えるときは CAMPUS_PIN も同じにする。
export const CAMPUS = { lat: 35.03328, lng: 135.72414 };

// ピンを置く緯度・経度
export const CAMPUS_PIN = { lat: 35.03328, lng: 135.72414 };

// 札をずらす量（px）。{0,0} なら、札の下の三角の先がちょうど地点を指す。
export const CAMPUS_PIN_OFFSET = { x: 0, y: 0 };

// この拡大率より引いたら、札をやめて小さな丸にする
export const CAMPUS_LABEL_MIN_ZOOM = 15;

// 現在地がここより遠いとき（m）は、「今いる所から」にせず、大学からの徒歩を出す
export const HERE_MAX_M = 4000;
