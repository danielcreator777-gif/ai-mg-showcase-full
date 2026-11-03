// 把展示網站的任一範例逐格渲染成影片，或輸出檢查用的縮圖表。
//
// 用法（在 showcase 資料夾執行）：
//   node tools/render.mjs <範例id> [選項]          → out/<id>.mov（透明 ProRes 4444）
//   node tools/render.mjs <範例id> --mp4 --bg studio → out/<id>.mp4（H.264，疊在背景上）
//   node tools/render.mjs sheet <id> [<id>...]      → out/qa/<id>.jpg（6 個時間點縮圖，檢查用）
//   node tools/render.mjs list                      → 列出所有範例 id
//   node tools/render.mjs contact all|<id...>       → out/qa/contact_N.jpg（每個範例一格、疊在各自背景，12 格一張）
//   node tools/render.mjs time <id> 0.5 1 2         → 診斷：每格耗時
//   node tools/render.mjs eval <id> "<JS>"          → 診斷：在渲染頁執行一段 JS
// 選項：
//   --set key=值      改文字欄位（可多次；換行用 \n）
//   --theme <key>     節目配色（goodtv、kingdom、abundant、ai…，見 assets/programs.json）
//   --font <key>      line／jh／kai／ming
//   --swiftshader     改用軟體繪圖（預設用顯示卡 d3d11）
//   --bg <key>        背景 key（studio、bg_news、bg_sanctuary…，見 js/core.js 的 MG.bgs）或 6 碼色號（例如 000000）
//   --fps 29.97       影格率（預設 29.97）
//   --qtrle           透明影片改用 QuickTime Animation（檔案較小）
//   --out <路徑>      輸出檔案位置（相對 showcase 資料夾）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = k => argv.includes('--' + k);
const sets = argv.flatMap((a, i) => a === '--set' ? [argv[i + 1]] : []);
const PORT = 9400 + Math.floor(Math.random() * 400);
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.otf': 'font/otf', '.woff2': 'font/woff2', '.wav': 'audio/wav' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(PORT + 1000, '127.0.0.1');

const udd = path.join(process.env.TEMP || '.', 'mg_show_' + PORT);
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${udd}`, '--window-size=1920,1080',
  ...(flag('swiftshader') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11']), '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, nid = 0; const pend = new Map();
const send = (method, params = {}) => new Promise(r => { const id = ++nid; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async expr => {
  const r = await Promise.race([send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }),
    sleep(45000).then(() => { throw new Error('頁面沒有回應（45 秒）：' + expr.slice(0, 60)); })]);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
  return r.result?.result?.value;
};
async function finish(code = 0) { try { ws.close(); } catch { } edge.kill(); server.close(); await sleep(300); process.exit(code); }

async function connect() {
  for (let i = 0; i < 100; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const pg = l.find(x => x.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; }
    } catch { }
    await sleep(200);
  }
  if (!ws) throw new Error('瀏覽器沒有啟動');
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
}
async function load(id, extra = {}) {
  const q = new URLSearchParams({ render: id });
  if (opt('theme')) q.set('theme', opt('theme')); if (opt('font')) q.set('font', opt('font'));
  if (extra.bg || opt('bg')) q.set('bg', extra.bg || opt('bg'));
  for (const s of sets) { const i = s.indexOf('='); q.set('f.' + s.slice(0, i), s.slice(i + 1)); }
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT + 1000}/index.html?${q}` });
  for (let i = 0; i < 400; i++) {
    const st = await evalJs('window.__err ? "ERR:"+window.__err : (window.__ready ? "ok" : "wait")').catch(() => 'wait');
    if (st === 'ok') return JSON.parse(await evalJs('JSON.stringify(window.__meta)'));
    if (String(st).startsWith('ERR')) throw new Error(st);
    await sleep(150);
  }
  throw new Error('載入逾時：' + id);
}
// 單格 PNG 可能超過 4 MB（除錯通道單筆訊息上限），分段取回
const png = async t => {
  const n = await evalJs(`(window.__f = window.frame(${t.toFixed(4)})).length`);
  let s = '';
  for (let i = 0; i < n; i += 2e6) s += await evalJs(`window.__f.slice(${i}, ${i + 2e6})`);
  return Buffer.from(s.split(',')[1], 'base64');
};

await connect();
const mode = argv[0];
fs.mkdirSync(path.join(ROOT, 'out', 'qa'), { recursive: true });

