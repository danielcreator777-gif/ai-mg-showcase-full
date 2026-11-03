/* =====================================================================
   常見問題頁：PixiJS 頁首（漂浮的問號對話泡泡）＋ GSAP 手風琴、篩選、搜尋
   ===================================================================== */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const reduce = SiteFX.reduce;
  const FONT = 'LINE Seed TW';
  await Promise.all(['700', '800'].map(w => document.fonts.load(`${w} 40px "${FONT}"`, '字?')));

  /* ===================== 問答資料 ===================== */
  const CATS = [
    { id: 'basic', name: '基本概念', ic: '💡' },
    { id: 'cost', name: '成本與時間', ic: '⏱️' },
    { id: 'quality', name: '品質與修改', ic: '🎯' },
    { id: 'tech', name: '技術與輸出', ic: '🛠️' },
    { id: 'legal', name: '版權與安全', ic: '🔒' },
    { id: 'people', name: '人力與導入', ic: '👥' },
  ];
  const QA = [
    // ---------- 基本概念 ----------
    { c: 'basic', q: 'MG 是什麼？跟一般動畫、剪輯特效有什麼不同？', a: `<p>MG（Motion Graphics，動態圖像）主角是<b>資訊</b>：文字、圖示、數字、流程、地圖。目的是幫觀眾看懂、記住重點，例如姓名標、重點字卡、動態圖表、經文卡。</p><p>它不是以角色演戲為主的卡通，也不是剪輯軟體裡套用的轉場特效。詳細比較可看 <a href="intro.html#what">MG動態介紹</a>。</p>` },
    { c: 'basic', top: true, q: '為什麼要用 AI 做？After Effects 不行嗎？', a: `<p>After Effects 當然可以，MG 本來就能做；Premiere 的動態圖形範本也能直接改文字。AI Agent 的差別不在「能不能做」，而在<b>不必先有範本，並把重複的工序自動化</b>：依講稿或字幕自動拆分鏡、排時間、套版型、渲染與檢查，也能<b>批次輸出</b>。</p><p>人專注在<b>定方向</b>和<b>最後把關</b>。兩者可以並用：重要片頭仍可由設計師用 After Effects 精修，大量的資訊型 MG 交給 AI 流程。實際能省多少工時，要等試點逐集記錄後才有數字。</p>` },
    { c: 'basic', q: 'GSAP 和 PixiJS 是什麼？為什麼選這兩個？', a: `<ul><li><b>GSAP</b>：網頁動畫引擎，負責「什麼時間、什麼東西、怎麼動」，用一條時間軸統一控制。</li><li><b>PixiJS</b>：網頁 2D 繪圖引擎（WebGL），負責文字、圖形、圖片、粒子、濾鏡，大量物件也能流暢播放。</li></ul><p>選它們的原因：<b>可以程式化</b>（改字只改一行、可批量產生）、<b>可以逐格渲染</b>成正式影片、<b>免費可商用</b>，而且同一套技術也能做互動網頁（這個網站本身就是用它們做的）。</p>` },
    { c: 'basic', q: 'AI 在整個流程中做了什麼？人做什麼？', a: `<p>AI 負責六個步驟：讀字幕或講稿 → 拆分鏡 → 產生素材 → 寫成動畫程式 → 渲染並自我檢查 → 放進剪輯專案。</p><p>人只做兩件事：<b>定方向</b>（講什麼重點、用哪個節目風格、在哪裡出現）和<b>最後把關</b>（文字、經文、數據、畫面）。流程圖見 <a href="intro.html#flow">MG動態介紹．AI 怎麼做</a>。</p>` },
    { c: 'basic', q: '跟 Canva、剪映內建範本有什麼不同？', a: `<p>範本快速方便，但有三個限制：<b>風格難統一</b>（不是我們節目的配色字型）、<b>不會跟講話對時間</b>（要手動拉）、<b>不能批量</b>（一張一張改）。</p><p>這套流程可以套各節目的配色字型、依字幕時間自動同步、一次產出多張；需要時也能輸出成剪映草稿，在剪映裡繼續微調。</p>` },
    { c: 'basic', q: '手上只有文字、或只有一張圖，也能做嗎？', a: `<p>可以。依素材不同有不同做法：只有文字、單張圖解、有時間的字幕、只給主題和風格、有現成影片要加包裝、有數據表格。每種情況的步驟、時間和可複製的提示詞都整理在 <a href="intro.html#scenarios">不同情境，不同做法</a>。</p>` },

    // ---------- 成本與時間 ----------
    { c: 'cost', top: true, q: '要花多少錢？', a: `<ul><li><b>動畫引擎</b>：GSAP、PixiJS 免費可商用，不需要買 AE 外掛或素材庫。</li><li><b>AI 工具</b>：使用既有的 AI 訂閱；生圖預設用 Codex，走 ChatGPT 訂閱額度，<b>不另外計費</b>。</li><li><b>依用量計費的部分</b>：AI 配音、少數生圖備援，按次計費、金額小。</li></ul><p>試點期間會逐集記錄實際花費與工時，三個月後用實際數字評估。</p>` },
    { c: 'cost', top: true, q: '做一支要多久？', a: `<p>依情境而定（以下為估計值，試點期間實測）：</p><ul><li>改現成範例的字（姓名標、經文卡）：<b>幾分鐘</b></li><li>只有文字 → 重點字卡：約 10–20 分鐘</li><li>依字幕做整段資訊動畫：數分鐘的動畫約半天到一天（含確認與渲染）</li><li>只給主題 → 60–90 秒短影音：約 1–2 小時</li></ul><p>參考實例：《AI輕鬆學》#31 共 3 段、約 5～6 分鐘的資訊動畫、19 個場景，由 AI Agent 依字幕時間製作。</p>` },
    { c: 'cost', q: '要改一個字，要多久？', a: `<p>在網站播放器裡改字，畫面<b>立即更新</b>；正式影片只要重新渲染（幾分鐘），<b>不需要重新排時間</b>，因為動畫時間點是依字幕文字自動找的。</p>` },
    { c: 'cost', q: '渲染一支影片要多久？需要很好的電腦嗎？', a: `<p>一般辦公電腦就可以做。實測約 3 分鐘的 MG 畫面，在一般 Windows 電腦上用軟體繪圖逐格渲染約 10 分鐘；有獨立顯示卡會更快。</p><p>需要安裝的只有 Node.js、ffmpeg 與 Edge 瀏覽器（都是免費軟體）。</p>` },
    { c: 'cost', q: '三個月試點需要投入哪些資源？', a: `<ul><li><b>第 1 個月</b>：把《AI輕鬆學》的流程做成標準。</li><li><b>第 2 個月</b>：擴大到講台經文卡和社群短影音。</li><li><b>第 3 個月</b>：建立 GOOD TV 自己的 MG 範本庫。</li></ul><p>人力：1 位熟悉剪輯流程的同仁（每週部分時間）＋編審把關時間；工具：既有 AI 訂閱。</p>` },

    // ---------- 品質與修改 ----------
    { c: 'quality', top: true, q: '品質跟專業動畫師做的比起來如何？', a: `<p><b>資訊型 MG</b>（字卡、圖表、標註、經文卡、姓名標）可以達到播出品質，可到 <a href="index.html">效果範例</a> 實際播放判斷。</p><p>需要角色細膩表演、複雜 3D、電影級特效的內容，仍建議由專業動畫師製作。最理想的是分工：設計師定風格與範本，AI 大量產出，人最後把關。</p>` },
    { c: 'quality', q: '可以配合各節目的風格嗎？', a: `<p>可以。網站已建好 14 組節目配色（每組有主色、副色、強調色）、4 種字型、13 個節目示意角色，換配色只要一鍵。新節目建立一次風格設定，之後都能沿用。</p>` },
    { c: 'quality', q: '要修改時，流程怎麼走？', a: `<p>在播放器裡直接改字、換配色、換背景，現場就能看到結果；確定後用渲染工具重新輸出。修改內容會留在提示詞與設定裡，下一集可以沿用。</p>` },
    { c: 'quality', top: true, q: 'AI 會不會打錯字、弄錯經文或數據？', a: `<p><b>有可能</b>，所以流程裡一定有人把關：</p><ul><li>字幕來自<b>已校對</b>的字幕稿，經文一律用和合本逐字核對。</li><li>每次輸出都會產生每個時間點的檢查截圖，逐張看文字有沒有裁切、重疊、錯字。</li><li>數據類範例都標註「示意數據」，正式使用要附來源。</li><li>原文字義、讀音這類專業內容，播出前請編審確認。</li></ul>` },
    { c: 'quality', q: '每次做出來的結果會一樣嗎？', a: `<p>動畫部分<b>完全一樣</b>：所有動作都由時間決定、亂數用固定種子，同一份設定每次渲染出的畫面相同。</p><p>AI 生圖每次結果不同，所以滿意的素材會存檔重複使用，例如角色素材表、節目背景。</p>` },
    { c: 'quality', q: 'AI 生的人物會不會怪（例如手指）？', a: `<p>可能會，所以提示詞會明確要求手要五指、生成後逐張檢查，不合格就重生。角色會用「一張素材表生成多個姿勢」的方式，確保同一個角色前後一致。</p>` },

    // ---------- 技術與輸出 ----------
    { c: 'tech', q: '可以輸出哪些格式？能直接放進 Premiere 或剪映嗎？', a: `<ul><li><b>透明 MOV</b>（ProRes 4444 或 QuickTime Animation）：疊在節目畫面上用，Premiere、剪映都能用。</li><li><b>MP4</b>（H.264）：滿版畫面。</li><li><b>PNG</b> 單張。網頁上也能錄成透明 WebM 預覽。</li></ul><p>流程已能自動把 MG 放進 Premiere 的嵌套序列，或產生剪映草稿。</p>` },
    { c: 'tech', q: '解析度和影格率是多少？', a: `<p>預設 1920×1080（橫式）或 1080×1920（直式），29.97fps，對應 Premiere 序列標準。需要 4K 也可以調整，渲染時間會增加。</p>` },
    { c: 'tech', q: '有聲音嗎？音效、配樂、旁白怎麼處理？', a: `<p>MG 本身是畫面；製作時會從音效庫挑選音效並混音、統一響度。「只給主題」的短影音流程則包含 AI 配音、配樂與音效，可直接上傳。</p>` },
    { c: 'tech', q: '可以做直式短影音嗎？', a: `<p>可以。網站有 9:16 直式範例（Hook 大標、留言卡、強調字幕、追蹤 CTA），範例影片中也有 3 支直式知識短片。</p>` },
    { c: 'tech', q: '要會寫程式才能用嗎？', a: `<p>不用。用中文描述需求，AI 會寫程式；網站上可以直接改字、換配色、存圖、錄影。想做新效果時，複製每個範例附的<b>提示詞</b>給 Claude 或 Codex 即可。</p>` },
    { c: 'tech', q: '這個網站本身是怎麼做的？', a: `<p>同樣用 GSAP＋PixiJS：頁首的水波折射、介紹頁的六個情境示意動畫、這一頁漂浮的問號泡泡、捲動時的浮現效果都是。也就是說，這套技術除了做影片，也能做互動網頁、活動頁、數位看板。</p>` },
    { c: 'tech', q: '可以做 3D 效果嗎？', a: `<p>2.5D 效果可以（視差推軌、翻轉字、陰影、景深）。真正的 3D 場景可用 Three.js 等工具，需要另外評估時間與效果。</p>` },
    { c: 'tech', q: '可以一次產出很多張嗎？例如 365 天的經文卡？', a: `<p>可以，這正是程式化的優勢：把經文清單交給同一個範本，就能一次輸出所有影片或圖片，風格完全一致。</p>` },

    // ---------- 版權與安全 ----------
    { c: 'legal', q: '字型、音效、程式有版權問題嗎？', a: `<ul><li><b>字型</b>：預設的 LINE Seed TW 是 SIL OFL 開源授權，可商用；其他節目字型使用前會逐一確認授權。</li><li><b>音效</b>：來自 Pixabay，依其授權可商用。</li><li><b>GSAP</b>：自 2025 年起全部免費、可商用；<b>PixiJS</b>：MIT 開源授權。</li></ul>` },
    { c: 'legal', q: 'AI 生成的圖片可以商用嗎？', a: `<p>依目前 OpenAI 的使用條款，生成內容的權利歸使用者。製作時會避免生成真人肖像、他人商標與受版權保護的角色。</p>` },
    { c: 'legal', q: '主持人的卡通角色會不會有肖像權問題？', a: `<p>網站上的角色是依節目風格繪製的<b>示意插畫</b>，不是真人肖像。正式播出或對外使用前，需要取得主持人本人同意。</p>` },
    { c: 'legal', q: '經文和詩歌歌詞有版權問題嗎？', a: `<p>範例經文使用和合本（公有領域）與英文 KJV。詩歌歌詞多半有版權，正式使用前需要取得授權；網站範例<b>沒有使用</b>任何受版權保護的歌詞。</p>` },
    { c: 'legal', q: '資料會不會外流？這個網站會上傳嗎？', a: `<p>網站與影片渲染都在<b>本機</b>執行，網站成品不上傳。要注意的是，製作時講稿與字幕會交給 AI 服務（Claude、ChatGPT）處理；敏感內容可以先去識別化再交給 AI。</p>` },

    // ---------- 人力與導入 ----------
    { c: 'people', q: '誰來操作？需要訓練多久？', a: `<p>熟悉剪輯流程的同仁就可以。要學的是三件事：給 AI 什麼素材、怎麼描述需求、怎麼檢查成果。已有整理好的 Skill 和提示詞，建議先由 1 位同仁跟著試點節目實際做 2–3 集。</p>` },
    { c: 'people', top: true, q: '會取代美術或剪輯人員嗎？', a: `<p>不是取代，而是把<b>重複的工作</b>交給 AI。美術負責風格、範本與品質，剪輯負責節奏與把關；目標是讓省下來的時間照顧更多節目、做更有創意的內容，實際成效以試點記錄為準。</p>` },
    { c: 'people', q: '其他節目想用，要準備什麼？', a: `<ul><li>校對好的字幕或講稿（最理想是 SRT）</li><li>節目的配色、字型、Logo 規範</li><li>想強調的重點，或想放 MG 的段落</li></ul><p>再依 <a href="intro.html#scenarios">不同情境的做法</a> 選擇流程。</p>` },
    { c: 'people', q: '出錯或做不出來怎麼辦？', a: `<p>流程有檢查截圖、保留原始檔、不覆蓋原素材，出問題可以回到上一版。真的不適合用 AI 的內容，仍可回到傳統做法；這套流程是增加選項，不是唯一選項。</p>` },
    { c: 'people', q: '這些效果和影片在哪裡可以看？', a: `<p><a href="index.html">效果範例</a> 有 75 個可以直接播放、改字、換配色的效果；<a href="videos.html">範例影片</a> 有 11 支用這套流程做出來的影片，可以跳到定位點播放。</p>` },
  ];
  QA.forEach((x, i) => x.n = i + 1);

  /* ===================== 頁首：Pixi 問號泡泡 ===================== */
  (async () => {
    const cv = $('#faqFx'), host = cv.parentElement;
    const app = new PIXI.Application();
    await app.init({ canvas: cv, resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true, preference: 'webgl' });
    const mk = (ch, fill, ink) => {
      const c = document.createElement('canvas'); c.width = 160; c.height = 150; const x = c.getContext('2d');
      x.fillStyle = fill; x.beginPath(); x.roundRect(8, 8, 144, 110, 40); x.fill();
      x.beginPath(); x.moveTo(40, 110); x.lineTo(28, 144); x.lineTo(76, 112); x.fill();
      x.fillStyle = ink; x.font = `800 72px "${FONT}"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 80, 66);
      return PIXI.Texture.from(c);
    };
    const tex = [mk('?', '#FFFFFF', '#1450B8'), mk('?', '#FF8A2B', '#FFFFFF'), mk('!', '#2F86E8', '#FFFFFF'), mk('…', '#FFFFFF', '#FF8A2B'), mk('?', '#8FC4FF', '#0B2E78')];
    const rnd = (s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)(23);
    const B = Array.from({ length: 26 }, (_, i) => {
      const s = new PIXI.Sprite(tex[i % tex.length]); s.anchor.set(.5); app.stage.addChild(s);
      const z = .35 + rnd() * .75; s.scale.set(z * .7); s.alpha = 0;
      return { s, z, x: .5 + rnd() * .5, y: rnd(), sp: .02 + rnd() * .04, ph: rnd() * 6, ox: 0, oy: 0 };   // 集中在右半邊，避免壓到左側文字
    });
    B.sort((a, b) => a.z - b.z).forEach(b => app.stage.addChild(b.s));
    const ptr = { x: -999, y: -999 };
    host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; });
    host.addEventListener('pointerleave', () => { ptr.x = ptr.y = -999; });
    host.addEventListener('pointerdown', () => B.forEach(b => gsap.fromTo(b.s, { rotation: -.3 }, { rotation: 0, duration: .8, ease: 'elastic.out(1,.4)' })));
    gsap.to(B.map(b => b.s), { alpha: i => .35 + B[i].z * .5, duration: 1.2, stagger: .04, delay: .3 });
    let t = 0;
    app.ticker.add(tk => {
      t += tk.deltaMS / 1000; const W = app.screen.width, H = app.screen.height;
      for (const b of B) {
        const y = ((b.y - t * b.sp * b.z) % 1 + 1) % 1;
        let x = (W < 900 ? .15 + (b.x - .5) * 1.7 : b.x) * W + Math.sin(t * .6 + b.ph) * 30 * b.z, yy = y * (H + 160) - 80;
        const dx = x - ptr.x, dy = yy - ptr.y, d = Math.hypot(dx, dy);
        const push = d < 180 ? (180 - d) / 180 * 90 * b.z : 0;
        b.ox += ((d ? dx / d : 0) * push - b.ox) * .12; b.oy += ((d ? dy / d : 0) * push - b.oy) * .12;
        b.s.x = x + b.ox; b.s.y = yy + b.oy; b.s.rotation = Math.sin(t * .8 + b.ph) * .15;
      }
    });
    new IntersectionObserver(es => es[0].isIntersecting ? app.ticker.start() : app.ticker.stop()).observe(host);
  })();
  SiteFX.intro($('.hero-in'));

  /* 頁首統計 */
  $('#faqStats').innerHTML = `<div><b id="sQ">0</b><span>個問題</span></div><div><b id="sC">0</b><span>大類</span></div><div><b id="sT">0</b><span>題最常問</span></div>`;
  SiteFX.countUp($('#sQ'), QA.length, 0, 'fx-stats'); SiteFX.countUp($('#sC'), CATS.length, .15, 'fx-stats'); SiteFX.countUp($('#sT'), QA.filter(x => x.top).length, .3, 'fx-stats');
  SiteFX.glass('.stats > div');

  /* ===================== 清單 ===================== */
  const list = $('#faqList');
  list.innerHTML = CATS.map(c => `<section class="fsec" data-cat="${c.id}"><h2 class="fcat">${c.ic} ${c.name} <small>${QA.filter(x => x.c === c.id).length} 題</small></h2>${QA.filter(x => x.c === c.id).map(x => `
    <div class="qa" id="q-${x.n}" data-n="${x.n}">
      <button class="q" aria-expanded="false"><span class="qi">Q${x.n}</span><span class="qt">${x.q}</span>${x.top ? '<span class="star">★ 常問</span>' : ''}<span class="arr">▾</span></button>
      <div class="a"><div class="a-in">${x.a}</div></div>
    </div>`).join('')}</section>`).join('');
  $('#top5List').innerHTML = QA.filter(x => x.top).map((x, i) => `<li><a href="#q-${x.n}" data-go="${x.n}"><i>${i + 1}</i>${x.q}</a></li>`).join('');

  const setOpen = (el, open, instant) => {
    if (el.classList.contains('open') === open) return;
    el.classList.toggle('open', open); $('.q', el).setAttribute('aria-expanded', open);
    const a = $('.a', el);
    if (reduce || instant) { a.style.height = open ? 'auto' : '0px'; return; }
    if (open) {
      gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: .38, ease: 'power2.out' });
      gsap.fromTo($('.a-in', el).children, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .35, stagger: .05, delay: .08, ease: 'power2.out' });
    } else gsap.to(a, { height: 0, duration: .3, ease: 'power2.inOut' });
  };
  list.addEventListener('click', e => {
    const b = e.target.closest('.q'); if (!b) return;
    const el = b.closest('.qa'), open = !el.classList.contains('open');
    setOpen(el, open);
    history.replaceState(null, '', open ? '#q-' + el.dataset.n : location.pathname);
  });
  const goQ = n => { const el = document.getElementById('q-' + n); if (!el) return; el.closest('.fsec').hidden = false; el.hidden = false; setOpen(el, true); setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); if (!reduce) gsap.fromTo(el, { boxShadow: '0 0 0 6px rgba(255,138,43,.6)' }, { boxShadow: '0 0 0 0 rgba(255,138,43,0)', duration: 1.6, delay: .5 }); history.replaceState(null, '', '#q-' + n); };
  $('#top5List').addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); goQ(+a.dataset.go); });
  $('#fOpen').onclick = () => document.querySelectorAll('.qa:not([hidden])').forEach((el, i) => setTimeout(() => setOpen(el, true), i * 25));
  $('#fClose').onclick = () => document.querySelectorAll('.qa.open').forEach(el => setOpen(el, false));

  /* 分類籤＋搜尋 */
  const chips = $('#fchips');
  chips.innerHTML = `<button class="chip on" data-cat="all">全部<small>${QA.length}</small></button>` + CATS.map(c => `<button class="chip" data-cat="${c.id}">${c.ic} ${c.name}<small>${QA.filter(x => x.c === c.id).length}</small></button>`).join('');
  const movePill = SiteFX.pill(chips, '.chip.on'); window.addEventListener('resize', () => movePill(true));
  let cat = 'all';
  chips.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.cat; chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); movePill(); SiteFX.pop(b); filter(); };
  $('#fsearch').oninput = filter;
  function filter() {
    const q = $('#fsearch').value.trim().toLowerCase(); let any = 0;
    document.querySelectorAll('.fsec').forEach(sec => {
      let n = 0;
      sec.querySelectorAll('.qa').forEach(el => {
        const x = QA[+el.dataset.n - 1];
        const hit = (cat === 'all' || x.c === cat) && (!q || (x.q + x.a.replace(/<[^>]+>/g, '')).toLowerCase().includes(q));
        el.hidden = !hit; if (hit) n++;
        if (hit && q) setOpen(el, true, true);
      });
      sec.hidden = !n; any += n;
    });
    $('#top5').hidden = !!q || cat !== 'all';
    $('#fNone').style.display = any ? 'none' : 'block';
    window.ScrollTrigger && ScrollTrigger.refresh();
  }

  SiteFX.reveal('.qa', { y: 24 });
  SiteFX.headings('.fcat');
  if (!reduce) gsap.from('#top5 li', { x: -20, autoAlpha: 0, stagger: .07, duration: .45, delay: 1.2, ease: 'power2.out' });

  /* 網址 #q-12 直接開啟 */
  const m = location.hash.match(/^#q-(\d+)/); if (m) setTimeout(() => goQ(+m[1]), 500);
})().catch(e => { console.error('faq.js', e); window.__err = String(e && e.stack || e); });
