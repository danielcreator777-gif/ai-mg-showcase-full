// 重新產生素材包：節目配色與字型.csv、並把 assets/kit 與 14 張背景、背景提示詞打包成 assets/kit/GOODTV_MG素材包.zip
// 用法：node tools/make_kit.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'assets/kit');
const progs = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/programs.json'), 'utf8'));

// 1. 節目配色與字型 CSV（加 BOM，Excel 開啟不會亂碼）
const head = ['代號', '節目', '背景色1', '背景色2', '強調色', '文字色', '字型', '字重'];
const rows = progs.map(p => [p.key, p.name, '#' + p.bg[0], '#' + p.bg[1], '#' + p.accent, '#' + p.ink, p.font[0], p.font[1]]);
const csv = [head, ...rows].map(r => r.join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(KIT, '節目配色與字型.csv'), '﻿' + csv);

// 2. 暫存資料夾組裝
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'goodtv-kit-'));
const root = path.join(stage, 'GOODTV_MG素材包');
fs.mkdirSync(path.join(root, '背景圖'), { recursive: true });
fs.mkdirSync(path.join(root, '背景提示詞'), { recursive: true });
for (const f of fs.readdirSync(KIT)) if (!f.endsWith('.zip')) fs.copyFileSync(path.join(KIT, f), path.join(root, f));
const IMG = path.join(ROOT, 'assets/img');
for (const f of fs.readdirSync(IMG)) if (/^bg_.*\.jpg$/.test(f)) fs.copyFileSync(path.join(IMG, f), path.join(root, '背景圖', f));
for (const f of fs.readdirSync(path.join(IMG, 'prompts'))) fs.copyFileSync(path.join(IMG, 'prompts', f), path.join(root, '背景提示詞', f));
fs.writeFileSync(path.join(root, '說明.txt'), [
  'GOODTV MG 素材包',
  '- 名牌／經文卡／金句卡批次_範例.txt：貼到「圖解模板」的「批次輸出」。',
  '- 節目配色與字型.csv：13 個節目的配色與字型代號。',
  '- 範例字幕.srt：示意字幕，可拿來練習請 AI 規劃 MG。',
  '- 提示詞範本.md：生背景、生素材表、請 AI 做效果的提示詞。',
  '- 背景圖／背景提示詞：14 張節目背景與原提示詞（AI 生成，無文字與肖像）。',
  '字型請另外取得並確認授權；經文、人名、數據播出前請編審確認。',
].join('\r\n'));

// 3. 打包。Windows 用 .NET ZipFile（中文檔名以 UTF-8 存入；bsdtar 會存成本機碼頁，換語系電腦會亂碼）
const zip = path.join(KIT, 'GOODTV_MG素材包.zip');
if (fs.existsSync(zip)) fs.unlinkSync(zip);
const r = process.platform === 'win32'
  ? spawnSync('powershell.exe', ['-NoProfile', '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory('${root}', '${zip}', 'Optimal', $true)`], { stdio: 'inherit' })
  : spawnSync('zip', ['-r', zip, 'GOODTV_MG素材包'], { cwd: stage, stdio: 'inherit' });
fs.rmSync(stage, { recursive: true, force: true });
if (r.status !== 0) { console.error('打包失敗'); process.exit(1); }
console.log('已輸出', zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
