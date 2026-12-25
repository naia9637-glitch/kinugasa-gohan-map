// trial.js — 試用版だけの部品：「試用版」の印と、背景の4色の見比べ
{
  const KEY = 'kinugasa-gohan-trial:colors';
  let now = false;
  try { now = localStorage.getItem(KEY) === 'now'; } catch { /* 残せない端末でも動く */ }
  const apply = () => document.documentElement.classList.toggle('now-colors', now);
  apply();
  const html = () => `<h2 class="me__docs">試用版の設定</h2>
    <div class="trialset"><span>4色の背景</span><span><button type="button" data-colors="new" aria-pressed="${!now}">新しい色</button> <button type="button" data-colors="now" aria-pressed="${now}">今の色</button></span></div>
    <ul class="setrows"><li><a class="setrow" href="../"><span>今の公開サイトを開く</span></a></li></ul>`;
  const fill = () => { const el = document.querySelector('[data-trial]'); if (el && !el.firstChild) el.innerHTML = html(); };
  new MutationObserver(fill).observe(document.getElementById('page'), { childList: true });
  fill();
  document.body.insertAdjacentHTML('beforeend', '<span class="trialmark">試用版</span>');
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-colors]');
    if (!b) return;
    now = b.dataset.colors === 'now';
    try { localStorage.setItem(KEY, now ? 'now' : 'new'); } catch { /* 残せなくても、色は変わる */ }
    apply();
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
}
