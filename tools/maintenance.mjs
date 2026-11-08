/* 網站「裝潢中」開關：node tools/maintenance.mjs on | off | status
   on  ：把 middleware.js 的 MAINTENANCE 改成 true（所有網址導向 maintenance.html，要輸入通關碼才能進入網站）
   off ：改回 false（網站照常公開）
   改完要 commit 並推送到 main，Vercel 自動部署後才會生效（約 30 秒）。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'middleware.js');
const re = /const MAINTENANCE = (true|false);/;
const src = fs.readFileSync(file, 'utf8');
const m = src.match(re);
if (!m) { console.error('在 middleware.js 找不到 MAINTENANCE 這一行。'); process.exit(1); }
const now = m[1] === 'true';
const cmd = process.argv[2];

if (cmd === 'on' || cmd === 'off') {
  const want = cmd === 'on';
  if (want === now) { console.log(want ? '已經是「裝潢中」模式。' : '目前已是正常模式。'); process.exit(0); }
  fs.writeFileSync(file, src.replace(re, `const MAINTENANCE = ${want};`));
  console.log(want ? '已切換為「裝潢中」：沒有通行證的人會被導向 maintenance.html。' : '已切換為正常模式：網站公開。');
  console.log('接著 commit 並推送到 main，Vercel 部署完成後生效。');
} else {
  console.log(now ? '目前：裝潢中模式（網站被擋住，需通關碼）' : '目前：正常模式（網站公開）');
  console.log('用法：node tools/maintenance.mjs on | off | status');
}
