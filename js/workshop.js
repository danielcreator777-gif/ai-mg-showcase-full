/* 實操教學：配方資料在 RECIPES 陣列，改內容只要改這裡。步驟打勾存在瀏覽器（localStorage）。 */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const LS = 'goodtv.workshop.v1';
const KIT = f => 'assets/kit/' + encodeURIComponent(f);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 1800); };

const RECIPES = [
  {
    id: 'nameplate', title: '5 分鐘做一張名牌（透明 PNG）', time: '約 5 分鐘', level: '入門', tag: '單張圖解',
    goal: '講員、來賓、見證人的姓名條。改字、換節目風格後直接下載透明底 PNG，拖進剪輯軟體就能用；要做很多張就用批次輸出。',
    kit: [['名牌批次_範例.txt', '名牌批次_範例.txt'], ['節目配色與字型.csv', '節目配色與字型.csv']],
    steps: [
      ['打開「圖解模板」，選「名牌」分頁', '上方分頁有六種：名牌、經文卡、金句卡、流程圖、對照圖、時間軸。'],
      ['選節目風格、字型、畫面比例', '節目風格有 11 種（例如講員／特會、福音見證、國度報導）；畫面比例 16:9 適合放時間軸，1:1 與 9:16 適合社群。'],
      ['在「內容」填姓名、職稱、標籤', '預覽會即時更新。文字太長會自動縮小，太長時請縮短職稱。預覽底（照片、白、黑）只是用來看效果。'],
      ['在「輸出」選範圍與倍率', '「滿版畫面」：名牌已放在畫面位置，直接放時間軸最上層。「只裁切物件」：得到一張小圖，自己擺位置。倍率 2× 較清晰。'],
      ['按「下載 PNG」', '也可以按「複製到剪貼簿」，直接貼進簡報或訊息。'],
      ['有很多人？用「批次輸出」', '每行一位，格式「姓名｜職稱｜標籤」（職稱、標籤可省略）。可以直接複製素材包裡的名牌批次範例貼上。', '陳美玲｜真情部落格 見證人｜見證\n王大明｜牧師｜講員\n林小華｜愛＋好醫生 主持人'],
    ],
    pit: ['人名、職稱請照節目表核對，播出前交編審確認。', '「複製到剪貼簿」在部分瀏覽器或非安全連線會失敗，改按下載即可。', '預覽底不會輸出，透明角落在剪輯軟體裡會是透明的。'],
    go: [['開啟「圖解模板」', 'cards.html#nameplate']],
  },
  {
    id: 'verse', title: '經文卡與金句卡（含批次）', time: '約 5 分鐘', level: '入門', tag: '單張圖解',
    goal: '經文卡含出處與譯本；金句卡有滿版款（含漸層背景，可直接發社群）與透明款（疊在影片上）。',
    kit: [['經文卡批次_範例.txt', '經文卡批次_範例.txt'], ['金句卡批次_範例.txt', '金句卡批次_範例.txt']],
    steps: [
      ['選「經文卡」或「金句卡」分頁', '經文卡 3 款、金句卡 3 款，可以多試幾款看哪個適合。'],
      ['填出處與經文（或金句與署名）', '經文超過約 90 字建議分兩張。譯本標示要依實際使用版本填寫。'],
      ['選畫面比例', '16:9 放時間軸；1:1 做 IG；9:16 做 Reels、Shorts。'],
      ['下載 PNG，或批次輸出', '批次格式——經文卡：「出處｜經文」；金句卡：「金句｜署名｜標籤」，金句內要換行請用 / 。', '約翰福音 3:16｜神愛世人，甚至將他的獨生子賜給他們，叫一切信他的，不至滅亡，反得永生。\n禱告不是要改變神，/而是讓神改變我們。｜講員姓名｜示範節目'],
    ],
    pit: ['經文逐字請對照所用譯本核對，不要憑記憶。', '滿版金句卡的背景是漸層，不是透明；要疊在影片上請選卡片款或色條款。'],
    go: [['開啟經文卡', 'cards.html#verse'], ['開啟金句卡', 'cards.html#quote']],
  },
  {
    id: 'diagram', title: '流程圖、對照圖、時間軸', time: '約 8 分鐘', level: '入門', tag: '單張圖解',
    goal: '把講稿裡的步驟、觀點對比、時間順序做成一張圖，現場改字立刻重出。',
    kit: [['範例字幕.srt', '範例字幕.srt']],
    steps: [
      ['選「流程圖」「對照圖」或「時間軸」', '流程圖適合步驟、禱告五步、課程流程；對照圖適合迷思與真相、前後比較；時間軸適合歷史、人生轉折、讀經進度。'],
      ['流程圖：每行一個步驟', '用「｜」分隔標題與說明（說明可省略），最多 8 步；9:16 直式會自動改成由上往下。', '選節目風格｜十一種可選\n改文字｜每行一個步驟\n下載 PNG｜透明底'],
      ['對照圖：左右各一欄', '每行一個項目，符號可選圓點、✕／✓ 或編號；直式 9:16 會上下排列。'],
      ['時間軸：每行一個節點', '格式「標籤｜事件｜說明」（說明可省略）；橫向最多 7 個節點、直向最多 8 個。', '1990｜加入教會｜第一次來到主日\n2005｜人生低谷｜遇見關懷小組\n2020｜開始服事｜成為志工'],
      ['下載透明 PNG，放進時間軸', '圖放在講員畫面上方軌道，位置與大小可在剪輯軟體裡調整。'],
    ],
    pit: ['項目太多時字會變小，建議拆成兩張，每張 4～6 項最清楚。', '數據與年份請編審核對，示範資料只是示意。'],
    go: [['開啟流程圖', 'cards.html#flow'], ['開啟對照圖', 'cards.html#compare'], ['開啟時間軸', 'cards.html#timeline']],
  },
  {
    id: 'newcards', title: '音樂、青年、學堂、食譜類圖解（11 款新模板）', time: '約 8 分鐘', level: '入門', tag: '單張圖解',
    goal: '圖解模板頁的後四組分頁：音樂節目（歌詞字卡、曲目表、活動海報卡）、青年專區（投票圖卡、懶人包、反應貼圖）、好信息學堂（課程大綱、檢查表）、食譜（食材清單、食譜步驟、營養成分卡）。用法跟名牌一樣：改字、換節目風格、下載透明 PNG。',
    kit: [['反應貼圖批次_範例.txt', '反應貼圖批次_範例.txt'], ['提示詞範本.md', '提示詞範本.md']],
    steps: [
      ['打開「圖解模板」，在上方分頁找到你的節目類型', '分頁依「音樂節目／青年專區／好信息學堂／食譜」分組，前面「基本」組是名牌、經文卡、金句卡等。'],
      ['填內容，注意每款的格式提示', '清單類（曲目、選項、課程、食材、步驟）都是每行一項，用「｜」分隔欄位，格式寫在「內容」欄和下方說明。'],
      ['投票圖卡、曲目表、課程大綱、檢查表有「目前進度」類欄位', '例如投票圖卡的百分比會自動標出領先者；曲目表可標出「目前第幾首」；課程大綱會把已上完的課打勾；檢查表可設定已完成幾項。'],
      ['滿版款直接發社群，透明款疊在影片上', '活動海報卡（海報款）、投票圖卡（滿版背景）適合社群；其餘預設透明底，可疊在影片下方。畫面比例可選 16:9、1:1、9:16。'],
      ['反應貼圖：用批次輸出一次做多張', '每行一張貼紙，每張輸出成一個透明 PNG，疊在影片上當反應字。', '哇！\n真的嗎？\n+1\n阿們'],
    ],
    pit: ['歌詞須取得授權才能使用，範例歌詞只是示意；營養數值要由營養師確認。', '投票結果、百分比請填實際數據，示範數字只是示意。'],
    go: [['開啟歌詞字卡', 'cards.html#lyric'], ['開啟投票圖卡', 'cards.html#vote'], ['開啟食譜步驟', 'cards.html#recipe']],
  },
  {
    id: 'effects', title: '改效果範例，存成 PNG 或透明影片', time: '約 10 分鐘', level: '進階', tag: '動態 MG',
    goal: '從效果範例挑一個最接近的，改字、換配色與字型後存圖或輸出影片。',
    kit: [['節目配色與字型.csv', '節目配色與字型.csv']],
    steps: [
      ['在「效果範例」找最接近的', '上方可以依分類篩選，也可以搜尋；看到喜歡的先按卡片 ☆ 加入「我的精選」。'],
      ['點卡片開啟播放器，在「調整」分頁改字', '可改文字、節目配色（14 組）、字型與背景；背景只是預覽用，動畫本身是透明的。'],
      ['確認文字沒被切到', '播放器可以開「安全框」，檢查電視安全區。'],
      ['按「存 PNG」存下目前這一格', '想要靜態圖，這樣就夠了。'],
      ['要動態：「錄製透明 WebM」', '預覽用，檔案小，可以先傳給同事確認方向。'],
      ['要給剪輯軟體：輸出透明 MOV（本機版）', '格式選「透明 MOV・ProRes 4444」（Premiere 建議）或「QuickTime Animation」（檔案較小）。線上版沒有渲染伺服器，需要向分享者索取本機版。', 'node tools/render.mjs lower-third --set name=王小明 --set title=GOOD TV 記者 --theme kingdom'],
    ],
    pit: ['動畫改字後如果換行位置怪，縮短文字比放大字級有效。', '輸出影片是逐格渲染，長片會比較久，網頁會顯示進度。'],
    go: [['開啟效果範例', 'index.html']],
  },
  {
    id: 'edit', title: '放進 Premiere／剪映', time: '約 5 分鐘', level: '入門', tag: '後製',
    goal: '把透明 PNG 或透明 MOV 放在影片上方，不用再手動去背。',
    kit: [],
    steps: [
      ['匯入素材', '把下載的 PNG 或 MOV 拖進專案。PNG 預設會放約 5 秒，可以拉長或縮短。'],
      ['放在影片上方的軌道', 'Premiere：放 V2 以上；剪映：放畫中畫軌。透明部分會露出下面的影片。'],
      ['滿版 PNG 不用調位置，裁切版自己擺', '輸出時選「滿版畫面」，圖和畫面一樣大，對齊就好；選「只裁切物件」則要自己拖到想要的位置。'],
      ['加淡入淡出', '在素材開頭、結尾加預設的「交叉溶解」，或用不透明度關鍵幀。'],
      ['確認安全區與字幕不衝突', '名牌放在左下或右下，避開字幕；字幕位置以節目規範為準。'],
    ],
    pit: ['透明 MOV 在 Premiere 建議用 ProRes 4444；檔案太大時改 QuickTime Animation。', '素材放進去背景變黑或白：先確認輸出時沒有選「含背景」的 MP4。'],
    go: [],
  },
  {
    id: 'bg', title: '生背景與素材（再切成透明 PNG）', time: '約 15 分鐘', level: '進階', tag: 'AI 生圖',
    goal: '用 AI 生節目背景或一組物件的素材表，再去背成可以反覆使用的透明 PNG。省錢作法是一次生一張素材表，不要一個物件生一張。',
    kit: [['提示詞範本.md', '提示詞範本.md'], ['GOODTV_MG素材包.zip（含 14 張背景與原提示詞）', 'GOODTV_MG素材包.zip']],
    steps: [
      ['先看素材包的背景圖與提示詞', '14 張節目背景（舞台、禮拜堂、診所、兒童…）和原提示詞都在素材包，可以直接拿來用，不必重生。'],
      ['要新背景：複製「生節目背景圖」提示詞', '把場景換成你的節目，保持「中央與左下角要乾淨、不要文字與人物」，文字之後交給程式排版。', '皮克斯風 3D 渲染，柔和的電影感打光，乾淨現代的質感，16:9 寬幅橫式背景圖，用於基督教電視台的節目。畫面中央與左下角必須保持平靜、不雜亂。沒有人物、沒有文字、沒有標誌。傍晚溫暖的客廳。'],
      ['要多個物件：生一張素材表', '3×3 格狀、純綠 #00FF00 背景、物件之間留大片空白；物件本身避開綠色。完整提示詞在「提示詞範本」。'],
      ['去背、切成一個一個透明 PNG', '用色鍵去背，並檢查邊緣沒有綠邊、物件沒被切斷。'],
      ['檢查每一張', '人物的手要有 5 隻手指頭；不能有圖中文字、Logo 或浮水印；有問題的調提示詞再生，每張素材表最多重生一次。'],
    ],
    pit: ['不要叫生圖模型畫中文字，容易錯字；文字一律交給圖解模板或 MG 程式排版。', '不要使用主持人肖像與節目 Logo 原圖，除非已取得同意。'],
    go: [],
  },
  {
    id: 'ai', title: '請 AI 幫你做新的效果或新的圖解款式', time: '約 15 分鐘', level: '進階', tag: 'AI 協作',
    goal: '現成範例不夠用時，把需求用提示詞交給 AI，先要清單再動工，做完用瀏覽器截圖確認。',
    kit: [['提示詞範本.md', '提示詞範本.md'], ['範例字幕.srt', '範例字幕.srt']],
    steps: [
      ['先請 AI 看講稿，列出適合放 MG 的位置', '先要「清單」，確認後才動工，避免做了不要的東西。', '這是節目講稿（或 SRT）：【貼上】\n請列出適合放 MG 的位置：時間點、要做的類型（名牌／重點字卡／圖解／數據圖表）、畫面文字與停留秒數，\n先給我清單確認，不要直接動工。'],
      ['確認清單，挑最重要的 2～3 個', '先做少量，確認風格對了再擴大。'],
      ['請 AI 做新的 MG 效果', '要寫清楚節目名稱、風格、文字、尺寸與輸出格式；請它先參考「效果範例」最接近的再改。', '請用 goodtv-mg-effects（GSAP＋PixiJS）幫我做一個【效果，例：講員姓名標】。\n節目：【節目名稱】，風格：【例：莊重、深色底金字】\n尺寸：1920×1080，29.97fps，背景透明\n輸出：透明 MOV（ProRes 4444）'],
      ['或請 AI 在圖解模板新增一款', '欄位要列出哪些文字可改，並要求三種畫面比例都截圖確認沒有切到字。'],
      ['人看過再用', '人名、經文、讀音、數據由編審確認；AI 做的是第一版，不是定稿。'],
    ],
    pit: ['需要有 Claude Code 或 Codex，並安裝 goodtv-mg-effects skill（備份在專案的 skill 資料夾）。', '提示詞越具體越好；「做漂亮一點」比「深藍底、金色細線、左下角」差很多。'],
    go: [['看常見問題', 'faq.html']],
  },
];

