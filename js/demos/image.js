/* ===== AI 生圖 × 動態：用已生成的去背 PNG、WebP 循環、逐格姿勢、綠幕效果字做動畫 ===== */
(() => {
  const IP = window.IMG_PROMPTS || {};
  const HOSTS = {
    kou: '國度視野 好消息會客室', pawson: '大衛鮑森講座', doctor: '愛＋好醫生', kao: '轉轉發現愛', joyce: '豐盛人生', rick: '奔向標竿',
    joel: '生命的贏家', zhenqing: '真情部落格', gx_a: '共享觀點', gx_b: '共享觀點', tony: 'AI輕鬆學', pearl: '小珍珠與阿達叔叔', ada: '小珍珠與阿達叔叔',
  };
  const SHORT = { kou: '好消息會客室', pearl: '小珍珠', ada: '阿達叔叔', gx_a: '共享觀點', gx_b: '共享觀點' };
  const hostOpts =Object.entries(HOSTS).map(([k, v]) => `${k}｜${v}`);
  const hostKey = v => String(v).split('｜')[0];
  const STILL = k => `assets/hosts/still/${k}.png`;
  const CUT = n => `assets/cut/${n}.png`;

  /* 綠幕去背濾鏡（YCbCr 綠色程度＋去溢色），uAmt 0＝原圖、1＝完全去背 */
  const KEY = `in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform float uAmt;
void main(){
  vec4 c = texture(uTexture, vTextureCoord);
  vec3 rgb = c.a > 0.0 ? c.rgb / c.a : c.rgb;
  float g = rgb.g - max(rgb.r, rgb.b);
  float a = 1.0 - smoothstep(0.10, 0.32, g);
  vec3 col = rgb; col.g = min(col.g, max(col.r, col.b) * 1.04);
  float fa = mix(1.0, a, uAmt);
  vec3 o = mix(rgb, col, uAmt);
  finalColor = vec4(o * fa * c.a, fa * c.a);
}`;
  /* 白色貼紙描邊：把圖複製 12 份偏移後轉成白色剪影墊在後面 */
  function sticker(h, url, size, edge = 8) {
    const c = new PIXI.Container();
    const back = new PIXI.Container(); c.addChild(back);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, s = h.img(url, { h: size });
      s.x = Math.cos(a) * edge; s.y = Math.sin(a) * edge; back.addChild(s);
    }
    const white = new PIXI.ColorMatrixFilter();
    white.matrix = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0];
    back.filters = [white];
    const sh = h.img(url, { h: size }); sh.tint = 0x000000; sh.alpha = .25; sh.x = 6; sh.y = 10;
    c.addChildAt(sh, 0);
    c.addChild(h.img(url, { h: size }));
    return c;
  }
  /* 對話框 */
  function bubble(h, w, hh, color = 0xFFFFFF, tail = 'left') {
    const g = new PIXI.Graphics();
    g.roundRect(-w / 2, -hh / 2, w, hh, 36).fill(color);
    if (tail === 'left') g.poly([-w / 2 + 40, hh / 2 - 50, -w / 2 - 50, hh / 2 + 10, -w / 2 + 90, hh / 2 - 8]).fill(color);
    return g;
  }

  /* ---------------------------------------------------------------- */
  MG.add({ vc: true,
    id: 'host-loop', cat: 'image', title: '角色循環動畫＋姓名標', sub: 'AI 生成的節目角色轉成透明 WebP 循環，配上姓名標進場。',
    use: '節目開場介紹主持人、社群短片、節目宣傳。角色為依節目風格繪製的示意插畫。', fit: '13 個節目都有對應角色', dur: 4.5, bg: 'bg_talk',
    tags: ['透明 WebP 循環', 'ImageDecoder 解碼', '姓名標'],
    fields: [
      { k: 'host', label: '角色（節目）', type: 'select', options: hostOpts, v: hostOpts[0] },
      { k: 'name', label: '姓名標文字', v: '節目主持人' },
    ],
    anims: f => [`assets/hosts/${hostKey(f.host)}_loop.webp`],
    prompt: `1. 角色素材：透明底 WebP 循環動畫（20fps、約 3.6 秒一圈），在 PixiJS 用 ImageDecoder 逐格解碼成貼圖，依時間 t 換格。
2. 0–0.6 秒：角色從畫面下方升起（back.out），腳下有一個柔和的橢圓陰影跟著放大。
3. 0.5 秒：角色旁姓名標從左滑入：主色色塊放姓名、下方白色條放節目名稱。
4. 待機：角色持續播放循環動作；姓名標右端強調色小方塊每 2 秒閃一下。
5. 角色高度約畫面 70%，站在畫面左側三分之一處，避開右側的節目側標。`,
    imagePrompt: `【角色素材表】（以「國度視野 好消息會客室」為例，換角色只要改 Character 與 Poses）
${IP.kou || ''}

【轉成循環動畫】素材表去背切割後，把相鄰姿勢用 AI 補間或手動排成 72 格，輸出透明 WebP（20fps、loop=0）。`,
    build(s, f, t, tl, h) {
      const k = hostKey(f.host);
      const shadow = new PIXI.Graphics().ellipse(0, 0, 170, 30).fill({ color: 0x000000, alpha: .28 });
      shadow.x = 560; shadow.y = 1010; s.addChild(shadow);
      const who = h.anim(`assets/hosts/${k}_loop.webp`, { h: 760 }); who.x = 560; who.y = 1010; s.addChild(who);
      tl.fromTo(who, { y: 1500 }, { y: 1010, duration: .7, ease: 'back.out(1.3)' }, 0);
      tl.fromTo(shadow, { sc: 0 }, { sc: 1, duration: .6 }, .15);
      const lt = new PIXI.Container(); lt.x = 900; lt.y = 760; s.addChild(lt);
      const nm = h.T(f.name, 64, { w: 800, fill: t.ink, anchor: [0, .5] });
      const w = Math.max(520, nm.width + 90);
      const top = h.grad(w, 110, [t.c1, t.c2]); lt.addChild(top); nm.x = 44; nm.y = 55; lt.addChild(nm);
      const sub = h.R(w - 40, 64, 0xFFFFFF); sub.y = 110; lt.addChild(sub);
      const pg = h.T(HOSTS[k], 36, { w: 700, fill: t.dark, anchor: [0, .5] }); pg.x = 44; pg.y = 142; lt.addChild(pg);
      const dot = h.R(28, 110, t.acc); dot.x = w; lt.addChild(dot);
      const m = h.R(w + 40, 200, 0xFFFFFF); m.x = 0; m.y = -10; lt.addChild(m); lt.mask = m;
      tl.fromTo(top, { x: -w - 40 }, { x: 0, duration: .55, ease: 'power3.out' }, .5);
      tl.fromTo(nm, { x: -w }, { x: 44, duration: .55, ease: 'power3.out' }, .58);
      tl.fromTo([sub, pg], { x: i => i ? -w : -w - 40 }, { x: i => i ? 44 : 0, duration: .5, ease: 'power3.out' }, .7);
      tl.fromTo(dot, { alpha: 0 }, { alpha: 1, duration: .2 }, 1.1);
      m.x = 0; lt.removeChild(m); s.addChild(m); m.x = lt.x; m.y = lt.y - 10;
      h.tick(tt => { dot.alpha = tt < 1.1 ? dot.alpha : (Math.floor((tt - 1.1) / 2) % 1 === 0 && ((tt - 1.1) % 2) < .25 ? .3 : 1); });
    },
    thumbT: 2.2,
  });

  /* ---------------------------------------------------------------- */
  const ALL = ['kou', 'joyce', 'rick', 'joel', 'zhenqing', 'pawson', 'tony', 'doctor', 'kao', 'gx_a', 'gx_b', 'pearl', 'ada'];
  MG.add({ vc: true,
    id: 'host-family', cat: 'image', title: '節目角色大集合', sub: '13 位節目示意角色依序跳上舞台，下方標示節目名稱。',
    use: '頻道宣傳、年度節目介紹、跨節目活動預告。', fit: '頻道 Promo、節目表介紹', dur: 5.5, alpha: false, bg: 'black',
    tags: ['去背 PNG', 'stagger 彈跳', '擠壓伸展'],
    fields: [{ k: 'title', label: '標題', v: 'GOOD TV 節目大家族' }],
    assets: ALL.map(STILL),
    prompt: `1. 主色放射漸層背景，中央上方一道光束緩慢左右擺動。
2. 標題文字逐字從上方落下（bounce.out），強調色底線長出。
3. 13 位透明底角色排成兩排弧形（後排 6 位較小、前排 7 位），依序從畫面下方跳上來：先壓扁（scaleY 0.8）再彈起（scaleY 1.08）再回正，間隔 0.12 秒。
4. 每位角色腳下出現圓角名牌，寫節目名稱。
5. 待機：每位角色以不同相位上下輕微彈動，像在打招呼。`,
    imagePrompt: `【每個節目一張角色素材表】
${IP.pawson || ''}

素材表去背、切出 6 個姿勢後，第 1 個姿勢就是這裡用的站姿 PNG。`,
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c2, 0xFFFFFF, .15), t.c1, h.mix(t.c1, 0, .6)], { radial: true }));
      const beam = h.grad(700, 1300, [h.css(0xFFFFFF, .22), h.css(0xFFFFFF, 0)], { dir: 'v' }); beam.anchor.set(.5, 0); beam.x = h.cx; beam.y = -100; s.addChild(beam);
      h.tick(tt => { beam.rot = Math.sin(tt * .7) * 12; });
      const title = h.chars(f.title, 96, { w: 800, fill: 0xFFFFFF, shadow: true, ls: 4 }); title.x = h.cx; title.y = 120; s.addChild(title);
      title.items.forEach((c, i) => tl.fromTo(c, { y: -300 }, { y: 0, duration: .7, ease: 'bounce.out' }, i * .05));
      const ul = h.R(title.w + 60, 10, t.acc, { r: 5, c: true }); ul.x = h.cx; ul.y = 190; s.addChild(ul);
      tl.fromTo(ul, { sx: 0 }, { sx: 1, duration: .6, ease: 'power3.out' }, .6);
      const back = ALL.slice(0, 6), front = ALL.slice(6);
      const place = (list, y, hh, spread, row) => list.map((k, i) => {
        const n = list.length, x = h.cx + (i - (n - 1) / 2) * spread;
        const c = new PIXI.Container(); c.x = x; c.y = y + Math.abs(i - (n - 1) / 2) * -14; s.addChild(c);
        const im = h.img(STILL(k), { h: hh, anchor: [.5, 1] }); c.addChild(im);
        const tag = new PIXI.Container(); tag.y = 34; c.addChild(tag);
        const tx = h.T(SHORT[k] || HOSTS[k], row ? 26 : 24,{ w: 700, fill: t.dark });
        tag.addChild(h.R(tx.width + 26, row ? 44 : 38, 0xFFFFFF, { r: 19, c: true, a: .95 })); tag.addChild(tx);
        return { c, im, tag };
      });
      const B = place(back, 610, 300, 245, 0), F = place(front, 970, 380, 255, 1);
      [...B, ...F].forEach(({ c, im, tag }, i) => {
        const at = .9 + i * .12, y0 = c.y;
        tl.fromTo(c, { y: y0 + 700 }, { y: y0, duration: .45, ease: 'power2.out' }, at);
        tl.fromTo(im, { sy: .8 * im.scale.x / im.scale.x * im.scale.y }, { sy: im.scale.y, duration: .5, ease: 'elastic.out(1.2,.4)' }, at + .4);
        tl.fromTo(tag, { alpha: 0, sc: .6 }, { alpha: 1, sc: 1, duration: .3, ease: 'back.out(2)' }, at + .5);
        const base = im.scale.y, end = at + .95;
        h.tick(tt => { if (tt > end) { const k = Math.sin((tt - end) * 4 + i * .9); im.scale.y = base * (1 + .015 * k); im.y = -Math.max(0, k) * 6; } });
      });
    },
    thumbT: 4.6,
  });

  /* ---------------------------------------------------------------- */
  const BEATS = [ // [姿勢, 開始秒]
    ['B6', 0], ['A3', 1.3], ['A45', 2.6], ['B1', 3.9], ['B3', 5.0], ['B6', 6.3],
  ];
  MG.add({ vc: true,
    id: 'tony-frames', cat: 'image', title: 'AI 逐格角色動畫', sub: '12 張 AI 生成的姿勢圖，依台詞逐格切換，變成會演戲的角色。',
    use: '教學節目的情境演出、短影音角色反應、節目吉祥物。', fit: 'AI輕鬆學、兒童節目、社群短片', dur: 7.2, bg: 'bg_tech', theme: 'ai',
    tags: ['逐格換圖', '素材表切割', '對話框', '兩種畫風'],
    fields: [
      { k: 'style', label: '畫風', type: 'select', options: ['向量卡通', '剪貼紙雕'], v: '向量卡通' },
      { k: 'lines', label: '台詞（每行一句，共 6 句）', type: 'textarea', v: '大家好，我是 Tony！\n電腦檔案亂成一團？\n找不到、好崩潰……\n別擔心～\n交給 AI 幫你整理！\n下次見，拜拜！' },
    ],
    assets: f => ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6'].map(p => `assets/tony/${f.style === '剪貼紙雕' ? 'paper_' : ''}pose_${p}.png`),
    prompt: `1. 角色素材：同一角色 12 個姿勢（兩張 3×2 素材表），去背後每張 540×600 透明 PNG。
2. 依台詞節奏換姿勢：揮手打招呼 → 驚訝雙手舉起 → 抓頭崩潰（兩張圖每 0.15 秒交替，做出抓狂感）→ 冒汗搔頭 → 伸手介紹 → 揮手再見。
3. 每次換姿勢時角色先放大到 1.05 再回 1（0.2 秒），像漫畫的定格衝擊。
4. 右側白色對話框隨每句台詞彈出（back.out），文字逐字出現。
5. 畫面右下角一排 12 張小縮圖（底片條），目前使用的姿勢框起來，讓觀眾看懂「AI 圖 → 逐格動畫」。`,
    imagePrompt: `【姿勢素材表 A】
${IP.tonyA || ''}

【姿勢素材表 B】
${IP.tonyB || ''}

【剪貼紙雕版】把上面提示詞的畫風段落換成：
${(IP.paperTonyA || '').split('。').slice(0, 3).join('。')}。`,
    build(s, f, t, tl, h) {
      const pre = f.style === '剪貼紙雕' ? 'paper_' : '';
      const url = p => `assets/tony/${pre}pose_${p}.png`;
      const lines = h.lines(f.lines);
      const who = new PIXI.Sprite(PIXI.Assets.get(url('B6'))); who.anchor.set(.5, 1); who.scale.set(1.45); who.x = 520; who.y = h.H + 10; s.addChild(who);
      tl.fromTo(who, { y: h.H + 900 }, { y: h.H + 10, duration: .5, ease: 'back.out(1.2)' }, 0);
      const bub = new PIXI.Container(); bub.x = 1260; bub.y = 360; s.addChild(bub);
      bub.addChild(Object.assign(bubble(h, 860, 230, 0x000000), { alpha: .18, x: 10, y: 14 }));
      bub.addChild(bubble(h, 860, 230, 0xFFFFFF));
      const txt = h.T('', 64, { w: 800, fill: t.c1 }); bub.addChild(txt);
      /* 底片條 */
      const strip = new PIXI.Container(); strip.x = 1060; strip.y = 930; s.addChild(strip);
      const ids = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6'];
      strip.addChild(h.R(12 * 68 + 20, 96, 0x000000, { r: 14, a: .55 }));
      const cells = ids.map((p, i) => { const im = h.img(url(p), { h: 80, anchor: [.5, .5] }); im.x = 44 + i * 68; im.y = 48; strip.addChild(im); return im; });
      const frame = h.R(66, 88, null, { r: 8, stroke: t.acc === 0xFFFFFF ? 0xFFD34D : t.acc, sw: 5, c: true }); frame.y = 48; strip.addChild(frame);
      const lbl = h.T('AI 生成的 12 張姿勢', 30, { w: 700, fill: 0xFFFFFF, anchor: [0, 1] }); lbl.x = 4; lbl.y = -10; strip.addChild(lbl);
      tl.fromTo(strip, { alpha: 0, y: 1000 }, { alpha: 1, y: 930, duration: .5 }, .4);
      let last = -1;
      h.tick(tt => {
        let bi = 0; BEATS.forEach((b, i) => { if (tt >= b[1]) bi = i; });
        let p = BEATS[bi][0];
        if (p === 'A45') p = Math.floor((tt - BEATS[bi][1]) / .15) % 2 ? 'A5' : 'A4';
        who.texture = PIXI.Assets.get(url(p));
        const since = tt - BEATS[bi][1];
        const pop = since < .2 ? 1 + .05 * Math.sin(since / .2 * Math.PI) : 1;
        who.scale.set(1.45 * pop);
        frame.x = cells[ids.indexOf(p)].x;
        const line = lines[bi] || '';
        const n = Math.min([...line].length, Math.floor(Math.max(0, since - .1) * 22));
        txt.text = [...line].slice(0, n).join('');
        if (bi !== last) { last = bi; }
        const bs = since < .3 ? gsap.parseEase('back.out(2.5)')(since / .3) : 1;
        bub.scale.set(tt < .4 ? 0 : bs);
      });
      tl.set({}, {}, 7.2);
    },
    thumbT: 2.9,
  });

  /* ---------------------------------------------------------------- */
  const FILES = ['f_doc', 'f_img', 'f_music', 'f_pdf', 'f_video', 'f_xls', 'f_zip'];
  MG.add({ vc: true,
    id: 'paper-scene', cat: 'image', title: '剪貼紙雕定格場景', sub: 'AI 生成的紙雕物件組成場景，以每秒 12 格的定格動畫節奏演出。',
    use: '情境說明、問題→解決的小劇場、兒童節目。', fit: 'AI輕鬆學、主日學、生活教學', dur: 8, alpha: false, bg: 'room',
    tags: ['去背 PNG 組場景', '12fps 定格', '紙片抖動'],
    fields: [{ k: 't1', label: '前段標題', v: '檔案亂七八糟？' }, { k: 't2', label: '後段標題', v: '交給 AI 一鍵歸位！' }],
    assets: ['assets/img/room.jpg', ...['desk', 'monitor', 'chair', 'mug', 'papers', 'paperball', 'folder_open', 'folder_closed', 'qmark', 'warning', 'star', 'sweat'].map(CUT), ...FILES.map(CUT)],
    prompt: `1. 背景：紙雕房間（AI 生成整張背景），物件全部是去背 PNG：桌子、螢幕、椅子、馬克杯、紙堆、紙團、資料夾、各種檔案圖示。
2. 整段動畫以每秒 12 格「定格」播放：時間先取整到 1/12 秒，每格物件加上 ±1.5 度的隨機微旋轉，做出手工紙偶感。
3. 0–1.5 秒：桌子從下方升起，螢幕、椅子、馬克杯依序「啪」一聲彈上桌面。
4. 1.5–3.5 秒：7 個檔案圖示從螢幕噴出、散落四周；問號、警告、汗滴貼紙跳出；前段標題貼在上方（黃色紙條、微斜）。
5. 4–6 秒：打開的資料夾彈出，檔案依序飛進資料夾；資料夾換成關上的圖，星星閃光；後段標題取代前段標題。`,
    imagePrompt: `【紙雕背景】
${IP.paperRoom || ''}

【紙雕物件素材表】
${IP.paperObj || ''}

【紙雕小物素材表】
${IP.paperSmall || ''}`,
    build(s, f, t, tl, h) {
      const bg = h.img('assets/img/room.jpg', { anchor: [0, 0] }); bg.scale.set(h.W / bg.texture.width); s.addChild(bg);
      const rnd = MG.rng(5);
      const items = [];
      const add = (n, x, y, hh, o = {}) => { const im = h.img(CUT(n), { h: hh, anchor: o.anchor || [.5, 1] }); im.x = x; im.y = y; s.addChild(im); items.push(im); im.j = rnd() * 100; return im; };
      const chair = add('chair', 420, 1000, 400);
      const desk = add('desk', h.cx, 1000, 260);
      const mon = add('monitor', h.cx - 60, 770, 330);
      const mug = add('mug', h.cx + 470, 770, 150);
      const papers = add('papers', h.cx - 360, 770, 150);
      tl.fromTo(desk, { y: 1500 }, { y: 1000, duration: .5, ease: 'back.out(1.4)' }, 0);
      tl.fromTo(chair, { y: 1500 }, { y: 1000, duration: .5, ease: 'back.out(1.4)' }, .3);
      [mon, mug, papers].forEach((o, i) => tl.fromTo(o, { sc: 0 }, { sc: o.scale.x, duration: .35, ease: 'back.out(3)' }, .6 + i * .25));
      const spots = [[300, 340], [560, 210], [1500, 230], [1700, 420], [1380, 560], [260, 600], [700, 520]];
      const files = FILES.map((n, i) => {
        const im = add(n, h.cx - 60, 600, 120, { anchor: [.5, .5] }); im.alpha = 0;
        tl.to(im, { alpha: 1, duration: .05 }, 1.5 + i * .14);
        tl.to(im, { x: spots[i][0], duration: .7, ease: 'power1.out' }, 1.5 + i * .14);
        tl.to(im, { keyframes: { y: [600, spots[i][1] - 160, spots[i][1]] }, duration: .7, ease: 'power1.inOut' }, 1.5 + i * .14);
        tl.to(im, { rot: (rnd() - .5) * 50, duration: .7 }, 1.5 + i * .14);
        return im;
      });
      const stickers = [['qmark', 1180, 300, 150], ['warning', 820, 300, 130], ['sweat', 1020, 230, 110], ['paperball', 1600, 860, 120]].map(([n, x, y, hh], i) => {
        const im = add(n, x, y, hh, { anchor: [.5, .5] }); tl.fromTo(im, { sc: 0 }, { sc: im.scale.x, duration: .3, ease: 'back.out(3)' }, 2.2 + i * .2);
        tl.to(im, { sc: 0, duration: .25 }, 3.9); return im;
      });
      const fo = add('folder_open', h.cx + 250, 770, 190); const fc = add('folder_closed', h.cx + 250, 770, 180); fc.visible = false;
      tl.fromTo(fo, { sc: 0 }, { sc: fo.scale.x, duration: .35, ease: 'back.out(3)' }, 4.0);
      files.forEach((im, i) => {
        tl.to(im, { x: fo.x, y: 680, sc: im.scale.x * .4, rot: 0, duration: .45, ease: 'power2.in' }, 4.4 + i * .17);
        tl.set(im, { alpha: 0 }, 4.85 + i * .17);
      });
      tl.set(fo, { visible: false }, 5.8); tl.set(fc, { visible: true }, 5.8);
      tl.fromTo(fc, { sc: fc.scale.x * 1.25 }, { sc: fc.scale.x, duration: .3, ease: 'back.out(3)' }, 5.8);
      [[-130, -150], [140, -170], [0, -230]].forEach(([dx, dy], i) => {
        const st = add('star', fo.x + dx, 770 + dy, 90, { anchor: [.5, .5] });
        tl.fromTo(st, { sc: 0 }, { sc: st.scale.x, duration: .3, ease: 'back.out(3)' }, 5.9 + i * .1);
      });
      const label = (txt, color) => {
        const c = new PIXI.Container(); c.x = h.cx; c.y = 150; s.addChild(c); items.push(c); c.j = rnd() * 100;
        const tx = h.T(txt, 84, { w: 800, fill: 0x2B2118 });
        c.addChild(Object.assign(h.R(tx.width + 90, 140, 0x5A4632, { r: 8, c: true, a: .35 }), { x: 8, y: 10 }));
        c.addChild(h.R(tx.width + 90, 140, color, { r: 8, c: true })); c.addChild(tx); return c;
      };
      const l1 = label(f.t1, 0xF2C14E), l2 = label(f.t2, 0xFFFFFF);
      tl.fromTo(l1, { y: -200 }, { y: 150, duration: .4, ease: 'back.out(2)' }, 2.0).to(l1, { y: -200, duration: .3 }, 4.0);
      tl.fromTo(l2, { y: -200 }, { y: 150, duration: .4, ease: 'back.out(2)' }, 6.0);
      /* 定格：時間取整到 1/12 秒，並加入每格紙片微抖 */
      h.tick(tt => {
        const q = Math.floor(tt * 12) / 12; tl.time(Math.min(q, tl.duration()), true);
        const step = Math.floor(tt * 12);
        for (const o of items) {
          const j = Math.sin(step * 12.9898 + o.j) * 43758.5453, jr = ((j - Math.floor(j)) - .5) * .05;
          const base = o.rotation === o._set ? o.rotation - (o._jr || 0) : o.rotation; // 被 timeline 改過就以新值為準
          o._jr = jr; o.rotation = base + jr; o._set = o.rotation;
        }
      });
    },
    thumbT: 3.2,
  });

  /* ---------------------------------------------------------------- */
  const WORDS = ['assets/img/greenword_1.png', 'assets/img/greenword_5.png', 'assets/img/greenword_2.png'];
  MG.add({ vc: true,
    id: 'chroma-key', cat: 'image', title: '綠幕效果字即時去背', sub: 'AI 生成的綠幕花字，用 Shader 在畫面上即時去背，再加上動態。',
    use: '把 AI 生成的花字、貼圖直接用在節目，免手動摳圖。', fit: '綜藝感教學、短影音', dur: 7, bg: 'bg_home',
    tags: ['GLSL 去背濾鏡', '去溢色', '前後對比', '蓋章彈跳'],
    fields: [],
    assets: WORDS,
    prompt: `1. 素材：AI 生成的效果字圖（純綠 #00FF00 背景）。
2. 自訂 GLSL 濾鏡做 chroma key：以「綠色程度 = G − max(R,B)」計算透明度（smoothstep 0.10–0.32），並把邊緣的綠色溢色壓到 max(R,B)。
3. 0.4–2.2 秒：一條白色分隔線由左往右掃過，線左邊是去背後、右邊是原始綠幕，上方小標籤「去背後／綠幕原圖」。
4. 2.4 秒：去背完成的字彈跳一下並左右搖擺。
5. 3.6 秒起：第二、第三張效果字依序以「蓋章」方式砸進畫面（從 2 倍縮到 1 倍＋畫面震動），前一張縮小飛出。`,
    imagePrompt: `【效果字（每張一個詞）】
${IP.word1 || ''}

${IP.word5 || ''}

${IP.word2 || ''}`,
    build(s, f, t, tl, h) {
      const mk = (url, amt) => { const sp = h.img(url, { w: 1100 }); sp.x = h.cx; sp.y = h.cy; const fl = h.filter(KEY, { uAmt: amt }); sp.filters = [fl]; sp.fl = fl; return sp; };
      const root = new PIXI.Container(); s.addChild(root);
      const keyed = mk(WORDS[0], 1); root.addChild(keyed);
      const raw = h.img(WORDS[0], { w: 1100 }); raw.x = h.cx; raw.y = h.cy; root.addChild(raw);
      const L = h.cx - 550, R = h.cx + 550, top = h.cy - 367, H2 = 734;
      const m = new PIXI.Graphics(); root.addChild(m); raw.mask = m;
      const line = h.R(8, H2 + 60, 0xFFFFFF, { c: true }); line.y = h.cy; root.addChild(line);
      const tagL = h.T('去背後', 38, { w: 800, fill: 0xFFFFFF, stroke: 0x000000, sw: 6, anchor: [1, .5] }), tagR = h.T('綠幕原圖', 38, { w: 800, fill: 0xFFFFFF, stroke: 0x000000, sw: 6, anchor: [0, .5] });
      tagL.y = tagR.y = top - 50; root.addChild(tagL, tagR);
      const wipe = { x: L };
      tl.fromTo(keyed, { sc: keyed.scale.x * .6, alpha: 0 }, { sc: keyed.scale.x, alpha: 1, duration: .4, ease: 'back.out(2)' }, 0);
      tl.fromTo(raw, { sc: raw.scale.x * .6, alpha: 0 }, { sc: raw.scale.x, alpha: 1, duration: .4, ease: 'back.out(2)' }, 0);
      tl.to(wipe, { x: R, duration: 1.8, ease: 'power1.inOut' }, .4);
      tl.to([line, tagL, tagR], { alpha: 0, duration: .25 }, 2.2);
      const base = keyed.scale.x;
      tl.to(keyed, { keyframes: { sc: [base, base * 1.12, base * .96, base] }, duration: .6 }, 2.4);
      tl.to(keyed, { keyframes: { rot: [0, -5, 4, -2, 0] }, duration: .8 }, 2.5);
      const next = [1, 2].map((wi, i) => {
        const sp = mk(WORDS[wi], 1); sp.alpha = 0; root.addChild(sp); const b = sp.scale.x;
        const at = 3.6 + i * 1.5;
        tl.fromTo(sp, { sc: b * 2.2, alpha: 0 }, { sc: b, alpha: 1, duration: .28, ease: 'power4.in' }, at);
        tl.to(root, { keyframes: { x: [0, -16, 14, -8, 0] }, duration: .3 }, at + .28);
        return sp;
      });
      tl.to(keyed, { sc: base * .3, alpha: 0, x: 300, y: 200, duration: .3, ease: 'power2.in' }, 3.5);
      tl.to(next[0], { sc: next[0].scale.x * .3, alpha: 0, x: h.W - 300, y: 200, duration: .3, ease: 'power2.in' }, 5.0);
      h.tick(() => {
        m.clear().rect(wipe.x, top - 10, R - wipe.x + 10, H2 + 20).fill(0xFFFFFF);
        line.x = wipe.x; tagL.x = wipe.x - 20; tagR.x = wipe.x + 20;
        raw.visible = wipe.x < R - 2;
      });
      tl.set({}, {}, 7);
    },
    thumbT: 1.3,
  });

  /* ---------------------------------------------------------------- */
  MG.add({ vc: true,
    id: 'sheet-cut', cat: 'image', title: '素材表 → 去背 → 切割', sub: '把「一張圖 6 個姿勢」的綠幕素材表，自動去背、切成 6 張透明 PNG 的過程。',
    use: '說明 AI 生圖省錢流程：一次生成多個素材，再自動切割。', fit: '內部說明、教學', dur: 6.5, alpha: false, bg: 'black',
    tags: ['素材表', '去背濾鏡', '連通區域切割', '流程示意'],
    fields: [],
    assets: ['assets/sheet/kou_sheet.jpg', ...[1, 2, 3, 4, 5, 6].map(i => `assets/sheet/kou_${i}.png`)],
    prompt: `1. 深色背景，左上角步驟標籤依序切換：①AI 生成素材表（綠幕）→ ②自動偵測物件 → ③去背 → ④切成 6 張透明 PNG。
2. 0–0.8 秒：素材表圖片滑入畫面中央。
3. 1.0–2.0 秒：一條掃描線由上往下掃過，掃到的物件出現虛線框與編號。
4. 2.2–3.0 秒：去背濾鏡強度由 0 漸變到 1，綠色消失、露出透明棋盤格。
5. 3.2 秒起：6 個角色從各自位置飛出，排成下方一列，每張下面標檔名（kou_1.png…），之後輕微上下彈動。`,
    imagePrompt: IP.kou || '',
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [0x16233F, 0x0B1222], { dir: 'v' }));
      const K = .72, SW = 1536 * K, SH = 1024 * K, X0 = h.cx - SW / 2, Y0 = 150;
      const checker = h.canvas(SW, SH, x => { for (let i = 0; i < SW / 32; i++) for (let j = 0; j < SH / 32; j++) { x.fillStyle = (i + j) % 2 ? '#3A4560' : '#2A3550'; x.fillRect(i * 32, j * 32, 32, 32); } });
      checker.x = X0; checker.y = Y0; s.addChild(checker);
      const sheet = h.img('assets/sheet/kou_sheet.jpg', { anchor: [0, 0] }); sheet.scale.set(K); sheet.x = X0; sheet.y = Y0; s.addChild(sheet);
      const fl = h.filter(KEY, { uAmt: 0 }); sheet.filters = [fl];
      const U = fl.resources.u.uniforms; const amt = { v: 0 };
      tl.fromTo([sheet, checker], { x: X0 - 300, alpha: 0 }, { x: X0, alpha: 1, duration: .7, ease: 'power3.out' }, 0);
      const cells = [0, 1, 2, 3, 4, 5].map(i => ({ cx: X0 + (256 + 512 * (i % 3)) * K + (i % 3 === 2 ? 20 : 0) * K, cy: Y0 + (256 + 512 * Math.floor(i / 3)) * K }));
      const boxes = cells.map((c, i) => {
        const g = new PIXI.Container(); g.x = c.cx; g.y = c.cy; s.addChild(g);
        const r = new PIXI.Graphics(); const w = 330 * K, hh = 470 * K;
        for (let k = -w / 2; k < w / 2; k += 22) r.moveTo(k, -hh / 2).lineTo(Math.min(k + 12, w / 2), -hh / 2).moveTo(k, hh / 2).lineTo(Math.min(k + 12, w / 2), hh / 2);
        for (let k = -hh / 2; k < hh / 2; k += 22) r.moveTo(-w / 2, k).lineTo(-w / 2, Math.min(k + 12, hh / 2)).moveTo(w / 2, k).lineTo(w / 2, Math.min(k + 12, hh / 2));
        r.stroke({ width: 3, color: 0xFFD34D }); g.addChild(r);
        const n = h.T(String(i + 1), 30, { w: 800, fill: 0x1B1B1B }); const nb = h.circle(22, 0xFFD34D); nb.x = n.x = -w / 2; nb.y = n.y = -hh / 2; g.addChild(nb, n);
        g.alpha = 0; return g;
      });
      const scan = h.grad(SW, 70, [h.css(0xFFD34D, 0), h.css(0xFFD34D, .55)], { dir: 'v' }); scan.x = X0; s.addChild(scan); scan.alpha = 0;
      tl.set(scan, { alpha: 1 }, 1.0).fromTo(scan, { y: Y0 - 70 }, { y: Y0 + SH - 70, duration: 1.0, ease: 'none' }, 1.0).set(scan, { alpha: 0 }, 2.0);
      boxes.forEach((b, i) => tl.to(b, { alpha: 1, duration: .15 }, 1.1 + Math.floor(i / 3) * .5 + (i % 3) * .05));
      tl.to(amt, { v: 1, duration: .8, ease: 'power1.inOut' }, 2.2);
      tl.to([sheet, checker, ...boxes], { alpha: 0.12, duration: .4 }, 3.1);
      const outs = [1, 2, 3, 4, 5, 6].map((n, i) => {
        const c = new PIXI.Container(); s.addChild(c);
        const im = h.img(`assets/sheet/kou_${n}.png`, { h: 340, anchor: [.5, .5] }); c.addChild(im);
        const lb = h.T(`kou_${n}.png`, 30, { w: 700, fill: 0xFFFFFF }); lb.y = 210; c.addChild(lb); lb.alpha = 0;
        const tx = h.cx + (i - 2.5) * 290, ty = 690;
        c.x = cells[i].cx; c.y = cells[i].cy; c.sc = .98; c.alpha = 0;
        tl.set(c, { alpha: 1 }, 3.2);
        tl.to(c, { x: tx, y: ty, sc: 1, duration: .7, ease: 'power3.inOut' }, 3.2 + i * .08);
        tl.to(lb, { alpha: 1, duration: .3 }, 3.9 + i * .08);
        h.tick(tt => { if (tt > 4.6) im.y = Math.sin((tt - 4.6) * 4 + i) * 8; });
        return c;
      });
      const steps = ['① AI 生成素材表（綠幕）', '② 自動偵測物件', '③ 綠幕去背', '④ 切成 6 張透明 PNG'];
      const stepTx = h.T(steps[0], 52, { w: 800, fill: 0xFFFFFF, anchor: [0, .5] }); stepTx.x = 90; stepTx.y = 80; s.addChild(stepTx);
      const bar = h.R(8, 60, 0xFFD34D, { c: true }); bar.x = 70; bar.y = 80; s.addChild(bar);
      h.tick(tt => {
        U.uAmt = amt.v;
        const k = tt < 1 ? 0 : tt < 2.2 ? 1 : tt < 3.1 ? 2 : 3;
        if (stepTx.text !== steps[k]) stepTx.text = steps[k];
      });
    },
    thumbT: 2.6,
  });

  /* ---------------------------------------------------------------- */
  MG.add({ vc: true,
    id: 'sticker-pop', cat: 'image', title: '去背貼紙彈出', sub: 'AI 生成的小物件加上白色貼紙邊，圍繞重點彈出並搖擺。',
    use: '強調情緒或疑問：講者提問、出狀況、恍然大悟。', fit: '教學、綜藝、兒童節目', dur: 4, bg: 'bg_cafe',
    tags: ['去背 PNG', '白邊貼紙（濾鏡）', '彈性進場', '搖擺待機'],
    fields: [{ k: 'text', label: '中央文字', v: '這個要怎麼用？' }],
    assets: ['qmark', 'warning', 'star', 'sweat', 'popup', 'badge'].map(CUT),
    prompt: `1. 中央白色圓角對話框，文字逐字彈出。
2. 6 個 AI 生成的去背小物（問號、警告、星星、汗滴、視窗、圓章）分布在對話框四周。
3. 每個小物加上 8px 白色貼紙描邊（把圖複製 12 份往外偏移、轉成白色剪影墊在後面）與淡淡陰影。
4. 依序彈出：從 0 放大到 1.15 再回 1、同時旋轉 −20°→0°（elastic），間隔 0.12 秒。
5. 待機：每個貼紙以不同相位左右搖擺 ±6°、上下浮動。`,
    imagePrompt: IP.paperSmall || '',
    build(s, f, t, tl, h) {
      const bub = new PIXI.Container(); bub.x = h.cx; bub.y = h.cy; s.addChild(bub);
      const tx = h.chars(f.text, 84, { w: 800, fill: t.c1 });
      const w = tx.w + 140;
      bub.addChild(Object.assign(h.R(w, 200, 0x000000, { r: 50, c: true, a: .2 }), { x: 10, y: 14 }));
      bub.addChild(h.R(w, 200, 0xFFFFFF, { r: 50, c: true, stroke: t.acc === 0xFFFFFF ? t.c2 : t.acc, sw: 8 }));
      bub.addChild(tx);
      tl.fromTo(bub, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(2)' }, 0);
      tx.items.forEach((c, i) => tl.fromTo(c, { sc: 0 }, { sc: 1, duration: .3, ease: 'back.out(3)' }, .25 + i * .05));
      const spots = [['qmark', -w / 2 - 120, -150, 190, -12], ['warning', w / 2 + 110, -170, 150, 10], ['star', -w / 2 - 60, 190, 140, 8], ['sweat', w / 2 + 40, 180, 130, -8], ['popup', 0, -300, 150, 4], ['badge', 0, 290, 110, -6]];
      spots.forEach(([n, x, y, hh, r0], i) => {
        const st = sticker(h, CUT(n), hh); st.x = h.cx + x; st.y = h.cy + y; s.addChild(st);
        const at = .6 + i * .12;
        tl.fromTo(st, { sc: 0, rot: -20 }, { sc: 1, rot: r0, duration: .7, ease: 'elastic.out(1,.5)' }, at);
        h.tick(tt => { if (tt > at + .7) { st.rot = r0 + Math.sin((tt - at) * 3 + i) * 6; st.y = h.cy + y + Math.sin((tt - at) * 2.2 + i * 2) * 8; } });
      });
    },
    thumbT: 2.6,
  });

  /* ---------------------------------------------------------------- */
  MG.add({ vc: true,
    id: 'parallax-25d', cat: 'image', title: '2.5D 視差推軌', sub: 'AI 生成的攝影棚背景與去背角色分層，做出鏡頭推進的立體感。',
    use: '節目開場、單元標題、把靜態 AI 圖變成有景深的鏡頭。', fit: '各節目片頭、預告', dur: 6, alpha: false, bg: 'studio',
    tags: ['分層視差', 'Ken Burns', '前景散景', '去背角色'],
    fields: [{ k: 'title', label: '標題', v: '今天的主題' }, { k: 'sub', label: '副標', v: '一起認識 AI 好幫手' }],
    assets: ['assets/img/studio.jpg', STILL('tony')],
    prompt: `1. 三層畫面：遠景（AI 生成的攝影棚背景）、中景（去背角色）、前景（柔焦光點）。
2. 6 秒內鏡頭緩慢推進並往右平移：遠景放大 1.12→1.22、平移 −40px；角色放大 1→1.12、平移 −140px；前景光點平移 −400px（越近移動越多）。
3. 遠景加上輕微模糊（景深），角色清楚。
4. 左側標題由下往上淡入、副標稍後；標題下強調色線條長出。`,
    imagePrompt: IP.studio1 || '',
    build(s, f, t, tl, h) {
      const far = h.img('assets/img/studio.jpg'); far.x = h.cx; far.y = h.cy; s.addChild(far); const fb = h.W / far.texture.width;
      far.blur = 2;
      const who = h.img(STILL('tony'), { h: 900, anchor: [.5, 1] }); who.x = 1350; who.y = h.H + 40; s.addChild(who); const wb = who.scale.x;
      const fg = new PIXI.Container(); s.addChild(fg);
      const rnd = MG.rng(9);
      for (let i = 0; i < 16; i++) { const g = h.glow(30 + rnd() * 60, i % 3 ? 0xFFFFFF : t.acc, .5); g.anchor.set(.5); g.x = rnd() * 2400; g.y = rnd() * h.H; g.alpha = .25 + rnd() * .35; fg.addChild(g); }
      const shade = h.grad(1100, h.H, [h.css(0x000000, .55), h.css(0x000000, 0)]); s.addChildAt(shade, 2);
      const cam = { k: 0 };
      tl.to(cam, { k: 1, duration: 6, ease: 'sine.inOut' }, 0);
      const ti = h.T(f.title, 110, { w: 800, fill: 0xFFFFFF, anchor: [0, .5], shadow: true }); ti.x = 140; ti.y = 430; s.addChild(ti);
      const ln = h.R(Math.min(ti.width, 640), 10, t.acc, { r: 5 }); ln.x = 140; ln.y = 510; s.addChild(ln);
      const sb = h.T(f.sub, 52, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], shadow: true }); sb.x = 140; sb.y = 580; s.addChild(sb);
      tl.fromTo(ti, { y: 480, alpha: 0 }, { y: 430, alpha: 1, duration: .8, ease: 'power3.out' }, .5);
      tl.fromTo(ln, { sx: 0 }, { sx: 1, duration: .6, ease: 'power3.out' }, 1.0);
      tl.fromTo(sb, { alpha: 0 }, { alpha: 1, duration: .6 }, 1.3);
      tl.fromTo(who, { alpha: 0 }, { alpha: 1, duration: .6 }, .2);
      h.tick(() => {
        const k = cam.k;
        far.scale.set(fb * (1.12 + .1 * k)); far.x = h.cx - 40 * k;
        who.scale.set(wb * (1 + .12 * k)); who.x = 1350 - 140 * k;
        fg.x = -400 * k;
      });
    },
    thumbT: 3,
  });

  /* ---------------------------------------------------------------- */
  MG.add({ vc: true,
    id: 'puppet-breath', cat: 'image', title: '靜態角色變活', sub: '同一張去背 PNG：左邊靜止，右邊加上呼吸、擺動與姿勢切換。',
    use: '沒有動畫預算時，讓 AI 生成的角色圖也能「活」起來。', fit: '講座、兒童、節目吉祥物', dur: 6, bg: 'bg_goldhall', theme: 'winner',
    tags: ['擠壓伸展', '呼吸待機', '姿勢切換', '去背 PNG'],
    fields: [{ k: 'l1', label: '左側標籤', v: '原始 PNG（靜止）' }, { k: 'l2', label: '右側標籤', v: '加上動態之後' }],
    assets: [1, 2, 3, 4, 5, 6].map(i => `assets/sheet/pawson_${i}.png`),
    prompt: `1. 畫面左右各一個相同的去背角色；左側完全靜止做對照。
2. 右側角色加上「呼吸」：以腳底為軸心 scaleY 1→1.02、scaleX 1→0.99，週期 2.4 秒。
3. 右側角色身體左右擺動 ±1.5°（週期 3.1 秒），與呼吸不同步，看起來更自然。
4. 每 1.5 秒切換到素材表的下一個姿勢，切換時先壓扁 0.92 再彈回（0.25 秒），像在說話時的手勢。
5. 腳下陰影跟著呼吸微微縮放；下方圓角標籤說明左右差異。`,
    imagePrompt: IP.pawson || '',
    build(s, f, t, tl, h) {
      const mk = (x, label) => {
        const sh = new PIXI.Graphics().ellipse(0, 0, 150, 26).fill({ color: 0x000000, alpha: .3 }); sh.x = x; sh.y = 900; s.addChild(sh);
        const im = h.img('assets/sheet/pawson_1.png', { h: 620, anchor: [.5, 1] }); im.x = x; im.y = 900; s.addChild(im);
        const tg = new PIXI.Container(); tg.x = x; tg.y = 975; s.addChild(tg);
        const tx = h.T(label, 40, { w: 800, fill: 0xFFFFFF }); tg.addChild(h.R(tx.width + 60, 72, t.c2 === 0x23233A ? 0x23233A : t.c1, { r: 36, c: true, a: .9 })); tg.addChild(tx);
        return { sh, im, tg };
      };
      const A = mk(560, f.l1), B = mk(1360, f.l2);
      [A, B].forEach((o, i) => tl.fromTo([o.im, o.tg], { alpha: 0, y: '+=60' }, { alpha: 1, y: '-=60', duration: .6, ease: 'power3.out' }, .1 + i * .2));
      const base = B.im.scale.x;
      const arrow = h.T('→', 120, { w: 800, fill: 0xFFFFFF, shadow: true }); arrow.x = h.cx; arrow.y = 600; s.addChild(arrow);
      tl.fromTo(arrow, { alpha: 0, x: h.cx - 60 }, { alpha: 1, x: h.cx, duration: .5 }, .6);
      h.tick(tt => {
        const pose = Math.floor(Math.max(0, tt - .8) / 1.5) % 6 + 1;
        B.im.texture = PIXI.Assets.get(`assets/sheet/pawson_${pose}.png`);
        const since = (Math.max(0, tt - .8)) % 1.5;
        const sq = since < .25 && tt > .8 ? 1 - .08 * Math.sin(since / .25 * Math.PI) : 1;
        const br = Math.sin(tt / 2.4 * Math.PI * 2);
        B.im.scale.set(base * (1 - .01 * br) * (2 - sq), base * (1 + .02 * br) * sq);
        B.im.rotation = Math.sin(tt / 3.1 * Math.PI * 2) * .026;
        B.sh.scale.set(1 + .04 * br, 1);
        arrow.x = h.cx + Math.sin(tt * 3) * 10 * (tt > 1.1 ? 1 : 0);
      });
      tl.set({}, {}, 6);
    },
    thumbT: 2.2,
  });
})();
