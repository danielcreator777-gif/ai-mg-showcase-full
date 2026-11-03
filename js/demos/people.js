/* ===== 人物與資訊條 ===== */
(() => {
  /* ---- 區域小工具 ---- */
  const _m = document.createElement('canvas').getContext('2d');
  const mw = (h, s, size, w = 700, ls = 0) => { _m.font = `${w} ${size}px ${h.font}`; return _m.measureText(String(s)).width + ls * [...String(s)].length; };
  /* 讓中文字的視覺中心對準 anchor：實際把「國」渲染一次量出墨跡中心（每種字型/字重量一次） */
  const _ink = {};
  const inkOff = (h, w) => {
    const key = h.font + '|' + w;
    if (_ink[key] === undefined) {
      _ink[key] = 0;
      try {
        const box = new PIXI.Container(); box.addChild(new PIXI.Graphics().rect(-150, -150, 300, 300).fill({ color: 0, alpha: .002 }));
        const tx = h.T('國', 100, { w, fill: 0xFFFFFF }); box.addChild(tx);
        const { pixels, width, height } = MG.app.renderer.extract.pixels({ target: box, resolution: 1 });
        let top = -1, bot = -1;
        for (let y = 0; y < height; y++) { let hit = false; for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 60) { hit = true; break; } if (hit) { if (top < 0) top = y; bot = y; } }
        if (top >= 0) _ink[key] = ((top + bot) / 2 - height / 2) / 100;
        box.destroy({ children: true });
      } catch (e) { _ink[key] = 0; }
    }
    return _ink[key];
  };
  const vfix = (h, o, size, w = 700) => { const hh = o.height / Math.abs(o.scale.y || 1); if (hh > 0) o.anchor.y += inkOff(h, w) * size / hh; };
  const T = (h, str, size, o = {}) => { const x = h.T(str, size, o); vfix(h, x, size, o.w); return x; };
  const C = (h, str, size, o = {}) => { const c = h.chars(str, size, o); c.items.forEach(x => vfix(h, x, size, o.w)); return c; };
  const lum = c => ((c >> 16 & 255) * .299 + (c >> 8 & 255) * .587 + (c & 255) * .114);
  const on = (c, t) => lum(c) > 160 ? t.dark : 0xFFFFFF;            // 色塊上的文字色
  const vis = (c, t) => lum(c) > 200 ? t.c1 : c;                       // 放在白色上的強調色
  const deep = c => { let k = 0, x = c; while (lum(x) > 115 && k < 8) { x = mix(x, 0, .12); k++; } return x; };   // 白底上的可讀文字色
  const mix = (a, b, k) => { const f = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
  const fitW = (o, real, max) => { if (real > max) o.scale.set(max / real); return Math.min(real, max); };
  const heart = (g, s, color) => g.circle(-s * .5, -s * .15, s * .55).circle(s * .5, -s * .15, s * .55).poly([-s * 1.02, 0, s * 1.02, 0, 0, s * 1.1]).fill(color);

  /* =============================== 1. 姓名標 =============================== */
  MG.add({
    id: 'lower-third', cat: 'people', title: '姓名標 Lower Third', sub: '五種樣式一鍵切換：簡約、新聞、溫暖、莊重、活潑。',
    use: '受訪者、來賓、講員第一次出現時的姓名與職稱。', fit: '談話、新聞、講台、見證節目', dur: 5, bg: 'bg_news', theme: 'goodtv',
    tags: ['GSAP timeline', '遮罩滑入', '樣式切換', '透明疊加'],
    fields: [
      { k: 'name', label: '姓名', v: '林恩典 牧師' },
      { k: 'role', label: '職稱', v: '台北恩典教會 主任牧師' },
      { k: 'style', label: '樣式', v: '簡約', type: 'select', options: ['簡約', '新聞', '溫暖', '莊重', '活潑'] },
    ],
    prompt: `1. 位置：畫面左下，距左 150px、底部約 160px，全部在 5% 安全框內；姓名 64px 粗體、職稱 38px。
2. 簡約：半透明深色底板由左展開（0.5 秒 power3.out），左側 10px 強調色直條由上往下長出，姓名淡入右移、職稱稍後淡入。
3. 新聞：上下兩層色條——上層主色放姓名、下層白底放職稱，左端強調色方塊；0.3 秒 power4.out 快速從左側切入，兩層間隔 0.1 秒；待機時白色光澤每 2.5 秒掃過上層。
4. 溫暖：主色→副色漸層的大圓角膠囊卡，左側圓形愛心徽章；整張卡由下往上淡入並從 0.96 放大到 1（0.9 秒 sine.out），愛心以 back.out 彈出、待機時輕輕跳動。
5. 莊重：深色漸層底板，上下兩條 2px 細金線（強調色混金色）由左往右慢慢畫出（1.2 秒 power2.inOut），姓名從模糊淡入（1.2 秒 sine.inOut），字距加寬、職稱用金色。
6. 活潑：主色圓角姓名塊與強調色職稱塊以 elastic.out 彈出、略微傾斜；姓名逐字 bounce.out 落下；周圍 6 顆彩色圓點彈出並上下漂浮。
7. 4.4 秒後整組淡出（新聞款往左滑出）。`,
    build(s, f, t, tl, h) {
      const style = f.style || '簡約';
      const x0 = 150, g = new PIXI.Container(); s.addChild(g);
      const nW = mw(h, f.name, 64, 800, 4), rW = mw(h, f.role, 38, 700, 2);
      const exit = (o = {}) => tl.to(g, { alpha: 0, duration: .4, ease: 'power2.in', ...o }, 4.4);
      tl.set({}, {}, 5);

      if (style === '新聞') {
        const tw = Math.min(nW, 1100) + 110, bw = Math.min(rW, 1000) + 90;
        const m = h.R(1800, 300, 0xFFFFFF); m.x = x0; m.y = 760; g.addChild(m);
        const box = new PIXI.Container(); box.mask = m; g.addChild(box);
        const top = new PIXI.Container(); top.x = x0; top.y = 790; box.addChild(top);
        top.addChild(h.R(tw, 96, t.c1));
        top.addChild(h.R(18, 96, t.acc));
        const nm = T(h, f.name, 64, { w: 800, fill: on(t.c1, t), anchor: [0, .5], ls: 4 }); nm.x = 50; nm.y = 48; top.addChild(nm); fitW(nm, nW, 1100);
        const shine = h.grad(160, 96, ['rgba(255,255,255,0)', 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)']); top.addChild(shine);
        const sm = h.R(tw, 96, 0xFFFFFF); top.addChild(sm); shine.mask = sm;
        const bot = new PIXI.Container(); bot.x = x0; bot.y = 886; box.addChild(bot);
        bot.addChild(h.R(bw, 62, 0xFFFFFF));
        const rl = T(h, f.role, 38, { w: 700, fill: t.dark, anchor: [0, .5], ls: 2 }); rl.x = 50; rl.y = 31; bot.addChild(rl); fitW(rl, rW, 1000);
        tl.fromTo(top, { x: x0 - tw - 20 }, { x: x0, duration: .3, ease: 'power4.out' }, .15);
        tl.fromTo(bot, { x: x0 - bw - 20 }, { x: x0, duration: .3, ease: 'power4.out' }, .25);
        tl.fromTo(nm, { x: 140, alpha: 0 }, { x: 50, alpha: 1, duration: .3, ease: 'power3.out' }, .3);
        tl.fromTo(rl, { x: 120, alpha: 0 }, { x: 50, alpha: 1, duration: .3, ease: 'power3.out' }, .4);
        h.tick(tt => { const k = ((tt - .8) % 2.5 + 2.5) % 2.5 / .9; shine.x = -200 + Math.min(k, 1) * (tw + 260); shine.visible = tt > .8 && k < 1; });
        exit({ x: -400 });
      } else if (style === '溫暖') {
        const cw = Math.max(Math.min(nW, 1000), Math.min(rW, 1000)) + 230, ch = 170;
        const card = new PIXI.Container(); card.x = x0; card.y = 790; g.addChild(card);
        card.addChild(Object.assign(h.R(cw, ch, 0x000000, { r: 85, a: .22 }), { x: 6, y: 10 }));
        const body = h.grad(cw, ch, [t.c1, t.c2], { r: 85 }); card.addChild(body);
        const badge = new PIXI.Container(); badge.x = 85; badge.y = ch / 2; card.addChild(badge);
        badge.addChild(h.circle(58, 0xFFFFFF));
        const hg = heart(new PIXI.Graphics(), 22, vis(t.acc, t)); hg.y = -4; badge.addChild(hg);
        const tc = on(h.mix(t.c1, t.c2, .5), t);
        const nm = T(h, f.name, 64, { w: 800, fill: tc, anchor: [0, .5], ls: 4 }); nm.x = 170; nm.y = 62; card.addChild(nm); fitW(nm, nW, 1000);
        const rl = T(h, f.role, 38, { w: 700, fill: tc, anchor: [0, .5], ls: 2 }); rl.x = 172; rl.y = 124; rl.alpha = .92; card.addChild(rl); fitW(rl, rW, 1000);
        tl.fromTo(card, { alpha: 0, y: 840, sc: .96 }, { alpha: 1, y: 790, sc: 1, duration: .9, ease: 'sine.out' }, .1);
        tl.fromTo(badge, { sc: 0 }, { sc: 1, duration: .6, ease: 'back.out(2.2)' }, .5);
        tl.fromTo(nm, { alpha: 0, x: 190 }, { alpha: 1, x: 170, duration: .7, ease: 'sine.out' }, .55);
        tl.fromTo(rl, { alpha: 0 }, { alpha: .92, duration: .7, ease: 'sine.out' }, .8);
        h.tick(tt => { if (tt > 1.2) { const k = (tt - 1.2) % 1.4; hg.scale.set(1 + (k < .3 ? Math.sin(k / .3 * Math.PI) * .18 : 0)); } });
        exit({ y: 820 });
      } else if (style === '莊重') {
        const gold = h.mix(t.acc, 0xE2C47A, .6);
        const cw = Math.max(Math.min(nW, 1000), Math.min(rW, 1000)) + 180;
        const plate = h.grad(cw + 200, 180, [h.css(t.dark, .88), h.css(t.dark, .75), h.css(t.dark, 0)]); plate.x = x0; plate.y = 785; g.addChild(plate);
        const l1 = h.R(cw, 2, gold); l1.x = x0; l1.y = 785; g.addChild(l1);
        const l2 = h.R(cw, 2, gold); l2.x = x0; l2.y = 963; g.addChild(l2);
        const dia = new PIXI.Graphics().poly([0, -12, 12, 0, 0, 12, -12, 0]).fill(gold); dia.x = x0 + 50; dia.y = 875; g.addChild(dia);
        const nm = T(h, f.name, 62, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], ls: 10 }); nm.x = x0 + 95; nm.y = 845; g.addChild(nm); fitW(nm, mw(h, f.name, 62, 700, 10), 1000);
        const rl = T(h, f.role, 38, { w: 400, fill: gold, anchor: [0, .5], ls: 6 }); rl.x = x0 + 97; rl.y = 915; g.addChild(rl); fitW(rl, mw(h, f.role, 38, 400, 6), 1000);
        tl.fromTo(plate, { alpha: 0 }, { alpha: 1, duration: 1.2, ease: 'sine.inOut' }, 0);
        tl.fromTo(l1, { sx: 0 }, { sx: 1, duration: 1.2, ease: 'power2.inOut' }, .2);
        tl.fromTo(l2, { sx: 0 }, { sx: 1, duration: 1.2, ease: 'power2.inOut' }, .35);
        tl.fromTo(dia, { alpha: 0, rot: -90 }, { alpha: 1, rot: 0, duration: 1, ease: 'sine.inOut' }, .5);
        tl.fromTo(nm, { alpha: 0, blur: 10 }, { alpha: 1, blur: 0, duration: 1.2, ease: 'sine.inOut' }, .6);
        tl.fromTo(rl, { alpha: 0 }, { alpha: 1, duration: 1.2, ease: 'sine.inOut' }, 1.1);
        exit({ duration: .6 });
      } else if (style === '活潑') {
        const pw = Math.min(nW, 1000) + 90, rw = Math.min(rW, 950) + 70;
        const np = new PIXI.Container(); np.x = x0 + pw / 2; np.y = 830; g.addChild(np);
        np.addChild(h.R(pw, 104, t.c1, { r: 30, c: true, stroke: 0xFFFFFF, sw: 6 }));
        const nm = C(h, f.name, 64, { w: 800, fill: on(t.c1, t), ls: 2 }); np.addChild(nm);
        if (nm.w > 1000) nm.sc = 1000 / nm.w;
        const rp = new PIXI.Container(); rp.x = x0 + 40 + rw / 2; rp.y = 925; g.addChild(rp);
        rp.addChild(h.R(rw, 66, t.acc, { r: 33, c: true, stroke: 0xFFFFFF, sw: 5 }));
        const rl = T(h, f.role, 38, { w: 800, fill: on(t.acc, t) }); rp.addChild(rl); fitW(rl, rW, 950);
        tl.fromTo(np, { sc: 0, rot: -12 }, { sc: 1, rot: -2, duration: .9, ease: 'elastic.out(1,.5)' }, .1);
        tl.fromTo(rp, { sc: 0, rot: 10 }, { sc: 1, rot: 1.5, duration: .9, ease: 'elastic.out(1,.5)' }, .35);
        nm.items.forEach((c, i) => tl.fromTo(c, { y: -70, alpha: 0 }, { y: 0, alpha: 1, duration: .6, ease: 'bounce.out' }, .3 + i * .05));
        const cols = [t.acc, t.c2, 0xFFFFFF, t.c1, t.acc, 0xFFFFFF];
        const pos = [[-30, 790], [pw + 30, 780], [pw + 70, 840], [rw + 90, 950], [-20, 960], [pw / 2, 755]];
        pos.forEach(([dx, y], i) => {
          const d = h.circle(10 + (i % 3) * 5, cols[i], { stroke: i % 2 ? undefined : 0xFFFFFF, sw: 3 }); d.x = x0 + dx; d.y = y; g.addChild(d);
          tl.fromTo(d, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(3)' }, .55 + i * .07);
          h.tick(tt => { if (tt > 1.2) d.y = y + Math.sin(tt * 3 + i) * 6; });
        });
        h.tick(tt => { if (tt > 1.3) np.rot = -2 + Math.sin((tt - 1.3) * 2.4) * 1.2; });
        exit({ y: 40 });
      } else { /* 簡約 */
        const cw = Math.max(Math.min(nW, 1100), Math.min(rW, 1100)) + 100;
        const plate = h.R(cw, 170, t.dark, { a: .62, r: 6 }); plate.x = x0; plate.y = 790; g.addChild(plate);
        const bar = h.R(10, 170, t.acc); bar.x = x0; bar.y = 790; g.addChild(bar);
        const nm = T(h, f.name, 64, { w: 800, fill: 0xFFFFFF, anchor: [0, .5], ls: 4 }); nm.x = x0 + 44; nm.y = 845; g.addChild(nm); fitW(nm, nW, 1100);
        const rl = T(h, f.role, 38, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], ls: 2 }); rl.x = x0 + 46; rl.y = 915; rl.alpha = .85; g.addChild(rl); fitW(rl, rW, 1100);
        tl.fromTo(bar, { sy: 0 }, { sy: 1, duration: .3, ease: 'power2.out' }, .1);
        tl.fromTo(plate, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, .2);
        tl.fromTo(nm, { alpha: 0, x: x0 + 4 }, { alpha: 1, x: x0 + 44, duration: .5, ease: 'power3.out' }, .35);
        tl.fromTo(rl, { alpha: 0 }, { alpha: .85, duration: .45 }, .6);
        exit({ x: -60 });
      }
    },
    thumbT: 2.5,
  });

  /* =============================== 2. 對談雙名牌 =============================== */
  MG.add({
    id: 'dual-names', cat: 'people', title: '對談雙名牌', sub: '左右兩位來賓的名牌依序出現，適合對談與訪問。',
    use: '兩人對談、主持人＋來賓同框時，分別標示左右兩人。', fit: '好消息會客室、對談節目', dur: 5, bg: 'bg_talk', theme: 'kingdom',
    tags: ['GSAP timeline', '左右對稱', '遮罩擦出', '透明疊加'],
    fields: [
      { k: 'n1', label: '左側姓名', v: '王小明' }, { k: 'r1', label: '左側職稱', v: '節目主持人' },
      { k: 'n2', label: '右側姓名', v: '陳美玲 師母' }, { k: 'r2', label: '右側職稱', v: '家庭關懷協會 理事長' },
    ],
    prompt: `1. 畫面下方左右各一個名牌，左側靠左、右側靠右對齊，距邊 150px，避開中央人物。
2. 名牌兩層：上層色塊放姓名（58px 粗體），下層白底放職稱（36px），姓名色塊外側有一條強調色細邊。
3. 0.2 秒：左側名牌由左往右擦出（色塊寬度 0→100%，0.5 秒 power3.out），姓名、職稱依序淡入。
4. 1.4 秒：右側名牌鏡像，由右往左擦出，用副色區分兩人。
5. 待機時，各自色塊外側的強調色小方塊輕輕呼吸閃動。`,
    build(s, f, t, tl, h) {
      tl.set({}, {}, 5);
      const make = (name, role, right, at, col) => {
        const g = new PIXI.Container(); g.y = 830; s.addChild(g);
        const nW = Math.min(mw(h, name, 58, 800, 3), 700), rW = Math.min(mw(h, role, 36, 700, 2), 700);
        const pw = nW + 80, rw = rW + 70, dir = right ? -1 : 1;
        g.x = right ? h.W - 150 : 150;
        const ax = right ? 1 : 0;
        const plate = h.R(pw, 88, col); plate.x = right ? -pw : 0; g.addChild(plate);
        const rpl = h.R(rw, 56, 0xFFFFFF); rpl.x = right ? -rw : 0; rpl.y = 88; g.addChild(rpl);
        const mk = h.R(12, 88, t.acc); mk.x = right ? 6 : -18; g.addChild(mk);
        const nm = T(h, name, 58, { w: 800, fill: on(col, t), anchor: [ax, .5], ls: 3 }); nm.x = dir * 40; nm.y = 44; g.addChild(nm); fitW(nm, mw(h, name, 58, 800, 3), 700);
        const rl = T(h, role, 36, { w: 700, fill: t.dark, anchor: [ax, .5], ls: 2 }); rl.x = dir * 35; rl.y = 116; g.addChild(rl); fitW(rl, mw(h, role, 36, 700, 2), 700);
        plate.pivot.x = right ? pw : 0; plate.x = 0; rpl.pivot.x = right ? rw : 0; rpl.x = 0;
        tl.fromTo(mk, { sy: 0, alpha: 0 }, { sy: 1, alpha: 1, duration: .25, ease: 'power2.out' }, at);
        tl.fromTo(plate, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, at + .1);
        tl.fromTo(rpl, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, at + .22);
        tl.fromTo(nm, { alpha: 0, x: dir * 70 }, { alpha: 1, x: dir * 40, duration: .45, ease: 'power3.out' }, at + .3);
        tl.fromTo(rl, { alpha: 0 }, { alpha: 1, duration: .4 }, at + .45);
        h.tick(tt => { if (tt > at + 1) mk.alpha = .65 + .35 * Math.cos((tt - at - 1) * 3); });
      };
      make(f.n1, f.r1, false, .2, t.c1);
      make(f.n2, f.r2, true, 1.4, lum(t.c2) > 160 ? t.c1 : t.c2);
    },
    thumbT: 3,
  });

  /* =============================== 3. 來賓介紹卡 =============================== */
  MG.add({
    id: 'guest-card', cat: 'people', title: '來賓介紹卡', sub: '左側角色動態、右側姓名頭銜與經歷逐條出現。',
    use: '節目開場介紹來賓背景、講員簡介、見證人物介紹。', fit: '好消息會客室、講座、見證節目', dur: 6.5, bg: 'bg_talk', theme: 'kingdom',
    tags: ['WebP 循環角色', 'stagger 條列', '資訊卡', '透明疊加'],
    anims: ['assets/hosts/kou_loop.webp'],
    fields: [
      { k: 'name', label: '姓名', v: '林牧師' },
      { k: 'title', label: '頭銜', v: '台北恩典教會 主任牧師' },
      { k: 'exp', label: '經歷（每行一條）', v: '牧會服事 25 年\n家庭與婚姻輔導講員\n著有《在等待中盼望》\n長期關懷偏鄉兒童課輔', type: 'textarea' },
    ],
    prompt: `1. 畫面中央一張白色大圓角卡（1500×640），左側 460px 是主色→副色漸層區塊，右側放文字。
2. 左側區塊放透明底角色循環動畫（WebP），角色腳底貼齊卡片下緣、頭部略高出色塊，後方有柔光圓。
3. 0.1 秒：卡片從 0.92 倍放大淡入（0.6 秒 power3.out）；0.5 秒角色由下往上升起（back.out）。
4. 0.8 秒起：姓名（84px）逐字由下彈入，間隔 0.05 秒；頭銜（42px，主色）淡入；強調色分隔線由左長出。
5. 1.6 秒起：經歷條列逐條從右滑入淡入，每條間隔 0.35 秒，前方是強調色圓點＋勾號。
6. 待機：角色持續循環動作，背景柔光緩慢呼吸。`,
    build(s, f, t, tl, h) {
      const CW = 1500, CH = 640;
      const card = new PIXI.Container(); card.x = h.cx; card.y = h.cy + 20; s.addChild(card);
      const inner = new PIXI.Container(); inner.x = -CW / 2; inner.y = -CH / 2; card.addChild(inner);
      inner.addChild(Object.assign(h.R(CW, CH, 0x000000, { r: 36, a: .25 }), { x: 10, y: 14 }));
      inner.addChild(h.R(CW, CH, 0xFFFFFF, { r: 36 }));
      const panel = h.grad(460, CH, [t.c1, t.c2], { dir: 'v', r: 36 }); inner.addChild(panel);
      inner.addChild(Object.assign(h.R(40, CH, 0xFFFFFF), { x: 460 }));
      const glow = h.glow(230, 0xFFFFFF, .5); glow.anchor.set(.5); glow.x = 230; glow.y = CH * .5; inner.addChild(glow);
      const ch = h.anim('assets/hosts/kou_loop.webp', { h: 640 }); ch.x = 230; ch.y = CH; inner.addChild(ch);
      const pm = h.R(460, CH + 200, 0xFFFFFF, { r: 36 }); pm.y = -200; inner.addChild(pm); ch.mask = pm;
      const tx = 540, maxW = CW - tx - 60;
      const titleC = lum(t.c1) > 160 ? t.dark : t.c1, accC = vis(t.acc, t);
      const nm = C(h, f.name, 84, { w: 800, fill: t.dark, ls: 4 }); inner.addChild(nm);
      if (nm.w > maxW) nm.sc = maxW / nm.w;
      nm.x = tx + nm.w * nm.scale.x / 2; nm.y = 110;
      const ti = T(h, f.title, 42, { w: 700, fill: titleC, anchor: [0, .5], ls: 2 }); ti.x = tx; ti.y = 190; inner.addChild(ti); fitW(ti, mw(h, f.title, 42, 700, 2), maxW);
      const line = h.R(maxW, 4, accC, { r: 2 }); line.x = tx; line.y = 240; inner.addChild(line);
      const items = h.lines(f.exp).slice(0, 5);
      const gap = items.length > 4 ? 66 : 76;
      items.forEach((txt, i) => {
        const row = new PIXI.Container(); row.x = tx; row.y = 305 + i * gap; inner.addChild(row);
        row.addChild(h.circle(20, accC));
        const ck = new PIXI.Graphics().moveTo(-9, 0).lineTo(-3, 7).lineTo(10, -7).stroke({ width: 5, color: on(accC, t), cap: 'round', join: 'round' }); row.addChild(ck);
        const it = T(h, txt, 38, { w: 700, fill: 0x33384A, anchor: [0, .5] }); it.x = 40; row.addChild(it); fitW(it, mw(h, txt, 38, 700), maxW - 50);
        tl.fromTo(row, { alpha: 0, x: tx + 60 }, { alpha: 1, x: tx, duration: .45, ease: 'power3.out' }, 1.6 + i * .35);
      });
      tl.fromTo(card, { alpha: 0, sc: .92 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, .1);
      tl.fromTo(ch, { y: CH + 160, alpha: 0 }, { y: CH, alpha: 1, duration: .7, ease: 'back.out(1.4)' }, .5);
      nm.items.forEach((c, i) => tl.fromTo(c, { y: 40, alpha: 0 }, { y: 0, alpha: 1, duration: .4, ease: 'back.out(2.5)' }, .8 + i * .05));
      tl.fromTo(ti, { alpha: 0 }, { alpha: 1, duration: .5 }, 1.1);
      tl.fromTo(line, { sx: 0 }, { sx: 1, duration: .6, ease: 'power3.inOut' }, 1.2);
      tl.set({}, {}, 6.5);
      h.tick(tt => { glow.scale.set(1 + Math.sin(tt * 1.6) * .06); });
    },
    thumbT: 4.5,
  });

  /* =============================== 4. 跑馬燈 =============================== */
  MG.add({
    id: 'ticker', cat: 'people', title: '跑馬燈快訊', sub: '底部跑馬燈無限循環，左側「快訊」標籤閃動。',
    use: '活動預告、代禱事項、節目公告、重要訊息字幕條。', fit: '新聞、直播、特會、帶狀節目', dur: 8, hold: 0, bg: 'bg_news', theme: 'goodtv',
    tags: ['tick 時間計算', '無縫循環', '遮罩', '閃動標籤'],
    fields: [
      { k: 'label', label: '左側標籤', v: '快訊' },
      { k: 'items', label: '訊息（每行一則）', v: '本週六晚間 7 點 青年敬拜特會 歡迎全家一起來\n為花蓮災後重建的家庭代禱\n好消息電視台 24 小時陪伴您\n每天 5 分鐘讀經 一年讀完一本聖經', type: 'textarea' },
    ],
    prompt: `1. 畫面底部（安全框內，y 920–1004）一條深色半透明長條，上緣一條 4px 主色細線。
2. 左側強調色標籤寫「快訊」（46px 粗體），右側小白點每 0.5 秒閃一次，標籤底色每秒閃亮一次。
3. 0–0.5 秒：長條由左往右擦出（power3.out），標籤以 back.out 彈出。
4. 訊息文字 42px 白色，各則之間用強調色菱形分隔，從長條右端進入、以每秒 220px 等速往左移動。
5. 位置用時間 t 計算：x = 起點 −（t − 開始時間）× 速度，取一整輪寬度的餘數，複製多份接在後面，達到無縫無限循環；文字只在標籤右側的遮罩範圍內可見。`,
    build(s, f, t, tl, h) {
      const y0 = 920, bh = 84, X0 = 96, X1 = h.W - 96, LW = Math.max(200, mw(h, f.label, 46, 800, 4) + 70);
      const bar = new PIXI.Container(); s.addChild(bar);
      bar.addChild(Object.assign(h.R(X1 - X0, bh, t.dark, { a: .88 }), { x: X0, y: y0 }));
      bar.addChild(Object.assign(h.R(X1 - X0, 4, lum(t.c1) > 160 ? t.c2 : t.c1), { x: X0, y: y0 - 4 }));
      const bm = h.R(X1 - X0, bh + 10, 0xFFFFFF); bm.x = X0; bm.y = y0 - 6; s.addChild(bm); bar.mask = bm;
      tl.fromTo(bm, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, 0);
      /* 跑動文字 */
      const sx0 = X0 + LW + 20, items = h.lines(f.items);
      const unit = () => {
        const c = new PIXI.Container(); let x = 0;
        items.forEach(str => {
          const tx = T(h, str, 42, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], ls: 2 }); tx.x = x; c.addChild(tx);
          x += mw(h, str, 42, 700, 2) + 50;
          const d = new PIXI.Graphics().poly([0, -11, 11, 0, 0, 11, -11, 0]).fill(t.acc); d.x = x; c.addChild(d); x += 61;
        });
        c.uw = x; return c;
      };
      const run = new PIXI.Container(); run.y = y0 + bh / 2; s.addChild(run);
      const rm = h.R(X1 - sx0, bh, 0xFFFFFF); rm.x = sx0; rm.y = y0; s.addChild(rm); run.mask = rm;
      const first = unit(), period = first.uw, copies = [first];
      const need = Math.ceil((X1 - sx0) / period) + 2;
      for (let i = 1; i < need; i++) copies.push(unit());
      copies.forEach(c => run.addChild(c));
      const T0 = .5, V = 220;
      h.tick(tt => {
        const d = Math.max(0, tt - T0) * V, j0 = Math.floor(d / period);
        copies.forEach((c, k) => {
          const j = j0 - 1 + k; c.visible = j >= 0 && tt > T0;
          c.x = X1 - d + j * period;
        });
      });
      /* 標籤 */
      const lab = new PIXI.Container(); lab.x = X0 + LW / 2; lab.y = y0 + bh / 2; s.addChild(lab);
      lab.addChild(h.R(LW, bh + 16, t.acc, { c: true }));
      const flash = h.R(LW, bh + 16, 0xFFFFFF, { c: true }); flash.alpha = 0; lab.addChild(flash);
      const lt = T(h, f.label, 46, { w: 800, fill: on(t.acc, t), ls: 4 }); lt.x = -10; lab.addChild(lt);
      const dot = h.circle(7, on(t.acc, t)); dot.x = LW / 2 - 22; dot.y = -18; lab.addChild(dot);
      tl.fromTo(lab, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2)' }, .15);
      h.tick(tt => {
        flash.alpha = tt > .7 && ((tt - .7) % 1) < .18 ? .45 * (1 - ((tt - .7) % 1) / .18) : 0;
        dot.alpha = tt > .7 ? (Math.floor(tt * 2) % 2 ? .2 : 1) : 0;
      });
      tl.set({}, {}, 8);
    },
    thumbT: 4,
  });

  /* =============================== 5. 地點日期標 =============================== */
  MG.add({
    id: 'location-tag', cat: 'people', title: '地點／日期標', sub: '定位針落下彈跳，地點與日期依序展開。',
    use: '外景採訪、活動現場、見證拍攝地點與日期標示。', fit: '新聞、外景、宣教紀錄片', dur: 4.5, bg: 'bg_outdoor', theme: 'kouzhu',
    tags: ['bounce 落下', '擦出', '漣漪循環', '透明疊加'],
    fields: [
      { k: 'place', label: '地點', v: '花蓮・光復鄉' },
      { k: 'date', label: '日期', v: '2026.10.18' },
      { k: 'note', label: '補充說明', v: '災後重建關懷探訪' },
    ],
    prompt: `1. 位置：畫面左上，安全框內（x 110、y 110 起）。
2. 0–0.7 秒：強調色定位針從畫面上方落下，bounce.out 彈跳兩下停住。
3. 0.45 秒：定位針右側主色圓角條由左往右擦出（0.5 秒 power3.out），地點文字（54px 粗體）淡入右移。
4. 0.9 秒：下方深色半透明小條展開，放月曆小圖示＋日期與補充說明（36px）。
5. 待機：定位針底部每 1.6 秒擴散一圈淡出的漣漪。`,
    build(s, f, t, tl, h) {
      const X = 130, Y = 120;
      const pin = new PIXI.Container(); pin.x = X + 40; pin.y = Y + 96; s.addChild(pin);
      const ripple = new PIXI.Graphics(); pin.addChild(ripple);
      const pc = lum(t.acc) > 200 ? t.c1 : t.acc;
      const pg = new PIXI.Graphics().circle(0, -58, 34).poly([-30, -44, 30, -44, 0, 0]).fill(pc).circle(0, -58, 13).fill(0xFFFFFF);
      pin.addChild(pg);
      const pW = Math.min(mw(h, f.place, 54, 800, 3), 900) + 70;
      const plate = new PIXI.Container(); plate.x = X + 92; plate.y = Y; s.addChild(plate);
      plate.addChild(h.R(pW, 88, t.c1, { r: 20 }));
      const pl = T(h, f.place, 54, { w: 800, fill: on(t.c1, t), anchor: [0, .5], ls: 3 }); pl.x = 35; pl.y = 44; plate.addChild(pl); fitW(pl, mw(h, f.place, 54, 800, 3), 900);
      const pm = h.R(pW + 20, 100, 0xFFFFFF); pm.x = X + 92; pm.y = Y - 6; s.addChild(pm); plate.mask = pm;
      const info = `${f.date}　${f.note}`.trim();
      const iW = Math.min(mw(h, info, 36, 700, 2), 900) + 110;
      const strip = new PIXI.Container(); strip.x = X + 92; strip.y = Y + 100; s.addChild(strip);
      strip.addChild(h.R(iW, 62, t.dark, { r: 14, a: .8 }));
      const cal = new PIXI.Graphics().roundRect(-16, -14, 32, 30, 5).stroke({ width: 4, color: 0xFFFFFF }).rect(-16, -14, 32, 9).fill(0xFFFFFF)
        .moveTo(-8, -20).lineTo(-8, -10).moveTo(8, -20).lineTo(8, -10).stroke({ width: 4, color: 0xFFFFFF, cap: 'round' });
      cal.x = 42; cal.y = 33; strip.addChild(cal);
      const it = T(h, info, 36, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], ls: 2 }); it.x = 78; it.y = 31; strip.addChild(it); fitW(it, mw(h, info, 36, 700, 2), 900);
      const sm = h.R(iW + 20, 70, 0xFFFFFF); sm.x = X + 92; sm.y = Y + 96; s.addChild(sm); strip.mask = sm;
      tl.fromTo(pin, { y: Y - 200, alpha: 0 }, { y: Y + 96, alpha: 1, duration: .75, ease: 'bounce.out' }, 0);
      tl.fromTo(pm, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, .45);
      tl.fromTo(pl, { alpha: 0, x: 0 }, { alpha: 1, x: 35, duration: .45, ease: 'power3.out' }, .6);
      tl.fromTo(sm, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, .9);
      tl.fromTo(it, { alpha: 0 }, { alpha: 1, duration: .4 }, 1.1);
      tl.set({}, {}, 4.5);
      h.tick(tt => {
        ripple.clear(); if (tt < 1) return;
        const k = ((tt - 1) % 1.6) / 1.6;
        ripple.ellipse(0, 0, 16 + k * 60, (16 + k * 60) * .35).stroke({ width: 4, color: pc, alpha: 1 - k });
      });
    },
    thumbT: 2.5,
  });

  /* =============================== 6. CTA 卡 =============================== */
  MG.add({
    id: 'cta-card', cat: 'people', title: 'CTA 訂閱／奉獻卡', sub: '熱線電話、訂閱提示與 QR Code 示意方塊逐格描出。',
    use: '節目尾段或中段的奉獻熱線、訂閱頻道、活動報名提示。', fit: '所有節目、特會直播、募款專案', dur: 6, bg: 'bg_cafe', theme: 'goodtv',
    tags: ['逐格描繪', '固定種子', '掃描線循環', '資訊卡'],
    fields: [
      { k: 'head', label: '卡片標題', v: '支持 GOOD TV' },
      { k: 'label', label: '熱線說明', v: '奉獻專線' },
      { k: 'phone', label: '電話', v: '0800-123-456' },
      { k: 'sub', label: '訂閱提示', v: '訂閱頻道・開啟小鈴鐺' },
      { k: 'web', label: '網址', v: 'www.goodtv.tv' },
    ],
    prompt: `1. 畫面右下一張白色圓角卡（860×460），上方 84px 主色標題列，左側 QR Code 方塊、右側文字。
2. 0.1 秒：卡片從右側滑入淡入（0.6 秒 power3.out），標題文字淡入。
3. 0.9 秒起：21×21 格的 QR Code 示意圖由左上角往右下沿對角線逐格描出（1.6 秒等速）；三個角的定位方框先完整出現；格子用固定種子亂數，每次一樣。QR 下方小字註明「QR Code 示意」。
4. 0.8–1.6 秒：右側文字依序由右淡入：熱線說明、大號電話（62px 主色粗體）、訂閱提示、網址。
5. 待機：一條強調色掃描線在 QR 方塊上下來回移動（2 秒一趟）。`,
    build(s, f, t, tl, h) {
      const CW = 860, CH = 460, cx = h.W - 120 - CW, cy = h.H - 70 - CH;
      const card = new PIXI.Container(); card.x = cx; card.y = cy; s.addChild(card);
      card.addChild(Object.assign(h.R(CW, CH, 0x000000, { r: 28, a: .25 }), { x: 8, y: 12 }));
      card.addChild(h.R(CW, CH, 0xFFFFFF, { r: 28 }));
      card.addChild(h.grad(CW, 84, [t.c1, t.c2], { r: 28 }));
      card.addChild(Object.assign(h.R(CW, 30, 0xFFFFFF), { y: 84 }));
      const hd = T(h, f.head, 44, { w: 800, fill: on(h.mix(t.c1, t.c2, .5), t), anchor: [0, .5], ls: 4 }); hd.x = 40; hd.y = 44; card.addChild(hd); fitW(hd, mw(h, f.head, 44, 800, 4), CW - 80);
      /* QR 示意 */
      const N = 21, cs = 12, qx = 40, qy = 118, rnd = MG.rng(2026);
      const grid = [];
      const finder = (r, c) => { for (const [fr, fc] of [[0, 0], [0, N - 7], [N - 7, 0]]) { const a = r - fr, b = c - fc; if (a >= 0 && a < 7 && b >= 0 && b < 7) return (a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4)) ? 1 : 0; } return -1; };
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const fd = finder(r, c), sep = (r === 7 && (c < 8 || c > N - 9)) || (c === 7 && (r < 8)) || (c === N - 8 && r < 8) || (r === N - 8 && c < 8) || (c === 7 && r > N - 9);
        grid.push({ r, c, on: fd >= 0 ? fd === 1 : sep ? false : rnd() < .5, fixed: fd >= 0 });
      }
      const order = grid.filter(g => !g.fixed).sort((a, b) => (a.r + a.c) - (b.r + b.c) || a.r - b.r);
      const qbg = h.R(N * cs + 24, N * cs + 24, 0xFFFFFF, { r: 8, stroke: 0xD5DAE3, sw: 2 }); qbg.x = qx - 12; qbg.y = qy - 12; card.addChild(qbg);
      const qr = new PIXI.Graphics(); qr.x = qx; qr.y = qy; card.addChild(qr);
      const qc = lum(t.c1) > 160 ? t.dark : h.mix(t.c1, 0x000000, .45);
      const scan = h.R(N * cs + 16, 4, vis(t.acc, t), { r: 2 }); scan.x = qx - 8; card.addChild(scan);
      const note = T(h, 'QR Code 示意', 32, { w: 700, fill: 0x8A90A0 }); note.x = qx + N * cs / 2; note.y = qy + N * cs + 46; card.addChild(note);
      const st = { p: 0, f: 0 };
      tl.to(st, { f: 1, duration: .3 }, .9);
      tl.to(st, { p: 1, duration: 1.6, ease: 'none' }, 1.1);
      h.tick(tt => {
        qr.clear();
        if (st.f > 0) for (const g of grid) if (g.fixed && g.on) qr.rect(g.c * cs, g.r * cs, cs, cs);
        const n = Math.floor(st.p * order.length);
        for (let i = 0; i < n; i++) { const g = order[i]; if (g.on) qr.rect(g.c * cs, g.r * cs, cs, cs); }
        qr.fill({ color: qc, alpha: 1 }); qr.alpha = Math.max(st.f, .001);
        if (st.p > 0 && st.p < 1) { const g = order[Math.min(n, order.length - 1)]; qr.rect(g.c * cs, g.r * cs, cs, cs).fill(t.acc); }
        const k = tt > 2.8 ? (((tt - 2.8) % 2) / 2) : -1;
        scan.visible = k >= 0; if (k >= 0) scan.y = qy - 4 + (k < .5 ? k * 2 : 2 - k * 2) * N * cs;
      });
      /* 文字 */
      const tx = qx + N * cs + 50, tw = CW - tx - 36;
      const rows = [
        [f.label, 36, 700, 0x5A6275, 158],
        [f.phone, 62, 800, lum(t.c1) > 160 ? t.dark : t.c1, 222],
        [f.sub, 36, 700, t.dark, 334],
        [f.web, 36, 700, deep(t.acc), 392],
      ];
      if (lum(rows[1][3]) > 160) rows[1][3] = t.dark;
      rows.forEach(([str, sz, w, col, y], i) => {
        const o = T(h, str, sz, { w, fill: col, anchor: [0, .5], ls: sz > 50 ? 1 : 2 }); o.x = tx; o.y = y; card.addChild(o); fitW(o, mw(h, str, sz, w, sz > 50 ? 1 : 2), tw);
        tl.fromTo(o, { alpha: 0, x: tx + 40 }, { alpha: 1, x: tx, duration: .45, ease: 'power3.out' }, .8 + i * .2);
      });
      const ln = h.R(tw, 2, 0xE1E5EC); ln.x = tx; ln.y = 280; card.addChild(ln);
      tl.fromTo(card, { alpha: 0, x: cx + 140 }, { alpha: 1, x: cx, duration: .6, ease: 'power3.out' }, .1);
      tl.fromTo(hd, { alpha: 0 }, { alpha: 1, duration: .4 }, .5);
      tl.set({}, {}, 6);
    },
    thumbT: 4,
  });
})();