/* ---------- 打勾進度 ---------- */
let done = {}; try { done = JSON.parse(localStorage.getItem(LS) || '{}'); } catch { done = {}; }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(done)); } catch { } };
const key = (r, i) => `${r.id}:${i}`;
const total = RECIPES.reduce((a, r) => a + r.steps.length, 0);

/* ---------- 畫面 ---------- */
const box = $('#recipes'), nav = $('#wnav');
RECIPES.forEach((r, ri) => {
  const sec = document.createElement('section');
  sec.className = 'recipe'; sec.id = r.id;
  sec.innerHTML = `
    <div class="rhead"><div class="rnum">${ri + 1}</div><div>
      <h2>${esc(r.title)}</h2>
      <div class="rmeta"><span>${esc(r.time)}</span><span>${esc(r.level)}</span><span class="o">${esc(r.tag)}</span></div></div></div>
    <p class="rgoal">${esc(r.goal)}</p>
    ${r.kit.length ? `<div class="rkit"><b>需要的素材</b>${r.kit.map(([l, f]) => `<a href="${KIT(f)}" download>⬇ ${esc(l)}</a>`).join('')}</div>` : '<div class="rkit"><b>需要的素材</b><em>不需要額外檔案，用上一步做好的圖或影片</em></div>'}
    <ol class="steps">${r.steps.map(([t, d, code], i) => `
      <li class="step" data-k="${key(r, i)}"><input type="checkbox" aria-label="完成第 ${i + 1} 步">
        <div class="sb"><div class="st">${esc(t)}</div><p class="sd">${esc(d)}</p>
        ${code ? `<div class="code"><pre>${esc(code)}</pre><button type="button">複製</button></div>` : ''}</div></li>`).join('')}</ol>
    <div class="pit"><b>常見錯誤</b><ul>${r.pit.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    ${r.go.length ? `<div class="rgo">${r.go.map(([l, h], i) => `<a class="btn${i ? '' : ' primary'}" href="${h}">${esc(l)} →</a>`).join('')}</div>` : ''}`;
  box.appendChild(sec);
  const a = document.createElement('a'); a.href = '#' + r.id; a.dataset.id = r.id;
  a.innerHTML = `<i>${ri + 1}</i><span>${esc(r.title.replace(/（.*?）/g, ''))}</span>`;
  nav.appendChild(a);
});

