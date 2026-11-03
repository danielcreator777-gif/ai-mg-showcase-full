/* ===== 動態圖表 ===== */
(() => {
  /* ---------- 區域工具：對比、配色、數字 ---------- */
  const WH = 0xFFFFFF;
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c >> 16 & 255) + .7152 * f(c >> 8 & 255) + .0722 * f(c & 255); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const pick = (bg, list, min = 3) => list.find(c => cr(c, bg) >= min) ?? (lum(bg) > .35 ? 0x161A24 : WH);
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
    const ink = pick(WH, [t.dark, 0x161A24], 7);
    const mute = h.mix(panel, txt, .4);
    return { panel, panelB, txt, hi, hiTxt, strong, accW, ink, mute };
  };
  const panel = (h, p, w, hh, o = {}) => {
    const c = new PIXI.Container(), r = o.r ?? 28, a = o.a ?? .93;
    const sh = h.R(w, hh, 0x000000, { r, a: .25 }); sh.x = 8; sh.y = 14; c.addChild(sh);
    c.addChild(h.grad(w, hh, [p.panel, p.panelB], { dir: 'v', r, alphas: [a, a] }));
    c.x = -w / 2; c.y = -hh / 2;
    return c;
  };
  const paper = (h, w, hh, o = {}) => {
    const c = new PIXI.Container(), r = o.r ?? 26;
    const sh = h.R(w, hh, 0x000000, { r, a: .25 }); sh.x = 8; sh.y = 14; c.addChild(sh);
    c.addChild(h.R(w, hh, o.color ?? WH, { r, a: o.a ?? .97 }));
    c.x = -w / 2; c.y = -hh / 2;
    return c;
  };
  const fit = (o, maxW) => { if (o.width > maxW) o.scale.set(o.scale.x * maxW / o.width); return o; };
  const dec = v => (Number.isInteger(+v) ? 0 : Math.min(2, (String(v).split('.')[1] || '').length));
  const fmt = (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  /* 從主題挑 n 個在白底上看得見、彼此不同的顏色 */
  const series = (t, h, n) => {
    const cand = [t.c1, t.acc, t.c2, h.mix(t.c1, t.dark, .45), h.mix(t.acc, t.c1, .5), h.mix(t.c2, WH, .35), 0x8A94A6, 0xC9A227, 0x5BB98C, 0xE0607E];
    const dist = (a, b) => Math.hypot((a >> 16 & 255) - (b >> 16 & 255), (a >> 8 & 255) - (b >> 8 & 255), (a & 255) - (b & 255));
    const out = [];
    for (const c of cand) { if (cr(c, WH) < 1.4) continue; if (out.some(o => dist(o, c) < 70)) continue; out.push(c); if (out.length >= n) break; }
    while (out.length < n) out.push(h.mix(out[out.length % Math.max(1, out.length)] || 0x888888, 0x000000, .3));
    return out;
  };
  /* 標題＋小字註記（示意數據） */
  const header = (h, p, c, title, PW, PH, note) => {
    const tt = h.T(title, 56, { w: 800, fill: p.txt, anchor: [0, .5] }); tt.x = -PW / 2 + 60; tt.y = -PH / 2 + 72; fit(tt, PW - 120); c.addChild(tt);
    const bar = h.R(10, 52, p.hi, { r: 5 }); bar.x = -PW / 2 + 36; bar.y = tt.y - 26; c.addChild(bar);
    tt.x += 10;
    let nt = null;
    if (note) { nt = h.T(note, 32, { w: 400, fill: p.txt, anchor: [1, .5] }); nt.alpha = .8; nt.x = PW / 2 - 40; nt.y = PH / 2 - 36; fit(nt, PW - 120); c.addChild(nt); }
    return { tt, bar, nt };
  };

  /* =================================================================
     8. 數字滾動
     ================================================================= */
  MG.add({
    id: 'counter', cat: 'charts', title: '數字滾動', sub: '大數字從 0 滾到目標值，千分位＋單位，滾動時輕微彈跳（示意數據）。',
    use: '奉獻人次、觀看人數、接聽通數等成果數字，製造「哇」的瞬間。', fit: '事工報告、特會、年度回顧', dur: 5.5, bg: 'bg_news', theme: 'goodtv',
    tags: ['數字補間', '千分位', '彈跳', 'elastic'],
    fields: [
      { k: 'label', label: '說明文字', v: '今年代禱專線接聽' },
      { k: 'num', label: '目標數字', v: 128000, type: 'num' },
      { k: 'unit', label: '單位', v: '通' },
      { k: 'note', label: '小字註記', v: '＊示意數據' },
    ],
    prompt: `1. 中央半透明主色面板（1300×560px），0–0.6 秒放大淡入（back.out(1.4)）；說明文字 0.3 秒淡入下移。
2. 0.7–3.3 秒：大數字（190px 特粗）從 0 滾動到目標值，power3.out，千分位逗號；單位用強調色（80px）緊接在右側，數字向左長、位置不跳動。
3. 滾動期間數字有 7 次輕微彈跳（縮放 1→1.045，幅度隨接近目標遞減）。
4. 3.3 秒落定：數字放大 1.1 倍再以 elastic.out(1, 0.4) 回彈。
5. 數字下方強調色進度線跟著滾動長出；右下角小字「示意數據」。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), target = +f.num || 0, d = dec(f.num), PW = 1300, PH = 560;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      const lb = h.T(f.label, 60, { w: 800, fill: p.txt }); lb.y = -PH / 2 + 95; fit(lb, PW - 160); c.addChild(lb);
      const ng = new PIXI.Container(); ng.y = 20; c.addChild(ng);
      const num = h.T(fmt(target, d), 190, { w: 800, fill: p.txt, anchor: [1, .5], pad: 12 }); ng.addChild(num);
      const unit = h.T(f.unit, 80, { w: 800, fill: p.hi, anchor: [0, .5], pad: 8 }); ng.addChild(unit);
      const fw = num.width, uw = f.unit ? unit.width : 0, tot = fw + (uw ? 24 + uw : 0);
      num.x = -tot / 2 + fw; unit.x = num.x + 24; unit.y = 22;
      const kf = Math.min(1, (PW - 300) / tot);
      const line = h.R(PW - 240, 10, p.hi, { r: 5 }); line.x = -(PW - 240) / 2; line.y = 165; line.sx = 0; c.addChild(line);
      const base = h.R(PW - 240, 10, p.txt, { r: 5, a: .18 }); base.x = line.x; base.y = 165; c.addChildAt(base, c.getChildIndex(line));
      if (f.note) { const nt = h.T(f.note, 32, { w: 400, fill: p.txt, anchor: [1, .5] }); nt.alpha = .8; nt.x = PW / 2 - 40; nt.y = PH / 2 - 36; c.addChild(nt); }
      const o = { v: 0, pop: 1 };
      tl.fromTo(c, { alpha: 0, sc: .9 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(1.4)' }, 0);
      tl.fromTo(lb, { alpha: 0, y: -PH / 2 + 70 }, { alpha: 1, y: -PH / 2 + 95, duration: .5, ease: 'power2.out' }, .3);
      tl.fromTo(ng, { alpha: 0 }, { alpha: 1, duration: .3 }, .6);
      tl.to(o, { v: target, duration: 2.6, ease: 'power3.out' }, .7);
      tl.to(o, { pop: 1.1, duration: .12, ease: 'power2.out' }, 3.3).to(o, { pop: 1, duration: .6, ease: 'elastic.out(1,0.4)' }, 3.42);
      h.tick(() => {
        const k = target ? o.v / target : 1;
        num.text = fmt(d ? o.v : Math.round(o.v), d);
        ng.sc = kf * (1 + .045 * Math.abs(Math.sin(k * Math.PI * 7)) * (1 - k)) * o.pop;
        line.sx = Math.max(0, Math.min(1, k));
      });
      tl.set({}, {}, 5.5);
    },
    thumbT: 4.2,
  });

  /* =================================================================
     9. 長條圖
     ================================================================= */
  MG.add({
    id: 'bar-chart', cat: 'charts', title: '長條圖', sub: '橫向長條依序長出，數值跟著滾動，最大值用強調色（示意數據）。',
    use: '問卷調查、各項比較、排行榜。', fit: '新聞評論、事工報告、健康節目', dur: 6.5, bg: 'bg_clinic', theme: 'goodtv',
    tags: ['依序長出', '數值滾動', '最大值強調', 'tick 重畫'],
    fields: [
      { k: 'title', label: '標題', v: '教會青年最常參與的活動' },
      { k: 'data', label: '資料（標籤:數值，一行一筆）', type: 'textarea', v: '主日崇拜:78\n小組聚會:56\n志工服事:45\n敬拜團:34\n短宣隊:21' },
      { k: 'unit', label: '單位', v: '%' },
      { k: 'note', label: '資料來源小字', v: '教會青年參與調查（示意數據）' },
    ],
    prompt: `1. 半透明主色面板（1560px 寬，高度依筆數），0–0.6 秒放大淡入；左上角強調色短直條＋標題（56px）。
2. 左側標籤欄右對齊（46px），長條從共同基線往右長出：第 1 條 1.0 秒開始，每條間隔 0.35 秒，各 1.0 秒，power3.out。
3. 長條長度 = 數值 ÷ 最大值 × 可用寬度；數值文字貼在長條末端，跟著長條同步從 0 滾到目標。
4. 最大值的那一條用強調色、數值加大並在全部長完後彈一下（back.out(3)）；其他長條用半透明淺色。
5. 右下角小字註明資料來源與「示意數據」。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), data = h.pairs(f.data).slice(0, 8), n = Math.max(1, data.length);
      const max = Math.max(...data.map(d => d.value), 1), mi = data.findIndex(d => d.value === max);
      const PW = 1560, RH = Math.min(100, 560 / n), PH = 170 + n * RH + 90, LW = 300;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      const hd = header(h, p, c, f.title, PW, PH, f.note);
      const x0 = -PW / 2 + 60 + LW, BL = PW - 60 - LW - 260, top = -PH / 2 + 160;
      const axis = new PIXI.Graphics().moveTo(x0, top - 10).lineTo(x0, top + n * RH + 0).stroke({ width: 4, color: p.txt, alpha: .45 }); c.addChild(axis);
      const bh = RH * .58;
      data.forEach((d, i) => {
        const y = top + i * RH + RH / 2, isMax = i === mi, col = isMax ? p.hi : p.txt;
        const lb = h.T(d.label, 44, { w: 700, fill: p.txt, anchor: [1, .5] }); lb.x = x0 - 24; lb.y = y; fit(lb, LW - 30); c.addChild(lb);
        const g = new PIXI.Graphics(); g.y = y; c.addChild(g);
        const vt = h.T('0', isMax ? 50 : 44, { w: 800, fill: col, anchor: [0, .5] }); vt.y = y; c.addChild(vt);
        const o = { k: 0 }, L = BL * d.value / max, dd = dec(d.value);
        h.tick(() => {
          const len = L * o.k; g.clear();
          if (len > 1) g.roundRect(x0, -bh / 2, len, bh, Math.min(bh / 2, len / 2, 14)).fill({ color: col, alpha: isMax ? 1 : (cr(p.hi, p.txt) < 1.6 ? .32 : .55) });
          vt.x = x0 + len + 18; vt.text = fmt(d.value * o.k, dd) + (f.unit || '');
        });
        tl.fromTo(lb, { alpha: 0, x: x0 - 54 }, { alpha: 1, x: x0 - 24, duration: .4, ease: 'power2.out' }, .5 + i * .08);
        tl.fromTo(vt, { alpha: 0 }, { alpha: 1, duration: .2 }, 1.0 + i * .35);
        tl.to(o, { k: 1, duration: 1.0, ease: 'power3.out' }, 1.0 + i * .35);
        if (isMax) tl.fromTo(vt, { sc: 1 }, { sc: 1.25, duration: .18, ease: 'power2.out', yoyo: true, repeat: 1, immediateRender: false }, 1.0 + n * .35 + .8);
      });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      if (hd.nt) tl.fromTo(hd.nt, { alpha: 0 }, { alpha: .8, duration: .5 }, 1.2);
      tl.set({}, {}, 6.5);
    },
    thumbT: 5,
  });

  /* =================================================================
     10. 甜甜圈圖
     ================================================================= */
  MG.add({
    id: 'donut-chart', cat: 'charts', title: '甜甜圈圖', sub: '各段依序畫出，中央顯示重點百分比或總數，右側圖例（示意數據）。',
    use: '比例分布、問卷結果、預算分配。', fit: '事工報告、新聞評論、健康節目', dur: 6.5, bg: 'bg_talk', theme: 'kingdom',
    tags: ['圓弧逐段畫出', 'tick 重畫', '數字滾動', '圖例'],
    fields: [
      { k: 'title', label: '標題', v: '教會青年每週靈修頻率' },
      { k: 'data', label: '資料（標籤:數值）', type: 'textarea', v: '每天:32\n每週 3–6 天:28\n每週 1–2 天:25\n很少或沒有:15' },
      { k: 'center', label: '中央顯示', type: 'select', options: ['第一項百分比', '總數'], v: '第一項百分比' },
      { k: 'unit', label: '總數單位', v: '人' },
      { k: 'note', label: '資料來源小字', v: '示意數據' },
    ],
    prompt: `1. 白色圓角卡片（1500×760px），0–0.6 秒放大淡入；左上角主色標題。
2. 左側甜甜圈（半徑 230px、環寬 84px），先畫淺灰底環；1.0 秒起各段從 12 點鐘方向順時針依序畫出，每段時間依比例（0.35 + 0.9×比例 秒），power2.inOut，段與段之間留細縫。
3. 中央大字顯示第一項百分比（或總數），跟著第一段同步從 0 滾動，下方灰色小字說明。
4. 右側圖例：色塊＋標籤＋百分比，每列在對應段開始畫時從右滑入淡入。
5. 顏色取自節目主色、強調色、副色及其深淺變化，自動避開在白底上看不見的顏色。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), data = h.pairs(f.data).slice(0, 6).filter(d => d.value > 0), n = Math.max(1, data.length);
      const tot = data.reduce((a, d) => a + d.value, 0) || 1, cols = series(t, h, n);
      const CW = 1500, CH = 760, R = 230, TH = 84, DX = -CW / 2 + 400, DY = 40;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(paper(h, CW, CH));
      const tt = h.T(f.title, 56, { w: 800, fill: p.strong, anchor: [0, .5] }); tt.x = -CW / 2 + 70; tt.y = -CH / 2 + 72; fit(tt, CW - 140); c.addChild(tt);
      if (f.note) { const nt = h.T(f.note, 32, { w: 400, fill: 0x5B6475, anchor: [1, .5] }); nt.x = CW / 2 - 40; nt.y = CH / 2 - 36; c.addChild(nt); }
      const g = new PIXI.Graphics(); g.x = DX; g.y = DY; c.addChild(g);
      const isTot = String(f.center).includes('總');
      const big = h.T('0', 104, { w: 800, fill: p.strong }); big.x = DX; big.y = DY - 18; c.addChild(big);
      const cap = h.T(isTot ? '總計' : (data[0]?.label || ''), 36, { w: 700, fill: 0x5B6475 }); cap.x = DX; cap.y = DY + 62; fit(cap, R * 1.4); c.addChild(cap);
      const segs = []; let a = -Math.PI / 2, tc = 1.0;
      data.forEach((d, i) => {
        const sw = d.value / tot * Math.PI * 2, o = { k: 0, a0: a, sw };
        segs.push(o); const du = .35 + .9 * d.value / tot;
        tl.to(o, { k: 1, duration: du, ease: 'power2.inOut' }, tc);
        /* 圖例 */
        const ly = -CH / 2 + 200 + i * Math.min(96, 480 / n), lx = 130;
        const row = new PIXI.Container(); row.x = lx; row.y = ly; c.addChild(row);
        row.addChild(h.R(40, 40, cols[i], { r: 10, c: true }));
        const lt = h.T(d.label, 44, { w: 700, fill: p.ink, anchor: [0, .5] }); lt.x = 44; fit(lt, 330); row.addChild(lt);
        const pt = h.T(fmt(d.value / tot * 100, 0) + '%', 48, { w: 800, fill: p.strong, anchor: [1, .5] }); pt.x = CW / 2 - lx - 70; row.addChild(pt);
        tl.fromTo(row, { alpha: 0, x: lx + 40 }, { alpha: 1, x: lx, duration: .45, ease: 'power2.out' }, tc);
        a += sw; tc += du;
      });
      const pv = { v: 0 }, tgt = isTot ? tot : (data[0] ? data[0].value / tot * 100 : 0);
      tl.to(pv, { v: tgt, duration: isTot ? tc - 1.0 : .35 + .9 * (data[0]?.value || 0) / tot, ease: 'power2.inOut' }, 1.0);
      tl.fromTo(big, { sc: 1.2 }, { sc: 1, duration: .5, ease: 'back.out(3)', immediateRender: false }, tc);
      h.tick(() => {
        g.clear(); g.circle(0, 0, R).stroke({ width: TH, color: 0xE9ECF2 });
        segs.forEach((o, i) => {
          if (o.k <= 0) return; const gap = n > 1 ? .012 : 0;
          const a0 = o.a0 + gap, a1 = a0 + Math.max(0, o.sw - gap * 2) * o.k;
          g.moveTo(Math.cos(a0) * R, Math.sin(a0) * R).arc(0, 0, R, a0, a1).stroke({ width: TH, color: cols[i] });
        });
        big.text = isTot ? fmt(Math.round(pv.v)) + (f.unit || '') : Math.round(pv.v) + '%';
        fit(big, R * 1.5);
      });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.set({}, {}, 6.5);
    },
    thumbT: 5,
  });

  /* =================================================================
     11. 折線圖
     ================================================================= */
  MG.add({
    id: 'line-chart', cat: 'charts', title: '折線圖', sub: '格線長出、折線逐步畫出、資料點彈出，最後一點標註數值（示意數據）。',
    use: '逐年成長、趨勢變化、收視或參與人數走勢。', fit: '事工報告、健康、新聞評論節目', dur: 6.5, bg: 'bg_news', theme: 'gospel400',
    tags: ['路徑畫出', '遮罩面積', '資料點彈出', '標註氣泡'],
    fields: [
      { k: 'title', label: '標題', v: '社區免費三高篩檢人數' },
      { k: 'data', label: '資料（標籤:數值）', type: 'textarea', v: '2019:120\n2020:95\n2021:140\n2022:180\n2023:210\n2024:260' },
      { k: 'unit', label: '單位', v: '人' },
      { k: 'note', label: '資料來源小字', v: '健康節目：三高（示意數據）' },
    ],
    prompt: `1. 半透明主色面板（1640×820px）放大淡入；左上角標題。
2. 0.3 秒起 5 條水平格線由左往右長出（間隔 0.08 秒），左側刻度數字（自動取整數級距）淡入；下方年份標籤淡入。
3. 1.2–3.6 秒：強調色折線（8px、圓角接點）等速逐步畫出，線下方半透明白色面積跟著線頭往右展開。
4. 折線經過每個資料點時，白色圓點（強調色外框）彈出，back.out(3)。
5. 3.7 秒：最後一點上方出現強調色標註氣泡（數值＋單位），從 0 彈出 back.out(2)，最後一點持續脈動光環。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), data = h.pairs(f.data).slice(0, 12), n = Math.max(2, data.length);
      while (data.length < 2) data.push({ label: '', value: 0 });
      const PW = 1640, PH = 820, X0 = -PW / 2 + 170, X1 = PW / 2 - 110, Y0 = -PH / 2 + 190, Y1 = PH / 2 - 160;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      const hd = header(h, p, c, f.title, PW, PH, f.note);
      const mx = Math.max(...data.map(d => d.value), 1) * 1.1;
      const mag = Math.pow(10, Math.floor(Math.log10(mx / 4))), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(st => st * 4 >= mx);
      const yMax = step * 4, Y = v => Y1 - (v / yMax) * (Y1 - Y0), X = i => X0 + i * (X1 - X0) / (n - 1);
      for (let i = 0; i <= 4; i++) {
        const y = Y(step * i);
        const gl = h.R(X1 - X0 + 40, 2, p.txt, { a: i === 0 ? .55 : .2 }); gl.x = X0 - 20; gl.y = y - 1; gl.sx = 0; c.addChild(gl);
        const lb = h.T(fmt(step * i, dec(step)), 32, { w: 700, fill: p.txt, anchor: [1, .5] }); lb.x = X0 - 36; lb.y = y; lb.alpha = 0; c.addChild(lb);
        tl.to(gl, { sx: 1, duration: .5, ease: 'power2.out' }, .3 + i * .08);
        tl.to(lb, { alpha: .85, duration: .3 }, .4 + i * .08);
      }
      const pts = data.map((d, i) => [X(i), Y(d.value)]);
      data.forEach((d, i) => { const xl = h.T(d.label, 34, { w: 700, fill: p.txt, anchor: [.5, 0] }); xl.x = X(i); xl.y = Y1 + 20; fit(xl, (X1 - X0) / (n - 1) - 8); c.addChild(xl); tl.fromTo(xl, { alpha: 0 }, { alpha: .9, duration: .3 }, .6 + i * .05); });
      /* 面積：多邊形＋往右展開的遮罩 */
      const area = new PIXI.Graphics().poly([X0, Y1, ...pts.flat(), X1, Y1]).fill({ color: p.txt, alpha: .13 }); c.addChild(area);
      const am = new PIXI.Graphics(); c.addChild(am); area.mask = am;
      const line = h.path(pts, { w: 8, color: p.hi }); c.addChild(line);
      const segL = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), total = segL.reduce((a, b) => a + b, 0);
      const T0 = 1.2, D = 2.4; let cum = 0;
      const dots = pts.map((q, i) => {
        if (i > 0) cum += segL[i - 1];
        const d = h.circle(13, WH, { stroke: p.hi, sw: 6 }); d.x = q[0]; d.y = q[1]; d.sc = 0; c.addChild(d);
        tl.to(d, { sc: 1, duration: .35, ease: 'back.out(3)' }, T0 + D * cum / total - .05);
        return d;
      });
      tl.to(line, { progress: 1, duration: D, ease: 'none' }, T0);
      h.tick(() => {
        let left = total * line.progress, hx = X0;
        for (let i = 0; i < segL.length; i++) { const k = Math.min(1, left / segL[i]); if (k <= 0) break; hx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k; left -= segL[i]; }
        am.clear(); if (line.progress > 0) am.rect(X0 - 2, Y0 - 40, hx - X0 + 2, Y1 - Y0 + 42).fill(WH);
      });
      /* 最後一點標註 */
      const last = data[data.length - 1], lp = pts[pts.length - 1];
      const bt = h.T(fmt(last.value, dec(last.value)) + (f.unit || ''), 46, { w: 800, fill: p.hiTxt });
      const bw = bt.width + 50, bub = new PIXI.Container(); c.addChild(bub);
      bub.addChild(h.R(bw, 76, p.hi, { r: 18, c: true }));
      bub.addChild(new PIXI.Graphics().poly([-14, 36, 14, 36, 0, 54]).fill(p.hi)); bub.addChild(bt);
      bub.x = Math.min(lp[0], PW / 2 - 30 - bw / 2); bub.y = Math.max(Y0 - 20, lp[1] - 80);
      bub.children[1].x = lp[0] - bub.x;
      bub.px = 0; bub.sc = 0;
      tl.to(bub, { sc: 1, duration: .5, ease: 'back.out(2)' }, T0 + D + .1);
      const pr = new PIXI.Graphics(); c.addChildAt(pr, c.getChildIndex(dots[dots.length - 1]));
      h.tick(tt => { pr.clear(); if (tt > T0 + D + .1) { const k = ((tt - T0 - D - .1) % 1.2) / 1.2; pr.circle(lp[0], lp[1], 16 + k * 34).stroke({ width: 5, color: p.hi, alpha: 1 - k }); } });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.set({}, {}, 6.5);
    },
    thumbT: 5,
  });

  /* =================================================================
     12. 象形圖
     ================================================================= */
  MG.add({
    id: 'pictogram', cat: 'charts', title: '象形圖', sub: '10×10 個小人依百分比依序變色，大字顯示「每 10 人有 3 人…」（示意數據）。',
    use: '把百分比換成「人」來說，觀眾更有感：調查結果、盛行率。', fit: '健康、新聞評論、青年事工節目', dur: 6.5, bg: 'bg_clinic', theme: 'goodtv',
    tags: ['Graphics 小人', 'stagger 變色', '數字滾動', '資訊圖像'],
    fields: [
      { k: 'title', label: '標題', v: '教會青年靈修調查' },
      { k: 'pct', label: '百分比（0–100）', v: 30, type: 'num' },
      { k: 'act', label: '描述', v: '每天讀經禱告' },
      { k: 'note', label: '小字註記', v: '示意數據' },
    ],
    prompt: `1. 半透明主色面板（1640×800px）放大淡入；左上角標題。
2. 左側 10×10 個簡單人形（圓頭＋圓角身體，用 Graphics 畫），0.3 秒起沿對角線依序彈出（間隔 0.006 秒，back.out(2)），先是半透明淺色。
3. 1.4–3.0 秒：前 N 個（N＝百分比）依閱讀順序變成強調色並微微放大再縮回，總長約 1.6 秒。
4. 右側大號百分比（190px 強調色）同步從 0% 滾動到目標。
5. 下方兩行大字：「每 10 人有 3 人」（白色 76px）＋描述（強調色 76px），3.0 秒依序從下方滑入淡入，power3.out；右下角小字「示意數據」。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), pct = Math.max(0, Math.min(100, +f.pct || 0)), N = Math.round(pct);
      const PW = 1640, PH = 820, CS = 64, GX = -PW / 2 + 100, GY = -PH / 2 + 130;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 10; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      header(h, p, c, f.title, PW, PH, f.note);
      const person = col => { const g = new PIXI.Graphics(); g.circle(0, -16, 11).fill(col); g.roundRect(-16, -4, 32, 31, 13).fill(col); return g; };
      const base = h.mix(p.panel, p.txt, .3);
      for (let r = 0; r < 10; r++) for (let q = 0; q < 10; q++) {
        const i = r * 10 + q, x = GX + q * CS + CS / 2, y = GY + r * CS + CS / 2;
        const b = person(base); b.x = x; b.y = y; b.sc = 0; c.addChild(b);
        tl.to(b, { sc: 1, duration: .3, ease: 'back.out(2)' }, .3 + (r + q) * .03);
        if (i < N) {
          const o = person(p.hi); o.x = x; o.y = y; o.alpha = 0; c.addChild(o);
          const at = 1.4 + i * (1.6 / Math.max(N, 1));
          tl.fromTo(o, { alpha: 0, sc: 1.5 }, { alpha: 1, sc: 1, duration: .3, ease: 'back.out(2)' }, at);
        }
      }
      const RX = GX + 10 * CS + 120, RW = PW / 2 - 70 - RX;
      const big = h.T('0%', 190, { w: 800, fill: p.hi, anchor: [0, .5] }); big.x = RX; big.y = -110; c.addChild(big);
      const x10 = pct / 10, xs = Number.isInteger(x10) ? String(x10) : x10.toFixed(1);
      const l1 = h.T(`每 10 人有 ${xs} 人`, 76, { w: 800, fill: p.txt, anchor: [0, .5] }); l1.x = RX; l1.y = 90; fit(l1, RW); c.addChild(l1);
      const l2 = h.T(f.act, 76, { w: 800, fill: p.hi, anchor: [0, .5] }); l2.x = RX; l2.y = 195; fit(l2, RW); c.addChild(l2);
      const o = { v: 0 };
      tl.fromTo(big, { alpha: 0 }, { alpha: 1, duration: .3 }, 1.2);
      tl.to(o, { v: pct, duration: 1.6, ease: 'none' }, 1.4);
      h.tick(() => { big.text = (Number.isInteger(pct) ? Math.round(o.v) : o.v.toFixed(1)) + '%'; });
      tl.fromTo(l1, { alpha: 0, y: 130 }, { alpha: 1, y: 90, duration: .5, ease: 'power3.out' }, 3.0);
      tl.fromTo(l2, { alpha: 0, y: 235 }, { alpha: 1, y: 195, duration: .5, ease: 'power3.out' }, 3.25);
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.set({}, {}, 6.5);
    },
    thumbT: 5,
  });

  /* =================================================================
     13. 時間軸
     ================================================================= */
  MG.add({
    id: 'timeline', cat: 'charts', title: '時間軸', sub: '橫向時間軸推進，年份節點亮起、事件卡上下交錯跳出。',
    use: '教會歷史、人物生平、事工里程碑、節目回顧。', fit: '見證、紀錄片、週年特輯', dur: 7.5, bg: 'bg_library', theme: 'goodtv',
    tags: ['路徑推進', '光點移動', '卡片彈出', '上下交錯'],
    fields: [
      { k: 'title', label: '標題', v: '教會百年足跡（示意）' },
      { k: 'data', label: '年份:事件（一行一筆，最多 6 筆）', type: 'textarea', v: '1926:教會創立\n1958:第一間禮拜堂落成\n1985:成立社區關懷中心\n2003:開始海外宣教\n2024:新會堂獻堂' },
    ],
    prompt: `1. 半透明主色面板（1760×800px）放大淡入；左上角標題。
2. 中央一條半透明橫向軸線；0.8 秒起強調色進度線由左往右等速推進（每筆約 1 秒），線頭帶一顆發光圓點。
3. 線頭到達每個年份位置時：圓形節點彈出（back.out(3)）並擴散一圈光環；細連接線畫向事件卡。
4. 事件卡（白色圓角卡，上方主色年份 54px、下方深色事件 40px）上下交錯，從節點方向放大彈出（0.3→1，back.out(1.7)，0.45 秒）。
5. 推進完成後，所有卡片保持；最後一張卡外框強調色。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h);
      const ev = h.lines(f.data).slice(0, 6).map(l => { const i = l.search(/[:：]/); return i < 0 ? { y: l, e: '' } : { y: l.slice(0, i).trim(), e: l.slice(i + 1).trim() }; });
      const n = Math.max(1, ev.length), PW = 1760, PH = 800, AY = 40;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 10; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      header(h, p, c, f.title, PW, PH, '');
      const A0 = -PW / 2 + 110, A1 = PW / 2 - 110, span = A1 - A0, xs = ev.map((_, i) => A0 + span * (i + .5) / n);
      c.addChild(new PIXI.Graphics().moveTo(A0, AY).lineTo(A1, AY).stroke({ width: 8, color: p.txt, alpha: .25, cap: 'round' }));
      const prog = h.path([[A0, AY], [A1, AY]], { w: 8, color: p.hi }); c.addChild(prog);
      const headG = h.glow(40, p.hi, 1); headG.anchor.set(.5); headG.y = AY; headG.alpha = 0; c.addChild(headG);
      const T0 = .8, D = n * 1.0;
      tl.to(prog, { progress: 1, duration: D, ease: 'none' }, T0);
      tl.to(headG, { alpha: 1, duration: .2 }, T0); tl.to(headG, { alpha: 0, duration: .3 }, T0 + D);
      h.tick(() => { headG.x = A0 + span * prog.progress; });
      const cw = Math.min(400, 2 * span / n - 40);
      ev.forEach((e, i) => {
        const x = xs[i], up = i % 2 === 0, at = T0 + D * (x - A0) / span;
        const nd = h.circle(18, p.hi, { stroke: WH, sw: 5 }); nd.x = x; nd.y = AY; nd.sc = 0; c.addChild(nd);
        const ring = h.circle(18, null, { stroke: p.hi, sw: 4 }); ring.x = x; ring.y = AY; ring.alpha = 0; c.addChild(ring);
        const stub = h.path([[x, AY + (up ? -26 : 26)], [x, AY + (up ? -70 : 70)]], { w: 4, color: p.txt }); c.addChild(stub);
        const card = new PIXI.Container(); card.x = x; card.y = AY + (up ? -70 : 70); c.addChild(card);
        const yt = h.T(e.y, 54, { w: 800, fill: p.strong }); fit(yt, cw - 40);
        const et = h.T(e.e, 40, { w: 700, fill: p.ink, wrap: cw - 44, lh: 1.3 }); fit(et, cw - 30);
        const ch = 36 + yt.height * .8 + 10 + et.height + 24;
        const oy = up ? -ch : 0;
        const last = i === n - 1;
        card.addChild(h.R(cw + 6, ch + 6, 0x000000, { r: 20, a: .2 })).position.set(-cw / 2 + 4, oy + 8);
        card.addChild(h.R(cw, ch, WH, last ? { r: 20, stroke: p.hi, sw: 6 } : { r: 20 })).position.set(-cw / 2, oy);
        yt.y = oy + 18 + yt.height * .4; card.addChild(yt);
        et.anchor.set(.5, 0); et.y = yt.y + yt.height * .4 + 10; card.addChild(et);
        card.alpha = 0;
        tl.to(nd, { sc: 1, duration: .35, ease: 'back.out(3)' }, at);
        tl.fromTo(ring, { alpha: .9, sc: 1 }, { alpha: 0, sc: 3, duration: .7, ease: 'power2.out', immediateRender: false }, at);
        tl.to(stub, { progress: 1, duration: .2, ease: 'power1.out' }, at + .05);
        tl.fromTo(card, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(1.7)' }, at + .15);
      });
      tl.fromTo(c, { alpha: 0, sc: .95 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.set({}, {}, 7.5);
    },
    thumbT: 6,
  });

  /* =================================================================
     14. 募款／目標進度
     ================================================================= */
  MG.add({
    id: 'fund-thermometer', cat: 'charts', title: '募款目標進度', sub: '溫度計逐步升高，顯示目前金額、目標金額與達成百分比（示意數據）。',
    use: '募款專案、奉獻目標、報名人數目標的進度報告。', fit: '公益募款、特會、事工報告', dur: 6.5, bg: 'bg_home', theme: 'abundant',
    tags: ['溫度計', '數字滾動', '氣泡粒子', '里程碑'],
    fields: [
      { k: 'title', label: '專案名稱', v: '偏鄉兒童課輔募款' },
      { k: 'goal', label: '目標金額', v: 3000000, type: 'num' },
      { k: 'cur', label: '目前金額', v: 2160000, type: 'num' },
      { k: 'unit', label: '單位', v: '元' },
      { k: 'note', label: '小字註記', v: '示意數據' },
    ],
    prompt: `1. 半透明主色面板（1440×820px）放大淡入；左側直立溫度計（管寬 110px、高 560px，底部圓球半徑 92px），管身半透明白。
2. 管身右側 0%／25%／50%／75%／100% 刻度與數字依序淡入。
3. 1.0–3.8 秒：強調色液柱由底部圓球往上升到達成比例，power2.out；液柱內有小氣泡隨時間往上飄。
4. 右側：標題、達成百分比（190px 強調色）與「目前金額」同步滾動（千分位），「目標金額」小一號。
5. 4.0 秒：下方強調色膠囊彈出「還差 840,000 元」（若已達標顯示「已達成目標！」），back.out(2.5)。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), goal = Math.max(1, +f.goal || 1), cur = Math.max(0, +f.cur || 0), pct = cur / goal, u = f.unit || '';
      const PW = 1440, PH = 820;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(panel(h, p, PW, PH));
      const TX = -PW / 2 + 230, TW = 110, TT = -PH / 2 + 90, TL = 540, BR = 92, BY = TT + TL + 60;
      const back = new PIXI.Graphics();
      back.roundRect(TX - TW / 2, TT, TW, TL + 40, TW / 2).fill({ color: WH, alpha: .25 });
      back.circle(TX, BY, BR).fill({ color: WH, alpha: .25 });
      back.roundRect(TX - TW / 2, TT, TW, TL + 40, TW / 2).stroke({ width: 5, color: WH, alpha: .8 });
      c.addChild(back);
      const fill = new PIXI.Graphics(); c.addChild(fill);
      const bub = new PIXI.Graphics(); c.addChild(bub);
      const rim = new PIXI.Graphics().circle(TX, BY, BR).stroke({ width: 5, color: WH, alpha: .8 }); c.addChild(rim);
      [0, .25, .5, .75, 1].forEach((k, i) => {
        const y = TT + 30 + TL * (1 - k);
        const tk = h.R(26, 5, p.txt, { r: 2 }); tk.x = TX + TW / 2 + 14; tk.y = y - 2; c.addChild(tk);
        const lb = h.T(Math.round(k * 100) + '%', 34, { w: 700, fill: p.txt, anchor: [0, .5] }); lb.x = TX + TW / 2 + 52; lb.y = y; c.addChild(lb);
        tl.fromTo([tk, lb], { alpha: 0 }, { alpha: .9, duration: .3 }, .4 + i * .08);
      });
      const RX = -PW / 2 + 520, RW = PW / 2 - 70 - RX;
      const tt = h.T(f.title, 60, { w: 800, fill: p.txt, anchor: [0, .5] }); tt.x = RX; tt.y = -PH / 2 + 110; fit(tt, RW); c.addChild(tt);
      const big = h.T('0%', 190, { w: 800, fill: p.hi, anchor: [0, .5] }); big.x = RX - 8; big.y = -PH / 2 + 290; c.addChild(big);
      const cu = h.T('', 58, { w: 800, fill: p.txt, anchor: [0, .5] }); cu.x = RX; cu.y = -PH / 2 + 450; c.addChild(cu);
      const gl = h.T(`目標　${fmt(goal)} ${u}`, 46, { w: 700, fill: p.txt, anchor: [0, .5] }); gl.alpha = .85; gl.x = RX; gl.y = -PH / 2 + 530; fit(gl, RW); c.addChild(gl);
      const rem = goal - cur, msg = rem > 0 ? `還差 ${fmt(rem)} ${u}` : '已達成目標！';
      const pl = new PIXI.Container(); pl.x = RX; pl.y = -PH / 2 + 650; c.addChild(pl);
      const pt = h.T(msg, 50, { w: 800, fill: p.hiTxt, anchor: [0, .5] }); fit(pt, RW - 70);
      pl.addChild(h.R(pt.width + 70, 90, p.hi, { r: 45 })).y = -45; pt.x = 35; pl.addChild(pt); pl.sc = 0;
      if (f.note) { const nt = h.T(f.note, 32, { w: 400, fill: p.txt, anchor: [1, .5] }); nt.alpha = .8; nt.x = PW / 2 - 40; nt.y = PH / 2 - 36; c.addChild(nt); }
      const o = { k: 0 };
      tl.to(o, { k: 1, duration: 2.8, ease: 'power2.out' }, 1.0);
      tl.fromTo([tt, gl], { alpha: 0 }, { alpha: 1, duration: .5 }, .3);
      tl.to(pl, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, 4.0);
      const rnd = MG.rng(3), bs = Array.from({ length: 14 }, () => ({ x: (rnd() - .5) * (TW - 50), sp: 40 + rnd() * 70, ph: rnd() * 10, r: 3 + rnd() * 5 }));
      h.tick(tt2 => {
        const shown = Math.min(1, pct) * o.k, topY = TT + 30 + TL * (1 - shown);
        fill.clear(); fill.circle(TX, BY, BR - 14).fill(p.hi);
        if (o.k > 0) fill.roundRect(TX - TW / 2 + 14, topY - 14, TW - 28, BY - topY + 14, (TW - 28) / 2).fill(p.hi);
        bub.clear();
        if (o.k > 0) bs.forEach(b => { const hgt = BY - topY + 20; if (hgt < 30) return; const yy = BY - ((tt2 * b.sp + b.ph * 40) % hgt); bub.circle(TX + b.x, yy, b.r).fill({ color: WH, alpha: .4 }); });
        big.text = Math.round(pct * 100 * o.k) + '%';
        cu.text = `目前　${fmt(Math.round(cur * o.k))} ${u}`; fit(cu, RW);
      });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, 0);
      tl.set({}, {}, 6.5);
    },
    thumbT: 5,
  });

  /* =================================================================
     15. 比較表
     ================================================================= */
  MG.add({
    id: 'compare-table', cat: 'charts', title: '比較表', sub: '兩種選項逐列比較，勾叉圖示依序彈出。',
    use: '方案比較、產品／做法優缺點、實體與線上差異。', fit: '教學、AI 教學、消費生活節目', dur: 7, bg: 'bg_tech', theme: 'goodtv',
    tags: ['逐列出現', '勾叉圖示', '路徑畫出', '表格'],
    fields: [
      { k: 'title', label: '標題', v: '實體聚會 vs 線上聚會' },
      { k: 'ca', label: '左欄名稱', v: '實體聚會' },
      { k: 'cb', label: '右欄名稱', v: '線上聚會' },
      { k: 'rows', label: '項目:左:右（O 勾、X 叉，或直接寫文字）', type: 'textarea', v: '面對面交流:O:X\n隨時隨地參加:X:O\n一起敬拜讚美:O:O\n小組禱告關懷:O:O\n不需通勤:X:O' },
    ],
    prompt: `1. 上方主色標題膠囊（白色外框）從上方滑入；下方白色圓角表格卡片放大淡入。
2. 表頭為主色底，左欄「項目」、右兩欄名稱（白字 48px）。
3. 1.0 秒起每 0.55 秒出現一列：整列從左 40px 滑入淡入（power3.out），斑馬紋淺灰底。
4. 每列的勾叉圖示從 0 彈出（back.out(3)），勾勾為主色圓底＋白色勾線 0.25 秒畫出，叉叉為灰色圓底＋白色叉線。
5. 文字型內容（非 O／X）直接以深色文字顯示。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h);
      const YES = /^(o|v|y|yes|✓|✔|○|〇|是|有|可)$/i, NO = /^(x|n|no|✕|✗|×|否|無|不)$/i;
      const rows = h.lines(f.rows).slice(0, 7).map(l => { const a = l.split(/[:：]/); return { k: (a[0] || '').trim(), a: (a[1] || '').trim(), b: (a[2] || '').trim() }; });
      const n = Math.max(1, rows.length), CW = 1460, HH = 110, RH = Math.min(96, 600 / n), CH = HH + n * RH + 20, CWs = [CW - 2 * 380, 380, 380];
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 50; s.addChild(c);
      c.addChild(paper(h, CW, CH));
      const L = -CW / 2, T = -CH / 2;
      const hdr = new PIXI.Graphics().roundRect(L, T, CW, HH, 26).fill(t.c1).rect(L, T + 40, CW, HH - 40).fill(t.c1); c.addChild(hdr);
      const colX = [L + 60, L + CWs[0] + 190, L + CWs[0] + 380 + 190];
      const hTxt = pick(t.c1, [t.ink, WH, t.dark], 4.5);
      const h0 = h.T('項目', 44, { w: 800, fill: hTxt, anchor: [0, .5] }); h0.x = colX[0]; h0.y = T + HH / 2; h0.alpha = .85; c.addChild(h0);
      [f.ca, f.cb].forEach((str, i) => { const ht = h.T(str, 48, { w: 800, fill: hTxt }); ht.x = colX[i + 1]; ht.y = T + HH / 2; fit(ht, 340); c.addChild(ht); });
      c.addChild(new PIXI.Graphics().rect(L + CWs[0], T + HH, 2, n * RH).fill({ color: 0xD5DAE3 }).rect(L + CWs[0] + 380, T + HH, 2, n * RH).fill({ color: 0xD5DAE3 }));
      const yesC = pick(WH, [t.c1, h.mix(t.c1, t.dark, .4)], 3), yesT = pick(yesC, [WH, t.dark], 3);
      const icon = (v, x, y, row, at) => {
        if (YES.test(v) || NO.test(v)) {
          const yes = YES.test(v), ic = new PIXI.Container(); ic.x = x; ic.y = y; row.addChild(ic);
          ic.addChild(h.circle(30, yes ? yesC : 0x98A1B0));
          const pts = yes ? [[-13, 1], [-4, 11], [14, -10]] : null;
          if (yes) { const g = h.path(pts, { w: 7, color: yesT }); ic.addChild(g); tl.to(g, { progress: 1, duration: .25, ease: 'power2.out' }, at + .2); }
          else { const g1 = h.path([[-10, -10], [10, 10]], { w: 7, color: WH }), g2 = h.path([[10, -10], [-10, 10]], { w: 7, color: WH }); ic.addChild(g1); ic.addChild(g2); tl.to([g1, g2], { progress: 1, duration: .2, ease: 'power2.out' }, at + .2); }
          tl.fromTo(ic, { sc: 0 }, { sc: 1, duration: .4, ease: 'back.out(3)' }, at + .05);
        } else { const tx = h.T(v, 40, { w: 700, fill: p.ink }); tx.x = x; tx.y = y; fit(tx, 340); row.addChild(tx); }
      };
      rows.forEach((r, i) => {
        const y = T + HH + i * RH, at = 1.0 + i * .55;
        const row = new PIXI.Container(); c.addChild(row);
        if (i % 2 === 1) { const bg = h.R(CW, RH, 0xF1F3F7); bg.x = L; bg.y = y; row.addChild(bg); }
        const kt = h.T(r.k, 46, { w: 700, fill: p.ink, anchor: [0, .5] }); kt.x = colX[0]; kt.y = y + RH / 2; fit(kt, CWs[0] - 90); row.addChild(kt);
        icon(r.a, colX[1], y + RH / 2, row, at); icon(r.b, colX[2], y + RH / 2, row, at + .1);
        tl.fromTo(row, { alpha: 0, x: -40 }, { alpha: 1, x: 0, duration: .45, ease: 'power3.out' }, at);
      });
      const ttT = h.T(f.title, 54, { w: 800, fill: p.txt }); fit(ttT, CW - 200);
      const ttl = new PIXI.Container(); ttl.addChild(h.R(ttT.width + 90, 92, p.panel, { r: 46, c: true, stroke: WH, sw: 4 })); ttl.addChild(ttT);
      ttl.x = h.cx; ttl.y = c.y - CH / 2 - 78; s.addChild(ttl);
      tl.fromTo(ttl, { alpha: 0, y: ttl.y - 40 }, { alpha: 1, y: ttl.y, duration: .5, ease: 'power3.out' }, .1);
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, .3);
      tl.set({}, {}, 7);
    },
    thumbT: 5.5,
  });

  /* =================================================================
     16. 主題進度條
     ================================================================= */
  MG.add({
    id: 'chapter-progress', cat: 'charts', title: '主題進度條', sub: '畫面底部滿版章節方塊，目前章節逐漸填滿、標題高亮。',
    use: '長節目、講座、教學影片下方的章節導覽，讓觀眾知道講到哪裡。', fit: '講座、教學、YouTube 長影片', dur: 7, bg: 'bg_outdoor', theme: 'goodtv',
    tags: ['滿版貼底', '遮罩填滿', '雙色文字', '透明疊加'],
    fields: [
      { k: 'chapters', label: '章節（一行一個）', type: 'textarea', v: '開場\n什麼是三高\n飲食原則\n運動處方\n醫師問答\n結語' },
      { k: 'cur', label: '目前第幾章', v: 3, type: 'num' },
    ],
    prompt: `1. 畫面底部滿版（1920px）一排等寬章節方塊，高 80px、間隔 6px，位於下緣上方 70px（文字在安全框內）；最底下一條 8px 總進度線。
2. 0.1 秒起方塊由下往上依序滑入淡入（間隔 0.05 秒，power3.out）。
3. 已完成章節：主色底＋白字（主色太深時自動改用強調色加深，和未來章節區分）；未來章節：半透明黑底＋淡白字；目前章節：強調色從左往右逐漸填滿（1.0 秒起等速填到結尾）。
4. 目前章節文字分兩層：未填滿處白字、填滿處深色字（用同一個填滿矩形當遮罩），讓文字永遠清楚；文字放大 1.08 倍高亮。
5. 0.9 秒：目前章節上方彈出強調色膠囊「第 3 章｜飲食原則」，back.out(2.5)，並有一個向下的小三角。`,
    build(s, f, t, tl, h) {
      const p = pal(t, h), chs = h.lines(f.chapters).slice(0, 8), n = Math.max(1, chs.length);
      if (!chs.length) chs.push('章節');
      const cur = Math.max(1, Math.min(n, Math.round(+f.cur || 1))) - 1;
      const GAP = 6, BH = 80, BY = h.H - 70 - BH, bw = (h.W - (n - 1) * GAP) / n;
      const FUT = 0x0B0F1A, pastC = [p.panel, t.c2, h.mix(p.hi, 0, .45)].find(c => cr(c, FUT) >= 1.8) ?? h.mix(p.hi, 0, .45);
      const pastTxt = pick(pastC, [t.ink, WH, t.dark], 4.5);
      const fills = [];
      chs.forEach((str, i) => {
        const b = new PIXI.Container(); b.x = i * (bw + GAP); b.y = BY; s.addChild(b);
        const past = i < cur, now = i === cur;
        b.addChild(h.R(bw, BH, past ? pastC : FUT, { a: past ? .95 : .62 }));
        const tx = h.T(str, 36, { w: 800, fill: past ? pastTxt : WH }); tx.x = bw / 2; tx.y = BH / 2 + 2; fit(tx, bw - 30); if (!past && !now) tx.alpha = .72; b.addChild(tx);
        if (now) {
          const fl = h.R(bw, BH, p.hi); fl.sx = 0; b.addChildAt(fl, 1);
          const t2 = h.T(str, 36, { w: 800, fill: p.hiTxt }); t2.x = bw / 2; t2.y = BH / 2 + 2; t2.scale.set(tx.scale.x); b.addChild(t2);
          const fm = h.R(bw, BH, WH); fm.sx = 0; b.addChild(fm); t2.mask = fm;
          fills.push(fl, fm);
          const k0 = tx.scale.x;
          tl.to([tx, t2], { sc: k0 * 1.08, duration: .4, ease: 'back.out(2)' }, .8);
          const top = h.R(bw, 6, p.hi); top.y = -6; top.sx = 0; b.addChild(top);
          tl.to(top, { sx: 1, duration: .4, ease: 'power3.out' }, .8);
        }
        tl.fromTo(b, { y: BY + 120, alpha: 0 }, { y: BY, alpha: 1, duration: .5, ease: 'power3.out' }, .1 + i * .05);
      });
      tl.fromTo(fills, { sx: 0 }, { sx: 1, duration: 5.8, ease: 'none' }, 1.0);
      /* 總進度線 */
      const tr = h.R(h.W, 8, 0x0B0F1A, { a: .5 }); tr.y = h.H - 30; s.addChild(tr);
      const pg = h.R(h.W, 8, p.hi); pg.y = h.H - 30; s.addChild(pg);
      const o = { k: 0 };
      tl.to(o, { k: 1, duration: 5.8, ease: 'none' }, 1.0);
      h.tick(() => { pg.sx = (cur * (bw + GAP) + bw * o.k) / h.W; });
      tl.fromTo([tr, pg], { alpha: 0 }, { alpha: 1, duration: .4 }, .4);
      /* 目前章節膠囊 */
      const lbT = h.T(`第 ${cur + 1} 章｜${chs[cur]}`, 40, { w: 800, fill: p.hiTxt }); fit(lbT, 640);
      const pw = lbT.width + 64, pill = new PIXI.Container();
      pill.addChild(h.R(pw, 72, p.hi, { r: 36, c: true })); pill.addChild(new PIXI.Graphics().poly([-14, 34, 14, 34, 0, 50]).fill(p.hi)); pill.addChild(lbT);
      const cx0 = cur * (bw + GAP) + bw / 2;
      pill.x = Math.max(96 + pw / 2, Math.min(h.W - 96 - pw / 2, cx0)); pill.children[1].x = cx0 - pill.x; pill.y = BY - 70; pill.sc = 0; s.addChild(pill);
      tl.to(pill, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, .9);
      h.tick(tt => { if (tt > 1.4) pill.y = BY - 70 + Math.sin((tt - 1.4) * 2.4) * 4; });
      tl.set({}, {}, 7);
    },
    thumbT: 4,
  });
})();
