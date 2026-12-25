// secret.js — 投稿番号（本人だけが知っている乱数）と、画像に印字する照合コード。DOMは触らない。
//   投稿番号  … 端末の中だけ。削除を頼むときに、本人が班にだけ伝える
//   照合コード … 投稿番号の SHA-256 の先頭。見られても、投稿番号は逆算できない
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // まぎらわしい I L O U を除いた32文字
const group = (s) => s.match(/.{4}/g).join('-');

/** 推測できない番号（16文字＝80ビット） */
export function makeKey() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => LETTERS[b % 32]).join('');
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
 *  ほかの番号も、全角・改行・記号の区切りを問わず、数字を含む16文字以上の英数字の並びなら消す（消しすぎるほうが安全） */
export function stripKeys(text, known = []) {
  let t = String(text).normalize('NFKC');
  known.filter((k) => /^[0-9A-Z]{16}$/.test(k)).forEach((k) => {
    t = t.replace(new RegExp([...k].join('[^0-9A-Za-z]{0,8}'), 'gi'), HIDDEN);
  });
  return t.replace(/[0-9A-Za-z](?:[\s\p{P}\p{S}\p{Cf}ー]*[0-9A-Za-z]){15,}/gu, (m) => (/\d/.test(m) ? HIDDEN : m)).replace(/\(投稿番号\s*[^)]*\)/g, '');
}
const HIDDEN = '（番号は省略）';
