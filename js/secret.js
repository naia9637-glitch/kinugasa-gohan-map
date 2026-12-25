// secret.js — 投稿番号（本人だけが知っている乱数）と、画像に印字する照合コード。DOMは触らない。
//   投稿番号  … 端末の中だけ。削除を頼むときに、本人が班にだけ伝える
//   照合コード … 投稿番号の SHA-256 の先頭。見られても、投稿番号は逆算できない
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // まぎらわしい I L O U を除いた32文字
const group = (s) => s.match(/.{4}/g).join('-');

/** 推測できない番号（16文字＝ほぼ80ビット）。文の中で見分けられるように、数字を必ず1つは入れる */
export function makeKey() {
  let key;
  do key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => LETTERS[b % 32]).join(''); while (!/\d/.test(key));
  return key;
}
/** 公開してもよい番号（投稿番号や時刻とは関係のない乱数） */
export const makeRef = () => makeKey().slice(0, 8).toLowerCase();
export const showKey = (key) => group(key);

/** 照合コード。手で打った小文字や空白は直してから計算する */
export async function checkCode(key) {
  const k = String(key).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (k.length !== 16) return '';
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`kinugasa-gohan:${k}`)));
  return group([...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase());
}

/** 文の中の投稿番号を消す（だれでも見られる所に貼る文のため）。
 *  known：この端末の投稿番号。区切りに何が入っていても消す。
 *  ほかの番号も、全角・改行・記号の区切りを問わず消す（消しすぎるほうが安全）：
 *  4文字×4の形は、数字が無くても消す。16文字以上の英数字の並びは、数字があれば消す */
export function stripKeys(text, known = []) {
  let t = String(text).normalize('NFKC');
  known.filter((k) => /^[0-9A-Z]{16}$/.test(k)).forEach((k) => {
    t = t.replace(new RegExp([...k].join('[^0-9A-Za-z]{0,8}'), 'gi'), HIDDEN);
  });
  // 先に長い並びをまとめて消す（番号の前後に別の単語がくっついていても、番号の一部を残さないため）
  t = t.replace(/[0-9A-Za-z](?:[\s\p{P}\p{S}\p{Cf}ー]*[0-9A-Za-z]){15,}/gu, (m) => (/\d/.test(m) ? HIDDEN : m));
  t = t.replace(/(?<![0-9A-Za-z])(?:[0-9A-Za-z]{4}[\s\p{P}\p{S}\p{Cf}ー]*){3,}[0-9A-Za-z]{4}(?![0-9A-Za-z])/gu, HIDDEN);
  return t.replace(/\(投稿番号\s*[^)]*\)/g, '');
}
const HIDDEN = '（番号は省略）';
