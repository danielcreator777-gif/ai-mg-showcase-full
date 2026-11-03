---
name: goodtv-mg-effects
description: GOODTV 電視節目 MG 動畫效果庫（GSAP 3.15 + PixiJS 8）：側標、姓名標、字卡、動態圖表、效果字、聖經經文卡、動態歌詞、End Credits、背景氛圍、AI 生圖素材動態（去背 PNG／WebP 循環／綠幕去背）、9:16 短影音。使用者說「做一個○○姓名標／側標／經文卡／歌詞／片尾名單／圖表動畫」「照展示網站那個效果做」「輸出透明 MOV」「用 goodtv-mg-effects」，或要為 GOODTV 節目做電視包裝動態、要把範例改字／換節目配色／輸出成影片時，一定要使用此 skill。新增效果前先看有沒有現成範例可改。
---

# goodtv-mg-effects：GOODTV 節目動態效果庫

本 skill 是「GOODTV 節目動態設計展示」網站的完整來源：引擎、75 個可播放範例、渲染工具。所有範例都是「時間 t → 畫面」，能逐格渲染成 1920×1080 29.97fps 影片（透明 ProRes 4444 MOV 或 MP4）。

專案位置：`D:\Claude專案\GOODTV_MG動畫介紹影片\showcase`（網站本體；本 skill 資料夾是它的備份與說明）。網站只在本機使用，不上傳。

## 先做什麼
1. 先看有沒有現成範例：`node tools/render.mjs list`（列出全部 id、分類、標題）。
2. 有現成的 → 直接改字／配色／背景輸出（見下方「輸出影片」）。
3. 沒有 → 讀 `demos/README_開發說明.md`（API 與規則）和 `demos/brand.js`（寫法範本），在對應分類檔新增一個 `MG.add({...})`，再用 `sheet` 檢查。

## 目錄
- `engine/core.js`：引擎（`MG.add`、Scene、helper `h.T/chars/R/grad/glow/path/filter/snap/anim…`、可複製提示詞產生器 `MG.promptFor`、背景清單 `MG.bgs`）
- `engine/site-fx.js`：網站自己的動態（頁首 PixiJS 水波折射 Shader、GSAP 進場、ScrollTrigger）
- `engine/*.min.js`：PixiJS 8.6.6、GSAP 3.15.0、ScrollTrigger
- `demos/*.js`：11 個分類的範例（brand／people／cards／charts／fx／bible／music／credits／ambient／image／social）
- `tools/render.mjs`：逐格渲染與檢查；`tools/serve.mjs`：本機網站；`tools/shot.mjs`：網頁截圖

用在網站專案時，檔案位置是 `js/core.js`、`js/demos/`、`js/vendor/`、`tools/`、`assets/`（素材：`assets/img` 背景、`assets/cut` 去背物件、`assets/hosts` 角色 WebP、`assets/tony` 逐格姿勢）。

## 輸出影片（在 showcase 資料夾執行）
```
node tools/render.mjs lower-third                       # 透明 ProRes 4444 MOV → out/lower-third.mov
node tools/render.mjs lower-third --qtrle               # 透明 QuickTime Animation（檔案較小）
node tools/render.mjs scripture-card --mp4 --bg bg_sanctuary   # 疊在背景上的 H.264 MP4
node tools/render.mjs lower-third --set name=王小明 --set title=GOOD TV 記者 --theme kingdom --font jh
```
- `--set 欄位=值`：改文字欄位（多行用 `\n`）；欄位名稱看範例的 `fields`。
- `--theme`：節目配色 key（goodtv、kingdom、abundant、goal、winner、blog、share、gospel400、kouzhu、renewal、bible365、shorts、ai、hymn）。
- `--bg`：背景 key（見 `MG.bgs`，如 bg_talk、bg_sanctuary、bg_news）或 6 碼色號。
- 9:16 範例輸出 1080×1920。需要 ffmpeg 與 Edge/Chrome。

## 檢查（每次新增或修改範例都要做）
```
node tools/render.mjs sheet <id> [<id>...]    # out/qa/<id>.jpg：6 個時間點縮圖（灰底＝透明）
node tools/render.mjs contact all             # out/qa/contact_N.jpg：全部範例疊在各自背景上的總覽
node tools/render.mjs time <id> 0.5 1 2       # 診斷：每格耗時
```
用看圖工具逐張檢查：文字有沒有被裁切、重疊、超出 5% 安全框、對比不足；進場與待機動態要看得出來。

## 已知的坑（都踩過）
- 單格 PNG 超過 4MB 會卡住除錯通道 → render.mjs 已分段傳輸。
- 縮放為 0 或用 skew 做抖動，在逐格輸出會卡死 → core 的 `hideZero` 已處理，抖動請用 rotation。
- 自訂 GLSL 片段著色器宣告 `uInputSize`／`uOutputFrame` 要加 `highp`，否則連結失敗且不報錯。
- LINE Seed TW 的中文字在文字框裡偏上約 8% → 範例加 `vc: true`（`MG.inkOffset` 依實際筆畫置中）。
- 文字 `padding` 不為 0 時字形會偏移；需要精準置中就設 `pad: 0`。
- 淺色強調色（goal、abundant）上的文字要改用 `t.c1`／`t.dark`，注意對比。
- 縮圖與動畫都要用固定種子亂數（`MG.rng`），不要用 `Math.random`／`Date.now`。

## 生圖素材（需要新背景或角色時）
預設用 Codex CLI（走 ChatGPT 訂閱，不另外花費）：
```
python "C:\Users\daniel-huang\.claude\skills\topic-short-video\scripts\codex_image.py" --prompt-file <提示詞.txt> --out <資料夾> --name <檔名> --size 1536x1024
```
- 背景：沿用 `assets/img/prompts/bg_*.txt` 的寫法（繁體中文提示詞：皮克斯風 3D、中央留白、無人物無文字）。
- 多個物件或姿勢 → 一張素材表（純綠 #00FF00 背景，6–10 個物件，不重疊），再自動去背、連通區域切割；網站「素材表 → 去背 → 切割」範例有示意。
- 人物的手一律 5 指，生成後逐張檢查。
- 圖中文字另用程式排版，不要靠生圖模型寫字。

## 提示詞
每個範例播放器的「提示詞」分頁會依目前文字、配色、字型產生完整提示詞；沒有現成範例時，用網站「通用提示詞」模板（`#masterPrompt`）。
