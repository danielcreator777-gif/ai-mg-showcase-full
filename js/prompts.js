/* 提示詞庫：挑練習 → 改內容 → 複製提示詞。 */
(function () {
  'use strict';
  const $ = (s, p) => (p || document).querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k, d) { try { const x = localStorage.getItem(k); return x ? JSON.parse(x) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  const CATS = [
    { id: 'all', name: '全部' },
    { id: 'scene', name: '工作情境' },
    { id: 'text', name: '標題與名牌' },
    { id: 'fx', name: '效果字' },
    { id: 'quote', name: '金句' },
    { id: 'verse', name: '經文' },
    { id: 'chart', name: '圖表與流程' },
    { id: 'phone', name: '手機與社群' },
    { id: 'lyric', name: '動態歌詞' },
    { id: 'bg', name: '動態背景' }
  ];
  const BG = ['漸層', '純色', '透明'];
  const SIZE = { landscape: '橫式 1920×1080', portrait: '直式 1080×1920' };

  /* 共通欄位 */
  const common = (it) => [
    { k: 'bg', label: '背景', type: 'select', opts: it.noClear ? ['漸層', '純色'] : BG, def: it.noClear ? '漸層' : (it.defBg || '漸層'), note: '' },
    { k: 'c1', label: '背景色', type: 'color', def: '#0B2E78', showIf: v => v.bg !== '透明' },
    { k: 'c2', label: '第二色', type: 'color', def: '#2F86E8', showIf: v => v.bg === '漸層' }
  ];
  const advCommon = (it) => [
    { k: 'tc', label: '文字顏色', type: 'color', def: '#FFFFFF', adv: true },
    { k: 'ac', label: '強調色', type: 'color', def: '#FF8A2B', adv: true },
    { k: 'dur', label: '長度（秒）', type: 'num', def: it.dur, min: it.minDur || 3, max: 30, adv: true },
    ...(it.noSfx ? [] : [{ k: 'sfx', label: '電子合成音效', type: 'select', opts: ['開（進出場音效）', '關'], def: '開（進出場音效）', adv: true }]),
    { k: 'orient', label: '尺寸', type: 'select', opts: ['橫式 1920×1080', '直式 1080×1920'], def: it.orient === 'portrait' ? SIZE.portrait : SIZE.landscape, adv: true },
    { k: 'folder', label: '子資料夾名稱（英文與數字）', type: 'text', def: it.folder, adv: true, pattern: /^[A-Za-z0-9_-]{1,24}$/, err: '只能用英文、數字、底線或減號，最多 24 字' }
  ];
  const phoneAdv = [
    { k: 'theme', label: '介面色調', type: 'select', opts: ['淺色', '深色'], def: '淺色', adv: true },
    { k: 'frame', label: '手機外框', type: 'select', opts: ['顯示外框', '只有螢幕'], def: '顯示外框', adv: true }
  ];

  const ITEMS = [
    {
      id: 'title', cat: 'text', name: '標題字卡', desc: '標題逐字滑入，底下的色條展開，副標跟著出現。', tech: 'GSAP + SVG', dur: 6, folder: 'title_card', orient: 'landscape',
      fields: [
        { k: 'title', label: '主標題', type: 'text', def: '主日崇拜', max: 20 },
        { k: 'sub', label: '副標題', type: 'text', def: '與你同在，敬拜讚美', max: 30 }
      ],
      content: v => [`主標題：${v.title}`, `副標題：${v.sub}`],
      spec: v => [
        '主標題逐字由下往上滑入並淡入，每字間隔 0.07 秒，動作 0.6 秒（有輕微回彈）。',
        '主標題下方有一條強調色橫條，從左往右展開（0.5 秒）。',
        '副標題在橫條展開接近尾聲時淡入並微微上移。',
        '中間停留，最後 0.5 秒整體淡出。',
        '文字置中；標題字級隨字數自動縮放，確保整行不超出畫面左右各 7% 的安全邊界。'
      ]
    },
    {
      id: 'nameplate', cat: 'text', name: '姓名標', desc: '左下角色條長出，名牌從左展開，姓名與職稱依序滑入。', tech: 'GSAP', dur: 6, folder: 'name_plate', orient: 'landscape', defBg: '透明',
      fields: [
        { k: 'name', label: '姓名', type: 'text', def: '王牧師', max: 12 },
        { k: 'role', label: '職稱', type: 'text', def: '主日講員', max: 20 },
        { k: 'show', label: '節目名稱', type: 'text', def: '主日崇拜', max: 16 }
      ],
      content: v => [`節目名稱：${v.show}`, `姓名：${v.name}`, `職稱：${v.role}`],
      spec: v => [
        '位置在畫面左下，距左邊 7%、距下方 12%。',
        '左側有一條強調色直條，由下往上長出（0.4 秒）。',
        '名牌底板為深色（使用背景色，透明度 94%），以遮罩方式從左往右展開（0.65 秒）。',
        '名牌內三行文字：節目名稱（小、強調色）、姓名（最大、粗體）、職稱（中），依序從左滑入，間隔 0.12 秒。',
        '停留後整體淡出（0.5 秒）。名牌底板本身不依賴影片背景，疊在任何畫面上都看得清楚。'
      ]
    },
    {
      id: 'quote', cat: 'quote', name: '金句卡', desc: '大引號彈出，金句一行一行浮現，最後出現出處。', tech: 'GSAP', dur: 7, folder: 'quote_card', orient: 'landscape',
      fields: [
        { k: 'quote', label: '金句（一行一句）', type: 'area', def: '耶和華是我的牧者\n我必不至缺乏', rows: 4 },
        { k: 'source', label: '出處', type: 'text', def: '—— 詩篇 23:1', max: 24 }
      ],
      content: v => ['金句（每一行是畫面上的一行，保持換行）：', ...v.quote.split(/\r?\n/).filter(Boolean).map(x => '  ' + x), `出處：${v.source}`],
      spec: v => [
        '畫面置中，最上方一個強調色的大引號，用彈性縮放進場（0.5 秒）。',
        '金句每一行由下往上浮現並淡入，每行間隔 0.45 秒。',
        '出處在金句全部出現後淡入，字級約為金句的 38%。',
        '字級依最長一行自動縮放，整體不超出畫面寬度 78%。',
        '停留後整體淡出（0.5 秒）。'
      ]
    },
    {
      id: 'verse', cat: 'verse', name: '經文卡', desc: '左側色條長出，書卷章節先出現，經文逐行淡入。', tech: 'GSAP', dur: 8, folder: 'verse_card', orient: 'landscape',
      fields: [
        { k: 'ref', label: '書卷章節', type: 'text', def: '約翰福音 3:16', max: 24 },
        { k: 'verse', label: '經文（一行一句）', type: 'area', def: '神愛世人，甚至將他的獨生子賜給他們，\n叫一切信他的，不至滅亡，\n反得永生。', rows: 5, hint: '預設是和合本經文，播出前請對照聖經核對；也可以換成你自己要用的經文。AI 會逐字照用，不會改寫。' }
      ],
      content: v => [`書卷章節：${v.ref}`, '經文（每一行是畫面上的一行，保持換行）：', ...v.verse.split(/\r?\n/).filter(Boolean).map(x => '  ' + x)],
      spec: v => [
        '畫面左右各留 10% 邊界，內容垂直置中。',
        '左側一條強調色直條，由上往下長出（0.6 秒）。',
        '書卷章節（強調色、粗體）先從左滑入，接著經文每一行淡入並微微上移，每行間隔 0.5 秒。',
        '經文每一字都必須與上面提供的完全相同，包含標點符號。不要補充、改寫或翻譯。',
        '字級依最長一行與行數自動縮放。停留後整體淡出（0.5 秒）。'
      ]
    },
    {
      id: 'flow', cat: 'chart', name: '流程圖', desc: '步驟方塊依序彈出，中間的連線像畫出來一樣延伸。', tech: 'SVG + GSAP', dur: 8, folder: 'flow_chart', orient: 'landscape',
      fields: [
        { k: 'steps', label: '步驟（一行一個，2 到 5 個）', type: 'area', def: '禱告預備\n讀經默想\n分享見證\n彼此代禱\n差遣服事', rows: 5, check: v => { const n = v.split(/\r?\n/).filter(x => x.trim()).length; return n < 2 ? '至少要 2 個步驟' : n > 5 ? '最多 5 個步驟，多的會被忽略' : ''; } }
      ],
      content: v => ['步驟（由第一步到最後一步）：', ...v.steps.split(/\r?\n/).filter(Boolean).slice(0, 5).map((x, i) => `  ${i + 1}. ${x}`)],
      spec: v => [
        '用 SVG 畫：每個步驟是一個圓角方塊，左上角有圓形編號；最後一個步驟的方塊用強調色填滿。',
        '橫式時方塊由左到右排成一列；直式時由上到下排成一欄。',
        '方塊依序彈出（縮放 0.8 到 1，輕微回彈，0.45 秒），每個步驟間隔約 0.8 秒。',
        '相鄰方塊之間的箭線用「描線」動畫畫出：把 path 的 stroke-dasharray 與 stroke-dashoffset 設為路徑長度，再用 GSAP 把 dashoffset 補間到 0。',
        '方塊內文字依方塊寬度自動縮小，不可超出方塊。停留後整體淡出。'
      ]
    },
    {
      id: 'bar', cat: 'chart', name: '長條圖', desc: '長條由下往上長高，數字同步跳動，最高的一根用強調色。', tech: 'D3 + SVG + GSAP', dur: 7, folder: 'bar_chart', orient: 'landscape',
      fields: [
        { k: 'title', label: '圖表標題', type: 'text', def: '主日各堂出席人數（示範數據）', max: 30 },
        { k: 'data', label: '資料（一行一筆：名稱,數值）', type: 'area', def: '第一堂,120\n第二堂,180\n第三堂,95\n青年堂,60\n兒童堂,45', rows: 6, hint: '例如：一月,30。數據請自己核對，播出前務必確認。',
          check: v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); if (!ls.length) return '請至少輸入一筆資料'; const bad = ls.findIndex(l => !isFinite(parseFloat(l.split(/[,，]/)[1]))); return bad >= 0 ? `第 ${bad + 1} 行格式不對，請用「名稱,數值」` : (ls.length > 8 ? '最多 8 筆，多的會被忽略' : ''); } }
      ],
      content: v => [`圖表標題：${v.title}`, '資料（名稱,數值）：', ...v.data.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x)],
      spec: v => [
        '用 D3 的 scaleBand 與 scaleLinear 計算長條的位置與高度，並用 SVG 繪製；動畫由 GSAP 負責。',
        '圖表上方置中顯示標題；底部一條座標軸線，每根長條下方顯示名稱。',
        '長條由下往上長高（0.9 秒，先快後慢），每根間隔 0.25 秒；長條上方的數字同步從 0 跳動到目標值。',
        '數值最大的那根長條使用強調色，其餘用文字顏色（透明度 85%）。',
        '圖表標題與數值必須與上面提供的完全相同，不要自行增減資料。'
      ]
    },
    {
      id: 'comments', cat: 'phone', name: '留言串載入', desc: '手機畫面裡留言一則一則彈入，舊的往上推，讚數跳動。', tech: 'SVG + GSAP', dur: 8, folder: 'comment_feed', orient: 'portrait',
      fields: [
        { k: 'data', label: '留言（一行一則：暱稱,留言,讚數）', type: 'area', def: '小美,這節經文給我好大的安慰！,128\n阿志,阿們！謝謝分享,56\n小安,請問是哪一章哪一節呢？,23\n大雄,願神賜福給你,9', rows: 6, hint: '例如：小美,這節經文給我好大的安慰！,128。',
          check: v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); if (!ls.length) return '請至少輸入一則留言'; const bad = ls.findIndex(l => l.split(/[,，]/).length < 2); return bad >= 0 ? `第 ${bad + 1} 行少了逗號，格式是「暱稱,留言,讚數」` : (ls.length > 8 ? '最多 8 則，多的會被忽略' : ''); } }
      ],
      adv: phoneAdv,
      content: v => ['留言清單（暱稱,留言,讚數；由上到下依序出現）：', ...v.data.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x)],
      spec: v => [
        '用 SVG 與 HTML 元素畫一支通用的手機外框（不要模仿任何真實社群平台的商標、配色或版型），螢幕寬高比約 9:19.5。',
        '手機頂部有標題列「留言　N」（N 是留言總數）。',
        '每則留言包含：圓形頭像（用程式畫，顏色依暱稱決定，裡面放暱稱第一個字）、暱稱（粗體）、留言內容、愛心圖示（用 SVG path 畫）與讚數。',
        '留言依序彈入（由下往上 36px、透明度 0 到 1、0.45 秒），每則間隔約 1 秒；內容超出畫面時整個清單往上平移，把舊留言推出去。',
        '讚數從 0 跳動到目標值（0.8 秒）。',
        '頭像不使用任何照片或圖片。'
      ]
    },
    {
      id: 'chat', cat: 'phone', name: '聊天對話', desc: '先出現「輸入中」三個點，再跳出對話泡泡，最後顯示已讀。', tech: 'SVG + GSAP', dur: 9, folder: 'chat_demo', orient: 'portrait',
      fields: [
        { k: 'data', label: '對話（一行一句：左,內容 或 右,內容）', type: 'area', def: '左,平安！這週主日的經文是哪一段？\n右,是約翰福音三章十六節。\n左,謝謝！我們一起預備分享吧。\n右,好的，阿們！', rows: 6, hint: '「左」是對方、「右」是自己（強調色泡泡）。',
          check: v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); if (!ls.length) return '請至少輸入一句'; const bad = ls.findIndex(l => !/^(左|右)\s*[,，]/.test(l.trim())); return bad >= 0 ? `第 ${bad + 1} 行要用「左,」或「右,」開頭` : (ls.length > 8 ? '最多 8 句，多的會被忽略' : ''); } }
      ],
      adv: phoneAdv,
      content: v => ['對話（左＝對方、右＝自己；由上到下依序出現）：', ...v.data.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x)],
      spec: v => [
        '用 SVG 與 HTML 元素畫一支通用的手機外框，不模仿任何真實通訊軟體的商標、配色或版型。',
        '標題列顯示「聊天室」；底部有一條輸入列。',
        '「左」的泡泡靠左（灰色，旁邊有程式畫的圓形頭像），「右」的泡泡靠右（強調色、白字）。',
        '每一句出現前，先在底部顯示「輸入中」的三個點（三點輪流上下跳動，約 0.6 秒），然後三個點消失，泡泡以輕微回彈跳出（0.4 秒）。',
        '內容超出畫面時，整個對話往上平移。最後一句「右」的泡泡下方淡入「已讀 ✓」。',
        '頭像不使用任何照片或圖片。'
      ]
    },
    {
      id: 'notify', cat: 'phone', name: '通知彈出', desc: '手機頂端通知橫幅滑入、停留、收回，連續跳出多則。', tech: 'GSAP', dur: 8, folder: 'notification', orient: 'portrait',
      fields: [
        { k: 'data', label: '通知（一行一則：標題,內文）', type: 'area', def: '主日崇拜,今天上午十點開始\n禱告提醒,小組禱告會晚上八點\n週報更新,本週週報已經上傳', rows: 5, hint: '最多 5 則。',
          check: v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); return !ls.length ? '請至少輸入一則通知' : (ls.length > 5 ? '最多 5 則，多的會被忽略' : ''); } }
      ],
      adv: phoneAdv,
      content: v => ['通知清單（標題,內文；依序跳出）：', ...v.data.split(/\r?\n/).filter(Boolean).slice(0, 5).map(x => '  ' + x)],
      spec: v => [
        '用 SVG 與 HTML 元素畫一支通用的手機外框，螢幕背景是漸層桌布（透明背景模式則不畫桌布，只輸出手機與通知）。',
        '螢幕上方顯示一個大的時間「9:41」。',
        '通知橫幅為圓角白色（深色模式為深灰色）卡片：左邊是強調色圓角方塊（放標題第一個字）、中間是標題（粗體）與內文、右上角寫「現在」。',
        '每一則從畫面上緣外滑入（0.55 秒，輕微回彈），停留約 1 秒後往上收回（0.4 秒），再出現下一則。',
        '不使用任何圖片當圖示，圖示全用程式畫。'
      ]
    },
    {
      id: 'like', cat: 'phone', name: '按讚互動', desc: '愛心被按下後放大填色，周圍迸出小愛心，數字往上跳。', tech: 'SVG + GSAP（粒子可用 PixiJS）', dur: 4, folder: 'like_burst', orient: 'landscape', defBg: '透明',
      fields: [
        { k: 'start', label: '起始數字', type: 'num', def: 0, min: 0, max: 999999 },
        { k: 'end', label: '結束數字', type: 'num', def: 128, min: 0, max: 999999 },
        { k: 'label', label: '數字後面的字', type: 'text', def: '個阿們', max: 8 }
      ],
      content: v => [`起始數字：${v.start}`, `結束數字：${v.end}`, `數字後面的字：${v.label}`],
      spec: v => [
        '畫面中央一個大愛心（用 SVG path 畫，空心描邊），下方顯示「數字＋文字」。',
        '約第 0.6 秒愛心被「按下」：先縮小到 85%，再放大到 118%，然後用彈性效果回到 100%，同時愛心填滿強調色。',
        '按下的同時，愛心外圈有一個圓環擴散並淡出。',
        '同時向四周迸出 12 顆小愛心，朝放射方向飛出、旋轉並淡出（0.9 秒）。',
        '下方數字從起始數字跳動到結束數字（0.9 秒，先快後慢）。',
        '迸出的粒子可以用 GSAP 或 PixiJS 實作；若用 PixiJS，位置要用「時間 t 的函式」計算。'
      ]
    },
    {
      id: 'bggrad', cat: 'bg', name: '流動漸層背景', desc: '幾團柔和的色塊緩慢飄動，可無縫循環，當作影片底圖。', tech: 'PixiJS', dur: 10, folder: 'flow_bg', orient: 'landscape', noClear: true, noSfx: true,
      fields: [
        { k: 'speed', label: '流動速度', type: 'select', opts: ['慢', '中', '快'], def: '中' }
      ],
      content: v => [`流動速度：${v.speed}`],
      spec: v => [
        '用 PixiJS 8 建立 5 個大圓形色塊（顏色：強調色、第二色、白色〔透明度 22%〕、背景色、強調色），再對整層套用 BlurFilter（strength 約 90）。',
        '色塊位置用「時間 t 的正弦與餘弦函式」計算，週期等於影片長度的整數分之一，讓首尾畫面相同，可以無縫循環。',
        `流動速度「${v.speed}」：慢＝每支影片繞 1 圈、中＝2 圈、快＝3 圈。`,
        '最底層是背景設定的漸層或純色；畫面上不放任何文字。',
        '不可用「每格累加位置」的寫法；每一格的畫面都必須只由時間 t 決定，這樣逐格渲染才會正確。'
      ]
    },
    {
      id: 'particles', cat: 'bg', name: '粒子背景', desc: '光點上升、飄雪或星空閃爍，營造氛圍。', tech: 'PixiJS', dur: 10, folder: 'particle_bg', orient: 'landscape', noClear: true, noSfx: true,
      fields: [
        { k: 'style', label: '效果', type: 'select', opts: ['光點上升', '飄雪', '星空閃爍'], def: '光點上升' },
        { k: 'count', label: '粒子數量', type: 'num', def: 90, min: 10, max: 300 }
      ],
      content: v => [`效果：${v.style}`, `粒子數量：${v.count}`],
      spec: v => [
        `用 PixiJS 8 的 Graphics 畫圓形粒子，共 ${v.count} 顆，大小與速度用固定亂數種子產生（種子固定，每次渲染結果相同）。`,
        '效果說明：光點上升＝由下往上緩慢飄、左右輕微擺動、亮度閃爍；飄雪＝由上往下掉、左右擺動；星空閃爍＝位置固定、亮度明暗閃爍。',
        `這次要做的效果：${v.style}。`,
        '每一格的畫面必須只由時間 t 決定（位置＝初始位置加上速度乘以 t，再取餘數循環），不可逐格累加。',
        '最底層是背景設定的漸層或純色；畫面上不放任何文字。'
      ]
    }
  ];


  /* ---------- 第二批：更多圖表、金句、經文 ---------- */
  const rowsCheck = (max) => v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); if (!ls.length) return '請至少輸入一筆資料'; const bad = ls.findIndex(l => !isFinite(parseFloat(l.split(/[,，]/)[1]))); return bad >= 0 ? `第 ${bad + 1} 行格式不對，請用「名稱,數值」` : (ls.length > max ? `最多 ${max} 筆，多的會被忽略` : ''); };
  const pairCheck = (what, fmt) => v => { const ls = v.split(/\r?\n/).filter(x => x.trim()); const bad = ls.findIndex(l => !/[,，]/.test(l)); return !ls.length ? `請至少輸入一${what}` : bad >= 0 ? `第 ${bad + 1} 行少了逗號，格式是「${fmt}」` : ''; };
  const rowsBlock = (label, str, max) => [label, ...str.split(/\r?\n/).filter(Boolean).slice(0, max).map(x => '  ' + x)];
  const quoteBlock = v => ['金句（每一行是畫面上的一行，保持換行）：', ...v.quote.split(/\r?\n/).filter(Boolean).slice(0, 5).map(x => '  ' + x)];
  const verseBlock = v => [`書卷章節：${v.ref}`, '經文（每一行是畫面上的一行，保持換行）：', ...v.verse.split(/\r?\n/).filter(Boolean).map(x => '  ' + x)];
  const verseRule = '經文每一字都必須與上面提供的完全相同，包含標點符號。不要補充、改寫或翻譯。';
  const vf = (ref, verse) => [
    { k: 'ref', label: '書卷章節', type: 'text', def: ref, max: 24 },
    { k: 'verse', label: '經文（一行一句）', type: 'area', def: verse, rows: 5, hint: '預設是和合本經文，播出前請對照聖經核對；也可以換成你自己要用的經文。AI 會逐字照用，不會改寫。' }
  ];
  const dataSpec = '圖表標題與數值必須與上面提供的完全相同，不要自行增減資料。';
  ITEMS.push(
    {
      id: 'line', cat: 'chart', name: '折線圖', desc: '折線像被筆畫出來，資料點依序彈出並顯示數值。', tech: 'D3 + SVG + GSAP', dur: 7, folder: 'line_chart', orient: 'landscape',
      fields: [
        { k: 'title', label: '圖表標題', type: 'text', def: '每週查經班人數（示範數據）', max: 30 },
        { k: 'data', label: '資料（一行一筆：名稱,數值）', type: 'area', def: '第1週,12\n第2週,18\n第3週,16\n第4週,25\n第5週,31', rows: 5, check: rowsCheck(8) }
      ],
      content: v => [`圖表標題：${v.title}`, ...rowsBlock('資料（名稱,數值）：', v.data, 8)],
      spec: v => ['用 D3 的 scaleLinear 計算資料點位置，d3.line 產生路徑，用 SVG 繪製；動畫由 GSAP 負責。', '折線用「描線」動畫畫出（stroke-dasharray 設為路徑長度，dashoffset 補間到 0），約 1.8 秒，線寬 9、強調色。', '折線畫到每個資料點時，該點圓圈彈出（回彈 0.3 秒），上方數值淡入，下方顯示名稱。', '折線畫完後，折線下方的區域用強調色（透明度 20%）淡入。', dataSpec]
    },
    {
      id: 'donut', cat: 'chart', name: '圓環圖', desc: '圓環一段一段展開，中間顯示合計，旁邊列出圖例與百分比。', tech: 'D3 + SVG + GSAP', dur: 7, folder: 'donut_chart', orient: 'landscape',
      fields: [
        { k: 'title', label: '圖表標題', type: 'text', def: '服事人力分配（示範數據）', max: 30 },
        { k: 'data', label: '資料（一行一筆：名稱,數值）', type: 'area', def: '敬拜,8\n招待,6\n兒童,5\n行政,3', rows: 5, check: rowsCheck(6) }
      ],
      content: v => [`圖表標題：${v.title}`, ...rowsBlock('資料（名稱,數值）：', v.data, 6)],
      spec: v => ['用 D3 的 pie 與 arc 計算每一段的角度，並用 SVG 繪製圓環（粗細約為半徑的一半）。', '每一段依序展開（0.7 秒，間隔 0.5 秒），顏色依序使用：#FF8A2B、#2F86E8、#2F9E6B、#B65AD6、#F5A524、#E5484D。', '圓環中間顯示「合計」與總和數字，等所有段落展開後淡入。', '橫式時圖例在右側，直式時在下方；每項顯示色塊、名稱與百分比（四捨五入到整數）。', dataSpec]
    },
    {
      id: 'hbar', cat: 'chart', name: '橫向排行榜', desc: '依數值由大到小排列，橫條向右長出，第一名用強調色。', tech: 'D3 + SVG + GSAP', dur: 7, folder: 'rank_chart', orient: 'landscape',
      fields: [
        { k: 'title', label: '排行榜標題', type: 'text', def: '各小組出席人數（示範數據）', max: 30 },
        { k: 'data', label: '資料（一行一筆：名稱,數值）', type: 'area', def: '青年小組,88\n家庭小組,72\n長青小組,65\n職場小組,40\n學生小組,31', rows: 6, check: rowsCheck(6) }
      ],
      content: v => [`標題：${v.title}`, ...rowsBlock('資料（名稱,數值）：', v.data, 6)],
      spec: v => ['先把資料依數值由大到小排序，每列左邊一個圓形名次（第一名用強調色），接著是名稱，右邊是橫條。', '用 D3 的 scaleLinear 計算橫條長度；每列依序出現（間隔 0.3 秒），橫條由左往右長出（0.8 秒，先快後慢）。', '橫條尾端的數字隨橫條同步跳動。第一名橫條用強調色，其餘用文字顏色（透明度 85%）。', dataSpec]
    },
    {
      id: 'counter', cat: 'chart', name: '數字跳動', desc: '幾張數據卡依序彈出，大數字從 0 跳動到目標值。', tech: 'SVG + GSAP', dur: 6, folder: 'kpi_counter', orient: 'landscape',
      fields: [
        { k: 'title', label: '標題', type: 'text', def: '今年事工成果（示範數據）', max: 24 },
        { k: 'data', label: '資料（一行一筆：說明,數字）', type: 'area', def: '主日出席人次,12500\n受洗人數,32\n小組數量,18', rows: 4, check: rowsCheck(4) }
      ],
      content: v => [`標題：${v.title}`, ...rowsBlock('資料（說明,數字）：', v.data, 4)],
      spec: v => ['最多 4 張圓角卡片並排（直式時上下排），第一張用強調色外框。', '卡片依序彈出（0.5 秒，輕微回彈，間隔 0.35 秒），卡片內的大數字從 0 跳動到目標值（1.2 秒，先快後慢），數字加上千分位逗號。', '大數字下方是說明文字。', dataSpec]
    },
    {
      id: 'compare', cat: 'chart', name: '對照圖', desc: '左右兩欄逐項對比，右欄打勾、左欄空心圈。', tech: 'SVG + GSAP', dur: 8, folder: 'compare_chart', orient: 'landscape',
      fields: [
        { k: 'leftTitle', label: '左欄標題', type: 'text', def: '以前', max: 10 },
        { k: 'rightTitle', label: '右欄標題', type: 'text', def: '現在', max: 10 },
        { k: 'rows', label: '對照（一行一組：左,右）', type: 'area', def: '手寫週報,AI 排版週報\n花一整天,三十分鐘\n只有文字,圖文動畫並茂', rows: 5, hint: '最多 5 組。', check: pairCheck('組', '左,右') }
      ],
      content: v => [`左欄標題：${v.leftTitle}`, `右欄標題：${v.rightTitle}`, ...rowsBlock('對照（左,右）：', v.rows, 5)],
      spec: v => ['橫式時左右並排兩欄，直式時上下兩區；每欄頂端是圓角標題條（左欄半透明白、右欄強調色）。', '標題條先淡入，再一列一列對照出現：左邊項目從左滑入、右邊項目稍晚從右滑入（0.45 秒，間隔 0.45 秒）。', '左邊每項前面是空心圓圈；右邊每項前面是強調色實心圓，圓內用 SVG path 畫白色打勾。', '項目文字依欄寬自動縮小，不可超出欄位。']
    },
    {
      id: 'timeline', cat: 'chart', name: '時間軸', desc: '一條線延伸出去，事件點依序彈出，年份與說明上下交錯。', tech: 'SVG + GSAP', dur: 8, folder: 'timeline', orient: 'landscape',
      fields: [
        { k: 'title', label: '標題', type: 'text', def: '教會大事記（示範）', max: 24 },
        { k: 'events', label: '事件（一行一個：年份,事件）', type: 'area', def: '2018,教會成立\n2020,開始網路直播\n2022,成立青年堂\n2024,新堂落成\n2025,三十週年', rows: 6, hint: '最多 6 個。', check: pairCheck('個事件', '年份,事件') }
      ],
      content: v => [`標題：${v.title}`, ...rowsBlock('事件（年份,事件）：', v.events, 6)],
      spec: v => ['橫式：一條水平主線從左畫到右（描線動畫 1.4 秒）；直式：改成一條垂直線，事件由上到下。', '每個事件有一個強調色圓點，隨主線畫到該處依序彈出（0.5 秒，回彈）。', '橫式時年份與說明文字上下交錯排列（單數在上、雙數在下），並用短線連到圓點。', '年份用強調色粗體，事件說明用文字顏色。']
    },
    {
      id: 'quote_type', cat: 'quote', name: '金句：打字機', desc: '金句一個字一個字打出來，後面有閃爍的游標。', tech: 'GSAP', dur: 8, folder: 'quote_typing', orient: 'landscape',
      fields: [
        { k: 'quote', label: '金句（一行一句）', type: 'area', def: '你要專心仰賴耶和華\n不可倚靠自己的聰明', rows: 4 },
        { k: 'source', label: '出處', type: 'text', def: '—— 箴言 3:5', max: 24 }
      ],
      content: v => [...quoteBlock(v), `出處：${v.source}`],
      spec: v => ['文字靠左對齊，垂直置中，左右各留 10%。', '每個字依序直接顯示（不是淡入），每字間隔約 0.04 到 0.12 秒，依總字數調整，確保在影片結束前 1.5 秒全部打完。', '游標是強調色的細長方塊，緊跟在最後一個字後面；換行時游標跟著換行；全部打完後游標閃爍 5 次再消失。', '出處在打字接近結束時淡入（強調色）。']
    },
    {
      id: 'quote_mark', cat: 'quote', name: '金句：關鍵字螢光筆', desc: '金句浮現後，關鍵字底下刷過一條強調色的螢光筆。', tech: 'GSAP', dur: 7, folder: 'quote_marker', orient: 'landscape',
      fields: [
        { k: 'quote', label: '金句（一行一句）', type: 'area', def: '凡勞苦擔重擔的人\n可以到我這裡來\n我就使你們得安息', rows: 4 },
        { k: 'keyword', label: '要強調的關鍵字（必須是金句裡有的字）', type: 'text', def: '得安息', max: 12, hint: '金句裡找不到這個詞就不會有螢光筆。' },
        { k: 'source', label: '出處', type: 'text', def: '—— 馬太福音 11:28', max: 24 }
      ],
      content: v => [...quoteBlock(v), `要強調的關鍵字：${v.keyword}`, `出處：${v.source}`],
      spec: v => ['畫面置中，金句每一行由下往上浮現並淡入，間隔 0.45 秒。', '關鍵字所在的位置，文字下半部有一塊強調色（透明度 85%）的長條在文字後面，高度約為字高的 38%，從左往右刷出（0.6 秒）。', '關鍵字在金句裡出現的每一處都要強調，找不到就不畫。', '出處最後淡入。']
    },
    {
      id: 'quote_slam', cat: 'quote', name: '金句：大字報', desc: '每一行像貼大字報一樣撞進畫面，色塊與白底交錯。', tech: 'GSAP', dur: 6, folder: 'quote_poster', orient: 'landscape',
      fields: [
        { k: 'quote', label: '金句（一行一句，最多 5 行）', type: 'area', def: '我靠著那加給我力量的\n凡事都能做', rows: 5 },
        { k: 'source', label: '出處', type: 'text', def: '—— 腓立比書 4:13', max: 24 }
      ],
      content: v => [...quoteBlock(v), `出處：${v.source}`],
      spec: v => ['每一行文字有自己的色塊底：單數行是強調色底加白字，雙數行是白底加背景色文字。', '每一行依序「撞」進畫面：由放大 1.5 倍、透明、輕微旋轉的狀態，快速縮到正常大小（0.4 秒，先快後慢），間隔 0.5 秒，旋轉角度單雙行相反。', '出處最後淡入。']
    },
    {
      id: 'verse_type', cat: 'verse', name: '經文：打字機', desc: '書卷章節先出現，經文一個字一個字打出來。', tech: 'GSAP', dur: 12, folder: 'verse_typing', orient: 'landscape',
      fields: vf('詩篇 23:1-2', '耶和華是我的牧者，我必不至缺乏。\n他使我躺臥在青草地上，\n領我在可安歇的水邊。'),
      content: verseBlock,
      spec: v => ['書卷章節（強調色、粗體、底下有一條強調色底線）先從左滑入。', '經文每個字依序直接顯示，每字間隔 0.04 到 0.14 秒（依總字數調整，確保影片結束前 2 秒打完），游標是強調色細長方塊，打完後閃爍 5 次消失。', verseRule, '文字靠左，垂直置中。']
    },
    {
      id: 'verse_frame', cat: 'verse', name: '經文：外框置中卡', desc: '雙層邊框像畫出來一樣圍起來，經文置中逐行出現。', tech: 'SVG + GSAP', dur: 9, folder: 'verse_frame', orient: 'landscape',
      fields: vf('以賽亞書 40:31', '但那等候耶和華的，必重新得力。\n他們必如鷹展翅上騰；\n他們奔跑卻不困倦，行走卻不疲乏。'),
      content: verseBlock,
      spec: v => ['畫面上有兩層圓角邊框：外層強調色（線寬 6），內層文字顏色半透明（線寬 2）；用「描線」動畫畫出（stroke-dasharray 設為周長，dashoffset 補間到 0，1.2 秒）。', '經文在框內置中，每一行由下往上淡入，間隔 0.5 秒。', '最後一行下方出現「— 書卷章節」（強調色、粗體）。', verseRule]
    },
    {
      id: 'verse_dual', cat: 'verse', name: '經文：雙欄對照', desc: '左右兩欄並排（例如中文與英文），兩邊逐行對應出現。', tech: 'GSAP', dur: 10, folder: 'verse_dual', orient: 'landscape',
      fields: [
        { k: 'ref', label: '書卷章節', type: 'text', def: '約翰福音 3:16', max: 24 },
        { k: 'labelL', label: '左欄名稱', type: 'text', def: '和合本', max: 10 },
        { k: 'left', label: '左欄經文（自己貼上，一行一句）', type: 'area', def: '神愛世人，甚至將他的獨生子賜給他們，\n叫一切信他的，不至滅亡，反得永生。', rows: 3 },
        { k: 'labelR', label: '右欄名稱', type: 'text', def: 'KJV', max: 10 },
        { k: 'right', label: '右欄經文（行數跟左欄對應）', type: 'area', def: 'For God so loved the world, that he gave his only begotten Son,\nthat whosoever believeth in him should not perish, but have everlasting life.', rows: 3, hint: '左右兩欄第幾行會一起出現。預設為和合本與 KJV（公有領域），播出前請核對。' }
      ],
      content: v => [`書卷章節：${v.ref}`, `左欄（${v.labelL}）：`, ...v.left.split(/\r?\n/).filter(Boolean).map(x => '  ' + x), `右欄（${v.labelR}）：`, ...v.right.split(/\r?\n/).filter(Boolean).map(x => '  ' + x)],
      spec: v => ['橫式左右兩欄、直式上下兩區；每欄頂端有一條強調色橫線，下面是欄位名稱（小字、半透明），再下面是經文。', '書卷章節在最上方，強調色、粗體，先從左滑入。', '兩欄的第 N 行成對出現：左欄先淡入並微微上移，右欄晚 0.2 秒；每一對間隔 0.7 秒。', '經文每一字都必須與上面提供的完全相同，包含標點符號與大小寫。不要補充、改寫或翻譯。']
    }
  );


  /* ---------- 第三批：工作情境動畫（游標、點擊、輸入、視窗） ---------- */
  const sceneCommon = [
    '用 SVG 與 HTML 畫一個通用的應用程式視窗：圓角、頂端有標題列與左上三個圓點；不要模仿任何真實軟體的商標、配色或版型。',
    '滑鼠游標用 SVG path 畫（白色箭頭、黑色描邊、有陰影），用 GSAP 沿直線平滑移動（power2.inOut）。每次「點擊」：游標縮小到 80% 再彈回（0.16 秒），同時在點擊位置擴散一個強調色圓環（0.45 秒）。',
    '打字動畫：每個字用單獨的 span，預設 display:none，再依時間逐字改成顯示（不要用淡入）。',
    '所有圖示（資料夾、文件、勾勾、愛心、箭頭等）全用 SVG 畫，不用任何圖片。視窗內的所有文字必須與上面提供的完全相同。'
  ];
  const needDur = (n) => ({ label: '長度（秒）', min: n });
  ITEMS.push(
    {
      id: 'folder', cat: 'scene', name: '點擊資料夾打開檔案', desc: '游標移到資料夾、連點兩下，視窗展開，檔案一個一個列出來。', tech: 'SVG + GSAP', dur: 8, minDur: 8, folder: 'open_folder', orient: 'landscape',
      fields: [
        { k: 'dir', label: '要打開的資料夾名稱', type: 'text', def: '主日講章', max: 10 },
        { k: 'files', label: '裡面的檔案（一行一個，最多 5 個）', type: 'area', def: '約翰福音3章講章.docx\n敬拜詩歌投影片.pptx\n本週週報.pdf\n見證分享稿.docx', rows: 5 }
      ],
      content: v => [`資料夾名稱：${v.dir}`, '檔案清單（由上到下）：', ...v.files.split(/\r?\n/).filter(Boolean).slice(0, 5).map(x => '  ' + x)],
      spec: v => [...sceneCommon, '畫面：視窗標題「桌面」，淺藍漸層桌布，橫排 4 個黃色資料夾圖示（第 2 個是目標資料夾，其餘是「敬拜歌單」「小組教材」「週報封面」）。', '0.4 秒游標從右下角出現，1 秒內移到目標資料夾；資料夾出現藍色選取框；1.6 秒與 1.85 秒各點擊一次（連點兩下）。', '2.05 秒開啟：一個檔案視窗從資料夾位置放大展開（縮放 0.12 到 1，0.5 秒，輕微回彈）。視窗頂端是資料夾圖示加名稱，下面依序列出檔案（文件圖示、檔名、「剛剛」），每個檔案間隔 0.35 秒、由左滑入。', '最後整體淡出（0.5 秒）。'],
      sfx: ['游標點擊：每次「喀」（連點兩下就兩聲）', '檔案視窗展開：「咻」', '每個檔案列出現：「啵」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'aichat', cat: 'scene', name: 'AI 對話視窗輸入', desc: '游標點輸入框、打字、按送出，AI 先「輸入中」再逐字回覆。', tech: 'SVG + GSAP', dur: 14, minDur: 13, folder: 'ai_chat_typing', orient: 'landscape',
      fields: [
        { k: 'ask', label: '你輸入的問題', type: 'text', def: '請幫我找一節關於平安的經文', max: 40 },
        { k: 'reply', label: 'AI 的回覆（會逐字出現）', type: 'area', def: '好的！腓立比書 4:7：「神所賜出人意外的平安，必在基督耶穌裡保守你們的心懷意念。」', rows: 4, hint: '預設為和合本經文，播出前請對照聖經核對。' }
      ],
      content: v => [`使用者輸入：${v.ask}`, `AI 回覆：${v.reply}`],
      spec: v => [...sceneCommon, '畫面：視窗標題「AI 助理」；上方是對話區，底部是圓角輸入列（灰色提示字「輸入訊息…」）加右側圓形送出按鈕（強調色、白色箭頭）。', '游標從畫面中間出現，移到輸入列並點擊（約 1.4 秒），提示字消失，使用者問題逐字打出（總長約 2.4 秒），打字時輸入列內顯示文字。', '打完後游標移到送出按鈕並點擊：輸入列的字清空、提示字回來，同時一個強調色對話泡泡（靠右、白字）從下方彈入。', '0.7 秒後左邊出現 AI 頭像加三個點的「輸入中」泡泡（三點輪流上下跳動約 1.2 秒），然後三個點消失，AI 回覆泡泡出現並逐字打出回覆內容。', '回覆文字每一字必須與上面提供的完全相同（包含標點與經文）。最後整體淡出。'],
      sfx: ['點擊輸入列、點擊送出：「喀」', '輸入問題的每個字（太密時每 2 個字一次）：「滴」', '使用者泡泡彈入：「咻」', '「輸入中」泡泡與 AI 回覆泡泡出現：「啵」', 'AI 回覆逐字出現（每 3 個字一次）：「滴」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'search', cat: 'scene', name: '搜尋框輸入與結果', desc: '游標點搜尋列、打字、跳出建議，按搜尋後結果卡片依序彈出。', tech: 'SVG + GSAP', dur: 10, minDur: 9, folder: 'search_typing', orient: 'landscape',
      fields: [
        { k: 'query', label: '搜尋的關鍵字', type: 'text', def: '以賽亞書 40:31', max: 24 },
        { k: 'results', label: '結果（一行一筆：標題,說明）', type: 'area', def: '以賽亞書 40:31,但那等候耶和華的，必重新得力\n詩篇 121:1,我要向山舉目\n約翰福音 14:27,我留下平安給你們', rows: 5, hint: '最多 4 筆。經文摘句請自己核對。', check: pairCheck('筆', '標題,說明') }
      ],
      content: v => [`搜尋關鍵字：${v.query}`, ...rowsBlock('結果（標題,說明）：', v.results, 4)],
      spec: v => [...sceneCommon, '畫面：視窗標題「搜尋」；上方置中一條圓角搜尋列（放大鏡圖示、灰色提示字「搜尋經文、講章或影片…」、右側強調色「搜尋」按鈕）。', '游標移到搜尋列點擊（約 1.4 秒），提示字消失，關鍵字逐字打出（約 2 秒）。', '打字期間（約 2 秒）搜尋列下方彈出建議清單（3 項：關鍵字本身、關鍵字加「 經文」、關鍵字加「 查經」，第一項有淺藍底）。', '打完後游標移到「搜尋」按鈕點擊，建議清單淡出，結果卡片依序彈出（由下往上 40px、輕微回彈，間隔 0.3 秒）；每張卡片左側有強調色直條、標題粗體、說明灰字。', '最後整體淡出。'],
      sfx: ['點擊搜尋列、點擊搜尋按鈕：「喀」', '輸入每個字（每 2 個字一次）：「滴」', '建議清單彈出：「啵」', '每張結果卡片彈出：「啵」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'form', cat: 'scene', name: '填表單並送出', desc: '點欄位打字、下拉選擇、打勾，按送出後出現成功卡片。', tech: 'SVG + GSAP', dur: 13, minDur: 13, folder: 'form_submit', orient: 'landscape',
      fields: [
        { k: 'formTitle', label: '表單標題', type: 'text', def: '主日崇拜報名', max: 16 },
        { k: 'name', label: '姓名', type: 'text', def: '王小明', max: 8 },
        { k: 'session', label: '場次', type: 'text', def: '第二堂 10:30', max: 12 },
        { k: 'note', label: '備註', type: 'text', def: '第一次來參加', max: 16 }
      ],
      content: v => [`表單標題：${v.formTitle}`, `姓名：${v.name}`, `場次：${v.session}`, `備註：${v.note}`],
      spec: v => [...sceneCommon, '畫面：視窗標題「線上報名」；左半邊是表單：標題、「姓名」輸入框、「場次」下拉選單、「備註」輸入框、「同意接收週報」勾選框、強調色「送出」按鈕；右半邊預留給成功卡片。', '步驟：游標點姓名框並打字；點場次框，下拉清單彈出（三個場次，中間那個是指定場次），游標點中間項，場次框顯示該場次；點備註框並打字；點勾選框，勾勾用描線動畫畫出；點「送出」。', '點送出後按鈕文字換成旋轉的載入圈（約 0.9 秒），然後右側彈出綠色「報名成功！」卡片：綠色圓形加白色勾勾（描線）、標題、下方一行「姓名　場次」。', '最後整體淡出。'],
      sfx: ['每次點擊：「喀」', '打字（姓名、備註，每個字）：「滴」', '下拉清單彈出：「啵」', '勾勾畫出：「描線」', '成功卡片彈出：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'slides', cat: 'scene', name: '簡報翻頁', desc: '游標點下一頁，投影片向左滑走、下一張滑入，頁碼跟著變。', tech: 'SVG + GSAP', dur: 8, minDur: 8, folder: 'slide_flip', orient: 'landscape',
      fields: [
        { k: 'slides', label: '投影片（一行一張：小標,大字）', type: 'area', def: '敬拜詩歌,奇異恩典\n今日經文,詩篇 23:1\n信息宣告,耶和華是我的牧者', rows: 4, hint: '最多 4 張。', check: pairCheck('張', '小標,大字') }
      ],
      content: v => rowsBlock('投影片（小標,大字，依序翻頁）：', v.slides, 4),
      spec: v => [...sceneCommon, '畫面：深色視窗，標題「簡報」；中間一張大投影片（圓角、使用背景色漸層、文字置中）：上方強調色小標、下方白色大字。投影片右側有一顆強調色圓形「下一頁」按鈕（白色箭頭），下方顯示頁碼「1 / N」。', '游標移到下一頁按鈕（約 1 秒），之後每 1.9 秒點擊一次：目前這張向左滑出並淡出（0.45 秒），下一張從右滑入並淡入（0.5 秒），頁碼同步更新。', '最後一張停留後整體淡出。'],
      sfx: ['每次點擊下一頁：「喀」', '每次翻頁：「咻」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'calendar', cat: 'scene', name: '行事曆新增行程', desc: '點選某一天，跳出視窗輸入行程，儲存後日期格出現色塊。', tech: 'SVG + GSAP', dur: 9, minDur: 9, folder: 'calendar_event', orient: 'landscape',
      fields: [
        { k: 'month', label: '月份標題', type: 'text', def: '2026 年 11 月', max: 14 },
        { k: 'day', label: '哪一天（1 到 30）', type: 'num', def: 8, min: 1, max: 30 },
        { k: 'event', label: '行程名稱', type: 'text', def: '主日崇拜 10:00', max: 14 }
      ],
      content: v => [`月份標題：${v.month}`, `新增行程的日期：${v.day} 日`, `行程名稱：${v.event}`],
      spec: v => [...sceneCommon, '畫面：視窗標題「行事曆」；月份標題、星期列（日一二三四五六，日用強調色）、7 欄 × 5 列的日期格（1 到 30 日，從星期日開始排；淺灰圓角格，目標日期的格子有淺藍底與強調色外框）。', '游標移到目標日期並點擊，右側彈出「新增行程」小視窗（輸入框加強調色「儲存」按鈕）。游標點輸入框，行程名稱逐字打出，再點「儲存」。', '小視窗縮小淡出，目標日期格內彈出一條強調色小色塊（寫著行程名稱），同時畫面右上角滑下一個深藍色提示「行程已加入」。', '最後整體淡出。'],
      sfx: ['每次點擊：「喀」', '小視窗彈出、色塊彈出：「啵」', '輸入行程名稱（每個字）：「滴」', '提示「行程已加入」滑下：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'upload', cat: 'scene', name: '拖曳檔案上傳', desc: '游標抓起檔案拖進虛線框，進度條跑完後出現綠色完成勾勾。', tech: 'SVG + GSAP', dur: 9, minDur: 9, folder: 'file_upload', orient: 'landscape',
      fields: [{ k: 'fname', label: '檔案名稱', type: 'text', def: '見證分享稿.pdf', max: 20 }],
      content: v => [`檔案名稱：${v.fname}`],
      spec: v => [...sceneCommon, '畫面：視窗標題「檔案上傳」；左邊一張檔案卡片（文件圖示、檔名、「2.4 MB」），右邊一個大虛線框（雲端上傳圖示與「把檔案拖曳到這裡」）。', '游標移到檔案卡片並按住（縮小），把卡片拖到虛線框中間（1 秒）；虛線框在拖進去時變成強調色實線並有淺藍底。', '放開後卡片縮小淡出；框內出現進度條與百分比（0%、25%、50%、75%、100%，進度條 2 秒線性填滿）。', '完成後百分比與進度條淡出，彈出綠色圓形加白色勾勾（描線），下面出現「上傳完成」。', '最後整體淡出。'],
      sfx: ['按下檔案：「喀」', '拖曳移動：「咻」', '放進虛線框：「啵」', '進度每增加 25%：「滴」', '完成勾勾彈出：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'email', cat: 'scene', name: '寫信並寄出', desc: '輸入主旨與內文，按寄出後紙飛機飛走，出現已寄出提示。', tech: 'SVG + GSAP', dur: 12, minDur: 12, folder: 'send_mail', orient: 'landscape',
      fields: [
        { k: 'to', label: '收件人', type: 'text', def: '小組長們', max: 12 },
        { k: 'subject', label: '主旨', type: 'text', def: '本週小組聚會提醒', max: 20 },
        { k: 'body', label: '內文（一行一行，最多 6 行）', type: 'area', def: '各位小組長平安：\n本週五晚上七點小組聚會，\n請預備一節經文與大家分享。\n願神賜福給你們！', rows: 5 }
      ],
      content: v => [`收件人：${v.to}`, `主旨：${v.subject}`, '內文（保持換行）：', ...v.body.split(/\r?\n/).filter(Boolean).slice(0, 6).map(x => '  ' + x)],
      spec: v => [...sceneCommon, '畫面：視窗標題「新郵件」；「收件人」列（藍色圓角標籤）、「主旨」列、大片內文區、左下強調色圓角「寄出」按鈕（有紙飛機圖示）。', '游標點主旨列並逐字打出主旨；再點內文區，內文一行一行逐字打出。', '打完後游標移到「寄出」並點擊：一架強調色紙飛機從按鈕位置飛向右上角（0.9 秒，邊飛邊縮小、旋轉 −25 度）並淡出；信件內容同時淡出。', '0.9 秒後畫面中間彈出深藍色提示「已寄出 ✓」。', '最後整體淡出。'],
      sfx: ['每次點擊：「喀」', '打字（每 2 到 3 個字一次）：「滴」', '紙飛機飛出：「咻」', '「已寄出」提示彈出：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'todo', cat: 'scene', name: '待辦清單打勾', desc: '游標逐項勾選，文字劃線變淡，進度條填滿後灑出彩點。', tech: 'SVG + GSAP', dur: 9, minDur: 9, folder: 'todo_check', orient: 'landscape',
      fields: [
        { k: 'title', label: '清單標題', type: 'text', def: '主日事工清單', max: 14 },
        { k: 'items', label: '項目（一行一項，最多 6 項）', type: 'area', def: '預備講章\n確認敬拜歌單\n更新投影片\n印製週報\n迎新組就位', rows: 6 }
      ],
      content: v => [`清單標題：${v.title}`, ...rowsBlock('項目（由上到下）：', v.items, 6)],
      spec: v => [...sceneCommon, '畫面：視窗標題「待辦清單」；左上清單標題，右上「完成 0 / N」，下方一條細進度條，再下面是每一項（左邊圓角勾選框、右邊文字、底下淡灰分隔線）。', '游標由上往下，每 1 秒勾選一項：勾選框填滿強調色、白色勾勾用描線動畫畫出（0.25 秒）、文字上出現一條由左往右的劃線並變淡（透明度 45%）、進度條平滑增加、右上計數加一。', '全部勾完後，畫面中間彈出綠色「全部完成！」，同時從中間往四周灑出 14 顆彩色小圓點（0.9 秒）。', '最後整體淡出。'],
      sfx: ['每次點擊勾選框：「喀」', '勾勾畫出：「描線」', '全部完成：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'terminal', cat: 'scene', name: '終端機下指令', desc: '游標閃爍的黑底視窗，打出指令、按 Enter，結果一行一行跑出來。', tech: 'SVG + GSAP', dur: 14, minDur: 14, folder: 'terminal_cmd', orient: 'landscape',
      fields: [
        { k: 'cmd', label: '你輸入的指令', type: 'text', def: 'claude "幫我做一張詩篇 23:1 的經文卡"', max: 50 },
        { k: 'out', label: '執行結果（一行一行，最多 6 行）', type: 'area', def: '正在建立專案資料夾\n正在寫入動畫程式\n正在渲染影片\n已完成：verse_card.mp4', rows: 5 }
      ],
      content: v => [`指令：${v.cmd}`, ...rowsBlock('執行結果（由上到下）：', v.out, 6)],
      spec: v => [...sceneCommon.slice(0, 1).map(x => x.replace('通用的應用程式視窗', '深色終端機視窗（標題「Terminal」）')), '終端機用等寬字型；第一行是強調色的「❯」提示符號加指令，後面有一個白色方塊游標持續閃爍（0.3 秒一次）。這個情境用鍵盤輸入，不需要滑鼠游標。', '指令逐字打出（約 2.2 秒）；打完 0.35 秒後按 Enter。', 'Enter 之後，結果每 1 秒出現一行：先顯示強調色的「…」，0.7 秒後換成綠色「✓」；最後一行字用白色粗體。', '最後整體淡出。'],
      sfx: ['打指令的每個字（每 2 個字一次）：「滴」', '按 Enter：「喀」', '每一行結果出現：「滴」；變成 ✓ 時：「啵」', '最後一行的 ✓：「叮」', '最後整體淡出：「向下咻」']
    },
    {
      id: 'countdown', cat: 'scene', name: '直播倒數開場', desc: '圓環繞一圈、數字 3、2、1 依序彈出，最後出現「開始」。', tech: 'SVG + GSAP', dur: 6, minDur: 6, folder: 'live_countdown', orient: 'landscape', defBg: '漸層',
      fields: [
        { k: 'text', label: '上方標題', type: 'text', def: '主日直播即將開始', max: 16 },
        { k: 'from', label: '從幾開始倒數（1 到 5）', type: 'num', def: 3, min: 1, max: 5 },
        { k: 'go', label: '倒數結束後的字', type: 'text', def: '開始', max: 6 }
      ],
      content: v => [`上方標題：${v.text}`, `從 ${v.from} 開始倒數到 1`, `結束後的字：${v.go}`],
      spec: v => ['畫面置中：上方是標題，下方是一個圓環（半徑 86、線寬 10，底圈為白色 18% 透明度，進度圈為強調色、圓頭）。', '每個數字停留 1 秒：數字由放大 1.7 倍、透明，縮到正常大小並淡入（0.3 秒）；同時進度圈在 0.9 秒內從 0 繞滿一圈；結束前 0.18 秒數字縮小淡出。', '倒數結束後，圓環再快速繞滿一次（0.4 秒），中間用彈性縮放彈出強調色的結束字（0.5 秒）。', '最後整體淡出。'],
      sfx: ['每個數字出現：「喀」', '結束字彈出：「叮」', '最後整體淡出：「向下咻」']
    }
  );


  /* ---------- 第四批：背景特效 × 動態歌詞 ---------- */
  const lyrHint = '歌詞請用詩篇經文、公有領域聖詩，或已取得授權的歌詞（和合本與 KJV 為公有領域）。播出前請核對。';
  const lyrFields = (song, lyrics) => [
    { k: 'song', label: '歌名／標題（顯示在上方）', type: 'text', def: song, max: 20 },
    { k: 'lyrics', label: '歌詞（一行一句，最多 8 句）', type: 'area', def: lyrics, rows: 6, hint: lyrHint }
  ];
  const lyrContent = v => [`歌名／標題：${v.song}`, '歌詞（每一行是一句，依序出現）：', ...v.lyrics.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x)];
  const lyrTime = v => { const n = Math.max(1, Math.min(8, v.lyrics.split(/\r?\n/).filter(Boolean).length)); const slot = Math.max(1.4, (v.dur - 1.6) / n); return `歌詞共 ${n} 句；第 i 句（i 從 0 開始）在 ${(0.8).toFixed(1)} + i × ${slot.toFixed(2)} 秒開始顯示，每句停留約 ${slot.toFixed(2)} 秒，結束前 0.5 秒開始淡出。`; };
  const lyrAll = (v) => ['歌詞每一字必須與上面提供的完全相同，包含標點；不要補充、改寫或翻譯。', '歌名／標題固定顯示在畫面上方（強調色、粗體、字距加寬）。', '歌詞文字加上淡淡的陰影（text-shadow: 0 4px 24px rgba(0,0,0,.35)），確保疊在任何背景上都看得清楚。'];
  const lyrSfx = ['每一句歌詞開始出現：「啵」（滾動歌詞與大字撞入用「咻」）', '最後整體淡出：「向下咻」（背景不加音效）'];
  const bgRule = '背景每一格的畫面都必須只由時間 t 決定（位置與亮度都是 t 的函式，粒子亂數用固定種子），不可逐格累加，這樣逐格渲染才會正確。歌詞放在背景上層。';
  const lyrItem = (id, name, desc, folder, dur, song, lyrics, bgSpec, lyrSpec) => ({
    id, cat: 'lyric', pixi: true, name, desc, tech: 'PixiJS + GSAP', dur, minDur: 8, folder, orient: 'landscape', fields: lyrFields(song, lyrics),
    content: lyrContent, spec: v => ['用 PixiJS 8 製作背景特效（canvas 透明背景，背景色或漸層由頁面底層提供），歌詞用 GSAP 時間軸控制，放在背景上層。', ...bgSpec, bgRule, ...lyrSpec, lyrTime(v), ...lyrAll(v)], sfx: lyrSfx
  });
  ITEMS.push(
    lyrItem('lyr_stars', '星空閃爍 × 逐句淡入', '星點明暗閃爍的夜空，歌詞一句一句淡入淡出。', 'lyric_stars', 10, '詩篇 121 篇', '我要向山舉目\n我的幫助從何而來\n我的幫助從造天地的耶和華而來',
      ['背景特效「星空」：150 顆圓形星點（半徑 1.2 到 4.2 像素、顏色用文字顏色），位置用固定亂數種子產生且不移動；每顆星的亮度 = 0.12 + 0.88 × |sin(t × 頻率 + 相位)|，頻率 0.6 到 3.0，相位 0 到 2π。'],
      ['歌詞置中；每一句由下往上 0.4 倍字高並淡入（0.7 秒），結束前 0.5 秒往上 0.3 倍字高並淡出。']),
    lyrItem('lyr_karaoke', '流動色塊 × 卡拉OK 逐字變色', '柔和色塊緩慢飄動，歌詞像卡拉OK一樣由左到右變色。', 'lyric_karaoke', 12, '詩篇 23 篇', '耶和華是我的牧者\n我必不至缺乏\n他使我躺臥在青草地上\n領我在可安歇的水邊',
      ['背景特效「流動色塊」：5 個大圓形色塊（顏色：強調色、第二色、白色〔透明度 20%〕、背景色、強調色，其餘透明度 45%），整層套用 BlurFilter（strength 約 90）；位置用正弦與餘弦函式計算，週期為影片長度的整數分之一，可無縫循環。'],
      ['每一句顯示兩層相同文字：底層是文字顏色（透明度 35%），上層是強調色，用 clip-path 從 inset(0 100% 0 0) 補間到 inset(0 0% 0 0)，由左往右掃過，時間約為每句停留時間的 70%，線性（ease none）。', '每一句先淡入（0.5 秒）再開始掃色，結束前 0.45 秒淡出。']),
    lyrItem('lyr_pop', '光斑上升 × 逐字彈出', '大大小小的光斑緩緩上升，歌詞每個字像彈跳一樣跳出來。', 'lyric_bokeh', 14, '詩篇 100 篇', '普天下當向耶和華歡呼\n你們當樂意事奉耶和華\n當來向他歌唱\n當稱謝進入他的門\n當讚美進入他的院',
      ['背景特效「光斑」：30 個圓形光斑（半徑為畫面高度的 2.5% 到 9.5%、透明度 10% 到 26%、每 3 顆有一顆用強調色，其餘用文字顏色），整層套用輕微模糊（BlurFilter strength 5）；每顆由下往上緩慢上升（速度 20 到 50 像素/秒，到頂端後從下方循環），左右用正弦輕微擺動。'],
      ['每一句歌詞每個字都是獨立元素，依序由下方 0.8 倍字高、縮放 0.2、透明的狀態彈出（回彈 back.out(2)，0.5 秒，字與字間隔約 0.06 秒），結束前 0.45 秒整句淡出。']),
    lyrItem('lyr_scroll', '波浪 × 滾動歌詞', '三層波浪起伏，歌詞像歌曲播放器一樣上捲，目前這句放大變色。', 'lyric_scroll', 14, '約翰福音 3:16', '神愛世人\n甚至將他的獨生子賜給他們\n叫一切信他的\n不至滅亡\n反得永生',
      ['背景特效「波浪」：畫面下方三層波浪（高度基準為畫面高度的 68%、75%、82%，振幅 5%、4%、3%，透明度 28%、22%、16%，顏色依序為強調色、第二色、文字顏色）；每層的 y = 基準 + 振幅 × sin(x × 係數 + t × 速度 + 相位)，用多邊形填滿到畫面底部。'],
      ['所有歌詞排成一欄置中，每句行高為字級的 1.9 倍，非目前句透明度 30%。', '每次換句：整欄往上平移一行（0.6 秒，power2.inOut）；目前這句放大到 110%、顏色變成強調色、透明度 100%（0.5 秒），上一句回復原狀。']),
    lyrItem('lyr_rays', '光束 × 大字撞入', '舞台光束緩慢擺動，歌詞用色塊加大字一句一句撞進來。', 'lyric_rays', 14, '以賽亞書 40:31', '但那等候耶和華的\n必重新得力\n他們必如鷹展翅上騰\n奔跑卻不困倦\n行走卻不疲乏',
      ['背景特效「光束」：從畫面上方中央往下放射 8 道三角形光束（長度為畫面高度的 1.6 倍、寬度為長度的 8%，單數用強調色、雙數用文字顏色，透明度 12%），整層套用模糊（BlurFilter strength 14）；每道光束的旋轉角度 = (i − 3.5) × 0.17 + 0.1 × sin(t × 0.45 + i) 弧度。'],
      ['每一句歌詞放在強調色圓角色塊上（白字，字級為一般的 1.1 倍）：色塊由左往右展開（scaleX 0 到 1，0.35 秒，power4.out），文字由放大 1.5 倍、透明縮到正常（0.4 秒）。', '結束前 0.45 秒整塊往左移出畫面並淡出。']),
    lyrItem('lyr_ripple', '水波 × 模糊淡入', '同心圓水波一圈圈擴散，歌詞每個字從模糊變清晰。', 'lyric_ripple', 12, '詩篇 46:10', '你們要休息\n要知道我是神\n我必在列邦中被尊崇\n在遍地上也被尊崇',
      ['背景特效「水波」：5 個同心圓環從畫面中心往外擴散，每圈相位 = ((t ÷ 5 + i ÷ 5) 取小數部分)，半徑 = 相位 × 畫面對角線的一半，描邊寬 5、透明度 = (1 − 相位) × 0.5，單數圈用文字顏色、雙數圈用強調色。'],
      ['每一句歌詞每個字從「透明、模糊 18px、下移 12px」補間到「清楚、不模糊、原位」（0.8 秒，power2.out，字與字間隔約 0.07 秒）。', '結束前 0.6 秒每個字依序變透明並模糊 14px。']),
    {
      id: 'lyr_dual', cat: 'lyric', pixi: true, name: '螢火蟲 × 雙語歌詞', desc: '光點像螢火蟲飄動，中文大字下面帶一行英文，成對出現。', tech: 'PixiJS + GSAP', dur: 10, minDur: 8, folder: 'lyric_firefly', orient: 'landscape',
      fields: [
        { k: 'song', label: '歌名／標題（顯示在上方）', type: 'text', def: '詩篇 23:1-2', max: 20 },
        { k: 'zh', label: '中文歌詞（一行一句）', type: 'area', def: '耶和華是我的牧者，我必不至缺乏\n他使我躺臥在青草地上，領我在可安歇的水邊', rows: 4, hint: lyrHint },
        { k: 'en', label: '英文歌詞（行數跟中文對應）', type: 'area', def: 'The LORD is my shepherd; I shall not want.\nHe maketh me to lie down in green pastures: he leadeth me beside the still waters.', rows: 4 }
      ],
      content: v => [`歌名／標題：${v.song}`, '中文歌詞：', ...v.zh.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x), '英文歌詞（與中文逐句對應）：', ...v.en.split(/\r?\n/).filter(Boolean).slice(0, 8).map(x => '  ' + x)],
      spec: v => { const n = Math.max(1, Math.min(8, v.zh.split(/\r?\n/).filter(Boolean).length)); const slot = Math.max(1.4, (v.dur - 1.6) / n); return ['用 PixiJS 8 製作背景特效（canvas 透明背景，背景色或漸層由頁面底層提供），歌詞用 GSAP 時間軸控制，放在背景上層。', '背景特效「螢火蟲」：42 顆光點，每顆由「白色小圓核心（半徑 3.2）」加「強調色光暈（半徑 16、透明度 30%，整層模糊 BlurFilter strength 8）」組成；位置 = 基準位置 + (sin(t × 頻率X + 相位) × 振幅X, cos(t × 頻率Y + 相位 × 1.3) × 振幅Y)，亮度 = 0.15 + 0.85 × sin(t × 閃爍頻率 + 相位) 的平方；所有參數用固定亂數種子產生。', bgRule, '每一句包含：中文（大字、粗體）、中文下方一條強調色短線（由中間往兩邊展開 0.4 秒）、短線下方的英文（約為中文字級的一半、斜體、透明度 92%）。', '中文先淡入並上移（0.6 秒），0.2 秒後短線展開，0.4 秒後英文淡入；結束前 0.45 秒整組淡出。', `歌詞共 ${n} 句；第 i 句（i 從 0 開始）在 0.8 + i × ${slot.toFixed(2)} 秒開始顯示，每句停留約 ${slot.toFixed(2)} 秒。`, ...lyrAll(v)]; },
      sfx: lyrSfx
    }
  );

  /* ---------- 第五批：效果字（花字）10 款、動態背景再增 10 款 ---------- */
  const fxCommon = v => ['文字每一字必須與上面提供的完全相同。', '文字大小依字數自動縮放，整個效果不超出畫面左右各 8% 的安全邊界。', '字型使用 font-family 設定，粗體 800。'];
  const fxItem = (id, name, desc, folder, dur, text, tech, spec) => ({
    id, cat: 'fx', name, desc, tech, dur, minDur: 4, folder, orient: 'landscape', defBg: '漸層',
    fields: [{ k: 'text', label: '要做成效果字的文字', type: 'text', def: text, max: 12 }],
    content: v => [`文字：${v.text}`], spec: v => [...spec(v), ...fxCommon(v)]
  });
  ITEMS.push(
    fxItem('fx_bounce', '彈跳逐字', '每個字從上方掉下來，像球一樣彈跳落地，單雙字換色。', 'fx_bounce', 6, '哈利路亞', 'GSAP', v => ['每個字是獨立元素，單數字用文字顏色、雙數字用強調色，並帶淡淡陰影。', '每個字由上方（約 1.8 倍字高）掉落，透明度 0 到 1，垂直稍微拉長 1.25 倍，用 GSAP 的 bounce.out 彈跳落地（1 秒），字與字間隔 0.14 秒。', '全部落地後，每個字再輕微上下跳動 3 次（0.25 秒，間隔 0.06 秒）。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_neon', '霓虹燈閃爍', '字像霓虹燈管一樣一個個啟動，帶閃爍，最後穩定發光。', 'fx_neon', 6, '平安喜樂', 'GSAP', v => ['每個字有兩層：底層是暗的文字（文字顏色，透明度 18%），上層是發光層（白字加多層 text-shadow：0 0 6px 文字色、0 0 18px 強調色、0 0 40px 強調色、0 0 80px 強調色）。', '依序啟動，每個字間隔 0.28 秒：發光層快速「開、關、開、半暗、開」的閃爍（約 0.3 秒），最後保持亮著。', '全部亮起後，發光層透明度在 100% 與 75% 之間輕微呼吸 5 次（0.35 秒）。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_shine', '流光掃過', '漸層金屬色的字，一道亮光由右往左掃過，掃兩次。', 'fx_shine', 6, '恩典夠用', 'GSAP', v => ['文字用 CSS 漸層填色：linear-gradient(100deg, 強調色 0%, 文字色 32%, 白色 50%, 文字色 68%, 強調色 100%)，background-size 設為 300% 寬，並用 background-clip: text 讓漸層只出現在字裡。', '先由小放大淡入（縮放 0.85 到 1，0.6 秒，輕微回彈）。', '接著把 background-position 由 100% 補間到 0%（2 秒，power1.inOut），形成亮光由右往左掃過；停留 1 秒後再掃一次。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_extrude', '立體擠壓字', '字彈出來後，下方長出一層層的立體厚度，輕輕搖擺。', 'fx_extrude', 6, '凡事感恩', 'GSAP', v => ['立體厚度用多層 text-shadow 疊出：第 k 層是「k px k px 0 強調色」，k 從 1 到最大厚度（約為字高的 14%，最大 22px），最後再加一層柔和的深色陰影。', '字先由縮放 0.5、傾斜 −6 度、透明，用 back.out(1.8) 彈到正常（0.7 秒）。', '彈出的同時，厚度層數由 0 增加到最大（0.9 秒，先快後慢），用一個數值每格重新計算 text-shadow。', '之後輕微左右搖擺（旋轉 0 到 2 度、縮放 1 到 1.04，0.8 秒來回 3 次）。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_stroke', '描線畫出再填色', '先用線條把字的輪廓畫出來，再填滿顏色。', 'fx_stroke', 6, '榮耀歸主', 'SVG + GSAP', v => ['用 SVG text 顯示文字，字型粗體 800，字級依字數縮放，置中。', '一開始只有描邊（強調色，線寬為字級的 3.5%，圓角接合），沒有填色：stroke-dasharray 設為 1600、stroke-dashoffset 設為 1600。', '用 GSAP 把 stroke-dashoffset 由 1600 補間到 0（2.2 秒，power1.inOut），看起來像一筆一筆畫出輪廓。', '畫到接近完成時，fill-opacity 由 0 到 1（填入文字顏色，0.7 秒），描邊透明度降到 35%。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_flip', '翻轉入場', '每個字像翻牌一樣由下往上翻出來，最後再轉一圈。', 'fx_flip', 6, '信望愛', 'GSAP', v => ['每個字是獨立元素，單數字文字顏色、雙數字強調色，容器設 perspective: 800px。', '每個字由 rotationX −100 度、透明、下移 0.3 倍字高，用 back.out(1.7) 翻到正常（0.8 秒），以底部為轉軸，間隔 0.13 秒。', '全部翻好後，每個字依序沿 Y 軸轉一圈（rotationY 0 到 360 度，0.9 秒，間隔 0.07 秒）。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_assemble', '碎字聚合', '每個字從畫面各處飛來、旋轉縮放，最後拼成完整的字。', 'fx_assemble', 6, '感恩聚會', 'GSAP', v => ['每個字是獨立元素，起始位置用「固定種子的亂數」決定（種子固定，每次渲染結果相同）：水平偏移 ±45% 畫面寬、垂直偏移 ±45% 畫面高、旋轉 ±360 度、縮放 0.2 到 2.4 倍、透明。', '全部用 power3.out 飛到定位（1.3 秒），間隔 0.08 秒。', '全部到位後，每個字依序輕輕放大再縮回（1.12 倍，0.2 秒）。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_wave', '波浪字', '字像水波一樣，一個接一個上下起伏並變色。', 'fx_wave', 7, '喜樂泉源', 'GSAP', v => ['每個字是獨立元素，先依序由下方 0.5 倍字高淡入（0.5 秒，間隔 0.08 秒）。', '接著每個字上下起伏（y 到 −0.28 倍字高，並由文字色變成強調色，0.45 秒，sine.inOut，來回 8 次），字與字間隔 0.09 秒，形成波浪往右傳遞。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_split', '雙色切割字', '字被切成上下兩半，從左右兩側滑入拼合，中間閃過一道亮線。', 'fx_split', 6, '新的開始', 'GSAP', v => ['同一行文字複製兩份，疊在一起：上半份用 clip-path: inset(0 0 50% 0)（文字色），下半份用 clip-path: inset(50% 0 0 0)（強調色）。', '上半份由左側（−60% 畫面寬）、下半份由右側（+60% 畫面寬）滑入並淡入，power4.out（0.9 秒）。', '拼合後，文字正中間的橫線由中間往兩邊展開（白色、帶強調色光暈，0.3 秒）再淡出（0.4 秒）。', '最後上下兩半各輕微位移 0.06 倍字高，來回 3 次。', '結束前 0.5 秒整體淡出。']),
    fxItem('fx_glitch', '故障 Glitch 字', '字像訊號不良一樣閃爍，紅藍色偏移與切片錯位。', 'fx_glitch', 6, '重新得力', 'GSAP', v => ['同一行文字複製三份疊在一起：底層（文字色）、紅色層（#FF2D55，mix-blend-mode: screen）、青色層（#00E5FF，mix-blend-mode: screen），紅青兩層平常透明度 0。', '開場先讓底層快速閃爍幾次（透明度 100%、20% 交替，約 0.45 秒）。', '在第 0.9、1.9、2.6、3.6 秒各發生一次「故障」（約 0.14 秒）：紅層右移、青層左移（約 6% 字高），並用 clip-path 切出不同高度的橫條，底層也輕微左右抖動；之後恢復。', '亂數與位移都用固定數值，每次渲染結果相同。', '結束前 0.5 秒整體淡出。'])
  );
  const bgOpts = (...f) => f;
  const bgItem = (id, name, desc, folder, fields, spec) => ({
    id, cat: 'bg', pixi: true, noClear: true, noSfx: true, name, desc, tech: 'PixiJS', dur: 10, minDur: 4, folder, orient: 'landscape',
    fields, content: v => fields.length ? fields.map(f => `${f.label}：${v[f.k]}`) : ['（純背景，畫面上不放任何文字）'], spec: v => ['用 PixiJS 8 製作背景（canvas 透明背景，背景色或漸層由頁面底層提供）；畫面上不放任何文字。', ...spec(v), bgRule]
  });
  const cnt = (label, def, min, max) => ({ k: 'count', label, type: 'num', def, min, max });
  ITEMS.push(
    bgItem('bg_stars', '星空閃爍背景', '夜空裡的星點明暗閃爍。', 'bg_stars', [cnt('星點數量', 150, 20, 400)], v => [`${v.count} 顆圓形星點（半徑 1.2 到 4.2 像素、顏色用文字顏色），位置用固定亂數種子產生且不移動；每顆星的亮度 = 0.12 + 0.88 × |sin(t × 頻率 + 相位)|，頻率 0.6 到 3.0，相位 0 到 2π。`]),
    bgItem('bg_bokeh', '光斑上升背景', '大大小小的圓形光斑緩緩上升。', 'bg_bokeh', [], v => ['30 個圓形光斑（半徑為畫面高度的 2.5% 到 9.5%、透明度 10% 到 26%、每 3 顆有一顆用強調色，其餘用文字顏色），整層套用輕微模糊（BlurFilter strength 5）。', '每顆由下往上緩慢上升（速度 20 到 50 像素/秒，到頂端後從下方循環），左右用正弦輕微擺動。']),
    bgItem('bg_waves', '波浪背景', '畫面下方三層波浪緩緩起伏。', 'bg_waves', [], v => ['畫面下方三層波浪（高度基準為畫面高度的 68%、75%、82%，振幅 5%、4%、3%，透明度 28%、22%、16%，顏色依序為強調色、第二色、文字顏色）。', '每層的 y = 基準 + 振幅 × sin(x × 係數 + t × 速度 + 相位)，用多邊形填滿到畫面底部。']),
    bgItem('bg_rays', '舞台光束背景', '從上方射下的光束緩慢擺動。', 'bg_rays', [], v => ['從畫面上方中央往下放射 8 道三角形光束（長度為畫面高度的 1.6 倍、寬度為長度的 8%，單數用強調色、雙數用文字顏色，透明度 12%），整層套用模糊（BlurFilter strength 14）。', '每道光束的旋轉角度 = (i − 3.5) × 0.17 + 0.1 × sin(t × 0.45 + i) 弧度。']),
    bgItem('bg_ripple', '水波背景', '同心圓環從中心一圈圈擴散。', 'bg_ripple', [], v => ['5 個同心圓環從畫面中心往外擴散，每圈相位 = ((t ÷ 5 + i ÷ 5) 取小數部分)，半徑 = 相位 × 畫面對角線的一半，描邊寬 5、透明度 = (1 − 相位) × 0.5，單數圈用文字顏色、雙數圈用強調色。']),
    bgItem('bg_fireflies', '螢火蟲背景', '光點像螢火蟲在空中漂浮、明滅。', 'bg_fireflies', [cnt('光點數量', 42, 10, 120)], v => [`${v.count} 顆光點，每顆由「白色小圓核心（半徑 3.2）」加「強調色光暈（半徑 16、透明度 30%，整層模糊 BlurFilter strength 8）」組成。`, '位置 = 基準位置 + (sin(t × 頻率X + 相位) × 振幅X, cos(t × 頻率Y + 相位 × 1.3) × 振幅Y)，亮度 = 0.15 + 0.85 × sin(t × 閃爍頻率 + 相位) 的平方；所有參數用固定亂數種子產生。']),
    bgItem('bg_aurora', '極光背景', '三條柔和的光帶像極光一樣流動。', 'bg_aurora', [], v => ['3 條光帶（顏色：強調色、第二色、文字顏色，透明度 32%、28%、20%），整層套用模糊（BlurFilter strength 26）。', '每條光帶用多邊形畫出：上緣 y = 畫面高度 × (0.28 + 0.12 × 序號) + sin(x × 0.0028 + t × (0.5 + 序號 × 0.2) + 序號 × 1.3) × 畫面高度的 9%；下緣 = 上緣 + 畫面高度的 16% 到 22%（再加一個較慢的正弦起伏）。']),
    bgItem('bg_meteors', '流星雨背景', '星空中不時劃過一道道流星。', 'bg_meteors', [cnt('流星數量', 16, 4, 40)], v => ['背景先畫 90 顆靜止小星點（固定亂數種子，透明度 20% 到 70%）。', `${v.count} 顆流星，沿著由右上往左下的斜線（約 19 度，角度固定）移動；每顆有自己的週期（3 到 6 秒）、速度與起始偏移；位置由 t 決定：進度 = ((t + 偏移) ÷ 週期) 取小數部分。`, '每顆流星是一條帶尾巴的線（線寬 2.6、圓頭，尾長約畫面高度的 20% 到 35%，2/3 用文字色、1/3 用強調色），頭端有一顆白色小圓點；透明度 = sin(π × 進度)，所以出現與消失都是漸變。']),
    bgItem('bg_dotgrid', '點陣波動背景', '整片圓點陣列，像水波一樣由中心往外起伏。', 'bg_dotgrid', [cnt('橫向點數', 30, 8, 60)], v => [`畫面排滿圓點，橫向 ${v.count} 排、間距 = 畫面寬 ÷ ${v.count}，圓點半徑為間距的 22%；每 7 顆有一顆用強調色，其餘用文字顏色。`, '每顆圓點的起伏值 w = sin(距畫面中心的距離 × 0.012 − t × 2.2) × 0.5 + 0.5；縮放 = 0.25 + w × 1.1，透明度 = 0.15 + w × 0.7，形成由中心往外擴散的波。']),
    bgItem('bg_polygon', '旋轉幾何背景', '多層六邊形輪廓往相反方向緩慢旋轉。', 'bg_polygon', [], v => ['以畫面中心為圓心，畫 8 個同心六邊形輪廓（只描邊，線寬 5）；第 i 個半徑 = 畫面短邊的 52% × (1 − 0.11 × i)，透明度 = 0.75 − 0.05 × i，單數用文字色、雙數用強調色。', '每個六邊形的旋轉角度 = t × 0.25 × (1 + 0.05 × i) × (單數為 −1、雙數為 +1) + 0.2 × i 弧度，所以相鄰兩層往相反方向轉。'])
  );

  ITEMS.forEach(it => { it.all = [...common(it), ...it.fields, ...(it.adv || []), ...advCommon(it)]; });

  /* ---------- 提示詞組合 ---------- */
  const TOOLS = {
    claude: { name: 'Claude Code', head: ['你現在在 Claude Code 裡，可以直接建立檔案與執行指令。請依下面的步驟一步一步做，每完成一個階段用一兩句話回報進度。'] },
    codex: { name: 'Codex', head: ['你現在在 Codex CLI 裡。請先確認目前資料夾可以寫入檔案；較長的指令請先寫成腳本檔再執行；所有路徑保持簡短（完整路徑不超過 200 字元）。請依下面的步驟一步一步做，每完成一個階段用一兩句話回報進度。'] }
  };
  function dims(v) { return /直式/.test(v.orient) ? [1080, 1920] : [1920, 1080]; }
  function build(it, v, tool) {
    const [W, H] = dims(v), clear = v.bg === '透明', ext = clear ? 'mov' : 'mp4', name = (v.folder || it.folder);
    const bgTxt = v.bg === '漸層' ? `漸層背景，由 ${v.c1} 到 ${v.c2}，方向 135 度（左上到右下）` : v.bg === '純色' ? `純色背景 ${v.c1}` : '透明背景（畫面中沒有內容的地方，每個像素都要是完全透明）';
    const L = [];
    L.push(...TOOLS[tool].head, '');
    L.push('【第 0 步：沙盒資料夾】');
    L.push('1. 找出系統的「桌面」資料夾（不要自己猜路徑，桌面可能在 OneDrive 底下；Windows 可用 [Environment]::GetFolderPath(\'Desktop\') 查詢）。');
    L.push('2. 如果桌面上沒有名為「沙盒」的資料夾就建立；已經有就直接使用。不要清空它，也不要刪除、搬移或修改裡面任何東西（那裡面可能有別人的練習）。');
    L.push(`3. 在「沙盒」裡建立一個新的子資料夾，名稱是「${name}_月日_時分」（例如 ${name}_1105_1430）；如果同名已存在就在後面加 _2、_3。這次所有的程式、逐格圖片與成品都只放在這個子資料夾裡。`);
    L.push('4. 之後所有指令都在這個子資料夾裡執行。');
    L.push('');
    L.push('【目標】');
    L.push(`做一支「${it.name}」動態影片：${W}×${H}、30 fps、${v.dur} 秒。只用程式畫，不用任何圖片。`);
    L.push('');
    L.push('【背景與顏色】');
    L.push(`- ${bgTxt}`);
    L.push(`- 文字顏色 ${v.tc}，強調色 ${v.ac}。`);
    L.push(`- 字型：font-family 'LINE Seed TW','Microsoft JhengHei',sans-serif。`);
    L.push('');
    L.push('【內容（逐字照用，不要改寫、不要增減、不要自行補充）】');
    it.content(v).forEach(x => L.push(x));
    L.push('');
    L.push('【動畫規格】');
    it.spec(v).forEach((x, i) => L.push(`${i + 1}. ${x}`));
    L.push('');
    L.push('【技術限制】');
    L.push(`- 只能使用 SVG、GSAP、PixiJS、D3（這次主要用：${it.tech}）。`);
    L.push('- 禁止使用任何圖片檔（PNG、JPG、照片、圖庫）、外部網路圖片，也不要呼叫任何生圖功能。圖形、圖示、頭像、背景一律用程式產生。');
    L.push('- 函式庫用 npm 安裝在這個子資料夾（gsap、pixi.js、d3 需要哪個裝哪個），不要從網路 CDN 載入。');
    L.push('- 整支動畫必須由「單一時間值」驅動：用一個 GSAP timeline（paused）統一控制，並提供 window.seek(t) 讓程式可以跳到任意時間；不可依賴即時播放。');
    const sfxOn = !it.noSfx && /^開/.test(v.sfx || '');
    if (sfxOn) {
      L.push('');
      L.push('【電子合成音效（進場與出場都要有）】');
      L.push('- 所有音效都用程式合成（Python 的 numpy 寫成 WAV，或 Node 的 OfflineAudioContext），不使用任何音效檔，也不下載音效。');
      L.push('- 音效種類：');
      L.push('  · 「咻」（進場）：白噪音通過帶通濾波器，中心頻率 400 Hz 掃到 2600 Hz，長 0.26 秒，音量先快後慢。');
      L.push('  · 「向下咻」（出場）：同上，但頻率 2200 Hz 掃到 300 Hz，長 0.3 秒。');
      L.push('  · 「啵」（元素彈出）：正弦波 520 Hz 滑到 920 Hz，長 0.11 秒，快速衰減。');
      L.push('  · 「喀」（點擊）：1300 Hz 方波加一點高頻噪音，長 0.035 秒。');
      L.push('  · 「滴」（打字、數字跳動）：三角波約 1700 Hz（每次隨機 ±6%），長 0.03 秒。');
      L.push('  · 「描線」：三角波 600 Hz 滑到 1250 Hz，長 0.09 秒。');
      L.push('  · 「叮」（完成）：880 Hz 與 1320 Hz 兩個正弦波疊加，長 0.5 秒，緩慢衰減。');
      L.push('- 什麼時候播哪個音效：');
      (it.sfx || ['每個元素開始進場（淡入、滑入、彈出）：「咻」或「啵」，同一時間點附近的多個元素只播一次', '描線動畫開始：「描線」', '文字逐字出現：每個字「滴」（太密時每 2 到 3 個字一次）', '數字跳動開始：「滴」一次', '最後整體淡出：「向下咻」']).forEach(x => L.push('  · ' + x));
      L.push('- 事件時間不要手算：動畫 timeline 建好之後，寫程式讀出每個動畫的開始時間，輸出 events.json（每筆 {t: 秒, type: 音效名稱}），再由音效腳本依 events.json 把音效放到對應時間，混成 sfx.wav（48 kHz、立體聲、長度與影片相同、整體峰值約 −12 dBFS，不可爆音）。');
    }
    const aIn = sfxOn ? ' -i sfx.wav' : '', aMp4 = sfxOn ? ' -c:a aac -b:a 192k -shortest' : '', aMov = sfxOn ? ' -c:a pcm_s16le -shortest' : '';
    L.push('');
    L.push('【輸出】');
    L.push(`1. 寫一支渲染腳本（Playwright 或 Puppeteer）：用 ${W}×${H} 視窗開啟網頁，從第 0 格到第 ${Math.round(v.dur * 30) - 1} 格，每格呼叫 seek(i/30) 後截圖，存成 PNG 序列（frames/00000.png 起）。`);
    L.push('2. 啟動無頭瀏覽器時加上 --use-angle=d3d11 --force_high_performance_gpu --ignore-gpu-blocklist，使用顯示卡渲染；不要使用 swiftshader。');
    if (clear) {
      L.push('3. 截圖時使用透明背景（網頁 html、body 背景設為 transparent，截圖參數 omitBackground: true）。');
      L.push(`4. 用 ffmpeg 合成透明影片：ffmpeg -framerate 30 -i frames/%05d.png${aIn} -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le${aMov} ${name}.mov`);
      L.push('   註：透明影片沒有顯示卡編碼器可用，這一步只能用 CPU，會比較慢，請先告訴我再執行。');
    } else {
      L.push('3. 用 ffmpeg 合成：ffmpeg -framerate 30 -i frames/%05d.png' + aIn + ' -c:v h264_nvenc -preset p5 -rc vbr -cq 15 -b:v 0 -pix_fmt yuv420p' + aMp4 + ' ' + name + '.mp4');
      L.push('   如果 h264_nvenc 失敗（例如沒有 NVIDIA 顯示卡），請停下來告訴我原因並詢問，不要自己改用 CPU 編碼。');
    }
    L.push('5. 找不到 ffmpeg 或其他工具時，告訴我怎麼安裝，不要自行下載來路不明的檔案。');
    L.push('');
    L.push('【驗收】');
    L.push('1. 渲染完成後，抽第 25%、50%、90% 時間點的三格圖片，打開來看：文字沒有被切掉、沒有超出畫面、內容與上面提供的完全一致。');
    if (sfxOn) L.push('1b. 用 ffprobe 確認成品有音訊軌，長度與影片一致，且音效時間與動畫對得上（進場、點擊、出場都有聲音）。');
    if (clear) L.push('2. 檢查畫面四個角落的像素，確認 alpha 是 0（真的透明），而且影片裡沒有黑底或白底。');
    L.push(`${clear ? 3 : 2}. 回報：子資料夾的完整路徑、成品檔名（${name}.${ext}）、檔案大小與實際長度。`);
    L.push(`${clear ? 4 : 3}. 不要刪除任何檔案；逐格圖片 frames 資料夾保留，由我自己決定要不要刪。`);
    return L.join('\n');
  }

  /* ---------- 狀態 ---------- */
  const saved = store.get('ptl_v2', {});
  const state = { cat: saved.cat || 'all', id: saved.id || null, tool: saved.tool || 'claude', vals: saved.vals || {} };
  const persist = () => store.set('ptl_v2', { cat: state.cat, id: state.id, tool: state.tool, vals: state.vals });
  const itemById = id => ITEMS.find(i => i.id === id);
  function valsOf(it) { const sv = state.vals[it.id] || {}; const v = {}; it.all.forEach(f => { v[f.k] = sv[f.k] != null ? sv[f.k] : f.def; }); return v; }

  /* ---------- 預覽 ---------- */
  function mountPreview(box, it, v, opts) {
    opts = opts || {};
    const [W, H] = dims(v);
    box.innerHTML = '';
    const outer = el('div', 'pv-outer');
    const stage = el('div', 'pv-stage' + (v.bg === '透明' ? ' clear' : ''));
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    stage.style.background = v.bg === '漸層' ? `linear-gradient(135deg,${v.c1},${v.c2})` : v.bg === '純色' ? v.c1 : '';
    outer.appendChild(stage); box.appendChild(outer);
    const root = el('div', 'pv-root'); root.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden`;
    stage.appendChild(root);
    let api = null;
    const fit = () => { const bw = box.clientWidth, bh = box.clientHeight; if (!bw || !bh) return; const k = Math.min(bw / W, bh / H); stage.style.transform = `translate(-50%,-50%) scale(${k})`; };
    fit();
    try { api = window.PDEMO(it.id, root, v, W, H, opts); } catch (e) { console.error(e); root.textContent = '預覽失敗：' + e.message; }
    const ro = new ResizeObserver(fit); ro.observe(box);
    return { api, destroy() { ro.disconnect(); try { api && api.destroy(); } catch (e) { } box.innerHTML = ''; }, fit };
  }

  /* ---------- 卡片區 ---------- */
  const catsEl = $('#cats'), gridEl = $('#cardgrid');
  const cardPv = new Map();
  function renderCats() {
    catsEl.innerHTML = '';
    CATS.forEach(c => {
      const b = el('button', 'cat' + (state.cat === c.id ? ' on' : ''), `${esc(c.name)} <small>${(c.id === 'all' ? ITEMS : ITEMS.filter(i => i.cat === c.id)).length}</small>`);
      b.onclick = () => { state.cat = c.id; persist(); renderCats(); renderCards(); };
      catsEl.appendChild(b);
    });
  }
  function clearCardPv() { cardPv.forEach(p => p.destroy()); cardPv.clear(); }
  function renderCards() {
    clearCardPv(); gridEl.innerHTML = '';
    ITEMS.filter(i => state.cat === 'all' || i.cat === state.cat).forEach(it => {
      const card = el('button', 'card' + (state.id === it.id ? ' on' : ''));
      card.type = 'button'; card.dataset.id = it.id; card.title = it.desc;
      const pv = el('div', 'card-pv');
      const info = el('div', 'card-info', `<b>${esc(it.name)}</b><span>${esc(it.desc)}</span><i>${esc(it.tech)}</i>`);
      card.append(pv, info);
      const isPixi = it.cat === 'bg' || !!it.pixi;
      let p = null;
      const build = () => { if (p) return; p = mountPreview(pv, it, valsOf(it)); cardPv.set(it.id, p); if (p.api) p.api.poster(); };
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!isPixi) build(); io.disconnect(); } }, { rootMargin: '120px' }); io.observe(card);
      const enter = () => { build(); p && p.api && p.api.play(); card.classList.add('hot'); };
      const leave = () => { if (isPixi) { if (p) { p.destroy(); cardPv.delete(it.id); p = null; } } else { p && p.api && p.api.poster(); } card.classList.remove('hot'); };
      card.addEventListener('mouseenter', enter); card.addEventListener('mouseleave', leave);
      card.addEventListener('focus', enter); card.addEventListener('blur', leave);
      card.addEventListener('touchstart', enter, { passive: true });
      card.onclick = () => { selectItem(it.id, true); };
      gridEl.appendChild(card);
    });
  }

  /* ---------- 編輯區 ---------- */
  const edEl = $('#editor'), fieldsEl = $('#fields'), advEl = $('#advfields'), pvBox = $('#pvbox'), promptEl = $('#promptText'), edTitle = $('#edTitle'), outInfo = $('#outInfo'), advWrap = $('#advWrap');
  let pv = null, deb = null, curItem = null;
  function selectItem(id, scroll) {
    state.id = id; const it = itemById(id); curItem = it;
    persist(); renderCats();
    gridEl.querySelectorAll('.card').forEach(c => c.classList.toggle('on', c.dataset.id === id));
    edEl.hidden = false; edTitle.textContent = it.name;
    renderFields(it); refresh(true);
    if (scroll && window.innerWidth <= 1000) edEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function fieldRow(it, f, v) {
    const row = el('div', 'fld'); row.dataset.k = f.k;
    const lab = el('label', null, esc(f.label)); row.appendChild(lab);
    let inp;
    if (f.type === 'area') { inp = el('textarea'); inp.rows = f.rows || 4; inp.value = v[f.k]; }
    else if (f.type === 'select') { inp = el('select'); f.opts.forEach(o => { const op = el('option', null, esc(o)); op.value = o; inp.appendChild(op); }); inp.value = v[f.k]; }
    else if (f.type === 'color') { inp = el('input'); inp.type = 'color'; inp.value = v[f.k]; }
    else if (f.type === 'num') { inp = el('input'); inp.type = 'number'; inp.min = f.min; inp.max = f.max; inp.value = v[f.k]; }
    else { inp = el('input'); inp.type = 'text'; inp.value = v[f.k]; if (f.max) inp.maxLength = f.max; }
    inp.id = 'f_' + f.k; lab.htmlFor = inp.id;
    row.appendChild(inp);
    const msg = el('div', 'fmsg'); row.appendChild(msg);
    if (f.hint) row.appendChild(el('div', 'fhint', esc(f.hint)));
    const rst = el('button', 'frst', '還原'); rst.type = 'button'; rst.title = '還原成預設'; row.appendChild(rst);
    const upd = () => {
      const val = f.type === 'num' ? (inp.value === '' ? '' : Number(inp.value)) : inp.value;
      const sv = state.vals[it.id] = state.vals[it.id] || {}; sv[f.k] = val; persist();
      row.classList.toggle('chg', String(val) !== String(f.def));
      scheduleRefresh();
    };
    inp.addEventListener('input', upd); inp.addEventListener('change', upd);
    rst.onclick = () => { inp.value = f.def; upd(); };
    row.classList.toggle('chg', String(v[f.k]) !== String(f.def));
    return row;
  }
  function renderFields(it) {
    const v = valsOf(it);
    fieldsEl.innerHTML = ''; advEl.innerHTML = '';
    const main = it.all.filter(f => !f.adv), adv = it.all.filter(f => f.adv);
    const colorKeys = ['c1', 'c2'];
    const own = main.filter(f => !['bg', 'c1', 'c2'].includes(f.k));
    own.forEach(f => fieldsEl.appendChild(fieldRow(it, f, v)));
    const g = el('div', 'fgroup');
    ['bg', 'c1', 'c2'].forEach(k => { const f = main.find(x => x.k === k); if (f) g.appendChild(fieldRow(it, f, v)); });
    fieldsEl.appendChild(g);
    const ga = el('div', 'fgroup');
    adv.forEach(f => (f.type === 'area' ? advEl : ga).appendChild(fieldRow(it, f, v)));
    advEl.appendChild(ga);
  }
  function applyShowIf(it, v) {
    it.all.forEach(f => { const row = document.querySelector(`.fld[data-k="${f.k}"]`); if (row && f.showIf) row.hidden = !f.showIf(v); });
  }
  function validate(it, v) {
    let ok = true;
    it.all.forEach(f => {
      const row = document.querySelector(`.fld[data-k="${f.k}"]`); if (!row) return;
      let m = '';
      if (f.check) m = f.check(String(v[f.k]));
      if (f.pattern && !f.pattern.test(String(v[f.k]))) m = f.err;
      if (f.type === 'num' && (v[f.k] === '' || v[f.k] < f.min || v[f.k] > f.max)) m = `請輸入 ${f.min} 到 ${f.max} 之間的數字`;
      if (f.type === 'text' && f.k !== 'folder' && !String(v[f.k]).trim() && f.k !== 'sub' && f.k !== 'label' && f.k !== 'source') m = m || '這格不能空白';
      const box = row.querySelector('.fmsg'); box.textContent = m; row.classList.toggle('bad', !!m && /不對|請|只能|不能|至少/.test(m));
      if (m && /不對|請|只能|不能|至少|要用/.test(m)) ok = false;
    });
    return ok;
  }
  function scheduleRefresh() { clearTimeout(deb); deb = setTimeout(() => refresh(false), 250); }
  function safeVals(it) {
    const v = valsOf(it);
    it.all.forEach(f => { if (f.type === 'num' && (v[f.k] === '' || isNaN(v[f.k]))) v[f.k] = f.def; if (f.type === 'num') v[f.k] = Math.max(f.min, Math.min(f.max, v[f.k])); });
    return v;
  }
  function refresh(first) {
    const it = curItem; if (!it) return;
    const raw = valsOf(it); applyShowIf(it, raw); const ok = validate(it, raw);
    const v = safeVals(it);
    const clear = v.bg === '透明';
    outInfo.innerHTML = clear ? '輸出格式：<b>MOV</b>（透明背景，ProRes 4444）' : '輸出格式：<b>MP4</b>（H.264）';
    promptEl.value = build(it, v, state.tool);
    $('#copyBtn').disabled = !ok;
    $('#copyWarn').textContent = ok ? '' : '上面有欄位需要修正，修好才能複製。';
    if (pv) pv.destroy();
    pv = mountPreview(pvBox, it, v, { sound: true });
    const sb = $('#sfxBtn'); sb.hidden = !!it.noSfx || !/^開/.test(String(v.sfx || '')); if (pv.api) pv.api.play();
  }

  /* ---------- 工具切換與複製 ---------- */
  function setTool(t) { state.tool = t; persist(); document.querySelectorAll('.tool button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); if (curItem) refresh(false); }
  document.querySelectorAll('.tool button').forEach(b => b.onclick = () => setTool(b.dataset.t));
  $('#copyBtn').onclick = async () => {
    const txt = promptEl.value, btn = $('#copyBtn');
    try { await navigator.clipboard.writeText(txt); } catch (e) { promptEl.select(); document.execCommand('copy'); }
    btn.classList.add('ok'); const old = btn.innerHTML; btn.innerHTML = '已複製 ✓'; setTimeout(() => { btn.classList.remove('ok'); btn.innerHTML = old; }, 1800);
    $('#copyNote').hidden = false;
  };
  $('#sfxBtn').onclick = () => { const on = !window.PSFX.on; window.PSFX.set(on); $('#sfxBtn').textContent = on ? '🔊 音效開' : '🔇 試聽音效'; if (on && pv && pv.api) pv.api.play(); };
  $('#replay').onclick = () => pv && pv.api && pv.api.play();
  $('#resetAll').onclick = () => { if (!curItem) return; state.vals[curItem.id] = {}; persist(); renderFields(curItem); refresh(false); };
  $('#tipClose').onclick = () => { $('#tip').hidden = true; store.set('ptl_tip', 1); };
  if (store.get('ptl_tip', 0)) $('#tip').hidden = true;

  /* 啟動 */
  renderCats(); renderCards(); setTool(state.tool);
  selectItem(state.id && itemById(state.id) ? state.id : ITEMS[0].id, false);
})();
