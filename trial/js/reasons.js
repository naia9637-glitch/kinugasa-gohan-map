// reasons.js — 「なぜこのお店か」を、データから計算できる事実だけで書く。DOMは触らない。
//   同じ値の店がほかにもあるときは「いちばん」と言わない。
import { arrival, goTier, isSideDish, payPrice } from './data.js';
import { STR } from './strings.js';

const R = STR.reasons;
const CASHLESS = /カード|電子|QR|Pay|交通系|iD|QUICPay|Suica|ICOCA/i;
export const isCashless = (s) => CASHLESS.test(String(s.payment || ''));

/** いちばん小さい値の店が1軒だけなら、その店。同点や、値のない店しかないときは null */
export function onlyMin(shops, value) {
  const list = shops.map((s) => [s, value(s)]).filter(([, v]) => v !== null).sort((a, b) => a[1] - b[1]);
  return list.length > 1 && list[0][1] < list[1][1] ? list[0][0] : null;
}
/** 今から行って食べられると確かめられる店（営業時間が未確認の店は入れない） */
const canGo = (s, now) => goTier(s, now) === 0 && arrival(s, now).state === 'ok';
const nearest = (shops) => onlyMin(shops, (s) => s.walkMin);
const cheapest = (shops) => onlyMin(shops, (s) => (isSideDish(s) ? null : payPrice(s)));

/** 最初の3軒：1軒目はいちばん合う店。続けて、いちばん近い店と、いちばん安い店（どれも今から行ける店だけ） */
export function spotlight(ranked, { now, lastRating = {} }) {
  const ready = ranked.filter((s) => canGo(s, now) && lastRating[s.id] !== 'no');
  const front = [...new Set([ready[0], nearest(ready), cheapest(ready)].filter(Boolean))];
  return [...front, ...ranked.filter((s) => !front.includes(s))];
}

/** お店ごとの理由（多くて2つ）。ctx: { now, company, profile, lastRating, visited: Set } → Map(id → [文]) */
export function reasonsFor(shops, { now, company = '', profile = null, lastRating = {}, visited = new Set() }) {
  const ready = shops.filter((s) => canGo(s, now));
  const near = nearest(ready);
  const cheap = cheapest(ready);
  const code = String(profile?.code || '');
  return new Map(ready.map((s) => {
    const price = payPrice(s);
    const a = arrival(s, now);
    const list = [
      s === near && R.near,
      s === cheap && (s.picks[0].studentPrice != null ? R.cheapStudent : R.cheap),
      company === 'solo' && s.solo === true && R.solo,
      company === 'many' && s.party === true && R.many,
      lastRating[s.id] === 'again' && R.again,
      code && s.group && s.group[0] === code[0].toLowerCase() && R.taste(STR.compare.mainWord[code[0]]),
      profile?.budgetMax && price !== null && price <= profile.budgetMax && !isSideDish(s) && R.budget(profile.budgetMax),
      visited.size > 0 && !visited.has(s.id) && R.fresh,
      a.state === 'ok' && a.left >= 60 && R.calm,
    ].filter(Boolean);
    return [s.id, list.slice(0, 2)];
  }));
}

/** 並べた3軒の見くらべ：全部に共通することは1回だけ。ちがうところは、1軒に1つ */
export function compareShops(items, { now, answers }) {
  const M = STR.match;
  const every = (k, list) => items.length > 1 && items.every((x) => x[list].includes(k));
  const shops = items.map((x) => x.shop);
  const left = (s) => arrival(s, now).left;
  const late = onlyMin(shops, (s) => -Math.min(left(s), 9999));
  const only = (test) => { const hit = shops.filter(test); return hit.length === 1 ? hit[0] : null; };
  const facts = shops.length > 1 ? [
    [nearest(shops), M.diff.near(shops.length)],
    [shops.every((s) => payPrice(s) !== null) ? cheapest(shops) : null, M.diff.cheap(shops.length)],
    [only((s) => s.picks[0]?.studentPrice != null), M.diff.student],
    [late, M.diff.late(shops.length)],
    [only(isCashless), M.diff.cashless],
  ] : [];
  return {
    why: items.length > 1 ? items[0].why.filter((k) => every(k, 'why')).map((k) => M.why[k](answers)) : [],
    but: items.length > 1 ? items[0].but.filter((k) => every(k, 'but') && k !== 'over').map((k) => M.but[k](answers, items[0])) : [],
    each: items.map((x) => {
      const own = x.why.filter((k) => !every(k, 'why'));
      const second = x.shop.picks[1];
      const diff = facts.find(([s]) => s === x.shop)?.[1]
        || (own.length ? M.why[own[0]](answers) : '')
        || (second ? M.diff.second(second.item, second.price) : '');
      return { diff, but: x.but.filter((k) => k === 'over' || !every(k, 'but')).map((k) => M.but[k](answers, x)) };
    }),
  };
}
