/* 應用小練習：最上方「練習步驟」SVG 流程動畫（GSAP）。
   每個環節一張圓角卡片，卡片裡是會循環的 SVG 示意動畫，卡片之間有往下流動的連接線。
   動畫只在捲到畫面內才播放，離開就暫停。圖示都是通用圖形，沒有使用任何商標。 */
(function () {
  const host = document.getElementById('gsteps'); if (!host || !window.gsap) return;
  const NS = 'http://www.w3.org/2000/svg', FONT = "'LINE Seed TW','Microsoft JhengHei',sans-serif", OR = '#FF8A2B', BL = '#1450B8', BL2 = '#2F86E8', INK = '#1a2030';
  const S = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const T = (p, x, y, txt, size, fill, w, anchor) => { const t = S('text', { x, y, 'font-size': size, fill, 'font-weight': w || 700, 'text-anchor': anchor || 'start', 'font-family': FONT }, p); t.textContent = txt; return t; };
  const G = (p, x, y) => { const g = S('g', {}, p); gsap.set(g, { x: x || 0, y: y || 0 }); return g; };
  const grad = (svg, id, c1, c2) => { const d = S('defs', {}, svg), g = S('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 }, d); S('stop', { offset: 0, 'stop-color': c1 }, g); S('stop', { offset: 1, 'stop-color': c2 }, g); };
  const bg = (svg, id, c1, c2) => { grad(svg, id, c1, c2); S('rect', { width: 260, height: 160, rx: 14, fill: `url(#${id})` }, svg); };
  const cursor = p => { const g = S('g', { 'pointer-events': 'none' }, p); S('path', { d: 'M0 0 L0 15 L4.2 11.6 L7 17.4 L9.6 16.2 L6.9 10.6 L12.4 10.6 Z', fill: '#fff', stroke: INK, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g); return g; };
  const rip = p => S('circle', { r: 3, fill: 'none', stroke: OR, 'stroke-width': 2, opacity: 0, cx: 0, cy: 0 }, p);
  const click = (tl, c, r, x, y, t) => { tl.set(r, { attr: { cx: x, cy: y } }, t); tl.fromTo(r, { attr: { r: 3 }, opacity: 0.9 }, { attr: { r: 17 }, opacity: 0, duration: 0.45, ease: 'power2.out' }, t); tl.to(c, { y: y + 2, duration: 0.06, yoyo: true, repeat: 1 }, t); };
  const folder = (p, col, col2) => { const g = S('g', {}, p); S('path', { d: 'M-34 -14a6 6 0 0 1 6-6h20l7 7h35a6 6 0 0 1 6 6v31a6 6 0 0 1-6 6h-62a6 6 0 0 1-6-6z', fill: col }, g); S('rect', { x: -34, y: -8, width: 68, height: 33, rx: 6, fill: col2 }, g); return g; };
  const sparkle = (p, x, y, c) => { const g = S('g', { opacity: 0 }, p); S('path', { d: 'M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z', fill: c || '#FFC94D' }, g); gsap.set(g, { x, y }); return g; };
  const pop = (tl, el, t, d) => tl.fromTo(el, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: d || 0.4, ease: 'back.out(2)' }, t);
  const burst = (tl, sp, t) => sp.forEach((s, i) => tl.fromTo(s, { scale: 0, opacity: 1, rotation: 0 }, { scale: 1, opacity: 0, rotation: 90, duration: 0.7, ease: 'power2.out' }, t + i * 0.08));
  const keycap = (p, x, y, w, label) => { const g = G(p, x, y); S('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: 6, fill: '#fff', stroke: '#9aa5bd', 'stroke-width': 1.5 }, g); S('rect', { x: -w / 2, y: 6, width: w, height: 5, rx: 2.5, fill: '#dfe5f2' }, g); T(g, 0, 4, label, 11, INK, 800, 'middle'); return g; };

  /* 1 建立沙盒資料夾 */
  function s1(svg) {
    bg(svg, 'g1', '#E3EEFF', '#C9DCFA');
    [[26, 24], [26, 66], [26, 108]].forEach(p => S('rect', { x: p[0] - 12, y: p[1] - 12, width: 24, height: 24, rx: 6, fill: '#fff', opacity: 0.55 }, svg));
    const f = G(svg, 135, 66); folder(f, '#F5B942', '#FFC94D'); const lab = G(svg, 135, 108); T(lab, 0, 0, '沙盒', 15, INK, 800, 'middle');
    const sub = G(svg, 135, 66), sf = folder(sub, '#F8CC6B', '#FBD983'); gsap.set(sf, { scale: 0.55 });
    const slab = T(sub, 0, 30, '練習一', 10, '#55607a', 700, 'middle');
    const arr = S('path', { d: 'M180 74 C198 74 200 96 214 96', fill: 'none', stroke: OR, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-dasharray': 4 }, svg);
    const c = cursor(svg), r = rip(svg), sp = [sparkle(svg, 104, 40), sparkle(svg, 168, 38, OR)];
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1 });
    tl.set(c, { x: 232, y: 140, opacity: 1 }).set([f, lab, sub], { opacity: 0 }).set(arr, { opacity: 0 });
    tl.to(c, { x: 130, y: 70, duration: 0.8, ease: 'power2.inOut' }, 0.2);
    click(tl, c, r, 130, 70, 1.05);
    tl.fromTo(f, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }, 1.15);
    tl.fromTo(lab, { opacity: 0, y: 100 }, { opacity: 1, y: 108, duration: 0.35 }, 1.5);
    burst(tl, sp, 1.2);
    tl.to(sub, { opacity: 1, x: 225, y: 100, duration: 0.5, ease: 'power2.out' }, 2.2).to(arr, { opacity: 1, duration: 0.3 }, 2.5);
    tl.to(c, { x: 236, y: 140, duration: 0.6 }, 2.2).to({}, { duration: 1.2 });
    return tl;
  }
  /* 2 打開 Codex 或 Claude Code */
  function s2(svg) {
    bg(svg, 'g2', '#E9F1FF', '#D3E1FB');
    const mkApp = (x, col, glyph, name) => { const g = G(svg, x, 62); S('rect', { x: -27, y: -27, width: 54, height: 54, rx: 14, fill: col }, g); T(g, 0, 7, glyph, 20, '#fff', 800, 'middle'); T(g, 0, 46, name, 11, INK, 800, 'middle'); return g; };
    const a1 = mkApp(80, '#0F4C5C', '</>', 'Codex'), a2 = mkApp(180, '#D9743A', '>_', 'Claude Code');
    const win = G(svg, 130, 90); S('rect', { x: -104, y: -58, width: 208, height: 116, rx: 12, fill: '#fff', stroke: '#c9d3ea', 'stroke-width': 2 }, win); S('rect', { x: -104, y: -58, width: 208, height: 24, rx: 12, fill: '#EEF1F7' }, win);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((cc, i) => S('circle', { cx: -90 + i * 12, cy: -46, r: 3.5, fill: cc }, win));
    const t1 = T(win, 0, -42, 'Codex', 11, '#55607a', 800, 'middle'), t2 = T(win, 0, -42, 'Claude Code', 11, '#55607a', 800, 'middle');
    S('rect', { x: -90, y: 22, width: 180, height: 22, rx: 11, fill: '#fff', stroke: '#c9d3ea', 'stroke-width': 1.5 }, win); T(win, -80, 37, '你想做什麼？', 11, '#a6aec0', 700);
    T(win, -90, -12, '準備好了，請貼上提示詞', 11, INK, 800); S('rect', { x: -90, y: -2, width: 120, height: 5, rx: 2.5, fill: '#e3e8f3' }, win);
    const c = cursor(svg), r = rip(svg);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 });
    tl.set(c, { x: 230, y: 140, opacity: 1 }).set(win, { opacity: 0, scale: 0.2 });
    [[a2, 180, t1, t2, 'claude'], [a1, 80, t2, t1, 'codex']].forEach(([ap, x, hide, show], i) => {
      const t0 = i * 3.2;
      tl.set(hide, { opacity: 0 }, t0).set(show, { opacity: 1 }, t0);
      tl.to(c, { x: x - 6, y: 58, duration: 0.7, ease: 'power2.inOut' }, t0 + 0.2);
      click(tl, c, r, x - 6, 58, t0 + 0.95);
      tl.to(ap, { scale: 0.88, duration: 0.1, yoyo: true, repeat: 1 }, t0 + 0.95);
      tl.fromTo(win, { opacity: 0, scale: 0.2, x, y: 62 }, { opacity: 1, scale: 1, x: 130, y: 90, duration: 0.5, ease: 'back.out(1.4)' }, t0 + 1.1);
      tl.to(win, { opacity: 0, scale: 0.9, duration: 0.3 }, t0 + 2.9);
    });
    return tl;
  }
  /* 3 挑練習、改文字 */
  function s3(svg) {
    bg(svg, 'g3', '#F4F7FC', '#E3EBF8');
    const cards = [0, 1, 2].map(i => { const g = G(svg, 30, 22 + i * 44); S('rect', { width: 62, height: 38, rx: 7, fill: '#fff', stroke: '#c9d3ea', 'stroke-width': 1.5 }, g); S('rect', { x: 5, y: 5, width: 52, height: 17, rx: 4, fill: ['#2F86E8', '#B65AD6', '#2F9E6B'][i], opacity: 0.8 }, g); S('rect', { x: 5, y: 27, width: 34, height: 4, rx: 2, fill: '#c9d3ea' }, g); return g; });
    const sel = S('rect', { x: 28, y: 64, width: 66, height: 42, rx: 9, fill: 'none', stroke: OR, 'stroke-width': 3, opacity: 0 }, svg);
    S('rect', { x: 104, y: 22, width: 62, height: 126, rx: 8, fill: '#fff', stroke: '#c9d3ea', 'stroke-width': 1.5 }, svg);
    const f1 = S('rect', { x: 110, y: 34, width: 50, height: 6, rx: 3, fill: '#9aa5bd' }, svg), in1 = S('rect', { x: 110, y: 44, width: 50, height: 16, rx: 4, fill: '#fff', stroke: '#c9d3ea' }, svg), tx1 = S('rect', { x: 113, y: 50, width: 0, height: 5, rx: 2.5, fill: BL }, svg);
    S('rect', { x: 110, y: 70, width: 50, height: 6, rx: 3, fill: '#9aa5bd' }, svg); S('rect', { x: 110, y: 80, width: 50, height: 16, rx: 4, fill: '#fff', stroke: '#c9d3ea' }, svg); const tx2 = S('rect', { x: 113, y: 86, width: 0, height: 5, rx: 2.5, fill: BL }, svg);
    S('rect', { x: 110, y: 106, width: 18, height: 14, rx: 4, fill: '#0B2E78' }, svg); S('rect', { x: 132, y: 106, width: 18, height: 14, rx: 4, fill: OR }, svg);
    S('rect', { x: 174, y: 22, width: 56, height: 126, rx: 8, fill: '#10172b' }, svg);
    const prev = G(svg, 202, 70), pc = S('circle', { r: 14, fill: OR }, prev), pb = S('rect', { x: -20, y: 22, width: 40, height: 6, rx: 3, fill: '#fff' }, prev);
    const c = cursor(svg), r = rip(svg);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8 });
    tl.set(c, { x: 232, y: 140, opacity: 1 }).set(sel, { opacity: 0 }).set([tx1, tx2], { attr: { width: 0 } }).set(prev, { opacity: 0, scale: 0.3 });
    tl.to(c, { x: 60, y: 82, duration: 0.8, ease: 'power2.inOut' }, 0.2); click(tl, c, r, 60, 82, 1.05);
    tl.to(sel, { opacity: 1, duration: 0.15 }, 1.1);
    tl.to(c, { x: 128, y: 56, duration: 0.6, ease: 'power2.inOut' }, 1.5); click(tl, c, r, 128, 56, 2.15);
    tl.to(tx1, { attr: { width: 38 }, duration: 0.8, ease: 'steps(8)' }, 2.25);
    tl.to(c, { x: 128, y: 92, duration: 0.4 }, 3.1); click(tl, c, r, 128, 92, 3.5);
    tl.to(tx2, { attr: { width: 30 }, duration: 0.7, ease: 'steps(6)' }, 3.6);
    tl.to(prev, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, 4.3).to(c, { x: 236, y: 140, duration: 0.6 }, 4.3).to({}, { duration: 1 });
    return tl;
  }
  /* 4 複製提示詞 */
  function s4(svg) {
    bg(svg, 'g4', '#FFF4E6', '#FFE2C2');
    const tool = G(svg, 130, 40); [[-80, 'Claude Code', true, 92], [18, 'Codex', false, 62]].forEach(([x, n, on, w]) => { S('rect', { x, y: -13, width: w, height: 26, rx: 8, fill: on ? BL : '#fff', stroke: '#c9d3ea', 'stroke-width': 1.5 }, tool); T(tool, x + w / 2, 5, n, 11, on ? '#fff' : '#55607a', 800, 'middle'); });
    const btn = G(svg, 130, 96), br = S('rect', { x: -78, y: -23, width: 156, height: 46, rx: 14, fill: OR }, btn), b1 = T(btn, 0, 6, '複製提示詞', 17, '#fff', 800, 'middle'), b2 = T(btn, 0, 6, '已複製 ✓', 17, '#fff', 800, 'middle');
    const clip = G(svg, 130, 96); S('rect', { x: -12, y: -15, width: 24, height: 30, rx: 5, fill: '#fff', stroke: BL, 'stroke-width': 2.5 }, clip); S('rect', { x: -6, y: -19, width: 12, height: 8, rx: 3, fill: BL }, clip); [-4, 3, 10].forEach(y => S('line', { x1: -6, y1: y, x2: 6, y2: y, stroke: '#9aa5bd', 'stroke-width': 2, 'stroke-linecap': 'round' }, clip));
    const sp = [sparkle(svg, 70, 70), sparkle(svg, 196, 66, BL2), sparkle(svg, 168, 130)];
    const c = cursor(svg), r = rip(svg);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8 });
    tl.set(c, { x: 232, y: 142, opacity: 1 }).set(b2, { opacity: 0 }).set(br, { fill: OR }).set(clip, { opacity: 0 }).set(btn, { scale: 1 });
    tl.to(c, { x: 136, y: 100, duration: 0.8, ease: 'power2.inOut' }, 0.2); click(tl, c, r, 136, 100, 1.05);
    tl.to(btn, { scale: 0.94, duration: 0.08, yoyo: true, repeat: 1 }, 1.05);
    tl.set(b1, { opacity: 0 }, 1.15).set(b2, { opacity: 1 }, 1.15).to(br, { fill: '#2F9E6B', duration: 0.2 }, 1.15);
    tl.fromTo(clip, { opacity: 1, y: 96, scale: 0.8 }, { opacity: 0, y: 30, scale: 1.1, duration: 1, ease: 'power2.out' }, 1.2);
    burst(tl, sp, 1.2); tl.to(c, { x: 236, y: 142, duration: 0.6 }, 2.3).to({}, { duration: 1.3 });
    return tl;
  }
  /* 5 貼到對話框、按 Enter */
  function s5(svg) {
    bg(svg, 'g5', '#E9F1FF', '#D3E1FB');
    const win = G(svg, 20, 14); S('rect', { width: 220, height: 132, rx: 12, fill: '#fff', stroke: '#c9d3ea', 'stroke-width': 2 }, win); S('rect', { width: 220, height: 22, rx: 12, fill: '#EEF1F7' }, win);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((cc, i) => S('circle', { cx: 14 + i * 12, cy: 11, r: 3.5, fill: cc }, win));
    const lines = [0, 1, 2, 3].map(i => S('rect', { x: 18, y: 36 + i * 13, width: [150, 170, 120, 90][i], height: 7, rx: 3.5, fill: '#c9d3ea', opacity: 0 }, win));
    const input = S('rect', { x: 14, y: 96, width: 160, height: 26, rx: 13, fill: '#fff', stroke: BL2, 'stroke-width': 2 }, win); const ph = T(win, 26, 113, '輸入訊息…', 11, '#a6aec0', 700);
    const send = G(win, 194, 109); S('circle', { r: 13, fill: OR }, send); S('path', { d: 'M-5 0 H5 M1 -5 L6 0 L1 5', fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, send);
    const k1 = keycap(svg, 92, 82, 56, 'Ctrl + V'), k2 = keycap(svg, 188, 82, 44, 'Enter');
    const bub = G(svg, 150, 62); S('rect', { x: -70, y: -14, width: 140, height: 28, rx: 14, fill: OR }, bub); S('rect', { x: -56, y: -3, width: 84, height: 6, rx: 3, fill: '#fff' }, bub);
    const c = cursor(svg), r = rip(svg);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8 });
    tl.set(c, { x: 232, y: 142, opacity: 1 }).set(lines, { opacity: 0 }).set([k1, k2], { opacity: 0, scale: 0.6 }).set(bub, { opacity: 0 }).set(ph, { opacity: 1 });
    tl.to(c, { x: 80, y: 124, duration: 0.8, ease: 'power2.inOut' }, 0.2); click(tl, c, r, 80, 124, 1.05);
    tl.to(ph, { opacity: 0, duration: 0.1 }, 1.1); pop(tl, k1, 1.3, 0.3);
    lines.forEach((l, i) => tl.fromTo(l, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, transformOrigin: '0 50%', duration: 0.3 }, 1.7 + i * 0.12));
    tl.to(k1, { opacity: 0, duration: 0.2 }, 2.4); pop(tl, k2, 2.6, 0.3);
    tl.to(send, { scale: 1.25, duration: 0.15, yoyo: true, repeat: 1 }, 3.0).to(k2, { y: 84, duration: 0.08, yoyo: true, repeat: 1 }, 3.0);
    tl.to(lines, { opacity: 0, duration: 0.2 }, 3.3).to(k2, { opacity: 0, duration: 0.2 }, 3.3);
    tl.fromTo(bub, { opacity: 0, y: 90, scale: 0.6 }, { opacity: 1, y: 52, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }, 3.3);
    tl.to(c, { x: 236, y: 142, duration: 0.6 }, 3.3).to({}, { duration: 1.2 });
    return tl;
  }
  /* 6 AI 自己動手做 */
  function s6(svg) {
    bg(svg, 'g6', '#10172B', '#1B2A52');
    S('rect', { x: 16, y: 14, width: 228, height: 132, rx: 12, fill: '#0B1226', stroke: '#2a3550', 'stroke-width': 2 }, svg);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((cc, i) => S('circle', { cx: 30 + i * 12, cy: 26, r: 3.5, fill: cc }, svg));
    const rows = ['建立專案子資料夾', '寫入動畫程式', '逐格渲染畫面', '合成影片與音效'].map((txt, i) => { const g = G(svg, 30, 52 + i * 21); const ok = T(g, 0, 0, '✓', 13, '#4fe08a', 800), run = T(g, 0, 0, '…', 13, OR, 800); T(g, 18, 0, txt, 12, '#dbe5ff', 700); return { g, ok, run }; });
    const bar = S('rect', { x: 30, y: 134, width: 200, height: 6, rx: 3, fill: '#22325F' }, svg), fill = S('rect', { x: 30, y: 134, width: 0, height: 6, rx: 3, fill: OR }, svg);
    const spin = G(svg, 218, 40), arc = S('circle', { r: 8, fill: 'none', stroke: OR, 'stroke-width': 3, 'stroke-dasharray': '16 40', 'stroke-linecap': 'round' }, spin);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1 });
    tl.set(rows.map(r => r.g), { opacity: 0 }).set(rows.map(r => r.ok), { opacity: 0 }).set(rows.map(r => r.run), { opacity: 1 }).set(fill, { attr: { width: 0 } });
    tl.to(arc, { rotation: 1440, svgOrigin: '218 40', duration: 5, ease: 'none' }, 0);
    rows.forEach((r, i) => { const t = 0.4 + i * 1.1; tl.to(r.g, { opacity: 1, x: 30, duration: 0.25 }, t).set(r.run, { opacity: 0 }, t + 0.8).set(r.ok, { opacity: 1 }, t + 0.8).to(fill, { attr: { width: 50 * (i + 1) }, duration: 0.8, ease: 'power1.out' }, t); });
    tl.to({}, { duration: 1 });
    return tl;
  }
  /* 7 取得成品 */
  function s7(svg) {
    bg(svg, 'g7', '#E9F8EF', '#CFEFDC');
    const f = G(svg, 62, 84); folder(f, '#F5B942', '#FFC94D'); T(G(svg, 62, 124), 0, 0, '沙盒', 13, INK, 800, 'middle');
    const arr = S('path', { d: 'M104 80 H128', fill: 'none', stroke: OR, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': 5 }, svg);
    const file = G(svg, 190, 78); S('rect', { x: -52, y: -42, width: 104, height: 84, rx: 12, fill: '#10172b', stroke: '#fff', 'stroke-width': 2.5 }, file); const pl = S('path', { d: 'M-10 -16 L16 0 L-10 16 Z', fill: '#fff' }, file);
    const badge = G(file, 28, -42); S('rect', { x: -22, y: -10, width: 44, height: 20, rx: 10, fill: OR }, badge); T(badge, 0, 5, 'MP4', 12, '#fff', 800, 'middle');
    const name = T(G(svg, 190, 138), 0, 0, '成品.mp4', 11, '#2a6b47', 800, 'middle');
    const sp = [sparkle(svg, 140, 30), sparkle(svg, 240, 40, BL2), sparkle(svg, 150, 130, OR), sparkle(svg, 236, 124)];
    const c = cursor(svg), r = rip(svg);
    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1 });
    tl.set(c, { x: 232, y: 142, opacity: 1 }).set(file, { opacity: 0 }).set(arr, { opacity: 0 }).set(name, { opacity: 0 });
    tl.to(c, { x: 60, y: 84, duration: 0.8, ease: 'power2.inOut' }, 0.2); click(tl, c, r, 60, 84, 1.05); click(tl, c, r, 60, 84, 1.3);
    tl.to(f, { scale: 1.12, duration: 0.15, yoyo: true, repeat: 1 }, 1.3).to(arr, { opacity: 1, duration: 0.2 }, 1.5);
    tl.fromTo(file, { opacity: 0, scale: 0.4, x: 100 }, { opacity: 1, scale: 1, x: 190, duration: 0.55, ease: 'back.out(1.6)' }, 1.55).to(name, { opacity: 1, duration: 0.3 }, 2.0);
    burst(tl, sp, 2.0); tl.to(pl, { scale: 1.25, svgOrigin: '190 78', duration: 0.25, yoyo: true, repeat: 3 }, 2.1);
    tl.to(c, { x: 150, y: 120, duration: 0.7 }, 2.3).to({}, { duration: 1.6 });
    return tl;
  }

  const STEPS = [
    { t: '建立「沙盒」資料夾', d: '在桌面新增一個資料夾，取名「沙盒」。AI 做的東西都會放在這裡，不會弄亂你的其他檔案。', f: s1 },
    { t: '開啟 Codex 或 Claude Code', d: '在電腦桌面點兩下 Codex 或 Claude Code 的圖示（二選一，用你有帳號的那個），並在「沙盒」資料夾裡開啟。', f: s2 },
    { t: '挑練習，改成你要的內容', d: '下方左邊選一個練習，中間改文字，右邊先預覽動畫。', f: s3 },
    { t: '複製提示詞', d: '選好你用的工具，按橘色大按鈕，整段提示詞就複製好了。', f: s4 },
    { t: '貼上並送出', d: '回到 AI 的對話框，按 Ctrl + V 貼上，再按 Enter 送出。', f: s5 },
    { t: 'AI 自己動手做', d: '它會開新資料夾、寫程式、渲染影片；遇到不確定的地方，會停下來問你。', f: s6 },
    { t: '到沙盒取成品', d: '在子資料夾裡找到 MP4（透明背景則是 MOV），直接放進剪輯軟體使用。', f: s7 },
  ];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = innerWidth <= 1000;
  STEPS.forEach((st, i) => {
    const li = document.createElement('li'); li.className = 'gstep';
    const hasFlow = i < STEPS.length - 1 && (narrow || i % 4 !== 3);
    li.innerHTML = `<div class="gcard"><div class="gnum">${i + 1}</div><div class="gsvg"></div><div class="gtxt"><h3>${st.t}</h3><p>${st.d}</p></div></div>${hasFlow ? '<div class="gflow" aria-hidden="true"></div>' : ''}`;
    host.appendChild(li);
    const svg = S('svg', { viewBox: '0 0 260 160', preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': st.t }, li.querySelector('.gsvg'));
    const tl = st.f(svg); (window.__gtl = window.__gtl || []).push(tl);
    if (reduce) tl.pause(Math.min(tl.duration() - 0.5, 3)); else {
      new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.25 }).observe(li);
    }
    const fl = li.querySelector('.gflow');
    if (fl) {
      const sv = S('svg', { viewBox: '0 0 44 24', width: 44, height: 24 }, fl);
      const line = S('line', { x1: 2, y1: 12, x2: 34, y2: 12, stroke: BL2, 'stroke-width': 3, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, sv);
      S('path', { d: 'M30 5 L40 12 L30 19', fill: 'none', stroke: BL2, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
      const dot = S('circle', { cx: 2, cy: 12, r: 3.8, fill: OR }, sv);
      if (!reduce) {
        gsap.to(line, { strokeDashoffset: -24, duration: 1, ease: 'none', repeat: -1 });
        gsap.fromTo(dot, { attr: { cx: 2 }, opacity: 0 }, { attr: { cx: 34 }, opacity: 1, duration: 1.1, ease: 'power1.in', repeat: -1, repeatDelay: 0.3 });
      }
    }
  });
  /* 第 8 格：素材替換說明 */
  const note = document.querySelector('.gnote');
  if (note) { const li = document.createElement('li'); li.className = 'gstep gnote-li'; li.appendChild(note); host.appendChild(li); }

  /* 第 4 → 第 5 張：換行的轉折連接線（桌機 4 欄版才有） */
  let join = null, joinTl = null;
  function drawJoin() {
    if (join) { join.remove(); join = null; } if (joinTl) { joinTl.kill(); joinTl = null; }
    if (innerWidth <= 1000) return;
    const li4 = host.children[3], li5 = host.children[4]; if (!li4 || !li5) return;
    /* 用版面位置（offset）計算，不受卡片進場動畫的位移影響 */
    const x1 = li4.offsetLeft + li4.offsetWidth / 2, y1 = li4.offsetTop + li4.offsetHeight, x2 = li5.offsetLeft + li5.offsetWidth / 2, y2 = li5.offsetTop, ym = (y1 + y2) / 2;
    join = S('svg', { class: 'gjoin', 'aria-hidden': 'true' }, host);
    const d = `M${x1} ${y1} V${ym - 8} Q${x1} ${ym} ${x1 - 8} ${ym} H${x2 + 8} Q${x2} ${ym} ${x2} ${ym + 8} V${y2 - 12}`;
    const path = S('path', { d, fill: 'none', stroke: BL2, 'stroke-width': 3, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, join);
    S('path', { d: `M${x2 - 7} ${y2 - 13} L${x2} ${y2 - 2} L${x2 + 7} ${y2 - 13}`, fill: 'none', stroke: BL2, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, join);
    const dot = S('circle', { r: 4.2, fill: OR }, join), L = path.getTotalLength();
    if (!reduce) {
      joinTl = gsap.timeline({ repeat: -1 });
      joinTl.to(path, { strokeDashoffset: -24, duration: 1, ease: 'none' }, 0);
      const o = { p: 0 }; joinTl.fromTo(o, { p: 0 }, { p: 1, duration: 1.8, ease: 'power1.inOut', onUpdate() { const pt = path.getPointAtLength(L * o.p); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); } }, 0);
    }
  }
  drawJoin(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawJoin, 150); });
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(drawJoin, 100); }).observe(host);
  /* 卡片進場 */
  if (!reduce) gsap.from('.gcard', { y: 24, opacity: 0, duration: 0.55, stagger: 0.1, ease: 'power2.out', delay: 0.2 });
})();
