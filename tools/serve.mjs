// 本機網站伺服器：
//   - 提供 showcase 網站檔案
//   - /videos/<檔名> 直接讀取影片資料夾（支援 Range，影片可以任意拖曳、跳定位點）
//   - /api/videos      列出影片資料夾裡的所有影片（新放進去的影片會自動出現）
//   - /api/catalog     讀取／儲存影片標題、說明、定位點（assets/videos/catalog.json）
// 用法：node tools/serve.mjs [port]（預設 8765，只接受本機連線）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || 8765);
const CFG = path.join(ROOT, 'assets/videos/config.json');
const CAT = path.join(ROOT, 'assets/videos/catalog.json');
const FAV = path.join(ROOT, 'assets/favorites.json');   // 我的精選（效果範例的收藏與講解順序）
const cfg = () => { try { return JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch { return { dirs: [] }; } };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.otf': 'font/otf', '.woff2': 'font/woff2',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.md': 'text/plain; charset=utf-8',
};
const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v']);

function listVideos() {
  const out = [];
  for (const dir of cfg().dirs || []) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!VIDEO_EXT.has(path.extname(name).toLowerCase())) continue;
      const st = fs.statSync(path.join(dir, name));
      out.push({ file: name, size: st.size, mtime: st.mtimeMs });
    }
  }
  return out;
}
function findVideo(name) {
  for (const dir of cfg().dirs || []) {
    const p = path.join(dir, name);
    if (path.dirname(p) === path.resolve(dir) && fs.existsSync(p)) return p;
  }
  return null;
}
function sendFile(req, res, p) {
  const st = fs.statSync(p), type = MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let a = m[1] ? +m[1] : st.size - +m[2], b = m[1] && m[2] ? +m[2] : st.size - 1;
    if (!m[1]) b = st.size - 1;
    if (a >= st.size || a > b) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    res.writeHead(206, { 'Content-Type': type, 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    fs.createReadStream(p, { start: a, end: b }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(p).pipe(res);
  }
}
/* ===== 輸出影片：網站送設定過來，用 tools/render.mjs 逐格渲染（一次一支，其餘排隊） ===== */
const jobs = new Map(); const queue = []; let running = null; let jobSeq = 0;
function runNext() {
  if (running || !queue.length) return;
  const job = running = queue.shift(); job.state = 'running';
  const p = spawn(process.execPath, [path.join(ROOT, 'tools/render.mjs'), ...job.args], { cwd: ROOT });
  let buf = '';
  p.stdout.on('data', d => { buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop(); for (const l of lines) { const m = l.match(/^PROGRESS (\d+) (\d+)/); if (m) { job.done = +m[1]; job.total = +m[2]; } } });
  p.stderr.on('data', d => { job.log = (job.log + d).slice(-2000); });
  p.on('close', code => {
    job.state = code === 0 && fs.existsSync(job.file) ? 'done' : 'error';
    if (job.state === 'done') { job.done = job.total; job.size = fs.statSync(job.file).size; }
    running = null; runNext();
  });
}
function newJob(o) {
  const ok = /^[\w-]+$/;
  if (!ok.test(o.id || '')) throw new Error('範例 id 不正確');
  const fmt = ['prores', 'qtrle', 'mp4'].includes(o.format) ? o.format : 'prores';
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const rel = `out/exports/${o.id}_${stamp}.${fmt === 'mp4' ? 'mp4' : 'mov'}`;
  const args = [o.id, '--out', rel];
  if (ok.test(o.theme || '')) args.push('--theme', o.theme);
  if (ok.test(o.font || '')) args.push('--font', o.font);
  if (fmt === 'qtrle') args.push('--qtrle');
  if (fmt === 'mp4') args.push('--mp4', '--bg', ok.test(o.bg || '') ? o.bg : '000000');
  for (const [k, v] of Object.entries(o.fields || {})) if (/^\w+$/.test(k)) args.push('--set', `${k}=${String(v).replace(/\r?\n/g, '\n')}`);
  const job = { id: String(++jobSeq), demo: o.id, fmt, file: path.join(ROOT, rel), url: rel, args, state: 'queued', done: 0, total: 0, log: '' };
  jobs.set(job.id, job); queue.push(job); runNext(); return job;
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': MIME['.json'] }); res.end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  try {
    if (url === '/api/videos') return json(res, 200, listVideos());
    if (url === '/api/catalog' && req.method === 'GET') {
      return json(res, 200, fs.existsSync(CAT) ? JSON.parse(fs.readFileSync(CAT, 'utf8')) : {});
    }
    if (url === '/api/catalog' && req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 5e6) req.destroy(); });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (fs.existsSync(CAT)) fs.copyFileSync(CAT, CAT.replace(/\.json$/, '.bak.json'));
          fs.writeFileSync(CAT, JSON.stringify(data, null, 1), 'utf8');
          json(res, 200, { ok: true, savedAt: new Date().toISOString() });
        } catch (e) { json(res, 400, { ok: false, error: String(e.message) }); }
      });
      return;
    }
    if (url === '/api/favorites' && req.method === 'GET') {
      return json(res, 200, fs.existsSync(FAV) ? JSON.parse(fs.readFileSync(FAV, 'utf8')) : { items: [] });
    }
    if (url === '/api/favorites' && req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        try {
          const data = JSON.parse(body); if (!Array.isArray(data.items)) throw new Error('格式不正確');
          if (fs.existsSync(FAV)) fs.copyFileSync(FAV, FAV.replace(/\.json$/, '.bak.json'));
          fs.writeFileSync(FAV, JSON.stringify(data, null, 1), 'utf8');
          json(res, 200, { ok: true });
        } catch (e) { json(res, 400, { ok: false, error: String(e.message) }); }
      });
      return;
    }
    if (url === '/api/render' && req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', () => { try { const j = newJob(JSON.parse(body)); json(res, 200, { job: j.id, queued: queue.length }); } catch (e) { json(res, 400, { error: String(e.message) }); } });
      return;
    }
    if (url.startsWith('/api/render/')) {
      const j = jobs.get(url.slice(12)); if (!j) return json(res, 404, { error: '找不到工作' });
      return json(res, 200, { state: j.state, done: j.done, total: j.total, url: j.url, size: j.size || 0, ahead: j.state === 'queued' ? queue.indexOf(j) + (running ? 1 : 0) : 0, error: j.state === 'error' ? j.log.slice(-400) : '' });
    }
    if (url.startsWith('/videos/')) {
      const p = findVideo(url.slice(8));
      if (!p) { res.writeHead(404); return res.end('找不到影片'); }
      return sendFile(req, res, p);
    }
    let p = path.join(ROOT, url === '/' ? 'index.html' : url);
    if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404); return res.end('Not found'); }
    sendFile(req, res, p);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
}).listen(PORT, '127.0.0.1', () => console.log(`網站已啟動：http://127.0.0.1:${PORT}/   （關閉這個視窗即停止）`));
