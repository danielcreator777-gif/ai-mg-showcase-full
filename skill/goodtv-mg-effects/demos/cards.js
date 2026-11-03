/* ===== 字卡與重點 ===== */
(() => {
  /* ---------- 區域工具：對比、配色、版面 ---------- */
  const WH = 0xFFFFFF;
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c >> 16 & 255) + .7152 * f(c >> 8 & 255) + .0722 * f(c & 255); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  /* 從候選色挑第一個對比夠的，都不夠就用黑或白 */
  const pick = (bg, list, min = 3) => list.find(c => cr(c, bg) >= min) ?? (lum(bg) > .35 ? 0x161A24 : WH);
  /* 主題 → 實際用色 */
  const pal = (t, h) => {
    /* 面板用主色；若和節目文字色對比不足，就往反方向加深／提亮，保留節目原本的字色 */
    let panel = t.c1; const away = lum(t.ink) > .4 ? 0x0A0D18 : WH;
    for (let i = 0; i < 8 && cr(t.ink, panel) < 4.5; i++) panel = h.mix(panel, away, .12);
    const panelB = h.mix(panel, t.dark, .3);
    const txt = pick(panel, [t.ink, WH, t.dark], 4.5);
    const hi = pick(panel, [t.acc, h.mix(t.acc, WH, .5), t.c2, WH, t.dark], 3);
    const hiTxt = pick(hi, [t.dark, 0x161A24, WH], 4.5);
    const strong = pick(WH, [t.c1, h.mix(t.c1, t.dark, .5), t.dark], 4.5);
    const accW = pick(WH, [t.acc, t.c2, t.c1, h.mix(t.c1, t.dark, .5)], 3);
    const accWTxt = pick(accW, [WH, t.dark], 4.5);
    const ink = pick(WH, [t.dark, 0x161A24], 7);
    return { panel, panelB, txt, hi, hiTxt, strong, accW, accWTxt, ink };
  };
  /* 主題色半透明面板（含陰影），左上角為原點 */
  const panel = (h, p, w, hh, o = {}) => {
    const c = new PIXI.Container(), r = o.r ?? 28, a = o.a ?? .93;
    const sh = h.R(w, hh, 0x000000, { r, a: .25 }); sh.x = 8; sh.y = 14; c.addChild(sh);
    c.addChild(h.grad(w, hh, [p.panel, p.panelB], { dir: 'v', r, alphas: [a, a] }));
    return c;
  };
  /* 白色紙卡（含陰影） */
  const paper = (h, w, hh, o = {}) => {
    const c = new PIXI.Container(), r = o.r ?? 26;
    const sh = h.R(w, hh, 0x000000, { r, a: .25 }); sh.x = 8; sh.y = 14; c.addChild(sh);
    c.addChild(h.R(w, hh, o.color ?? WH, { r, a: o.a ?? .97 }));
    return c;
  };
  /* 太寬就等比縮小 */
  const fit = (o, maxW) => { if (o.width > maxW) o.scale.set(o.scale.x * maxW / o.width); return o; };
  /* 勾勾、叉叉線段 */
  const CHECK = k => [[-13 * k, 1 * k], [-4 * k, 11 * k], [14 * k, -10 * k]];

  /* =================================================================
     1. 條列重點
     ================================================================= */
  MG.add({
    id: 'bullet-points', cat: 'cards', title: '條列重點', sub: '標題＋多條重點逐條出現，勾勾畫出、目前條目高亮。',
    use: '節目重點整理、單元小結、注意事項提醒。', fit: '健康、教學、講座、AI 教學節目', dur: 7.5, bg: 'bg_library', theme: 'goodtv',
    tags: ['GSAP timeline', '線條畫出', '高亮條移動', '半透明面板'],
    fields: [
      { k: 'title', label: '標題', v: '健康生活四要訣' },
      { k: 'items', label: '重點（一行一條，最多 6 條）', type: 'textarea', v: '每天快走 30 分鐘\n少油、少鹽、多蔬果\n每晚睡足 7 小時\n定期量血壓與血糖' },
    ],
    prompt: `1. 畫面左側半透明主色面板（寬 1040px、圓角 28px、陰影），0.1–0.7 秒由左滑入淡入，power3.out。
2. 0.4 秒：標題（64px 粗體）淡入，下方強調色底線由左往右長出 0.6 秒，power3.inOut。
3. 1.1 秒起每 1.15 秒出現一條：強調色圓點彈出（back.out(2.5)，0.35 秒），白色勾勾 0.3 秒畫出；文字從右 40px 滑入淡入 0.5 秒，power3.out。
4. 一條強調色圓角高亮條跟著移到「目前條目」（0.4 秒，power2.inOut），目前條目文字改成強調色上的深色字，上一條恢復原色。
5. 全部出現後高亮條停在最後一條，輕微呼吸（透明度 0.85↔1）。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), items = h.lines(f.items).slice(0, 6), n = Math.max(1, items.length);
      const PW = 1040, RH = 104, TH = 150, PH = TH + n * RH + 40;
      const box = new PIXI.Container(); box.x = 130; box.y = Math.max(70, h.cy - PH / 2); s.addChild(box);
      box.addChild(panel(h, p, PW, PH));
      const ttl = h.T(f.title, 64, { w: 800, fill: p.txt, anchor: [0, .5] }); ttl.x = 60; ttl.y = 78; fit(ttl, PW - 120); box.addChild(ttl);
      const ul = h.R(PW - 120, 6, p.hi, { r: 3 }); ul.x = 60; ul.y = TH - 26; ul.sx = 0; box.addChild(ul);
      const bar = h.R(PW - 150, RH - 18, p.hi, { r: 20 }); bar.x = 125; bar.y = TH + 9; bar.alpha = 0; box.addChild(bar);
      tl.fromTo(box, { x: 60, alpha: 0 }, { x: 130, alpha: 1, duration: .6, ease: 'power3.out' }, .1);
      tl.fromTo(ttl, { alpha: 0, y: 100 }, { alpha: 1, y: 78, duration: .5, ease: 'power2.out' }, .4);
      tl.to(ul, { sx: 1, duration: .6, ease: 'power3.inOut' }, .5);
      let prev = null;
      items.forEach((str, i) => {
        const y = TH + i * RH + RH / 2, t0 = 1.1 + i * 1.15;
        const dot = h.circle(30, p.hi); dot.x = 78; dot.y = y; dot.sc = 0; box.addChild(dot);
        const ck = h.path(CHECK(1), { w: 7, color: p.hiTxt }); ck.x = 78; ck.y = y; box.addChild(ck);
        const tx = h.T(str, 50, { w: 700, fill: WH, anchor: [0, .5] }); tx.tint = p.txt; tx.x = 160; tx.y = y + 4; tx.alpha = 0; fit(tx, PW - 210); box.addChild(tx);
        tl.to(dot, { sc: 1, duration: .35, ease: 'back.out(2.5)' }, t0);
        tl.to(ck, { progress: 1, duration: .3, ease: 'power2.out' }, t0 + .2);
        tl.fromTo(tx, { x: 200, alpha: 0 }, { x: 160, alpha: 1, duration: .5, ease: 'power3.out' }, t0 + .1);
        tl.to(bar, { y: y - (RH - 18) / 2, alpha: 1, duration: .4, ease: 'power2.inOut' }, t0 - .05);
        tl.set(tx, { tint: p.hiTxt }, t0 + .2);
        if (prev) tl.set(prev, { tint: p.txt }, t0 + .2);
        prev = tx;
      });
      const tEnd = 1.1 + n * 1.15 + .3;
      h.tick(tt => { if (tt > tEnd) bar.alpha = .9 + Math.sin((tt - tEnd) * 3) * .1; });
      tl.set({}, {}, 7.5);
    },
    thumbT: 5.2,
  });

  /* =================================================================
     2. 金句卡
     ================================================================= */
  MG.add({
    id: 'quote-card', cat: 'cards', title: '金句卡', sub: '大引號放大進場，金句逐字浮現，出處最後出現。',
    use: '來賓金句、講道重點句、節目結尾的一句話。', fit: '談話、見證、講台節目', dur: 7, bg: 'bg_cafe', theme: 'kingdom',
    tags: ['逐字 stagger', '彈性縮放', '半透明面板', '待機漂浮'],
    fields: [
      { k: 'quote', label: '金句（可換行）', type: 'textarea', v: '信心不是知道明天會怎樣，\n而是知道誰掌管明天。' },
      { k: 'src', label: '出處', v: '節目來賓分享' },
    ],
    prompt: `1. 畫面中央半透明主色面板（約 1440×600px，圓角 28px），0–0.6 秒由 0.92 倍放大淡入，power3.out。
2. 0.4 秒：左上角巨大強調色引號「“」從 3 倍、旋轉 −20° 縮回 1 倍並淡入，0.7 秒，back.out(1.7)。
3. 1.0 秒起：金句（70px 粗體）逐字從下方 30px 浮上淡入，每字間隔約 0.06 秒，每字 0.5 秒，power2.out。
4. 金句完成後：右下強調色短線由右往左長出 0.5 秒，出處文字從右滑入淡入；右下角小號「”」淡入。
5. 停留時大引號緩慢上下漂浮（±6px）。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h);
      const q = h.para(f.quote, 78, { w: 800, fill: p.txt, lh: 1.55 });
      const rowW = Math.max(...q.children.map(r => r.w), 1);
      const k = Math.min(1, 1160 / rowW); q.sc = k;
      const nL = q.children.length, CW = Math.max(1100, rowW * k + 300), CH = nL * 78 * 1.55 * k + 330;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      const pn = panel(h, p, CW, CH); pn.x = -CW / 2; pn.y = -CH / 2; c.addChild(pn);
      const qm = h.T('“', 300, { w: 800, fill: p.hi, font: 'Georgia, "Times New Roman", serif', pad: 60 }); qm.x = -CW / 2 + 120; qm.y = -CH / 2 + 110; c.addChild(qm);
      const qe = h.T('”', 150, { w: 800, fill: p.hi, font: 'Georgia, "Times New Roman", serif', pad: 30 }); qe.x = CW / 2 - 80; qe.y = CH / 2 - 60; qe.alpha = 0; c.addChild(qe);
      q.y = -36; c.addChild(q);
      const src = h.T(f.src, 44, { w: 700, fill: p.hi, anchor: [1, .5] }); src.x = CW / 2 - 150; src.y = CH / 2 - 70; fit(src, CW - 400); c.addChild(src);
      const line = h.R(120, 5, p.hi, { r: 2 }); line.px = 120; line.x = src.x - src.width - 36; line.y = src.y; line.sx = 0; c.addChild(line);
      tl.fromTo(c, { sc: .92, alpha: 0 }, { sc: 1, alpha: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.fromTo(qm, { sc: 3, alpha: 0, rot: -20 }, { sc: 1, alpha: 1, rot: 0, duration: .7, ease: 'back.out(1.7)' }, .4);
      const st = Math.min(.06, 3 / Math.max(1, q.items.length));
      q.items.forEach((ch, i) => { ch.alpha = 0; tl.fromTo(ch, { alpha: 0, y: 30 }, { alpha: 1, y: 0, duration: .5, ease: 'power2.out' }, 1.0 + i * st); });
      const tS = 1.0 + q.items.length * st + .35;
      tl.to(line, { sx: 1, duration: .5, ease: 'power3.out' }, tS);
      tl.fromTo(src, { alpha: 0, x: CW / 2 - 110 }, { alpha: 1, x: CW / 2 - 150, duration: .5, ease: 'power3.out' }, tS + .1);
      tl.to(qe, { alpha: 1, duration: .4 }, tS + .2);
      h.tick(tt => { if (tt > 1.2) qm.y = -CH / 2 + 110 + Math.sin((tt - 1.2) * 1.6) * 6; });
      tl.set({}, {}, 7);
    },
    thumbT: 5,
  });

  /* =================================================================
     3. 關鍵字標註
     ================================================================= */
  MG.add({
    id: 'highlighter', cat: 'cards', title: '關鍵字標註', sub: '螢光筆刷過、手繪圈選、箭頭指向，依序標出段落中的關鍵字。',
    use: '說明重點句、研究結果、講稿關鍵字，讓觀眾一眼看到重點。', fit: '健康、教學、新聞評論節目', dur: 7.5, bg: 'bg_library', theme: 'goodtv',
    tags: ['路徑逐步畫出', '手繪圈選', '螢光筆', 'tint 變色'],
    fields: [
      { k: 'text', label: '段落文字（可換行）', type: 'textarea', v: '研究發現，規律運動能降低約三成的心血管疾病風險，\n而且每天只要快走三十分鐘就有效。' },
      { k: 'kw', label: '關鍵字（逗號分隔，依序：螢光筆、圈選、箭頭）', v: '規律運動,三成,三十分鐘' },
      { k: 'tip', label: '箭頭旁小字', v: '門檻很低！' },
    ],
    prompt: `1. 白色紙卡（圓角 26px、陰影）0–0.6 秒由下方滑入淡入，power3.out；段落文字（62px，深色）逐行淡入上移。
2. 1.5 秒：第 1 個關鍵字後方，半透明強調色螢光筆色塊由左往右刷過（0.55 秒，power2.inOut），邊緣略帶斜角像手刷。
3. 3.0 秒：第 2 個關鍵字被手繪不規則橢圓圈起來（約 1.1 圈、半徑帶輕微波動，用路徑 progress 0→1 逐步畫出，0.8 秒，power1.inOut），字變主色。
4. 4.5 秒：第 3 個關鍵字下方畫底線，一支弧形箭頭從下方畫向它（0.6 秒），箭頭尖端最後補上，旁邊小字淡入。
5. 標註色一律用主題色；強調色太淺或太深時自動改用螢光黃，確保字仍清楚。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h);
      const lines = h.lines(f.text).slice(0, 4), nL = Math.max(1, lines.length);
      const kws = String(f.kw || '').split(/[,，、]/).map(x => x.trim()).filter(Boolean).slice(0, 3);
      const FS = 62, LH = FS * 1.75;
      const mk = (lum(t.acc) > .3 && cr(t.acc, WH) > 1.25) ? t.acc : 0xFFE14D;
      const ink = p.ink;
      /* 標註色：要在白紙上清楚，也要和內文黑字有明顯差別 */
      const mark = [t.c1, t.c2, t.acc, h.mix(t.acc, 0, .35), h.mix(t.acc, 0, .5), h.mix(t.c1, t.dark, .5)].find(c => cr(c, WH) >= 3 && cr(c, ink) >= 1.8) ?? 0xC0392B;
      const grp = new PIXI.Container();
      const under = new PIXI.Container(), over = new PIXI.Container();
      grp.addChild(under);
      const rows = lines.map((ln, i) => {
        const r = h.chars(ln, FS, { w: 700, fill: WH }); r.y = (i - (nL - 1) / 2) * LH;
        r.items.forEach(c => c.tint = ink);
        let L = -r.w / 2; r.edges = r.items.map(it => { const a = L, b = 2 * it.x - L; L = b; return [a, b]; });
        grp.addChild(r); return r;
      });
      grp.addChild(over);
      const maxW = Math.max(...rows.map(r => r.w), 1), k = Math.min(1, 1440 / maxW);
      grp.sc = k;
      const CW = maxW * k + 200, textH = nL * LH * k, CH = textH + 120 + 190;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      const card = paper(h, CW, CH); card.x = -CW / 2; card.y = -CH / 2; c.addChild(card);
      grp.y = -CH / 2 + 60 + textH / 2 + 10; c.addChild(grp);
      tl.fromTo(c, { y: h.cy + 60, alpha: 0 }, { y: h.cy, alpha: 1, duration: .6, ease: 'power3.out' }, 0);
      rows.forEach((r, i) => tl.fromTo(r, { alpha: 0, x: -30 }, { alpha: 1, x: 0, duration: .5, ease: 'power2.out' }, .3 + i * .2));
      const rnd = MG.rng(5);
      const bottomY = ((nL - 1) / 2) * LH + FS * .5; // 最後一行底部（grp 座標）
      kws.forEach((kw, j) => {
        let r = null, idx = -1;
        for (const rr of rows) { const at = lines[rows.indexOf(rr)].indexOf(kw); if (at >= 0) { r = rr; idx = at; break; } }
        if (!r) return;
        const len = [...kw].length;
        const cIdx = [...lines[rows.indexOf(r)].slice(0, idx)].length;
        const x0 = r.edges[cIdx][0], x1 = r.edges[cIdx + len - 1][1], y = r.y, xm = (x0 + x1) / 2;
        const kc = r.items.slice(cIdx, cIdx + len);
        const t0 = 1.5 + j * 1.5;
        if (j === 0) {
          const g = new PIXI.Graphics().poly([x0 - 6, y - FS * .44, x1 + 12, y - FS * .5, x1 + 4, y + FS * .52, x0 - 12, y + FS * .46]).fill({ color: mk, alpha: .6 });
          g.pivot.x = x0 - 12; g.x = x0 - 12; g.sx = 0; under.addChild(g);
          tl.to(g, { sx: 1, duration: .55, ease: 'power2.inOut' }, t0);
        } else if (j === 1) {
          const rx = (x1 - x0) / 2 + 30, ry = FS * .7, pts = [], a0 = -2.4, N = 64;
          for (let i = 0; i <= N; i++) {
            const a = a0 + i / N * Math.PI * 2 * 1.12, gr = 1 + .05 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 5) + i / N * .07;
            pts.push([xm + Math.cos(a) * rx * gr, y + 4 + Math.sin(a) * ry * gr]);
          }
          const g = h.path(pts, { w: 7, color: mark }); over.addChild(g);
          tl.to(g, { progress: 1, duration: .8, ease: 'power1.inOut' }, t0);
          kc.forEach(ch => tl.set(ch, { tint: mark }, t0 + .3));
        } else {
          const ul = h.path([[x0, y + FS * .62], [x1, y + FS * .58]], { w: 7, color: mark }); over.addChild(ul);
          const S = [xm - 260, bottomY + 140], E = [xm - 20, y + FS * .62 + 22], C = [xm - 260, y + FS * .62 + 60];
          const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([(1 - u) * (1 - u) * S[0] + 2 * u * (1 - u) * C[0] + u * u * E[0], (1 - u) * (1 - u) * S[1] + 2 * u * (1 - u) * C[1] + u * u * E[1]]); }
          const ar = h.path(pts, { w: 7, color: mark }); over.addChild(ar);
          const dx = E[0] - pts[28][0], dy = E[1] - pts[28][1], ang = Math.atan2(dy, dx), L = 30;
          const head = h.path([[E[0] - Math.cos(ang - .5) * L, E[1] - Math.sin(ang - .5) * L], E, [E[0] - Math.cos(ang + .5) * L, E[1] - Math.sin(ang + .5) * L]], { w: 7, color: mark }); over.addChild(head);
          const tip = h.T(f.tip, 44, { w: 800, fill: mark, anchor: [1, .5] }); tip.x = S[0] - 20; tip.y = S[1]; tip.alpha = 0; over.addChild(tip);
          tl.to(ul, { progress: 1, duration: .35, ease: 'power2.out' }, t0);
          tl.to(ar, { progress: 1, duration: .6, ease: 'power2.inOut' }, t0 + .2);
          tl.to(head, { progress: 1, duration: .2, ease: 'power1.out' }, t0 + .8);
          tl.fromTo(tip, { alpha: 0, x: S[0] + 10 }, { alpha: 1, x: S[0] - 20, duration: .4, ease: 'power2.out' }, t0 + .6);
          kc.forEach(ch => tl.set(ch, { tint: mark }, t0));
        }
        rnd();
      });
      tl.set({}, {}, 7.5);
    },
    thumbT: 6.5,
  });

  /* =================================================================
     4. 問答揭曉
     ================================================================= */
  MG.add({
    id: 'qa-reveal', cat: 'cards', title: '問答揭曉', sub: '先出問題卡，停頓思考，再翻面揭曉答案。',
    use: '節目互動問答、小測驗、知識揭曉、猜一猜單元。', fit: '健康、兒少、知識節目', dur: 7, bg: 'bg_kids', theme: 'goodtv',
    tags: ['翻轉（scaleX）', '停頓節奏', '彈性', '粒子迸發'],
    fields: [
      { k: 'q', label: '問題', v: '成人一天建議喝多少水？' },
      { k: 'a', label: '答案', v: '體重（公斤）× 30 毫升' },
      { k: 'hint', label: '補充說明', v: '例如 60 公斤 ≈ 1,800 毫升' },
    ],
    prompt: `1. 0.1–0.7 秒：主色問題卡（1300×560px）從下方彈入放大，back.out(1.4)；左上角強調色圓形「Q」徽章彈出（back.out(3)）。
2. 問題文字（84px 粗體）淡入；卡片下方三個強調色圓點依序跳動，代表「思考中」，約 2 秒停頓。
3. 3.2 秒：卡片水平壓扁（scaleX 1→0，0.28 秒，power2.in），換成白色答案卡再展開（0→1，0.5 秒，back.out(1.6)），模擬翻牌。
4. 答案面：上方灰色小字重複問題，答案（90px，主色）從 0.6 倍彈出；補充說明 0.4 秒後淡入，底下強調色底線長出。
5. 翻面瞬間，卡片四周迸出 14 顆強調色小圓點向外飛散淡出。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), CW = 1300, CH = 560;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      /* 正面 */
      const front = new PIXI.Container(); c.addChild(front);
      const pf = panel(h, p, CW, CH); pf.x = -CW / 2; pf.y = -CH / 2; front.addChild(pf);
      const qt = h.T(f.q, 84, { w: 800, fill: p.txt, wrap: CW - 220, lh: 1.35 }); qt.y = -30; fit(qt, CW - 200); front.addChild(qt);
      const qb = new PIXI.Container(); qb.x = -CW / 2 + 30; qb.y = -CH / 2 + 30; front.addChild(qb);
      qb.addChild(h.circle(62, p.hi, { stroke: WH, sw: 6 })); qb.addChild(Object.assign(h.T('Q', 72, { w: 800, fill: p.hiTxt }), { x: 4, y: 8 }));
      const dots = [0, 1, 2].map(i => { const d = h.circle(14, p.hi); d.x = (i - 1) * 50; d.y = 170; d.alpha = 0; front.addChild(d); return d; });
      /* 背面 */
      const back = new PIXI.Container(); back.visible = false; c.addChild(back);
      const pb = paper(h, CW, CH); pb.x = -CW / 2; pb.y = -CH / 2; back.addChild(pb);
      const q2 = h.T(f.q, 40, { w: 700, fill: 0x667085 }); q2.y = -CH / 2 + 80; fit(q2, CW - 300); back.addChild(q2);
      const at = h.T(f.a, 90, { w: 800, fill: p.strong, wrap: CW - 180, lh: 1.3 }); at.y = -10; fit(at, CW - 160); back.addChild(at);
      const hn = h.T(f.hint, 48, { w: 700, fill: p.ink }); hn.y = 165; fit(hn, CW - 200); back.addChild(hn);
      const hl = h.R(Math.min(CW - 200, hn.width + 60), 8, p.accW, { r: 4, c: true }); hl.y = 210; hl.sx = 0; back.addChild(hl);
      const ab = new PIXI.Container(); ab.x = -CW / 2 + 30; ab.y = -CH / 2 + 30; back.addChild(ab);
      ab.addChild(h.circle(62, p.accW, { stroke: WH, sw: 6 })); ab.addChild(Object.assign(h.T('A', 72, { w: 800, fill: p.accWTxt }), { x: 3, y: 8 }));
      /* 粒子 */
      const burst = new PIXI.Container(); burst.x = h.cx; burst.y = h.cy; s.addChild(burst);
      const rnd = MG.rng(9);
      for (let i = 0; i < 14; i++) {
        const d = h.circle(8 + rnd() * 10, i % 2 ? p.hi : WH); const a = i / 14 * Math.PI * 2 + rnd() * .3;
        d.x = Math.cos(a) * CW * .42; d.y = Math.sin(a) * CH * .42; d.alpha = 0; burst.addChild(d);
        tl.set(d, { alpha: 1 }, 3.5); tl.to(d, { x: Math.cos(a) * (CW * .58 + rnd() * 120), y: Math.sin(a) * (CH * .62 + rnd() * 120), alpha: 0, sc: .3, duration: .9, ease: 'power2.out' }, 3.5);
      }
      tl.fromTo(c, { y: h.cy + 90, alpha: 0, sc: .9 }, { y: h.cy, alpha: 1, sc: 1, duration: .6, ease: 'back.out(1.4)' }, .1);
      tl.fromTo(qb, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(3)' }, .5);
      tl.fromTo(qt, { alpha: 0, y: 0 }, { alpha: 1, y: -30, duration: .5, ease: 'power2.out' }, .5);
      dots.forEach(d => tl.to(d, { alpha: 1, duration: .2 }, 1.1));
      h.tick(tt => { dots.forEach((d, i) => { d.y = 170 - (tt > 1.1 && tt < 3.2 ? Math.max(0, Math.sin((tt - 1.1) * 6 - i * .9)) * 22 : 0); }); });
      tl.to(c, { sx: 0, duration: .28, ease: 'power2.in' }, 3.2);
      tl.set(front, { visible: false }, 3.48); tl.set(back, { visible: true }, 3.48);
      tl.to(c, { sx: 1, duration: .5, ease: 'back.out(1.6)' }, 3.48);
      tl.fromTo(at, { sc: .6, alpha: 0 }, { sc: at.scale.x, alpha: 1, duration: .5, ease: 'back.out(2)' }, 3.7);
      tl.fromTo(ab, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(3)' }, 3.8);
      tl.fromTo(hn, { alpha: 0, y: 190 }, { alpha: 1, y: 165, duration: .5, ease: 'power2.out' }, 4.2);
      tl.to(hl, { sx: 1, duration: .5, ease: 'power3.out' }, 4.4);
      tl.set({}, {}, 7);
    },
    thumbT: 5.5,
  });

  /* =================================================================
     5. 步驟流程
     ================================================================= */
  MG.add({
    id: 'steps-flow', cat: 'cards', title: '步驟流程', sub: '3–5 個步驟節點，連線逐段畫出、節點依序點亮。',
    use: '操作步驟、報名流程、治療流程、信仰成長階段說明。', fit: '教學、AI 教學、教會事工介紹', dur: 7.5, bg: 'bg_tech', theme: 'ai',
    tags: ['路徑逐段畫出', '依序點亮', '脈衝光環', '半透明面板'],
    fields: [
      { k: 'title', label: '標題', v: '新朋友來教會的第一步' },
      { k: 'steps', label: '步驟（一行一個，3–5 個）', type: 'textarea', v: '報到領取\n迎新茶會\n主日聚會\n加入小組\n受洗慶典' },
    ],
    prompt: `1. 畫面中央半透明主色面板（1720×560px），0–0.6 秒放大淡入，power3.out；標題 0.3 秒淡入。
2. 節點橫向等距排列：未點亮時是暗色圓（半透明白色外框、編號淡色），中間一條半透明底線。
3. 1.0 秒起每 1.0 秒點亮一個節點：強調色圓從 0 放大（back.out(2)，0.45 秒），編號改成深色，下方步驟名稱由半透明變全亮並上移。
4. 節點點亮後 0.35 秒，通往下一節點的強調色連線 0.6 秒畫出（power1.inOut）。
5. 目前節點外圈有強調色脈衝光環，每 1.2 秒向外擴散淡出。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), steps = h.lines(f.steps).slice(0, 5), n = Math.max(2, steps.length);
      while (steps.length < 2) steps.push('步驟');
      const PW = 1720, PH = 560, R = 70, NY = -10;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 20; s.addChild(c);
      const pn = panel(h, p, PW, PH); pn.x = -PW / 2; pn.y = -PH / 2; c.addChild(pn);
      const ttl = h.T(f.title, 60, { w: 800, fill: p.txt }); ttl.y = -PH / 2 + 78; fit(ttl, PW - 160); c.addChild(ttl);
      const span = PW - 360, gap = span / (n - 1), xs = steps.map((_, i) => -span / 2 + i * gap);
      const base = new PIXI.Graphics().moveTo(xs[0], NY).lineTo(xs[n - 1], NY).stroke({ width: 10, color: p.txt, alpha: .22, cap: 'round' }); c.addChild(base);
      const segs = xs.slice(0, -1).map((x, i) => { const g = h.path([[x + R, NY], [xs[i + 1] - R, NY]], { w: 10, color: p.hi }); c.addChild(g); return g; });
      const ring = new PIXI.Graphics(); c.addChild(ring);
      const T0 = i => 1.0 + i * 1.0;
      steps.forEach((str, i) => {
        const nd = new PIXI.Container(); nd.x = xs[i]; nd.y = NY; c.addChild(nd);
        nd.addChild(h.circle(R, p.panelB, { stroke: p.txt, sw: 4 }));
        nd.children[0].alpha = .9;
        const lit = h.circle(R, p.hi, { stroke: WH, sw: 5 }); lit.sc = 0; nd.addChild(lit);
        const num = h.T(String(i + 1), 64, { w: 800, fill: WH }); num.tint = p.txt; num.alpha = .5; nd.addChild(num);
        const lb = h.T(str, 44, { w: 700, fill: p.txt, wrap: gap - 30, anchor: [.5, 0], lh: 1.25 }); lb.x = xs[i]; lb.y = NY + R + 34; lb.alpha = .4; fit(lb, gap - 20); c.addChild(lb);
        tl.fromTo(nd, { sc: 0 }, { sc: 1, duration: .4, ease: 'back.out(2)' }, .3 + i * .08);
        tl.to(lit, { sc: 1, duration: .45, ease: 'back.out(2)' }, T0(i));
        tl.set(num, { tint: p.hiTxt }, T0(i) + .1); tl.to(num, { alpha: 1, duration: .2 }, T0(i));
        tl.fromTo(lb, { alpha: .4, y: NY + R + 50 }, { alpha: 1, y: NY + R + 34, duration: .45, ease: 'power2.out' }, T0(i) + .05);
        if (i < n - 1) tl.to(segs[i], { progress: 1, duration: .6, ease: 'power1.inOut' }, T0(i) + .35);
      });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.fromTo(ttl, { alpha: 0 }, { alpha: 1, duration: .5 }, .3);
      h.tick(tt => {
        ring.clear(); if (tt < T0(0)) return;
        const i = Math.min(n - 1, Math.floor(tt - 1.0)), k = ((tt - T0(i)) % 1.2) / 1.2;
        ring.circle(xs[i], NY, R + 8 + k * 46).stroke({ width: 6, color: p.hi, alpha: (1 - k) * .9 });
      });
      tl.set({}, {}, 7.5);
    },
    thumbT: 6,
  });

  /* =================================================================
     6. 名詞解釋卡
     ================================================================= */
  MG.add({
    id: 'glossary', cat: 'cards', title: '名詞解釋卡', sub: '詞彙＋拼音／英文＋解釋，像一張字典卡。',
    use: '解釋聖經名詞、醫學名詞、AI 專有名詞。', fit: '講台、查經、健康、AI 教學節目', dur: 6.5, bg: 'bg_library', theme: 'bible365',
    tags: ['卡片彈入', '逐字落下', '線條長出', '書籤緞帶'],
    fields: [
      { k: 'tag', label: '分類標籤', v: '信仰小辭典' },
      { k: 'term', label: '詞彙', v: '恩典' },
      { k: 'pron', label: '拼音／英文', v: 'ēn diǎn｜Grace' },
      { k: 'def', label: '解釋', type: 'textarea', v: '白白得來的愛與恩惠：不是靠努力賺取，而是在不配得的時候，仍然被接納、被饒恕。' },
      { k: 'ex', label: '例句／出處', v: '「你們得救是本乎恩，也因著信。」（以弗所書 2:8）' },
    ],
    prompt: `1. 米白色字典卡（寬 1280px、圓角 26px、陰影）0.1–0.8 秒從下方彈入，同時由 −3° 轉正，back.out(1.3)。
2. 卡片上方主色分類標籤（圓角膠囊）從左滑入；右上角強調色書籤緞帶由上往下垂下（scaleY 0→1，back.out）。
3. 0.6 秒起：詞彙（150px 特粗、主色）逐字從上方落下，間隔 0.1 秒，back.out(2)；右側灰色拼音／英文淡入。
4. 1.3 秒：詞彙下方強調色分隔線由左往右長出 0.6 秒，power3.inOut。
5. 1.6 秒：解釋文字（50px 深色、行距 1.55）淡入上移 0.6 秒；2.2 秒例句（40px 灰色）淡入。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), CW = 1280, PADX = 90;
      const def = h.T(f.def, 50, { w: 700, fill: p.ink, wrap: CW - PADX * 2, align: 'left', anchor: [0, 0], lh: 1.55 });
      const ex = h.T(f.ex, 40, { w: 400, fill: 0x5B6475, wrap: CW - PADX * 2, align: 'left', anchor: [0, 0], lh: 1.45 });
      const CH = 330 + def.height + 30 + ex.height + 70;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 20; s.addChild(c);
      const card = paper(h, CW, CH, { color: 0xFFFCF4 }); card.x = -CW / 2; card.y = -CH / 2; c.addChild(card);
      const L = -CW / 2 + PADX, T = -CH / 2;
      const rib = new PIXI.Graphics().poly([0, 0, 76, 0, 76, 120, 38, 92, 0, 120]).fill(p.accW); rib.x = CW / 2 - 170; rib.y = T; c.addChild(rib);
      const tag = new PIXI.Container(); tag.x = L; tag.y = T - 32; c.addChild(tag);
      const tgT = h.T(f.tag, 36, { w: 800, fill: pick(p.strong, [WH, t.dark], 4.5), anchor: [0, .5] }); fit(tgT, 420);
      tag.addChild(h.R(tgT.width + 56, 64, p.strong, { r: 18 })); tgT.x = 28; tgT.y = 32; tag.addChild(tgT);
      const term = h.chars(f.term, 150, { w: 800, fill: p.strong }); const tk = Math.min(1, 700 / term.w); term.sc = tk;
      term.x = L + term.w * tk / 2; term.y = T + 185; c.addChild(term);
      const pr = h.T(f.pron, 46, { w: 400, fill: 0x6B7385, anchor: [0, .5] }); pr.x = L + term.w * tk + 40; pr.y = T + 205; fit(pr, CW / 2 - 60 - pr.x - 120); c.addChild(pr);
      const dv = h.R(CW - PADX * 2, 5, p.accW, { r: 2 }); dv.x = L; dv.y = T + 292; dv.sx = 0; c.addChild(dv);
      def.x = L; def.y = T + 326; c.addChild(def);
      ex.x = L; ex.y = def.y + def.height + 30; c.addChild(ex);
      tl.fromTo(c, { y: h.cy + 120, alpha: 0, rot: -3 }, { y: h.cy + 20, alpha: 1, rot: 0, duration: .7, ease: 'back.out(1.3)' }, .1);
      tl.fromTo(tag, { x: L - 60, alpha: 0 }, { x: L, alpha: 1, duration: .45, ease: 'power3.out' }, .45);
      tl.fromTo(rib, { sy: 0 }, { sy: 1, duration: .5, ease: 'back.out(2)' }, .6);
      term.items.forEach((ch, i) => tl.fromTo(ch, { y: -80, alpha: 0 }, { y: 0, alpha: 1, duration: .45, ease: 'back.out(2)' }, .6 + i * .1));
      tl.fromTo(pr, { alpha: 0, x: pr.x + 30 }, { alpha: 1, x: pr.x, duration: .5, ease: 'power2.out' }, 1.0);
      tl.to(dv, { sx: 1, duration: .6, ease: 'power3.inOut' }, 1.3);
      tl.fromTo(def, { alpha: 0, y: def.y + 24 }, { alpha: 1, y: def.y, duration: .6, ease: 'power2.out' }, 1.6);
      tl.fromTo(ex, { alpha: 0, y: ex.y + 20 }, { alpha: 1, y: ex.y, duration: .5, ease: 'power2.out' }, 2.2);
      tl.set({}, {}, 6.5);
    },
    thumbT: 4.5,
  });

  /* =================================================================
     7. 前後對比
     ================================================================= */
  MG.add({
    id: 'before-after', cat: 'cards', title: '前後對比', sub: '左右兩種狀態，中間分隔線來回滑動，呈現改變前後。',
    use: '生活習慣改變、事工成果、使用 AI 工具前後的差別。', fit: '健康、見證、AI 教學節目', dur: 8, bg: 'bg_clinic', theme: 'goodtv',
    tags: ['遮罩', 'tick 來回滑動', '分隔把手', '前後對照'],
    fields: [
      { k: 'title', label: '標題', v: '三個月健走計畫（示意）' },
      { k: 'lb', label: '左側標籤', v: '改善前' },
      { k: 'la', label: '右側標籤', v: '改善後' },
      { k: 'before', label: '改善前內容（一行一項）', type: 'textarea', v: '每天久坐 10 小時\n血壓 150／95\n常常覺得疲倦' },
      { k: 'after', label: '改善後內容（一行一項）', type: 'textarea', v: '每天快走 30 分鐘\n血壓 125／80\n精神變得更好' },
    ],
    prompt: `1. 中央 1500×620px 圓角框，0–0.7 秒放大淡入（power3.out）；上方標題膠囊從上方滑入。
2. 框內兩層同版面內容：底層是灰暗的「改善前」（深灰底、淺灰字、灰色叉叉圖示），上層是主色的「改善後」（主色漸層、白字、強調色勾勾）。
3. 上層用矩形遮罩，只顯示分隔線右側；左上角標「改善前」灰色膠囊、右上角標「改善後」強調色膠囊。
4. 0.8 秒：白色分隔線與圓形左右箭頭把手彈出（back.out(2)）。
5. 1.0 秒起分隔線以時間 t 來回滑動：位置 = 0.5 + 0.47 × cos(π × (t−1) / 2.4)，約 4.8 秒來回一次，最後停在偏左（顯示改善後）。
6. 兩層的內容列在 0.5 秒起依序淡入（間隔 0.15 秒）。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), FW = 1500, FH = 620;
      const bl = h.lines(f.before).slice(0, 4), al = h.lines(f.after).slice(0, 4), n = Math.max(1, bl.length, al.length);
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 50; s.addChild(c);
      const sh = h.R(FW, FH, 0x000000, { r: 26, a: .3, c: true }); sh.x = 8; sh.y = 14; c.addChild(sh);
      const RH = Math.min(120, (FH - 200) / n), y0 = -((n - 1) / 2) * RH + 40;
      const layer = (lines, before) => {
        const L = new PIXI.Container();
        if (before) L.addChild(h.R(FW, FH, 0x3A3F4A, { r: 26, c: true }));
        else { const g = h.grad(FW, FH, [p.panel, p.panelB], { dir: 'v', r: 26 }); g.x = -FW / 2; g.y = -FH / 2; L.addChild(g); }
        const fg = before ? 0xD3D8E0 : p.txt;
        const rows = lines.map((str, i) => {
          const row = new PIXI.Container(); row.y = y0 + i * RH; L.addChild(row);
          const tx = h.T(str, 56, { w: 700, fill: fg, anchor: [0, .5] }); fit(tx, FW - 400);
          const ic = new PIXI.Container();
          if (before) { ic.addChild(h.circle(26, 0x6B7280)); const x1 = new PIXI.Graphics().moveTo(-10, -10).lineTo(10, 10).moveTo(10, -10).lineTo(-10, 10).stroke({ width: 6, color: 0xD3D8E0, cap: 'round' }); ic.addChild(x1); }
          else { ic.addChild(h.circle(26, p.hi)); const ck = new PIXI.Graphics().moveTo(-11, 1).lineTo(-3, 10).lineTo(12, -9).stroke({ width: 6, color: p.hiTxt, cap: 'round', join: 'round' }); ic.addChild(ck); }
          const wTot = 52 + 26 + tx.width; ic.x = -wTot / 2 + 26; tx.x = ic.x + 52; row.addChild(ic); row.addChild(tx);
          return row;
        });
        const lbStr = before ? f.lb : f.la, lbFill = before ? 0x6B7280 : p.hi, lbTxt = before ? WH : p.hiTxt;
        const lt = h.T(lbStr, 44, { w: 800, fill: lbTxt }); fit(lt, 360);
        const pill = new PIXI.Container(); pill.addChild(h.R(lt.width + 60, 76, lbFill, { r: 38, c: true })); pill.addChild(lt);
        pill.x = before ? -FW / 2 + 50 + (lt.width + 60) / 2 : FW / 2 - 50 - (lt.width + 60) / 2; pill.y = -FH / 2 + 70; L.addChild(pill);
        L.rows = rows; return L;
      };
      const B = layer(bl, true), A = layer(al, false); c.addChild(B); c.addChild(A);
      const m = new PIXI.Graphics(); c.addChild(m); A.mask = m;
      const hd = new PIXI.Container(); c.addChild(hd);
      hd.addChild(h.R(8, FH, WH, { c: true }));
      const knob = new PIXI.Container(); hd.addChild(knob);
      knob.addChild(h.circle(44, WH, { stroke: p.hi, sw: 6 }));
      knob.addChild(new PIXI.Graphics().poly([-30, 0, -12, -14, -12, 14]).fill(t.dark).poly([30, 0, 12, -14, 12, 14]).fill(t.dark));
      const ttlT = h.T(f.title, 50, { w: 800, fill: p.txt }); fit(ttlT, FW - 200);
      const ttl = new PIXI.Container(); ttl.addChild(h.R(ttlT.width + 80, 86, p.panel, { r: 43, c: true, stroke: WH, sw: 4 })); ttl.addChild(ttlT);
      ttl.x = h.cx; ttl.y = c.y - FH / 2 - 70; s.addChild(ttl);
      const fr = tt => tt < 1 ? .97 : .5 + .47 * Math.cos(Math.PI * (tt - 1) / 2.4);
      h.tick(tt => {
        const x = -FW / 2 + FW * fr(tt);
        m.clear().rect(x, -FH / 2 - 2, FW / 2 - x + 2, FH + 4).fill(WH);
        hd.x = x;
      });
      tl.fromTo(c, { alpha: 0, sc: .92 }, { alpha: 1, sc: 1, duration: .7, ease: 'power3.out' }, 0);
      tl.fromTo(ttl, { alpha: 0, y: ttl.y - 40 }, { alpha: 1, y: ttl.y, duration: .5, ease: 'power3.out' }, .3);
      [...B.rows, ...A.rows].forEach((r, i) => tl.fromTo(r, { alpha: 0 }, { alpha: 1, duration: .4 }, .5 + (i % n) * .15));
      tl.fromTo(hd, { alpha: 0 }, { alpha: 1, duration: .2 }, .8);
      tl.fromTo(knob, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(2)' }, .8);
      tl.set({}, {}, 8);
    },
    thumbT: 2.2,
  });
})();
