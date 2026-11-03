/* ===== 效果字・花字 ===== */
(() => {
  /* ---------- 區域工具 ---------- */
  const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mc = document.createElement('canvas').getContext('2d');
  const adv = (ch, size, w, font) => { mc.font = `${w} ${size}px ${font}`; return mc.measureText(ch).width; };
  /* 深色外框色：主色夠深就用主色，否則用 dark */
  const deep = t => lum(t.c1) < 140 ? t.c1 : t.dark;
  /* 讓顏色在深底上夠亮 */
  const lift = (h, c, k = .45) => lum(c) < 110 ? h.mix(c, 0xFFFFFF, k) : c;
  /* 星形 */
  const star = (g, x, y, r1, r2, n = 5, rot = 0) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n - Math.PI / 2; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    return g.poly(p);
  };
  /* 愛心 */
  const heart = (g, x, y, s) => g.moveTo(x, y + s * .9).bezierCurveTo(x - s * 1.35, y - s * .05, x - s * .65, y - s * 1.05, x, y - s * .38)
    .bezierCurveTo(x + s * .65, y - s * 1.05, x + s * 1.35, y - s * .05, x, y + s * .9);
  /* 量出文字實際筆畫範圍（相對於錨點），用來把字形真正置中 */
  const ink = (h, str, size, w = 700, font) => {
    const tx = h.T(str, size, { w, font }); const lb = tx.getLocalBounds();
    const { pixels, width, height } = MG.app.renderer.extract.pixels({ target: tx, resolution: 1 });
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    tx.destroy();
    if (x1 < 0) return { l: 0, t: 0, r: 0, b: 0, cx: 0, cy: 0, w: 0, h: 0 };
    const sx = lb.width / width, sy = lb.height / height;
    const l = lb.x + x0 * sx, r = lb.x + (x1 + 1) * sx, t = lb.y + y0 * sy, b = lb.y + (y1 + 1) * sy;
    return { l, r, t, b, cx: (l + r) / 2, cy: (t + b) / 2, w: r - l, h: b - t };
  };
  /* 讓文字的筆畫中心落在 (x, y) */
  const centerAt = (h, tx, x, y, size, w = 700) => { const k = ink(h, tx.text, size, w); tx.x = x - k.cx * tx.scale.x; tx.y = y - k.cy * tx.scale.y; return tx; };
  /* 單行逐字（左對齊於 x=0），回傳 c.items、c.xs、c.ws、c.w */
  const row = (h, str, size, o = {}) => {
    const c = new PIXI.Container(); let x = 0; const items = [], xs = [], ws = [];
    for (const ch of [...str]) {
      const a = ch === ' ' ? size * .32 : adv(ch, size, o.w || 700, o.font || h.font) + (o.ls || 0);
      const tx = h.T(ch, size, { ...o, anchor: [.5, .5] }); tx.x = x + a / 2; c.addChild(tx);
      items.push(tx); xs.push(x); ws.push(a); x += a;
    }
    c.items = items; c.xs = xs; c.ws = ws; c.w = x; return c;
  };

  /* =================================================================
     1. 綜藝花字
     ================================================================= */
  MG.add({
    id: 'variety-pop', cat: 'fx', title: '綜藝花字', sub: '雙層粗描邊大字逐字彈跳進場，停留時輕晃，旁邊爆炸星星線條。',
    use: '綜藝、談話節目的反應花字：感動、爆笑、驚訝的瞬間跳出。', fit: '談話、生活、兒童節目', dur: 4.5, bg: 'bg_kids', theme: 'goodtv',
    tags: ['逐字彈跳 back.out', '雙層描邊', '待機搖晃', 'Graphics 星星'],
    fields: [{ k: 'text', label: '花字', v: '太感動了！' }, { k: 'tag', label: '小標籤', v: '全場鼓掌' }],
    prompt: `1. 花字 170px 特粗體，三層疊字：最外層深色粗描邊（約 44px）＋下方投影；中間白色描邊（16px）；最上層填強調色，上半部再疊一層較亮的同色當「亮面」。
2. 0.15 秒起逐字由上方 280px 掉下，從 0.3 倍放大到 1 倍、左右交錯旋轉 ±18° 回正，ease 用 back.out(2.2)，每字 0.6 秒、間隔 0.09 秒。
3. 0.9 秒：左上角小標籤（深色圓角膠囊、白框、白字，旋轉 -6°）以 back.out(3) 彈出。
4. 1.0 秒起：右上與左下各一組放射爆炸線（雙色粗線、圓頭），每 1.4 秒向外擴散一次並淡出；旁邊三顆星星依序彈出並慢慢旋轉、閃爍。
5. 停留時每個字以不同相位輕微搖晃（±3°、上下 5px），像綜藝節目的活潑字卡。`,
    build(s, f, t, tl, h) {
      const size = 170, outer = deep(t), light = lum(t.acc) > 200;
      const fill = light ? 0xFFFFFF : t.acc, inner = light ? t.c2 : 0xFFFFFF;
      const chs = [...f.text], gap = 16;
      const ws = chs.map(ch => ch === ' ' ? size * .35 : adv(ch, size, 800, h.font) + gap);
      const total = ws.reduce((a, b) => a + b, 0);
      const word = new PIXI.Container(); word.x = h.cx; word.y = h.cy + 30; s.addChild(word);
      const k = Math.min(1, 1500 / total); word.sc = k;
      let x = -total / 2;
      chs.forEach((ch, i) => {
        const c = new PIXI.Container(); c.x = x + ws[i] / 2; x += ws[i]; word.addChild(c);
        const w = new PIXI.Container(); c.addChild(w);
        w.addChild(h.T(ch, size, { w: 800, fill: outer, stroke: outer, sw: 44, shadow: 0x000000, sa: .55, sd: 14, sb: 4 }));
        w.addChild(h.T(ch, size, { w: 800, fill, stroke: inner, sw: 16 }));
        const gl = h.T(ch, size, { w: 800, fill: h.mix(fill, 0xFFFFFF, .3) });
        const gm = h.R(size * 1.6, size * .52, 0xFFFFFF); gm.x = -size * .8; gm.y = -size * .62;
        w.addChild(gl, gm); gl.mask = gm;
        c.alpha = 0;
        tl.fromTo(c, { y: -280, alpha: 0, sc: .3, rot: i % 2 ? 18 : -18 }, { y: 0, alpha: 1, sc: 1, rot: 0, duration: .6, ease: 'back.out(2.2)' }, .15 + i * .09);
        h.tick(tt => { const e = clamp((tt - (.75 + i * .09)) / .4); w.rot = Math.sin(tt * 4.2 + i * 1.1) * 3.2 * e; w.y = Math.sin(tt * 3.1 + i * .8) * 5 * e; });
      });
      const half = total * k / 2;
      /* 小標籤 */
      const tag = new PIXI.Container(); tag.x = h.cx - half + 90; tag.y = h.cy - 158; tag.rot = -6; s.addChild(tag);
      const tt0 = h.T(f.tag, 42, { w: 800, fill: 0xFFFFFF }); centerAt(h, tt0, 0, 0, 42, 800);
      tag.addChild(h.R(tt0.width + 56, 72, outer, { r: 35, c: true, stroke: 0xFFFFFF, sw: 5 }), tt0);
      tag.sc = 0; tl.to(tag, { sc: 1, duration: .45, ease: 'back.out(3)' }, .9);
      /* 爆炸線 */
      const bursts = [{ x: h.cx + half + 30, y: h.cy - 100, a0: -100, a1: 10 }, { x: h.cx - half - 30, y: h.cy + 130, a0: 100, a1: 200 }];
      const lines = new PIXI.Graphics(); s.addChild(lines);
      h.tick(tt => {
        lines.clear(); if (tt < 1.0) return;
        const u = ((tt - 1.0) % 1.4) / 1.4, al = 1 - u * u;
        for (const b of bursts) for (let j = 0; j < 5; j++) {
          const a = (b.a0 + (b.a1 - b.a0) * j / 4) * Math.PI / 180, r0 = 20 + 70 * u, r1 = r0 + 30 + 60 * (1 - u) * (j % 2 ? .7 : 1);
          const x0 = b.x + Math.cos(a) * r0, y0 = b.y + Math.sin(a) * r0, x1 = b.x + Math.cos(a) * r1, y1 = b.y + Math.sin(a) * r1;
          lines.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 15, color: outer, cap: 'round', alpha: al });
          lines.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 7, color: fill, cap: 'round', alpha: al });
        }
      });
      /* 星星 */
      [[bursts[0].x + 95, bursts[0].y - 70, 38], [bursts[0].x + 40, bursts[0].y + 90, 24], [bursts[1].x - 70, bursts[1].y - 60, 30]].forEach(([sx, sy, r], i) => {
        const g = star(new PIXI.Graphics(), 0, 0, r, r * .45).fill(i === 1 ? 0xFFFFFF : fill).stroke({ width: 6, color: outer, join: 'round' });
        g.x = sx; g.y = sy; g.sc = 0; s.addChild(g);
        tl.to(g, { sc: 1, duration: .4, ease: 'back.out(3)' }, 1.0 + i * .12);
        h.tick(tt => { if (tt > 1.5 + i * .12) { g.rot = (tt - 1.5) * 40 * (i % 2 ? -1 : 1); g.sc = 1 + Math.sin(tt * 6 + i * 2) * .12; } else g.rot = 0; });
      });
      tl.set({}, {}, 4.5);
    },
    thumbT: 2.2,
  });

  /* =================================================================
     2. 打字機
     ================================================================= */
  MG.add({
    id: 'typewriter', cat: 'fx', title: '打字機', sub: '文字一個一個打出，游標閃爍，可多行，標點自動停頓。',
    use: '旁白字卡、見證引言、信件朗讀、節目重點提示。', fit: '見證、講座、紀錄片節目', dur: 7, bg: 'bg_library', theme: 'goodtv',
    tags: ['逐字 tl.set', '閃爍游標', '多行排版', '標點停頓'],
    fields: [{ k: 'text', label: '內容（可多行）', v: '親愛的朋友：\n無論今天多麼疲憊，\n神的愛從來不曾離開你。', type: 'textarea' }],
    prompt: `1. 畫面中央一張深色半透明圓角字卡（不透明度約 0.78），左側 10px 強調色直條；0.1 秒起 0.5 秒淡入並上移 30px（power2.out）。
2. 0.7 秒起文字逐字打出（白字 62px、左對齊、行距 1.55 倍），每字間隔約 0.06–0.11 秒（依總字數自動調整，讓整段在約 4 秒內打完）；每字出現時從 1.25 倍縮回 1 倍。
3. 遇到「，。！？：」多停 0.18 秒；換行多停 0.25 秒，像真人打字的節奏。
4. 強調色直線游標跟在最後一個字後面：打字中保持亮著，打完後每 1 秒閃爍一次（亮 0.5 秒、暗 0.5 秒）。`,
    build(s, f, t, tl, h) {
      const lines = h.lines(f.text).slice(0, 6); if (!lines.length) lines.push(' ');
      const size = 62, lh = size * 1.55;
      const rows = lines.map(l => row(h, l, size, { w: 700, fill: 0xFFFFFF }));
      const maxW = Math.max(...rows.map(r => r.w), 200), k = Math.min(1, 1400 / maxW);
      const pw = maxW * k + 170, ph = lines.length * lh * k + 110;
      const box = new PIXI.Container(); box.x = h.cx; box.y = h.cy; s.addChild(box);
      box.addChild(h.R(pw, ph, h.mix(t.dark, 0x000000, .25), { r: 24, a: .78, c: true }));
      box.addChild(Object.assign(h.R(10, ph - 50, t.acc === 0xFFFFFF ? t.c2 : t.acc, { r: 5 }), { x: -pw / 2 + 32, y: -ph / 2 + 25 }));
      const txt = new PIXI.Container(); txt.sc = k; txt.x = -pw / 2 + 85; txt.y = -ph / 2 + 55 + lh * k / 2; box.addChild(txt);
      rows.forEach((r, i) => { r.y = i * lh; txt.addChild(r); });
      tl.fromTo(box, { alpha: 0, y: h.cy + 30 }, { alpha: 1, y: h.cy, duration: .5, ease: 'power2.out' }, .1);
      /* 時間表 */
      const n = rows.reduce((a, r) => a + r.items.length, 0);
      const it = clamp(3.6 / Math.max(1, n), .06, .11);
      const sched = []; let tm = .7;
      rows.forEach((r, li) => {
        r.items.forEach((c, ci) => {
          c.alpha = 0; sched.push({ t: tm, li, ci });
          tl.set(c, { alpha: 1 }, tm); tl.fromTo(c, { sc: 1.25 }, { sc: 1, duration: .12, ease: 'power2.out', immediateRender: false }, tm);
          tm += it + ('，。！？：、,.!?:;；'.includes(r.items[ci].text) ? .18 : 0);
        });
        tm += .25;
      });
      const last = sched.length ? sched[sched.length - 1].t : .7;
      const cc = lum(t.acc) < 100 || t.acc === 0xFFFFFF ? 0xFFD54A : t.acc;
      const caret = h.R(6, size * 1.05, cc, { r: 3 }); txt.addChild(caret);
      h.tick(tt => {
        let cur = -1; for (let i = 0; i < sched.length; i++) if (sched[i].t <= tt) cur = i; else break;
        let li = 0, x = 0;
        if (cur >= 0) { const q = sched[cur], r = rows[q.li]; li = q.li; x = r.xs[q.ci] + r.ws[q.ci]; }
        caret.x = x + 6; caret.y = li * lh - size * .52;
        const typing = tt >= .6 && tt <= last + .35;
        caret.visible = tt > .55 && (typing || ((tt - last) % 1) < .5);
      });
      tl.set({}, {}, 7);
    },
    thumbT: 5.5,
  });

  /* =================================================================
     3. 粒子聚字
     ================================================================= */
  MG.add({
    id: 'particle-text', cat: 'fx', title: '粒子聚字', sub: '上千顆光點從四面八方聚合成字，停留後再隨風散開。',
    use: '節目主題字、特會標語、重要宣告的華麗出場。', fit: '特會、節慶特輯、片頭', dur: 5.6, bg: 'bg_goldhall', theme: 'winner',
    tags: ['離屏 Canvas 取樣', '粒子 2000+', '依 t 計算位置', '低解析光暈'],
    fields: [{ k: 'text', label: '主文字', v: '平安喜樂' }, { k: 'sub', label: '副標', v: '願主賜福滿滿' }],
    prompt: `1. 把主文字（特粗 250px）畫到離屏 Canvas，每隔約 5px 取樣一次有筆畫的像素，得到約 2000–3000 個目標點。
2. 每顆粒子起點隨機散在畫面四周（距中心 500–1200px），大小 3–5px，85% 白色、15% 強調色。
3. 0.1–2.4 秒：粒子由左到右依序出發（延遲 = 0.1 + 水平位置×0.7 + 隨機 0.35 秒），1.3 秒內以 easeOutCubic 飛到目標點，途中帶一點弧形漩渦偏移。
4. 停留時粒子在原位輕微閃動（±1px），2.6 秒副標淡入上移。
5. 3.9 秒副標淡出；4.0 秒起粒子由左到右被「風」吹散：向外加速飛出、往上飄並淡出（約 1.2 秒）。
6. 另畫一張 1/4 解析度、模糊 3px 的光暈層，以「加亮」疊在粒子上，讓字有發光感。所有位置由時間 t 計算，可逐格渲染。`,
    async build(s, f, t, tl, h) {
      try { await document.fonts.load(`800 120px ${h.font}`, f.text); } catch { }
      const CW = 1800, CH = 420;
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
      const x = cv.getContext('2d');
      let fs = 250; x.font = `800 ${fs}px ${h.font}`;
      const tw = x.measureText(f.text).width; if (tw > 1640) fs = fs * 1640 / tw;
      x.font = `800 ${fs}px ${h.font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
      x.fillText(f.text, CW / 2, CH / 2);
      const data = x.getImageData(0, 0, CW, CH).data;
      let step = 5, pts;
      for (; ;) {
        pts = [];
        for (let y = 0; y < CH; y += step) for (let xx = 0; xx < CW; xx += step) if (data[(y * CW + xx) * 4 + 3] > 140) pts.push(xx, y);
        if (pts.length / 2 > 3000) step++; else break;
      }
      const N = pts.length / 2, rnd = MG.rng(23);
      const ox = h.cx - CW / 2, oy = h.cy - 50 - CH / 2;
      const P = [];
      for (let i = 0; i < N; i++) {
        const tx = ox + pts[i * 2], ty = oy + pts[i * 2 + 1];
        const a = rnd() * Math.PI * 2, d = 500 + rnd() * 700;
        const dx = tx - h.cx, dy = ty - (h.cy - 50), dl = Math.hypot(dx, dy) || 1;
        P.push({
          tx, ty, sx: h.cx + Math.cos(a) * d * 1.25, sy: h.cy + Math.sin(a) * d * .75,
          dl: .1 + (pts[i * 2] / CW) * .7 + rnd() * .35, sw: (rnd() - .5) * 320,
          sz: rnd() < .15 ? 5 : 3 + rnd(), acc: rnd() < .15, ph: rnd() * 6.28,
          vx: dx / dl + (rnd() - .5) * .8, vy: dy / dl + (rnd() - .5) * .8 - .4, sp: 500 + rnd() * 600,
          od: 4.0 + (pts[i * 2] / CW) * .35,
        });
      }
      const accC = h.css(lift(h, t.acc, .5)), white = '#ffffff';
      const main = h.liveCanvas(h.W, h.H); s.addChild(main);
      const gsm = document.createElement('canvas'); gsm.width = h.W / 4; gsm.height = h.H / 4; const gx = gsm.getContext('2d');
      const glow = h.liveCanvas(h.W / 4, h.H / 4); glow.scale.set(4); glow.blendMode = 'add'; s.addChild(glow);
      const sub = h.T(f.sub, 56, { w: 700, fill: 0xFFFFFF, ls: 8, shadow: true }); sub.x = h.cx; sub.y = h.cy + 150; sub.alpha = 0; s.addChild(sub);
      tl.fromTo(sub, { alpha: 0, y: h.cy + 180 }, { alpha: 1, y: h.cy + 150, duration: .6, ease: 'power2.out' }, 2.6);
      tl.to(sub, { alpha: 0, duration: .4 }, 3.9);
      const X = new Float32Array(N), Y = new Float32Array(N), A = new Float32Array(N);
      h.tick(tt => {
        for (let i = 0; i < N; i++) {
          const p = P[i];
          const k = clamp((tt - p.dl) / 1.3), e = 1 - Math.pow(1 - k, 3);
          const px = -(p.ty - p.sy), py = p.tx - p.sx, pl = Math.hypot(px, py) || 1, sw = Math.sin(Math.PI * e) * p.sw;
          let xx = p.sx + (p.tx - p.sx) * e + px / pl * sw, yy = p.sy + (p.ty - p.sy) * e + py / pl * sw;
          if (k <= 0) { xx += Math.sin(tt * 1.3 + p.ph) * 20; yy += Math.cos(tt * 1.1 + p.ph) * 20; }
          let al = .25 + .75 * e;
          if (k >= 1) { xx += Math.sin(tt * 2.3 + p.ph) * 1.1; yy += Math.cos(tt * 2.9 + p.ph) * 1.1; }
          const kd = clamp((tt - p.od) / 1.2);
          if (kd > 0) { const ed = kd * kd; xx += p.vx * p.sp * ed; yy += p.vy * p.sp * ed - 200 * ed; al *= 1 - kd; }
          X[i] = xx; Y[i] = yy; A[i] = al;
        }
        main.redraw(ctx => {
          for (const pass of [false, true]) {
            ctx.fillStyle = pass ? accC : white;
            for (let i = 0; i < N; i++) {
              const p = P[i]; if (p.acc !== pass || A[i] <= .01) continue;
              ctx.globalAlpha = A[i]; ctx.fillRect(X[i] - p.sz / 2, Y[i] - p.sz / 2, p.sz, p.sz);
            }
          }
          ctx.globalAlpha = 1;
        });
        gx.clearRect(0, 0, gsm.width, gsm.height); gx.fillStyle = accC;
        for (let i = 0; i < N; i++) { if (A[i] <= .01) continue; gx.globalAlpha = A[i] * .55; gx.fillRect(X[i] / 4 - 1, Y[i] / 4 - 1, 2, 2); }
        gx.globalAlpha = 1;
        glow.redraw(ctx => { ctx.filter = 'blur(3px)'; ctx.drawImage(gsm, 0, 0); ctx.filter = 'none'; });
      });
      tl.set({}, {}, 5.6);
    },
    thumbT: 3.2,
  });

  /* =================================================================
     4. 手寫揭示
     ================================================================= */
  MG.add({
    id: 'handwrite', cat: 'fx', title: '手寫揭示', sub: '毛筆感文字由左上到右下逐字刷出，筆刷光點跟著走，最後蓋上印章。',
    use: '經文標語、節目主題字、節慶祝福的書法感呈現。', fit: '講台、節慶特輯、靈修節目', dur: 5.5, bg: 'bg_sanctuary', theme: 'gospel400', font: 'kai',
    tags: ['逐字遮罩刷出', '筆刷光點拖尾', '印章蓋下', '標楷字型'],
    fields: [{ k: 'text', label: '主文字', v: '主恩滿溢' }, { k: 'seal', label: '印章字（1–4 字）', v: '恩典' }, { k: 'sub', label: '下方小字', v: '我一生一世必有恩惠慈愛隨著我' }],
    prompt: `1. 主文字用標楷體（或書法字型）200px 白字、柔和深色陰影，置中。
2. 0.4 秒起逐字書寫，每字 0.6 秒、間隔 0.62 秒：遮罩為一個由字框左上角往右下延伸的三角形（x+y ≤ d），d 依 easeInOut 從 0 長到字框對角，等於筆刷由左上刷到右下。
3. 筆刷頭：白色柔光圓點＋強調色小光點，沿著遮罩前緣來回之字形移動（約 3.5 趟），後方拖著 10 顆逐漸變淡的金色光點。
4. 寫完後 0.1 秒：字下方一筆強調色毛筆線由左刷到右（0.5 秒，power2.inOut，線條微波浪）。
5. 再 0.3 秒：右側方形印章（強調色底、白字、內框）從 2.2 倍大重重蓋下（0.28 秒 power3.in），帶一點 -8° 旋轉，落地後輕微回彈。
6. 最後下方小字淡入上移。`,
    build(s, f, t, tl, h) {
      const chs = [...f.text].slice(0, 8), size = 200, gap = 14;
      const ws = chs.map(ch => adv(ch, size, 700, h.font) + gap), total = ws.reduce((a, b) => a + b, 0) - gap;
      const word = new PIXI.Container(); word.x = h.cx - 60; word.y = h.cy - 50; s.addChild(word);
      const k = Math.min(1, 1300 / total); word.sc = k;
      const dur1 = .6, gapT = .62, st0 = .4;
      let x = -total / 2, inkB = 0;
      const boxes = chs.map((ch, i) => {
        const cxi = x + ws[i] / 2 - gap / 2; x += ws[i];
        const tx = h.T(ch, size, { w: 700, fill: 0xFFFFFF, shadow: 0x000000, sa: .55, sb: 10, sd: 6 });
        const ik = ink(h, ch, size, 700); tx.x = cxi - ik.cx; tx.y = -ik.cy; word.addChild(tx);
        inkB = Math.max(inkB, ik.h / 2);
        const m = new PIXI.Graphics(); word.addChild(m); tx.mask = m;
        const S = Math.max(ik.w, ik.h, size * .5) + 50;
        const x0 = cxi - S / 2, y0 = -S / 2, st = st0 + i * gapT;
        const prog = tt => { const p = clamp((tt - st) / dur1); return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
        h.tick(tt => {
          const e = prog(tt), d = e * 2 * S * 1.02;
          tx.visible = d > 0; m.clear(); if (d > 0) m.poly([x0, y0, x0 + d, y0, x0, y0 + d]).fill(0xFFFFFF);
        });
        return { x0, y0, st, prog, S };
      });
      const head = (tt) => {
        for (const b of boxes) {
          if (tt < b.st || tt > b.st + dur1) continue;
          const S = b.S, e = b.prog(tt), d = e * 2 * S, lo = Math.max(0, d - S), hi = Math.min(d, S);
          const u = .5 + .5 * Math.sin(e * Math.PI * 7);
          const xx = lo + (hi - lo) * u; return [b.x0 + xx, b.y0 + d - xx];
        }
        return null;
      };
      const dustC = lift(h, t.acc, .5);
      const trail = [];
      for (let j = 10; j >= 1; j--) { const g = h.glow(14, dustC, .9); g.anchor.set(.5); word.addChild(g); trail.push([j, g]); }
      const hg = h.glow(46, 0xFFFFFF, .95); hg.anchor.set(.5); word.addChild(hg);
      const hc = h.glow(16, dustC, 1); hc.anchor.set(.5); word.addChild(hc);
      h.tick(tt => {
        const p = head(tt); hg.visible = hc.visible = !!p;
        if (p) { hg.x = hc.x = p[0]; hg.y = hc.y = p[1]; }
        for (const [j, g] of trail) { const q = head(tt - j * .025); g.visible = !!q; if (q) { g.x = q[0]; g.y = q[1]; g.alpha = 1 - j / 11; g.sc = 1 - j / 14; } }
      });
      const end = st0 + (chs.length - 1) * gapT + dur1;
      /* 毛筆底線 */
      const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([-total / 2 + u * total, inkB + 38 + Math.sin(u * Math.PI * 2.2) * 8]); }
      const ul = h.path(pts, { w: 14, color: lum(t.acc) > 235 ? t.c2 : t.acc }); word.addChildAt(ul, 0);
      tl.to(ul, { progress: 1, duration: .5, ease: 'power2.inOut' }, end + .1);
      /* 印章 */
      const sc = [...f.seal].slice(0, 4), sealC = lum(t.acc) > 200 ? t.c1 : t.acc;
      const ssz = sc.length > 2 ? 150 : 136;
      const seal = new PIXI.Container(); seal.x = h.cx - 60 + total * k / 2 + ssz / 2 + 50; seal.y = h.cy - 50 + inkB * k - ssz / 2 + 10; s.addChild(seal);
      seal.addChild(h.R(ssz, ssz, sealC, { r: 10, c: true }));
      seal.addChild(h.R(ssz - 18, ssz - 18, null, { r: 6, c: true, stroke: 0xFFFFFF, sw: 4 }));
      const fz = sc.length === 1 ? 84 : sc.length > 2 ? 50 : 52;
      sc.forEach((ch, i) => {
        const tx = h.T(ch, fz, { w: 700, fill: 0xFFFFFF });
        let px = 0, py = 0;
        if (sc.length > 2) { px = (i < 2 ? 1 : -1) * 30; py = (i % 2 ? 1 : -1) * 30; }
        else if (sc.length === 2) py = (i ? 1 : -1) * 29;
        centerAt(h, tx, px, py, fz, 700); seal.addChild(tx);
      });
      seal.alpha = 0;
      tl.fromTo(seal, { alpha: 0, sc: 2.2, rot: -18 }, { alpha: 1, sc: 1, rot: -8, duration: .28, ease: 'power3.in' }, end + .4)
        .to(seal, { sc: 1.06, duration: .08, yoyo: true, repeat: 1, ease: 'power1.out' }, end + .68);
      const sub = h.T(f.sub, 48, { w: 700, fill: 0xFFFFFF, ls: 6, shadow: true, sa: .6 }); sub.x = h.cx; sub.alpha = 0; s.addChild(sub);
      if (sub.width > 1500) sub.sc = 1500 / sub.width;
      const sy0 = h.cy - 50 + (inkB + 120) * k;
      tl.fromTo(sub, { alpha: 0, y: sy0 + 25 }, { alpha: 1, y: sy0, duration: .6, ease: 'power2.out' }, end + .7);
      tl.set({}, {}, 5.5);
    },
    thumbT: 4.4,
  });

  /* =================================================================
     5. 霓虹字
     ================================================================= */
  MG.add({
    id: 'neon', cat: 'fx', title: '霓虹字', sub: '霓虹燈管招牌，逐字開燈閃爍後點亮，外圍多層發光。',
    use: '青年節目、夜間特會、音樂會主題字、節目單元名。', fit: '青年、音樂、節慶節目', dur: 5, bg: 'bg_stage', theme: 'goodtv',
    tags: ['多層模糊發光', '固定閃爍序列', '燈管邊框', '待機嗡嗡閃'],
    fields: [{ k: 'text', label: '主文字', v: '喜樂滿滿' }, { k: 'sub', label: '副文字', v: '每晚 8 點 與你相聚' }],
    prompt: `1. 深色半透明招牌底板（圓角 30px、不透明度 0.72），上面兩行霓虹字：主文字 150px（強調色燈管），副文字 64px（副色燈管）。
2. 每一行由 4 層疊成：熄燈時的暗色燈管（不透明度 0.55）、大範圍模糊光暈（blur 26）、中範圍光暈（blur 8）、燈管本體（中心接近白、外框彩色 5px 描邊）。
3. 開燈：主文字 0.4 秒起逐字點亮（每字錯開 0.06 秒＋隨機 0.1 秒），每字依固定序列閃爍：亮 0.05→暗 0.12→亮 0.04→暗 0.16→半亮 0.05→暗 0.13→常亮；副文字 1.4 秒起、邊框 1.1 秒起、右上角愛心 1.8 秒起，用同樣的序列。
4. 常亮後亮度每格輕微抖動（0.94–1.0），2.9–3.2 秒中間那個字故障閃爍一下，像真的老霓虹燈。
5. 所有閃爍以時間 t 計算，不用亂數時間，可逐格渲染。`,
    build(s, f, t, tl, h) {
      const neonC = c => { let x = c; if (lum(x) < 120) x = h.mix(x, 0xFFFFFF, .35); return x; };
      const n1 = neonC(t.acc), n2 = neonC(Math.abs(lum(t.c2) - lum(t.acc)) < 25 ? t.c1 : t.c2);
      const seq = [[0, 0], [.0, 1], [.05, 0], [.17, 1], [.21, 0], [.37, .6], [.42, 0], [.55, 1]];
      const lev = (tt, st) => { const x = tt - st; if (x < 0) return 0; let v = 0; for (const [a, l] of seq) if (x >= a) v = l; return v; };
      const hum = (tt, i) => .94 + .06 * Math.abs(Math.sin(tt * 31 + i * 2.1));
      const rnd = MG.rng(5);
      const mk = (str, size, color, y, st, buzz) => {
        const L = new PIXI.Container(); L.y = y;
        const off = h.chars(str, size, { w: 800, fill: h.mix(color, 0x000000, .55) }); off.alpha = .55;
        const big = h.chars(str, size, { w: 800, fill: color, stroke: color, sw: 12 }); big.filters = [new PIXI.BlurFilter({ strength: 26, quality: 4 })];
        const mid = h.chars(str, size, { w: 800, fill: color, stroke: color, sw: 6 }); mid.filters = [new PIXI.BlurFilter({ strength: 8, quality: 3 })];
        const tube = h.chars(str, size, { w: 800, fill: h.mix(color, 0xFFFFFF, .72), stroke: color, sw: 5 });
        L.addChild(off, big, mid, tube);
        const sts = off.items.map((_, i) => st + i * .06 + rnd() * .1);
        h.tick(tt => {
          off.items.forEach((_, i) => {
            let v = lev(tt, sts[i]) * hum(tt, i);
            if (buzz && i === Math.floor(off.items.length / 2) && tt > 2.9 && tt < 3.2) v *= (Math.floor(tt * 25) % 3) ? 1 : .15;
            big.items[i].alpha = v * .9; mid.items[i].alpha = v; tube.items[i].alpha = v;
          });
        });
        L.w = off.w; return L;
      };
      const sign = new PIXI.Container(); sign.x = h.cx; sign.y = h.cy; s.addChild(sign);
      const l1 = mk(f.text, 150, n1, -55, .4, true), l2 = mk(f.sub, 64, n2, 105, 1.4, false);
      const w = Math.max(l1.w, l2.w) + 220, bh = 420;
      const k = Math.min(1, 1700 / w); sign.sc = k;
      sign.addChild(h.R(w, bh, 0x08080F, { r: 30, a: .72, c: true }));
      const frame = new PIXI.Container(); sign.addChild(frame);
      const fg = h.R(w - 50, bh - 50, null, { r: 22, c: true, stroke: n2, sw: 12 }); fg.filters = [new PIXI.BlurFilter({ strength: 14, quality: 3 })];
      const ft = h.R(w - 50, bh - 50, null, { r: 22, c: true, stroke: h.mix(n2, 0xFFFFFF, .6), sw: 4 });
      frame.addChild(fg, ft);
      const hz = new PIXI.Container(); hz.x = w / 2 - 70; hz.y = -bh / 2 + 70; hz.rot = 12; sign.addChild(hz);
      const hb = heart(new PIXI.Graphics(), 0, 0, 30).stroke({ width: 12, color: n1 }); hb.filters = [new PIXI.BlurFilter({ strength: 10, quality: 3 })];
      const ht = heart(new PIXI.Graphics(), 0, 0, 30).stroke({ width: 4, color: h.mix(n1, 0xFFFFFF, .7) });
      hz.addChild(hb, ht);
      sign.addChild(l1, l2);
      h.tick(tt => { const v = lev(tt, 1.1) * hum(tt, 9); frame.alpha = .15 + .85 * v; const u = lev(tt, 1.8) * hum(tt, 4); hz.alpha = .2 + .8 * u; });
      tl.fromTo(sign, { alpha: 0 }, { alpha: 1, duration: .3 }, 0);
      tl.set({}, {}, 5);
    },
    thumbT: 3.6,
  });

  /* =================================================================
     6. 故障字
     ================================================================= */
  MG.add({
    id: 'glitch', cat: 'fx', title: '故障字 Glitch', sub: 'RGB 分離＋橫向切片錯位，間歇觸發數位故障感。',
    use: '節目預告、懸疑揭曉、青年節目、科技主題單元的標題。', fit: '青年、科技、預告 Promo', dur: 5, bg: 'bg_tech', theme: 'ai',
    tags: ['RGB 分離', '切片錯位', '間歇觸發', '固定種子亂數'],
    fields: [{ k: 'text', label: '主文字', v: '驚喜揭曉' }, { k: 'sub', label: '副標條', v: '今晚 8 點 首播' }],
    prompt: `1. 主文字 180px 特粗白字（帶陰影）拍成貼圖，依固定種子切成 10–50px 高的橫向切片；複製三組：紅（#FF1E56，加亮混合）、青（#1EE6FF，加亮混合）、白（正常）。
2. 平常紅、青兩層左右各偏移 3px，形成細微色差邊。
3. 故障觸發時段：0.15–0.8 秒（進場，強度 1，畫面忽隱忽現）、1.9–2.1 秒（0.7）、2.95–3.1 秒（0.5）、3.8–4.1 秒（0.9）。
4. 故障時每 1/24 秒換一次亂數：約 30–60% 的切片水平錯位（最多 ±80px），紅青分離加大到 ±21px，並隨機閃出 6 條強調色／白色／青色雜訊橫條。
5. 0.9 秒：下方強調色副標條由左往右擦出（0.45 秒，power3.out），之後故障時也跟著抖動。`,
    build(s, f, t, tl, h) {
      const src = new PIXI.Container();
      const tx = h.T(f.text, 180, { w: 800, fill: 0xFFFFFF, ls: 6, shadow: true, sa: .5 }); src.addChild(tx);
      if (tx.width > 1600) tx.sc = 1600 / tx.width;
      const b = new PIXI.Rectangle(-tx.width / 2 - 40, -tx.height / 2 - 40, tx.width + 80, tx.height + 80);
      const tex = h.own(MG.app.renderer.generateTexture({ target: src, resolution: 1, frame: b }));
      src.destroy({ children: true });
      const ox = h.cx + b.x, oy = h.cy - 40 + b.y, TW = tex.frame.width, TH = tex.frame.height;
      const rr = MG.rng(5), slices = []; let y = 0;
      while (y < TH) { const hh = Math.min(TH - y, 10 + Math.floor(rr() * 40)); slices.push([y, hh]); y += hh; }
      const layers = [{ tint: 0xFF1E56, blend: 'add', dx: -1 }, { tint: 0x1EE6FF, blend: 'add', dx: 1 }, { tint: 0xFFFFFF, blend: 'normal', dx: 0 }];
      const root = new PIXI.Container(); s.addChild(root);
      const spr = layers.map(L => {
        const c = new PIXI.Container(); root.addChild(c);
        return slices.map(([sy, sh]) => {
          const tt = h.own(new PIXI.Texture({ source: tex.source, frame: new PIXI.Rectangle(tex.frame.x, tex.frame.y + sy, TW, sh) }));
          const sp = new PIXI.Sprite(tt); sp.tint = L.tint; sp.blendMode = L.blend; sp.y = oy + sy; sp.x = ox; c.addChild(sp); return sp;
        });
      });
      const noise = new PIXI.Graphics(); s.addChild(noise);
      const bursts = [[.15, .8, 1], [1.9, 2.1, .7], [2.95, 3.1, .5], [3.8, 4.1, .9]];
      const gl = tt => { for (const [a, e, v] of bursts) if (tt >= a && tt < e) return v; return 0; };
      /* 副標條 */
      const light = lum(t.acc) > 170;
      const bar = new PIXI.Container(); bar.x = h.cx; bar.y = h.cy + 125; s.addChild(bar);
      const st = h.T(f.sub, 50, { w: 800, fill: light ? t.dark : 0xFFFFFF, ls: 6 }); centerAt(h, st, 0, 0, 50, 800);
      const bw = st.width + 90; bar.addChild(h.R(bw, 78, t.acc, { r: 6, c: true }), st);
      const bm = h.R(bw + 20, 100, 0xFFFFFF); bm.x = -bw / 2 - 10; bm.y = -50; bar.addChild(bm); bar.mask = bm; bm.sx = 0;
      tl.to(bm, { sx: 1, duration: .45, ease: 'power3.out' }, .9);
      h.tick(tt => {
        const g = gl(tt), R = MG.rng(Math.floor(tt * 24) * 97 + 13);
        root.visible = tt >= .15 && (tt > .8 || R() < .7);
        const offs = slices.map(() => g > 0 && R() < .3 + .3 * g ? (R() - .5) * 160 * g : 0);
        spr.forEach((arr, li) => {
          const L = layers[li];
          arr.forEach((sp, j) => { sp.x = ox + offs[j] + L.dx * (3 + 18 * g) + (L.dx && g ? (R() - .5) * 10 * g : 0); });
        });
        noise.clear();
        if (g > 0 && root.visible) {
          const cols = [t.acc, 0xFFFFFF, 0x1EE6FF];
          for (let i = 0; i < 6; i++) noise.rect(ox - 120 + R() * (TW + 240), oy + R() * TH, 40 + R() * 260, 4 + R() * 10).fill({ color: cols[i % 3], alpha: .85 });
        }
        bar.x = h.cx + (tt > 1.35 && g > 0 ? (R() - .5) * 40 * g : 0);
      });
      tl.set({}, {}, 5);
    },
    thumbT: 2.0,
  });

  /* =================================================================
     7. 3D 翻轉字
     ================================================================= */
  MG.add({
    id: 'flip-3d', cat: 'fx', title: '3D 翻轉字', sub: '每個字繞 X 軸翻轉進場，帶立體厚度與明暗，最後翻轉離場。',
    use: '金句、節目口號、單元標題的立體出場。', fit: '講座、生活、片頭標語', dur: 5, bg: 'bg_news', theme: 'goodtv',
    tags: ['scaleY 模擬 3D', '多層厚度', '明暗陰影', 'back.out stagger'],
    fields: [{ k: 'text', label: '第一行', v: '喜樂的心' }, { k: 'sub', label: '第二行', v: '乃是良藥' }, { k: 'ref', label: '出處', v: '箴言 17:22' }],
    prompt: `1. 兩行字：第一行 170px 白色字面＋深主色厚度；第二行 120px 強調色字面＋更深的強調色厚度。
2. 每個字由 9 層往下偏移的深色複製疊出約 16px 厚度，字下方一個橢圓陰影。
3. 進場：每字從 -95°（平躺）繞 X 軸翻到 0°，用 scaleY = cos(角度) 模擬，厚度層隨角度改變偏移、角度越大字面越暗；ease 用 back.out(1.6)，每字 0.75 秒、間隔 0.09 秒；第一行 0.2 秒起，第二行 0.8 秒起。
4. 1.6 秒出處小字淡入。
5. 4.3 秒起每字依序往後翻到 95° 消失（power2.in，0.45 秒，間隔 0.05 秒）。`,
    build(s, f, t, tl, h) {
      const mkRow = (str, size, y, face, side, start) => {
        const chs = [...str], gap = size * .1;
        const ws = chs.map(ch => ch === ' ' ? size * .35 : adv(ch, size, 800, h.font) + gap), total = ws.reduce((a, b) => a + b, 0);
        const r = new PIXI.Container(); r.x = h.cx; r.y = y; r.sc = Math.min(1, 1600 / total); s.addChild(r);
        let x = -total / 2;
        chs.forEach((ch, i) => {
          const c = new PIXI.Container(); c.x = x + ws[i] / 2; x += ws[i]; r.addChild(c);
          const sh = new PIXI.Graphics().ellipse(0, size * .62, size * .42, size * .08).fill({ color: 0x000000, alpha: .35 }); c.addChild(sh);
          const D = 9, dz = size * .011, ext = [];
          for (let k = D; k >= 1; k--) { const e = h.T(ch, size, { w: 800, fill: h.mix(side, 0x000000, k / D * .35) }); c.addChild(e); ext.push([k, e]); }
          const fc = h.T(ch, size, { w: 800, fill: face }); c.addChild(fc);
          const sd = h.T(ch, size, { w: 800, fill: 0x000000 }); c.addChild(sd);
          const stt = { a: -95 };
          tl.to(stt, { a: 0, duration: .75, ease: 'back.out(1.6)' }, start + i * .09);
          tl.to(stt, { a: 95, duration: .45, ease: 'power2.in' }, 4.3 + i * .05);
          h.tick(() => {
            const rad = stt.a * Math.PI / 180, co = Math.cos(rad), sn = Math.sin(rad);
            c.visible = Math.abs(stt.a) < 94;
            const sy = Math.max(.01, co);
            fc.sy = sd.sy = sy; sd.alpha = (1 - co) * .55 + (stt.a > 0 ? sn * .2 : 0);
            for (const [k, e] of ext) { e.sy = sy; e.y = k * dz * (.9 * co - sn * 2.4); e.x = k * dz * .35; }
            sh.alpha = Math.abs(sn) * .8; sh.sx = .6 + .4 * co;
          });
        });
        return r;
      };
      const side1 = h.mix(deep(t), 0x000000, .25);
      const faceB = lum(t.acc) > 230 ? 0xFFF3B0 : lift(h, t.acc, .3);
      mkRow(f.text, 170, h.cy - 110, 0xFFFFFF, side1, .2);
      mkRow(f.sub, 120, h.cy + 95, faceB, h.mix(faceB, 0x000000, .55), .8);
      const ref = h.T(f.ref, 42, { w: 700, fill: 0xFFFFFF, ls: 8, shadow: true, sa: .6 }); ref.x = h.cx; ref.y = h.cy + 225; ref.alpha = 0; s.addChild(ref);
      tl.fromTo(ref, { alpha: 0, y: h.cy + 245 }, { alpha: 1, y: h.cy + 225, duration: .5, ease: 'power2.out' }, 1.6);
      tl.to(ref, { alpha: 0, duration: .3 }, 4.3);
      tl.set({}, {}, 5);
    },
    thumbT: 2.5,
  });

  /* =================================================================
     8. 擬聲字爆發
     ================================================================= */
  MG.add({
    id: 'burst-word', cat: 'fx', title: '擬聲字爆發', sub: '「哇！」大字彈出，爆炸框、放射線、星星與愛心噴發。',
    use: '驚喜、讚嘆、得獎、抽獎揭曉等高潮瞬間的漫畫式花字。', fit: '兒童、綜藝、活動特輯', dur: 4.5, bg: 'bg_kids', theme: 'goodtv',
    tags: ['elastic 彈出', '漫畫爆炸框', '放射速度線', '星星愛心噴發'],
    fields: [{ k: 'text', label: '擬聲字', v: '哇！' }, { k: 'sub', label: '下方小字', v: '太神奇了' }],
    prompt: `1. 中央兩層鋸齒狀「漫畫爆炸框」（16 角）：後層副色、前層強調色，都有 10px 深色描邊；0.12 秒以 back.out(2.5) 從 0 彈到 1，之後緩慢旋轉。
2. 0.2 秒：擬聲字 300px（白字、副色內描邊、深色粗外描邊、投影）從 0 倍＋-12° 以 elastic.out(1, 0.45) 彈到 1 倍（0.9 秒）。
3. 0.2–0.8 秒：32 條白色放射速度線從爆炸框外緣向外射出並變細；2.2 秒再射一次，字同時再彈一下（放大 12%）。
4. 0.35 秒：40 個星星、愛心、圓點以不同角度噴出（初速 500–1200px/s，帶重力與旋轉），1.5 秒內縮小消失；2.2 秒第二波 18 個。
5. 0.9 秒：下方深色膠囊小字彈出（back.out）。`,
    build(s, f, t, tl, h) {
      const dark = t.dark, accF = lum(t.acc) > 235 ? 0xFFD54A : t.acc;
      const jag = (g, n, r1, r2, seed) => { const R = MG.rng(seed), p = []; for (let i = 0; i < n * 2; i++) { const r = (i % 2 ? r2 : r1) * (.9 + R() * .2), a = i * Math.PI / n; p.push(Math.cos(a) * r, Math.sin(a) * r); } return g.poly(p); };
      const C = { x: h.cx, y: h.cy - 30 };
      const bgc = new PIXI.Container(); bgc.x = C.x; bgc.y = C.y; s.addChild(bgc);
      const spin = new PIXI.Container(); bgc.addChild(spin);
      spin.addChild(jag(new PIXI.Graphics(), 16, 360, 270, 3).fill(t.c2).stroke({ width: 10, color: dark, join: 'round' }));
      const j1 = jag(new PIXI.Graphics(), 16, 320, 245, 9).fill(accF).stroke({ width: 10, color: dark, join: 'round' }); j1.rot = 11; spin.addChild(j1);
      bgc.sc = 0; tl.to(bgc, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, .12);
      const rays = new PIXI.Graphics(); rays.x = C.x; rays.y = C.y; s.addChildAt(rays, 0);
      const RR = MG.rng(41), ray = Array.from({ length: 32 }, (_, i) => ({ a: i / 32 * Math.PI * 2 + RR() * .1, l: 500 + RR() * 300 }));
      const wd = new PIXI.Container(); wd.x = C.x; wd.y = C.y; s.addChild(wd);
      const inner = new PIXI.Container(); wd.addChild(inner);
      const tx0 = h.T(f.text, 300, { w: 800, fill: dark, stroke: dark, sw: 54, shadow: 0x000000, sa: .5, sd: 16, sb: 4 });
      const tx1 = h.T(f.text, 300, { w: 800, fill: 0xFFFFFF, stroke: t.c2, sw: 20 });
      inner.addChild(tx0, tx1);
      const ik = ink(h, f.text, 300, 800); tx0.x = tx1.x = -ik.cx; tx0.y = tx1.y = -ik.cy;
      const kw = Math.min(1, 470 / Math.max(1, ik.w)); inner.sc = kw;
      wd.sc = 0; tl.fromTo(wd, { sc: 0, rot: -12 }, { sc: 1, rot: 0, duration: .9, ease: 'elastic.out(1,.45)' }, .2);
      /* 噴發粒子 */
      const cols = [accF, 0xFFFFFF, h.mix(accF, 0xFF4D88, .6), lift(h, t.c2, .3)];
      const parts = [], PR = MG.rng(77);
      const emit = (n, t0, sc) => {
        for (let i = 0; i < n; i++) {
          const kind = i % 3, col = cols[i % 4], g = new PIXI.Graphics(), r = (16 + PR() * 18) * sc;
          if (kind === 0) star(g, 0, 0, r, r * .45).fill(col).stroke({ width: 4, color: dark, join: 'round' });
          else if (kind === 1) heart(g, 0, 0, r * .9).fill(col === 0xFFFFFF ? h.mix(accF, 0xFF4D88, .6) : col).stroke({ width: 4, color: dark });
          else g.circle(0, 0, r * .45).fill(col).stroke({ width: 4, color: dark });
          g.visible = false; s.addChild(g);
          parts.push({ g, t0, a: PR() * Math.PI * 2, v: (500 + PR() * 700) * sc, spin: (PR() - .5) * 8, life: 1.3 + PR() * .4 });
        }
      };
      emit(40, .35, 1); emit(18, 2.2, .8);
      h.tick(tt => {
        rays.clear();
        for (const w0 of [.2, 2.2]) {
          const p = (tt - w0) / .6; if (p < 0 || p > 1) continue;
          const e = 1 - Math.pow(1 - p, 3);
          for (const r of ray) {
            const hd = 340 + e * r.l, tl0 = 340 + clamp((p - .2) / .8) * r.l;
            rays.moveTo(Math.cos(r.a) * tl0, Math.sin(r.a) * tl0).lineTo(Math.cos(r.a) * hd, Math.sin(r.a) * hd).stroke({ width: 3 + 9 * (1 - p), color: 0xFFFFFF, cap: 'round', alpha: 1 - p * .4 });
          }
        }
        spin.rot = tt * 6;
        const bp = tt - 2.2; inner.sc = kw * (1 + (bp > 0 && bp < .5 ? Math.sin(bp / .5 * Math.PI) * .12 : 0) + (tt > 1.2 ? Math.sin(tt * 3) * .015 : 0));
        for (const p of parts) {
          const dt = tt - p.t0; p.g.visible = dt > 0 && dt < p.life; if (!p.g.visible) continue;
          const d = p.v * (1 - Math.exp(-2.2 * dt)) / 2.2;
          p.g.x = C.x + Math.cos(p.a) * (d + 200); p.g.y = C.y + Math.sin(p.a) * (d + 200) * .85 + 320 * dt * dt;
          p.g.sc = Math.min(1, dt / .15) * (1 - Math.pow(dt / p.life, 3)); p.g.rotation = p.spin * dt;
        }
      });
      const pill = new PIXI.Container(); pill.x = h.cx; pill.y = h.cy + 300; s.addChild(pill);
      const ps = h.T(f.sub, 48, { w: 800, fill: 0xFFFFFF, ls: 6 }); centerAt(h, ps, 0, 0, 48, 800);
      pill.addChild(h.R(ps.width + 70, 80, dark, { r: 40, c: true, stroke: 0xFFFFFF, sw: 5 }), ps);
      pill.sc = 0; tl.to(pill, { sc: 1, duration: .45, ease: 'back.out(3)' }, .9);
      tl.set({}, {}, 4.5);
    },
    thumbT: .9,
  });

  /* =================================================================
     9. 動態文字排版
     ================================================================= */
  MG.add({
    id: 'kinetic-type', cat: 'fx', title: '動態文字排版', sub: '一句話拆成幾個詞，以不同大小、方向、顏色依序排進畫面，像歌詞 MV。',
    use: '金句、宣傳標語、歌詞 MV、短影音開頭的節奏感文字。', fit: '青年、音樂、宣傳 Promo', dur: 6, bg: 'bg_stage', theme: 'goodtv',
    tags: ['Kinetic Typography', '多方向進場', 'blur 聚焦', '節奏排版'],
    fields: [{ k: 'text', label: '詞組（每行一個）', v: '神愛你\n比你想像的\n還要更多\n更深\n更長久', type: 'textarea' }],
    prompt: `1. 一句話拆成 3–7 個詞，每個詞一行、靠左排成一欄並有不同縮排；字級依序約 96／150／190／110／160px，整欄自動縮放到畫面安全框內並置中。
2. 每個詞間隔 0.5 秒進場（0.3 秒起），輪流使用：左側滑入＋模糊聚焦（power4.out）、由下往上推入（power3.out）、從 2.4 倍放大縮回＋模糊（power3.out）、右側滑入、從上方掉下＋旋轉回正（back.out(2)）。
3. 顏色輪替：白字、強調色字、強調色底框反白字、淺副色字、強調色字，全部帶柔和陰影。
4. 左側一條強調色直線隨詞組出現由上往下長出。
5. 整組像鏡頭慢慢推近（每秒放大約 0.8%）；5.2 秒起各詞依序往左淡出（power2.in，間隔 0.05 秒）。`,
    build(s, f, t, tl, h) {
      const words = h.lines(f.text).slice(0, 7); if (!words.length) words.push('—');
      const sizes = [96, 150, 190, 110, 160, 130, 120], ind = [0, 70, 0, 150, 40, 100, 20];
      const dirs = ['left', 'up', 'zoom', 'right', 'drop'];
      const accT = lift(h, t.acc, .5), c2l = h.mix(t.c2, 0xFFFFFF, .45), boxC = t.acc, boxT = lum(t.acc) > 160 ? t.dark : 0xFFFFFF;
      const wrap = new PIXI.Container(); wrap.x = h.cx; wrap.y = h.cy; s.addChild(wrap);
      const inner = new PIXI.Container(); wrap.addChild(inner);
      let y = 0, maxW = 0; const items = [];
      words.forEach((wd, i) => {
        const size = sizes[i], st = i % 5;
        const fill = st === 0 ? 0xFFFFFF : st === 1 || st === 4 ? accT : st === 2 ? boxT : c2l;
        const tx = h.T(wd, size, { w: 800, fill, anchor: [0, .5], shadow: st === 2 ? undefined : true, sa: .5, ls: 2 });
        const c = new PIXI.Container(); c.addChild(tx);
        if (st === 2) {
          const ik = ink(h, wd, size, 800);
          tx.y = -ik.cy;
          const bx = h.R(ik.w + 70, ik.h + 44, boxC, { r: 10 }); bx.x = ik.l + tx.width / 2 - 35; bx.y = -ik.h / 2 - 22; c.addChildAt(bx, 0);
        }
        const hh = size * 1.28 + (st === 2 ? 16 : 0);
        c.x = ind[i]; c.y = y + hh / 2; y += hh; inner.addChild(c);
        maxW = Math.max(maxW, ind[i] + tx.width + (st === 2 ? 25 : 0)); items.push(c);
      });
      const H = y, k = Math.min(1, 1500 / maxW, 860 / H);
      inner.x = -maxW / 2; inner.y = -H / 2;
      const bar = h.R(10, H, lum(t.acc) > 235 ? t.c2 : t.acc, { r: 5 }); bar.x = -60; inner.addChild(bar); bar.sy = 0;
      tl.to(bar, { sy: 1, duration: .3 + words.length * .5, ease: 'power1.inOut' }, .3);
      items.forEach((c, i) => {
        const at = .3 + i * .5, d = dirs[i % 5], x0 = c.x, y0 = c.y; c.alpha = 0;
        if (d === 'left') tl.fromTo(c, { x: x0 - 320, alpha: 0, blur: 14 }, { x: x0, alpha: 1, blur: 0, duration: .6, ease: 'power4.out' }, at);
        else if (d === 'up') tl.fromTo(c, { y: y0 + 120, alpha: 0 }, { y: y0, alpha: 1, duration: .55, ease: 'power3.out' }, at);
        else if (d === 'zoom') tl.fromTo(c, { sc: 2.4, alpha: 0, blur: 20 }, { sc: 1, alpha: 1, blur: 0, duration: .55, ease: 'power3.out' }, at);
        else if (d === 'right') tl.fromTo(c, { x: x0 + 320, alpha: 0 }, { x: x0, alpha: 1, duration: .55, ease: 'power4.out' }, at);
        else tl.fromTo(c, { y: y0 - 160, alpha: 0, rot: -8 }, { y: y0, alpha: 1, rot: 0, duration: .6, ease: 'back.out(2)' }, at);
        tl.to(c, { x: x0 - 140, alpha: 0, duration: .35, ease: 'power2.in' }, 5.2 + i * .05);
      });
      tl.to(bar, { alpha: 0, duration: .3 }, 5.2);
      h.tick(tt => { wrap.sc = k * (1 + tt * .008); });
      tl.set({}, {}, 6);
    },
    thumbT: 3.6,
  });
})();
