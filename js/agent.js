/* =====================================================================
   AI Agent 統籌 MG：網頁即時動畫（GSAP 時間軸 + PixiJS 繪圖）
   - 旁白 mp3 為主時鐘；時間點讀 assets/agent/timing_kore.json（各場景起訖、逐句時間）
   - 動畫狀態全部是「時間的函式」：任何時間點都可以直接跳轉、倒退
   - 場景：S0 開場／S1 環節地圖／S2 各自為政／S3 Agent 登場／S4 八成與兩成／S5 結尾
   ===================================================================== */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const FONT = 'LINE Seed TW';
  const FALL = [FONT, 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', 'Microsoft JhengHei', 'sans-serif'];
  await Promise.all(['400', '700', '800'].map(w => document.fonts.load(`${w} 40px "${FONT}"`, '字A1')));
  const TM = await (await fetch('assets/agent/timing_kore.json')).json();
  const W = 1920, H = 1080;

  const PCP = PIXI.Container.prototype;
  if (!Object.getOwnPropertyDescriptor(PCP, 'sc')) Object.defineProperty(PCP, 'sc', { get() { return this.scale.x; }, set(v) { this.scale.set(v); }, configurable: true });

  const C = { navy: 0x0B1730, card: 0x14214F, blue: 0x1450B8, sky: 0x2F86E8, orange: 0xFF8A2B, white: 0xFFFFFF, ink: 0x16213A, gray: 0x8A97B2, soft: 0xB7C4E4, line: 0x2A3A66, green: 0x2FA84F, gold: 0xF2C14E, red: 0xE5484D, purple: 0x8E7CFF, teal: 0x2EC4B6 };
  const T = (str, size = 32, fill = C.white, w = '700', ax = 0, ay = 0, o = {}) => {
    const t = new PIXI.Text({ text: str, style: { fontFamily: FALL, fontSize: size, fill, fontWeight: w, align: o.align || 'left', wordWrap: !!o.wrap, breakWords: !!o.wrap, wordWrapWidth: o.wrap || 0, lineHeight: size * (o.lh || 1.35), letterSpacing: o.ls || 0 }, resolution: 2 });
    t.anchor.set(ax, ay); return t;
  };
  const R = (w, h, color, r = 0, a = 1, stroke) => { const g = new PIXI.Graphics().roundRect(0, 0, w, h, r).fill({ color, alpha: a }); if (stroke) g.stroke(stroke); return g; };
  const circ = (r, color, a = 1, stroke) => { const g = new PIXI.Graphics().circle(0, 0, r).fill({ color, alpha: a }); if (stroke) g.stroke(stroke); return g; };
  const place = (o, x, y) => { o.x = x; o.y = y; return o; };

  /* ---------- 時間對位：用「句子裡的關鍵字」換算成旁白時間（標點算停頓） ---------- */
  const cw = ch => ch === '，' ? 2.4 : ch === '、' ? 1.3 : /[。：！？]/.test(ch) ? 3 : /[A-Za-z]/.test(ch) ? .7 : 1;
  const at = (ci, sub, d = 0) => {
    const [a, b, txt] = TM.cues[ci]; const i = txt.indexOf(sub); if (i < 0) return a + d;
    let tot = 0, pre = 0; [...txt].forEach((ch, k) => { tot += cw(ch); if (k < i) pre += cw(ch); });
    return a + (b - a) * (pre / tot) + d;
  };

  /* ---------- Pixi 舞台 ---------- */
  const app = new PIXI.Application();
  await app.init({ canvas: $('#agCv'), width: W, height: H, background: 0x0B1730, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), preference: 'webgl' });
  const bgc = document.createElement('canvas'); bgc.width = bgc.height = 64;
  { const x = bgc.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, '#0B1730'); g.addColorStop(1, '#17275F'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const bg = new PIXI.Sprite(PIXI.Texture.from(bgc)); bg.width = W; bg.height = H; app.stage.addChild(bg);
  const grid = new PIXI.Graphics(); for (let x = 60; x < W; x += 60) for (let y = 60; y < H; y += 60) grid.circle(x, y, 1.6); grid.fill({ color: 0xffffff, alpha: .07 }); app.stage.addChild(grid);
  const glowA = circ(420, C.sky, .1), glowB = circ(360, C.orange, .07); app.stage.addChild(glowA, glowB);
  const layer = new PIXI.Container(); app.stage.addChild(layer);

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
  const ups = [];               // 每格依時間重畫的函式
  ups.push(t => { glowA.x = 420 + Math.sin(t * .17) * 120; glowA.y = 300 + Math.cos(t * .13) * 80; glowB.x = 1550 + Math.cos(t * .15) * 110; glowB.y = 820 + Math.sin(t * .11) * 70; });

  const scene = (id, build) => {
    const [a, b] = TM.scenes[id]; const c = new PIXI.Container(); c.alpha = 0; layer.addChild(c);
    const first = id === 'S0', last = id === 'S5';
    tl.fromTo(c, { alpha: 0 }, { alpha: 1, duration: first ? .5 : .45, ease: 'none' }, first ? 0 : a - .05);
    if (!last) tl.to(c, { alpha: 0, duration: .4, ease: 'none' }, b - .3);
    build(c, a, b); return c;
  };
  const title = (c, text, t, size = 60) => {
    const tx = T(text, size, C.white, '800', 0, .5); place(tx, 110, 108);
    const bar = R(120, 8, C.orange, 4); place(bar, 110, 150);
    c.addChild(tx, bar);
    tl.fromTo(tx, { alpha: 0, x: 60 }, { alpha: 1, x: 110, duration: .6 }, t);
    tl.fromTo(bar, { alpha: 0, x: 40 }, { alpha: 1, x: 110, duration: .6 }, t + .08);
  };
  const pop = (o, t, s = 1.1, d = .16) => tl.fromTo(o, { sc: 1 }, { sc: s, duration: d, yoyo: true, repeat: 1, ease: 'power1.out' }, t);

  /* ---------- 共用元件 ---------- */
  const TOOLS = [['💬', '轉錄', C.sky], ['✂️', '剪輯', C.teal], ['🎨', '生圖', C.purple], ['🎙️', '配音', C.gold], ['✨', '動畫', C.orange], ['📤', '輸出', 0x6FB3FF]];
  const island = ([ic, label, color]) => {
    const o = new PIXI.Container(); const inner = new PIXI.Container(); o.inner = inner;
    const shadow = new PIXI.Graphics().ellipse(0, 104, 80, 15).fill({ color: 0x000000, alpha: .3 }); o.addChild(shadow, inner);
    inner.addChild(circ(80, C.card, 1, { width: 6, color }), T(ic, 66, C.white, '700', .5, .5));
    const lb = T(label, 32, C.white, '800', .5, .5); lb.y = 122; inner.addChild(lb);
    const ok = new PIXI.Container(); ok.addChild(circ(24, C.green, 1, { width: 4, color: 0x0B1730 }), T('✓', 28, C.white, '800', .5, .5)); place(ok, 62, -62); ok.alpha = 0;
    const warn = new PIXI.Container(); warn.addChild(circ(24, C.red, 1, { width: 4, color: 0x0B1730 }), T('!', 30, C.white, '800', .5, .5)); place(warn, 62, -62); warn.alpha = 0;
    inner.addChild(ok, warn); o.ok = ok; o.warn = warn; return o;
  };
  const human = () => {
    const c = new PIXI.Container(); const body = new PIXI.Container(); c.body = body; c.bob = 0; c.cond = 0;
    const g = new PIXI.Graphics();
    g.ellipse(0, 90, 36, 9).fill({ color: 0x000000, alpha: .3 });
    g.roundRect(-18, 42, 14, 46, 6).fill(0x2A3A66).roundRect(4, 42, 14, 46, 6).fill(0x2A3A66);
    g.roundRect(-28, -26, 56, 72, 20).fill(C.gold);
    g.circle(0, -54, 25).fill(0xFFD7B3);
    g.roundRect(-26, -84, 52, 18, 9).fill(0x3A2A1A);
    body.addChild(g);
    const armL = new PIXI.Graphics().roundRect(-6, -4, 13, 52, 6).fill(C.gold); armL.pivot.set(0, 0); place(armL, -34, -16);
    const armR = new PIXI.Graphics().roundRect(-6, -4, 13, 52, 6).fill(C.gold); place(armR, 34, -16);
    const baton = new PIXI.Graphics().roundRect(-2, 44, 5, 56, 2).fill(C.white); baton.alpha = 0; armR.addChild(baton);
    body.addChild(armL, armR); c.armL = armL; c.armR = armR; c.baton = baton;
    const carry = new PIXI.Container(); place(carry, 40, 26); body.addChild(carry); c.carry = carry;
    c.addChild(body); return c;
  };
  const tag = (txt, color, size = 30) => {
    const t = T(txt, size, C.white, '800', .5, .5); const w = t.width + 36, h = size * 1.7;
    const o = new PIXI.Container(); const bgp = R(w, h, color, h / 2); bgp.x = -w / 2; bgp.y = -h / 2; o.addChild(bgp, t); return o;
  };
  ups.push(t => { /* 搬運中的上下顛簸 */ for (const h of humans) h.body.y = -Math.abs(Math.sin(t * 10)) * 7 * h.bob; });
  const humans = [];

  /* =================================================================
     S0 開場：工序碎片飛進時間軸
     ================================================================= */
  scene('S0', (c, a) => {
    const items = [['📋', '企劃'], ['📝', '腳本'], ['🎥', '拍攝'], ['✂️', '剪輯'], ['💬', '字幕'], ['✨', '動畫'], ['🎵', '配樂'], ['📤', '發佈']];
    const q = T('一支影片，要走過多少環節', 88, C.white, '800', .5, .5); place(q, W / 2, 330); c.addChild(q);
    tl.fromTo(q, { alpha: 0, y: 360 }, { alpha: 1, y: 330, duration: .8 }, .5);
    const track = R(1500, 10, C.line, 5); place(track, 210, 625); c.addChild(track);
    const prog = R(1500, 10, C.orange, 5); place(prog, 210, 625); prog.pivot.x = 0; c.addChild(prog);
    const pg = { p: 0 }; ups.push(() => { prog.width = Math.max(1, 1500 * pg.p); });
    tl.fromTo(track, { alpha: 0 }, { alpha: 1, duration: .5 }, .6);
    tl.to(pg, { p: 1, duration: 1.5, ease: 'power2.inOut' }, 3.5);
    const starts = [[-300, 200, -.9], [W + 200, 900, .9], [200, 1300, 1], [W - 300, -200, -1], [700, -300, .8], [1300, 1350, -.8], [-250, 800, 1.1], [W + 250, 150, -1.1]];
    items.forEach(([ic, lb], i) => {
      const o = new PIXI.Container(); const d = circ(64, C.card, 1, { width: 5, color: i === 7 ? C.orange : C.sky });
      const e = T(ic, 58, C.white, '700', .5, .5); const l = T(lb, 30, C.white, '800', .5, .5); l.y = 100; o.addChild(d, e, l);
      const x = 210 + 1500 * i / 7; place(o, x, 630); o.alpha = 0; c.addChild(o);
      const [sx, sy, rot] = starts[i], t0 = .8 + i * .36;
      tl.fromTo(o, { x: sx, y: sy, rotation: rot, alpha: 0, sc: .5 }, { x, y: 630, rotation: 0, alpha: 1, sc: 1, duration: .9, ease: 'back.out(1.6)' }, t0);
    });
    const qm = T('？', 130, C.orange, '800', .5, .5); place(qm, W / 2 + 560, 330); qm.alpha = 0; c.addChild(qm);
    tl.fromTo(qm, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .5, ease: 'back.out(3)' }, 4.5);
  });

  /* =================================================================
     S1 環節地圖
     ================================================================= */
  scene('S1', (c, a) => {
    title(c, '每個環節，AI 都能幫上一部分', a + .45);
    const PH = [{ n: '前期', c: C.sky, k: 3 }, { n: '拍攝', c: C.gold, k: 1 }, { n: '後期', c: C.teal, k: 5 }, { n: '發佈', c: C.purple, k: 2 }];
    const NODES = [
      ['🔍', '查證', '找資料、整理重點', 'ok'], ['📝', '腳本', '寫稿、拆分鏡', 'ok'], ['🎨', '素材', '生圖、去背', 'ok'],
      ['🎥', '現場拍攝', '導演、攝影、主持', 'human'],
      ['💬', '字幕', '轉錄、校對、斷句', 'ok'], ['✂️', '剪輯', '對音軌、粗剪精剪', 'ok'], ['🎬', '挑鏡位', '依說話者換鏡', 'ok'], ['✨', '動畫', 'MG、單張圖解', 'ok'], ['🎵', '配樂', '配音、配樂、音效', 'ok'],
      ['📱', '短影音', '切條、封面、文案', 'try'], ['🌐', '多語字幕', '翻譯、字幕', 'try']];
    const CW = 136;
    const card = (n, color) => {
      const [ic, t, d, st] = n; const o = new PIXI.Container();
      const glow = new PIXI.Graphics().roundRect(-5, -5, CW + 10, 224, 22).stroke({ width: 5, color }); glow.alpha = 0;
      const bgc2 = R(CW, 214, C.card, 18, 1, { width: 3, color }); const dsc = circ(36, color, .22); place(dsc, CW / 2, 56);
      const e = T(ic, 42, C.white, '700', .5, .5); place(e, CW / 2, 57);
      const l = T(t, 26, C.white, '800', .5, .5); place(l, CW / 2, 116);
      const ds = T(d, 20, C.soft, '400', .5, 0, { wrap: CW - 14, align: 'center', lh: 1.25 }); place(ds, CW / 2, 138);
      const bd = new PIXI.Container();
      const bt = st === 'ok' ? '✓ 已實測' : st === 'try' ? '○ 可協助' : '👤 人為主';
      const bp = st === 'ok' ? R(CW - 14, 30, C.green, 15) : st === 'try' ? R(CW - 14, 30, 0x0B1730, 15, 1, { width: 2, color: 0x6B7BA8 }) : R(CW - 14, 30, C.gold, 15);
      const bx = T(bt, 17, st === 'human' ? C.ink : C.white, '800', .5, .5); place(bx, (CW - 14) / 2, 15); bd.addChild(bp, bx); bd.pivot.set((CW - 14) / 2, 15); place(bd, CW / 2, 214);
      o.addChild(glow, bgc2, dsc, e, l, ds, bd); o.glow = glow; o.badge = bd; o.pivot.set(CW / 2, 107); return o;
    };
    const gi = 14, gg = 40, cwd = CW; const gw = PH.map(p => p.k * cwd + (p.k - 1) * gi); const total = gw.reduce((s, v) => s + v, 0) + gg * 3; let x = (W - total) / 2;
    const cards = [], heads = []; let ni = 0;
    PH.forEach((p, pi) => {
      const hd = new PIXI.Container(); const hb = R(gw[pi], 54, p.c, 27); const ht = T(p.n, 28, pi === 1 ? C.ink : C.white, '800', .5, .5); place(ht, gw[pi] / 2, 27);
      hd.addChild(hb, ht); place(hd, x, 330); hd.alpha = 0; c.addChild(hd); heads.push(hd);
      for (let j = 0; j < p.k; j++) { const cd = card(NODES[ni++], p.c); place(cd, x + j * (cwd + gi) + CW / 2, 430 + 107); cd.alpha = .26; cd.scale.set(.94); c.addChild(cd); cards.push(cd); }
      x += gw[pi] + gg;
    });
    const show = (hd, t) => tl.fromTo(hd, { alpha: 0, y: 310 }, { alpha: 1, y: 330, duration: .45 }, t);
    const lit = (cd, t, full = 1) => {
      tl.to(cd, { alpha: full, duration: .4 }, t); tl.fromTo(cd, { sc: .94 }, { sc: 1, duration: .5, ease: 'back.out(2.4)' }, t);
      tl.fromTo(cd.glow, { alpha: 0 }, { alpha: .95, duration: .18, ease: 'none' }, t).to(cd.glow, { alpha: .28, duration: .7 }, t + .2);
    };
    show(heads[0], at(1, '前期') - .1); lit(cards[0], at(1, '查證')); lit(cards[1], at(1, '腳本')); lit(cards[2], at(1, '素材'));
    show(heads[1], at(2, '拍攝') - .1); lit(cards[3], at(2, '現場')); pop(cards[3].badge, at(2, '由人'), 1.18, .22);
    show(heads[2], at(3, '後期') - .1);
    ['字幕', '剪輯', '挑鏡位', '動畫', '配樂'].forEach((w, i) => lit(cards[4 + i], at(3, w)));
    for (let i = 0; i < 5; i++) tl.fromTo(cards[4 + i].glow, { alpha: .28 }, { alpha: 1, duration: .25, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at(3, '每一個環節') + i * .12);
    show(heads[3], at(4, '發佈') - .1); lit(cards[9], at(4, 'AI'), .85); lit(cards[10], at(4, '協助'), .85);
    // 圖例
    const leg = new PIXI.Container(); c.addChild(leg); leg.alpha = 0;
    [[R(110, 30, C.green, 15), '✓ 已實測', '我們實際做過', 480], [R(110, 30, 0x0B1730, 15, 1, { width: 2, color: 0x6B7BA8 }), '○ 可協助', '尚未實測', 960], [R(110, 30, C.gold, 15), '👤 人為主', '由人主導', 1440]].forEach(([bp, bt, ds, cx], i) => {
      const bx = T(bt, 17, i === 2 ? C.ink : C.white, '800', .5, .5); place(bp, cx - 150, 765); place(bx, cx - 95, 780);
      const tt = T(ds, 24, C.soft, '700', 0, .5); place(tt, cx - 28, 780); leg.addChild(bp, bx, tt);
    });
    tl.fromTo(leg, { alpha: 0 }, { alpha: 1, duration: .6 }, a + 3.2);
  });

  /* =================================================================
     S2 各自為政：分開的小島＋人當搬運工
     ================================================================= */
  const P2 = [[300, 540], [640, 350], [1010, 600], [1370, 380], [1640, 650], [860, 745]];
  scene('S2', (c, a) => {
    title(c, '每個工具都很強，但要靠人一個一個接', a + .4);
    const dash = new PIXI.Graphics(); c.addChild(dash);
    const dl = { p: 0 };
    ups.push(() => {
      dash.clear(); if (dl.p <= 0) return;
      for (let i = 0; i < 4; i++) {
        const [x0, y0] = P2[i], [x1, y1] = P2[i + 1]; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), n = Math.floor(L / 26);
        for (let k = 0; k < n; k++) { const f0 = k / n, f1 = (k + .5) / n; if (f0 > dl.p) break; dash.moveTo(x0 + dx * f0, y0 + dy * f0).lineTo(x0 + dx * f1, y0 + dy * f1); }
      }
      dash.stroke({ width: 4, color: 0x4A5C8F, alpha: .7 });
    });
    tl.to(dl, { p: 1, duration: 1.6, ease: 'none' }, at(5, '每個工具') + .6);
    const isl = P2.map((p, i) => { const o = island(TOOLS[i]); place(o, p[0], p[1]); o.alpha = 0; c.addChild(o); tl.fromTo(o, { alpha: 0, sc: .4 }, { alpha: 1, sc: 1, duration: .55, ease: 'back.out(2)' }, at(5, '每個工具') - .2 + i * .22); return o; });
    ups.push(t => isl.forEach((o, i) => { o.inner.y = Math.sin(t * 1.3 + i * 1.1) * 7; }));
    const hm = human(); humans.push(hm); hm.scale.set(.95);
    const spot = i => [P2[i][0] - 112, P2[i][1] + 44];
    place(hm, ...spot(0)); hm.alpha = 0; c.addChild(hm);
    const file = T('📄', 50, C.white, '700', .5, .5); hm.carry.addChild(file);
    const hop = (i, j, t, d) => {
      tl.to(hm, { x: spot(j)[0], y: spot(j)[1], duration: d, ease: 'power1.inOut' }, t);
      tl.set(hm, { bob: 1 }, t).set(hm, { bob: 0 }, t + d);
      pop(isl[j], t + d, 1.09, .14);
    };
    const t0 = at(6, '檔案');
    tl.fromTo(hm, { alpha: 0 }, { alpha: 1, duration: .3 }, t0 - .15);
    hop(0, 1, t0 + .1, .8); hop(1, 2, t0 + 1.05, .8); hop(2, 3, t0 + 2.0, .8);
    const td = Math.max(at(6, '漏了'), t0 + 3.1);
    const lost = tag('漏接了！', C.red, 34); place(lost, P2[3][0], P2[3][1] - 150); lost.alpha = 0; c.addChild(lost);
    tl.to(file, { y: 110, rotation: 1.3, alpha: 0, duration: .7, ease: 'power2.in' }, td);
    tl.fromTo(lost, { alpha: 0, sc: .4 }, { alpha: 1, sc: 1, duration: .4, ease: 'back.out(3)' }, td + .15);
    tl.set(file, { y: 0, rotation: 0, alpha: 1 }, td + .9);
    const tb = Math.max(at(6, '搬錯版本'), td + 1.0);
    hop(3, 4, td + .9, Math.max(.7, tb - td - .9));
    const wrong = tag('v2 ≠ v5　版本不一致', C.red, 30); place(wrong, P2[4][0], P2[4][1] - 150); wrong.alpha = 0; c.addChild(wrong);
    tl.fromTo(wrong, { alpha: 0, sc: .4 }, { alpha: 1, sc: 1, duration: .4, ease: 'back.out(3)' }, tb + .05);
    tl.fromTo(wrong, { rotation: -.05 }, { rotation: .05, duration: .09, yoyo: true, repeat: 5, ease: 'none' }, tb + .3);
  });

  /* =================================================================
     S3 Agent 登場：總指揮調度
     ================================================================= */
  const HUB = [960, 500];
  const R3 = [0, 60, 120, 180, 240, 300].map(d => [HUB[0] + 640 * Math.cos(d * Math.PI / 180), HUB[1] + 210 * Math.sin(d * Math.PI / 180)]);
  scene('S3', (c, a, b) => {
    title(c, 'AI Agent：這條流程的總指揮', a + .4);
    const lines = new PIXI.Graphics(); c.addChild(lines);
    const lp = TOOLS.map(() => ({ p: 0 })); const flow = { a: 0, boost: 0 };
    const isl = TOOLS.map((tv, i) => { const o = island(tv); place(o, ...P2[i]); c.addChild(o); return o; });
    isl.forEach((o, i) => tl.to(o, { x: R3[i][0], y: R3[i][1], duration: 1.4, ease: 'power3.inOut' }, a + .7 + i * .08));
    const hub = new PIXI.Container(); place(hub, ...HUB); hub.alpha = 0; c.addChild(hub);
    const rings = [0, 1, 2].map(() => { const g = new PIXI.Graphics().circle(0, 0, 112).stroke({ width: 4, color: C.orange }); hub.addChild(g); return g; });
    hub.addChild(circ(142, C.orange, .22), circ(112, C.orange, 1, { width: 6, color: 0xFFD7B3 }));
    const hl = T('AI Agent', 36, C.white, '800', .5, .5); hl.y = -12; const hs = T('總指揮', 24, 0xFFF1E2, '700', .5, .5); hs.y = 28; hub.addChild(hl, hs);
    tl.fromTo(hub, { alpha: 0, sc: .2 }, { alpha: 1, sc: 1, duration: .8, ease: 'back.out(2.2)' }, a + .25);
    const pk = TOOLS.map((_, i) => [0, 1, 2].map(j => { const g = circ(j === 2 ? 8 : 10, j % 2 ? C.sky : C.orange, 1); c.addChild(g); return g; }));
    const hubEdge = (tx, ty, r = 112) => { const d = Math.hypot(tx - HUB[0], ty - HUB[1]); return [HUB[0] + (tx - HUB[0]) * r / d, HUB[1] + (ty - HUB[1]) * r / d]; };
    ups.push(t => {
      lines.clear();
      isl.forEach((o, i) => {
        const [sx, sy] = hubEdge(o.x, o.y), [ex, ey] = hubEdge(o.x, o.y, Math.hypot(o.x - HUB[0], o.y - HUB[1]) - 100);
        const p = lp[i].p; if (p > 0) lines.moveTo(sx, sy).lineTo(sx + (ex - sx) * p, sy + (ey - sy) * p);
        pk[i].forEach((g, j) => {
          const f = ((t * .42 + i * .17 + j / 3) % 1), dir = j % 2 ? 1 - f : f;
          g.x = sx + (ex - sx) * dir; g.y = sy + (ey - sy) * dir; g.alpha = (j === 2 ? flow.boost : 1) * flow.a * (p >= 1 ? 1 : 0); g.visible = g.alpha > .01;
        });
        o.inner.y = Math.sin(t * 1.3 + i * 1.1) * 6;
      });
      lines.stroke({ width: 5, color: 0x4A6CC0, alpha: .75 });
      rings.forEach((g, j) => { const f = ((t * .5 + j / 3) % 1); g.scale.set(1 + f * .9); g.alpha = (1 - f) * .4; });
    });
    lp.forEach((o, i) => tl.to(o, { p: 1, duration: .8, ease: 'power2.out' }, a + 2.0 + i * .1));
    tl.to(flow, { a: 1, duration: .6, ease: 'none' }, a + 3.4);
    // 四個動作
    const steps = ['① 讀懂需求', '② 拆成任務', '③ 調度工具', '④ 自己檢查']; const keys = ['讀懂', '拆成', '調度', '自己檢查'];
    const chips = steps.map((s, i) => {
      const o = new PIXI.Container(); const bgp = R(290, 64, C.card, 32, 1, { width: 3, color: C.line }); const tx = T(s, 30, C.soft, '800', .5, .5); place(tx, 145, 32); o.addChild(bgp, tx);
      place(o, 324 + i * 314, 868); o.alpha = 0; c.addChild(o); o.bgp = bgp; o.tx = tx; return o;
    });
    const stepT = keys.map(k => at(8, k));
    chips.forEach((o, i) => {
      tl.fromTo(o, { alpha: 0, y: 888 }, { alpha: .55, y: 868, duration: .5 }, a + 4.0 + i * .1);
      tl.to(o, { alpha: 1, duration: .25 }, stepT[i] - .05); pop(o, stepT[i], 1.08, .2);
      const bgf = R(290, 64, C.orange, 32); bgf.alpha = 0; o.addChildAt(bgf, 1); tl.to(bgf, { alpha: 1, duration: .25 }, stepT[i] - .05);
      tl.set(o.tx.style, { fill: 0xFFFFFF }, stepT[i] - .05);
    });
    // ① 需求飛進 Agent
    const need = T('📄', 60, C.white, '700', .5, .5); c.addChild(need); need.alpha = 0;
    tl.fromTo(need, { x: 120, y: 420, sc: 1.2 }, { x: HUB[0], y: HUB[1], sc: .3, duration: .8, ease: 'power2.in' }, stepT[0]);
    tl.set(need, { alpha: 1 }, stepT[0]).set(need, { alpha: 0 }, stepT[0] + .8);
    // ② 拆成任務
    isl.forEach((o, i) => {
      const dot = circ(13, C.gold); c.addChild(dot); dot.alpha = 0;
      tl.fromTo(dot, { x: HUB[0], y: HUB[1] }, { x: R3[i][0], y: R3[i][1] - 20, duration: .7, ease: 'power2.inOut' }, stepT[1] + i * .09);
      tl.set(dot, { alpha: 1 }, stepT[1] + i * .09).set(dot, { alpha: 0 }, stepT[1] + i * .09 + .75);
      // ③ 調度：流量加強
      pop(o, stepT[2] + i * .08, 1.07, .16);
      // ④ 檢查
      tl.fromTo(o.ok, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(3)' }, stepT[3] + i * .12);
    });
    tl.to(flow, { boost: 1, duration: .5, ease: 'none' }, stepT[2]);
    // 發現不對，退回重做（生圖）
    const tw = at(9, '發現不對'), bi = 2;
    tl.to(isl[bi].ok, { alpha: 0, duration: .15 }, tw).fromTo(isl[bi].warn, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(3)' }, tw);
    const rp = circ(14, C.red); c.addChild(rp); rp.alpha = 0;
    const [ix, iy] = [R3[bi][0], R3[bi][1]];
    tl.fromTo(rp, { x: ix, y: iy }, { x: HUB[0], y: HUB[1], duration: .6, ease: 'power2.inOut' }, tw + .25);
    tl.set(rp, { alpha: 1 }, tw + .25).to(rp, { x: ix, y: iy, duration: .6, ease: 'power2.inOut' }, tw + .95).set(rp, { alpha: 0 }, tw + 1.6);
    const rt = at(9, '重做'); const rk = tag('退回重做', C.red, 28); place(rk, ix, iy - 140); rk.alpha = 0; c.addChild(rk);
    tl.fromTo(rk, { alpha: 0, sc: .4 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(3)' }, tw + .2).to(rk, { alpha: 0, duration: .3 }, tw + 1.7);
    tl.to(isl[bi].warn, { alpha: 0, duration: .15 }, tw + 1.6).fromTo(isl[bi].ok, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(3)' }, tw + 1.6);
    // 觀察
    const to = at(10, '我們實測');
    chips.forEach(o => tl.to(o, { alpha: 0, duration: .35 }, to - .1));
    const cap = new PIXI.Container(); const cb = R(800, 104, C.card, 26, 1, { width: 3, color: C.orange }); place(cb, -400, -52);
    const c1 = T('我們的觀察：判斷越準，銜接越順', 38, C.white, '800', .5, .5); c1.y = -14; const c2 = T('實測觀察，不是統計數字', 22, C.soft, '700', .5, .5); c2.y = 26; cap.addChild(cb, c1, c2);
    place(cap, 1380, 125); cap.alpha = 0; c.addChild(cap);
    tl.fromTo(cap, { alpha: 0, y: 150 }, { alpha: 1, y: 125, duration: .6 }, to + .15);
  });

  /* =================================================================
     S4 八成與兩成
     ================================================================= */
  scene('S4', (c, a) => {
    title(c, 'AI 八成，加上人的兩成把關', a + .4);
    const RC = [560, 570], RR = 215, TH = 46;
    const ring = new PIXI.Graphics(); place(ring, ...RC); c.addChild(ring);
    const st = { ai: 0, hu: 0, show: 0 };
    const big = T('0%', 112, C.white, '800', .5, .5); place(big, RC[0], RC[1] - 22); const sm = T('AI 產出', 30, C.soft, '700', .5, .5); place(sm, RC[0], RC[1] + 62); c.addChild(big, sm);
    const arc = (g, a0, a1, color) => { if (a1 - a0 < .002) return; g.moveTo(Math.cos(a0) * RR, Math.sin(a0) * RR); g.arc(0, 0, RR, a0, a1); g.stroke({ width: TH, color, cap: 'butt' }); };
    const A0 = -Math.PI / 2;
    ups.push(() => {
      ring.clear(); ring.circle(0, 0, RR).stroke({ width: TH, color: 0x1D2C5E });
      arc(ring, A0, A0 + Math.PI * 2 * st.ai, C.sky); arc(ring, A0 + Math.PI * 2 * st.ai, A0 + Math.PI * 2 * (st.ai + st.hu), C.gold);
      const tot = Math.round((st.ai + st.hu) * 100) + '%'; if (big.text !== tot) big.text = tot;
      const lb = st.hu >= .199 ? '成片完成' : st.hu > .001 ? 'AI ＋ 人把關' : 'AI 產出'; if (sm.text !== lb) sm.text = lb;
      const fc = st.hu >= .199 ? C.gold : C.white; if (big.style.fill !== fc) big.style.fill = fc;
    });
    tl.fromTo(ring, { alpha: 0 }, { alpha: 1, duration: .5 }, a + .5);
    const t8 = at(11, '八成');
    tl.to(st, { ai: .8, duration: 2.4, ease: 'power2.out' }, t8 - .2);
    const hyp = tag('工作假設，不是統計數字', C.blue, 28); place(hyp, RC[0], RC[1] + RR + 78); hyp.alpha = 0; c.addChild(hyp);
    tl.fromTo(hyp, { alpha: 0, y: RC[1] + RR + 98 }, { alpha: 1, y: RC[1] + RR + 78, duration: .5 }, at(11, '工作假設') - .1);
    const FL = [['經文人名', '讀音、拼寫、出處逐字確認'], ['數據來源', '數字與圖表確認出處'], ['鏡位節奏', '抽格核對畫面與說話者'], ['節目調性', '像不像這個節目'], ['版權', '素材、音樂、AI 生成內容能否使用']];
    FL.forEach(([t1, t2], i) => {
      const o = new PIXI.Container(); o.addChild(R(760, 96, C.card, 20, 1, { width: 3, color: C.gold }));
      const f = T('🚩', 40, C.white, '700', .5, .5); place(f, 54, 48); const x1 = T(t1, 36, C.white, '800', 0, .5); place(x1, 100, 32); const x2 = T(t2, 24, C.soft, '400', 0, .5); place(x2, 100, 70);
      o.addChild(f, x1, x2); place(o, 1000, 250 + i * 116); o.alpha = 0; c.addChild(o);
      const t = at(12, t1) - .05; tl.fromTo(o, { alpha: 0, x: 1060 }, { alpha: 1, x: 1000, duration: .5, ease: 'back.out(1.6)' }, t);
      tl.to(st, { hu: (i + 1) * .04, duration: .55, ease: 'power2.out' }, t + .1);
    });
  });

  /* =================================================================
     S5 結尾：搬運工 → 總指揮
     ================================================================= */
  scene('S5', (c, a, b) => {
    const hm = human(); humans.push(hm); hm.scale.set(2); place(hm, 430, 600); hm.alpha = 0; c.addChild(hm);
    const stack = new PIXI.Container(); hm.carry.addChild(stack);
    ['📄', '📄', '📄'].forEach((e, i) => { const t = T(e, 52, C.white, '700', .5, .5); place(t, i * 6 - 6, -34 - i * 14); t.rotation = (i - 1) * .12; stack.addChild(t); });
    tl.fromTo(hm, { alpha: 0, x: -150 }, { alpha: 1, x: 430, duration: 1.0, ease: 'power2.out' }, a + .3);
    tl.set(hm, { bob: 1 }, a + .3).set(hm, { bob: 0 }, a + 1.3);
    const tm = at(13, '搬運');
    tl.to(stack, { y: 120, alpha: 0, duration: .6, ease: 'power2.in' }, tm + .1);
    tl.to(hm, { cond: 1, duration: .4 }, tm + .5); tl.to(hm.baton, { alpha: 1, duration: .3 }, tm + .5);
    ups.push(t => { hm.armR.rotation = hm.cond * (-2.2 + Math.sin(t * 5) * .22); hm.armL.rotation = hm.cond * (.25 + Math.sin(t * 5 + 1) * .1); });
    const core = new PIXI.Container(); place(core, 1620, 470); core.alpha = 0; c.addChild(core);
    core.addChild(circ(104, C.orange, .22), circ(80, C.orange, 1, { width: 5, color: 0xFFD7B3 })); const cl = T('AI Agent', 26, C.white, '800', .5, .5); core.addChild(cl);
    tl.fromTo(core, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(2)' }, at(13, '設定目標') - .3);
    const CH = [['🎯', '設定目標', '設定目標'], ['🚩', '設好檢查點', '設好檢查點'], ['📘', '把經驗寫成規範', '把經驗寫成規範']];
    const link = new PIXI.Graphics(); c.addChild(link); const lk = CH.map(() => ({ p: 0 }));
    const chs = CH.map(([ic, tx, key], i) => {
      const o = new PIXI.Container(); const w = 560; o.addChild(R(w, 88, C.card, 44, 1, { width: 3, color: i === 1 ? C.gold : C.sky }));
      const e = T(ic, 40, C.white, '700', .5, .5); place(e, 50, 44); const t = T(tx, 38, C.white, '800', 0, .5); place(t, 92, 44); o.addChild(e, t);
      place(o, 800, 290 + i * 130); o.alpha = 0; c.addChild(o);
      const tt = at(13, key) - .05; tl.fromTo(o, { alpha: 0, x: 740 }, { alpha: 1, x: 800, duration: .5, ease: 'back.out(1.6)' }, tt);
      tl.to(lk[i], { p: 1, duration: .5, ease: 'power2.out' }, tt + .3); return o;
    });
    ups.push(() => { link.clear(); CH.forEach((_, i) => { const y0 = 290 + i * 130 + 44; const p = lk[i].p; if (p > 0) link.moveTo(1360, y0).lineTo(1360 + (1540 - 1360) * p, 470 + (y0 - 470) * (1 - p) * .2); }); link.stroke({ width: 4, color: 0x6FB3FF, alpha: .8 }); });
    // 結尾金句：八成交給 AI，兩成由人把關
    const tf = TM.cues[14][0] - .25;
    [hm, core, link, ...chs].forEach(o => tl.to(o, { alpha: 0, duration: .45 }, tf));
    const fr = new PIXI.Graphics(); place(fr, 560, 520); c.addChild(fr); const fs = { ai: 0, hu: 0, a: 0 };
    ups.push(() => { fr.clear(); fr.alpha = fs.a; fr.circle(0, 0, 150).stroke({ width: 40, color: 0x1D2C5E }); const A = -Math.PI / 2, rr = 150;
      const seg = (p0, p1, col) => { if (p1 - p0 < .002) return; fr.moveTo(Math.cos(A + p0 * 6.2832) * rr, Math.sin(A + p0 * 6.2832) * rr); fr.arc(0, 0, rr, A + p0 * 6.2832, A + p1 * 6.2832); fr.stroke({ width: 40, color: col, cap: 'butt' }); };
      seg(0, fs.ai, C.sky); seg(fs.ai, fs.ai + fs.hu, C.gold); });
    tl.to(fs, { a: 1, duration: .4, ease: 'none' }, tf + .15).to(fs, { ai: .8, duration: 1.0, ease: 'power2.out' }, tf + .3).to(fs, { hu: .2, duration: .6, ease: 'power2.out' }, at(14, '兩成') - .05);
    const l1 = T('八成交給 AI', 108, 0x6FB3FF, '800', 0, .5); place(l1, 800, 440); const l2 = T('兩成由人把關', 108, C.gold, '800', 0, .5); place(l2, 800, 600); c.addChild(l1, l2);
    tl.fromTo(l1, { alpha: 0, x: 760 }, { alpha: 1, x: 800, duration: .6 }, at(14, '八成') - .05);
    tl.fromTo(l2, { alpha: 0, x: 760 }, { alpha: 1, x: 800, duration: .6 }, at(14, '兩成') - .05);
    const ft = T('GOODTV　AI 動態設計分享', 28, C.gray, '700', .5, .5); place(ft, W / 2, 900); ft.alpha = 0; c.addChild(ft);
    tl.to(ft, { alpha: .8, duration: .8 }, at(14, '把關') + .3);
  });

  tl.set({}, {}, TM.total + .6);

  /* ---------- 播放控制（旁白為主時鐘） ---------- */
  const audio = $('#agAudio'); audio.src = 'assets/agent/narration_kore.mp3';
  const total = TM.total; let playing = false, cur = 0;
  const NAMES = { S0: '開場', S1: '環節地圖', S2: '各自為政', S3: 'Agent 登場', S4: '八成與兩成', S5: '結尾' };
  const fmt = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const sceneList = Object.entries(TM.scenes);
  const sceneBox = $('#scenes'); sceneList.forEach(([id, [a]], i) => { const b = document.createElement('button'); b.innerHTML = `${NAMES[id]}<small>${fmt(a)}</small>`; b.onclick = () => seek(a + .02); b.dataset.id = id; sceneBox.appendChild(b); });
  const barEl = $('#bar'); sceneList.slice(1).forEach(([, [a]]) => { const m = document.createElement('b'); m.style.left = (a / total * 100) + '%'; barEl.appendChild(m); });
  let subOn = true;
  const cues = TM.cues.map(([a, b, t]) => [a, b, t.replace(/[，。]$/, '')]);
  const subEl = $('#sub');
  const fit = () => { subEl.style.fontSize = Math.max(13, $('#stage').clientWidth * .02) + 'px'; }; fit(); addEventListener('resize', fit);
  function ui(t) {
    $('#barFill').style.width = (Math.min(t, total) / total * 100) + '%'; $('#time').textContent = `${fmt(t)} / ${fmt(total)}`;
    const cue = cues.find(([a, b]) => t >= a - .05 && t <= b + .35); const tx = cue ? cue[2] : '';
    subEl.hidden = !(subOn && tx); if (tx) subEl.textContent = tx;
    const cs = sceneList.filter(([, [a]]) => t >= a - .01).pop(); sceneBox.querySelectorAll('button').forEach(b => b.classList.toggle('on', cs && b.dataset.id === cs[0]));
  }
  function renderAt(x) { cur = Math.max(0, Math.min(total + .5, x)); tl.time(cur, true); ups.forEach(f => f(cur)); ui(cur); }
  function seek(x) { x = Math.max(0, Math.min(total, x)); try { audio.currentTime = x; } catch (e) { } renderAt(x); }
  const setIcon = () => { $('#bPlay').textContent = playing ? '⏸' : '▶'; $('#poster').hidden = playing || cur > .3 && posterDone; };
  let posterDone = false;
  async function play() {
    if (cur >= total - .2 || !posterDone) seek(0); posterDone = true;
    try { await audio.play(); } catch (e) { console.warn('音訊無法播放', e); }
    playing = true; setIcon();
  }
  function pause() { audio.pause(); playing = false; setIcon(); }
  const toggle = () => playing ? pause() : play();
  app.ticker.add(() => {
    if (!playing) return;
    const t = audio.currentTime; if (audio.ended || t >= total) { renderAt(total); pause(); return; }
    renderAt(t);
  });
  const jump = d => { const ids = sceneList.map(([, [a]]) => a); let i = ids.filter(a => cur >= a + .02).length - 1; if (d < 0 && cur - ids[i] > 1.5) d = 0; i = Math.max(0, Math.min(ids.length - 1, i + d)); seek(ids[i] + .02); };
  $('#bPlay').onclick = toggle; $('#poster').onclick = play; $('#bPrev').onclick = () => jump(-1); $('#bNext').onclick = () => jump(1);
  $('#bSub').onclick = e => { subOn = !subOn; e.currentTarget.classList.toggle('on', subOn); ui(cur); };
  $('#bMute').onclick = e => { audio.muted = !audio.muted; e.currentTarget.textContent = audio.muted ? '🔇' : '🔊'; };
  $('#bFull').onclick = () => { const s = $('#stage'); document.fullscreenElement ? document.exitFullscreen() : s.requestFullscreen(); };
  barEl.addEventListener('pointerdown', e => { const r = barEl.getBoundingClientRect(); const go = ev => seek(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * total); go(e); const mv = ev => go(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); } else if (e.code === 'ArrowRight') jump(1); else if (e.code === 'ArrowLeft') jump(-1);
    else if (e.key === 'f' || e.key === 'F') $('#bFull').click(); else if (e.key === 'm' || e.key === 'M') $('#bMute').click(); else if (e.key === 'c' || e.key === 'C') $('#bSub').click(); else if (e.key === 'r' || e.key === 'R') { seek(0); play(); }
  });
  /* 旁白腳本清單 */
  $('#scriptBody').innerHTML = sceneList.map(([id, [a, b]]) => `<h3>${id}　${NAMES[id]}<small>${fmt(a)}–${fmt(b)}</small></h3>` + TM.cues.filter(([ca]) => ca >= a - .01 && ca < b).map(([ca, , t]) => `<p><i>${ca.toFixed(1)}s</i>${t}</p>`).join('')).join('');

  window.__ag = { seek, play, pause, TM, renderAt, tl, app };
  posterDone = false; renderAt(4.9); setIcon();
})();
