/* 提示詞庫：示範動畫（示意用）。全部用 DOM/SVG + GSAP，背景類用 PixiJS 8。
   每個 demo：function(root, v, W, H) → { tl, poster } 或 { pixi:true, ... }
   root 是 W×H 的舞台，座標一律用「邏輯像素」，外層再縮放到容器大小。 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const h = (tag, css, txt, par) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; };
  const s = (tag, attrs, par) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (par) par.appendChild(e); return e; };
  const lines = t => String(t || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const rgba = (hex, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return `rgba(255,255,255,${a})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const PAL = ['#FF8A2B', '#2F86E8', '#2F9E6B', '#B65AD6', '#E5484D', '#F5A524'];
  const colorOf = str => { let x = 0; for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0; return PAL[x % PAL.length]; };
  const HEART = 'M12 21s-7.5-4.6-9.5-9.2C1.2 8.4 3.2 5 6.6 5c2 0 3.5 1.1 5.4 3.2C13.9 6.1 15.4 5 17.4 5c3.4 0 5.4 3.4 4.1 6.8C19.5 16.4 12 21 12 21z';
  const heartSvg = (size, fill, stroke, par) => { const sv = s('svg', { viewBox: '0 0 24 24', width: size, height: size }, par); s('path', { d: HEART, fill: fill, stroke: stroke || 'none', 'stroke-width': 1.6 }, sv); return sv; };
  const FONT = "'LINE Seed TW','Microsoft JhengHei',sans-serif";

  /* 讓時間軸長度剛好等於「長度(秒)」：進場結束後補停留，再淡出 */
  function finish(tl, dur, fadeTargets) {
    const out = 0.5;
    const hold = Math.max(0.2, dur - out - tl.duration());
    tl.to({}, { duration: hold });
    if (fadeTargets) tl.to(fadeTargets, { opacity: 0, duration: out, ease: 'power1.in' });
    return tl;
  }
  const mkTl = () => gsap.timeline({ paused: true });

  /* ---------- 手機外框 ---------- */
  function phone(root, v, W, H) {
    const dark = v.theme === '深色';
    const ph = Math.min(H * 0.9, W * 0.92 * 19.5 / 9), pw = ph * 9 / 19.5;
    const frame = v.frame !== '只有螢幕';
    const bd = frame ? pw * 0.028 : 0;
    const wrap = h('div', `position:absolute;left:${(W - pw) / 2}px;top:${(H - ph) / 2}px;width:${pw}px;height:${ph}px;border-radius:${pw * 0.13}px;background:${frame ? '#0d0f14' : 'transparent'};padding:${bd}px;box-shadow:${frame ? '0 30px 80px rgba(0,0,0,.35)' : 'none'}`, null, root);
    const clear = v.bg === '透明';
    const scr = h('div', `position:relative;width:100%;height:100%;border-radius:${pw * 0.105}px;overflow:hidden;background:${clear ? 'transparent' : (dark ? '#14171f' : '#f6f7fa')};color:${dark ? '#eef1f7' : '#1a2030'};font-family:${FONT}`, null, wrap);
    const u = (pw - 2 * bd) / 390;
    if (frame) h('div', `position:absolute;left:50%;top:${10 * u}px;width:${108 * u}px;height:${28 * u}px;margin-left:${-54 * u}px;border-radius:99px;background:#05060a;z-index:5`, null, scr);
    return { scr, u, sw: pw - 2 * bd, sh: ph - 2 * bd, dark, clear };
  }
  const avatar = (name, size, par) => {
    const a = h('div', `flex:none;width:${size}px;height:${size}px;border-radius:50%;background:${colorOf(name)};color:#fff;font-weight:800;font-size:${size * 0.46}px;display:grid;place-items:center`, [...name][0] || '?', par);
    return a;
  };

  const D = {};

  /* 1 標題字卡 */
  D.title = (root, v, W, H) => {
    const title = v.title || ' ';
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${v.tc};text-align:center;padding:0 ${W * 0.07}px;font-family:${FONT}`, null, root);
    const fs = Math.min(W * 0.08, (W * 0.86) / Math.max([...title].length, 1));
    const t = h('div', `font-weight:800;font-size:${fs}px;line-height:1.2;letter-spacing:.04em;display:flex;flex-wrap:wrap;justify-content:center`, null, box);
    const chars = [...title].map(ch => h('span', 'display:inline-block;white-space:pre', ch, t));
    const bar = h('div', `width:${W * 0.12}px;height:${Math.max(6, fs * 0.1)}px;border-radius:99px;background:${v.ac};margin:${fs * 0.35}px 0;transform-origin:left center`, null, box);
    const sub = h('div', `font-size:${fs * 0.4}px;opacity:.92;line-height:1.4`, v.sub || '', box);
    const tl = mkTl();
    tl.from(chars, { y: fs * 0.6, opacity: 0, duration: 0.6, stagger: 0.07, ease: 'back.out(1.6)' }, 0.2);
    tl.from(bar, { scaleX: 0, duration: 0.5, ease: 'power3.out' }, '>-0.2');
    tl.from(sub, { y: fs * 0.25, opacity: 0, duration: 0.5, ease: 'power2.out' }, '>-0.25');
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, box);
    return { tl, poster };
  };

  /* 2 姓名標 */
  D.nameplate = (root, v, W, H) => {
    const u = Math.min(W, H * 16 / 9) / 1920;
    const wrap = h('div', `position:absolute;left:${W * 0.07}px;bottom:${H * 0.12}px;display:flex;align-items:stretch;font-family:${FONT}`, null, root);
    const bar = h('div', `width:${14 * u}px;background:${v.ac};transform-origin:center bottom`, null, wrap);
    const panel = h('div', `padding:${26 * u}px ${48 * u}px ${26 * u}px ${36 * u}px;background:${rgba(v.c1, 0.94)};color:${v.tc};min-width:${440 * u}px`, null, wrap);
    const tag = h('div', `font-size:${26 * u}px;font-weight:700;color:${v.ac};letter-spacing:.12em`, v.show || '', panel);
    const nm = h('div', `font-size:${78 * u}px;font-weight:800;line-height:1.15;letter-spacing:.06em`, v.name || ' ', panel);
    const rl = h('div', `font-size:${34 * u}px;opacity:.92;margin-top:${4 * u}px`, v.role || '', panel);
    const tl = mkTl();
    tl.from(bar, { scaleY: 0, duration: 0.4, ease: 'power3.out' }, 0.1);
    tl.from(panel, { clipPath: 'inset(0 100% 0 0)', duration: 0.65, ease: 'power3.out' }, 0.25);
    tl.from([tag, nm, rl], { x: -40 * u, opacity: 0, duration: 0.5, stagger: 0.12, ease: 'power2.out' }, 0.55);
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, wrap);
    return { tl, poster };
  };

  /* 3 金句卡 */
  D.quote = (root, v, W, H) => {
    const ls = lines(v.quote); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length));
    const fs = Math.min(W * 0.085, (W * 0.78) / Math.max(mx, 1), (H * 0.62) / ls.length / 1.25);
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${v.tc};text-align:center;font-family:${FONT}`, null, root);
    const q = h('div', `font-size:${fs * 2.2}px;line-height:.7;color:${v.ac};font-weight:800;height:${fs * 0.9}px`, '“', box);
    const wrap = h('div', null, null, box);
    const els = ls.map(x => h('div', `font-size:${fs}px;font-weight:800;line-height:1.3;letter-spacing:.06em`, x, wrap));
    const src = h('div', `margin-top:${fs * 0.6}px;font-size:${fs * 0.38}px;opacity:.85`, v.source || '', box);
    const tl = mkTl();
    tl.from(q, { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(2)' }, 0.1);
    tl.from(els, { y: fs * 0.5, opacity: 0, duration: 0.6, stagger: 0.45, ease: 'power3.out' }, 0.4);
    tl.from(src, { opacity: 0, y: 14, duration: 0.5 }, '>0.1');
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, box);
    return { tl, poster };
  };

  /* 4 經文卡 */
  D.verse = (root, v, W, H) => {
    const ls = lines(v.verse); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length));
    const fs = Math.min(W * 0.055, (W * 0.78) / Math.max(mx, 1), (H * 0.6) / ls.length / 1.5);
    const box = h('div', `position:absolute;left:${W * 0.1}px;right:${W * 0.1}px;top:0;bottom:0;display:flex;align-items:center;gap:${fs * 0.8}px;color:${v.tc};font-family:${FONT}`, null, root);
    const bar = h('div', `flex:none;width:${Math.max(8, fs * 0.16)}px;align-self:stretch;margin:${H * 0.2}px 0;background:${v.ac};border-radius:99px;transform-origin:center top`, null, box);
    const col = h('div', null, null, box);
    const ref = h('div', `font-size:${fs * 0.7}px;font-weight:800;color:${v.ac};letter-spacing:.1em;margin-bottom:${fs * 0.6}px`, v.ref || '', col);
    const els = ls.map(x => h('div', `font-size:${fs}px;line-height:1.55;font-weight:700;letter-spacing:.05em`, x, col));
    const tl = mkTl();
    tl.from(bar, { scaleY: 0, duration: 0.6, ease: 'power3.out' }, 0.1);
    tl.from(ref, { x: -30, opacity: 0, duration: 0.5 }, 0.4);
    tl.from(els, { y: fs * 0.4, opacity: 0, duration: 0.6, stagger: 0.5, ease: 'power2.out' }, 0.8);
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, box);
    return { tl, poster };
  };

  /* 5 流程圖 */
  D.flow = (root, v, W, H) => {
    const steps = lines(v.steps).slice(0, 5); while (steps.length < 2) steps.push('步驟');
    const n = steps.length, land = W >= H;
    const sv = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'position:absolute;left:0;top:0' }, root);
    const nodes = [], links = [];
    const nw = land ? Math.min(310, (W * 0.86 - 70 * (n - 1)) / n) : W * 0.62;
    const nh = land ? H * 0.24 : Math.min(190, (H * 0.8 - 80 * (n - 1)) / n);
    const gap = land ? (W * 0.86 - nw * n) / Math.max(n - 1, 1) : (H * 0.8 - nh * n) / Math.max(n - 1, 1);
    const x0 = land ? W * 0.07 : (W - nw) / 2, y0 = land ? (H - nh) / 2 : H * 0.1;
    steps.forEach((txt, i) => {
      const x = land ? x0 + i * (nw + gap) : x0, y = land ? y0 : y0 + i * (nh + gap);
      const g = s('g', {}, sv);
      s('rect', { x, y, width: nw, height: nh, rx: 26, fill: i === n - 1 ? v.ac : rgba('#FFFFFF', 0.16), stroke: i === n - 1 ? v.ac : rgba('#FFFFFF', 0.7), 'stroke-width': 4 }, g);
      s('circle', { cx: x + 38, cy: y + 38, r: 24, fill: v.ac }, g);
      const nt = s('text', { x: x + 38, y: y + 47, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: '#fff', 'font-family': FONT }, g); nt.textContent = i + 1;
      const fs = Math.min(48, (nw - 40) / Math.max([...txt].length, 1) * 0.95);
      const t = s('text', { x: x + nw / 2, y: y + nh / 2 + fs * 0.45 + 10, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 800, fill: v.tc, 'font-family': FONT }, g); t.textContent = txt;
      nodes.push(g);
      if (i < n - 1) {
        const d = land ? `M${x + nw + 8} ${y + nh / 2} L${x + nw + gap - 8} ${y + nh / 2}` : `M${x + nw / 2} ${y + nh + 8} L${x + nw / 2} ${y + nh + gap - 8}`;
        const p = s('path', { d, fill: 'none', stroke: v.ac, 'stroke-width': 8, 'stroke-linecap': 'round' }, sv);
        links.push(p);
      }
    });
    const tl = mkTl();
    const step = Math.max(0.5, Math.min(1, (v.dur - 2) / n));
    nodes.forEach((g, i) => {
      tl.from(g, { opacity: 0, scale: 0.8, transformOrigin: '50% 50%', duration: 0.45, ease: 'back.out(1.7)' }, 0.2 + i * step);
      if (links[i]) {
        const len = links[i].getTotalLength();
        links[i].style.strokeDasharray = len; links[i].style.strokeDashoffset = len;
        tl.to(links[i], { strokeDashoffset: 0, duration: step * 0.6, ease: 'power2.inOut' }, 0.2 + i * step + 0.35);
      }
    });
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, sv);
    return { tl, poster };
  };

  /* 6 長條圖 */
  D.bar = (root, v, W, H) => {
    const rows = lines(v.data).map(l => { const p = l.split(/[,，]/); return { k: (p[0] || '').trim(), n: parseFloat(p[1]) }; }).filter(r => isFinite(r.n)).slice(0, 8);
    if (!rows.length) rows.push({ k: '資料', n: 1 });
    const sv = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'position:absolute;left:0;top:0;font-family:' + FONT }, root);
    const L = W * 0.1, R = W * 0.92, T = H * 0.24, B = H * 0.82;
    const tt = s('text', { x: W / 2, y: H * 0.13, 'text-anchor': 'middle', 'font-size': Math.min(W * 0.045, 56), 'font-weight': 800, fill: v.tc }, sv); tt.textContent = v.title || '';
    s('line', { x1: L, y1: B, x2: R, y2: B, stroke: rgba(v.tc, 0.6), 'stroke-width': 3 }, sv);
    const max = Math.max(...rows.map(r => r.n), 1), top = rows.reduce((a, r) => r.n > a.n ? r : a, rows[0]);
    const slot = (R - L) / rows.length, bw = slot * 0.56, fs = Math.min(34, slot * 0.28);
    const tl = mkTl(); const objs = [];
    rows.forEach((r, i) => {
      const x = L + slot * i + (slot - bw) / 2;
      const rect = s('rect', { x, y: B, width: bw, height: 0, rx: 10, fill: r === top ? v.ac : rgba(v.tc, 0.85) }, sv);
      const val = s('text', { x: x + bw / 2, y: B - 14, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 800, fill: v.tc, opacity: 0 }, sv); val.textContent = '0';
      const lb = s('text', { x: x + bw / 2, y: B + fs * 1.5, 'text-anchor': 'middle', 'font-size': fs, fill: v.tc, opacity: 0.9 }, sv); lb.textContent = r.k;
      const o = { p: 0 }; objs.push(o);
      const full = (B - T) * (r.n / max);
      tl.to(o, { p: 1, duration: 0.9, ease: 'power3.out', onUpdate() { const hh = full * o.p; rect.setAttribute('y', B - hh); rect.setAttribute('height', hh); val.setAttribute('y', B - hh - 14); val.textContent = Math.round(r.n * o.p * 10) / 10; } }, 0.3 + i * 0.25);
      tl.to(val, { opacity: 1, duration: 0.3 }, 0.4 + i * 0.25);
    });
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, sv);
    return { tl, poster };
  };

  /* 7 留言串載入 */
  D.comments = (root, v, W, H) => {
    const P = phone(root, v, W, H), u = P.u;
    const items = lines(v.data).slice(0, 8).map(l => { const p = l.split(/[,，]/).map(x => x.trim()); const last = p[p.length - 1]; const hasN = p.length >= 3 && /^\d+$/.test(last); return { name: p[0] || '訪客', text: (hasN ? p.slice(1, -1) : p.slice(1)).join('，') || '', n: hasN ? parseInt(last, 10) : 0 }; });
    if (!items.length) items.push({ name: '訪客', text: '留言', n: 0 });
    const hd = h('div', `position:absolute;left:0;right:0;top:0;height:${96 * u}px;padding:${58 * u}px ${20 * u}px 0;font-weight:800;font-size:${19 * u}px;border-bottom:1px solid ${P.dark ? '#2a2f3c' : '#e3e6ee'};z-index:3;background:${P.clear ? 'transparent' : (P.dark ? '#14171f' : '#f6f7fa')}`, `留言　${items.length}`, P.scr);
    const area = P.sh - 96 * u;
    const list = h('div', `position:absolute;left:0;right:0;top:${96 * u}px;padding:${14 * u}px ${16 * u}px`, null, P.scr);
    const cards = items.map(it => {
      const c = h('div', `display:flex;gap:${12 * u}px;margin-bottom:${18 * u}px;opacity:0`, null, list);
      avatar(it.name, 44 * u, c);
      const b = h('div', 'flex:1;min-width:0', null, c);
      h('div', `font-weight:800;font-size:${15 * u}px`, it.name, b);
      h('div', `font-size:${15 * u}px;line-height:1.5;opacity:.88;margin-top:${2 * u}px`, it.text, b);
      const lk = h('div', `display:flex;align-items:center;gap:${6 * u}px;margin-top:${8 * u}px;font-size:${13 * u}px;opacity:.75`, null, b);
      heartSvg(16 * u, 'none', P.dark ? '#cfd5e3' : '#6b7488', lk);
      const num = h('span', null, String(it.n), lk);
      return { c, num, n: it.n };
    });
    const tl = mkTl(); const gapT = Math.max(0.6, (v.dur - 1.4) / items.length); let acc = 0;
    cards.forEach((k, i) => {
      const t = 0.3 + i * gapT;
      tl.fromTo(k.c, { opacity: 0, y: 36 * u, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' }, t);
      acc += k.c.offsetHeight + 18 * u;
      const over = Math.max(0, acc + 14 * u - area + 30 * u);
      tl.to(list, { y: -over, duration: 0.5, ease: 'power2.out' }, t);
      const o = { v: 0 };
      tl.to(o, { v: k.n, duration: 0.8, ease: 'power1.out', onUpdate() { k.num.textContent = Math.round(o.v); } }, t + 0.2);
    });
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, null);
    return { tl, poster };
  };

  /* 8 聊天對話 */
  D.chat = (root, v, W, H) => {
    const P = phone(root, v, W, H), u = P.u;
    const msgs = lines(v.data).slice(0, 8).map(l => { const m = /^(左|右)\s*[,，]\s*(.*)$/.exec(l); return m ? { side: m[1], text: m[2] } : { side: '左', text: l }; });
    if (!msgs.length) msgs.push({ side: '左', text: '你好' });
    h('div', `position:absolute;left:0;right:0;top:0;height:${96 * u}px;padding:${58 * u}px ${20 * u}px 0;font-weight:800;font-size:${19 * u}px;border-bottom:1px solid ${P.dark ? '#2a2f3c' : '#e3e6ee'};z-index:3;background:${P.clear ? 'transparent' : (P.dark ? '#14171f' : '#f6f7fa')}`, '聊天室', P.scr);
    const barH = 70 * u, area = P.sh - 96 * u - barH - 56 * u;
    const list = h('div', `position:absolute;left:0;right:0;top:${96 * u}px;padding:${16 * u}px`, null, P.scr);
    const mk = (side, par) => { const r = h('div', `display:flex;gap:${10 * u}px;align-items:flex-end;margin-bottom:${14 * u}px;justify-content:${side === '右' ? 'flex-end' : 'flex-start'}`, null, par); if (side === '左') avatar('友', 36 * u, r); return r; };
    const rows = msgs.map(m => {
      const r = mk(m.side, list); r.style.opacity = 0;
      const b = h('div', `max-width:${250 * u}px;padding:${11 * u}px ${15 * u}px;border-radius:${18 * u}px;font-size:${16 * u}px;line-height:1.5;${m.side === '右' ? `background:${v.ac};color:#fff;border-bottom-right-radius:${5 * u}px` : `background:${P.dark ? '#262b38' : '#e6e9f1'};border-bottom-left-radius:${5 * u}px`}`, m.text, r);
      return { r, b, m };
    });
    const slot = h('div', `position:absolute;left:${16 * u}px;right:${16 * u}px;bottom:${barH + 10 * u}px;height:${40 * u}px;z-index:2`, null, P.scr);
    const dots = h('div', `display:inline-flex;gap:${6 * u}px;padding:${13 * u}px ${16 * u}px;border-radius:${18 * u}px;background:${P.dark ? '#262b38' : '#e6e9f1'};opacity:0`, null, slot);
    const ds = [0, 1, 2].map(() => h('i', `display:block;width:${8 * u}px;height:${8 * u}px;border-radius:50%;background:${P.dark ? '#aab2c5' : '#7b8499'}`, null, dots));
    h('div', `position:absolute;left:0;right:0;bottom:0;height:${barH}px;border-top:1px solid ${P.dark ? '#2a2f3c' : '#e3e6ee'}`, null, P.scr);
    const read = h('div', `font-size:${12 * u}px;opacity:0;text-align:right;margin:${-8 * u}px ${4 * u}px 0 0`, '已讀 ✓', list);
    const tl = mkTl(); const gapT = Math.max(1, (v.dur - 1.2) / msgs.length); let acc = 0;
    rows.forEach((k, i) => {
      const t = 0.3 + i * gapT;
      slot.style.justifyContent = '';
      tl.set(dots, { opacity: 1, x: 0 }, t);
      tl.fromTo(dots, { y: 8 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2 }, t);
      tl.fromTo(ds, { y: 0 }, { y: -5 * u, duration: 0.25, stagger: 0.12, repeat: 2, yoyo: true }, t);
      tl.set(dots, { opacity: 0 }, t + gapT * 0.55);
      tl.fromTo(k.r, { opacity: 0, y: 24 * u, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, t + gapT * 0.55);
      acc += k.r.offsetHeight + 14 * u;
      const over = Math.max(0, acc + 16 * u - area);
      tl.to(list, { y: -over, duration: 0.4, ease: 'power2.out' }, t + gapT * 0.55);
    });
    const last = msgs.length - 1 - [...msgs].reverse().findIndex(m => m.side === '右');
    if (msgs.some(m => m.side === '右')) {
      rows[last].r.after(read);
      tl.to(read, { opacity: 0.8, duration: 0.4 }, '>0.2');
    }
    const poster = tl.duration() + 0.1;
    finish(tl, v.dur, null);
    return { tl, poster };
  };

  /* 9 通知彈出 */
  D.notify = (root, v, W, H) => {
    const P = phone(root, v, W, H), u = P.u;
    if (!P.clear) P.scr.style.background = `linear-gradient(165deg,${v.c2},${v.c1})`;
    P.scr.style.color = '#fff';
    const items = lines(v.data).slice(0, 5).map(l => { const p = l.split(/[,，]/).map(x => x.trim()); return { t: p[0] || '通知', b: p.slice(1).join('，') }; });
    if (!items.length) items.push({ t: '通知', b: '' });
    h('div', `position:absolute;left:0;right:0;top:${120 * u}px;text-align:center;font-size:${88 * u}px;font-weight:800;opacity:.9`, '9:41', P.scr);
    const tl = mkTl(); const gapT = Math.max(1.4, (v.dur - 0.6) / items.length);
    const els = items.map(it => {
      const b = h('div', `position:absolute;left:${14 * u}px;right:${14 * u}px;top:${46 * u}px;display:flex;gap:${12 * u}px;align-items:center;padding:${14 * u}px ${16 * u}px;border-radius:${22 * u}px;background:${P.dark ? 'rgba(30,34,46,.96)' : 'rgba(255,255,255,.97)'};color:${P.dark ? '#eef1f7' : '#1a2030'};box-shadow:0 ${10 * u}px ${30 * u}px rgba(0,0,0,.3);z-index:4;opacity:0`, null, P.scr);
      const ic = h('div', `flex:none;width:${46 * u}px;height:${46 * u}px;border-radius:${12 * u}px;background:${v.ac};color:#fff;font-weight:800;font-size:${22 * u}px;display:grid;place-items:center`, [...it.t][0], b);
      const bx = h('div', 'flex:1;min-width:0', null, b);
      h('div', `font-weight:800;font-size:${15 * u}px`, it.t, bx);
      h('div', `font-size:${14 * u}px;opacity:.8;line-height:1.4`, it.b, bx);
      h('div', `align-self:flex-start;font-size:${12 * u}px;opacity:.6`, '現在', b);
      return b;
    });
    els.forEach((b, i) => {
      const t = 0.3 + i * gapT;
      tl.fromTo(b, { y: -160 * u, opacity: 1 }, { y: 0, duration: 0.55, ease: 'back.out(1.5)' }, t);
      tl.to(b, { y: -160 * u, duration: 0.4, ease: 'power2.in' }, t + gapT - 0.55);
    });
    tl.to({}, { duration: 0.3 });
    const poster = 0.3 + 0.55 + 0.4;
    return { tl, poster };
  };

  /* 10 按讚互動 */
  D.like = (root, v, W, H) => {
    const u = Math.min(W, H * 16 / 9) / 1920, size = Math.min(W, H) * 0.34;
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${v.tc};font-family:${FONT}`, null, root);
    const hw = h('div', `position:relative;width:${size}px;height:${size}px`, null, box);
    const ring = h('div', `position:absolute;inset:${size * 0.1}px;border-radius:50%;border:${6 * u}px solid ${v.ac};opacity:0`, null, hw);
    const sv = heartSvg(size, 'none', v.tc, hw); sv.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
    const path = sv.querySelector('path');
    const bursts = []; for (let i = 0; i < 12; i++) { const b = h('div', 'position:absolute;left:50%;top:50%;opacity:0', null, hw); const m = heartSvg(size * 0.14, v.ac, 'none', b); m.style.cssText = `display:block;margin:${-size * 0.07}px 0 0 ${-size * 0.07}px`; bursts.push(b); }
    const cnt = h('div', `font-size:${size * 0.3}px;font-weight:800;margin-top:${size * 0.12}px`, null, box);
    const a = parseInt(v.start, 10) || 0, z = parseInt(v.end, 10) || 0;
    const setN = n => cnt.textContent = Math.round(n) + ' ' + (v.label || '');
    setN(a);
    const tl = mkTl(); const o = { n: a };
    tl.to(hw, { scale: 0.85, duration: 0.12 }, 0.6);
    tl.set(path, { attr: { fill: v.ac, stroke: v.ac } }, 0.72);
    tl.to(hw, { scale: 1.18, duration: 0.2, ease: 'power2.out' }, 0.72);
    tl.to(hw, { scale: 1, duration: 0.3, ease: 'elastic.out(1,.5)' }, 0.92);
    tl.fromTo(ring, { scale: 0.7, opacity: 0.9 }, { scale: 1.9, opacity: 0, duration: 0.7, ease: 'power2.out' }, 0.72);
    bursts.forEach((b, i) => { const ang = i / 12 * Math.PI * 2, r = size * (0.75 + (i % 3) * 0.12); tl.fromTo(b, { x: 0, y: 0, scale: 0.4, opacity: 1, rotation: 0 }, { x: Math.cos(ang) * r, y: Math.sin(ang) * r, scale: 1, opacity: 0, rotation: (i % 2 ? 40 : -40), duration: 0.9, ease: 'power2.out' }, 0.75); });
    tl.to(o, { n: z, duration: 0.9, ease: 'power2.out', onUpdate() { setN(o.n); } }, 0.75);
    const poster = 1.2;
    finish(tl, v.dur, box);
    return { tl, poster };
  };

  /* PixiJS 背景類：用「時間 t 的函式」計算位置，才能逐格重現 */
  function pixiDemo(root, W, H, setup, posterT) {
    const st = { alive: true, ready: false, want: false, t0: 0, upd: null };
    const app = new PIXI.Application();
    app.init({ width: W, height: H, backgroundAlpha: 0, antialias: true, resolution: 1, autoStart: false }).then(() => {
      if (!st.alive) { try { app.destroy(true, { children: true }); } catch (e) { } return; }
      root.insertBefore(app.canvas, root.firstChild); app.canvas.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;
      st.upd = setup(app);
      app.ticker.add(() => { if (st.want) st.upd((performance.now() - st.t0) / 1000); });
      st.ready = true; api.poster();
    });
    const api = {
      play() { st.want = true; st.t0 = performance.now(); if (st.ready) app.ticker.start(); },
      poster() { st.want = false; if (st.ready) { app.ticker.stop(); st.upd(posterT); app.render(); } },
      pause() { api.poster(); },
      destroy() { st.alive = false; if (st.ready) { try { app.destroy(true, { children: true }); } catch (e) { } } }
    };
    return { pixi: true, api };
  }
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* 11 動態漸層背景 */
  D.bggrad = (root, v, W, H) => pixiDemo(root, W, H, app => {
    const spd = { 慢: 1, 中: 2, 快: 3 }[v.speed] || 2, per = Math.max(2, v.dur) ;
    const layer = new PIXI.Container(); app.stage.addChild(layer);
    const cols = [v.ac, v.c2, '#FFFFFF', v.c1, v.ac];
    const blobs = cols.map((c, i) => { const g = new PIXI.Graphics().circle(0, 0, H * (0.32 + (i % 3) * 0.06)).fill({ color: c, alpha: i === 2 ? 0.22 : 0.5 }); layer.addChild(g); return g; });
    layer.filters = [new PIXI.BlurFilter({ strength: 90, quality: 3 })];
    return t => blobs.forEach((g, i) => { const w = Math.PI * 2 * spd / per, ph = i * 1.7; g.x = W * (0.5 + 0.38 * Math.sin(t * w + ph)); g.y = H * (0.5 + 0.34 * Math.cos(t * w * (1 + (i % 2) * 0.5) + ph * 1.3)); });
  }, 3);

  /* 12 粒子背景 */
  D.particles = (root, v, W, H) => pixiDemo(root, W, H, app => {
    const r = rng(7), N = Math.max(10, Math.min(300, parseInt(v.count, 10) || 90)), mode = v.style || '光點上升';
    const ps = []; const layer = new PIXI.Container(); app.stage.addChild(layer);
    for (let i = 0; i < N; i++) {
      const rad = (mode === '星空閃爍' ? 1.5 : 2.5) + r() * (mode === '飄雪' ? 6 : 4);
      const g = new PIXI.Graphics().circle(0, 0, rad).fill({ color: mode === '光點上升' ? (i % 4 === 0 ? v.ac : v.tc) : v.tc, alpha: 1 }); layer.addChild(g);
      ps.push({ g, x: r() * W, y: r() * H, sp: 30 + r() * 90, ph: r() * 6.28, f: 0.8 + r() * 2.2, sw: 20 + r() * 60 });
    }
    return t => ps.forEach(p => {
      const span = H + 80;
      if (mode === '光點上升') { p.g.x = p.x + Math.sin(t * 0.8 + p.ph) * 20; p.g.y = H + 40 - (((t * p.sp + p.y) % span + span) % span); p.g.alpha = 0.35 + 0.35 * Math.sin(t * p.f + p.ph); }
      else if (mode === '飄雪') { p.g.x = p.x + Math.sin(t * 0.7 + p.ph) * p.sw; p.g.y = -40 + (((t * p.sp * 0.7 + p.y) % span + span) % span); p.g.alpha = 0.8; }
      else { p.g.x = p.x; p.g.y = p.y; p.g.alpha = 0.15 + 0.85 * Math.abs(Math.sin(t * p.f + p.ph)); }
    });
  }, 3);

  /* ================= 第二批：更多圖表、金句、經文 ================= */
  const DONUT_COLS = ['#FF8A2B', '#2F86E8', '#2F9E6B', '#B65AD6', '#F5A524', '#E5484D'];
  function parseRows(t, max) { const r = lines(t).map(l => { const p = l.split(/[,，]/); return { k: (p[0] || '').trim(), n: parseFloat(p[1]) }; }).filter(x => isFinite(x.n)).slice(0, max || 8); return r.length ? r : [{ k: '資料', n: 1 }]; }
  const fmtN = n => (Math.round(n * 10) / 10).toLocaleString('en-US');
  function svgRoot(root, W, H) { return s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'position:absolute;left:0;top:0;font-family:' + FONT }, root); }
  function svgText(par, x, y, size, weight, fill, txt, anchor) { const t = s('text', { x, y, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor || 'start' }, par); t.textContent = txt; return t; }

  /* 折線圖 */
  D.line = (root, v, W, H) => {
    const rows = parseRows(v.data, 8), n = rows.length, sv = svgRoot(root, W, H);
    const L = W * 0.1, R = W * 0.92, T = H * 0.27, B = H * 0.8, max = Math.max(...rows.map(r => r.n), 1);
    svgText(sv, W / 2, H * 0.13, Math.min(W * 0.045, 56), 800, v.tc, v.title || '', 'middle');
    s('line', { x1: L, y1: B, x2: R, y2: B, stroke: rgba(v.tc, 0.6), 'stroke-width': 3 }, sv);
    const pts = rows.map((r, i) => [n === 1 ? (L + R) / 2 : L + (R - L) * i / (n - 1), B - (B - T) * (r.n / max)]);
    const area = s('path', { d: `M${pts[0][0]} ${B} ` + pts.map(p => `L${p[0]} ${p[1]}`).join(' ') + ` L${pts[n - 1][0]} ${B} Z`, fill: rgba(v.ac, 0.2), opacity: 0 }, sv);
    const line = s('path', { d: 'M' + pts.map(p => p.join(' ')).join(' L'), fill: 'none', stroke: v.ac, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const len = line.getTotalLength(); line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
    const fs = Math.min(34, (R - L) / n * 0.3);
    const tl = mkTl(); const drawT = 1.8;
    tl.to(line, { strokeDashoffset: 0, duration: drawT, ease: 'none' }, 0.3);
    pts.forEach((p, i) => {
      const at = 0.3 + (n === 1 ? 0 : drawT * i / (n - 1));
      const c = s('circle', { cx: p[0], cy: p[1], r: 14, fill: v.tc, stroke: v.ac, 'stroke-width': 6, opacity: 0 }, sv);
      const val = svgText(sv, p[0], p[1] - 28, fs, 800, v.tc, fmtN(rows[i].n), 'middle'); val.setAttribute('opacity', 0);
      svgText(sv, p[0], B + fs * 1.5, fs, 400, v.tc, rows[i].k, 'middle').setAttribute('opacity', 0.9);
      tl.fromTo(c, { opacity: 0, attr: { r: 0 } }, { opacity: 1, attr: { r: 14 }, duration: 0.3, ease: 'back.out(2)' }, at);
      tl.to(val, { opacity: 1, duration: 0.3 }, at + 0.1);
    });
    tl.to(area, { opacity: 1, duration: 0.6 }, 0.3 + drawT);
    const poster = tl.duration() + 0.1; finish(tl, v.dur, sv); return { tl, poster };
  };

  /* 圓環圖 */
  D.donut = (root, v, W, H) => {
    const rows = parseRows(v.data, 6), total = rows.reduce((a, r) => a + Math.max(r.n, 0), 0) || 1, sv = svgRoot(root, W, H), land = W >= H;
    const R0 = land ? H * 0.26 : W * 0.26, cx = land ? W * 0.34 : W / 2, cy = land ? H * 0.52 : H * 0.36, sw = R0 * 0.5, C = 2 * Math.PI * R0;
    svgText(sv, W / 2, H * 0.11, Math.min(W * 0.045, 56), 800, v.tc, v.title || '', 'middle');
    s('circle', { cx, cy, r: R0, fill: 'none', stroke: rgba(v.tc, 0.12), 'stroke-width': sw }, sv);
    const tl = mkTl(); let acc = 0; const segs = [];
    rows.forEach((r, i) => {
      const seg = C * Math.max(r.n, 0) / total, col = DONUT_COLS[i % DONUT_COLS.length];
      const c = s('circle', { cx, cy, r: R0, fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-dasharray': `0 ${C}`, transform: `rotate(${-90 + acc / C * 360} ${cx} ${cy})` }, sv);
      const o = { p: 0 };
      tl.to(o, { p: 1, duration: 0.7, ease: 'power2.out', onUpdate() { c.setAttribute('stroke-dasharray', `${Math.max(seg * o.p - 2, 0)} ${C}`); } }, 0.3 + i * 0.5);
      acc += seg; segs.push(col);
    });
    const ct = svgText(sv, cx, cy + R0 * 0.1, R0 * 0.34, 800, v.tc, '合計', 'middle'); ct.setAttribute('opacity', 0);
    const cn = svgText(sv, cx, cy + R0 * 0.42, R0 * 0.3, 800, v.ac, fmtN(total), 'middle'); cn.setAttribute('opacity', 0);
    tl.to([ct, cn], { opacity: 1, duration: 0.5 }, 0.3 + rows.length * 0.5);
    const lx = land ? W * 0.62 : W * 0.2, ly = land ? H * 0.28 : H * 0.7, lh = land ? H * 0.1 : H * 0.055, lf = land ? Math.min(40, W * 0.022) : Math.min(44, W * 0.04);
    rows.forEach((r, i) => {
      const g = s('g', { opacity: 0 }, sv);
      s('rect', { x: lx, y: ly + i * lh, width: lf, height: lf, rx: 8, fill: DONUT_COLS[i % DONUT_COLS.length] }, g);
      svgText(g, lx + lf * 1.5, ly + i * lh + lf * 0.85, lf, 700, v.tc, `${r.k}　${Math.round(r.n / total * 100)}%`);
      tl.to(g, { opacity: 1, x: 0, duration: 0.4 }, 0.5 + i * 0.5);
    });
    const poster = tl.duration() + 0.1; finish(tl, v.dur, sv); return { tl, poster };
  };

  /* 橫向排行榜 */
  D.hbar = (root, v, W, H) => {
    const rows = parseRows(v.data, 6).sort((a, b) => b.n - a.n), n = rows.length, sv = svgRoot(root, W, H), max = rows[0].n || 1;
    svgText(sv, W / 2, H * 0.12, Math.min(W * 0.045, 56), 800, v.tc, v.title || '', 'middle');
    const top = H * 0.22, rh = Math.min(H * 0.12, (H * 0.7) / n), lx = W * 0.2, bx = W * 0.22, bw = W * 0.62, fs = Math.min(rh * 0.5, 42);
    const tl = mkTl();
    rows.forEach((r, i) => {
      const y = top + i * rh, g = s('g', {}, sv);
      s('circle', { cx: W * 0.08, cy: y + rh * 0.4, r: rh * 0.3, fill: i === 0 ? v.ac : rgba(v.tc, 0.2) }, g);
      svgText(g, W * 0.08, y + rh * 0.4 + fs * 0.35, fs * 0.9, 800, i === 0 ? '#fff' : v.tc, i + 1, 'middle');
      svgText(g, lx + W * 0.02, y + rh * 0.4 + fs * 0.35, fs, 700, v.tc, r.k, 'end');
      const bar = s('rect', { x: bx + W * 0.02, y: y + rh * 0.12, width: 0, height: rh * 0.56, rx: 12, fill: i === 0 ? v.ac : rgba(v.tc, 0.85) }, g);
      const val = svgText(g, bx + W * 0.04, y + rh * 0.4 + fs * 0.35, fs, 800, v.tc, '0'); val.setAttribute('opacity', 0);
      const full = bw * (r.n / max), o = { p: 0 };
      g.setAttribute('opacity', 0);
      tl.to(g, { opacity: 1, duration: 0.2 }, 0.3 + i * 0.3);
      tl.to(o, { p: 1, duration: 0.8, ease: 'power3.out', onUpdate() { bar.setAttribute('width', full * o.p); val.setAttribute('x', bx + W * 0.04 + full * o.p); val.textContent = fmtN(r.n * o.p); } }, 0.3 + i * 0.3);
      tl.to(val, { opacity: 1, duration: 0.2 }, 0.45 + i * 0.3);
    });
    const poster = tl.duration() + 0.1; finish(tl, v.dur, sv); return { tl, poster };
  };

  /* 數字跳動 */
  D.counter = (root, v, W, H) => {
    const rows = parseRows(v.data, 4), n = rows.length, land = W >= H;
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${H * 0.05}px;color:${v.tc};font-family:${FONT}`, null, root);
    h('div', `font-size:${Math.min(W * 0.045, 56)}px;font-weight:800;letter-spacing:.05em`, v.title || '', box);
    const row = h('div', `display:flex;flex-direction:${land ? 'row' : 'column'};gap:${W * 0.025}px`, null, box);
    const cw = land ? Math.min(W * 0.2, (W * 0.86) / n - 30) : W * 0.7, nf = cw * (land ? 0.2 : 0.2);
    const tl = mkTl();
    rows.forEach((r, i) => {
      const c = h('div', `width:${cw}px;padding:${nf * 0.5}px 0;border-radius:${nf * 0.4}px;background:${rgba('#FFFFFF', 0.14)};border:3px solid ${i === 0 ? v.ac : rgba('#FFFFFF', 0.3)};text-align:center;opacity:0`, null, row);
      const num = h('div', `font-size:${nf}px;font-weight:800;color:${i === 0 ? v.ac : v.tc};line-height:1.1`, '0', c);
      h('div', `font-size:${nf * 0.4}px;margin-top:${nf * 0.15}px;opacity:.92`, r.k, c);
      const o = { p: 0 };
      tl.fromTo(c, { y: 40, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }, 0.3 + i * 0.35);
      tl.to(o, { p: 1, duration: 1.2, ease: 'power2.out', onUpdate() { num.textContent = fmtN(r.n * o.p); } }, 0.4 + i * 0.35);
    });
    const poster = tl.duration() + 0.1; finish(tl, v.dur, box); return { tl, poster };
  };

  /* 對照圖 */
  D.compare = (root, v, W, H) => {
    const rows = lines(v.rows).slice(0, 5).map(l => { const p = l.split(/[,，]/); return [(p[0] || '').trim(), (p.slice(1).join('，') || '').trim()]; });
    if (!rows.length) rows.push(['', '']);
    const land = W >= H, sv = svgRoot(root, W, H), n = rows.length;
    const colW = land ? W * 0.4 : W * 0.8, lx = land ? W * 0.08 : W * 0.1, rx = land ? W * 0.52 : W * 0.1;
    const top = land ? H * 0.12 : H * 0.08, hh = land ? H * 0.13 : H * 0.07;
    const avail = land ? H * 0.7 : H * 0.36, rh = Math.min(avail / n, land ? H * 0.13 : H * 0.07), fs = Math.min(rh * 0.42, 40);
    const tl = mkTl();
    const panel = (x, y, ttl, col, txtCol, isRight) => {
      const g = s('g', { opacity: 0 }, sv);
      s('rect', { x, y, width: colW, height: hh, rx: 18, fill: col }, g);
      svgText(g, x + colW / 2, y + hh / 2 + fs * 0.4, fs * 1.15, 800, txtCol, ttl, 'middle');
      return g;
    };
    const gl = panel(lx, top, v.leftTitle || '', rgba('#FFFFFF', 0.2), v.tc), gr = panel(rx, land ? top : top + hh + rh * n + H * 0.08, v.rightTitle || '', v.ac, '#FFFFFF');
    tl.to([gl, gr], { opacity: 1, y: 0, duration: 0.5, stagger: 0.2 }, 0.2);
    const ryBase = land ? top + hh + 20 : top + hh + 16, rBase2 = land ? ryBase : top + hh + rh * n + H * 0.08 + hh + 16;
    rows.forEach((r, i) => {
      [[lx, ryBase, r[0], false], [rx, rBase2, r[1], true]].forEach(([x, yb, txt, right], k) => {
        const y = yb + i * rh, g = s('g', { opacity: 0 }, sv);
        s('rect', { x, y, width: colW, height: rh - 12, rx: 14, fill: rgba('#FFFFFF', right ? 0.2 : 0.1) }, g);
        s('circle', { cx: x + rh * 0.4, cy: y + (rh - 12) / 2, r: rh * 0.22, fill: right ? v.ac : 'none', stroke: right ? v.ac : rgba(v.tc, 0.6), 'stroke-width': 4 }, g);
        if (right) s('path', { d: `M${x + rh * 0.4 - rh * 0.1} ${y + (rh - 12) / 2} l${rh * 0.07} ${rh * 0.08} l${rh * 0.14} ${-rh * 0.16}`, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
        svgText(g, x + rh * 0.85, y + (rh - 12) / 2 + fs * 0.35, fs, 700, v.tc, txt);
        tl.fromTo(g, { opacity: 0, x: right ? 40 : -40 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power2.out' }, 0.8 + i * 0.45 + (right ? 0.15 : 0));
      });
    });
    const poster = tl.duration() + 0.1; finish(tl, v.dur, sv); return { tl, poster };
  };

  /* 時間軸 */
  D.timeline = (root, v, W, H) => {
    const ev = lines(v.events).slice(0, 6).map(l => { const p = l.split(/[,，]/); return { y: (p[0] || '').trim(), t: p.slice(1).join('，').trim() }; });
    if (!ev.length) ev.push({ y: '', t: '' });
    const n = ev.length, land = W >= H, sv = svgRoot(root, W, H), tl = mkTl();
    svgText(sv, W / 2, H * 0.12, Math.min(W * 0.045, 56), 800, v.tc, v.title || '', 'middle');
    const axis = land ? s('line', { x1: W * 0.08, y1: H * 0.54, x2: W * 0.92, y2: H * 0.54, stroke: rgba(v.tc, 0.7), 'stroke-width': 8, 'stroke-linecap': 'round' }, sv) : s('line', { x1: W * 0.22, y1: H * 0.2, x2: W * 0.22, y2: H * 0.92, stroke: rgba(v.tc, 0.7), 'stroke-width': 8, 'stroke-linecap': 'round' }, sv);
    const len = axis.getTotalLength(); axis.style.strokeDasharray = len; axis.style.strokeDashoffset = len;
    tl.to(axis, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.2);
    const fs = Math.min(land ? 46 : 44, (W * 0.84) / n * 0.28 + 14);
    ev.forEach((e, i) => {
      const f = n === 1 ? 0.5 : i / (n - 1), at = 0.2 + 1.4 * f, g = s('g', { opacity: 0 }, sv);
      let x, y, tx, ty, anc;
      if (land) { x = W * 0.12 + W * 0.76 * f; y = H * 0.54; const up = i % 2 === 0; tx = x; ty = up ? y - 70 : y + 90; anc = 'middle'; s('line', { x1: x, y1: y, x2: x, y2: up ? y - 50 : y + 50, stroke: v.ac, 'stroke-width': 4 }, g); }
      else { y = H * 0.24 + H * 0.64 * f; x = W * 0.22; tx = x + 50; ty = y + 10; anc = 'start'; }
      s('circle', { cx: x, cy: y, r: 18, fill: v.ac, stroke: v.tc, 'stroke-width': 5 }, g);
      const yt = svgText(g, tx, land ? ty - fs * 0.2 : ty - 4, fs * 1.2, 800, v.ac, e.y, anc);
      svgText(g, tx, land ? ty + fs * (i % 2 === 0 ? -1.4 : 1.2) + 0 : ty + fs * 1.2, fs * 0.85, 400, v.tc, e.t, anc);
      if (land && i % 2 === 0) { yt.setAttribute('y', ty - fs * 2.6); }
      tl.fromTo(g, { opacity: 0, y: land ? (i % 2 ? 20 : -20) : 0, x: land ? 0 : 20 }, { opacity: 1, y: 0, x: 0, duration: 0.5, ease: 'back.out(1.5)' }, at);
    });
    const poster = tl.duration() + 0.1; finish(tl, v.dur, sv); return { tl, poster };
  };

  /* 金句：打字機 */
  function typer(box, ls, fs, tl, t0, per, curCol) {
    let t = t0, lastCur = null;
    ls.forEach(txt => {
      const row = h('div', `font-size:${fs}px;font-weight:800;line-height:1.5;letter-spacing:.05em;white-space:pre-wrap`, null, box);
      const chars = [...txt].map(ch => h('span', 'display:none', ch, row));
      const cur = h('span', `display:inline-block;width:${Math.max(6, fs * 0.08)}px;height:${fs * 0.9}px;background:${curCol};vertical-align:-${fs * 0.1}px;margin-left:2px;opacity:0`, null, row);
      tl.set(cur, { opacity: 1 }, t);
      chars.forEach((c, i) => tl.set(c, { display: 'inline' }, t + i * per));
      t += chars.length * per;
      if (lastCur) tl.set(lastCur, { opacity: 0 }, t - chars.length * per);
      lastCur = cur; t += 0.25;
    });
    tl.to(lastCur, { opacity: 0, duration: 0.25, repeat: 5, yoyo: true, ease: 'steps(1)' }, t);
    return t;
  }
  D.quote_type = (root, v, W, H) => {
    const ls = lines(v.quote); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length)), fs = Math.min(W * 0.075, (W * 0.78) / Math.max(mx, 1), (H * 0.6) / ls.length / 1.6);
    const box = h('div', `position:absolute;left:${W * 0.1}px;right:${W * 0.1}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;color:${v.tc};font-family:${FONT}`, null, root);
    const total = ls.reduce((a, x) => a + [...x].length, 0), per = Math.min(0.12, Math.max(0.04, (v.dur - 2.5) / total));
    const tl = mkTl(); const t = typer(box, ls, fs, tl, 0.4, per, v.ac);
    const src = h('div', `margin-top:${fs * 0.5}px;font-size:${fs * 0.4}px;color:${v.ac};opacity:0`, v.source || '', box);
    tl.to(src, { opacity: 1, duration: 0.4 }, t - 1.2);
    const poster = Math.min(t, tl.duration());
    finish(tl, v.dur, box); return { tl, poster };
  };

  /* 金句：關鍵字螢光筆 */
  D.quote_mark = (root, v, W, H) => {
    const ls = lines(v.quote); if (!ls.length) ls.push(' ');
    const kw = (v.keyword || '').trim();
    const mx = Math.max(...ls.map(x => [...x].length)), fs = Math.min(W * 0.075, (W * 0.78) / Math.max(mx, 1), (H * 0.6) / ls.length / 1.5);
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${v.tc};text-align:center;font-family:${FONT}`, null, root);
    const marks = [], els = [];
    ls.forEach(txt => {
      const row = h('div', `font-size:${fs}px;font-weight:800;line-height:1.5;letter-spacing:.05em`, null, box); els.push(row);
      const parts = kw ? txt.split(kw) : [txt];
      parts.forEach((p, i) => {
        if (p) h('span', null, p, row);
        if (kw && i < parts.length - 1) {
          const sp = h('span', 'position:relative;display:inline-block;z-index:1', null, row);
          const bar = h('i', `position:absolute;left:-4px;right:-4px;top:52%;height:38%;background:${v.ac};opacity:.85;z-index:-1;transform-origin:left center`, null, sp);
          h('span', 'position:relative', kw, sp); marks.push(bar);
        }
      });
    });
    const src = h('div', `margin-top:${fs * 0.5}px;font-size:${fs * 0.38}px;opacity:.85`, v.source || '', box);
    const tl = mkTl();
    tl.from(els, { y: fs * 0.4, opacity: 0, duration: 0.6, stagger: 0.45, ease: 'power3.out' }, 0.3);
    tl.from(marks, { scaleX: 0, duration: 0.6, ease: 'power3.out', stagger: 0.2 }, '>0.1');
    tl.from(src, { opacity: 0, duration: 0.4 }, '>0');
    const poster = tl.duration() + 0.1; finish(tl, v.dur, box); return { tl, poster };
  };

  /* 金句：大字報（逐行撞入） */
  D.quote_slam = (root, v, W, H) => {
    const ls = lines(v.quote).slice(0, 5); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length)), fs = Math.min(W * 0.09, (W * 0.7) / Math.max(mx, 1), (H * 0.6) / ls.length / 1.5);
    const box = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${fs * 0.18}px;font-family:${FONT}`, null, root);
    const els = ls.map((txt, i) => h('div', `font-size:${fs}px;font-weight:800;letter-spacing:.06em;padding:${fs * 0.08}px ${fs * 0.45}px;background:${i % 2 === 0 ? v.ac : '#FFFFFF'};color:${i % 2 === 0 ? '#FFFFFF' : v.c1}`, txt, box));
    const src = h('div', `margin-top:${fs * 0.35}px;font-size:${fs * 0.36}px;color:${v.tc};opacity:0`, v.source || '', box);
    const tl = mkTl();
    els.forEach((e, i) => tl.fromTo(e, { scale: 1.5, opacity: 0, rotation: i % 2 ? 3 : -3 }, { scale: 1, opacity: 1, rotation: i % 2 ? -1 : 1, duration: 0.4, ease: 'power4.out' }, 0.3 + i * 0.5));
    tl.to(src, { opacity: 0.9, duration: 0.4 }, '>0.1');
    const poster = tl.duration() + 0.1; finish(tl, v.dur, box); return { tl, poster };
  };

  /* 經文：打字機 */
  D.verse_type = (root, v, W, H) => {
    const ls = lines(v.verse); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length)), fs = Math.min(W * 0.052, (W * 0.78) / Math.max(mx, 1), (H * 0.55) / ls.length / 1.6);
    const box = h('div', `position:absolute;left:${W * 0.1}px;right:${W * 0.1}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;color:${v.tc};font-family:${FONT}`, null, root);
    const ref = h('div', `font-size:${fs * 0.75}px;font-weight:800;color:${v.ac};letter-spacing:.1em;margin-bottom:${fs * 0.5}px;border-bottom:3px solid ${v.ac};align-self:flex-start;padding-bottom:6px`, v.ref || '', box);
    const total = ls.reduce((a, x) => a + [...x].length, 0), per = Math.min(0.14, Math.max(0.04, (v.dur - 3) / total));
    const tl = mkTl(); tl.from(ref, { opacity: 0, x: -30, duration: 0.5 }, 0.2);
    const t = typer(box, ls, fs, tl, 0.9, per, v.ac);
    const poster = Math.min(t, tl.duration()); finish(tl, v.dur, box); return { tl, poster };
  };

  /* 經文：置中外框卡 */
  D.verse_frame = (root, v, W, H) => {
    const ls = lines(v.verse); if (!ls.length) ls.push(' ');
    const mx = Math.max(...ls.map(x => [...x].length)), fs = Math.min(W * 0.05, (W * 0.64) / Math.max(mx, 1), (H * 0.4) / ls.length / 1.5);
    const sv = svgRoot(root, W, H);
    const fx = W * 0.07, fy = H * 0.1, fw = W * 0.86, fh = H * 0.8;
    const fr = s('rect', { x: fx, y: fy, width: fw, height: fh, rx: 24, fill: 'none', stroke: v.ac, 'stroke-width': 6 }, sv);
    const fr2 = s('rect', { x: fx + 24, y: fy + 24, width: fw - 48, height: fh - 48, rx: 14, fill: 'none', stroke: rgba(v.tc, 0.5), 'stroke-width': 2 }, sv);
    const perim = 2 * (fw + fh); [fr, fr2].forEach(r => { r.style.strokeDasharray = perim; r.style.strokeDashoffset = perim; });
    const box = h('div', `position:absolute;left:${W * 0.14}px;right:${W * 0.14}px;top:${H * 0.16}px;bottom:${H * 0.16}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${v.tc};font-family:${FONT}`, null, root);
    const els = ls.map(x => h('div', `font-size:${fs}px;line-height:1.7;font-weight:700;letter-spacing:.06em`, x, box));
    const ref = h('div', `margin-top:${fs * 0.7}px;font-size:${fs * 0.7}px;color:${v.ac};font-weight:800;letter-spacing:.1em`, '— ' + (v.ref || ''), box);
    const tl = mkTl();
    tl.to(fr, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, 0.2);
    tl.to(fr2, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, 0.4);
    tl.from(els, { y: fs * 0.3, opacity: 0, duration: 0.6, stagger: 0.5, ease: 'power2.out' }, 1.0);
    tl.from(ref, { opacity: 0, duration: 0.5 }, '>0.1');
    const poster = tl.duration() + 0.1; finish(tl, v.dur, [sv, box]); return { tl, poster };
  };

  /* 經文：雙語／雙欄對照 */
  D.verse_dual = (root, v, W, H) => {
    const a = lines(v.left), b = lines(v.right), n = Math.max(a.length, b.length, 1), land = W >= H;
    const mx = Math.max(...a.concat(b).map(x => [...x].length), 1), fs = Math.min(W * 0.028, (H * (land ? 0.4 : 0.22)) / (n * 2) / 1.5);
    const box = h('div', `position:absolute;left:${W * 0.07}px;right:${W * 0.07}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:${fs * 0.6}px;color:${v.tc};font-family:${FONT}`, null, root);
    const ref = h('div', `font-size:${fs * 0.9}px;font-weight:800;color:${v.ac};letter-spacing:.1em`, v.ref || '', box);
    const cols = h('div', `display:flex;flex-direction:${land ? 'row' : 'column'};gap:${W * 0.04}px`, null, box);
    const mk = (label, arr) => { const c = h('div', `flex:1;border-top:4px solid ${v.ac};padding-top:${fs * 0.4}px`, null, cols); h('div', `font-size:${fs * 0.65}px;opacity:.8;margin-bottom:${fs * 0.3}px`, label, c); return arr.map(x => h('div', `font-size:${fs}px;line-height:1.55;font-weight:700`, x, c)); };
    const l = mk(v.labelL || '', a), r = mk(v.labelR || '', b);
    const tl = mkTl();
    tl.from(ref, { opacity: 0, x: -30, duration: 0.5 }, 0.2);
    for (let i = 0; i < n; i++) { if (l[i]) tl.from(l[i], { opacity: 0, y: fs * 0.3, duration: 0.5 }, 0.7 + i * 0.7); if (r[i]) tl.from(r[i], { opacity: 0, y: fs * 0.3, duration: 0.5 }, 0.9 + i * 0.7); }
    const poster = tl.duration() + 0.1; finish(tl, v.dur, box); return { tl, poster };
  };

  /* ================= 電子合成音效（WebAudio，純程式合成，不用音檔） ================= */
  const SFX = (() => {
    let ac = null, on = false, nb = null;
    const ensure = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); } if (ac.state === 'suspended') ac.resume(); return ac; };
    const noise = a => { if (!nb) { nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nb; };
    const env = (g, t, a, d, peak) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const sweep = (a, t, f0, f1, dur, peak) => { const s = a.createBufferSource(); s.buffer = noise(a); s.loop = true; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = a.createGain(); env(g, t, dur * 0.2, dur * 0.8, peak); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + 0.05); };
    const tone = (a, t, type, f0, f1, dur, peak, att) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = a.createGain(); env(g, t, att || 0.006, dur, peak); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + (att || 0.006) + 0.05); };
    const T = {
      whoosh: (a, t) => sweep(a, t, 400, 2600, 0.26, 0.2),
      out: (a, t) => sweep(a, t, 2200, 300, 0.3, 0.18),
      pop: (a, t) => tone(a, t, 'sine', 520, 920, 0.11, 0.22),
      click: (a, t) => { tone(a, t, 'square', 1300, 900, 0.035, 0.1, 0.002); sweep(a, t, 3000, 3000, 0.03, 0.06); },
      tick: (a, t) => tone(a, t, 'triangle', 1700 + Math.random() * 200, 1700, 0.03, 0.09, 0.002),
      draw: (a, t) => tone(a, t, 'triangle', 600, 1250, 0.09, 0.14),
      ding: (a, t) => { tone(a, t, 'sine', 880, 880, 0.5, 0.2); tone(a, t + 0.01, 'sine', 1320, 1320, 0.45, 0.12); }
    };
    return { get on() { return on; }, set(v) { on = !!v; if (on) ensure(); }, play(type) { if (!on) return; const a = ensure(); if (!a) return; (T[type] || T.pop)(a, a.currentTime); } };
  })();
  window.PSFX = SFX;

  /* 從時間軸自動推出音效時間點（逐格渲染時也用同樣方式，所以提示詞要求 AI 這樣做） */
  function autoCues(tl) {
    const kids = tl.getChildren(false, true, false).sort((a, b) => a.startTime() - b.startTime());
    if (!kids.length) return [];
    const exitStart = Math.max(...kids.map(c => c.startTime()));
    const cues = []; let lastEnt = -1, lastTick = -1;
    kids.forEach(c => {
      const t = c.startTime(), v = c.vars || {};
      if (t >= exitStart - 0.001 && c.duration() > 0 && v.opacity === 0) { cues.push([t, 'out']); return; }
      if (v.display) { if (t - lastTick >= 0.09) { cues.push([t, 'tick']); lastTick = t; } return; }
      if (c.duration() <= 0) return;
      const ent = v.opacity !== undefined || v.scale !== undefined || v.scaleX !== undefined || v.scaleY !== undefined || v.y !== undefined || v.x !== undefined || v.strokeDashoffset !== undefined || v.clipPath !== undefined;
      if (ent) { if (t - lastEnt >= 0.2) { cues.push([t, v.strokeDashoffset !== undefined ? 'draw' : (v.x !== undefined || v.y !== undefined) ? 'whoosh' : 'pop']); lastEnt = t; } return; }
      if (v.onUpdate && t - lastTick >= 0.25) { cues.push([t, 'tick']); lastTick = t; }
    });
    return cues;
  }
  window.__PD = { D, h, s, lines, rgba, FONT, mkTl, SFX, finish, PAL, colorOf, heartSvg, pixiDemo, rng };

  /* 統一介面：{play, poster, pause, destroy}。opts.sound = true 時，預覽播放才會發出音效 */
  window.PDEMO = function (id, root, v, W, H, opts) {
    const r = D[id](root, v, W, H);
    if (r.pixi) return r.api;
    const tl = r.tl, poster = Math.min(r.poster, tl.duration() - 0.01), snd = !!(opts && opts.sound);
    let playing = false;
    const cues = r.cues || autoCues(tl);
    cues.forEach(([t, type]) => tl.call(() => { if (snd && playing) SFX.play(type); }, null, t));
    const bg = r.bg;
    return {
      cues,
      play() { playing = true; if (bg) bg.play(); tl.repeat(-1).repeatDelay(0.8).restart(); },
      poster() { playing = false; if (bg) bg.poster(); tl.repeat(0).pause(); tl.seek(poster, false); },
      pause() { playing = false; if (bg) bg.pause(); tl.pause(); },
      destroy() { playing = false; tl.kill(); if (bg) bg.destroy(); }
    };
  };
})();
