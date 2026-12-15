// actions.js — 画面の操作（data-action="..."）を、渡された関数につなぐ
// 部品の HTML に data-action を書き、app.js の handlers に同じ名前の関数を書けば動く。

export function bindActions(root, handlers) {
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT') return;
    const fn = handlers[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el.dataset, el); }
  });
  root.addEventListener('change', (e) => {
    const el = e.target.closest('select[data-action]');
    if (!el) return;
    handlers[el.dataset.action]?.(el.dataset, el);
  });
}
