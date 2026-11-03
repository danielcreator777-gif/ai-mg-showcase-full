// 把範例影片壓成「線上版」（720p、單檔不超過目標大小），放到新資料夾，不動原檔。
// 用法：
//   node tools/make_web_videos.mjs --list                  只列出每支影片的長度、可用位元率與是否可行
//   node tools/make_web_videos.mjs --only 1,3,5            只壓指定編號（編號見 --list）
//   node tools/make_web_videos.mjs --only all [--mb 45]    全部可行的都壓（預設每檔 45 MB，Supabase 免費版單檔上限 50 MB）
// 輸出：<影片資料夾>/_web上傳用/web_XX.mp4，並把檔名寫進 assets/videos/catalog.json 的 web 欄位（先備份成 catalog.pre-web.json）
// 編碼固定用 GPU（h264_nvenc）。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/videos/config.json'), 'utf8'));
const CAT = path.join(ROOT, 'assets/videos/catalog.json');
const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const MB = Number(arg('mb') || 45), AUDIO_K = 96, MIN_K = 350, MAX_K = 2500;

const dir = CFG.dirs[0];
const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v']);
const files = fs.readdirSync(dir).filter(n => VIDEO_EXT.has(path.extname(n).toLowerCase())).sort();

function probe(p) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', p], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}');
  return { w: j.streams?.[0]?.width, h: j.streams?.[0]?.height, dur: Number(j.format?.duration) };
}
const plan = files.map((f, i) => {
  const p = path.join(dir, f), st = fs.statSync(p), m = probe(p);
  const k = Math.floor(MB * 8192 / m.dur) - AUDIO_K;
  const vk = Math.min(MAX_K, k);
  return { n: i + 1, f, p, size: st.size, ...m, vk, ok: vk >= MIN_K, web: `web_${String(i + 1).padStart(2, '0')}.mp4` };
});

console.log(`影片資料夾：${dir}\n目標每檔 ${MB} MB\n`);
for (const x of plan) {
  console.log(`${String(x.n).padStart(2)}. ${x.f}\n    ${x.w}x${x.h}  ${Math.round(x.dur)} 秒  原檔 ${(x.size / 1048576).toFixed(0)} MB  →  影像 ${x.vk} kbps  ${x.ok ? '可壓' : '太長（畫質會太差），建議放 YouTube 不公開連結，或升級 Supabase 提高單檔上限'}`);
}
if (arg('list') || !arg('only')) process.exit(0);

const pick = arg('only') === 'all' ? plan.filter(x => x.ok) : String(arg('only')).split(',').map(Number).map(n => plan.find(x => x.n === n)).filter(Boolean);
const out = path.join(dir, '_web上傳用'); fs.mkdirSync(out, { recursive: true });
const cat = JSON.parse(fs.readFileSync(CAT, 'utf8'));
fs.copyFileSync(CAT, path.join(ROOT, 'assets/videos/catalog.pre-web.json'));

for (const x of pick) {
  if (!x.ok) { console.log(`略過 ${x.f}（太長）`); continue; }
  const dst = path.join(out, x.web);
  const vf = "scale='if(gt(iw,ih),-2,720)':'if(gt(iw,ih),720,-2)',format=yuv420p";
  const args = ['-y', '-v', 'error', '-i', x.p, '-vf', vf, '-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-b:v', x.vk + 'k', '-maxrate', Math.round(x.vk * 1.5) + 'k', '-bufsize', x.vk * 2 + 'k',
    '-c:a', 'aac', '-b:a', AUDIO_K + 'k', '-movflags', '+faststart', dst];
  console.log(`壓縮 ${x.n}. ${x.f} → ${x.web} …`);
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0 || !fs.existsSync(dst)) { console.log('  失敗，GPU 編碼出錯，請回報（不會自動改用 CPU）'); continue; }
  const mb = fs.statSync(dst).size / 1048576;
  console.log(`  完成 ${mb.toFixed(1)} MB${mb > 50 ? '（超過 50 MB，Supabase 免費版放不進去，請調低 --mb）' : ''}`);
  if (cat.videos[x.f]) cat.videos[x.f].web = x.web; else console.log('  （catalog 沒有這支影片，未寫入 web 欄位）');
}
fs.writeFileSync(CAT, JSON.stringify(cat, null, 1));
console.log(`\n輸出資料夾：${out}\ncatalog.json 已更新 web 欄位（備份：assets/videos/catalog.pre-web.json）`);
