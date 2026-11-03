# 範例開發說明（給人與 AI）

每個分類一個檔案（`brand.js`、`people.js`…），每個範例呼叫一次 `MG.add({...})`。`brand.js` 是寫法範本，先讀它。

## MG.add 欄位
| 欄位 | 說明 |
|---|---|
| `id` | 英文 kebab-case，唯一 |
| `cat` | brand／people／cards／charts／fx／bible／music／credits／ambient／image／social／tech3d |
| `title`、`sub` | 中文標題、一句話說明（卡片上顯示） |
| `use`、`fit` | 用途、適合的 GOODTV 節目 |
| `dur`、`hold` | 動畫長度（秒）、播完停留秒數（預設 1.2） |
| `ratio` | `'16:9'`（預設）或 `'9:16'`（1080×1920） |
| `alpha` | `true` 透明疊加（預設）；滿版畫面設 `false` 並自己畫背景 |
| `bg` | 預覽背景：`studio`、`studio2`、`room`、`scene`、`black`、`green`、`checker` |
| `theme`、`font` | 預設配色 key（`goodtv`、`kingdom`、`abundant`、`goal`、`winner`、`blog`、`share`、`gospel400`、`kouzhu`、`renewal`、`bible365`、`shorts`、`ai`、`hymn`）與字型 key（`line`、`jh`、`kai`、`ming`） |
| `tags` | 技術標籤（中文），2–4 個 |
| `fields` | 可改欄位 `[{k, label, v, type?}]`；type：省略＝單行文字、`'textarea'`、`'num'`、`'select'`（加 `options`） |
| `prompt` | **動態設計**的條列描述（1. 2. 3.…，含秒數、ease、顏色角色），會嵌進可複製提示詞 |
| `imagePrompt` | 有用到 AI 生圖素材才寫：生成素材表的繁體中文提示詞 |
| `assets`、`anims` | 需要預載的圖片網址、動態 WebP 網址 |
| `thumbT` | 卡片縮圖取的時間點（秒），預設 dur×0.7 |
| `build(s, f, t, tl, h)` | 建立畫面：`s` 根容器、`f` 欄位值、`t` 配色、`tl` 暫停的 GSAP timeline、`h` helper |

## 配色 t
`t.c1` 主色、`t.c2` 副色、`t.acc` 強調色、`t.ink` 主色上的文字色、`t.dark` 深色。全部是數字色碼（0xRRGGBB）。
注意：有些節目的 `acc` 是白色或很淺（例如 goal、abundant），文字放在淺色上時要改用 `t.c1`／`t.dark`，確保對比。

## Helper h
- `h.W h.H h.cx h.cy`：畫面尺寸與中心
- `h.T(str, size, {w:400|700|800, fill, stroke, sw, shadow, ls, wrap, lh, align, anchor:[.5,.5], font})` → PIXI.Text
- `h.chars(str, size, o)` → 單行逐字容器，`c.items` 每個字（錨點置中）、`c.w` 總寬；整排以 (0,0) 置中
- `h.para('第一行\n第二行', size, o)` → 多行逐字，`c.items` 依閱讀順序
- `h.R(w, h, color, {r, a, stroke, sw, c:true置中})` → 圓角矩形 Graphics
- `h.circle(r, color, {a, stroke, sw})`
- `h.grad(w, h, [c1, c2, ...], {dir:'v', radial, diag, r})` → 漸層 Sprite（顏色可為數字或 CSS 字串）
- `h.glow(r, color, a)` → 柔光圓點 Sprite（需 `anchor.set(.5)`）
- `h.canvas(w, h, (ctx,w,h)=>{})` → Canvas 2D 畫成 Sprite（一次性）
- `h.liveCanvas(w, h)` → `s.redraw((ctx,w,h)=>{...})`，在 `h.tick` 裡每格重畫
- `h.img(url, {h | w, anchor})`、`h.anim(webpUrl, {h, anchor, fps, offset})`（url 要列在 assets／anims）
- `h.path([[x,y],...], {w, color})` → 設 `g.progress` 0→1 逐步畫出線條（用 tl.to(g,{progress:1})）
- `h.snap(container, parent)` → 拍成 Sprite，可當文字形狀遮罩（`shine.mask = h.snap(word, s)`）；Graphics 也能直接當矩形遮罩
- `h.filter(glslFragment, {uTime:0, uColor:[r,g,b]})` → 自訂 GLSL 濾鏡（ES 3.0：`in vec2 vTextureCoord; out vec4 finalColor; uniform sampler2D uTexture;`，自訂 uniform 用 `f.resources.u.uniforms.uTime = t` 更新）
- `h.tick(t => {...})`：每格依「時間 t」更新（粒子、循環、待機動態都放這裡；**不要用 Date.now 或 Math.random**）
- `h.rnd()` 或 `MG.rng(seed)`：固定種子亂數
- `h.mix(c1, c2, k)` 混色、`h.hex(c)`、`h.css(c, a)`
- `h.lines(str)` 多行文字→陣列、`h.pairs(str)`「標籤:數值」多行→`[{label, value}]`

## GSAP 補間的額外屬性
Pixi 物件可直接補間 `x y alpha rotation`，另外加了：`sc`（等比縮放）、`sx`、`sy`、`rot`（角度）、`px`/`py`（pivot）、`blur`（自動加模糊濾鏡）。
例：`tl.fromTo(c, {alpha:0, sc:1.6, blur:20}, {alpha:1, sc:1, blur:0, duration:.7, ease:'power3.out'}, .6)`

## 規則
1. 動畫全部放進 `tl`，連續效果放進 `h.tick`；同一個時間 t 一定畫出同一個畫面（可逐格渲染）。
2. 要讓 timeline 撐到 dur，可加 `tl.set({}, {}, dur)`。
3. 文字一律來自 `f`，不要寫死在 build 裡（標籤說明除外）。字級不小於 32px，重要內容放在 5% 安全框內。
4. 透明範例不要畫滿版背景；`alpha:false` 的才畫背景。
5. 中文字型預設 LINE Seed TW（`h.font`），字重 400／700／800。
6. 不用外部套件，只用 PIXI 8 與 gsap 3.15；例外是 `tech3d` 類可用 `js/vendor` 裡的 Three.js 0.149（全域 `THREE`）與 Matter.js 0.19（全域 `Matter`），寫法見 `three_matter.js`：Three.js 每格依 t 設定後 `render`，再把它的 canvas 當 Pixi 貼圖 `tex.source.update()`；Matter.js 在 build 時用 1/60 秒固定步長先算完整段物理、存下位置，tick 依 t 取值。PIXI 8 API：`new PIXI.Graphics().rect(x,y,w,h).fill({color, alpha})`、`.roundRect()`、`.circle()`、`.poly([...])`、`.moveTo().lineTo().stroke({width,color,cap:'round'})`、`.arc()` 前先 `moveTo` 起點。
7. 檢查：`node tools/render.mjs sheet <id> [<id>...]` 會輸出 `out/qa/<id>.jpg`（6 個時間點），用看圖工具逐張檢查文字是否被裁切、重疊、對比不足、超出畫面。