if (!mode || mode === 'list') {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT + 1000}/index.html?render=__none__` });
  await sleep(2500);
  console.log((await evalJs('MG.demos.map(d=>d.id+"\\t"+d.cat+"\\t"+d.title).join("\\n")')) || '');
} else if (mode === 'eval') {
  // 診斷：node tools/render.mjs eval <id> "<JS>"
  await load(argv[1]);
  try { console.log(JSON.stringify(await evalJs(argv[2]))); } catch (e) { console.log('FAIL', e.message); }
} else if (mode === 'time') {
  // 診斷：node tools/render.mjs time <id> 0.5 1 2 … → 每格耗時
  await load(argv[1]);
  for (const t of argv.slice(2).map(Number)) { const a = Date.now(); try { await evalJs(`(window.__scene.seek(${t}), 1)`); const b = Date.now(); await png(t); console.log(t, 'seek', b - a, 'ms，含輸出', Date.now() - a, 'ms'); } catch (e) { console.log(t, 'FAIL', e.message); break; } }
} else if (mode === 'contact') {
  // 總覽檢查：node tools/render.mjs contact all|<id...> → out/qa/contact_N.jpg（每範例一格，疊在各自設定的背景上，每張 12 格）
  await load('title-reveal');
  const info = JSON.parse(await evalJs('JSON.stringify(MG.demos.map(d=>({id:d.id,bg:d.bg,t:d.thumbT??null,dur:d.dur,r:d.ratio})))'));
  const want = argv[1] === 'all' ? info.map(x => x.id) : argv.slice(1);
  const dir = path.join(ROOT, 'out', 'qa', 'contact'); fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const id of want) {
    const d = info.find(x => x.id === id); if (!d) continue;
    try {
      const m = await load(id, { bg: ['studio', 'studio2', 'room', 'scene'].includes(d.bg) || d.bg.startsWith('bg_') ? d.bg : (d.bg === 'black' ? '000000' : '7F8794') });
      const f = path.join(dir, id + '.jpg'); const t = d.t ?? Math.min(m.dur * .7, m.dur - .1);
      fs.writeFileSync(f + '.png', await png(t));
      await new Promise(r => spawn('ffmpeg', ['-y', '-v', 'error', '-i', f + '.png', '-vf', d.r === '9:16' ? 'scale=-2:270,pad=480:270:(ow-iw)/2:0' : 'scale=480:270', '-q:v', '3', f], { stdio: 'inherit' }).on('close', r));
      fs.unlinkSync(f + '.png'); files.push([id, f]);
    } catch (e) { console.error('FAIL', id, String(e.message).slice(0, 200)); }
  }
  for (let p = 0; p * 12 < files.length; p++) {
    const part = files.slice(p * 12, p * 12 + 12);
    const out = path.join(ROOT, 'out', 'qa', `contact_${p + 1}.jpg`);
    await new Promise(r => spawn('ffmpeg', ['-y', '-v', 'error', ...part.flatMap(([, f]) => ['-i', f]),
      '-filter_complex', part.map((_, i) => `[${i}]scale=480:270[s${i}]`).join(';') + ';' + part.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${part.length}:layout=${part.map((_, i) => `${(i % 4) * 480}_${Math.floor(i / 4) * 270}`).join('|')}`,
      '-q:v', '3', out], { stdio: 'inherit' }).on('close', r));
    console.log('contact', p + 1, part.map(([id]) => id).join(' '));
  }
} else if (mode === 'sheet') {
  // 每個範例取 6 個時間點，拼成 3×2 縮圖表（灰底顯示透明區）
  const firstOpt = argv.findIndex(a => a.startsWith('--'));
  for (const id of argv.slice(1, firstOpt < 0 ? undefined : firstOpt)) {
    try {
      const m = await load(id, { bg: opt('bg') || '7F8794' });
      const dir = path.join(ROOT, 'out', 'qa', id); fs.mkdirSync(dir, { recursive: true });
      const ts = opt('times') ? opt('times').split(',').map(Number) : [.1, .25, .4, .6, .8, .98].map(k => k * m.dur);
      const files = [];
      for (const [i, t] of ts.entries()) { const f = path.join(dir, `${i}.png`); fs.writeFileSync(f, await png(t)); files.push(f); }
      const outJ = path.join(ROOT, 'out', 'qa', `${id}.jpg`);
      const W = m.W > m.H ? 640 : 300;
      await new Promise(r => spawn('ffmpeg', ['-y', '-v', 'error', ...files.flatMap(f => ['-i', f]),
        '-filter_complex', files.map((_, i) => `[${i}]scale=${W}:-1[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`,
        '-q:v', '3', outJ], { stdio: 'inherit' }).on('close', r));
      console.log('sheet', id, `時間點 ${ts.map(t => t.toFixed(2)).join(', ')} →`, path.relative(ROOT, outJ));
    } catch (e) { console.error('FAIL', id, String(e.message).slice(0, 400)); }
  }
} else {
  const id = mode, mp4 = flag('mp4');
  const m = await load(id);
  const fpsArg = Number(opt('fps', 29.97)), ntsc = Math.abs(fpsArg - 29.97) < .01, fps = ntsc ? 30000 / 1001 : fpsArg, rate = ntsc ? '30000/1001' : String(fpsArg);
  const n = Math.round((m.dur + (m.hold || 0)) * fps);
  const outFile = opt('out') ? path.resolve(ROOT, opt('out')) : path.join(ROOT, 'out', `${id}.${mp4 ? 'mp4' : 'mov'}`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const enc = mp4 ? ['-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p']
    : flag('qtrle') ? ['-c:v', 'qtrle', '-pix_fmt', 'argb'] : ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16'];
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', rate, '-c:v', 'png', '-i', '-', ...enc, '-r', rate, outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const buf = await png(Math.min(i / fps, m.dur));
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 10 === 0) console.log(`PROGRESS ${i} ${n}`);   // 網站輸出影片時用來顯示進度
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('完成', path.relative(ROOT, outFile), n, '格', ((Date.now() - t0) / 1000).toFixed(0) + ' 秒');
}
await finish(0);
