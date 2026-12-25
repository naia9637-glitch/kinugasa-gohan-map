import { checkCode } from '../js/secret.js';
const out = document.getElementById('out');
document.getElementById('key').addEventListener('input', async (e) => {
  out.textContent = await checkCode(e.target.value) || '16文字の投稿番号を入力してください';
});
