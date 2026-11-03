// 網頁截圖（檢查版面用）：node tools/shot.mjs <網址> <輸出.png> [寬] [高] [執行的JS]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [url, out, W = 1600, H = 950, js = ''] = process.argv.slice(2);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const PORT = 9800 + Math.floor(Math.random() * 100);
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(process.env.TEMP || '.', 'mg_shot_' + PORT)}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 100 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch { } await sleep(200); }
if (ws.readyState !== 1) await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: +W < 700 });
await send('Page.enable');
await send('Page.navigate', { url });
await sleep(4000);
if (js) { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); console.log(JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails?.text ?? '')); await sleep(1500); }
const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'));
console.log('saved', out);
ws.close(); edge.kill(); process.exit(0);
