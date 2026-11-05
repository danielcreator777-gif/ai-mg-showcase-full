/* 應用小練習：動態背景特效 × 動態歌詞（PixiJS 背景 + GSAP 歌詞）。
   背景全用「時間 t 的函式」計算，歌詞用 GSAP timeline，所以可以逐格渲染。 */
(function () {
  const { D, h, s, lines, rgba, FONT, mkTl, pixiDemo, rng } = window.__PD;

  /* ---------- 七種背景特效（PixiJS 8） ---------- */
  const FX = {
    stars(app, v, W, H) {
      const r = rng(11), g = new PIXI.Container(); app.stage.addChild(g); const ps = [];
      const N = Math.max(20, Math.min(400, parseInt(v.count, 10) || 150)); for (let i = 0; i < N; i++) { const gg = new PIXI.Graphics().circle(0, 0, 1.2 + r() * 3).fill({ color: v.tc }); gg.x = r() * W; gg.y = r() * H; g.addChild(gg); ps.push({ gg, f: 0.6 + r() * 2.4, ph: r() * 6.28 }); }
      return t => ps.forEach(p => { p.gg.alpha = 0.12 + 0.88 * Math.abs(Math.sin(t * p.f + p.ph)); });
    },
    blobs(app, v, W, H) {
      const per = Math.max(2, v.dur), layer = new PIXI.Container(); app.stage.addChild(layer);
      const blobs = [v.ac, v.c2, '#FFFFFF', v.c1, v.ac].map((c, i) => { const g = new PIXI.Graphics().circle(0, 0, H * (0.3 + (i % 3) * 0.06)).fill({ color: c, alpha: i === 2 ? 0.2 : 0.45 }); layer.addChild(g); return g; });
      layer.filters = [new PIXI.BlurFilter({ strength: 90, quality: 3 })];
      return t => blobs.forEach((g, i) => { const w = Math.PI * 2 * 2 / per, ph = i * 1.7; g.x = W * (0.5 + 0.38 * Math.sin(t * w + ph)); g.y = H * (0.5 + 0.34 * Math.cos(t * w * (1 + (i % 2) * 0.5) + ph * 1.3)); });
    },
    bokeh(app, v, W, H) {
      const r = rng(5), layer = new PIXI.Container(); app.stage.addChild(layer); const ps = [];
      for (let i = 0; i < 30; i++) { const rad = H * (0.025 + r() * 0.07), g = new PIXI.Graphics().circle(0, 0, rad).fill({ color: i % 3 === 0 ? v.ac : v.tc, alpha: 0.1 + r() * 0.16 }); layer.addChild(g); ps.push({ g, x: r() * W, y: r() * (H + 240), sp: 20 + r() * 50, ph: r() * 6.28, rad }); }
      layer.filters = [new PIXI.BlurFilter({ strength: 5, quality: 2 })];
      return t => ps.forEach(p => { const span = H + 240; p.g.x = p.x + Math.sin(t * 0.5 + p.ph) * 30; p.g.y = H + 120 - (((t * p.sp + p.y) % span) + span) % span; });
    },
    waves(app, v, W, H) {
      const gs = [0, 1, 2].map(() => { const g = new PIXI.Graphics(); app.stage.addChild(g); return g; });
      const cols = [v.ac, v.c2, v.tc], base = [0.68, 0.75, 0.82], amp = [0.05, 0.04, 0.03], al = [0.28, 0.22, 0.16];
      return t => gs.forEach((g, i) => { const pts = [0, H]; for (let x = 0; x <= W + 20; x += 20) pts.push(x, H * base[i] + Math.sin(x * (0.004 + i * 0.0013) + t * (0.9 + i * 0.4) + i) * H * amp[i]); pts.push(W, H); g.clear(); g.poly(pts).fill({ color: cols[i], alpha: al[i] }); });
    },
    rays(app, v, W, H) {
      const c = new PIXI.Container(); c.x = W / 2; c.y = -H * 0.1; app.stage.addChild(c); const rs = [];
      for (let i = 0; i < 8; i++) { const len = H * 1.6, wd = len * 0.08, g = new PIXI.Graphics().poly([0, 0, -wd, len, wd, len]).fill({ color: i % 2 ? v.tc : v.ac, alpha: 0.12 }); c.addChild(g); rs.push(g); }
      c.filters = [new PIXI.BlurFilter({ strength: 14, quality: 2 })];
      return t => rs.forEach((g, i) => { g.rotation = (i - 3.5) * 0.17 + Math.sin(t * 0.45 + i) * 0.1; });
    },
    ripple(app, v, W, H) {
      const gs = [0, 1, 2, 3, 4].map(() => { const g = new PIXI.Graphics(); app.stage.addChild(g); return g; }), max = Math.hypot(W, H) * 0.5;
      return t => gs.forEach((g, i) => { const ph = ((t / 5 + i / 5) % 1 + 1) % 1; g.clear(); g.circle(W / 2, H / 2, ph * max).stroke({ width: 5, color: i % 2 ? v.tc : v.ac, alpha: (1 - ph) * 0.5 }); });
    },
    fireflies(app, v, W, H) {
      const r = rng(21), halo = new PIXI.Container(), core = new PIXI.Container(); app.stage.addChild(halo, core); const ps = [];
      const N = Math.max(10, Math.min(120, parseInt(v.count, 10) || 42)); for (let i = 0; i < N; i++) { const a = new PIXI.Graphics().circle(0, 0, 16).fill({ color: v.ac, alpha: 0.3 }), b = new PIXI.Graphics().circle(0, 0, 3.2).fill({ color: '#FFFFFF' }); halo.addChild(a); core.addChild(b); ps.push({ a, b, bx: r() * W, by: r() * H, ax: 40 + r() * 120, ay: 30 + r() * 90, fx: 0.15 + r() * 0.35, fy: 0.12 + r() * 0.3, ph: r() * 6.28, fl: 0.8 + r() * 1.8 }); }
      halo.filters = [new PIXI.BlurFilter({ strength: 8, quality: 2 })];
      return t => ps.forEach(p => { const x = p.bx + Math.sin(t * p.fx + p.ph) * p.ax, y = p.by + Math.cos(t * p.fy + p.ph * 1.3) * p.ay, al = 0.15 + 0.85 * Math.pow(Math.sin(t * p.fl + p.ph), 2); p.a.x = p.b.x = x; p.a.y = p.b.y = y; p.a.alpha = p.b.alpha = al; });
    }
  };

  /* ---------- 歌詞共用 ---------- */
  window.__PD.FX = FX;
  const shadow = 'text-shadow:0 4px 24px rgba(0,0,0,.35)';
  const ls1 = v => { const a = lines(v.lyrics).slice(0, 8); return a.length ? a : [' ']; };
  function base(root, v, W, H, arr) {
    const n = arr.length, mx = Math.max(...arr.map(x => [...x].length), 1);
    const fs = Math.min(W * 0.062, (W * 0.72) / Math.min(mx, 15), H * 0.13);
    const slot = Math.max(1.4, (v.dur - 1.6) / n);
    const layer = h('div', `position:absolute;inset:0;font-family:${FONT};color:${v.tc}`, null, root);
    if (v.song) h('div', `position:absolute;left:0;right:0;top:${H * 0.07}px;text-align:center;font-size:${Math.min(W * 0.024, 34)}px;letter-spacing:.2em;color:${v.ac};font-weight:800`, v.song, layer);
    return { n, fs, slot, layer, t: i => 0.8 + i * slot };
  }
  const slotEl = (layer, W, H, css) => h('div', `position:absolute;left:${W * 0.08}px;right:${W * 0.08}px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.35;${css || ''}`, null, layer);
  function wrapUp(tl, v, B, K) { const pad = Math.max(0, v.dur - tl.duration()); tl.to({}, { duration: pad }); const t0 = Math.max(0, v.dur - 0.5); K.push([t0, 'out']); return Math.min(B.t(1) + 0.9, tl.duration() - 0.1); }

  /* 1 逐句淡入 */
  function fadeLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    arr.forEach((x, i) => { const e = slotEl(B.layer, W, H, `font-size:${B.fs}px;font-weight:800;letter-spacing:.08em;${shadow};opacity:0`); e.textContent = x; const t = B.t(i);
      tl.fromTo(e, { opacity: 0, y: B.fs * 0.4 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, t); K.push([t, 'pop']);
      tl.to(e, { opacity: 0, y: -B.fs * 0.3, duration: 0.5, ease: 'power1.in' }, t + B.slot - 0.5); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 2 卡拉OK 逐字變色 */
  function karaokeLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    arr.forEach((x, i) => { const e = slotEl(B.layer, W, H, `opacity:0`); const w = h('div', `position:relative;font-size:${B.fs}px;font-weight:800;letter-spacing:.08em;${shadow}`, null, e);
      h('div', `color:${v.tc};opacity:.35`, x, w); const ov = h('div', `position:absolute;left:0;top:0;right:0;color:${v.ac};clip-path:inset(0 100% 0 0)`, x, w); const t = B.t(i);
      tl.fromTo(e, { opacity: 0, y: B.fs * 0.3 }, { opacity: 1, y: 0, duration: 0.5 }, t); K.push([t, 'pop']);
      tl.to(ov, { clipPath: 'inset(0 0% 0 0)', duration: B.slot * 0.7, ease: 'none' }, t + 0.3);
      tl.to(e, { opacity: 0, duration: 0.45 }, t + B.slot - 0.45); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 3 逐字彈出 */
  function popLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    arr.forEach((x, i) => { const e = slotEl(B.layer, W, H, `font-size:${B.fs}px;font-weight:800;letter-spacing:.06em;${shadow};opacity:0`); const row = h('div', 'display:flex;flex-wrap:wrap;justify-content:center', null, e);
      const cs = [...x].map(c => h('span', 'display:inline-block;white-space:pre', c, row)); const t = B.t(i);
      tl.set(e, { opacity: 1 }, t); tl.from(cs, { y: B.fs * 0.8, scale: 0.2, opacity: 0, duration: 0.5, stagger: Math.min(0.06, (B.slot * 0.5) / cs.length), ease: 'back.out(2)' }, t); K.push([t, 'pop']);
      tl.to(e, { opacity: 0, duration: 0.4 }, t + B.slot - 0.45); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 4 滾動歌詞 */
  function scrollLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [], lh = B.fs * 1.9;
    const list = h('div', `position:absolute;left:${W * 0.08}px;right:${W * 0.08}px;top:${H / 2 - lh / 2}px;text-align:center`, null, B.layer);
    const els = arr.map(x => h('div', `height:${lh}px;line-height:${lh}px;font-size:${B.fs}px;font-weight:800;letter-spacing:.06em;opacity:.3;${shadow}`, x, list));
    tl.from(list, { opacity: 0, duration: 0.5 }, 0.2);
    arr.forEach((x, i) => { const t = B.t(i);
      tl.to(list, { y: -i * lh, duration: 0.6, ease: 'power2.inOut' }, t); K.push([t, 'whoosh']);
      tl.to(els[i], { opacity: 1, scale: 1.1, color: v.ac, duration: 0.5 }, t + 0.1);
      if (i < arr.length - 1) tl.to(els[i], { opacity: 0.3, scale: 1, color: v.tc, duration: 0.5 }, t + B.slot - 0.1); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 5 大字撞入（光束） */
  function slamLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    arr.forEach((x, i) => { const e = slotEl(B.layer, W, H, 'opacity:0'); const w = h('div', `position:relative;padding:${B.fs * 0.12}px ${B.fs * 0.5}px;font-size:${B.fs * 1.1}px;font-weight:800;letter-spacing:.06em;color:#fff`, null, e);
      const bar = h('div', `position:absolute;inset:0;background:${v.ac};border-radius:${B.fs * 0.15}px;transform-origin:left center;z-index:0;box-shadow:0 10px 40px rgba(0,0,0,.3)`, null, w); const tx = h('span', 'position:relative;z-index:1;display:inline-block', x, w); const t = B.t(i);
      tl.set(e, { opacity: 1 }, t); tl.from(bar, { scaleX: 0, duration: 0.35, ease: 'power4.out' }, t); tl.from(tx, { scale: 1.5, opacity: 0, duration: 0.4, ease: 'power4.out' }, t + 0.05); K.push([t, 'whoosh']);
      tl.to(e, { x: -W * 0.08, opacity: 0, duration: 0.4, ease: 'power2.in' }, t + B.slot - 0.45); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 6 模糊淡入 */
  function blurLyric(root, v, W, H) {
    const arr = ls1(v), B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    arr.forEach((x, i) => { const e = slotEl(B.layer, W, H, `font-size:${B.fs}px;font-weight:800;letter-spacing:.08em;${shadow};opacity:0`); const row = h('div', 'display:flex;flex-wrap:wrap;justify-content:center', null, e);
      const cs = [...x].map(c => h('span', 'display:inline-block;white-space:pre', c, row)); const t = B.t(i);
      tl.set(e, { opacity: 1 }, t); tl.fromTo(cs, { opacity: 0, filter: 'blur(18px)', y: 12 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.8, stagger: Math.min(0.07, (B.slot * 0.45) / cs.length), ease: 'power2.out' }, t); K.push([t, 'pop']);
      tl.to(cs, { opacity: 0, filter: 'blur(14px)', duration: 0.5, stagger: 0.02 }, t + B.slot - 0.6); });
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }
  /* 7 雙語歌詞 */
  function dualLyric(root, v, W, H) {
    const zh = lines(v.zh).slice(0, 8), en = lines(v.en).slice(0, 8), n = Math.max(zh.length, en.length, 1), arr = Array.from({ length: n }, (_, i) => zh[i] || '');
    const B = base(root, v, W, H, arr), tl = mkTl(), K = [];
    for (let i = 0; i < n; i++) { const e = slotEl(B.layer, W, H, 'opacity:0'); h('div', `font-size:${B.fs}px;font-weight:800;letter-spacing:.08em;${shadow}`, zh[i] || '', e);
      const ln = h('div', `width:${W * 0.1}px;height:${Math.max(4, B.fs * 0.07)}px;border-radius:99px;background:${v.ac};margin:${B.fs * 0.3}px 0;transform-origin:center`, null, e);
      const ee = h('div', `font-size:${Math.min(B.fs * 0.5, W * 0.03)}px;opacity:.92;font-style:italic;max-width:${W * 0.8}px;${shadow}`, en[i] || '', e); const t = B.t(i);
      tl.fromTo(e, { opacity: 0, y: B.fs * 0.35 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, t); tl.from(ln, { scaleX: 0, duration: 0.4 }, t + 0.2); tl.from(ee, { opacity: 0, y: 14, duration: 0.5 }, t + 0.4); K.push([t, 'pop']);
      tl.to(e, { opacity: 0, duration: 0.45 }, t + B.slot - 0.45); }
    return { tl, poster: wrapUp(tl, v, B, K), cues: K };
  }

  const hybrid = (fx, style) => (root, v, W, H) => { const bg = pixiDemo(root, W, H, app => FX[fx](app, v, W, H), 3); const L = style(root, v, W, H); return { tl: L.tl, poster: L.poster, cues: L.cues, bg: bg.api }; };
  D.lyr_stars = hybrid('stars', fadeLyric);
  D.lyr_karaoke = hybrid('blobs', karaokeLyric);
  D.lyr_pop = hybrid('bokeh', popLyric);
  D.lyr_scroll = hybrid('waves', scrollLyric);
  D.lyr_rays = hybrid('rays', slamLyric);
  D.lyr_ripple = hybrid('ripple', blurLyric);
  D.lyr_dual = hybrid('fireflies', dualLyric);
})();
