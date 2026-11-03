/* ===== 聖經與講台 ===== */
(() => {
  /* 區域小工具 */
  const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
  /* 深色底上的強調色（太暗就改用金色） */
  const goldOf = t => lum(t.acc) > 110 ? t.acc : 0xE8C26A;
  /* 淺色底上的強調色（主色太淺就改用深色） */
  const inkOn = t => lum(t.c1) < 150 ? t.c1 : t.dark;
  const PUNCT = /[，。、；：！？「」『』（）—…,.;:!?]/;
  /* PIXI 8 文字的 padding 會讓字形往左上偏移 padding 距離，這裡預設 pad:0 讓錨點置中正確 */
  const fixT = h => { if (h._fixT) return; const T0 = h.T; h.T = (str, size, o = {}) => T0(str, size, { pad: 0, ...o }); h._fixT = 1; };
  /* 線條逐步畫出（只有 progress 改變時才重畫，省效能） */
  const pathC = (h, pts, o = {}) => {
    const g = new PIXI.Graphics(); g.progress = 0; let last = -1;
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
    h.tick(() => {
      if (g.progress === last) return; last = g.progress; g.clear(); if (g.progress <= 0) return;
      let left = total * g.progress; g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length && left > 0; i++) {
        const k = Math.min(1, left / segs[i - 1]);
        g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k); left -= segs[i - 1];
      }
      g.stroke({ width: o.w || 6, color: o.color ?? 0xFFFFFF, cap: 'round', join: 'round', alpha: o.a ?? 1 });
    });
    return g;
  };
  const fitW = (c, maxW) => { const w = Math.max(...c.children.map(r => r.w || 0)); const k = w > maxW ? maxW / w : 1; c.sc = k; return w * k; };

  /* 1. 經文卡 */
  MG.add({
    id: 'scripture-card', cat: 'bible', title: '經文卡', sub: '和合本經文逐字由模糊聚焦浮現，出處最後出現，金線框半透明面板。',
    use: '講道、靈修、節目開場的經文引用；疊在講員或風景畫面上。', fit: '講台信息、每日靈修、聖經365', dur: 8, bg: 'bg_sanctuary', theme: 'gospel400', font: 'kai',
    tags: ['逐字模糊聚焦', 'GSAP stagger', '半透明面板', '金線框'],
    fields: [
      { k: 'verse', label: '經文（換行＝分行）', v: '神愛世人，甚至將他的獨生子賜給他們，\n叫一切信他的，不至滅亡，反得永生。', type: 'textarea' },
      { k: 'ref', label: '出處', v: '約翰福音 3:16' },
    ],
    prompt: `1. 畫面中央一塊深色半透明圓角面板（不透明度 78%），內縮 18px 有一圈 2px 強調色（金色）細線框，上緣中央一顆小菱形裝飾。
2. 0–0.7 秒：面板由 96% 放大到 100% 並淡入（power2.out）；面板後方一團金色柔光同時亮起。
3. 0.5–1.3 秒：上下兩條金色細線由中間往兩側長出（power3.inOut）。
4. 1.0 秒起：經文（標楷體 74px、白字、行距 1.65）逐字浮現，每字從模糊 14、放大 1.25 倍、透明，0.8 秒聚焦成清楚（power2.out），字與字間隔約 0.1 秒（字多時自動縮短，全段約 4.5 秒內出完）。
5. 經文全部出現後 0.2 秒：右下角出處（強調色 50px）從右側 30px 滑入淡入，0.8 秒 power3.out，左邊帶一小段金線。
6. 停留：面板後方柔光緩慢呼吸（透明度 0.18↔0.3，週期約 4 秒）。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const gold = goldOf(t);
      const fs = 74;
      const txt = h.para(f.verse, fs, { w: 400, fill: 0xFFFFFF, lh: 1.65, shadow: true, sa: .55 });
      const tw = fitW(txt, 1480);
      const nL = txt.children.length, th = (nL - 1) * fs * 1.65 * txt.sc + fs * txt.sc;
      const pw = Math.max(900, tw + 240), ph = th + 260;
      const card = new PIXI.Container(); card.x = h.cx; card.y = h.cy; s.addChild(card);
      const halo = h.glow(Math.max(pw, ph) * .62, gold, .5); halo.anchor.set(.5); halo.alpha = 0; halo.sy = .6; card.addChild(halo);
      const panel = new PIXI.Container(); card.addChild(panel);
      panel.addChild(h.R(pw, ph, t.dark, { r: 18, a: .78, c: true }));
      panel.addChild(new PIXI.Graphics().roundRect(-pw / 2 + 18, -ph / 2 + 18, pw - 36, ph - 36, 8).stroke({ width: 2, color: gold, alpha: .85 }));
      const dia = new PIXI.Graphics().poly([0, -14, 14, 0, 0, 14, -14, 0]).fill(gold); dia.y = -ph / 2 + 18; panel.addChild(dia);
      const lt = h.R(pw - 260, 2, gold, { c: true, a: .6 }); lt.y = -ph / 2 + 50; lt.sx = 0; panel.addChild(lt);
      const lb = h.R(pw - 260, 2, gold, { c: true, a: .6 }); lb.y = ph / 2 - 120; lb.sx = 0; panel.addChild(lb);
      txt.y = -30; card.addChild(txt);
      const ref = h.T(f.ref, 50, { w: 700, fill: gold, anchor: [1, .5] }); ref.x = pw / 2 - 90; ref.y = ph / 2 - 72; card.addChild(ref);
      const rl = h.R(80, 3, gold, { c: true }); rl.x = ref.x - ref.width - 70; rl.y = ref.y; card.addChild(rl);
      tl.fromTo(panel, { alpha: 0, sc: .96 }, { alpha: 1, sc: 1, duration: .7, ease: 'power2.out' }, 0);
      tl.to(halo, { alpha: .25, duration: 1, ease: 'power2.out' }, 0);
      tl.to([lt, lb], { sx: 1, duration: .8, ease: 'power3.inOut' }, .5);
      const n = txt.items.length, st = Math.min(.1, 4.4 / Math.max(1, n));
      txt.items.forEach((c, i) => {
        c.alpha = 0;
        tl.fromTo(c, { alpha: 0, blur: 14, sc: 1.25 }, { alpha: 1, blur: 0, sc: 1, duration: .8, ease: 'power2.out' }, 1 + i * st);
      });
      const end = 1 + (n - 1) * st + .8;
      [ref, rl].forEach(o => { const x0 = o.x; o.alpha = 0; tl.fromTo(o, { alpha: 0, x: x0 + 30 }, { alpha: 1, x: x0, duration: .8, ease: 'power3.out' }, end + .2); });
      tl.set({}, {}, 8);
      h.tick(tt => { if (tt > 1) halo.alpha = .24 + Math.sin((tt - 1) * 1.6) * .06; });
    },
    thumbT: 6.5,
  });

  /* 2. 經文跟讀 */
  MG.add({
    id: 'read-along', cat: 'bible', title: '經文跟讀', sub: '經文像跟著朗讀一樣逐字變色，目前的字放大、下方小光點跟著走。',
    use: '經文朗讀、背經單元、兒童主日學跟讀。', fit: '聖經365、每日靈修、兒童節目', dur: 13, bg: 'bg_outdoor', theme: 'kouzhu',
    tags: ['tick 逐字高亮', 'tint 變色', '跟隨光點'],
    fields: [
      { k: 'verse', label: '經文（換行＝分行）', v: '耶和華是我的牧者，我必不致缺乏。\n他使我躺臥在青草地上，領我在可安歇的水邊。\n他使我的靈魂甦醒，為自己的名引導我走義路。', type: 'textarea' },
      { k: 'ref', label: '出處', v: '詩篇 23:1–3' },
      { k: 'spd', label: '每字秒數', v: .17, type: 'num' },
    ],
    prompt: `1. 畫面中央深色半透明圓角面板（不透明度 80%），左上角強調色出處文字，旁邊一條細線。
2. 0–0.6 秒：面板淡入；0.4–1.0 秒：整段經文以 50% 透明度的白字淡入（尚未朗讀）。
3. 1.4 秒起：依朗讀速度（每字約 0.17 秒，標點多停 0.6 倍）逐字「點亮」：字變成強調色、不透明，同時從 1.16 倍縮回 1 倍（0.4 秒內線性回彈）。
4. 目前朗讀的字下方有一顆強調色小光點（柔光＋實心圓點），在字與字之間以 power2.out 滑動。
5. 讀完最後一字 0.5 秒後光點淡出，整段經文維持強調色。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const hi = goldOf(t), fs = 64, spd = Math.max(.05, +f.spd || .17);
      const txt = h.para(f.verse, fs, { w: 700, fill: 0xFFFFFF, lh: 1.9 });
      const tw = fitW(txt, 1500), k = txt.sc;
      const nL = txt.children.length, th = ((nL - 1) * fs * 1.9 + fs) * k;
      const pw = Math.max(1000, tw + 220), ph = th + 215;
      const card = new PIXI.Container(); card.x = h.cx; card.y = h.cy; s.addChild(card);
      const panel = new PIXI.Container(); card.addChild(panel);
      panel.addChild(h.R(pw, ph, t.dark, { r: 24, a: .8, c: true }));
      const ref = h.T(f.ref, 44, { w: 800, fill: hi, anchor: [0, .5] }); ref.x = -pw / 2 + 70; ref.y = -ph / 2 + 64; panel.addChild(ref);
      const rl = h.R(Math.max(10, pw - ref.width - 200), 2, hi, { a: .45 }); rl.x = ref.x + ref.width + 30; rl.y = ref.y; panel.addChild(rl);
      txt.y = 48; card.addChild(txt);
      const dot = new PIXI.Container(); txt.addChild(dot);
      const dg = h.glow(26, hi, 1); dg.anchor.set(.5); dot.addChild(dg); dot.addChild(h.circle(6, hi));
      tl.fromTo(panel, { alpha: 0 }, { alpha: 1, duration: .6 }, 0);
      tl.fromTo(txt, { alpha: 0 }, { alpha: 1, duration: .6 }, .4);
      const it = txt.items, T = []; let tt0 = 1.4;
      it.forEach(c => { T.push(tt0); tt0 += PUNCT.test(c.text) ? spd * .6 : spd; });
      const end = tt0;
      const pos = i => { const c = it[i]; return [c.parent.x + c.x, c.parent.y + fs * .66]; };
      tl.set({}, {}, Math.max(13, end + 1.5));
      h.tick(tt => {
        let cur = -1; for (let i = 0; i < T.length; i++) if (T[i] <= tt) cur = i; else break;
        it.forEach((c, i) => {
          if (i <= cur) { c.tint = hi; c.alpha = 1; c.sc = 1 + .16 * Math.max(0, 1 - (tt - T[i]) / .4); }
          else { c.tint = 0xFFFFFF; c.alpha = .5; c.sc = 1; }
        });
        if (cur < 0) { dot.alpha = 0; return; }
        const b = pos(cur), a = cur > 0 && it[cur - 1].line === it[cur].line ? pos(cur - 1) : b;
        const q = Math.min(1, (tt - T[cur]) / (spd * .8)), e = 1 - (1 - q) * (1 - q);
        dot.x = a[0] + (b[0] - a[0]) * e; dot.y = b[1];
        dot.alpha = tt < end + .5 ? Math.min(1, (tt - T[0]) / .3) : Math.max(0, 1 - (tt - end - .5) / .5);
        dg.sc = 1 + Math.sin(tt * 8) * .15;
      });
    },
    thumbT: 6,
  });

  /* 3. 原文字義卡 */
  MG.add({
    id: 'word-study', cat: 'bible', title: '原文字義卡', sub: '卡片翻面：一個中文字對應希臘文原文、讀音、字義與出處經文。',
    use: '查經、講道中解釋原文字義；主日學、神學講座。', fit: '查經節目、講台信息、神學講座', dur: 9, bg: 'bg_library', theme: 'gospel400',
    tags: ['卡片翻面（scaleX）', '資訊卡', 'stagger 淡入'],
    fields: [
      { k: 'word', label: '中文字', v: '愛' },
      { k: 'greek', label: '原文', v: 'ἀγάπη' },
      { k: 'roman', label: '拼音', v: 'agapē' },
      { k: 'sound', label: '讀音', v: '阿-嘎-佩' },
      { k: 'meaning', label: '字義', v: '希臘文中最崇高的愛：不求回報、甘心捨己的愛。新約用這個字描寫神對世人的愛。', type: 'textarea' },
      { k: 'verse', label: '出現經文', v: '「神就是愛。」' },
      { k: 'ref', label: '經文出處', v: '約翰一書 4:8' },
    ],
    prompt: `1. 畫面中央一張 1300×720 圓角卡片，正面為主色→副色斜向漸層，中央大字（300px 白字）＋上方「原文字義 WORD STUDY」小標，內縮金色細框。
2. 0.2–0.8 秒：卡片從下方 60px、放大 0.9 倍彈入（back.out(1.4)）。
3. 1.7 秒：卡片翻面——正面 scaleX 1→0（0.35 秒 power2.in），接著背面 scaleX 0→1（0.35 秒 power2.out），像翻牌。
4. 背面為米白紙色：左側主色直條放大中文字；右側依序（stagger 0.15 秒，從右 30px 淡入）出現：希臘原文（110px 襯線字、主色）、拼音與讀音、分隔線、「字義」說明、經文框（淺色底＋出處）。
5. 停留：卡片輕微上下浮動 4px。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const ac = inkOn(t), gold = goldOf(t), W = 1300, H = 720;
      const greekFont = '"Palatino Linotype", "Times New Roman", "Segoe UI", serif';
      const card = new PIXI.Container(); card.x = h.cx; card.y = h.cy; s.addChild(card);
      const shadow = h.R(W, H, 0x000000, { r: 30, a: .3, c: true }); shadow.x = 10; shadow.y = 16; card.addChild(shadow);
      /* 正面 */
      const front = new PIXI.Container(); card.addChild(front);
      const fg = h.grad(W, H, [t.c1, t.c2], { diag: true, r: 30 }); fg.anchor.set(.5); front.addChild(fg);
      front.addChild(new PIXI.Graphics().roundRect(-W / 2 + 24, -H / 2 + 24, W - 48, H - 48, 14).stroke({ width: 3, color: gold, alpha: .9 }));
      const fl = h.T('原文字義  WORD STUDY', 44, { w: 700, fill: t.ink, ls: 6 }); fl.y = -225; front.addChild(fl);
      const fw = h.T(f.word, 300, { w: 800, fill: t.ink, shadow: true }); fw.y = 70; front.addChild(fw);
      /* 背面 */
      const back = new PIXI.Container(); back.sx = 0; card.addChild(back);
      const bm = h.R(W, H, 0xFFFFFF, { r: 30, c: true }); back.addChild(bm);
      const body = new PIXI.Container(); back.addChild(body); body.mask = bm;
      body.addChild(h.R(W, H, 0xFBF7EF, { c: true }));
      const band = h.grad(400, H, [t.c1, t.c2], { dir: 'v' }); band.x = -W / 2; band.y = -H / 2; body.addChild(band);
      const bw = h.T(f.word, 230, { w: 800, fill: t.ink, shadow: true }); bw.x = -W / 2 + 200; bw.y = -30; body.addChild(bw);
      const bl = h.T('中文', 36, { w: 700, fill: t.ink, ls: 10 }); bl.x = bw.x; bl.y = 170; bl.alpha = .85; body.addChild(bl);
      const X = -W / 2 + 470, RW = W / 2 - 60 - X;
      const items = [];
      const gk = h.T(f.greek, 110, { w: 700, fill: ac, anchor: [0, .5], font: greekFont }); gk.x = X; gk.y = -228; items.push(gk);
      const rm = h.T(`${f.roman}　｜　讀音：${f.sound}`, 40, { w: 700, fill: 0x4A4F5C, anchor: [0, .5] }); rm.x = X; rm.y = -138; items.push(rm);
      const dv = h.R(RW, 3, gold); dv.x = X; dv.y = -92; items.push(dv);
      const ml = h.T('字義', 36, { w: 800, fill: ac, anchor: [0, .5] }); ml.x = X; ml.y = -50; items.push(ml);
      const mt = h.T(f.meaning, 40, { w: 400, fill: 0x2A2118, anchor: [0, 0], align: 'left', wrap: RW, lh: 1.5 }); mt.x = X; mt.y = -22; items.push(mt);
      const vb = new PIXI.Container(); vb.x = X; vb.y = 160; items.push(vb);
      vb.addChild(h.R(RW, 140, h.mix(0xFBF7EF, ac, .1), { r: 16 }));
      vb.addChild(h.R(8, 140, gold, { r: 4 }));
      const vt = h.T(f.verse, 48, { w: 800, fill: 0x2A2118, anchor: [0, .5] }); vt.x = 40; vt.y = 50; vb.addChild(vt);
      const vr = h.T(f.ref, 34, { w: 700, fill: ac, anchor: [0, .5] }); vr.x = 42; vr.y = 104; vb.addChild(vr);
      items.forEach(o => { body.addChild(o); if (o.width > RW && o !== mt) o.sx = o.sy = RW / o.width; });
      tl.fromTo(card, { alpha: 0, y: h.cy + 60, sc: .9 }, { alpha: 1, y: h.cy, sc: 1, duration: .6, ease: 'back.out(1.4)' }, .2);
      tl.to([front, shadow], { sx: 0, duration: .35, ease: 'power2.in' }, 1.7);
      tl.to([back, shadow], { sx: 1, duration: .35, ease: 'power2.out' }, 2.05);
      items.forEach((o, i) => { const x0 = o.x; tl.fromTo(o, { alpha: 0, x: x0 + 30 }, { alpha: 1, x: x0, duration: .5, ease: 'power2.out' }, 2.4 + i * .15); });
      tl.set({}, {}, 9);
      h.tick(tt => { if (tt > .8) card.y = h.cy + Math.sin((tt - .8) * 1.4) * 4; });
    },
    thumbT: 6,
  });

  /* 4. 講道大綱 */
  MG.add({
    id: 'sermon-outline', cat: 'bible', title: '講道大綱', sub: '主題＋一、二、三點逐點出現，講到哪一點就放大高亮。',
    use: '講道進行中提示目前講到第幾點；講座、查經的大綱。', fit: '講台信息、主日崇拜、查經節目', dur: 10, bg: 'bg_sanctuary', theme: 'goodtv',
    tags: ['GSAP timeline', '逐點出現', '焦點高亮'],
    fields: [
      { k: 'title', label: '講道主題', v: '活出信心的人生' },
      { k: 'points', label: '大綱（一行一點）', v: '信心從聽道來\n信心使我們得勝\n信心帶出行動', type: 'textarea' },
      { k: 'refs', label: '對應經文（一行一個，可留空）', v: '羅馬書 10:17\n約翰一書 5:4\n雅各書 2:17', type: 'textarea' },
    ],
    prompt: `1. 畫面左側一組大綱看板（寬 1050px）：上方主色→副色漸層標題列（64px 白字），標題列上緣一顆強調色「講道大綱」膠囊標籤。
2. 0.2–0.8 秒：標題列從左滑入（power3.out），標籤彈出（back.out(2)）。
3. 1.4 秒起每 2.4 秒出現一點：白色圓角列從左 60px 滑入淡入（0.6 秒 power3.out），左側強調色圓形編號（一、二、三）彈出，主文字 54px 深色、下方 32px 灰色經文出處。
4. 新的一點出現時成為焦點：放大 1.05 倍、右移 20px、外框強調色描邊；前一點縮回 1 倍、透明度降到 0.55（0.5 秒 power2.out）。
5. 停留：焦點列的編號圓輕微呼吸。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const pts = h.lines(f.points).slice(0, 5), refs = String(f.refs || '').split('\n').map(x => x.trim());
      const nums = ['一', '二', '三', '四', '五'];
      const badgeC = lum(t.acc) > 200 ? t.c1 : t.acc, badgeInk = lum(badgeC) > 170 ? t.dark : 0xFFFFFF;
      const W = 1050, board = new PIXI.Container(); board.x = 150; board.y = h.cy + 20; s.addChild(board);
      const gap = Math.min(158, 640 / Math.max(1, pts.length)), y0 = -330;
      const head = new PIXI.Container(); head.y = y0; board.addChild(head);
      head.addChild(h.grad(W, 130, [t.c1, t.c2], { r: 22 }));
      const ti = h.T(f.title, 64, { w: 800, fill: t.ink, anchor: [0, .5] }); ti.x = 50; ti.y = 66; head.addChild(ti);
      if (ti.width > W - 100) ti.sc = (W - 100) / ti.width;
      const pill = new PIXI.Container(); pill.x = 50 + 110; pill.y = -6; head.addChild(pill);
      pill.addChild(h.R(220, 56, t.acc, { r: 28, c: true, stroke: 0xFFFFFF, sw: 3 }));
      pill.addChild(h.T('講道大綱', 32, { w: 800, fill: lum(t.acc) > 170 ? t.dark : 0xFFFFFF }));
      tl.fromTo(head, { x: -900, alpha: 0 }, { x: 0, alpha: 1, duration: .6, ease: 'power3.out' }, .2);
      tl.fromTo(pill, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(2)' }, .6);
      const rows = pts.map((p, i) => {
        const r = new PIXI.Container(); r.y = y0 + 130 + 30 + 62 + i * gap; board.addChild(r);
        const ring = h.R(W + 8, 132, null, { r: 22, stroke: t.acc, sw: 5 }); ring.x = -4; ring.y = -66; ring.alpha = 0; r.addChild(ring);
        const bg = h.R(W, 124, 0xFFFFFF, { r: 20, a: .96 }); bg.y = -62; r.addChild(bg);
        const badge = new PIXI.Container(); badge.x = 80; r.addChild(badge);
        badge.addChild(h.circle(42, badgeC)); badge.addChild(h.T(nums[i], 46, { w: 800, fill: badgeInk }));
        const has = !!refs[i];
        const tx = h.T(p, 54, { w: 800, fill: t.dark, anchor: [0, .5] }); tx.x = 150; tx.y = has ? -16 : 0; r.addChild(tx);
        if (tx.width > W - 190) tx.sc = (W - 190) / tx.width;
        if (has) { const rf = h.T(refs[i], 32, { w: 400, fill: 0x5A6680, anchor: [0, .5] }); rf.x = 152; rf.y = 34; r.addChild(rf); }
        r.ring = ring; r.badge = badge; r.alpha = 0; return r;
      });
      const at = i => 1.4 + i * 2.4;
      rows.forEach((r, i) => {
        tl.fromTo(r, { alpha: 0, x: -60 }, { alpha: 1, x: 20, duration: .6, ease: 'power3.out' }, at(i));
        tl.to(r, { sc: 1.05, duration: .5, ease: 'power2.out' }, at(i) + .1);
        tl.to(r.ring, { alpha: 1, duration: .4 }, at(i) + .1);
        tl.fromTo(r.badge, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(2.5)' }, at(i) + .2);
        if (i > 0) {
          const p = rows[i - 1];
          tl.to(p, { sc: 1, x: 0, alpha: .55, duration: .5, ease: 'power2.out' }, at(i));
          tl.to(p.ring, { alpha: 0, duration: .3 }, at(i));
        }
      });
      tl.set({}, {}, Math.max(10, at(rows.length - 1) + 2.5));
      h.tick(tt => {
        let cur = -1; rows.forEach((r, i) => { if (tt >= at(i) + .65) cur = i; });
        rows.forEach((r, i) => { if (tt >= at(i) + .65) r.badge.sc = i === cur ? 1 + Math.sin((tt - at(i)) * 4) * .06 : 1; });
      });
    },
    thumbT: 6.5,
  });

  /* 5. 人物家譜 */
  MG.add({
    id: 'family-tree', cat: 'bible', title: '人物家譜', sub: '亞伯拉罕→以撒→雅各→十二支派代表，節點逐層展開、連線逐段畫出。',
    use: '講解聖經人物關係、家族傳承；查經、主日學、聖經故事節目。', fit: '查經節目、聖經故事、兒童主日學', dur: 9, alpha: false, bg: 'black', theme: 'gospel400',
    tags: ['線條逐段畫出', '樹狀圖', 'back.out 彈出'],
    fields: [
      { k: 'title', label: '標題', v: '以色列先祖家譜' },
      { k: 'g1', label: '第一代', v: '亞伯拉罕' },
      { k: 'g2', label: '第二代（主線）', v: '以撒' },
      { k: 'g2s', label: '第二代（旁支）', v: '以實瑪利' },
      { k: 'g3', label: '第三代（主線）', v: '雅各' },
      { k: 'g3s', label: '第三代（旁支）', v: '以掃' },
      { k: 'kids', label: '第四代（逗號分隔）', v: '流便,利未,猶大,約瑟,便雅憫' },
      { k: 'star', label: '強調人物', v: '猶大' },
      { k: 'note', label: '強調說明', v: '耶穌的先祖' },
      { k: 'verse', label: '底部經文', v: '亞伯拉罕生以撒，以撒生雅各，雅各生猶大和他的弟兄。　—— 馬太福音 1:2' },
    ],
    prompt: `1. 深色背景（主色加黑的放射漸層），上方標題 56px 白字、下方一條強調色短線。
2. 節點為圓角膠囊：主線人物米白底深色字；旁支人物透明底、白色細框、字較淡。
3. 0.4 秒第一代節點彈出（back.out(2)，0.5 秒）；連線用強調色 4px 折線，從父節點底部往下、橫移、再往下到子節點，0.6 秒畫出（power2.inOut）。
4. 每一代依序：連線畫出 → 子節點彈出，第二代 0.9 秒、第三代 2.2 秒、第四代 3.5 秒起（每個間隔 0.12 秒）。
5. 5.0 秒：強調人物外圈強調色光環放大出現並持續脈動，下方說明文字淡入；底部經文 5.6 秒淡入。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const gold = goldOf(t);
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .5), h.mix(t.c1, 0, .9)], { radial: true }));
      const ti = h.T(f.title, 56, { w: 800, fill: 0xFFFFFF, ls: 6 }); ti.x = h.cx; ti.y = 82; s.addChild(ti);
      const tln = h.R(160, 5, gold, { r: 2, c: true }); tln.x = h.cx; tln.y = 132; s.addChild(tln);
      tl.fromTo(ti, { alpha: 0, y: 60 }, { alpha: 1, y: 82, duration: .6, ease: 'power2.out' }, 0);
      tl.fromTo(tln, { sx: 0 }, { sx: 1, duration: .6, ease: 'power3.out' }, .2);
      const lines = new PIXI.Container(); s.addChild(lines);
      const nodes = new PIXI.Container(); s.addChild(nodes);
      const NH = 84;
      const node = (name, x, y, kind, fsz = 46) => {
        const c = new PIXI.Container(); c.x = x; c.y = y; nodes.addChild(c);
        const tx = h.T(name, fsz, { w: 800, fill: kind === 'side' ? 0xFFFFFF : t.dark });
        const w = Math.max(fsz * 4, tx.width + 64);
        if (kind === 'side') { c.addChild(h.R(w, NH, 0xFFFFFF, { r: NH / 2, a: .08, c: true })); c.addChild(new PIXI.Graphics().roundRect(-w / 2, -NH / 2, w, NH, NH / 2).stroke({ width: 2, color: 0xFFFFFF, alpha: .55 })); tx.alpha = .85; }
        else c.addChild(h.R(w, NH, 0xFFF8EC, { r: NH / 2, c: true }));
        c.addChild(tx); c.w = w; c.sc = 0; return c;
      };
      const link = (a, b, at) => {
        const ym = (a.y + b.y) / 2;
        const g = pathC(h, [[a.x, a.y + NH / 2], [a.x, ym], [b.x, ym], [b.x, b.y - NH / 2]], { w: 4, color: gold, a: .9 }); lines.addChild(g);
        tl.to(g, { progress: 1, duration: .6, ease: 'power2.inOut' }, at);
      };
      const pop = (n, at) => tl.to(n, { sc: 1, duration: .5, ease: 'back.out(2)' }, at);
      const Y = [235, 405, 575, 790];
      const n1 = node(f.g1, h.cx, Y[0], 'main'); pop(n1, .4);
      const n2 = node(f.g2, h.cx, Y[1], 'main'), n2s = f.g2s ? node(f.g2s, h.cx - 420, Y[1], 'side') : null;
      link(n1, n2, .9); if (n2s) link(n1, n2s, .9); pop(n2, 1.4); if (n2s) pop(n2s, 1.5);
      const n3 = node(f.g3, h.cx, Y[2], 'main'), n3s = f.g3s ? node(f.g3s, h.cx + 420, Y[2], 'side') : null;
      link(n2, n3, 2.2); if (n3s) link(n2, n3s, 2.2); pop(n3, 2.7); if (n3s) pop(n3s, 2.8);
      const kids = String(f.kids || '').split(/[,，、\n]/).map(x => x.trim()).filter(Boolean).slice(0, 12);
      const n = kids.length, step = Math.min(320, 1700 / Math.max(1, n)), kfs = n > 6 ? Math.max(32, Math.min(42, step / 4.2)) : 44;
      let starNode = null;
      kids.forEach((k, i) => {
        const kn = node(k, h.cx + (i - (n - 1) / 2) * step, Y[3], 'main', kfs);
        link(n3, kn, 3.5 + i * .12); pop(kn, 4.0 + i * .12);
        if (k === f.star) starNode = kn;
      });
      if (starNode) {
        const ring = new PIXI.Graphics().roundRect(-starNode.w / 2 - 10, -NH / 2 - 10, starNode.w + 20, NH + 20, NH / 2 + 10).stroke({ width: 5, color: gold });
        ring.x = starNode.x; ring.y = starNode.y; ring.alpha = 0; nodes.addChildAt(ring, 0);
        const halo = h.glow(starNode.w * .9, gold, .55); halo.anchor.set(.5); halo.x = ring.x; halo.y = ring.y; halo.alpha = 0; lines.addChild(halo);
        const note = h.T(f.note, 36, { w: 700, fill: gold }); note.x = ring.x; note.y = ring.y + 86; note.alpha = 0; s.addChild(note);
        tl.fromTo(ring, { alpha: 0, sc: 1.4 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(2)' }, 5.0);
        tl.fromTo(note, { alpha: 0, y: ring.y + 110 }, { alpha: 1, y: ring.y + 86, duration: .5, ease: 'power2.out' }, 5.2);
        h.tick(tt => { if (tt > 5.4) { halo.alpha = .5 + Math.sin((tt - 5.4) * 3) * .2; ring.sc = 1 + Math.sin((tt - 5.4) * 3) * .02; } else halo.alpha = Math.max(0, (tt - 5) / .4) * .5; });
      }
      if (f.verse) {
        const vs = h.T(f.verse, 34, { w: 400, fill: 0xFFFFFF }); vs.x = h.cx; vs.y = 1000; vs.alpha = 0; s.addChild(vs);
        if (vs.width > 1700) vs.sc = 1700 / vs.width;
        tl.to(vs, { alpha: .8, duration: .8 }, 5.6);
      }
      tl.set({}, {}, 9);
    },
    thumbT: 7,
  });

  /* 6. 保羅宣教路線 */
  MG.add({
    id: 'journey-route', cat: 'bible', title: '保羅宣教路線', sub: '抽象示意地圖：柔和色塊海陸，路線虛線逐段畫出、目前城市脈動。',
    use: '講解使徒行傳、聖經地理、宣教歷史；查經與聖經故事節目。', fit: '查經節目、聖經地理、宣教專題', dur: 11.5, alpha: false, bg: 'black', theme: 'gospel400',
    tags: ['虛線逐段畫出', 'Canvas 2D 地圖', '脈動節點', '示意圖'],
    fields: [
      { k: 'title', label: '標題', v: '保羅第一次宣教旅程' },
      { k: 'sub', label: '副標', v: '使徒行傳 13–14 章' },
      { k: 'cities', label: '城市（一行一個，依路線順序，最多 9 個）', v: '敘利亞的安提阿\n西流基\n撒拉米\n帕弗\n別加\n彼西底的安提阿\n以哥念\n路司得\n特庇', type: 'textarea' },
    ],
    prompt: `1. 滿版抽象示意地圖（不畫精確地形）：淺藍柔和色塊表示海（主色/副色調淡），米色柔和色塊表示陸地與島嶼，海岸帶淡淡陰影與白色細邊；淡淡經緯格線；地區名（小亞細亞、地中海、居比路、敘利亞）以大字低透明度標示。
2. 右上角深色圓角標題框：標題 50px 白字、副標 34px 強調色。左下角小字「示意圖」。
3. 0.8 秒：起點城市節點彈出（白色圓點＋主色外框），城市名深色字加白色描邊。
4. 1.4 秒起每 1.15 秒畫一段：主色虛線（線寬 6、虛線 18／間隔 12）沿微彎弧線逐步畫出（1 秒 power1.inOut），線頭有一顆發光點；畫到下一城時該城節點彈出（back.out(2.5)）。
5. 目前所在城市外圍有一圈主色光環不斷向外擴散淡出（每 0.8 秒一次），表示「現在在這裡」。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const gold = goldOf(t);
      const seaA = h.mix(t.c2, 0xFFFFFF, .55), seaB = h.mix(t.c1, 0xFFFFFF, .45);
      const route = lum(t.c1) < 140 ? t.c1 : 0xB3282D;
      const smooth = (x, P) => {
        const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        x.beginPath(); const s0 = m(P[P.length - 1], P[0]); x.moveTo(...s0);
        P.forEach((p, i) => { const q = m(p, P[(i + 1) % P.length]); x.quadraticCurveTo(p[0], p[1], q[0], q[1]); });
        x.closePath();
      };
      const MAIN = [[-500, -500], [2400, -500], [2400, 1600], [1490, 1600], [1480, 1160], [1455, 960], [1440, 800], [1425, 705], [1395, 668], [1330, 645], [1262, 672], [1200, 645], [1100, 692], [960, 672], [820, 652], [700, 640], [600, 612], [520, 592], [440, 565], [360, 588], [250, 612], [120, 632], [-80, 645], [-500, 660]];
      const CYP = [[700, 905], [760, 862], [860, 850], [960, 832], [1040, 816], [1120, 772], [1158, 782], [1092, 852], [1062, 892], [980, 932], [860, 952], [760, 942]];
      s.addChild(h.canvas(h.W, h.H, (x, w, hh) => {
        const g = x.createLinearGradient(0, 0, w * .3, hh); g.addColorStop(0, h.css(seaA)); g.addColorStop(1, h.css(seaB)); x.fillStyle = g; x.fillRect(0, 0, w, hh);
        x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5;
        for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * 192, 0); x.lineTo(i * 192 - 60, hh); x.stroke(); }
        for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 180); x.lineTo(w, i * 180 - 30); x.stroke(); }
        const land = (P) => {
          x.save(); x.shadowColor = 'rgba(20,40,60,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 8;
          const lg = x.createLinearGradient(0, 0, 0, hh); lg.addColorStop(0, '#F4EEDD'); lg.addColorStop(1, '#E3D6B8');
          x.fillStyle = lg; smooth(x, P); x.fill(); x.restore();
          x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; smooth(x, P); x.stroke();
          x.strokeStyle = 'rgba(120,100,70,.18)'; x.lineWidth = 14; smooth(x, P); x.stroke();
        };
        land(MAIN); land(CYP);
        x.textAlign = 'center'; x.textBaseline = 'middle';
        const lab = (s2, X, Y, sz, c, ls) => { x.font = `800 ${sz}px ${h.font}`; x.fillStyle = c; x.letterSpacing = ls + 'px'; x.fillText(s2, X, Y); };
        lab('小 亞 細 亞', 1260, 540, 64, 'rgba(110,90,60,.22)', 12);
        lab('地 中 海', 420, 860, 64, h.css(h.mix(t.c1, 0, .2), .3), 14);
        lab('居比路', 905, 893, 34, 'rgba(110,90,60,.5)', 4);
        lab('敘利亞', 1720, 820, 54, 'rgba(110,90,60,.25)', 10);
      }));
      /* 城市座標（示意） */
      const POS = [[1500, 640, 'r'], [1405, 682, 'bl'], [1066, 848, 'br'], [745, 905, 'b'], [432, 495, 'bl'], [500, 245, 't'], [760, 300, 'r'], [710, 420, 'l'], [985, 450, 'r']];
      const names = h.lines(f.cities).slice(0, POS.length);
      const C = names.map((nm, i) => ({ nm, x: POS[i][0], y: POS[i][1], side: POS[i][2] }));
      /* 路線取樣 */
      const samples = [[C[0].x, C[0].y]], segEnd = [0];
      for (let i = 1; i < C.length; i++) {
        const a = C[i - 1], b = C[i], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        const sg = i % 2 ? 1 : -1, cx = (a.x + b.x) / 2 - dy / L * L * .14 * sg, cy = (a.y + b.y) / 2 + dx / L * L * .14 * sg;
        for (let k = 1; k <= 30; k++) { const u = k / 30, v = 1 - u; samples.push([v * v * a.x + 2 * v * u * cx + u * u * b.x, v * v * a.y + 2 * v * u * cy + u * u * b.y]); }
        segEnd.push(samples.length - 1);
      }
      const cum = [0]; for (let i = 1; i < samples.length; i++) cum.push(cum[i - 1] + Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]));
      const at = d => {
        let lo = 0, hi = cum.length - 1; if (d <= 0) return samples[0]; if (d >= cum[hi]) return samples[hi];
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
        const k = (d - cum[lo]) / (cum[hi] - cum[lo] || 1); return [samples[lo][0] + (samples[hi][0] - samples[lo][0]) * k, samples[lo][1] + (samples[hi][1] - samples[lo][1]) * k];
      };
      const dash = new PIXI.Graphics(); s.addChild(dash);
      const head = h.glow(26, gold, 1); head.anchor.set(.5); head.alpha = 0; s.addChild(head);
      const pulse = new PIXI.Graphics(); s.addChild(pulse);
      const cityL = new PIXI.Container(); s.addChild(cityL);
      const st = { v: 0 };
      const T0 = 1.4, SP = 1.15;
      C.forEach((c, i) => {
        const n = new PIXI.Container(); n.x = c.x; n.y = c.y; cityL.addChild(n);
        n.addChild(h.circle(13, 0xFFFFFF, { stroke: route, sw: 5 }));
        const anc = { r: [0, .5], l: [1, .5], t: [.5, 1], b: [.5, 0], bl: [1, 0], br: [0, 0] }[c.side];
        const off = { r: [26, 0], l: [-26, 0], t: [0, -22], b: [0, 22], bl: [-14, 16], br: [14, 16] }[c.side];
        const lb = h.T(c.nm, 34, { w: 800, fill: 0x2A2118, stroke: 0xFFFFFF, sw: 8, anchor: anc }); lb.x = off[0]; lb.y = off[1]; n.addChild(lb);
        n.sc = 0;
        tl.to(n, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, i === 0 ? .8 : T0 + (i - 1) * SP + .9);
      });
      for (let i = 1; i < C.length; i++) tl.to(st, { v: i, duration: 1, ease: 'power1.inOut' }, T0 + (i - 1) * SP);
      /* 標題框 */
      const tb = new PIXI.Container(); tb.x = 1290; tb.y = 60; s.addChild(tb);
      const tt1 = h.T(f.title, 50, { w: 800, fill: 0xFFFFFF, anchor: [0, .5] }), tt2 = h.T(f.sub, 34, { w: 700, fill: gold, anchor: [0, .5] });
      const bw = Math.max(tt1.width, tt2.width) + 80; tb.x = Math.min(1290, h.W - 70 - bw);
      tb.addChild(h.R(bw, 150, t.dark, { r: 20, a: .85 })); tt1.x = 40; tt1.y = 52; tt2.x = 40; tt2.y = 108; tb.addChild(tt1, tt2);
      tl.fromTo(tb, { alpha: 0, y: 30 }, { alpha: 1, y: 60, duration: .6, ease: 'power2.out' }, .2);
      const mk = new PIXI.Container(); mk.x = 70; mk.y = 1010; s.addChild(mk);
      const mt = h.T('示意圖', 32, { w: 700, fill: 0x2A2118, anchor: [0, .5] }); mt.x = 22; mk.addChild(h.R(mt.width + 44, 52, 0xFFFFFF, { r: 26, a: .7 })); mt.y = 26; mk.addChild(mt);
      tl.set({}, {}, 11.5);
      h.tick(tt => {
        const seg = Math.floor(st.v), fr = st.v - seg;
        const L = seg >= C.length - 1 ? cum[cum.length - 1] : cum[segEnd[seg]] + (cum[segEnd[seg + 1]] - cum[segEnd[seg]]) * fr;
        dash.clear();
        if (L > 0) {
          for (let d = 0; d < L; d += 30) { const p = at(d), q = at(Math.min(d + 18, L)); dash.moveTo(p[0], p[1]).lineTo(q[0], q[1]); }
          dash.stroke({ width: 6, color: route, cap: 'round' });
        }
        const moving = st.v > 0 && st.v < C.length - 1 && fr > 0;
        const p = at(L); head.x = p[0]; head.y = p[1]; head.alpha = moving ? 1 : 0;
        const cur = Math.min(C.length - 1, Math.round(st.v) === st.v ? st.v : -1);
        pulse.clear();
        if (cur >= 0 && tt > .9) {
          const c = C[cur];
          for (let j = 0; j < 2; j++) {
            const k = ((tt * 1.25 + j * .5) % 1);
            pulse.circle(c.x, c.y, 16 + k * 46).stroke({ width: 4, color: route, alpha: (1 - k) * .8 });
          }
        }
      });
    },
    thumbT: 8.2,
  });

  /* 7. 七印七號七碗 */
  MG.add({
    id: 'seven-seals', cat: 'bible', title: '啟示錄結構圖', sub: '七印、七號、七碗三排節點依序亮起，第七個展開下一組。黑底金字講座風。',
    use: '啟示錄查經、末世論講座的結構說明。', fit: '聖經講座、查經節目（大衛鮑森講座風格）', dur: 9.5, alpha: false, bg: 'black', theme: 'winner',
    tags: ['節點依序點亮', '連結線逐段畫出', '黑底金字', '柔光'],
    fields: [
      { k: 'title', label: '標題', v: '啟示錄的三組「七」' },
      { k: 'rows', label: '三排（名稱|出處）', v: '七印|啟 6–8 章\n七號|啟 8–11 章\n七碗|啟 16 章', type: 'textarea' },
      { k: 'link', label: '連結說明', v: '第七個展開下一組' },
    ],
    prompt: `1. 黑色背景（近黑漸層＋中央微弱金色光暈），上方標題 60px 金色字。
2. 三排橫列，每排左側金色大字名稱（七印／七號／七碗，64px）與下方灰白出處；右側 7 個圓形節點（半徑 46px）等距排列，未亮時為金色細框、數字半透明。
3. 0.8 秒起每 0.28 秒點亮一個節點：實心金色圓從 1.4 倍縮回（back.out(2.5)），背後柔光亮起，數字變黑；同時節點之間的金線逐段畫出。
4. 第七印亮起後，一條金色折線從第七印往下、橫越、連到第七號的第一顆（0.7 秒 power2.inOut），中間標示「第七個展開下一組」；七號、七碗同樣方式。
5. 停留：所有亮起的節點柔光緩慢呼吸。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const gold = goldOf(t);
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .2), h.mix(t.c1, 0, .7)], { radial: true }));
      const amb = h.glow(800, gold, .12); amb.anchor.set(.5); amb.x = h.cx; amb.y = h.cy; amb.sy = .6; s.addChild(amb);
      const ti = h.T(f.title, 60, { w: 800, fill: gold, ls: 8 }); ti.x = h.cx; ti.y = 110; s.addChild(ti);
      tl.fromTo(ti, { alpha: 0, sc: 1.08 }, { alpha: 1, sc: 1, duration: .8, ease: 'power2.out' }, 0);
      const rows = h.lines(f.rows).slice(0, 3).map(r => r.split(/[|｜]/));
      const Y = [320, 590, 860], X0 = 560, DX = (1760 - X0) / 6, R = 46, IV = .28;
      const lines = new PIXI.Container(); s.addChild(lines);
      const layer = new PIXI.Container(); s.addChild(layer);
      const glows = [];
      let tcur = .8;
      rows.forEach((r, ri) => {
        const y = Y[ri];
        const nm = h.T(r[0], 64, { w: 800, fill: gold, anchor: [0, .5] }); nm.x = 130; nm.y = y - 20; s.addChild(nm);
        const rf = h.T(r[1] || '', 32, { w: 400, fill: 0xFFFFFF, anchor: [0, .5] }); rf.x = 132; rf.y = y + 42; rf.alpha = .7; s.addChild(rf);
        tl.fromTo(nm, { alpha: 0, x: 100 }, { alpha: 1, x: 130, duration: .5, ease: 'power2.out' }, tcur - .3);
        tl.fromTo(rf, { alpha: 0, x: 102 }, { alpha: .7, x: 132, duration: .5, ease: 'power2.out' }, tcur - .3);
        for (let i = 0; i < 7; i++) {
          const x = X0 + i * DX, n = new PIXI.Container(); n.x = x; n.y = y; layer.addChild(n);
          n.addChild(h.circle(R, 0x0A0A10, { stroke: gold, sw: 3 })); n.children[0].alpha = .9;
          const dn = h.T(String(i + 1), 44, { w: 800, fill: gold }); dn.alpha = .45; n.addChild(dn);
          const lit = new PIXI.Container(); lit.alpha = 0; n.addChild(lit);
          const gl = h.glow(R * 2.6, gold, .7); gl.anchor.set(.5); lines.addChild(gl); gl.x = x; gl.y = y; gl.alpha = 0;
          lit.addChild(h.circle(R, gold)); lit.addChild(h.T(String(i + 1), 46, { w: 800, fill: 0x101010 }));
          tl.fromTo(lit, { alpha: 0, sc: 1.4 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(2.5)' }, tcur);
          tl.to(gl, { alpha: .55, duration: .4 }, tcur);
          glows.push({ gl, at: tcur });
          if (i < 6) {
            const g = pathC(h, [[x + R + 6, y], [x + DX - R - 6, y]], { w: 3, color: gold, a: .8 }); lines.addChild(g);
            tl.to(g, { progress: 1, duration: IV, ease: 'none' }, tcur + .05);
          }
          tcur += IV;
        }
        if (ri < rows.length - 1) {
          const ym = (y + Y[ri + 1]) / 2 + 8, xa = X0 + 6 * DX;
          const g = pathC(h, [[xa, y + R + 6], [xa, ym], [X0, ym], [X0, Y[ri + 1] - R - 6]], { w: 3, color: gold, a: .75 }); lines.addChild(g);
          tl.to(g, { progress: 1, duration: .7, ease: 'power2.inOut' }, tcur);
          if (f.link) {
            const lb = new PIXI.Container(); lb.x = (xa + X0) / 2; lb.y = ym; s.addChild(lb);
            const lt = h.T(f.link, 32, { w: 700, fill: gold }); lb.addChild(h.R(lt.width + 40, 50, 0x0A0A10, { r: 25, c: true, stroke: gold, sw: 2 })); lb.addChild(lt);
            tl.fromTo(lb, { alpha: 0, sc: .8 }, { alpha: 1, sc: 1, duration: .4, ease: 'back.out(2)' }, tcur + .35);
          }
          tcur += .85;
        }
      });
      tl.set({}, {}, 9.5);
      h.tick(tt => { glows.forEach((g, i) => { if (tt > g.at + .5) g.gl.alpha = .45 + Math.sin(tt * 2.2 + i * .7) * .15; }); });
    },
    thumbT: 8.6,
  });

  /* 8. 禱告卡 */
  MG.add({
    id: 'prayer-card', cat: 'bible', title: '禱告卡', sub: '柔光中光束緩慢旋轉，光點聚成十字架，禱告文逐字淡入。',
    use: '節目結尾一同禱告、禱告專線、特會禱告時段。', fit: '禱告節目、主日崇拜、特會直播', dur: 9, alpha: false, bg: 'black', theme: 'gospel400',
    tags: ['光點聚合', '旋轉光束（add 混合）', '柔光', '逐字淡入'],
    fields: [
      { k: 'text', label: '禱告文（換行＝分行）', v: '親愛的天父，謝謝祢的愛與保守，\n求祢賜下平安，與我們同在。阿們。', type: 'textarea' },
      { k: 'sign', label: '落款', v: 'GOOD TV 與您一同禱告' },
    ],
    prompt: `1. 滿版深色背景（主色加黑的放射漸層），畫面上方中央一團強調色（金色）柔光。
2. 16 道金色光束以柔光中心為原點放射，以加亮（add）混合、透明度 0.2 左右，整組每秒緩慢旋轉 5 度；0–1.2 秒淡入。
3. 0.4–2.6 秒：約 200 顆金色光點從四周（半徑 700px 內）以 power3.inOut 聚向十字架形狀的位置，每顆起始時間隨機錯開 0–0.8 秒。
4. 2.4–3.2 秒：一個實心柔光十字架（金白色、外發光 40px）淡入，光點之後持續閃爍。
5. 3.0 秒起：禱告文（54px 白字、行距 1.7）逐字淡入上移 16px（每字 0.05 秒間隔）；最後落款（36px 強調色）淡入。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const gold = goldOf(t), CX = h.cx, CY = 330;
      s.addChild(h.canvas(h.W, h.H, (x, w, hh) => {
        const g = x.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, w / 2); g.addColorStop(0, h.css(h.mix(t.c1, 0, .35))); g.addColorStop(1, h.css(h.mix(t.c1, 0, .92))); x.fillStyle = g; x.fillRect(0, 0, w, hh);
        const d = x.createLinearGradient(0, hh - 520, 0, hh); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = d; x.fillRect(0, hh - 520, w, 520);
      }));
      const rr = h.rnd;
      /* 16 道光束先畫進一張半解析度貼圖，再整張旋轉（比 16 張大貼圖疊加省效能） */
      const rays = h.canvas(1400, 1400, (x) => {
        x.translate(700, 700);
        for (let i = 0; i < 16; i++) {
          const len = 650 * (.8 + rr() * .6), wd = (i % 2 ? .6 : 1.2) * 35, a = .12 + (i % 3) * .06;
          x.save(); x.rotate(i / 16 * Math.PI * 2);
          const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(255,255,255,${Math.min(1, a * 2.6)})`); g.addColorStop(.5, `rgba(255,255,255,${a * .8})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, -wd); x.lineTo(len, wd); x.closePath(); x.fill(); x.restore();
        }
      });
      rays.anchor.set(.5); rays.scale.set(2); rays.x = CX; rays.y = CY; rays.alpha = 0; rays.tint = gold; rays.blendMode = 'add'; s.addChild(rays);
      const core = h.glow(520, gold, .55); core.anchor.set(.5); core.x = CX; core.y = CY; core.blendMode = 'add'; core.alpha = 0; s.addChild(core);
      tl.to(rays, { alpha: 1, duration: 1.2, ease: 'power2.out' }, 0);
      tl.to(core, { alpha: .8, duration: 1.2, ease: 'power2.out' }, 0);
      const cross = h.canvas(560, 640, (x) => {
        x.shadowColor = h.css(gold, 1); x.shadowBlur = 40; x.fillStyle = h.css(h.mix(gold, 0xFFFFFF, .7));
        x.beginPath(); x.roundRect(252, 80, 56, 480, 6); x.fill(); x.beginPath(); x.roundRect(120, 190, 320, 56, 6); x.fill();
      });
      cross.anchor.set(.5); cross.x = CX; cross.y = CY; cross.alpha = 0; s.addChild(cross);
      /* 光點目標：十字架形狀 */
      const tg = [];
      for (let y = -228; y <= 228; y += 15) for (let x = -24; x <= 24; x += 16) tg.push([x, y]);
      for (let y = -118; y <= -70; y += 16) for (let x = -158; x <= 158; x += 15) if (Math.abs(x) > 30) tg.push([x, y]);
      const dots = new PIXI.Container(); dots.x = CX; dots.y = CY; s.addChild(dots);
      const dtex = h.glow(12, 0xFFFFFF, 1).texture;
      const D = tg.map(([x, y]) => {
        const d = new PIXI.Sprite(dtex); d.anchor.set(.5); d.tint = h.mix(gold, 0xFFFFFF, .4); d.blendMode = 'add';
        const a = rr() * Math.PI * 2, r = 250 + rr() * 500; d.x = Math.cos(a) * r; d.y = Math.sin(a) * r * .7; d.alpha = 0; d.sc = .6 + rr() * .8; dots.addChild(d);
        const st = .4 + rr() * .8;
        tl.to(d, { x, y, alpha: 1, duration: 1.4, ease: 'power3.inOut' }, st);
        d.ph = rr() * 6; return d;
      });
      tl.to(cross, { alpha: .95, duration: .8, ease: 'power2.out' }, 2.4);
      const txt = h.para(f.text, 54, { w: 400, fill: 0xFFFFFF, lh: 1.7, shadow: true }); fitW(txt, 1640); txt.x = CX; txt.y = 790; s.addChild(txt);
      const n = txt.items.length, stg = Math.min(.05, 2.6 / Math.max(1, n));
      txt.items.forEach((c, i) => { c.alpha = 0; tl.fromTo(c, { alpha: 0, y: 16 }, { alpha: 1, y: 0, duration: .6, ease: 'power2.out' }, 3 + i * stg); });
      const sg = h.T(f.sign, 36, { w: 700, fill: gold, ls: 6 }); sg.x = CX; sg.y = 960; sg.alpha = 0; s.addChild(sg);
      tl.to(sg, { alpha: 1, duration: .8 }, 3 + n * stg + .4);
      tl.set({}, {}, 9);
      h.tick(tt => {
        rays.rotation = tt * 5 * Math.PI / 180;
        if (tt > 2.2) D.forEach(d => { d.alpha = .55 + .45 * Math.sin(tt * 3 + d.ph); });
        if (tt > 3.2) cross.alpha = .88 + Math.sin(tt * 1.5) * .07;
      });
    },
    thumbT: 7,
  });
})();
