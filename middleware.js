/* 網站「裝潢中」開關＋施工大門通關碼（Vercel Routing Middleware）
   MAINTENANCE = true ：所有網址導向 /maintenance.html；在裝潢頁輸入通關碼對了，發一個 HttpOnly cookie，之後這台裝置就能正常瀏覽。
   MAINTENANCE = false：完全不擋，照常提供網站（每個請求只多一次很快的判斷）。
   開關請用：node tools/maintenance.mjs on | off | status（會改下面這一行），再 commit 並推送。
   這裡只放通關碼的 SHA-256，不放明文。改通關碼：算新通關碼的 SHA-256 換掉 GATE_SHA256，推送即生效（舊的通行證會一起失效）。
     PowerShell：$s=[Text.Encoding]::UTF8.GetBytes('新通關碼');-join ([Security.Cryptography.SHA256]::Create().ComputeHash($s)|%{$_.ToString('x2')})
   通關碼大小寫必須完全相符。 */
export const config = { matcher: '/:path*' };

const MAINTENANCE = true;   // ← tools/maintenance.mjs 會改這一行
const GATE_SHA256 = '0f1289d9b38c4ab70db54469000e0d7ecbdc654babc97a2fb8768f48180df905';
const COOKIE = 'mg_gate';
const MAX_AGE = 60 * 60 * 24 * 7;   // 通行證 7 天
const ALWAYS = ['/maintenance.html', '/assets/maint/', '/assets/fonts/', '/js/vendor/gsap.min.js', '/js/vendor/matter-0.19.0.min.js','/robots.txt', '/favicon.ico'];

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const sessionToken = () => sha256('mg-gate-session:' + GATE_SHA256);
function getCookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' };
const PASS = () => new Response(null, { headers: { 'x-middleware-next': '1' } });
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE, ...extra } });

export default async function middleware(request) {
  const url = new URL(request.url);

  /* 施工大門：POST /__gate  { code } */
  if (url.pathname === '/__gate') {
    if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
    let code = '';
    try { code = String((await request.json()).code || '').trim(); } catch (e) { /* 格式不對就當錯 */ }
    if (code && (await sha256(code)) === GATE_SHA256) {
      const secure = url.protocol === 'https:' ? ' Secure;' : '';
      return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=${await sessionToken()}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${MAX_AGE}` });
    }
    await new Promise((r) => setTimeout(r, 700));   // 放慢猜通關碼
    return json({ ok: false, error: code ? 'wrong' : 'empty' }, 401);
  }

  if (!MAINTENANCE) return PASS();
  if (ALWAYS.some((p) => (p.endsWith('/') ? url.pathname.startsWith(p) : url.pathname === p))) return PASS();
  if (getCookie(request, COOKIE) === (await sessionToken())) return PASS();

  const next = url.pathname + url.search;
  const to = '/maintenance.html' + (next && next !== '/' ? '?next=' + encodeURIComponent(next) : '');
  return new Response(null, { status: 307, headers: { Location: to, ...NO_STORE } });
}
