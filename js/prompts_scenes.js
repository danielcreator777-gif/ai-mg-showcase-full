/* 應用練習：工作情境動畫（點資料夾、AI 對話輸入、表單、行事曆…）。
   全部用 DOM/SVG + GSAP 畫出，不用任何圖片。音效時間點明確標在 cues。 */
(function () {
  const { D, h, s, lines, rgba, FONT, mkTl } = window.__PD;
  const box = (par, u, l, t, w, hh, css, txt) => h('div', `position:absolute;left:${l * u}px;top:${t * u}px;${w != null ? `width:${w * u}px;` : ''}${hh != null ? `height:${hh * u}px;` : ''}${css || ''}`, txt, par);

  /* 應用程式視窗 + 游標 */
  function scene(root, v, W, H, title, dark) {
    const land = W >= H, ww = land ? W * 0.72 : W * 0.92, wh = land ? H * 0.76 : H * 0.5, x = (W - ww) / 2, y = (H - wh) / 2, u = ww / 1344;
    const win = h('div', `position:absolute;left:${x}px;top:${y}px;width:${ww}px;height:${wh}px;border-radius:${18 * u}px;background:${dark ? '#0f1420' : '#fff'};color:${dark ? '#e6edfb' : '#1a2030'};box-shadow:0 ${30 * u}px ${80 * u}px rgba(0,0,0,.4);overflow:hidden;font-family:${FONT}`, null, root);
    const bar = h('div', `height:${54 * u}px;background:${dark ? '#1b2335' : '#EEF1F7'};display:flex;align-items:center;gap:${10 * u}px;padding:0 ${20 * u}px;border-bottom:1px solid ${dark ? '#2a3550' : '#dde2ee'}`, null, win);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach(c => h('i', `display:block;width:${16 * u}px;height:${16 * u}px;border-radius:50%;background:${c}`, null, bar));
    h('div', `margin-left:${14 * u}px;font-weight:700;font-size:${20 * u}px;color:${dark ? '#9fb0d3' : '#55607a'}`, title, bar);
    const body = h('div', `position:absolute;left:0;right:0;top:${54 * u}px;bottom:0`, null, win);
    const bh = (wh - 54 * u) / u, oy = (bh - 720) / 2;
    const S = box(body, u, 0, oy, 1344, 720, '');
    const abs = (px, py) => ({ x: x + px * u, y: y + 54 * u + oy * u + py * u });
    const cur = h('div', `position:absolute;left:0;top:0;width:${34 * u}px;height:${34 * u}px;z-index:50;pointer-events:none;filter:drop-shadow(0 ${3 * u}px ${4 * u}px rgba(0,0,0,.35));opacity:0;transform-origin:0 0`, null, root);
    const sv = s('svg', { viewBox: '0 0 24 24', width: 34 * u, height: 34 * u }, cur);
    s('path', { d: 'M3 2 L3 19 L8 15 L11.5 22 L14.5 20.7 L11 14 L18 14 Z', fill: '#fff', stroke: '#111', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, sv);
    return { win, S, u, x, y, abs, cur, root, v };
  }
  const K0 = () => [];
  function place(tl, P, px, py) { const a = P.abs(px, py); gsap.set(P.cur, { x: a.x, y: a.y }); }
  function move(tl, P, px, py, t, d) { const a = P.abs(px, py); tl.to(P.cur, { x: a.x, y: a.y, duration: d || 0.8, ease: 'power2.inOut' }, t); }
  function click(tl, P, px, py, t, K) {
    const a = P.abs(px, py), u = P.u;
    const r = h('div', `position:absolute;left:${a.x - 26 * u}px;top:${a.y - 26 * u}px;width:${52 * u}px;height:${52 * u}px;border-radius:50%;border:${5 * u}px solid ${P.v.ac};opacity:0;z-index:49;pointer-events:none`, null, P.root);
    tl.fromTo(r, { scale: 0.2, opacity: 0.8 }, { scale: 1.4, opacity: 0, duration: 0.45, ease: 'power2.out' }, t);
    tl.to(P.cur, { scale: 0.8, duration: 0.06 }, t); tl.to(P.cur, { scale: 1, duration: 0.1 }, t + 0.06);
    K.push([t, 'click']);
  }
  const spansOf = (par, text) => [...text].map(ch => h('span', 'display:none;white-space:pre-wrap', ch, par));
  function reveal(tl, sp, t, per, K, every, type) {
    sp.forEach((c, i) => tl.set(c, { display: 'inline' }, t + i * per));
    if (every) for (let i = 0; i < sp.length; i += every) K.push([t + i * per, type || 'tick']);
    return t + sp.length * per;
  }
  const hideAll = (tl, sp, t) => sp.forEach(c => tl.set(c, { display: 'none' }, t));
  const perFor = (n, budget) => Math.min(0.09, Math.max(0.03, budget / Math.max(n, 1)));
  function end(tl, dur, els, K) {
    const hold = Math.max(0.2, dur - 0.5 - tl.duration()); tl.to({}, { duration: hold });
    const t0 = tl.duration(); tl.to(els, { opacity: 0, duration: 0.5 }, t0); K.push([t0, 'out']);
  }
  const showCur = (tl, P, t) => tl.to(P.cur, { opacity: 1, duration: 0.25 }, t);
  const folderSvg = (par, u, col, col2) => { const sv = s('svg', { viewBox: '0 0 120 96', width: 140 * u, height: 112 * u, style: `position:absolute;left:${30 * u}px;top:0` }, par); s('path', { d: 'M6 18 Q6 8 16 8 H44 L54 20 H104 Q114 20 114 30 V80 Q114 90 104 90 H16 Q6 90 6 80 Z', fill: col }, sv); s('rect', { x: 6, y: 30, width: 108, height: 60, rx: 8, fill: col2 }, sv); return sv; };
  const docSvg = (par, u, col, sz) => { const sv = s('svg', { viewBox: '0 0 48 60', width: (sz || 56) * u * 0.8, height: (sz || 56) * u, style: 'flex:none' }, par); s('path', { d: 'M4 4 H30 L44 18 V56 H4 Z', fill: col || '#fff', stroke: '#9fb0d3', 'stroke-width': 3, 'stroke-linejoin': 'round' }, sv); s('path', { d: 'M30 4 V18 H44', fill: '#e6edfb', stroke: '#9fb0d3', 'stroke-width': 3, 'stroke-linejoin': 'round' }, sv); [28, 38, 48].forEach(y => s('line', { x1: 12, y1: y, x2: 36, y2: y, stroke: '#b8c4de', 'stroke-width': 3, 'stroke-linecap': 'round' }, sv)); return sv; };
  const checkPath = (par, u, size, col, w) => { const sv = s('svg', { viewBox: '0 0 24 24', width: size * u, height: size * u, style: 'position:absolute;left:0;top:0' }, par); const p = s('path', { d: 'M5 12.5 L10 17.5 L19 7', fill: 'none', stroke: col, 'stroke-width': w || 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv); const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; return { sv, p, len }; };

  /* 1 點擊資料夾 */
  D.folder = (root, v, W, H) => {
    const P = scene(root, v, W, H, '桌面'), u = P.u, K = K0(), tl = mkTl();
    P.win.style.background = 'linear-gradient(160deg,#dfe8f7,#c7d5ee)';
    const target = v.dir || '資料夾', labels = ['敬拜歌單', target, '小組教材', '週報封面'];
    const files = lines(v.files).slice(0, 5); if (!files.length) files.push('檔案.docx');
    let hl, tgt;
    labels.forEach((nm, i) => {
      const g = box(P.S, u, 90 + i * 300, 70, 200, 190, ''); if (i === 1) tgt = g;
      if (i === 1) hl = box(g, u, 8, -8, 184, 196, 'border-radius:' + 18 * u + 'px;background:rgba(47,111,232,.28);border:' + 3 * u + 'px solid rgba(47,111,232,.6);opacity:0');
      folderSvg(g, u, i === 1 ? '#F5B942' : '#F8CC6B', i === 1 ? '#FFC94D' : '#FBD983');
      box(g, u, 0, 128, 200, 50, `text-align:center;font-weight:700;font-size:${30 * u}px;color:#2a3550`, nm);
    });
    const panel = box(P.S, u, 230, 30, 880, 640, `background:#fff;border-radius:${22 * u}px;box-shadow:0 ${24 * u}px ${60 * u}px rgba(20,40,90,.35);overflow:hidden;opacity:0;transform-origin:${260 * u}px ${100 * u}px`);
    const head = box(panel, u, 0, 0, 880, 84, `background:#F1F4FB;border-bottom:1px solid #dde2ee;display:flex;align-items:center;gap:${16 * u}px;padding:0 ${30 * u}px;font-size:${34 * u}px;font-weight:800`, null);
    const mini = s('svg', { viewBox: '0 0 120 96', width: 52 * u, height: 42 * u }, head); s('path', { d: 'M6 18 Q6 8 16 8 H44 L54 20 H104 Q114 20 114 30 V80 Q114 90 104 90 H16 Q6 90 6 80 Z', fill: '#F5B942' }, mini);
    h('span', null, target, head);
    const rows = files.map((f, i) => { const r = box(panel, u, 30, 110 + i * 104, 820, 88, `border-radius:${14 * u}px;background:${i % 2 ? '#fff' : '#F7F9FD'};display:flex;align-items:center;gap:${22 * u}px;padding:0 ${24 * u}px;opacity:0`); docSvg(r, u, '#fff', 56); h('div', `font-size:${32 * u}px;font-weight:700;flex:1`, f, r); h('div', `font-size:${24 * u}px;color:#8791a8`, '剛剛', r); return r; });
    place(tl, P, 1250, 640); showCur(tl, P, 0.2);
    const ic = { x: 90 + 300 + 100, y: 70 + 60 };
    move(tl, P, ic.x, ic.y, 0.4, 1.0);
    tl.to(hl, { opacity: 1, duration: 0.15 }, 1.4);
    click(tl, P, ic.x, ic.y, 1.6, K); click(tl, P, ic.x, ic.y, 1.85, K);
    tl.fromTo(panel, { scale: 0.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.2)' }, 2.05); K.push([2.05, 'whoosh']);
    move(tl, P, 1180, 690, 2.2, 0.7);
    rows.forEach((r, i) => { tl.fromTo(r, { x: -30 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }, 2.7 + i * 0.35); K.push([2.7 + i * 0.35, 'pop']); });
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 2 AI 對話視窗輸入 */
  D.aichat = (root, v, W, H) => {
    const P = scene(root, v, W, H, 'AI 助理'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const list = box(S, u, 60, 10, 1224, 540, `display:flex;flex-direction:column;gap:${24 * u}px;overflow:hidden`);
    const ask = v.ask || ' ', reply = v.reply || ' ';
    const ur = h('div', `align-self:flex-end;max-width:${780 * u}px;padding:${20 * u}px ${30 * u}px;border-radius:${30 * u}px ${30 * u}px ${8 * u}px ${30 * u}px;background:${v.ac};color:#fff;font-size:${32 * u}px;line-height:1.5;display:none`, ask, list);
    const av = (par) => h('div', `flex:none;width:${64 * u}px;height:${64 * u}px;border-radius:50%;background:#1450B8;color:#fff;font-weight:800;font-size:${24 * u}px;display:grid;place-items:center`, 'AI', par);
    const dotsRow = h('div', `display:none;gap:${16 * u}px;align-items:flex-end`, null, list); av(dotsRow);
    const db = h('div', `display:flex;gap:${10 * u}px;padding:${24 * u}px ${28 * u}px;border-radius:${28 * u}px;background:#EEF1F7`, null, dotsRow);
    const dots = [0, 1, 2].map(() => h('i', `display:block;width:${14 * u}px;height:${14 * u}px;border-radius:50%;background:#7b8499`, null, db));
    const rr = h('div', `display:none;gap:${16 * u}px;align-items:flex-start`, null, list); av(rr);
    const rb = h('div', `max-width:${960 * u}px;padding:${22 * u}px ${30 * u}px;border-radius:${30 * u}px ${30 * u}px ${30 * u}px ${8 * u}px;background:#EEF1F7;font-size:${32 * u}px;line-height:1.55`, null, rr);
    const rsp = spansOf(rb, reply);
    const bar = box(S, u, 60, 590, 1060, 96, `border:${3 * u}px solid #cfd6e6;border-radius:${48 * u}px;background:#fff`);
    const ph = box(bar, u, 40, 0, 900, 90, `line-height:${90 * u}px;font-size:${32 * u}px;color:#a6aec0`, '輸入訊息…');
    const tx = box(bar, u, 40, 0, 960, 90, `line-height:${90 * u}px;font-size:${32 * u}px;white-space:nowrap;overflow:hidden`);
    const asp = spansOf(tx, ask);
    const btn = box(S, u, 1150, 590, 96, 96, `border-radius:50%;background:${v.ac};display:grid;place-items:center`);
    const sv = s('svg', { viewBox: '0 0 24 24', width: 44 * u, height: 44 * u }, btn); s('path', { d: 'M4 12 L20 12 M13 5 L20 12 L13 19', fill: 'none', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    place(tl, P, 1000, 250); showCur(tl, P, 0.2);
    move(tl, P, 420, 640, 0.4, 0.9); click(tl, P, 420, 640, 1.4, K);
    tl.to(ph, { opacity: 0, duration: 0.15 }, 1.6);
    const per = perFor(asp.length, 2.4); let t = reveal(tl, asp, 1.75, per, K, 2, 'tick');
    move(tl, P, 1198, 640, t + 0.25, 0.6); const ts = t + 0.95; click(tl, P, 1198, 640, ts, K);
    hideAll(tl, asp, ts + 0.08); tl.set(ph, { opacity: 1 }, ts + 0.08);
    tl.set(ur, { display: 'block' }, ts + 0.1); tl.from(ur, { y: 30 * u, opacity: 0, duration: 0.35, ease: 'back.out(1.5)' }, ts + 0.1); K.push([ts + 0.1, 'whoosh']);
    const td = ts + 0.7; tl.set(dotsRow, { display: 'flex' }, td); tl.from(dotsRow, { opacity: 0, duration: 0.2 }, td);
    tl.fromTo(dots, { y: 0 }, { y: -10 * u, duration: 0.22, stagger: 0.12, repeat: 3, yoyo: true }, td);
    const tr = td + 1.2; tl.set(dotsRow, { display: 'none' }, tr); tl.set(rr, { display: 'flex' }, tr); K.push([tr, 'pop']);
    const per2 = perFor(rsp.length, Math.max(2, v.dur - tr - 1.8)); reveal(tl, rsp, tr + 0.1, per2, K, 3, 'tick');
    move(tl, P, 1150, 400, ts + 0.5, 0.8);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 3 搜尋框輸入 */
  D.search = (root, v, W, H) => {
    const P = scene(root, v, W, H, '搜尋'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const q = v.query || ' ';
    const bar = box(S, u, 172, 40, 1000, 104, `border:${3 * u}px solid #cfd6e6;border-radius:${52 * u}px;background:#fff;box-shadow:0 ${8 * u}px ${26 * u}px rgba(20,40,90,.12)`);
    const mg = s('svg', { viewBox: '0 0 24 24', width: 44 * u, height: 44 * u, style: `position:absolute;left:${34 * u}px;top:${28 * u}px` }, bar); s('circle', { cx: 10, cy: 10, r: 6.5, fill: 'none', stroke: '#7b8499', 'stroke-width': 2.4 }, mg); s('line', { x1: 15, y1: 15, x2: 21, y2: 21, stroke: '#7b8499', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, mg);
    const ph = box(bar, u, 100, 0, 700, 98, `line-height:${98 * u}px;font-size:${36 * u}px;color:#a6aec0`, '搜尋經文、講章或影片…');
    const tx = box(bar, u, 100, 0, 700, 98, `line-height:${98 * u}px;font-size:${38 * u}px;white-space:nowrap`);
    const qsp = spansOf(tx, q);
    const sb = box(bar, u, 800, 12, 180, 76, `border-radius:${38 * u}px;background:${v.ac};color:#fff;font-weight:800;font-size:${32 * u}px;text-align:center;line-height:${76 * u}px`, '搜尋');
    const sug = box(S, u, 172, 156, 1000, 230, `background:#fff;border-radius:${24 * u}px;box-shadow:0 ${14 * u}px ${40 * u}px rgba(20,40,90,.2);overflow:hidden;opacity:0`);
    [q, q + ' 經文', q + ' 查經'].forEach((tt, i) => box(sug, u, 0, 10 + i * 70, 1000, 70, `line-height:${70 * u}px;padding-left:${100 * u}px;font-size:${32 * u}px;color:#3a4560;${i === 0 ? 'background:#F1F4FB;' : ''}`, tt));
    const res = lines(v.results).slice(0, 4).map(l => { const p = l.split(/[,，]/); return [(p[0] || '').trim(), p.slice(1).join('，').trim()]; });
    if (!res.length) res.push(['結果', '']);
    const cards = res.map((r, i) => { const c = box(S, u, 172, 180 + i * 130, 1000, 112, `background:#fff;border:${2 * u}px solid #e3e8f3;border-radius:${18 * u}px;opacity:0;overflow:hidden`); box(c, u, 0, 0, 12, 112, `background:${v.ac}`); box(c, u, 40, 14, 920, 50, `font-size:${36 * u}px;font-weight:800;color:#1a2030`, r[0]); box(c, u, 40, 62, 920, 40, `font-size:${28 * u}px;color:#6b7488`, r[1]); return c; });
    place(tl, P, 1100, 560); showCur(tl, P, 0.2);
    move(tl, P, 500, 92, 0.4, 0.9); click(tl, P, 500, 92, 1.4, K); tl.to(ph, { opacity: 0, duration: 0.1 }, 1.5);
    const per = perFor(qsp.length, 2); const t = reveal(tl, qsp, 1.6, per, K, 2, 'tick');
    tl.fromTo(sug, { opacity: 0, y: -14 * u }, { opacity: 1, y: 0, duration: 0.3 }, 2.0); K.push([2.0, 'pop']);
    move(tl, P, 890, 92, t + 0.3, 0.6); const tc = t + 1.0; click(tl, P, 890, 92, tc, K);
    tl.to(sug, { opacity: 0, duration: 0.15 }, tc + 0.05);
    cards.forEach((c, i) => { tl.fromTo(c, { opacity: 0, y: 40 * u }, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(1.4)' }, tc + 0.3 + i * 0.3); K.push([tc + 0.3 + i * 0.3, 'pop']); });
    move(tl, P, 1250, 640, tc + 0.4, 0.8);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 4 表單填寫與送出 */
  D.form = (root, v, W, H) => {
    const P = scene(root, v, W, H, '線上報名'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    box(S, u, 70, 10, 700, 70, `font-size:${46 * u}px;font-weight:800`, v.formTitle || '');
    const lab = (t, y) => box(S, u, 70, y, 300, 40, `font-size:${26 * u}px;font-weight:700;color:#55607a`, t);
    const inp = (y) => box(S, u, 70, y, 640, 84, `border:${3 * u}px solid #cfd6e6;border-radius:${16 * u}px;background:#fff`);
    lab('姓名', 100); const i1 = inp(142); const t1 = box(i1, u, 26, 0, 600, 78, `line-height:${78 * u}px;font-size:${34 * u}px;white-space:nowrap`); const s1 = spansOf(t1, v.name || '');
    lab('場次', 250); const i2 = inp(292); const t2 = box(i2, u, 26, 0, 560, 78, `line-height:${78 * u}px;font-size:${34 * u}px;color:#a6aec0`, '請選擇'); const t2b = box(i2, u, 26, 0, 560, 78, `line-height:${78 * u}px;font-size:${34 * u}px;opacity:0`, v.session || '');
    const cv = s('svg', { viewBox: '0 0 24 24', width: 36 * u, height: 36 * u, style: `position:absolute;right:${22 * u}px;top:${22 * u}px` }, i2); s('path', { d: 'M5 9 L12 16 L19 9', fill: 'none', stroke: '#7b8499', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, cv);
    lab('備註', 400); const i3 = inp(442); const t3 = box(i3, u, 26, 0, 600, 78, `line-height:${78 * u}px;font-size:${34 * u}px;white-space:nowrap`); const s3 = spansOf(t3, v.note || '');
    const dd = box(S, u, 70, 380, 640, 3 * 74 + 16, `background:#fff;border-radius:${16 * u}px;box-shadow:0 ${14 * u}px ${40 * u}px rgba(20,40,90,.25);overflow:hidden;opacity:0;z-index:5`);
    ['第一堂 08:30', v.session || '第二堂 10:30', '第三堂 14:00'].forEach((o, i) => box(dd, u, 0, 8 + i * 74, 640, 74, `line-height:${74 * u}px;padding-left:${28 * u}px;font-size:${32 * u}px;${i === 1 ? 'background:#F1F4FB;font-weight:700;' : ''}`, o));
    const cb = box(S, u, 70, 556, 44, 44, `border:${3 * u}px solid #9aa5bd;border-radius:${10 * u}px;background:#fff`); const ck = checkPath(cb, u, 44, v.ac, 3.4);
    box(S, u, 130, 556, 500, 44, `line-height:${44 * u}px;font-size:${28 * u}px;color:#3a4560`, '同意接收週報');
    const sb = box(S, u, 70, 628, 280, 84, `border-radius:${16 * u}px;background:${v.ac};color:#fff;font-weight:800;font-size:${34 * u}px;text-align:center;line-height:${84 * u}px`);
    const sl = h('span', null, '送出', sb);
    const spn = box(sb, u, 100, 18, 48, 48, `border:${6 * u}px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;opacity:0`);
    const ok = box(S, u, 800, 130, 460, 480, `background:#F1F9F4;border:${3 * u}px solid #BFE5D0;border-radius:${26 * u}px;text-align:center;opacity:0`);
    const oc = box(ok, u, 150, 90, 160, 160, `border-radius:50%;background:#2F9E6B`); const ok2 = checkPath(oc, u, 160, '#fff', 2.8);
    box(ok, u, 0, 290, 460, 70, `font-size:${44 * u}px;font-weight:800;color:#1E6B47`, '報名成功！');
    box(ok, u, 0, 360, 460, 60, `font-size:${28 * u}px;color:#3b7a5c`, `${v.name || ''}　${v.session || ''}`);
    place(tl, P, 1150, 600); showCur(tl, P, 0.2);
    move(tl, P, 300, 184, 0.4, 0.8); click(tl, P, 300, 184, 1.3, K);
    let t = reveal(tl, s1, 1.45, perFor(s1.length, 0.9), K, 1, 'tick');
    move(tl, P, 300, 334, t + 0.2, 0.6); const a = t + 0.9; click(tl, P, 300, 334, a, K);
    tl.fromTo(dd, { opacity: 0, y: -12 * u }, { opacity: 1, y: 0, duration: 0.25 }, a + 0.05); K.push([a + 0.05, 'pop']);
    move(tl, P, 300, 380 + 8 + 74 + 37, a + 0.4, 0.5); const b = a + 1.05; click(tl, P, 300, 380 + 8 + 74 + 37, b, K);
    tl.to(dd, { opacity: 0, duration: 0.15 }, b + 0.05); tl.set(t2, { opacity: 0 }, b + 0.05); tl.to(t2b, { opacity: 1, duration: 0.15 }, b + 0.05);
    move(tl, P, 300, 484, b + 0.3, 0.6); const c = b + 0.95; click(tl, P, 300, 484, c, K);
    t = reveal(tl, s3, c + 0.15, perFor(s3.length, 0.9), K, 1, 'tick');
    move(tl, P, 92, 578, t + 0.2, 0.6); const d = t + 0.85; click(tl, P, 92, 578, d, K);
    tl.to(ck.p, { strokeDashoffset: 0, duration: 0.25 }, d + 0.05); K.push([d + 0.05, 'draw']);
    move(tl, P, 210, 670, d + 0.4, 0.6); const e = d + 1.05; click(tl, P, 210, 670, e, K);
    tl.set(sl, { display: 'none' }, e + 0.08); tl.to(spn, { opacity: 1, duration: 0.1 }, e + 0.08); tl.to(spn, { rotation: 720, duration: 0.9, ease: 'none' }, e + 0.08);
    const f = e + 1.0; tl.to(spn, { opacity: 0, duration: 0.1 }, f); tl.set(sl, { display: 'inline' }, f);
    tl.fromTo(ok, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)' }, f); K.push([f, 'ding']);
    tl.to(ok2.p, { strokeDashoffset: 0, duration: 0.4 }, f + 0.25);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 5 簡報翻頁 */
  D.slides = (root, v, W, H) => {
    const P = scene(root, v, W, H, '簡報', true), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const sl = lines(v.slides).slice(0, 4).map(l => { const p = l.split(/[,，]/); return [(p[0] || '').trim(), p.slice(1).join('，').trim()]; }); if (!sl.length) sl.push(['標題', '內容']);
    const n = sl.length, fr = box(S, u, 140, 20, 1064, 600, `border-radius:${22 * u}px;background:linear-gradient(135deg,${v.c1},${v.c2});overflow:hidden;box-shadow:0 ${20 * u}px ${50 * u}px rgba(0,0,0,.4)`);
    const pages = sl.map((p, i) => { const g = box(fr, u, 0, 0, 1064, 600, `display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${v.tc};${i ? 'opacity:0;' : ''}`); h('div', `font-size:${36 * u}px;font-weight:800;color:${v.ac};letter-spacing:.12em;margin-bottom:${22 * u}px`, p[0], g); h('div', `font-size:${Math.min(96, 880 / Math.max([...p[1]].length, 1) * 0.95) * u}px;font-weight:800;line-height:1.3;padding:0 ${40 * u}px`, p[1], g); return g; });
    const nx = box(S, u, 1228, 290, 80, 80, `border-radius:50%;background:${v.ac};display:grid;place-items:center`); const sv = s('svg', { viewBox: '0 0 24 24', width: 40 * u, height: 40 * u }, nx); s('path', { d: 'M9 5 L16 12 L9 19', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const ctr = box(S, u, 140, 640, 1064, 50, `text-align:center;font-size:${28 * u}px;color:#9fb0d3`); const cs = sl.map((_, i) => h('span', i ? 'display:none' : '', `${i + 1} / ${n}`, ctr));
    place(tl, P, 1000, 660); showCur(tl, P, 0.2); move(tl, P, 1262, 322, 0.4, 0.9);
    pages.forEach((pg, i) => { if (i) { const t = 1.6 + (i - 1) * 1.9; click(tl, P, 1262, 322, t, K); tl.to(pages[i - 1], { x: -160 * u, opacity: 0, duration: 0.45, ease: 'power2.in' }, t + 0.1); tl.fromTo(pg, { x: 160 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, t + 0.25); K.push([t + 0.1, 'whoosh']); tl.set(cs[i - 1], { display: 'none' }, t + 0.3); tl.set(cs[i], { display: 'inline' }, t + 0.3); } });
    tl.from(pages[0], { opacity: 0, y: 20 * u, duration: 0.5 }, 0.3);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 6 行事曆排程 */
  D.calendar = (root, v, W, H) => {
    const P = scene(root, v, W, H, '行事曆'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const day = Math.max(1, Math.min(30, parseInt(v.day, 10) || 8)), cw = 174, ch = 100;
    box(S, u, 60, 4, 800, 70, `font-size:${44 * u}px;font-weight:800`, v.month || '');
    '日一二三四五六'.split('').forEach((d, i) => box(S, u, 60 + i * cw, 86, cw, 40, `text-align:center;font-size:${26 * u}px;font-weight:700;color:${i === 0 ? v.ac : '#7b8499'}`, d));
    let tcell;
    for (let i = 0; i < 35; i++) { const d = i + 1; if (d > 30) break; const c = box(S, u, 60 + (i % 7) * cw + 4, 130 + Math.floor(i / 7) * (ch + 8), cw - 8, ch, `border-radius:${14 * u}px;background:${d === day ? '#EAF1FF' : '#F4F6FB'};${d === day ? `border:${3 * u}px solid ${v.ac};` : ''}`); box(c, u, 14, 8, 60, 36, `font-size:${24 * u}px;font-weight:700;color:${i % 7 === 0 ? v.ac : '#55607a'}`, d); if (d === day) tcell = { x: 60 + (i % 7) * cw + 4, y: 130 + Math.floor(i / 7) * (ch + 8), el: c }; }
    const chip = box(tcell.el, u, 8, 50, cw - 24, 40, `border-radius:${10 * u}px;background:${v.ac};color:#fff;font-size:${20 * u}px;font-weight:700;line-height:${40 * u}px;padding-left:${10 * u}px;white-space:nowrap;overflow:hidden;opacity:0`, v.event || '');
    const pop = box(S, u, 700, 150, 580, 300, `background:#fff;border-radius:${24 * u}px;box-shadow:0 ${20 * u}px ${60 * u}px rgba(20,40,90,.35);opacity:0;z-index:6`);
    box(pop, u, 34, 24, 500, 50, `font-size:${34 * u}px;font-weight:800`, '新增行程');
    const fi = box(pop, u, 34, 100, 512, 80, `border:${3 * u}px solid ${v.ac};border-radius:${14 * u}px`); const ft = box(fi, u, 22, 0, 470, 74, `line-height:${74 * u}px;font-size:${32 * u}px;white-space:nowrap`); const esp = spansOf(ft, v.event || '');
    const sv = box(pop, u, 330, 210, 216, 70, `border-radius:${14 * u}px;background:${v.ac};color:#fff;font-weight:800;font-size:${30 * u}px;text-align:center;line-height:${70 * u}px`, '儲存');
    const toast = box(S, u, 840, 6, 420, 76, `border-radius:${16 * u}px;background:#1E3A6B;color:#fff;font-size:${28 * u}px;font-weight:700;line-height:${76 * u}px;text-align:center;opacity:0;z-index:7`, '行程已加入');
    place(tl, P, 1200, 640); showCur(tl, P, 0.2);
    const cx = tcell.x + cw / 2, cy = tcell.y + ch / 2;
    move(tl, P, cx, cy, 0.4, 1.0); click(tl, P, cx, cy, 1.55, K);
    tl.fromTo(pop, { opacity: 0, scale: 0.9, transformOrigin: '0 0' }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.5)' }, 1.7); K.push([1.7, 'pop']);
    move(tl, P, 720 + 250, 140 + 40 + 20, 1.8, 0.6); click(tl, P, 970, 200, 2.5, K);
    const t = reveal(tl, esp, 2.65, perFor(esp.length, 1.3), K, 1, 'tick');
    move(tl, P, 330 + 108 + 700, 210 + 35 + 150, t + 0.2, 0.6); const a = t + 0.85; click(tl, P, 1138, 395, a, K);
    tl.to(pop, { opacity: 0, scale: 0.9, duration: 0.25 }, a + 0.1);
    tl.fromTo(chip, { opacity: 0, scale: 0.5, transformOrigin: '0 50%' }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, a + 0.25); K.push([a + 0.25, 'pop']);
    tl.fromTo(toast, { opacity: 0, y: -30 * u }, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(1.5)' }, a + 0.5); K.push([a + 0.5, 'ding']);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 7 檔案上傳 */
  D.upload = (root, v, W, H) => {
    const P = scene(root, v, W, H, '檔案上傳'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const zone = box(S, u, 700, 110, 560, 460, `border:${5 * u}px dashed #9aa5bd;border-radius:${28 * u}px;background:#F7F9FD`);
    const zt = box(zone, u, 0, 330, 560, 60, `text-align:center;font-size:${32 * u}px;color:#7b8499;font-weight:700`, '把檔案拖曳到這裡');
    const cl = s('svg', { viewBox: '0 0 24 24', width: 140 * u, height: 140 * u, style: `position:absolute;left:${210 * u}px;top:${150 * u}px` }, zone); s('path', { d: 'M7 18 H17.5 A4 4 0 0 0 17 10 A6 6 0 0 0 6 11 A3.6 3.6 0 0 0 7 18 Z M12 17 V10 M9 13 L12 10 L15 13', fill: 'none', stroke: '#9aa5bd', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cl);
    const card = box(S, u, 70, 250, 470, 130, `background:#fff;border:${2 * u}px solid #dde2ee;border-radius:${20 * u}px;box-shadow:0 ${8 * u}px ${24 * u}px rgba(20,40,90,.15);display:flex;align-items:center;gap:${22 * u}px;padding:0 ${26 * u}px;z-index:4`);
    docSvg(card, u, '#fff', 76); const ci = h('div', null, null, card); h('div', `font-size:${30 * u}px;font-weight:800`, v.fname || '', ci); h('div', `font-size:${24 * u}px;color:#8791a8;margin-top:${4 * u}px`, '2.4 MB', ci);
    const bar = box(S, u, 780, 400, 400, 22, `border-radius:99px;background:#E3E8F3;opacity:0`); const fill = box(bar, u, 0, 0, 400, 22, `border-radius:99px;background:${v.ac};transform-origin:left;transform:scaleX(0)`);
    const pc = box(S, u, 780, 330, 400, 60, `text-align:center;font-size:${44 * u}px;font-weight:800;opacity:0`); const pcs = ['0%', '25%', '50%', '75%', '100%'].map((tx, i) => h('span', i ? 'display:none' : '', tx, pc));
    const okc = box(S, u, 910, 190, 140, 140, `border-radius:50%;background:#2F9E6B;opacity:0`); const ok = checkPath(okc, u, 140, '#fff', 2.8);
    const okt = box(S, u, 700, 360, 560, 60, `text-align:center;font-size:${38 * u}px;font-weight:800;color:#1E6B47;opacity:0`, '上傳完成');
    place(tl, P, 1000, 640); showCur(tl, P, 0.2); move(tl, P, 300, 315, 0.4, 0.9);
    tl.to(P.cur, { scale: 0.85, duration: 0.1 }, 1.4); K.push([1.4, 'click']);
    const dx = 980 - 300, dy = 330 - 315;
    tl.to([card, P.cur], { x: '+=' + dx * u, y: '+=' + dy * u, duration: 1.0, ease: 'power2.inOut' }, 1.6); K.push([1.6, 'whoosh']);
    tl.to(zone, { borderColor: v.ac, backgroundColor: '#EAF1FF', duration: 0.2 }, 2.3);
    tl.to(P.cur, { scale: 1, duration: 0.1 }, 2.7); tl.to(card, { scale: 0.4, opacity: 0, duration: 0.3 }, 2.7); K.push([2.7, 'pop']);
    tl.to([cl, zt], { opacity: 0, duration: 0.2 }, 2.7);
    tl.to([bar, pc], { opacity: 1, duration: 0.2 }, 3.0);
    tl.to(fill, { scaleX: 1, duration: 2.0, ease: 'none' }, 3.1);
    pcs.forEach((s0, i) => { if (i) { tl.set(pcs[i - 1], { display: 'none' }, 3.1 + 2.0 * i / 4); tl.set(s0, { display: 'inline' }, 3.1 + 2.0 * i / 4); K.push([3.1 + 2.0 * i / 4, 'tick']); } });
    tl.to([bar, pc], { opacity: 0, duration: 0.2 }, 5.2);
    tl.fromTo(okc, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(1.8)' }, 5.3); K.push([5.3, 'ding']);
    tl.to(ok.p, { strokeDashoffset: 0, duration: 0.4 }, 5.5); tl.to(okt, { opacity: 1, duration: 0.3 }, 5.6);
    tl.to(zone, { opacity: 0.6, duration: 0.2 }, 5.3);
    move(tl, P, 1250, 640, 3.0, 1.0);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 8 寫信並寄出 */
  D.email = (root, v, W, H) => {
    const P = scene(root, v, W, H, '新郵件'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const row = (y, label) => { box(S, u, 70, y, 160, 60, `font-size:${28 * u}px;color:#7b8499;font-weight:700;line-height:${60 * u}px`, label); box(S, u, 70, y + 66, 1204, 2, 'background:#e3e8f3'); };
    row(10, '收件人'); row(100, '主旨');
    box(S, u, 250, 10, 420, 60, `border-radius:99px;background:#EAF1FF;color:#1450B8;font-weight:700;font-size:${28 * u}px;line-height:${60 * u}px;text-align:center`, v.to || '');
    const subj = box(S, u, 250, 100, 1000, 60, `font-size:${32 * u}px;font-weight:700;line-height:${60 * u}px;white-space:nowrap`); const ss = spansOf(subj, v.subject || '');
    const bl = lines(v.body).slice(0, 6); if (!bl.length) bl.push(' ');
    const bd = box(S, u, 70, 200, 1204, 360, `font-size:${34 * u}px;line-height:1.7`); const bsp = bl.map(l => { const d = h('div', 'min-height:1.7em', null, bd); return spansOf(d, l); });
    const sb = box(S, u, 70, 600, 240, 84, `border-radius:${42 * u}px;background:${v.ac};color:#fff;font-weight:800;font-size:${32 * u}px;text-align:center;line-height:${84 * u}px;padding-left:${34 * u}px`, '寄出');
    const pl = s('svg', { viewBox: '0 0 24 24', width: 36 * u, height: 36 * u, style: `position:absolute;left:${28 * u}px;top:${24 * u}px` }, sb); s('path', { d: 'M3 11 L21 3 L14 21 L11 13 Z', fill: '#fff' }, pl);
    const plane = h('div', `position:absolute;left:0;top:0;width:${80 * u}px;height:${80 * u}px;opacity:0;z-index:60`, null, root); const pv = s('svg', { viewBox: '0 0 24 24', width: 80 * u, height: 80 * u }, plane); s('path', { d: 'M3 11 L21 3 L14 21 L11 13 Z', fill: v.ac, stroke: '#fff', 'stroke-width': 1 }, pv);
    const toast = box(S, u, 424, 300, 500, 110, `border-radius:${24 * u}px;background:#1E3A6B;color:#fff;font-size:${40 * u}px;font-weight:800;line-height:${110 * u}px;text-align:center;opacity:0`, '已寄出 ✓');
    place(tl, P, 1100, 600); showCur(tl, P, 0.2);
    move(tl, P, 600, 130, 0.4, 0.8); click(tl, P, 600, 130, 1.3, K);
    let t = reveal(tl, ss, 1.45, perFor(ss.length, 1.1), K, 2, 'tick');
    move(tl, P, 600, 300, t + 0.2, 0.5); const a = t + 0.75; click(tl, P, 600, 300, a, K);
    t = a + 0.15; bsp.forEach(sp => { t = reveal(tl, sp, t, perFor(sp.length, 0.9) * 0.9, K, 3, 'tick') + 0.1; });
    move(tl, P, 190, 642, t + 0.2, 0.6); const b = t + 0.85; click(tl, P, 190, 642, b, K);
    const a0 = P.abs(190, 642); tl.set(plane, { x: a0.x, y: a0.y, opacity: 1 }, b + 0.1);
    tl.to(plane, { x: a0.x + 700 * u, y: a0.y - 520 * u, rotation: -25, scale: 0.6, duration: 0.9, ease: 'power2.in' }, b + 0.1); K.push([b + 0.1, 'whoosh']);
    tl.to(plane, { opacity: 0, duration: 0.15 }, b + 0.95);
    tl.to([subj, bd], { opacity: 0, duration: 0.3 }, b + 0.2);
    tl.fromTo(toast, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.8)' }, b + 0.9); K.push([b + 0.9, 'ding']);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 9 待辦清單打勾 */
  D.todo = (root, v, W, H) => {
    const P = scene(root, v, W, H, '待辦清單'), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const items = lines(v.items).slice(0, 6); if (!items.length) items.push('項目');
    const n = items.length, rowH = Math.min(100, 520 / n);
    box(S, u, 70, 10, 800, 80, `font-size:${50 * u}px;font-weight:800`, v.title || '');
    const cnt = box(S, u, 900, 18, 380, 70, `text-align:right;font-size:${40 * u}px;font-weight:800;color:${v.ac}`); const cs = items.map((_, i) => h('span', i ? 'display:none' : '', `完成 ${i} / ${n}`, cnt)); const cs2 = h('span', 'display:none', `完成 ${n} / ${n}`, cnt);
    const pbar = box(S, u, 70, 104, 1204, 16, `border-radius:99px;background:#E3E8F3`); const pf = box(pbar, u, 0, 0, 1204, 16, `border-radius:99px;background:${v.ac};transform-origin:left;transform:scaleX(0)`);
    const cbs = [];
    items.forEach((it, i) => {
      const y = 150 + i * rowH; box(S, u, 70, y + rowH - 6, 1204, 2, 'background:#eef1f7');
      const cb = box(S, u, 80, y + (rowH - 56) / 2 - 4, 56, 56, `border:${4 * u}px solid #9aa5bd;border-radius:${14 * u}px;background:#fff`); const ck = checkPath(cb, u, 56, '#fff', 3.4);
      const tx = box(S, u, 170, y, 1000, rowH - 8, `line-height:${rowH - 8}px`); const sp = h('span', `position:relative;display:inline-block;font-size:${Math.min(42, rowH * 0.46) * u}px;font-weight:700`, it, tx); const ln = h('i', `position:absolute;left:0;right:0;top:54%;height:${4 * u}px;background:#55607a;transform-origin:left;transform:scaleX(0)`, null, sp);
      cbs.push({ cb, ck, sp, ln, y: y + (rowH - 56) / 2 - 4 + 28 });
    });
    const badge = box(S, u, 424, 300, 500, 120, `border-radius:${28 * u}px;background:#2F9E6B;color:#fff;font-size:${44 * u}px;font-weight:800;line-height:${120 * u}px;text-align:center;opacity:0;z-index:6`, '全部完成！');
    place(tl, P, 1000, 640); showCur(tl, P, 0.2);
    cbs.forEach((c, i) => {
      const t = 0.7 + i * 1.0; move(tl, P, 108, c.y, t, 0.6); click(tl, P, 108, c.y, t + 0.7, K);
      tl.to(c.cb, { backgroundColor: v.ac, borderColor: v.ac, duration: 0.15 }, t + 0.72);
      tl.to(c.ck.p, { strokeDashoffset: 0, duration: 0.25 }, t + 0.75); K.push([t + 0.75, 'draw']);
      tl.to(c.ln, { scaleX: 1, duration: 0.3 }, t + 0.85); tl.to(c.sp, { opacity: 0.45, duration: 0.3 }, t + 0.85);
      tl.to(pf, { scaleX: (i + 1) / n, duration: 0.4, ease: 'power2.out' }, t + 0.8);
      const prev = i === 0 ? cs[0] : cs[i]; tl.set(prev, { display: 'none' }, t + 0.8); tl.set(i + 1 < n ? cs[i + 1] : cs2, { display: 'inline' }, t + 0.8);
    });
    const tf = 0.7 + n * 1.0 + 0.5;
    tl.fromTo(badge, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(1.8)' }, tf); K.push([tf, 'ding']);
    for (let i = 0; i < 14; i++) { const d = box(S, u, 672, 360, 16, 16, `border-radius:50%;background:${['#FF8A2B', '#2F86E8', '#2F9E6B', '#B65AD6', '#F5A524'][i % 5]};opacity:0;z-index:7`); const a = i / 14 * Math.PI * 2; tl.fromTo(d, { x: 0, y: 0, opacity: 1, scale: 1 }, { x: Math.cos(a) * 330 * u, y: Math.sin(a) * 240 * u, opacity: 0, scale: 0.4, duration: 0.9, ease: 'power2.out' }, tf); }
    tl.to(P.cur, { opacity: 0, duration: 0.2 }, tf);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win, P.cur], K); return { tl, poster, cues: K };
  };

  /* 10 終端機下指令 */
  D.terminal = (root, v, W, H) => {
    const P = scene(root, v, W, H, 'Terminal', true), u = P.u, K = K0(), tl = mkTl(), S = P.S;
    const MONO = "'Cascadia Mono','Consolas','Microsoft JhengHei',monospace";
    const cmd = v.cmd || ' ', outs = lines(v.out).slice(0, 6); if (!outs.length) outs.push('完成');
    const line1 = box(S, u, 50, 40, 1240, 80, `font-family:${MONO};font-size:${36 * u}px;line-height:${80 * u}px;white-space:nowrap;overflow:hidden`);
    h('span', `color:${v.ac};font-weight:800;margin-right:${16 * u}px`, '❯', line1); const csp = spansOf(line1, cmd);
    const cur = h('span', `display:inline-block;width:${18 * u}px;height:${38 * u}px;background:#e6edfb;vertical-align:middle;margin-left:${4 * u}px`, null, line1);
    tl.to(cur, { opacity: 0, duration: 0.01, repeat: 40, repeatDelay: 0.3 }, 0);
    const rows = outs.map((o, i) => { const r = box(S, u, 50, 150 + i * 80, 1240, 70, `font-family:${MONO};font-size:${34 * u}px;line-height:${70 * u}px;opacity:0;white-space:nowrap`); const a = h('span', `display:inline-block;width:${50 * u}px;color:${v.ac}`, '…', r); const b = h('span', `display:none;width:${50 * u}px;color:#4fe08a;font-weight:800`, '✓', r); h('span', i === outs.length - 1 ? 'font-weight:800;color:#fff' : 'color:#c8d4ee', o, r); return { r, a, b }; });
    P.cur.style.display = 'none';
    const t = reveal(tl, csp, 0.6, perFor(csp.length, 2.2), K, 2, 'tick');
    K.push([t + 0.35, 'click']);
    rows.forEach((o, i) => { const ta = t + 0.6 + i * 1.0; tl.set(o.r, { opacity: 1 }, ta); K.push([ta, 'tick']); tl.set(o.a, { display: 'none' }, ta + 0.7); tl.set(o.b, { display: 'inline-block' }, ta + 0.7); K.push([ta + 0.7, i === rows.length - 1 ? 'ding' : 'pop']); });
    const poster = tl.duration() + 0.1; end(tl, v.dur, [P.win], K); return { tl, poster, cues: K };
  };

  /* 11 直播倒數 */
  D.countdown = (root, v, W, H) => {
    const K = K0(), tl = mkTl(), n = Math.max(1, Math.min(5, parseInt(v.from, 10) || 3)), u = Math.min(W, H * 16 / 9) / 1920;
    const box0 = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${v.tc};font-family:${FONT}`, null, root);
    h('div', `font-size:${64 * u}px;font-weight:800;letter-spacing:.08em;margin-bottom:${40 * u}px`, v.text || '', box0);
    const stage = h('div', `position:relative;width:${420 * u}px;height:${420 * u}px`, null, box0);
    const sv = s('svg', { viewBox: '0 0 200 200', width: 420 * u, height: 420 * u, style: 'position:absolute;left:0;top:0' }, stage);
    s('circle', { cx: 100, cy: 100, r: 86, fill: 'none', stroke: rgba('#FFFFFF', 0.18), 'stroke-width': 10 }, sv);
    const ring = s('circle', { cx: 100, cy: 100, r: 86, fill: 'none', stroke: v.ac, 'stroke-width': 10, 'stroke-linecap': 'round', transform: 'rotate(-90 100 100)' }, sv); const C = 2 * Math.PI * 86; ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C;
    const nums = []; for (let i = n; i >= 1; i--) nums.push(h('div', `position:absolute;inset:0;display:grid;place-items:center;font-size:${260 * u}px;font-weight:800;opacity:0`, String(i), stage));
    const go = h('div', `position:absolute;inset:0;display:grid;place-items:center;font-size:${110 * u}px;font-weight:800;color:${v.ac};opacity:0`, v.go || '開始', stage);
    nums.forEach((e, i) => { const t = 0.4 + i * 1.0; tl.fromTo(ring, { strokeDashoffset: C }, { strokeDashoffset: 0, duration: 0.9, ease: 'none' }, t); tl.fromTo(e, { scale: 1.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'power3.out' }, t); tl.to(e, { opacity: 0, scale: 0.8, duration: 0.15 }, t + 0.82); K.push([t, 'click']); });
    const tg = 0.4 + n * 1.0; tl.fromTo(go, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, tg); K.push([tg, 'ding']);
    tl.fromTo(ring, { strokeDashoffset: C }, { strokeDashoffset: 0, duration: 0.4 }, tg);
    const poster = tl.duration() + 0.1; end(tl, v.dur, [box0], K); return { tl, poster, cues: K };
  };
})();
