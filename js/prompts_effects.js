/* 應用小練習：效果字（花字）10 款、動態背景再增 10 款。
   效果字用 DOM/SVG + GSAP；背景用 PixiJS（位置全由時間 t 的函式決定，可逐格渲染）。 */
(function () {
  const { D, h, s, rgba, FONT, mkTl, finish, pixiDemo, rng, FX } = window.__PD;

  /* ================= 新增 4 種背景特效 ================= */
  FX.aurora = (app, v, W, H) => {
    const c = new PIXI.Container(); app.stage.addChild(c);
    const gs = [0, 1, 2].map(() => { const g = new PIXI.Graphics(); c.addChild(g); return g; });
    c.filters = [new PIXI.BlurFilter({ strength: 26, quality: 2 })];
    const cols = [v.ac, v.c2, v.tc], al = [0.32, 0.28, 0.2];
    return t => gs.forEach((g, i) => {
      const top = [], bot = [];
      for (let x = 0; x <= W + 40; x += 40) { const y = H * (0.28 + 0.12 * i) + Math.sin(x * 0.0028 + t * (0.5 + i * 0.2) + i * 1.3) * H * 0.09; top.push(x, y); bot.push(x, y + H * (0.16 + 0.03 * i) + Math.sin(x * 0.004 + t * 0.4 + i) * H * 0.04); }
      const pts = [...top]; for (let k = bot.length - 2; k >= 0; k -= 2) pts.push(bot[k], bot[k + 1]);
      g.clear(); g.poly(pts).fill({ color: cols[i], alpha: al[i] });
    });
  };
  FX.meteors = (app, v, W, H) => {
    const r = rng(33), st = new PIXI.Graphics(), g = new PIXI.Graphics(); app.stage.addChild(st, g);
    for (let i = 0; i < 90; i++) st.circle(r() * W, r() * H * 0.85, 0.8 + r() * 1.6).fill({ color: v.tc, alpha: 0.2 + r() * 0.5 });
    const N = Math.max(4, Math.min(40, parseInt(v.count, 10) || 16)), A = Math.PI * 0.33, ca = Math.cos(A), sa = Math.sin(A);
    const ms = Array.from({ length: N }, () => ({ x0: r() * W * 1.4, y0: -H * 0.2 - r() * H * 0.5, sp: 0.9 + r() * 0.9, per: 3 + r() * 3, len: 0.12 + r() * 0.1, off: r() * 8 }));
    return t => { g.clear(); ms.forEach((m, i) => { const ph = (((t + m.off) / m.per) % 1 + 1) % 1, d = ph * H * 1.8 * m.sp, x = m.x0 - d * ca, y = m.y0 + d * sa, L = m.len * H * 1.6, al = Math.sin(Math.PI * ph); g.moveTo(x + L * ca, y - L * sa).lineTo(x, y).stroke({ width: 2.6, color: i % 3 ? v.tc : v.ac, alpha: al * 0.8, cap: 'round' }); g.circle(x, y, 3.2).fill({ color: '#FFFFFF', alpha: al }); }); };
  };
  FX.dotgrid = (app, v, W, H) => {
    const cols = Math.max(8, Math.min(60, parseInt(v.count, 10) || 30)), gap = W / cols, rows = Math.ceil(H / gap) + 1, dots = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const g = new PIXI.Graphics().circle(0, 0, gap * 0.22).fill({ color: (i + j) % 7 === 0 ? v.ac : v.tc }); g.x = (i + 0.5) * gap; g.y = (j + 0.5) * gap; app.stage.addChild(g); dots.push(g); }
    return t => dots.forEach(g => { const dist = Math.hypot(g.x - W / 2, g.y - H / 2), w = Math.sin(dist * 0.012 - t * 2.2) * 0.5 + 0.5; g.scale.set(0.25 + w * 1.1); g.alpha = 0.15 + w * 0.7; });
  };
  FX.polygon = (app, v, W, H) => {
    const g = new PIXI.Graphics(); app.stage.addChild(g); const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.52;
    return t => { g.clear(); for (let i = 0; i < 8; i++) { const r = R * (1 - i * 0.11), rot = t * (i % 2 ? -0.25 : 0.25) * (1 + i * 0.05) + i * 0.2, pts = []; for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3; pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.poly(pts).stroke({ width: 5, color: i % 2 ? v.tc : v.ac, alpha: 0.75 - i * 0.05 }); } };
  };
  const bgd = kind => (root, v, W, H) => pixiDemo(root, W, H, app => FX[kind](app, v, W, H), 3);
  [['bg_stars', 'stars'], ['bg_bokeh', 'bokeh'], ['bg_waves', 'waves'], ['bg_rays', 'rays'], ['bg_ripple', 'ripple'], ['bg_fireflies', 'fireflies'], ['bg_aurora', 'aurora'], ['bg_meteors', 'meteors'], ['bg_dotgrid', 'dotgrid'], ['bg_polygon', 'polygon']].forEach(([id, k]) => { D[id] = bgd(k); });

  /* ================= 效果字 10 款 ================= */
  function big(root, v, W, H) {
    const txt = v.text || ' ', chars = [...txt], n = chars.length;
    const fs = Math.min(W * 0.17, (W * 0.84) / Math.max(n, 1), H * 0.4);
    const box = h('div', `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:${FONT};font-weight:800;font-size:${fs}px;color:${v.tc};letter-spacing:.04em;line-height:1.2`, null, root);
    return { box, fs, txt, chars };
  }
  const spans = (par, chars, css) => chars.map(c => h('span', `display:inline-block;white-space:pre;${css || ''}`, c, par));
  const done = (tl, v, box, poster) => { finish(tl, v.dur, box); return { tl, poster: Math.min(poster, tl.duration() - 0.1) }; };

  D.fx_bounce = (root, v, W, H) => {
    const { box, fs, chars } = big(root, v, W, H), row = h('div', 'display:flex', null, box), sp = spans(row, chars); sp.forEach((e, i) => { e.style.color = i % 2 ? v.ac : v.tc; e.style.textShadow = '0 6px 18px rgba(0,0,0,.3)'; });
    const tl = mkTl(); tl.from(sp, { y: -fs * 1.8, opacity: 0, scaleY: 1.25, duration: 1, ease: 'bounce.out', stagger: 0.14 }, 0.2);
    const p = tl.duration() + 0.1; tl.to(sp, { y: -fs * 0.12, duration: 0.25, yoyo: true, repeat: 3, stagger: 0.06, ease: 'sine.inOut' }, '>0.1');
    return done(tl, v, box, p);
  };
  D.fx_neon = (root, v, W, H) => {
    const { box, fs, chars } = big(root, v, W, H), row = h('div', 'display:flex', null, box), glows = [];
    chars.forEach(c => { const w = h('span', 'position:relative;display:inline-block;white-space:pre', null, row); h('span', `color:${rgba(v.tc, 0.18)}`, c, w); glows.push(h('span', `position:absolute;left:0;top:0;color:#fff;opacity:0;text-shadow:0 0 6px ${v.tc},0 0 18px ${v.ac},0 0 40px ${v.ac},0 0 80px ${v.ac}`, c, w)); });
    const tl = mkTl();
    glows.forEach((g, i) => { const t = 0.3 + i * 0.28; tl.set(g, { opacity: 1 }, t).set(g, { opacity: 0 }, t + 0.06).set(g, { opacity: 1 }, t + 0.14).set(g, { opacity: 0.2 }, t + 0.2).set(g, { opacity: 1 }, t + 0.26); });
    const p = tl.duration() + 0.2; tl.to(glows, { opacity: 0.75, duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut' }, '>0.1');
    return done(tl, v, box, p);
  };
  D.fx_shine = (root, v, W, H) => {
    const { box, txt } = big(root, v, W, H);
    const el = h('div', `background:linear-gradient(100deg,${v.ac} 0%,${v.tc} 32%,#FFFFFF 50%,${v.tc} 68%,${v.ac} 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 14px rgba(0,0,0,.3))`, txt, box);
    const tl = mkTl(); tl.from(el, { opacity: 0, scale: 0.85, duration: 0.6, ease: 'back.out(1.6)' }, 0.1);
    tl.fromTo(el, { backgroundPosition: '100% 50%' }, { backgroundPosition: '0% 50%', duration: 2, ease: 'power1.inOut' }, 0.4);
    const p = 1.6; tl.fromTo(el, { backgroundPosition: '100% 50%' }, { backgroundPosition: '0% 50%', duration: 2, ease: 'power1.inOut' }, 3.2);
    return done(tl, v, box, p);
  };
  D.fx_extrude = (root, v, W, H) => {
    const { box, fs, txt } = big(root, v, W, H), el = h('div', 'transform-origin:50% 60%', txt, box), D0 = Math.min(22, fs * 0.14), o = { d: 0 };
    const shade = () => { const k = Math.round(o.d), a = []; for (let i = 1; i <= k; i++) a.push(`${i}px ${i}px 0 ${v.ac}`); a.push(`${k + 6}px ${k + 10}px 24px rgba(0,0,0,.35)`); el.style.textShadow = a.join(','); }; shade();
    const tl = mkTl(); tl.from(el, { scale: 0.5, opacity: 0, rotation: -6, duration: 0.7, ease: 'back.out(1.8)' }, 0.1);
    tl.to(o, { d: D0, duration: 0.9, ease: 'power2.out', onUpdate: shade }, 0.5);
    const p = tl.duration() + 0.2; tl.to(el, { rotation: 2, scale: 1.04, duration: 0.8, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '>0.2');
    return done(tl, v, box, p);
  };
  D.fx_stroke = (root, v, W, H) => {
    const txt = v.text || ' ', n = [...txt].length, fs = Math.min(W * 0.17, (W * 0.84) / Math.max(n, 1), H * 0.4);
    const sv = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'position:absolute;left:0;top:0' }, root);
    const t = s('text', { x: W / 2, y: H / 2 + fs * 0.34, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 800, 'font-family': FONT, fill: v.tc, 'fill-opacity': 0, stroke: v.ac, 'stroke-width': Math.max(3, fs * 0.035), 'stroke-linejoin': 'round', 'stroke-dasharray': 1600, 'stroke-dashoffset': 1600, 'letter-spacing': fs * 0.04 }, sv); t.textContent = txt;
    const tl = mkTl(); tl.to(t, { strokeDashoffset: 0, duration: 2.2, ease: 'power1.inOut' }, 0.2).to(t, { attr: { 'fill-opacity': 1 }, duration: 0.7 }, 2.1).to(t, { attr: { 'stroke-opacity': 0.35 }, duration: 0.4 }, 2.3);
    const p = tl.duration() + 0.1; return done(tl, v, sv, p);
  };
  D.fx_flip = (root, v, W, H) => {
    const { box, fs, chars } = big(root, v, W, H), row = h('div', 'display:flex;perspective:800px', null, box), sp = spans(row, chars, 'backface-visibility:hidden;text-shadow:0 6px 18px rgba(0,0,0,.3)');
    sp.forEach((e, i) => { e.style.color = i % 2 ? v.ac : v.tc; });
    const tl = mkTl(); tl.from(sp, { rotationX: -100, opacity: 0, y: fs * 0.3, transformOrigin: '50% 100%', duration: 0.8, ease: 'back.out(1.7)', stagger: 0.13 }, 0.2);
    const p = tl.duration() + 0.1; tl.to(sp, { rotationY: 360, duration: 0.9, stagger: 0.07, ease: 'power2.inOut' }, '>0.5');
    return done(tl, v, box, p);
  };
  D.fx_assemble = (root, v, W, H) => {
    const { box, chars } = big(root, v, W, H), row = h('div', 'display:flex', null, box), sp = spans(row, chars, 'text-shadow:0 6px 18px rgba(0,0,0,.3)'), r = rng(9);
    sp.forEach((e, i) => { e.style.color = i % 2 ? v.ac : v.tc; });
    const tl = mkTl(); tl.from(sp, { x: () => (r() - 0.5) * W * 0.9, y: () => (r() - 0.5) * H * 0.9, rotation: () => (r() - 0.5) * 720, scale: () => 0.2 + r() * 2.2, opacity: 0, duration: 1.3, ease: 'power3.out', stagger: 0.08 }, 0.2);
    const p = tl.duration() + 0.1; tl.to(sp, { scale: 1.12, duration: 0.2, yoyo: true, repeat: 1, stagger: 0.05 }, '>0.1');
    return done(tl, v, box, p);
  };
  D.fx_wave = (root, v, W, H) => {
    const { box, fs, chars } = big(root, v, W, H), row = h('div', 'display:flex', null, box), sp = spans(row, chars, 'text-shadow:0 6px 18px rgba(0,0,0,.3)');
    const tl = mkTl(); tl.from(sp, { opacity: 0, y: fs * 0.5, duration: 0.5, stagger: 0.08 }, 0.2);
    const p = tl.duration() + 0.8;
    tl.to(sp, { y: -fs * 0.28, color: v.ac, duration: 0.45, yoyo: true, repeat: 7, ease: 'sine.inOut', stagger: 0.09 }, '>-0.3');
    return done(tl, v, box, p);
  };
  D.fx_split = (root, v, W, H) => {
    const { box, fs, txt } = big(root, v, W, H), w = h('div', 'position:relative;display:inline-block', null, box);
    h('div', 'opacity:0', txt, w);
    const top = h('div', 'position:absolute;left:0;top:0;clip-path:inset(0 0 50% 0);text-shadow:0 6px 18px rgba(0,0,0,.3)', txt, w), bot = h('div', `position:absolute;left:0;top:0;clip-path:inset(50% 0 0 0);color:${v.ac};text-shadow:0 6px 18px rgba(0,0,0,.3)`, txt, w);
    const line = h('i', `position:absolute;left:-6%;right:-6%;top:50%;height:${Math.max(4, fs * 0.04)}px;margin-top:-2px;background:#fff;box-shadow:0 0 18px ${v.ac};transform-origin:center;opacity:0`, null, w);
    const tl = mkTl(); tl.from(top, { x: -W * 0.6, opacity: 0, duration: 0.9, ease: 'power4.out' }, 0.2).from(bot, { x: W * 0.6, opacity: 0, duration: 0.9, ease: 'power4.out' }, 0.2);
    tl.fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.3, ease: 'power2.out' }, 1.0).to(line, { opacity: 0, duration: 0.4 }, 1.35);
    const p = tl.duration() + 0.1; tl.to(top, { y: -fs * 0.06, duration: 0.25, yoyo: true, repeat: 3 }, '>0.2').to(bot, { y: fs * 0.06, duration: 0.25, yoyo: true, repeat: 3 }, '<');
    return done(tl, v, box, p);
  };
  D.fx_glitch = (root, v, W, H) => {
    const { box, fs, txt } = big(root, v, W, H), w = h('div', 'position:relative;display:inline-block', null, box);
    const base = h('div', '', txt, w), rl = h('div', 'position:absolute;left:0;top:0;color:#FF2D55;mix-blend-mode:screen;opacity:0', txt, w), cl = h('div', 'position:absolute;left:0;top:0;color:#00E5FF;mix-blend-mode:screen;opacity:0', txt, w);
    const d = fs * 0.06, tl = mkTl();
    [0.1, 0.2, 0.3, 0.45].forEach((t, i) => tl.set(base, { opacity: i % 2 ? 0.2 : 1 }, t)); tl.set(base, { opacity: 1 }, 0.55);
    const bursts = [0.9, 1.9, 2.6, 3.6];
    bursts.forEach((t, k) => {
      tl.set([rl, cl], { opacity: 1 }, t).set(rl, { x: d * (1 + k % 2), y: -d * 0.3, clipPath: 'inset(10% 0 55% 0)' }, t).set(cl, { x: -d * (1 + k % 2), y: d * 0.3, clipPath: 'inset(55% 0 10% 0)' }, t).set(base, { x: d * 0.4 }, t);
      tl.set(rl, { x: -d * 1.5, clipPath: 'inset(40% 0 30% 0)' }, t + 0.07).set(cl, { x: d * 1.5, clipPath: 'inset(20% 0 60% 0)' }, t + 0.07).set(base, { x: -d * 0.4 }, t + 0.07);
      tl.set([rl, cl], { opacity: 0 }, t + 0.14).set(base, { x: 0 }, t + 0.14);
    });
    return done(tl, v, box, 1.0);
  };
})();
