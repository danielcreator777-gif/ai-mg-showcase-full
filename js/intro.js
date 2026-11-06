/* =====================================================================
   MG 動態介紹頁：所有示意動畫都用 PixiJS 繪製、GSAP 控制時間軸
   - 比較動畫：只有字幕 vs 加上 MG
   - 六大應用、AI 六步驟（捲動驅動）
   - 六種情境：每種一個 Pixi 小舞台，示意「手上的素材 → 做出來的 MG」
   ===================================================================== */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const reduce = SiteFX.reduce;
  const FONT = 'LINE Seed TW';
  await Promise.all(['400', '700', '800'].map(w => document.fonts.load(`${w} 40px "${FONT}"`, '字A1')));
  SiteFX.hero($('#heroFx')); SiteFX.intro($('.hero-in'));

  /* 方便 GSAP 補間的縮放屬性 */
  const P = PIXI.Container.prototype;
  if (!Object.getOwnPropertyDescriptor(P, 'sc')) Object.defineProperty(P, 'sc', { get() { return this.scale.x; }, set(v) { this.scale.set(v); }, configurable: true });

  const W = 1280, H = 720;
  const C = { navy: 0x0B1730, blue: 0x1450B8, sky: 0x2F86E8, orange: 0xFF8A2B, white: 0xFFFFFF, ink: 0x16213A, gray: 0x5A6680, line: 0xDCE3EF, green: 0x3DB54A, gold: 0xF2C14E };
  const T = (str, size = 32, fill = C.white, w = '700', ax = 0, ay = 0, o = {}) => {
    const t = new PIXI.Text({ text: str, style: { fontFamily: FONT, fontSize: size, fill, fontWeight: w, align: o.align || 'left', wordWrap: !!o.wrap, wordWrapWidth: o.wrap || 0, lineHeight: size * (o.lh || 1.35), letterSpacing: o.ls || 0 }, resolution: 2 });
    t.anchor.set(ax, ay); return t;
  };
  const R = (w, h, color, r = 0, a = 1, stroke) => { const g = new PIXI.Graphics().roundRect(0, 0, w, h, r).fill({ color, alpha: a }); if (stroke) g.stroke(stroke); return g; };
  const at = (o, x, y) => { o.x = x; o.y = y; return o; };
  const bgGrad = (c1, c2) => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const s = new PIXI.Sprite(PIXI.Texture.from(cv)); s.width = W; s.height = H; return s;
  };
  /* 線條依進度畫出 */
  const drawPath = (g, pts, p, color = C.orange, width = 6) => {
    g.clear(); if (p <= 0) return;
    let total = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
    let left = total * Math.min(1, p); g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length && left > 0; i++) { const k = Math.min(1, left / seg[i - 1]); g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k); left -= seg[i - 1]; }
    g.stroke({ width, color, cap: 'round', join: 'round' });
  };
  const backOut = gsap.parseEase('back.out(2)'), pOut = gsap.parseEase('power3.out');
  const clamp = v => Math.max(0, Math.min(1, v));

  /* 建一個小舞台：只有在畫面中才播放 */
  async function stage(canvas, build) {
    const app = new PIXI.Application();
    await app.init({ canvas, width: W, height: H, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), preference: 'webgl' });
    const root = new PIXI.Container(); app.stage.addChild(root);
    let tl = build(root, app);   // 注意：GSAP 時間軸是 thenable，不能 await（無限循環會永遠等不到）
    if (tl instanceof Promise) tl = await tl;
    if (reduce && tl) { tl.progress(.6).pause(); }
    new IntersectionObserver(es => {
      const on = es[0].isIntersecting;
      if (on) { app.ticker.start(); if (tl && !reduce && !tl.userPaused) tl.play(); } else { app.ticker.stop(); tl && tl.pause(); }
    }, { threshold: .15 }).observe(canvas);
    return { app, root, tl };
  }

  /* =================================================================
     1) 只有字幕 vs 加上 MG
     ================================================================= */
  const [bgClinic, doctor] = await Promise.all([PIXI.Assets.load('assets/img/bg_clinic.jpg'), PIXI.Assets.load('assets/hosts/still/doctor.png')]);
  let cmpMode = 'mg';
  const cmp = await stage($('#cmpCv'), root => {
    const bg = new PIXI.Sprite(bgClinic); bg.width = W; bg.height = H; root.addChild(bg);
    root.addChild(at(R(W, H, 0x000000, 0, .12), 0, 0));
    const doc = new PIXI.Sprite(doctor); doc.anchor.set(.5, 1); doc.scale.set(560 / doctor.height); at(doc, 300, H - 20); root.addChild(doc);
    const subBar = at(R(980, 70, 0x000000, 12, .6), (W - 980) / 2, H - 100); root.addChild(subBar);
    root.addChild(at(T('研究發現：每天快走 30 分鐘，心血管疾病風險可降低三成', 34, C.white, '700', .5, .5), W / 2, H - 65));
    /* MG 層 */
    const mg = new PIXI.Container(); root.addChild(mg);
    const chip = new PIXI.Container(); at(chip, 50, 44); mg.addChild(chip);
    chip.addChild(R(250, 58, C.orange, 29)); chip.addChild(at(T('健康小知識', 30, C.white, '800', .5, .5), 125, 29));
    const card = new PIXI.Container(); at(card, 640, 70); mg.addChild(card);
    card.addChild(at(R(590, 420, 0x000000, 26, .18), 8, 12)); card.addChild(R(590, 420, C.white, 26));
    card.addChild(at(T('心血管疾病風險', 32, C.ink, '800'), 40, 34));
    const big = at(T('0%', 120, C.blue, '800'), 36, 82); card.addChild(big);
    card.addChild(at(T('降低', 40, C.orange, '800', 0, 1), 360, 196));
    const rows = [['不運動', 1, 0xB8C2D6], ['每天快走 30 分鐘', .7, C.blue]].map(([lb, v, col], i) => {
      const y = 250 + i * 80; card.addChild(at(T(lb, 26, C.gray, '700'), 40, y));
      card.addChild(at(R(510, 22, 0xEEF2F8, 11), 40, y + 40));
      const bar = at(R(510, 22, col, 11), 40, y + 40); bar.scale.x = 0; card.addChild(bar); return { bar, v };
    });
    const heart = new PIXI.Graphics(); // 愛心
    heart.moveTo(0, 12).bezierCurveTo(-30, -14, -18, -40, 0, -24).bezierCurveTo(18, -40, 30, -14, 0, 12).fill(0xF0573A);
    at(heart, 540, 62); heart.scale.set(1.3); card.addChild(heart);
    const num = { v: 0 };
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
    tl.call(() => { big.text = '0%'; num.v = 0; }, null, 0)
      .fromTo(chip, { x: -300 }, { x: 50, duration: .6, ease: 'back.out(1.6)' }, .2)
      .fromTo(card, { alpha: 0, y: 120 }, { alpha: 1, y: 70, duration: .6, ease: 'power3.out' }, .5)
      .fromTo(num, { v: 0 }, { v: 30, duration: 1.4, ease: 'power2.out', onUpdate: () => big.text = Math.round(num.v) + '%' }, .9)
      .fromTo(rows[0].bar.scale, { x: 0 }, { x: 1, duration: .8, ease: 'power3.out' }, 1.3)
      .fromTo(rows[1].bar.scale, { x: 0 }, { x: .7, duration: .8, ease: 'power3.out' }, 1.6)
      .to(heart.scale, { x: 1.6, y: 1.6, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 2.4)
      .to([chip, card], { alpha: 0, duration: .4 }, 6.2)
      .set([chip, card], { alpha: 1 }, 6.7);
    root.mg = mg; return tl;
  });
  const seg = $('#cmpSeg');
  seg.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    cmpMode = b.dataset.mode; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    gsap.to(cmp.root.mg, { alpha: cmpMode === 'mg' ? 1 : 0, duration: .4 });
    if (cmpMode === 'mg') cmp.tl.restart();
    SiteFX.pop(b);
  };

  /* =================================================================
     2) 六大應用
     ================================================================= */
  const USES = [
    ['🎬', '節目包裝', '片頭、側標、轉場、段落標、播出時間卡', '所有節目', 'cat-brand'],
    ['📚', '知識教學', '重點字卡、名詞解釋、流程步驟、動態圖表', 'AI輕鬆學、愛＋好醫生', 'cat-cards'],
    ['📖', '講台信息', '經文卡、講道大綱、原文字義、聖經地圖與家譜', '大衛鮑森講座、福音400', 'cat-bible'],
    ['📰', '新聞專題', '姓名標、跑馬燈、地點標、時間軸、數據圖表', '專題報導、特會報導', 'cat-people'],
    ['📱', '社群短影音', '直式 Hook 大標、強調字幕、留言卡、追蹤 CTA', '短片專區、各節目精華', 'cat-social'],
    ['💒', '事工報告', '募款進度、感謝名單、成果數字、片尾名單', '年度報告、事工分享', 'cat-charts'],
  ];
  $('#usesGrid').innerHTML = USES.map(([ic, t, d, fit, cat]) => `<a class="use" href="index.html#${cat}"><span class="ic">${ic}</span><div><b>${t}</b><span>${d}</span><em>適合：${fit} →</em></div></a>`).join('');
  SiteFX.reveal('.use', { y: 30 });

  /* =================================================================
     3) AI 六步驟：捲動時進度線跟著走
     ================================================================= */
  const STEPS = [
    ['📄', '讀字幕／講稿', '知道每句話在第幾秒、重點是什麼'],
    ['🎬', '拆分鏡', '決定每段用什麼版型、出現多久'],
    ['🎨', '產生素材', '套節目字型配色，需要時 AI 生圖去背'],
    ['💻', '寫成動畫程式', '時間軸對齊講稿，改字只要改一行'],
    ['🎞️', '渲染＋自我檢查', '逐格輸出影片、配音效、截圖逐張檢查'],
    ['📥', '放進剪輯專案', 'Premiere 嵌套序列或剪映草稿'],
  ];
  $('#flSteps').innerHTML = STEPS.map(([ic, t, d], i) => `<li><div class="dot">${ic}<i>${i + 1}</i></div><b>${t}</b><span>${d}</span></li>`).join('');
  const lis = [...document.querySelectorAll('#flSteps li')];
  if (!reduce) {
    ScrollTrigger.create({
      trigger: '#flowline', start: 'top 75%', end: 'bottom 45%', scrub: .5,
      onUpdate: s => { $('.fl-fill').style.width = (s.progress * 100) + '%'; lis.forEach((li, i) => li.classList.toggle('on', s.progress >= i / (lis.length - 1) - .02)); },
    });
    gsap.from(lis, { y: 30, autoAlpha: 0, stagger: .08, duration: .6, ease: 'power3.out', scrollTrigger: { trigger: '#flowline', start: 'top 85%' } });
    gsap.from('.human > div', { y: 30, autoAlpha: 0, stagger: .12, duration: .6, ease: 'power3.out', scrollTrigger: { trigger: '.human', start: 'top 90%' } });
  } else lis.forEach(li => li.classList.add('on'));

  /* =================================================================
     4) 六種情境
     ================================================================= */
  const V = f => `videos.html#file=${encodeURIComponent(f)}`;
  const SCN = [
    {
      id: 'text', ic: '📝', title: '只有資訊文字', short: '一段文字、條列、新聞稿、講稿重點',
      when: '手上只有文字資料，例如節目要講的重點、衛教資訊、活動說明。',
      input: '一段文字（貼上即可），加上要用哪個節目的風格。',
      steps: ['AI 先整理出 1 個標題＋3–5 個重點，給你確認', '挑版型：條列字卡、金句卡、關鍵字標註、流程步驟', '套節目配色字型，逐條出現、關鍵數字放大', '輸出透明 MOV，直接疊在節目畫面上'],
      out: '重點字卡、金句卡、條列動畫（透明背景）',
      human: '確認重點有沒有抓對、文字有沒有錯字',
      time: '約 10–20 分鐘出第一版（估計值）',
      demos: [['bullet-points', '條列重點'], ['highlighter', '關鍵字標註'], ['quote-card', '金句卡'], ['steps-flow', '步驟流程'], ['glossary', '名詞解釋卡']],
      videos: [],
      prompt: `以下是一段節目要講的資訊文字。請用 GSAP 3.15 + PixiJS 8 做成 1920×1080、背景透明的 MG 字卡動畫：
1. 先整理出 1 個標題＋3–5 個重點（每點 20 字內），列出來給我確認後再做動畫。
2. 版型：條列重點卡，逐條出現（勾勾畫出＋文字滑入），關鍵數字用強調色放大。
3. 配色用【節目名稱】的配色，字型 LINE Seed TW。
4. 每張字卡停留約 6 秒，輸出透明 MOV。
【貼上文字】`,
    },
    {
      id: 'diagram', ic: '🧩', title: '單張圖解資訊', short: '一張簡報頁、資訊圖、流程圖',
      when: '已經有一張靜態的圖解（簡報頁、海報、流程圖），想讓它一步一步動起來。',
      input: '一張圖片或簡報頁截圖。',
      steps: ['AI 看圖辨識結構：標題、節點、箭頭、數字、閱讀順序', '重畫成向量圖形（文字重新排版，不直接用截圖），插圖用綠幕素材表生成後去背', '依閱讀順序逐步出現：標題 → 節點彈出 → 箭頭畫出 → 重點放大', '輸出透明 MOV 或滿版 MP4'],
      out: '會一步一步講解的動態圖解',
      human: '確認閱讀順序與重點，核對圖中文字與數字',
      time: '約 30–60 分鐘（估計值，依圖的複雜度）',
      demos: [['steps-flow', '步驟流程'], ['family-tree', '人物家譜'], ['journey-route', '宣教路線'], ['seven-seals', '結構圖'], ['sheet-cut', '素材表去背切割']],
      videos: [['大衛鮑森講道_啟示錄揭祕_殉道者手冊_MG_v3.mp4', '大衛鮑森講道 MG'], ['聖經是什麼_v3_知識動態_3分24秒.mp4', '聖經是什麼']],
      prompt: `附上一張【簡報頁／資訊圖】。請：
1. 先辨識圖裡的結構（標題、節點、箭頭、數字、閱讀順序），列給我確認。
2. 用 PixiJS 重畫成向量圖形（文字重新排版，不要直接用截圖）；需要的插圖用純綠 #00FF00 素材表生成後去背。
3. 依閱讀順序逐步出現：標題 → 節點彈出 → 箭頭畫出 → 重點放大，總長約 8 秒。
4. 輸出 1920×1080 透明 MOV。`,
    },
    {
      id: 'srt', ic: '⏱️', title: '有帶時間的字幕', short: '校對好的 SRT，要跟講話同步',
      when: '節目已錄好、字幕已校對，希望講到哪裡、畫面就跟到哪裡。《AI輕鬆學》#31 就是這樣做的。',
      input: '校對好的 SRT 字幕（每句都有起訖時間）＋節目風格。',
      steps: ['AI 讀字幕，列出建議出現 MG 的段落（時間碼＋重點＋版型）給你確認', '動畫時間點用字幕文字自動查秒數，不用手抓，講稿一改時間自動跟著改', '分段渲染成 1920×1080 29.97fps，配音效、統一響度', '直接放進 Premiere 嵌套序列或剪映草稿'],
      out: '與講話精準同步的整段資訊動畫，已放進剪輯專案',
      human: '確認哪些段落要上 MG，最後看一次完整版本',
      time: '數分鐘的資訊動畫，約半天到一天（估計值，含確認與渲染）',
      demos: [['chapter-progress', '主題進度條'], ['read-along', '經文跟讀'], ['karaoke', '動態歌詞'], ['vertical-subtitle', '直式強調字幕'], ['typewriter', '打字機']],
      videos: [['#31 AI輕鬆學_電腦裡的AI整理師.mp4', 'AI輕鬆學 #31'], ['GOODTV_MG動畫完整版_v4.mp4', 'MG 介紹完整版 V5']],
      prompt: `附上校對好的 SRT 字幕。請依字幕時間製作 MG：
1. 先讀字幕，列出建議出現 MG 的段落（時間碼＋講到的重點＋建議版型），給我確認。
2. 動畫時間點一律用字幕文字查時間（cue），不要手抓秒數，講到哪裡畫面跟到哪裡。
3. 節目風格：【節目名稱】，字型 LINE Seed TW。
4. 依段落分段渲染成 1920×1080 29.97fps 透明 MOV，並列出每段在主片的起訖時間，方便放進 Premiere。`,
    },
    {
      id: 'topic', ic: '💡', title: '只給主題和風格', short: '一句話主題＋想要的畫風',
      when: '還沒有稿子，只知道想做什麼主題、想要什麼感覺，例如社群知識短片。',
      input: '主題＋風格，例如「Claude 名字的由來／剪紙拼貼東方文學風」。',
      steps: ['AI 查證資料、寫旁白稿（附出處），給你確認', '拆分鏡：每格寫畫面與字卡', '素材表生圖（一張 8–10 個物件）→ 去背切割；圖中不放字，文字一律程式排版', 'AI 配音、配樂、音效，渲染並逐格檢查'],
      out: '可直接上傳的 9:16 知識短影音（含配音、配樂、字幕）',
      human: '確認稿子內容正確、最後看一次成片',
      time: '60–90 秒短片約 1–2 小時（估計值，含生圖、配音與渲染）',
      demos: [['paper-scene', '剪貼紙雕場景'], ['tony-frames', 'AI 逐格角色'], ['hook-title', '直式 Hook 大標'], ['parallax-25d', '2.5D 視差']],
      videos: [['Claude命名由來_9x16_v5.mp4', 'Claude 命名由來'], ['OpenAI命名由來_9x16_v2.mp4', 'OpenAI 命名由來'], ['雷恩抽色_9x16_upload.mp4', '雷恩抽色']],
      prompt: `請做一支 9:16 的知識短影音。
主題：【主題】
風格：【例如：剪紙拼貼＋古書頁／太空可愛 3D】
長度：約 60–90 秒
流程：
1. 查證資料、寫旁白稿（附出處），給我確認。
2. 拆分鏡，每格寫畫面與字卡。
3. 用素材表生圖（純綠背景、一張 8–10 個物件）再去背切割；圖中不要放文字，文字一律程式排版。
4. AI 配音、配樂與音效。
5. 渲染並做 QA 截圖檢查。`,
    },
    {
      id: 'video', ic: '🎥', title: '有現成影片要加包裝', short: '已剪好的節目或活動錄影',
      when: '影片已經剪好，要加上姓名標、側標、花字、片尾等節目包裝。',
      input: '剪好的影片＋校對字幕＋節目名稱與人物資料。',
      steps: ['AI 依字幕找出人物第一次出現、關鍵句、段落交界的時間', '產生姓名標、直立側標、重點花字、片尾 CTA', '在節目畫面上預覽位置與時間，列出時間點清單給你確認', '輸出剪映草稿，或 Premiere 可疊加的透明 MOV'],
      out: '帶完整節目包裝的影片（各元素可再調整）',
      human: '確認人名職稱、花字用詞與出現時機',
      time: '約 30 分鐘–1 小時（估計值）',
      demos: [['lower-third', '姓名標'], ['side-tag', '直立側標'], ['burst-word', '擬聲字爆發'], ['ticker', '跑馬燈快訊'], ['cta-card', 'CTA 卡']],
      videos: [['#1長大就好.mp4', '長大就好 #1'], ['MG_實戰營_工具被推翻_含音效.mp4', '實戰營片頭'], ['教會AI實戰營_Codex實戰應用.mp4', '實戰營全程']],
      prompt: `這是一段已剪好的節目影片（附校對字幕）。請加上節目包裝：
- 姓名標：人物第一次出現時，停 5 秒
- 右側直立側標：全程
- 重點花字：講到關鍵句時
- 片尾 CTA
節目：【節目名稱】
輸出成【剪映草稿／Premiere 可疊加的透明 MOV】，並先列出每個元素的時間點清單給我確認。`,
    },
    {
      id: 'data', ic: '📊', title: '有數據或表格', short: 'Excel、問卷結果、統計數字',
      when: '有一組數字要呈現，例如調查結果、年度成果、募款進度。',
      input: '表格或數字（貼上、或給 Excel／CSV）。',
      steps: ['AI 建議最合適的圖表：長條、折線、圓餅、象形圖', '數值依實際比例長出、數字同步滾動，最大值用強調色', '標註資料來源與是否為示意數據', '輸出透明 MOV，長度約 6 秒'],
      out: '數字正確、比例正確的動態圖表',
      human: '核對每個數字與來源',
      time: '約 15–30 分鐘（估計值）',
      demos: [['bar-chart', '長條圖'], ['line-chart', '折線圖'], ['donut-chart', '甜甜圈圖'], ['pictogram', '象形圖'], ['counter', '數字滾動'], ['fund-thermometer', '募款進度']],
      videos: [],
      prompt: `以下是一組數據（貼上表格或 CSV）。請做成 MG 動態圖表：
1. 建議最合適的圖表類型（長條、折線、圓餅、象形圖），並說明理由。
2. 數值依實際比例長出、數字同步滾動，最大值用強調色。
3. 註明資料來源，以及是否為示意數據。
4. 1920×1080 透明 MOV，長度約 6 秒。`,
    },
  ];
  $('#picker').innerHTML = SCN.map(s => `<button class="pick" data-id="${s.id}"><span class="ic">${s.ic}</span><div><b>${s.title}</b><span>${s.short}</span></div></button>`).join('');
  $('#picker').onclick = e => {
    const b = e.target.closest('.pick'); if (!b) return;
    document.querySelectorAll('.pick').forEach(x => x.classList.toggle('on', x === b));
    const el = document.getElementById('scn-' + b.dataset.id); el.scrollIntoView({ behavior: 'smooth' });
    if (!reduce) gsap.fromTo(el, { backgroundColor: 'rgba(255,138,43,.12)' }, { backgroundColor: 'rgba(255,138,43,0)', duration: 1.6, delay: .5 });
  };
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  $('#scnList').innerHTML = SCN.map((s, i) => `
    <article class="scn" id="scn-${s.id}">
      <div class="pstage"><canvas data-scn="${s.id}"></canvas><span class="stage-tag" data-tag="${s.id}">${s.title}</span></div>
      <div>
        <span class="no">情境 ${i + 1}　${s.ic}</span>
        <h3>${s.title}</h3>
        <p class="when">${s.when}</p>
        <dl>
          <dt>你要準備</dt><dd>${s.input}</dd>
          <dt>AI 怎麼做</dt><dd><ol>${s.steps.map(x => `<li>${x}</li>`).join('')}</ol></dd>
          <dt>做出來的</dt><dd>${s.out}</dd>
          <dt>人要把關</dt><dd>${s.human}</dd>
          <dt>大約時間</dt><dd>${s.time}</dd>
        </dl>
        <div class="links">${s.demos.map(([id, n]) => `<a href="index.html#demo=${id}">▶ ${n}</a>`).join('')}${s.videos.map(([f, n]) => `<a class="v" href="${V(f)}">🎞 ${n}</a>`).join('')}</div>
        <details class="pdet"><summary>可複製的提示詞（貼給 Claude／Codex）</summary><pre>${esc(s.prompt)}</pre><button data-copy="${i}">複製提示詞</button></details>
      </div>
    </article>`).join('');
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const t = SCN[+b.dataset.copy].prompt;
    try { await navigator.clipboard.writeText(t); } catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    SiteFX.toast($('#toast'), '已複製提示詞'); SiteFX.pop(b);
  });
  SiteFX.reveal('.scn > div:last-child', { y: 30 });
  SiteFX.reveal('.pick', { y: 20 });
  SiteFX.headings('.ph2');
  const tag = (id, txt) => { const el = document.querySelector(`[data-tag="${id}"]`); if (el && el.textContent !== txt) el.textContent = txt; };

  /* ---------- 情境 1：純文字 → 重點字卡 ---------- */
  const SC = {};
  SC.text = root => {
    root.addChild(bgGrad('#0E2350', '#0A1430'));
    const doc = new PIXI.Container(); at(doc, 50, 70); root.addChild(doc);
    doc.addChild(R(500, 580, C.white, 18, .97));
    doc.addChild(at(R(200, 16, 0xC9D2E3, 8), 34, 36));
    const lines = ['研究發現，規律運動對心血管有幫助，', '建議每天快走 30 分鐘，持續三個月', '就能看見改變。飲食方面，', '少油、少鹽、多蔬果，也要避免', '含糖飲料與宵夜。此外，', '定期量血壓與血糖，早期發現、', '早期治療，健康才能長久。'];
    const keys = [[1, '建議', '每天快走 30 分鐘'], [3, '', '少油、少鹽、多蔬果'], [5, '', '定期量血壓與血糖']];
    const hl = [];
    lines.forEach((ln, i) => {
      const y = 86 + i * 64; const t = at(T(ln, 26, C.gray, '400'), 34, y); doc.addChild(t);
      const k = keys.find(k => k[0] === i);
      if (k) {
        const x0 = 34 + T(k[1], 26, C.gray, '400').width, w = T(k[2], 26, C.gray, '400').width;
        const h = at(R(w + 10, 38, C.orange, 6, .35), x0 - 5, y - 2); h.scale.x = 0; doc.addChildAt(h, 1); hl.push({ h, txt: k[2], gx: 50 + x0, gy: 70 + y });
      }
    });
    const scan = at(R(500, 46, C.sky, 0, .18), 0, 60); doc.addChild(scan); scan.alpha = 0;
    const title = new PIXI.Container(); at(title, 640, 90); root.addChild(title);
    title.addChild(R(300, 62, C.blue, 31)); title.addChild(at(T('重點整理', 32, C.white, '800', .5, .5), 150, 31));
    const cards = hl.map((k, i) => {
      const c = new PIXI.Container(); at(c, 640, 190 + i * 130); root.addChild(c);
      c.addChild(at(R(580, 104, 0x000000, 18, .25), 6, 8)); c.addChild(R(580, 104, C.white, 18));
      c.addChild(at(new PIXI.Graphics().circle(0, 0, 26).fill(C.orange), 56, 52));
      const ck = new PIXI.Graphics(); at(ck, 0, 0); c.addChild(ck); c.ck = ck;
      c.addChild(at(T(k.txt, 36, C.ink, '800', 0, .5), 104, 52));
      return c;
    });
    const fly = hl.map(k => { const t = at(T(k.txt, 26, C.ink, '800'), k.gx, k.gy); t.alpha = 0; root.addChild(t); return t; });
    const ckp = cards.map(() => ({ p: 0 }));
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8, onRepeat: () => tag('text', '① 一段文字') });
    tl.call(() => tag('text', '① 一段文字'), null, 0)
      .fromTo(doc, { alpha: 0, x: 20 }, { alpha: 1, x: 50, duration: .5 }, 0)
      .set([title, ...cards], { alpha: 0 }, 0)
      .call(() => tag('text', '② AI 找出重點'), null, .6)
      .fromTo(scan, { y: 60, alpha: .9 }, { y: 520, duration: 1.6, ease: 'none' }, .6).to(scan, { alpha: 0, duration: .2 }, 2.2);
    hl.forEach((k, i) => tl.fromTo(k.h.scale, { x: 0 }, { x: 1, duration: .35, ease: 'power2.out' }, .9 + i * .45));
    tl.call(() => tag('text', '③ 做成重點字卡'), null, 2.5).fromTo(title, { alpha: 0, x: 700 }, { alpha: 1, x: 640, duration: .5, ease: 'back.out(1.6)' }, 2.5);
    cards.forEach((c, i) => {
      const s = 2.9 + i * .45;
      tl.fromTo(fly[i], { alpha: 1, x: hl[i].gx, y: hl[i].gy, sc: 1 }, { x: 744, y: 190 + i * 130 + 30, sc: 1.38, duration: .55, ease: 'power3.inOut' }, s)
        .set(fly[i], { alpha: 0 }, s + .55)
        .fromTo(c, { alpha: 0, sc: .9 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(2)' }, s + .45)
        .fromTo(ckp[i], { p: 0 }, { p: 1, duration: .3, onUpdate: () => drawPath(c.ck, [[42, 52], [53, 63], [72, 41]], ckp[i].p, C.white, 7) }, s + .7);
    });
    tl.to([doc, title, ...cards], { alpha: 0, duration: .4 }, 6.6).set(ckp, { p: 0 }, 7);
    return tl;
  };

  /* ---------- 情境 2：一張圖解 → 拆圖層 → 依序動起來 ---------- */
  SC.diagram = root => {
    root.addChild(bgGrad('#122B5C', '#0A1430'));
    const cx = 640, cy = 380;
    const base = new PIXI.Container(); at(base, cx, cy); root.addChild(base);
    const card = at(R(760, 460, C.white, 22), -380, -230); base.addChild(card);
    const title = at(T('信仰成長三步驟', 44, C.ink, '800', .5, .5), 0, -160); base.addChild(title);
    const names = [['聽道', '羅馬書 10:17'], ['相信', '約翰福音 3:16'], ['行出來', '雅各書 2:17']];
    const nodes = names.map(([n, v], i) => {
      const c = new PIXI.Container(); at(c, -250 + i * 250, 10); base.addChild(c);
      c.addChild(new PIXI.Graphics().circle(0, 0, 70).fill(i === 2 ? C.orange : C.blue));
      c.addChild(at(T(String(i + 1), 54, C.white, '800', .5, .5), 0, -4));
      c.addChild(at(T(n, 30, C.ink, '800', .5, 0), 0, 86)); c.addChild(at(T(v, 20, C.gray, '400', .5, 0), 0, 128));
      return c;
    });
    const arrows = [0, 1].map(i => { const g = new PIXI.Graphics(); base.addChild(g); return { g, p: { v: 1 }, pts: [[-170 + i * 250, 10], [-80 + i * 250, 10]] }; });
    const head = (a) => { const [x, y] = a.pts[1]; if (a.p.v > .95) a.g.poly([x + 4, y, x - 14, y - 12, x - 14, y + 12]).fill(C.orange); };
    const drawArrows = () => arrows.forEach(a => { drawPath(a.g, a.pts, a.p.v, C.orange, 7); head(a); });
    drawArrows();
    const layers = [card, title, ...nodes];
    const labels = layers.map((l, i) => { const t = new PIXI.Container(); t.addChild(R(118, 36, C.orange, 18)); t.addChild(at(T('圖層 ' + (i + 1), 20, C.white, '800', .5, .5), 59, 18)); t.alpha = 0; root.addChild(t); return t; });
    const off = [[-160, 70], [0, -70], [-90, -10], [0, 40], [90, 90]];
    const home = layers.map(l => ({ x: l.x, y: l.y }));
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8 });
    tl.call(() => tag('diagram', '① 一張靜態圖解'), null, 0)
      .fromTo(base, { alpha: 0, sc: .92 }, { alpha: 1, sc: 1, duration: .5 }, 0)
      .call(() => tag('diagram', '② AI 拆成圖層'), null, 1.3);
    layers.forEach((l, i) => {
      tl.to(l, { x: home[i].x + off[i][0], y: home[i].y + off[i][1], alpha: i === 0 ? .55 : 1, duration: .6, ease: 'power3.inOut' }, 1.3 + i * .06);
      tl.fromTo(labels[i], { alpha: 0 }, { alpha: 1, duration: .25 }, 1.9 + i * .08);
    });
    tl.to(arrows.map(a => a.p), { v: 0, duration: .3, onUpdate: drawArrows }, 1.3);
    labels.forEach((lb, i) => tl.add(() => { const p = layers[i].getGlobalPosition(); lb.x = p.x + (i === 0 ? 400 : 60); lb.y = p.y - (i === 0 ? 260 : 120); }, 1.95));
    tl.to(labels, { alpha: 0, duration: .3 }, 3.6)
      .call(() => tag('diagram', '③ 依閱讀順序動起來'), null, 3.8);
    layers.forEach((l, i) => tl.to(l, { x: home[i].x, y: home[i].y, alpha: i < 2 ? 1 : 0, duration: .45, ease: 'power3.inOut' }, 3.7));
    tl.fromTo(title, { y: -200, alpha: 0 }, { y: -160, alpha: 1, duration: .5, ease: 'back.out(2)' }, 4.1);
    nodes.forEach((n, i) => {
      tl.fromTo(n, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(2.2)' }, 4.5 + i * .7);
      if (i < 2) tl.fromTo(arrows[i].p, { v: 0 }, { v: 1, duration: .35, onUpdate: drawArrows }, 4.9 + i * .7);
    });
    tl.to(nodes[2], { sc: 1.15, duration: .25, yoyo: true, repeat: 1 }, 6.3)
      .to(base, { alpha: 0, duration: .4 }, 7.4);
    return tl;
  };

  /* ---------- 情境 3：字幕時間 → 自動對齊 ---------- */
  SC.srt = root => {
    root.addChild(bgGrad('#0E2350', '#08101F'));
    const fx = 200, fy = 30, fw = 880, fh = 450;
    const frame = new PIXI.Container(); at(frame, fx, fy); root.addChild(frame);
    frame.addChild(R(fw, fh, 0x1B2A4A, 14)); frame.addChild(at(new PIXI.Graphics().circle(0, 0, 70).fill({ color: 0x2C3E66 }), 200, 230)); frame.addChild(at(R(240, 170, 0x2C3E66, 60), 80, 300));
    frame.addChild(at(T('節目畫面', 22, 0x6E82AD, '700', 1, 0), fw - 20, 16));
    const sub = at(T('', 30, C.white, '700', .5, .5), fw / 2, fh - 40); frame.addChild(sub);
    const CUES = [[.5, 2.0, '今天來認識三高'], [2.3, 4.0, '血壓超過 130 就要注意'], [4.3, 5.9, '每天走路 30 分鐘'], [6.2, 7.7, '記得定期回診追蹤']];
    const D = 8.4;
    // MG 元素
    const m1 = new PIXI.Container(); at(m1, 600, 60); m1.addChild(R(240, 64, C.orange, 32)); m1.addChild(at(T('認識三高', 32, C.white, '800', .5, .5), 120, 32)); frame.addChild(m1);
    const m2 = new PIXI.Container(); at(m2, 560, 150); m2.addChild(R(280, 170, C.white, 20)); const n2 = at(T('0', 84, C.blue, '800', .5, .5), 140, 70); m2.addChild(n2); m2.addChild(at(T('mmHg 收縮壓', 22, C.gray, '700', .5, .5), 140, 135)); frame.addChild(m2);
    const m3 = new PIXI.Container(); at(m3, 520, 170); m3.addChild(R(330, 120, C.white, 20)); m3.addChild(at(T('每天走路', 26, C.ink, '800'), 24, 18)); m3.addChild(at(R(282, 22, 0xEEF2F8, 11), 24, 72)); const b3 = at(R(282, 22, C.green, 11), 24, 72); m3.addChild(b3); m3.addChild(at(T('30 分鐘', 26, C.green, '800', 1, 0), 306, 18)); frame.addChild(m3);
    const m4 = new PIXI.Container(); at(m4, 540, 180); m4.addChild(R(310, 90, C.white, 20)); m4.addChild(at(new PIXI.Graphics().circle(0, 0, 26).fill(C.green), 50, 45)); const ck = new PIXI.Graphics(); m4.addChild(ck); m4.addChild(at(T('定期回診', 32, C.ink, '800', 0, .5), 92, 45)); frame.addChild(m4);
    const els = [m1, m2, m3, m4];
    // 時間軸
    const tx = 60, tw = 1160, ty = 540;
    root.addChild(at(R(tw, 140, 0x0F1A31, 14, 1, { color: 0x2A3757, width: 2 }), tx, ty - 20));
    const ruler = new PIXI.Graphics(); root.addChild(ruler);
    for (let s = 0; s <= 8; s++) { const x = tx + 20 + (tw - 40) * s / D; ruler.rect(x, ty - 6, 2, 10).fill(0x51608A); root.addChild(at(T(`00:0${s}`, 16, 0x7D8BB0, '400', .5, 0), x, ty + 6)); }
    const blocks = CUES.map(([a, b, txt]) => {
      const x = tx + 20 + (tw - 40) * a / D, w = (tw - 40) * (b - a) / D;
      const c = new PIXI.Container(); at(c, x, ty + 38); root.addChild(c);
      const bg = R(w, 62, 0x223A66, 10); c.addChild(bg); const ol = R(w, 62, C.orange, 10); ol.alpha = 0; c.addChild(ol);
      c.addChild(at(T(txt, 18, C.white, '700', 0, .5, { wrap: w - 16 }), 8, 31)); c.ol = ol; return c;
    });
    const head = new PIXI.Container(); root.addChild(head);
    head.addChild(at(R(4, 120, C.orange, 2), -2, ty - 14));
    const tc = at(T('00:00.0', 20, C.orange, '800', .5, 1), 0, ty - 18); head.addChild(tc);
    const clock = { t: 0 };
    const render = () => {
      const t = clock.t; head.x = tx + 20 + (tw - 40) * Math.min(t, D) / D;
      tc.text = `00:${String(Math.floor(t)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`;
      let cur = -1; CUES.forEach((c, i) => { if (t >= c[0] && t < c[1] + .2) cur = i; });
      sub.text = cur >= 0 ? CUES[cur][2] : '';
      blocks.forEach((b, i) => { b.ol.alpha = i === cur ? 1 : 0; });
      els.forEach((e, i) => {
        const [a, b] = CUES[i]; const k = clamp((t - a) / .4), out = clamp((t - b) / .3);
        e.alpha = k * (1 - out); e.scale.set(.6 + .4 * backOut(k));
      });
      n2.text = String(Math.round(130 * pOut(clamp((t - 2.4) / 1)))); b3.scale.x = pOut(clamp((t - 4.5) / 1));
      drawPath(ck, [[37, 45], [47, 55], [64, 35]], clamp((t - 6.4) / .3), C.white, 6);
      tag('srt', cur >= 0 ? `字幕 ${cur + 1}：${CUES[cur][2]} → 自動出現 MG` : '依字幕時間自動對齊');
    };
    render();
    return gsap.timeline({ repeat: -1, repeatDelay: .6 }).fromTo(clock, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate: render });
  };

  /* ---------- 情境 4：只給主題 → 完整短片 ---------- */
  SC.topic = root => {
    root.addChild(bgGrad('#1C1440', '#0A1430'));
    const chip = new PIXI.Container(); at(chip, W / 2, 80); root.addChild(chip);
    chip.addChild(at(R(640, 84, C.white, 42), -320, -42));
    const ct = at(T('', 30, C.ink, '800', .5, .5), 0, 0); chip.addChild(ct);
    const full = '主題：Claude 名字的由來｜風格：剪紙拼貼';
    const names = ['查證寫稿', '拆分鏡', '素材表生圖', '配音配樂', '成片'];
    const cards = names.map((n, i) => {
      const c = new PIXI.Container(); at(c, 40 + i * 248, 200); root.addChild(c);
      c.addChild(R(220, 300, 0x223A66, 18, 1, { color: 0x3A5590, width: 2 }));
      c.addChild(at(T(`${i + 1}. ${n}`, 24, C.white, '800', .5, 0), 110, 18));
      const box = new PIXI.Container(); at(box, 20, 70); c.addChild(box); c.box = box; c.alpha = 0; return c;
    });
    // 1 稿：文字行
    const docLines = [160, 140, 170, 120, 150, 100].map((w, i) => { const r = at(R(w, 12, 0xC9D2E3, 6), 10, 14 + i * 30); r.scale.x = 0; cards[0].box.addChild(r); return r; });
    // 2 分鏡：四格
    const frames = [0, 1, 2, 3].map(i => { const f = at(R(80, 90, [0xE8C27A, 0x7BB4E8, 0xE88A7B, 0x9BD08A][i], 10), 6 + (i % 2) * 94, 6 + Math.floor(i / 2) * 104); f.alpha = 0; cards[1].box.addChild(f); return f; });
    // 3 素材表：綠底 → 透明
    const sheet = R(180, 190, 0x00E000, 10); cards[2].box.addChild(sheet);
    const objs = [0, 1, 2, 3, 4, 5].map(i => { const g = new PIXI.Graphics(); const x = 32 + (i % 3) * 58, y = 40 + Math.floor(i / 3) * 90; if (i % 2) g.circle(x, y, 20).fill([0xFF8A2B, 0xF2C14E, 0x2F86E8][i % 3]); else g.roundRect(x - 20, y - 20, 40, 40, 8).fill([0xE8584A, 0x7A4A1E, 0xFFFFFF][i % 3]); cards[2].box.addChild(g); return g; });
    // 4 聲音：頻譜
    const bars = [...Array(9)].map((_, i) => { const b = at(R(14, 100, C.orange, 7), 8 + i * 20, 160); b.pivot.y = 100; cards[3].box.addChild(b); return b; });
    // 5 成片：直式手機
    const phone = new PIXI.Container(); at(phone, 45, 0); cards[4].box.addChild(phone);
    phone.addChild(R(110, 200, 0x0B0F1A, 16, 1, { color: 0x8EA3CC, width: 3 })); phone.addChild(at(R(94, 150, 0xE8C27A, 8), 8, 12));
    phone.addChild(at(new PIXI.Graphics().poly([0, -16, 24, 0, 0, 16]).fill(C.white), 48, 87));
    const prog = at(R(94, 6, C.orange, 3), 8, 178); prog.scale.x = 0; phone.addChild(prog);
    const arrows = [0, 1, 2, 3].map(i => { const g = new PIXI.Graphics(); root.addChild(g); return { g, p: { v: 0 }, pts: [[262 + i * 248, 350], [286 + i * 248, 350]] }; });
    const tick = { v: 0 }; let tt = 0;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8 });
    tl.call(() => tag('topic', '① 只給一句主題'), null, 0)
      .fromTo(tick, { v: 0 }, { v: 1, duration: 1.1, ease: 'none', onUpdate: () => ct.text = full.slice(0, Math.round(full.length * tick.v)) }, .1)
      .set(cards, { alpha: 0 }, 0).set(docLines.map(r => r.scale), { x: 0 }, 0).set(frames, { alpha: 0 }, 0).set(sheet, { alpha: 1 }, 0).set(prog.scale, { x: 0 }, 0)
      .call(() => tag('topic', '② AI 一路做到成片'), null, 1.4);
    cards.forEach((c, i) => {
      const s = 1.4 + i * .9;
      tl.fromTo(c, { alpha: 0, y: 240 }, { alpha: 1, y: 200, duration: .4, ease: 'back.out(1.8)' }, s);
      if (i < 4) tl.fromTo(arrows[i].p, { v: 0 }, { v: 1, duration: .3, onUpdate: () => drawPath(arrows[i].g, arrows[i].pts, arrows[i].p.v, C.orange, 5) }, s + .5);
    });
    tl.to(docLines.map(r => r.scale), { x: 1, duration: .3, stagger: .08 }, 1.6)
      .to(frames, { alpha: 1, duration: .2, stagger: .12 }, 2.5)
      .to(sheet, { alpha: .15, duration: .5 }, 3.8)
      .to(prog.scale, { x: 1, duration: 1.4, ease: 'none' }, 5.3)
      .call(() => tag('topic', '③ 可直接上傳的短影音'), null, 5.3)
      .to([...cards, chip], { alpha: 0, duration: .4 }, 7.4).set(chip, { alpha: 1 }, 7.8);
    arrows.forEach(a => tl.set(a.p, { v: 0 }, 7.8).call(() => a.g.clear(), null, 7.8));
    gsap.ticker.add(() => { tt += .05; bars.forEach((b, i) => { b.scale.y = .25 + .75 * Math.abs(Math.sin(tt * 1.7 + i * .8) * Math.sin(tt * .9 + i)); }); });
    return tl;
  };

  /* ---------- 情境 5：現成影片 → 加上節目包裝 ---------- */
  const [bgTalk, kou] = await Promise.all([PIXI.Assets.load('assets/img/bg_talk.jpg'), PIXI.Assets.load('assets/hosts/still/kou.png')]);
  SC.video = root => {
    const bg = new PIXI.Sprite(bgTalk); bg.width = W; bg.height = H; root.addChild(bg);
    const host = new PIXI.Sprite(kou); host.anchor.set(.5, 1); host.scale.set(520 / kou.height); at(host, 430, H + 10); root.addChild(host);
    const lt = new PIXI.Container(); at(lt, 80, 470); root.addChild(lt);
    lt.addChild(R(430, 80, C.blue, 6)); lt.addChild(at(T('王小明 牧師', 40, C.white, '800', 0, .5), 26, 40));
    lt.addChild(at(R(430, 44, C.white, 6), 0, 80)); lt.addChild(at(T('好消息會客室 主持人', 24, C.ink, '700', 0, .5), 26, 102)); lt.addChild(at(R(14, 124, C.orange), 430, 0));
    const side = new PIXI.Container(); at(side, 1150, 120); root.addChild(side);
    side.addChild(R(84, 420, C.blue, 20, 1, { color: C.orange, width: 4 }));
    [...'好消息會客室'].forEach((c, i) => side.addChild(at(T(c, 40, C.white, '800', .5, .5), 42, 50 + i * 64)));
    const bug = new PIXI.Container(); at(bug, 950, 30); root.addChild(bug); bug.addChild(R(170, 50, 0x000000, 10, .45)); bug.addChild(at(T('GOOD TV', 26, C.white, '800', .5, .5), 85, 25));
    const sub = new PIXI.Container(); at(sub, W / 2, H - 50); root.addChild(sub);
    sub.addChild(at(R(640, 56, 0x000000, 10, .6), -320, -28)); sub.addChild(at(T('歡迎收看今天的好消息會客室', 30, C.white, '700', .5, .5), 0, 0));
    const burst = new PIXI.Container(); at(burst, 830, 250); root.addChild(burst);
    const star = new PIXI.Graphics(); const pts = []; for (let i = 0; i < 24; i++) { const r = i % 2 ? 70 : 110, a = i / 24 * Math.PI * 2; pts.push(Math.cos(a) * r, Math.sin(a) * r); } star.poly(pts).fill(C.orange).stroke({ color: C.white, width: 6 }); burst.addChild(star);
    burst.addChild(at(T('感動！', 48, C.white, '800', .5, .5), 0, 0)); burst.rotation = -.12;
    const steps = [['原始影片', 0], ['＋ 台標', 1.0], ['＋ 姓名標', 1.6], ['＋ 直立側標', 2.6], ['＋ 字幕', 3.6], ['＋ 重點花字', 4.6]];
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8 });
    tl.set([lt, side, bug, sub, burst], { alpha: 0 }, 0);
    steps.forEach(([s, t]) => tl.call(() => tag('video', s), null, t));
    tl.fromTo(bug, { alpha: 0 }, { alpha: 1, duration: .4 }, 1.0)
      .fromTo(lt, { alpha: 0, x: -460 }, { alpha: 1, x: 80, duration: .6, ease: 'power3.out' }, 1.6)
      .fromTo(side, { alpha: 0, y: -460 }, { alpha: 1, y: 120, duration: .7, ease: 'back.out(1.4)' }, 2.6)
      .fromTo(sub, { alpha: 0, y: H }, { alpha: 1, y: H - 50, duration: .4, ease: 'power2.out' }, 3.6)
      .fromTo(burst, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .5, ease: 'back.out(3)' }, 4.6)
      .to(burst, { rotation: .1, duration: .15, yoyo: true, repeat: 5 }, 5.1)
      .to([lt, side, bug, sub, burst], { alpha: 0, duration: .4 }, 7.4);
    return tl;
  };

  /* ---------- 情境 6：表格 → 動態圖表 ---------- */
  SC.data = root => {
    root.addChild(bgGrad('#0E2350', '#0A1430'));
    const DATA = [['主日崇拜', 78], ['小組聚會', 56], ['志工服事', 45], ['敬拜團', 34], ['短宣隊', 21]];
    const tb = new PIXI.Container(); at(tb, 50, 120); root.addChild(tb);
    tb.addChild(R(380, 64 + DATA.length * 64, C.white, 16));
    tb.addChild(at(R(380, 60, 0xE3EAF6, 16), 0, 0)); tb.addChild(at(T('項目', 24, C.ink, '800'), 26, 16)); tb.addChild(at(T('參與率', 24, C.ink, '800', 1, 0), 354, 16));
    const cells = DATA.map(([n, v], i) => { const y = 64 + i * 64; tb.addChild(at(T(n, 26, C.gray, '700'), 26, y + 14)); const c = at(T(v + '%', 26, C.blue, '800', 1, 0), 354, y + 14); tb.addChild(c); if (i < DATA.length - 1) tb.addChild(at(R(340, 2, 0xEEF2F8), 20, y + 62)); return c; });
    root.addChild(at(T('教會青年參與調查（示意數據）', 26, C.white, '800'), 500, 70));
    const ch = new PIXI.Container(); at(ch, 500, 120); root.addChild(ch);
    ch.addChild(R(730, 470, C.white, 18, .06, { color: 0x3A5590, width: 2 }));
    const bars = DATA.map(([n, v], i) => {
      const y = 40 + i * 84; ch.addChild(at(T(n, 24, C.white, '700', 1, .5), 140, y + 22));
      const b = at(R(500, 44, i === 0 ? C.orange : 0x7BA7E8, 10), 160, y); b.scale.x = 0; ch.addChild(b);
      const lb = at(T('0%', 26, i === 0 ? C.orange : C.white, '800', 0, .5), 170, y + 22); ch.addChild(lb); return { b, lb, v };
    });
    const flies = DATA.map(([, v], i) => { const t = at(T(v + '%', 26, C.blue, '800', 1, 0), 404, 184 + i * 64); t.alpha = 0; root.addChild(t); return t; });
    const prog = DATA.map(() => ({ k: 0 }));
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8 });
    tl.call(() => tag('data', '① 一張表格'), null, 0).set(ch, { alpha: 0 }, 0)
      .fromTo(tb, { alpha: 0, x: 20 }, { alpha: 1, x: 50, duration: .5 }, 0)
      .call(() => tag('data', '② 數字飛進圖表、依比例長出'), null, 1.2)
      .fromTo(ch, { alpha: 0 }, { alpha: 1, duration: .4 }, 1.2);
    bars.forEach((b, i) => {
      const s = 1.5 + i * .3, y = 120 + 40 + i * 84 + 22;
      tl.fromTo(flies[i], { alpha: 1, x: 404, y: 184 + i * 64 }, { x: 500 + 170, y: y - 14, duration: .45, ease: 'power3.inOut' }, s).set(flies[i], { alpha: 0 }, s + .45)
        .fromTo(prog[i], { k: 0 }, { k: 1, duration: .8, ease: 'power3.out', onUpdate: () => { b.b.scale.x = b.v / 100 * prog[i].k; b.lb.text = Math.round(b.v * prog[i].k) + '%'; b.lb.x = 160 + 500 * b.v / 100 * prog[i].k + 12; } }, s + .4);
    });
    tl.call(() => tag('data', '③ 最大值用強調色'), null, 3.6)
      .to(bars[0].b.scale, { y: 1.18, duration: .2, yoyo: true, repeat: 1 }, 3.7)
      .to([tb, ch], { alpha: 0, duration: .4 }, 6.4)
      .set(prog, { k: 0 }, 6.8).call(() => bars.forEach(b => { b.b.scale.x = 0; b.lb.text = '0%'; b.lb.x = 170; }), null, 6.8);
    return tl;
  };

  for (const cv of document.querySelectorAll('canvas[data-scn]')) stage(cv, SC[cv.dataset.scn]);
  SiteFX.reveal('.cta3 a', { y: 30 });
  /* 網址帶 #what／#flow／#scenarios 等：上方區塊是動態產生的，建好後再對位一次 */
  const hashEl = location.hash && document.getElementById(location.hash.slice(1));
  if (hashEl) { const align = () => window.scrollTo({ top: hashEl.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }); setTimeout(align, 150); setTimeout(align, 1200); }
})().catch(e => { console.error('intro.js', e); window.__err = String(e && e.stack || e); });