function refresh() {
  let n = 0;
  RECIPES.forEach(r => {
    let c = 0;
    r.steps.forEach((_, i) => { const li = $(`[data-k="${key(r, i)}"]`), on = !!done[key(r, i)]; li.classList.toggle('done', on); $('input', li).checked = on; if (on) { c++; n++; } });
    $(`#wnav a[data-id="${r.id}"]`).classList.toggle('done', c === r.steps.length);
  });
  $('#wprog').innerHTML = `已完成 ${n} / ${total} 步<div class="bar"><i style="width:${Math.round(n / total * 100)}%"></i></div>${n ? '<button type="button" id="wReset">清除打勾</button>' : ''}`;
  const rb = $('#wReset'); if (rb) rb.onclick = () => { done = {}; save(); refresh(); };
}
box.addEventListener('change', e => {
  const li = e.target.closest('.step'); if (!li) return;
  if (e.target.checked) done[li.dataset.k] = 1; else delete done[li.dataset.k];
  save(); refresh();
});
box.addEventListener('click', async e => {
  const b = e.target.closest('.code button'); if (!b) return;
  const txt = $('pre', b.parentElement).textContent;
  try { await navigator.clipboard.writeText(txt); } catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast('已複製');
});
refresh();

/* ---------- 捲動時左側高亮 ---------- */
const links = [...nav.querySelectorAll('a')];
const io = new IntersectionObserver(es => {
  es.forEach(en => { if (en.isIntersecting) links.forEach(l => l.classList.toggle('on', l.dataset.id === en.target.id)); });
}, { rootMargin: '-90px 0px -65% 0px' });
RECIPES.forEach(r => io.observe($('#' + r.id)));
links[0].classList.add('on');

/* 素材包大小 */
fetch(KIT('GOODTV_MG素材包.zip'), { method: 'HEAD' }).then(r => { const n = +r.headers.get('content-length'); if (n) $('#kitInfo').textContent = `整包約 ${(n / 1048576).toFixed(1)} MB。`; }).catch(() => { });
})();
