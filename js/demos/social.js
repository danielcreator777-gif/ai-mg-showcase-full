/* ===== 社群直式 9:16 ===== */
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
  /* 依實際筆畫像素把文字置中（字身框不等於筆畫位置，像「!」「≠」或有字距的字串會偏一邊） */
  const inkFix = (h, o) => {
    try {
      const par = o.parent, keep = [o.x, o.y, o.scale.x, o.scale.y, o.rotation];
      if (par) par.removeChild(o);
      o.position.set(0, 0); o.scale.set(1); o.rotation = 0; o.pivot.set(0, 0);
      const b = o.getLocalBounds(), R = Math.ceil(Math.max(Math.abs(b.minX), Math.abs(b.maxX), Math.abs(b.minY), Math.abs(b.maxY))) + 8;
      const box = new PIXI.Container(); box.addChild(new PIXI.Graphics().rect(-R, -R, R * 2, R * 2).fill({ color: 0, alpha: .002 })); box.addChild(o);
      const { pixels, width, height } = MG.app.renderer.extract.pixels({ target: box, resolution: 1 });
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      box.removeChild(o); box.destroy({ children: true });
      if (x1 >= 0) o.pivot.set((x0 + x1) / 2 - width / 2, (y0 + y1) / 2 - height / 2);
      o.position.set(keep[0], keep[1]); o.scale.set(keep[2], keep[3]); o.rotation = keep[4];
      if (par) par.addChild(o);
    } catch (e) { }
    return o;
  };
  const TC = (h, str, size, o = {}) => inkFix(h, h.T(str, size, o));
  const C = (h, str, size, o = {}) => { const c = h.chars(str, size, o); c.items.forEach(x => vfix(h, x, size, o.w)); return c; };
  const lum = c => ((c >> 16 & 255) * .299 + (c >> 8 & 255) * .587 + (c & 255) * .114);
  const on = (c, t) => lum(c) > 160 ? t.dark : 0xFFFFFF;            // 色塊上的文字色
  const vis = (c, t) => lum(c) > 200 ? t.c1 : c;                       // 放在白色上的強調色
  const deep = c => { let k = 0, x = c; while (lum(x) > 115 && k < 8) { x = mix(x, 0, .12); k++; } return x; };   // 白底上的可讀文字色
  const mix = (a, b, k) => { const f = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
  const fitW = (o, real, max) => { if (real > max) o.scale.set(max / real); return Math.min(real, max); };
  const heart = (g, s, color) => g.circle(-s * .5, -s * .15, s * .55).circle(s * .5, -s * .15, s * .55).poly([-s * 1.02, 0, s * 1.02, 0, 0, s * 1.1]).fill(color);
  /* 一行逐字，key 標記的字可用不同大小與顏色；回傳容器（整排置中於 0,0），items 各字含 .key */
  const rich = (h, segs, size, o, ks = 1.25) => {
    const c = new PIXI.Container(); const items = []; let x = 0; const gap = o.gap ?? 2;
    for (const [str, key] of segs) for (const ch of [...str]) {
      const sz = key ? size * ks : size;
      const tx = T(h, ch, sz, { ...o, fill: 0xFFFFFF }); tx.key = key;
      const w = ch === ' ' ? sz * .35 : Math.max(sz * .3, mw(h, ch, sz, o.w || 700));
      tx.x = x + w / 2; x += w + gap; tx.hx = tx.x; c.addChild(tx); items.push(tx);
    }
    items.forEach(it => { it.x -= (x - gap) / 2; it.hx = it.x; });
    c.items = items; c.w = x - gap; return c;
  };
  /* 「文字【關鍵字】文字」→ [[str,false],[str,true]...] */
  const segBrackets = s => { const out = []; String(s).split(/(【[^】]*】)/).forEach(p => { if (!p) return; if (p.startsWith('【')) out.push([p.slice(1, -1), true]); else out.push([p, false]); }); return out; };
  const segKey = (s, k) => { if (!k || !s.includes(k)) return [[s, false]]; const out = []; s.split(k).forEach((p, i, a) => { if (p) out.push([p, false]); if (i < a.length - 1) out.push([k, true]); }); return out; };
  const pop = (t, c) => lum(c) > 110 ? c : mix(c, 0xFFFFFF, .55);   // 深色底／影片上看得清楚的強調色

  /* =============================== 11. Hook 開頭大標 =============================== */
  MG.add({
    id: 'hook-title', cat: 'social', title: '直式 Hook 開頭大標', sub: '前 1 秒大字砸入、關鍵字變色，頂部進度條。',
    use: 'Reels／Shorts 開頭第一秒抓住目光的大標題。', fit: '社群短影音、節目精華直式版', dur: 4, ratio: '9:16', bg: 'bg_v_street', theme: 'shorts',
    tags: ['GSAP stagger', '衝擊縮放', '關鍵字變色', '進度條'],
    fields: [
      { k: 'title', label: '大標（每行一句）', v: '每天 5 分鐘\n讓禱告\n改變你的一天', type: 'textarea' },
      { k: 'key', label: '變色關鍵字', v: '改變' },
      { k: 'tag', label: '底部標籤', v: '#每日靈修' },
    ],
    prompt: `1. 1080×1920 直式，透明背景疊在影片上；頂部（y 110）一條圓角進度條，白色半透明底軌，強調色進度依時間 0→100% 等速增加。
2. 大標每行一句、置中，字級依最長一行自動計算（最大 150px），白字＋深色粗描邊＋陰影。
3. 0–0.7 秒：每行從 2.4 倍大、透明「砸」進畫面縮回 1 倍（0.3 秒 power4.out），行與行間隔 0.2 秒；每次落下整個畫面輕微震動 0.15 秒。
4. 1.0 秒：關鍵字逐字變成強調色並彈大到 1.18 倍（back.out(3)），後方放射狀強調色光芒展開。
5. 1.4 秒：底部標籤膠囊彈出。待機：大標輕微呼吸，關鍵字光芒緩慢旋轉。`,
    build(s, f, t, tl, h) {
      const lines = h.lines(f.title).slice(0, 4), keyC = pop(t, t.acc);
      const maxLen = Math.max(...lines.map(l => mw(h, l, 100, 800, 4) / 100));
      const size = Math.min(150, 840 / maxLen), lh = size * 1.28;
      const g = new PIXI.Container(); g.x = h.cx; g.y = 820; s.addChild(g);
      const rays = new PIXI.Graphics(); g.addChild(rays);
      const rows = lines.map((l, i) => {
        const r = rich(h, segKey(l, f.key), size, { w: 800, stroke: t.dark, sw: size * .13, shadow: true, sa: .5 }, 1); r.y = (i - (lines.length - 1) / 2) * lh; g.addChild(r); return r;
      });
      const keys = rows.flatMap(r => r.items.filter(x => x.key));
      let kc = { x: 0, y: 0 };
      if (keys.length) { kc = { x: keys.reduce((a, k) => a + k.x, 0) / keys.length, y: keys[0].parent.y }; }
      rays.x = kc.x; rays.y = kc.y; rays.alpha = 0;
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = a + .12; rays.poly([0, 0, Math.cos(a) * 420, Math.sin(a) * 420, Math.cos(b) * 420, Math.sin(b) * 420]).fill({ color: keyC, alpha: .35 }); }
      rows.forEach((r, i) => {
        tl.fromTo(r, { sc: 2.4, alpha: 0 }, { sc: 1, alpha: 1, duration: .3, ease: 'power4.out' }, .05 + i * .2);
      });
      keys.forEach((k, i) => {
        tl.set(k, { tint: keyC }, 1 + i * .06);
        tl.fromTo(k, { sc: 1 }, { sc: 1.18, duration: .4, ease: 'back.out(3)' }, 1 + i * .06);
      });
      tl.fromTo(rays, { alpha: 0, sc: .2 }, { alpha: 1, sc: 1, duration: .5, ease: 'power3.out' }, 1);
      /* 標籤 */
      const tg = new PIXI.Container(); tg.x = h.cx; tg.y = 820 + lines.length * lh / 2 + 150; s.addChild(tg);
      const tw = mw(h, f.tag, 52, 800, 3) + 80;
      tg.addChild(h.R(tw, 96, t.acc, { r: 48, c: true, stroke: 0xFFFFFF, sw: 5 }));
      const tt = T(h, f.tag, 52, { w: 800, fill: on(t.acc, t), ls: 3 }); tg.addChild(tt); fitW(tt, tw - 80, 860);
      tl.fromTo(tg, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, 1.4);
      /* 進度條 */
      const pw = h.W - 140, bar = new PIXI.Graphics(); bar.x = 70; bar.y = 110; s.addChild(bar);
      tl.set({}, {}, 4);
      h.tick(tt0 => {
        bar.clear().roundRect(0, 0, pw, 14, 7).fill({ color: 0xFFFFFF, alpha: .35 });
        const k = Math.min(1, tt0 / 4); if (k > 0) bar.roundRect(0, 0, Math.max(14, pw * k), 14, 7).fill(keyC);
        let sh = 0; for (let i = 0; i < lines.length; i++) { const d = tt0 - (.05 + i * .2) - .12; if (d > 0 && d < .15) sh = Math.sin(d * 120) * 10 * (1 - d / .15); }
        g.x = h.cx + sh;
        if (tt0 > 1.5) { g.scale.set(1 + Math.sin((tt0 - 1.5) * 2.5) * .015); rays.rotation = (tt0 - 1.5) * .25; }
      });
    },
    thumbT: 2,
  });

  /* =============================== 12. 留言卡片 =============================== */
  MG.add({
    id: 'comment-cards', cat: 'social', title: '留言卡片堆疊', sub: '觀眾留言卡一張張彈出往上堆疊，附愛心數。',
    use: '短影音中呈現觀眾回饋、見證留言、問答互動。', fit: '社群短影音、節目回饋單元', dur: 7, ratio: '9:16', bg: 'bg_v_sky', theme: 'goodtv',
    tags: ['GSAP timeline', '堆疊位移', '自動換行', 'back.out 彈出'],
    fields: [
      { k: 'head', label: '標題', v: '大家怎麼說？' },
      { k: 'list', label: '留言（每行一則）', v: '這段話好感動，謝謝分享！\n今天心情很低落，聽完覺得被安慰了\n每天早上都會跟著一起禱告\n轉傳給媽媽了，她也很喜歡\n願神祝福每一個正在看的人', type: 'textarea' },
    ],
    prompt: `1. 1080×1920 直式，透明背景；上方強調色膠囊標題（56px）。
2. 留言卡：白色圓角卡（寬 940），左側彩色圓形頭像，只放一個英文字母示意（A、B、C…），右側「觀眾 A」小字與留言內容（40px，自動換行），右下角愛心＋數字。
3. 0.6 秒起每 1 秒彈出一張：新卡從下方 120px、0.85 倍放大彈入（0.5 秒 back.out(1.6)）放在底部，上面的舊卡同時往上推（0.5 秒 power3.out），超出上方範圍的舊卡淡出。
4. 卡片出現 0.3 秒後，右下愛心彈跳一下、數字淡入。
5. 待機：卡片輕微上下浮動。`,
    build(s, f, t, tl, h) {
      const items = h.lines(f.list).slice(0, 8);
      const hd = new PIXI.Container(); hd.x = h.cx; hd.y = 300; s.addChild(hd);
      const hw = mw(h, f.head, 56, 800, 4) + 100;
      hd.addChild(h.R(hw, 110, t.acc, { r: 55, c: true, stroke: 0xFFFFFF, sw: 6 }));
      const ht = T(h, f.head, 56, { w: 800, fill: on(t.acc, t), ls: 4 }); hd.addChild(ht); fitW(ht, hw - 100, 860);
      tl.fromTo(hd, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2.2)' }, .1);
      const CW = 940, TW = 720, FS = 40, LH = FS * 1.4;
      const wrap = str => { const out = []; let cur = ''; for (const ch of [...str]) { if (mw(h, cur + ch, FS, 400) > TW) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out.slice(0, 3); };
      const avC = [t.c1, t.c2, t.acc, h.mix(t.c1, t.acc, .5), t.dark];
      const cards = items.map((txt, i) => {
        const ls = wrap(txt), ch = 30 + 50 + ls.length * LH + 40;
        const c = new PIXI.Container(); c.x = h.cx; s.addChild(c); c.hh = ch;
        const body = new PIXI.Container(); body.x = -CW / 2; body.y = -ch / 2; c.addChild(body);
        body.addChild(Object.assign(h.R(CW, ch, 0x000000, { r: 28, a: .25 }), { x: 6, y: 10 }));
        body.addChild(h.R(CW, ch, 0xFFFFFF, { r: 28 }));
        const col = avC[i % avC.length], L = String.fromCharCode(65 + i);
        const av = h.circle(44, col); av.x = 74; av.y = 76; body.addChild(av);
        const at = T(h, L, 44, { w: 800, fill: on(col, t) }); at.x = 74; at.y = 76; body.addChild(at);
        const nm = T(h, '觀眾 ' + L, 32, { w: 700, fill: 0x7A8090, anchor: [0, .5] }); nm.x = 150; nm.y = 52; body.addChild(nm);
        const tx = T(h, ls.join('\n'), FS, { w: 400, fill: 0x1E2330, anchor: [0, 0], align: 'left', lh: 1.4 }); tx.anchor.y = 0; tx.x = 150; tx.y = 78; body.addChild(tx);
        const hc = new PIXI.Container(); hc.x = CW - 120; hc.y = 46; body.addChild(hc);
        const hg = heart(new PIXI.Graphics(), 13, 0xF0506E); hc.addChild(hg);
        const cnt = T(h, String(12 + ((i * 37) % 90)), 32, { w: 700, fill: 0x7A8090, anchor: [0, .5] }); cnt.x = 26; cnt.y = 2; hc.addChild(cnt);
        c.alpha = 0; c.hg = hg; c.cnt = cnt; return c;
      });
      /* 版面：最新一張在底部，舊的往上推 */
      const BOTTOM = 1760, TOP = 420, GAP = 30;
      cards.forEach((c, i) => {
        const at = .6 + i * 1;
        let yb = BOTTOM;
        for (let j = i; j >= 0; j--) {
          const cj = cards[j], y = yb - cj.hh / 2; yb -= cj.hh + GAP;
          if (j === i) { tl.fromTo(cj, { y: y + 120, sc: .85, alpha: 0 }, { y, sc: 1, alpha: 1, duration: .5, ease: 'back.out(1.6)' }, at); cj.baseY = y; }
          else tl.to(cj, { y, alpha: y - cj.hh / 2 < TOP ? 0 : 1, duration: .5, ease: 'power3.out' }, at);
        }
        tl.fromTo(c.hg, { sc: 0 }, { sc: 1, duration: .45, ease: 'back.out(4)' }, at + .3);
        tl.fromTo(c.cnt, { alpha: 0 }, { alpha: 1, duration: .3 }, at + .35);
      });
      tl.set({}, {}, 7);
      h.tick(tt => { cards.forEach((c, i) => { c.pivot.y = tt > .6 + i + .6 ? Math.sin(tt * 1.8 + i) * 4 : 0; }); });
    },
    thumbT: 4.8,
  });

  /* =============================== 13. 直式字幕 =============================== */
  MG.add({
    id: 'vertical-subtitle', cat: 'social', title: '直式強調字幕', sub: '一句一句出現，【關鍵字】用強調色放大。',
    use: '短影音的大字幕，強調講者的重點字詞。', fit: '社群短影音、講道精華、見證短片', dur: 8, ratio: '9:16', bg: 'bg_v_street', theme: 'goodtv',
    tags: ['逐字彈入', '關鍵字放大', '時間切換', '描邊字'],
    fields: [{ k: 'lines', label: '字幕（每行一句，關鍵字用【】）', v: '你不是一個人在走\n神的愛【從不缺席】\n在最軟弱的時候\n祂就是你的【力量】', type: 'textarea' }],
    prompt: `1. 1080×1920 直式，透明背景；字幕放在畫面中下方（y 約 1380），白字 80px、深色粗描邊與陰影，太長自動縮小到 940px 寬內。
2. 字幕以「【】」標記關鍵字：關鍵字用強調色、放大 1.3 倍，字的下緣襯一條圓角強調色螢光筆線。
3. 每句平均分配時間：進場時一般字逐字由下往上彈入（0.3 秒 back.out，間隔 0.03 秒），接著關鍵字從 0 放大彈出到 1.15 再回 1（back.out(3)），螢光筆底由左往右刷出。
4. 每句結束前 0.25 秒整句往上淡出，下一句接著進場。
5. 字幕下方有小圓點指示目前是第幾句。`,
    build(s, f, t, tl, h) {
      const L = h.lines(f.lines).slice(0, 8), n = Math.max(1, L.length), slot = (8 - .3) / n, keyC = pop(t, t.acc), Y = 1380;
      L.forEach((str, i) => {
        const r = rich(h, segBrackets(str), 80, { w: 800, stroke: t.dark, sw: 11, shadow: true, sa: .55 }, 1.3); r.x = h.cx; r.y = Y; r.alpha = 0;
        if (r.w > 940) r.scale.set(940 / r.w);
        const ks = r.items.filter(x => x.key);
        if (ks.length) {
          const x0 = Math.min(...ks.map(k => k.x)) - 66, x1 = Math.max(...ks.map(k => k.x)) + 46;
          const hl = h.R(x1 - x0, 18, keyC, { r: 9, a: .95 }); hl.x = x0; hl.y = 70; r.addChildAt(hl, 0); hl.sx = 0;
          r.hl = hl;
        }
        s.addChild(r);
        const at = .15 + i * slot;
        tl.set(r, { alpha: 1, y: Y }, at);
        const nk = r.items.filter(x => !x.key);
        nk.forEach((c, j) => tl.fromTo(c, { alpha: 0, y: 40 }, { alpha: 1, y: 0, duration: .3, ease: 'back.out(2)' }, at + j * .03));
        ks.forEach((c, j) => { c.tint = keyC; tl.fromTo(c, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(3)' }, at + nk.length * .03 + .05 + j * .05); });
        if (r.hl) tl.to(r.hl, { sx: 1, duration: .35, ease: 'power2.out' }, at + nk.length * .03 + .1);
        if (i < n - 1) tl.to(r, { alpha: 0, y: Y - 40, duration: .25, ease: 'power2.in' }, at + slot - .25);
      });
      /* 句數指示點 */
      const dots = new PIXI.Graphics(); dots.x = h.cx; dots.y = Y + 150; s.addChild(dots);
      tl.set({}, {}, 8);
      h.tick(tt => {
        const cur = Math.min(n - 1, Math.floor(Math.max(0, tt - .15) / slot));
        dots.clear();
        for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 34; dots.circle(x, 0, i === cur ? 10 : 7).fill({ color: i === cur ? keyC : 0xFFFFFF, alpha: i === cur ? 1 : .55 }); }
        dots.alpha = Math.min(1, tt * 3);
      });
    },
    thumbT: 2.6,
  });

  /* =============================== 14. 追蹤 CTA =============================== */
  MG.add({
    id: 'follow-cta', cat: 'social', title: '結尾追蹤 CTA', sub: '按讚、分享、追蹤三個圖示依序被點亮。',
    use: '短影音最後 3–5 秒，提醒觀眾按讚、分享、追蹤帳號。', fit: '社群短影音、節目精華直式版', dur: 6, ratio: '9:16', alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['程式繪製圖示', '點擊回饋', '粒子爆開', 'stagger'],
    fields: [
      { k: 'title', label: '標題', v: '喜歡這支影片嗎？' },
      { k: 'sub', label: '副標', v: '按讚・分享・追蹤\n一起把好消息傳出去' , type: 'textarea' },
      { k: 'l1', label: '圖示1文字', v: '按讚' }, { k: 'l2', label: '圖示2文字', v: '分享' }, { k: 'l3', label: '圖示3文字', v: '追蹤' },
      { k: 'handle', label: '帳號', v: '@goodtv' },
    ],
    prompt: `1. 1080×1920 直式滿版，主色→副色直向漸層背景，幾顆白色柔光緩慢漂浮。
2. 0.2 秒：標題（84px 白色粗體）逐字彈出；0.7 秒副標（46px）淡入。
3. 1.0 秒起：三個白色圓形按鈕（直徑 220px）依序彈入（back.out(2)，間隔 0.15 秒），圖示全部用程式繪製：大拇指（按讚）、三點連線（分享）、人像加號（追蹤）；下方文字標籤。
4. 2.2／2.9／3.6 秒：白色觸控圓點依序點到三個按鈕；被點的按鈕縮到 0.85 倍再回彈 1.1→1，底色變強調色、圖示變白，周圍 10 顆小圓點爆開；追蹤的加號變成勾號。
5. 4.2 秒：底部帳號膠囊彈出。待機：三個按鈕輪流輕微上下浮動。`,
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .15), h.mix(t.c2, 0, .35)], { dir: 'v' }));
      const rnd = MG.rng(9);
      for (let i = 0; i < 14; i++) { const g = h.glow(40 + rnd() * 60, 0xFFFFFF, .18); g.anchor.set(.5); const x = rnd() * h.W, y = rnd() * h.H, ph = rnd() * 6; s.addChild(g); h.tick(tt => { g.x = x + Math.sin(tt * .4 + ph) * 30; g.y = y - ((tt * 20 + ph * 50) % 300) + 150; }); }
      const bgMid = h.mix(h.mix(t.c1, 0, .15), h.mix(t.c2, 0, .35), .4), txC = on(bgMid, t);
      const ti = C(h, f.title, 84, { w: 800, fill: txC, ls: 2, shadow: lum(bgMid) < 160 }); ti.x = h.cx; ti.y = 520; s.addChild(ti);
      if (ti.w > 960) ti.sc = 960 / ti.w;
      ti.items.forEach((c, i) => tl.fromTo(c, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .4, ease: 'back.out(3)' }, .2 + i * .04));
      const sb = T(h, f.sub, 46, { w: 700, fill: txC, lh: 1.5 }); sb.x = h.cx; sb.y = 700; s.addChild(sb); fitW(sb, sb.width, 960);
      tl.fromTo(sb, { alpha: 0, y: 730 }, { alpha: .95, y: 700, duration: .5, ease: 'power2.out' }, .7);
      const iconC = lum(t.c1) > 160 ? t.dark : t.c1, pressC = t.acc, pressI = on(t.acc, t);
      const W = 0xFFFFFF;
      const draw = [
        g => g.roundRect(-52, -2, 22, 58, 5).fill(W).roundRect(-24, -2, 72, 58, 12).fill(W).poly([-24, 6, -6, -44, 6, -54, 18, -48, 16, -26, 10, 2]).fill(W),
        g => g.moveTo(26, -32).lineTo(-26, 0).lineTo(26, 32).stroke({ width: 9, color: W }).circle(26, -32, 17).circle(-26, 0, 17).circle(26, 32, 17).fill(W),
        g => g.circle(-14, -24, 24).fill(W).roundRect(-56, 6, 84, 46, 23).fill(W),
      ];
      const labels = [f.l1, f.l2, f.l3], X = [220, 540, 860], IY = 1060;
      const btns = X.map((x, i) => {
        const b = new PIXI.Container(); b.x = x; b.y = IY; s.addChild(b);
        const ring = h.circle(110, W); b.addChild(ring);
        const icon = draw[i](new PIXI.Graphics()); icon.tint = iconC; b.addChild(icon);
        let plus, chk;
        if (i === 2) {
          plus = new PIXI.Graphics().rect(30, -22, 36, 10).rect(43, -35, 10, 36).fill(W); plus.tint = iconC; b.addChild(plus);
          chk = new PIXI.Graphics().moveTo(30, -18).lineTo(42, -6).lineTo(64, -32).stroke({ width: 9, color: W, cap: 'round', join: 'round' }); chk.alpha = 0; b.addChild(chk);
        }
        const burst = new PIXI.Graphics(); b.addChild(burst);
        const lb = T(h, labels[i], 48, { w: 800, fill: txC }); lb.x = x; lb.y = IY + 175; s.addChild(lb); fitW(lb, mw(h, labels[i], 48, 800), 290);
        const at = 1 + i * .15;
        tl.fromTo(b, { sc: 0 }, { sc: 1, duration: .55, ease: 'back.out(2)' }, at);
        tl.fromTo(lb, { alpha: 0, y: IY + 205 }, { alpha: 1, y: IY + 175, duration: .4 }, at + .2);
        const pt = 2.2 + i * .7;
        tl.to(b, { sc: .85, duration: .1, ease: 'power2.in' }, pt).to(b, { sc: 1.1, duration: .2, ease: 'power2.out' }, pt + .1).to(b, { sc: 1, duration: .3, ease: 'back.out(2)' }, pt + .3);
        tl.set(ring, { tint: pressC }, pt + .1); tl.set(icon, { tint: pressI }, pt + .1);
        if (i === 2) { tl.set(plus, { alpha: 0 }, pt + .1); tl.set(chk, { alpha: 1, tint: pressI }, pt + .1); }
        h.tick(tt => {
          burst.clear();
          const k = (tt - pt - .1) / .6;
          if (k > 0 && k < 1) for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; burst.circle(Math.cos(a) * (120 + k * 70), Math.sin(a) * (120 + k * 70), 9 * (1 - k)).fill(j % 2 ? pressC : W); }
          if (tt > 4.4) b.y = IY + Math.sin(tt * 2.4 - i * 1.1) * 8;
        });
        return b;
      });
      /* 觸控點 */
      const tap = new PIXI.Container(); s.addChild(tap);
      tap.addChild(h.circle(34, W, { a: .5 })); tap.addChild(h.circle(20, W, { a: .9, stroke: 0x000000, sw: 2 }));
      tap.alpha = 0; tap.x = 700; tap.y = 1500;
      tl.to(tap, { alpha: 1, duration: .2 }, 1.8);
      X.forEach((x, i) => { const pt = 2.2 + i * .7; tl.to(tap, { x: x + 40, y: IY + 50, duration: .35, ease: 'power2.inOut' }, pt - .38); tl.to(tap, { sc: .75, duration: .1 }, pt).to(tap, { sc: 1, duration: .15 }, pt + .1); });
      tl.to(tap, { alpha: 0, y: '+=80', duration: .4 }, 4);
      /* 帳號 */
      const hd = new PIXI.Container(); hd.x = h.cx; hd.y = 1500; s.addChild(hd);
      const hw = mw(h, f.handle, 56, 800, 3) + 110;
      hd.addChild(h.R(hw, 110, W, { r: 55, c: true }));
      const ht = T(h, f.handle, 56, { w: 800, fill: iconC, ls: 3 }); hd.addChild(ht); fitW(ht, hw - 110, 860);
      tl.fromTo(hd, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, 4.2);
      tl.set({}, {}, 6);
    },
    thumbT: 4.8,
  });

  /* =============================== 15. 澄清聲明（直式長版，依配音對時） =============================== */
  /* 各段配音長度（秒，out/vo/seg/s1–s8.wav）→ 場景邊界 B 與配音起點 VS；混音腳本用 MG.clarifyT 取同一組時間 */
  const CN_VO = [5.63, 13.34, 9.52, 9.89, 10.66, 11.76, 9.31, 6.74];
  const CN_LEAD = [0.8, .5, .5, .5, .5, .5, .5, .5];
  const CN_B = [0];
  CN_VO.forEach((v, i) => CN_B.push(+(CN_B[i] + CN_LEAD[i] + v + (i === 7 ? 2.6 : .8)).toFixed(2)));
  const CN_VS = CN_VO.map((v, i) => +(CN_B[i] + CN_LEAD[i]).toFixed(2));
  /* 旁白關鍵字時間（秒，段內）：變造＝第 2 段；授權／推薦／背書＝第 4 段；停止／移除／更正＝第 5 段 */
  const CN_W = { bianzao: 7.71, shouquan: 1.13, tuijian: 2.07, beishu: 2.69, tingzhi: 3.79, yichu: 4.79, gengzheng: 5.95 };
  MG.clarifyT = { B: CN_B, VS: CN_VS, VO: CN_VO, W: CN_W };
  MG.add({
    id: 'clarify-notice', cat: 'social', title: '直式澄清聲明', sub: '警示片頭、事件說明、三點聲明、查證管道、協助查核、片尾署名；內文逐字跟讀配音。',
    use: '官方澄清、闢謠、防詐提醒等需要完整閱讀的聲明短影音。', fit: 'GOODTV 官方社群、各節目粉專', dur: CN_B[8], hold: 0, ratio: '9:16', alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['分段場景', '逐字跟讀', '螢光筆標記', '故障變造效果'],
    assets: ['assets/notice/goodtv_logo.png'],
    fields: [
      { k: 'org', label: '署名', v: 'GOODTV 好消息電視台' },
      { k: 'big', label: '大標', v: '澄清聲明' },
      { k: 'sub', label: '副標（兩行）', v: '節目圖片遭變造\n請勿誤信不實內容', type: 'textarea' },
      { k: 'photo', label: '示意圖說明', v: '《真情部落格》節目畫面' },
      { k: 'b0', label: '事件說明（【】＝標記）', v: '「E創傳媒」網站刊載涉及「水夢同行」、「生態成長藍圖」之文章，使用本台【《真情部落格》節目圖片變造】，【虛構人物身分與故事】，可能使大眾誤認為本台節目內容。', type: 'textarea' },
      { k: 'h1', label: '第一點標題', v: '相關圖文不符原節目內容' },
      { k: 'b1', label: '第一點內容', v: '該文章所使用的變造圖片，虛構人物身分與故事敘述，【並非本台原節目《真情部落格》所呈現的內容】，請勿將其視為 GOODTV 的採訪或報導。', type: 'textarea' },
      { k: 'h2', label: '第二點標題', v: '本台未授權，亦未推薦或背書' },
      { k: 'b2', label: '第二點內容', v: 'GOODTV【未授權】上述圖片之變造及使用，亦未參與該文章之製作。文中提及的計畫、公益活動及數位資產相關內容，【皆與本台無關，勿遭詐騙】。', type: 'textarea' },
      { k: 'h3', label: '第三點標題', v: '請停止使用及散布不實圖文' },
      { k: 'b3', label: '第三點內容', v: '本台嚴正要求相關刊載及轉載者，【立即停止使用、移除相關不實圖文並予以更正】。對於損害本台及節目相關人員權益之行為，本台保留依法追究之權利。', type: 'textarea' },
      { k: 'h4', label: '查證標題', v: '看到帶有 GOODTV 標誌\n或節目畫面的資訊', type: 'textarea' },
      { k: 'w4', label: '查證警語', v: '切勿僅憑節目圖片\n即相信相關宣傳或進行金錢往來', type: 'textarea' },
      { k: 'h5', label: '協助查核標題', v: '發現類似內容？' },
      { k: 'b5', label: '分享呼籲', v: '也請分享本篇澄清聲明\n避免不實資訊持續流傳', type: 'textarea' },
      { k: 'end', label: '結語（兩行）', v: '感謝大家共同守護真實\n尊重每一位節目參與者的生命故事', type: 'textarea' },
    ],
    prompt: `1. 1080×1920 直式滿版，深藍漸層背景、緩慢飄動的光點；分 8 段場景，每段長度依該段配音決定，淡入淡出。
2. 片頭：紅色警示三角彈入並震動，Logo 白底板，「澄清聲明」逐字砸入後持續波動，副標兩行逐字彈出，底部黃黑警示帶持續橫移。
3. 片頭後頂部固定：紅色「澄清聲明」膠囊（光澤循環掃過）＋Logo，下方 6 段進度條；底部署名小字。
4. 每段標題逐字彈出後持續輕微波浪；白色內文卡浮動，內文依配音速度逐字出現，【】關鍵字跟著逐字畫出黃色螢光筆。
5. 事件說明：示意節目畫面框故障抖動、紅藍錯位、裂痕、掃描線，紅色「變造」印章砸上後持續脈動。
6. 三點聲明：數字圓章外圈虛線旋轉；示意圖（原節目≠變造圖文／授權推薦背書被劃掉／停止標誌）持續浮動或脈動。
7. 查證管道與協助查核：圖示卡在旁白念到時依序彈出，之後輪流放大強調；箭頭持續彈跳。
8. 片尾：結語逐字出現、分隔線展開、Logo 放大淡入，周圍星光閃爍。`,
    build(s, f, t, tl, h) {
      const W = h.W, H = h.H, CX = h.cx, B = CN_B, VS = CN_VS, VO = CN_VO; MG.clarifyKeys = [];
      const RED = 0xE5484D, YEL = 0xFFD84D, INK = 0x14233F, WHITE = 0xFFFFFF, MARK = 0xFFE36E, OK = 0x2BB673;
      const rng = MG.rng(7);
      /* Logo 白色底板（Logo 為藍色，深底上要加底板） */
      const logoPlate = (lw, padX = 40, padY = 26) => {
        const c = new PIXI.Container(), lg = h.img('assets/notice/goodtv_logo.png', { w: lw });
        const ph = lg.height + padY * 2; c.addChild(h.R(lw + padX * 2, ph, WHITE, { r: Math.min(40, ph / 2), c: true })); c.addChild(lg);
        c.pw = lw + padX * 2; c.ph = ph; return c;
      };
      /* ---------- 背景 ---------- */
      s.addChild(h.grad(W, H, [0x163A86, 0x0C1E4A, 0x070F26], { dir: 'v' }));
      const grid = new PIXI.Graphics(); s.addChild(grid);
      for (let i = -20; i < 30; i++) grid.moveTo(i * 90, 0).lineTo(i * 90 + 700, H);
      grid.stroke({ width: 2, color: WHITE, alpha: .035 });
      const glowA = h.glow(520, t.c2, .35); glowA.anchor.set(.5); s.addChild(glowA);
      const glowB = h.glow(420, RED, .16); glowB.anchor.set(.5); s.addChild(glowB);
      const dots = new PIXI.Graphics(); s.addChild(dots);
      const P = Array.from({ length: 36 }, () => ({ x: rng() * W, y: rng() * H, r: 2 + rng() * 4, v: 12 + rng() * 30, a: .15 + rng() * .35, ph: rng() * 6 }));
      h.tick(tt => {
        glowA.x = CX + Math.sin(tt * .25) * 260; glowA.y = 600 + Math.cos(tt * .2) * 200;
        glowB.x = CX - Math.sin(tt * .18) * 300; glowB.y = 1400 + Math.sin(tt * .3) * 160;
        grid.x = (tt * 6) % 90;
        dots.clear();
        P.forEach(p => { const y = ((p.y - tt * p.v) % H + H) % H; dots.circle(p.x + Math.sin(tt * .6 + p.ph) * 18, y, p.r).fill({ color: WHITE, alpha: p.a }); });
      });

      /* ---------- 工具 ---------- */
      const sceneAt = (t0, t1) => {
        const c = new PIXI.Container(); s.addChild(c);
        h.tick(tt => { c.visible = tt >= t0 - .001 && tt < t1; });
        if (t1 < 999) tl.to(c, { alpha: 0, duration: .45, ease: 'power2.in' }, t1 - .45);
        return c;
      };
      const rise = (o, at, dy = 50, d = .6) => tl.fromTo(o, { alpha: 0, y: o.y + dy }, { alpha: 1, y: o.y, duration: d, ease: 'power3.out' }, at);
      const popIn = (o, at, k = 2) => tl.fromTo(o, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .55, ease: `back.out(${k})` }, at);
      /* 待機：上下浮動（物件本身的 y 不能再被補間）、出場後輪流放大 */
      const bob = (o, from, amp = 8, sp = 1.6, ph = 0) => { const y0 = o.y; h.tick(tt => { o.y = y0 + (tt > from ? Math.sin((tt - from) * sp + ph) * amp : 0); }); };
      const pulse = (o, from, amp = .04, sp = 3, ph = 0) => h.tick(tt => { if (tt > from) o.scale.set(1 + Math.sin((tt - from) * sp + ph) * amp); });
      /* 膠囊上循環掃過的光澤 */
      /* 不用遮罩（遮罩會讓相鄰圖形破圖）：光帶只在膠囊中段直線範圍內移動，兩端淡入淡出 */
      const shine = (c, w, hh, period = 3.2, off = 0) => {
        const t2 = hh * .42, bw = Math.min(26, w * .06);
        const bar = new PIXI.Graphics().poly([-bw / 2 + t2 * .35, -t2, bw / 2 + t2 * .35, -t2, bw / 2 - t2 * .35, t2, -bw / 2 - t2 * .35, t2]).fill({ color: WHITE, alpha: .45 }); c.addChild(bar);
        const x0 = -w / 2 + hh * .55, x1 = w / 2 - hh * .55;
        h.tick(tt => { const k = (((tt + off) % period) + period) % period / period; bar.visible = k < .45; const q = k / .45; bar.x = x0 + q * (x1 - x0); bar.alpha = Math.sin(q * Math.PI); });
      };
      const pill = (str, size, bg, fg, padX = 50, hh = size * 1.9, sh = true) => {
        const c = new PIXI.Container(); const w = mw(h, str, size, 800, 2) + padX * 2;
        c.addChild(h.R(w, hh, bg, { r: hh / 2, c: true })); if (sh) shine(c, w, hh, 3.2, w * .01);
        const tx = TC(h, str, size, { w: 800, fill: fg, ls: 2 }); c.addChild(tx); c.w = w; return c;
      };
      /* 逐字標題：一字一字彈出，之後持續輕微波浪 */
      const headChars = (parent, str, size, y, at, fill = WHITE, maxW = 960) => {
        size = Math.min(size, maxW / (mw(h, str, 1, 800) * 1.04));
        const c = inkFix(h, C(h, str, size, { w: 800, fill, shadow: true })); c.x = CX; c.y = y; parent.addChild(c);
        const st = .05, end = at + c.items.length * st + .4;
        c.items.forEach((it, i) => tl.fromTo(it, { alpha: 0, sc: .3 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(2.5)' }, at + i * st));
        h.tick(tt => { c.y = y + (tt > end ? Math.sin((tt - end) * 1.8) * 4 : 0); });
        return c;
      };
      /* 內文：【】關鍵字＋自動換行（英數字與短引號不拆、避頭尾），每個字獨立物件 */
      const NOHEAD = '，。、；：！？」』）》〉…', NOTAIL = '「『（《〈';
      const richBlock = (text, size, maxW, fill = INK) => {
        const toks = [];
        segBrackets(text).forEach(([str, k]) => (str.match(/「[^」]{1,8}」|[A-Za-z0-9+]+|./gu) || []).forEach(x => toks.push({ s: x, k })));
        const tw = x => mw(h, x.s, size, x.k ? 800 : 400);
        const lines = []; let cur = [], w = 0;
        for (const x of toks) {
          const xw = tw(x);
          if (w + xw > maxW && cur.length) {
            if (NOHEAD.includes(x.s)) { cur.push(x); lines.push(cur); cur = []; w = 0; continue; }
            const carry = []; while (cur.length > 1 && NOTAIL.includes(cur[cur.length - 1].s)) carry.unshift(cur.pop());
            lines.push(cur); cur = carry; w = carry.reduce((a, y) => a + tw(y), 0);
          }
          cur.push(x); w += xw;
        }
        if (cur.length) lines.push(cur);
        const c = new PIXI.Container(), LH = size * 1.6; c.chars = []; c.marks = [];
        lines.forEach((ln, i) => {
          const row = new PIXI.Container(); row.y = i * LH; c.addChild(row);
          const runs = []; ln.forEach(x => { const r = runs[runs.length - 1]; if (r && r.k === x.k) r.toks.push(x); else runs.push({ k: x.k, toks: [x] }); });
          let x = 0;
          runs.forEach(r => {
            let m = null;
            if (r.k) { const rw = r.toks.reduce((a, y) => a + tw(y), 0); m = new PIXI.Graphics().rect(0, -size * .34, rw + 8, size * .8).fill(MARK); m.x = x - 4; row.addChild(m); m.n0 = c.chars.length; c.marks.push(m); }
            r.toks.forEach(tok => {
              const wt = tok.k ? 800 : 400, tokW = tw(tok), chs = [...tok.s], sum = chs.reduce((a, ch) => a + mw(h, ch, size, wt), 0);
              chs.forEach(ch => {
                const cw = mw(h, ch, size, wt) * tokW / sum;
                const tx = T(h, ch, size, { w: wt, fill: tok.k ? 0x8A1C1C : fill }); tx.x = x + cw / 2; row.addChild(tx); c.chars.push(tx); x += cw;
              });
            });
            if (m) m.n1 = c.chars.length;
          });
        });
        c.hh = (lines.length - 1) * LH + size; return c;
      };
      /* 白色內文卡：at 卡片進場；t0–t1 逐字出現（跟讀配音），螢光筆跟著字畫出；卡片內層持續浮動 */
      const bodyCard = (parent, text, cy, at, t0, t1, size = 50) => {
        const CW = 940, PAD = 60, b = richBlock(text, size, CW - PAD * 2);
        const ch = b.hh + PAD * 2 - 6;
        const card = new PIXI.Container(); card.x = CX; card.y = cy; parent.addChild(card);
        const inner = new PIXI.Container(); card.addChild(inner);
        inner.addChild(Object.assign(h.R(CW, ch, 0x000000, { r: 36, a: .3, c: true }), { y: 14 }));
        inner.addChild(h.R(CW, ch, WHITE, { r: 36, c: true }));
        inner.addChild(Object.assign(h.R(14, ch - 72, t.acc, { r: 7, c: true }), { x: -CW / 2 + 30 }));
        b.x = -CW / 2 + PAD + 6; b.y = -ch / 2 + PAD + size / 2 - 3; inner.addChild(b);
        rise(card, at, 80, .7); bob(inner, at + .7, 5, 1.3);
        const n = b.chars.length, step = Math.max(.025, (t1 - t0) / n);
        b.chars.forEach((c, i) => tl.fromTo(c, { alpha: 0, y: 14 }, { alpha: 1, y: 0, duration: .22, ease: 'power2.out' }, t0 + i * step));
        b.marks.forEach(m => { tl.fromTo(m, { sx: 0 }, { sx: 1, duration: Math.max(.3, (m.n1 - m.n0) * step), ease: 'none' }, t0 + m.n0 * step); MG.clarifyKeys.push([+(t0 + m.n0 * step).toFixed(2), +(t0 + m.n1 * step + .2).toFixed(2)]); });
        return card;
      };
      const warnTri = (sz, col = RED) => {
        const c = new PIXI.Container(), g = new PIXI.Graphics();
        g.poly([0, -sz, sz * 1.15, sz * .82, -sz * 1.15, sz * .82]).fill(col).stroke({ width: sz * .1, color: WHITE, join: 'round' });
        c.addChild(g); const ex = TC(h, '!', sz * 1.1, { w: 800, fill: WHITE }); ex.y = sz * .23; c.addChild(ex); return c;
      };
      /* 旋轉虛線圈 */
      const dashRing = (r, col, n = 14, w = 6) => {
        const g = new PIXI.Graphics();
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.moveTo(Math.cos(a) * r, Math.sin(a) * r).arc(0, 0, r, a, a + Math.PI / n * 1.1); }
        g.stroke({ width: w, color: col, cap: 'round' }); return g;
      };

      /* ======================= 0. 片頭 ======================= */
      const S0 = sceneAt(0, B[1]);
      const tri = warnTri(150); tri.x = CX; tri.y = 520; S0.addChild(tri);
      const triRing = h.circle(250, RED, { a: .18 }); triRing.x = CX; triRing.y = 540; S0.addChildAt(triRing, 0);
      popIn(tri, .15, 3); tl.fromTo(triRing, { sc: .3, alpha: 0 }, { sc: 1, alpha: 1, duration: .8, ease: 'power3.out' }, .2);
      const brand0 = logoPlate(480, 44, 30); brand0.x = CX; brand0.y = 810; S0.addChild(brand0); popIn(brand0, .5, 1.8);
      const big = inkFix(h, C(h, f.big, 196, { w: 800, fill: WHITE })); big.x = CX; big.y = 1020; S0.addChild(big);
      big.items.forEach((it, i) => tl.fromTo(it, { alpha: 0, sc: 2.2 }, { alpha: 1, sc: 1, duration: .32, ease: 'power4.out' }, .75 + i * .14));
      const bar0 = h.R(Math.min(980, big.width + 80), 14, RED, { r: 7, c: true }); bar0.x = CX; bar0.y = 1160; S0.addChild(bar0);
      tl.fromTo(bar0, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, 1.4);
      h.lines(f.sub).forEach((l, i) => headChars(S0, l, 84, 1280 + i * 120, 1.6 + i * .55, i === 0 ? YEL : WHITE));
      /* 警示帶 */
      const tape = new PIXI.Container(); tape.x = CX; tape.y = 1660; tape.rotation = -.06; S0.addChild(tape);
      const tg = new PIXI.Graphics(); tape.addChild(tg);
      tl.fromTo(tape, { sx: 0 }, { sx: 1, duration: .6, ease: 'power3.out' }, 2.4);
      h.tick(tt => {
        tg.clear().rect(-700, -46, 1400, 92).fill(YEL);
        const off = (tt * 120) % 120;
        for (let x = -760; x < 700; x += 120) tg.poly([x + off, -46, x + off + 60, -46, x + off + 4, 46, x + off - 56, 46]).fill(0x111111);
        const k = tt - .15; tri.rotation = k > .3 && k < 1.1 ? Math.sin(k * 40) * .06 * (1.1 - k) : 0;
        if (tt > 2.5) { tri.scale.set(1 + Math.sin((tt - 2.5) * 4) * .03); triRing.scale.set(1 + Math.sin((tt - 2.5) * 4 - .6) * .06); }
        big.y = 1020 + (tt > 2 ? Math.sin((tt - 2) * 1.8) * 5 : 0);
      });

      /* ======================= 固定：頂部／進度／底部署名 ======================= */
      const SEG = [1, 2, 3, 4, 5, 6].map(i => [B[i], B[i + 1]]);
      const top = new PIXI.Container(); s.addChild(top);
      h.tick(tt => { top.visible = tt >= B[1] && tt < B[7]; });
      const tp = pill(f.big, 40, RED, WHITE, 36, 78); tp.x = 90 + tp.w / 2; tp.y = 150; top.addChild(tp);
      const tb = logoPlate(230, 26, 16); tb.x = W - 90 - tb.pw / 2; tb.y = 150; top.addChild(tb);
      const prog = new PIXI.Graphics(); prog.y = 225; top.addChild(prog);
      tl.fromTo(top, { alpha: 0, y: -40 }, { alpha: 1, y: 0, duration: .6, ease: 'power3.out' }, B[1] + .1);
      tl.to(top, { alpha: 0, duration: .45 }, B[7] - .45);
      const PW = W - 180, gap = 14, sw = (PW - gap * 5) / 6;
      h.tick(tt => {
        prog.clear();
        const cur = SEG.findIndex(([p, q]) => tt >= p && tt < q);
        SEG.forEach(([a, b], i) => {
          const x = 90 + i * (sw + gap); prog.roundRect(x, 0, sw, 10, 5).fill({ color: WHITE, alpha: .22 });
          const k = Math.max(0, Math.min(1, (tt - a) / (b - a))); if (k > 0) prog.roundRect(x, 0, Math.max(10, sw * k), 10, 5).fill(i === cur ? YEL : WHITE);
          if (i === cur) prog.circle(x + Math.max(10, sw * k), 5, 9 + Math.sin(tt * 8) * 2).fill(YEL);
        });
      });
      const foot = T(h, f.org, 34, { w: 700, fill: WHITE, ls: 4 }); foot.x = CX; foot.y = 1800; foot.alpha = .7; top.addChild(foot);

      /* ======================= 1. 事件說明 ======================= */
      const S1 = sceneAt(B[1], B[2]), a1 = B[1] + .3, wz = VS[1] + CN_W.bianzao;
      const p1 = pill('事件說明', 48, t.acc, WHITE); p1.x = CX; p1.y = 360; S1.addChild(p1); popIn(p1, a1);
      const ph = new PIXI.Container(); ph.x = CX; ph.y = 720; S1.addChild(ph);
      const PWd = 740, PHt = 430;
      const ghostR = h.R(PWd, PHt, 0xFF2D55, { r: 24, c: true, a: .55 }), ghostC = h.R(PWd, PHt, 0x2DE0FF, { r: 24, c: true, a: .55 });
      ph.addChild(ghostR, ghostC);
      const frame = new PIXI.Container(); ph.addChild(frame);
      frame.addChild(h.R(PWd + 20, PHt + 20, WHITE, { r: 30, c: true }));
      const scr = h.grad(PWd, PHt, [0xF6C77A, 0xE48A5A, 0x9B4D6E], { diag: true, r: 22 }); scr.x = -PWd / 2; scr.y = -PHt / 2; frame.addChild(scr);
      const ppl = new PIXI.Graphics();
      [[-170, 1], [150, .92]].forEach(([x, k]) => { ppl.circle(x, -50 * k, 72 * k).fill({ color: WHITE, alpha: .55 }); ppl.roundRect(x - 130 * k, 40 * k, 260 * k, 196 - 40 * k, 100 * k).fill({ color: WHITE, alpha: .55 }); });
      frame.addChild(ppl);
      const scan = new PIXI.Graphics().rect(-PWd / 2 + 6, -6, PWd - 12, 12).fill({ color: WHITE, alpha: .35 });
      frame.addChild(scan);
      const cap = new PIXI.Container(); cap.y = PHt / 2 - 52; frame.addChild(cap);
      cap.addChild(h.R(PWd - 60, 76, 0x000000, { r: 14, c: true, a: .55 }));
      const capT = TC(h, f.photo, 40, { w: 700, fill: WHITE }); fitW(capT, mw(h, f.photo, 40, 700), PWd - 100); cap.addChild(capT);
      popIn(ph, a1 + .3, 1.4);
      const cracks = [
        h.path([[-60, -215], [-20, -110], [-80, -40], [10, 40], [-30, 130], [40, 215]], { w: 7, color: WHITE }),
        h.path([[-20, -110], [120, -140], [260, -95]], { w: 5, color: WHITE }),
        h.path([[10, 40], [180, 70], [300, 160]], { w: 5, color: WHITE }),
        h.path([[-80, -40], [-240, -10], [-360, 60]], { w: 5, color: WHITE }),
      ];
      cracks.forEach((c, i) => { frame.addChild(c); c.progress = 0; tl.to(c, { progress: 1, duration: .35, ease: 'power2.out' }, wz - .4 + i * .08); });
      const stamp = new PIXI.Container(); stamp.x = 220; stamp.y = -110; stamp.rotation = -.2; ph.addChild(stamp);
      stamp.addChild(h.R(300, 150, RED, { r: 20, c: true, a: .92, stroke: WHITE, sw: 8 }));
      stamp.addChild(TC(h, '變造', 92, { w: 800, fill: WHITE, ls: 10 }));
      tl.fromTo(stamp, { alpha: 0, sc: 2.6 }, { alpha: 1, sc: 1, duration: .28, ease: 'power4.in' }, wz - .28);
      pulse(stamp, wz + .5, .04, 3.2);
      h.tick(tt => {
        const g = tt - (wz - .8), on = g > 0 && g < .9;
        /* 之後每 3 秒再小抖一次 */
        const g2 = tt > wz + .8 ? ((tt - wz - .8) % 3) : 9, on2 = g2 < .25;
        const j = on ? Math.sin(g * 90) * 14 * (1 - g / .9) : on2 ? Math.sin(g2 * 90) * 6 : 0;
        frame.x = j; ghostR.x = (on || on2) ? -14 + j * 1.5 : 0; ghostC.x = (on || on2) ? 14 - j * 1.5 : 0;
        ghostR.alpha = ghostC.alpha = (on || on2) ? .5 : 0;
        const sg = tt - wz; ph.y = 720 + (sg > 0 && sg < .25 ? Math.sin(sg * 80) * 10 * (1 - sg / .25) : 0);
        { const q = (((tt - a1) * 160) % (PHt - 40)) / (PHt - 40); scan.y = -PHt / 2 + 20 + q * (PHt - 40); scan.alpha = Math.sin(q * Math.PI); }
        ppl.x = Math.sin(tt * .5) * 14; ppl.y = Math.cos(tt * .4) * 6;
      });
      bodyCard(S1, f.b0, 1340, a1 + .5, VS[1] + .3, VS[1] + VO[1] - .5);

      /* ======================= 2–4. 三點聲明 ======================= */
      const point = (k, num, head, body, drawIcon) => {
        const t0 = B[k], S = sceneAt(t0, B[k + 1]), a = t0 + .3;
        const nb = new PIXI.Container(); nb.x = CX; nb.y = 380; S.addChild(nb);
        const dr = dashRing(112, WHITE, 16, 6); nb.addChild(dr);
        nb.addChild(h.circle(88, t.acc, { stroke: WHITE, sw: 8 })); nb.addChild(TC(h, num, 96, { w: 800, fill: WHITE }));
        popIn(nb, a, 2.4);
        h.tick(tt => { dr.rotation = (tt - a) * .5; });
        pulse(nb, a + .6, .035, 2.6);
        const hl = h.lines(head.replace(/，/, '\n'));
        hl.forEach((l, i) => headChars(S, l, 76, 545 + i * 99, a + .3 + i * .4, i ? YEL : WHITE));
        const ic = new PIXI.Container(); ic.x = CX; ic.y = 860 + (hl.length - 1) * 40; S.addChild(ic); drawIcon(ic, a + .7);
        bodyCard(S, body, 1390 + (hl.length - 1) * 30, a + 1.4, VS[k] + 2.2, VS[k] + VO[k] - .4);
      };
      const miniCard = (label, col, mark) => {
        const c = new PIXI.Container();
        c.addChild(h.R(330, 250, WHITE, { r: 28, c: true }));
        const im = h.grad(290, 150, mark === 'ok' ? [0x8EC5FF, 0x3B7BE0] : [0xF6C77A, 0x9B4D6E], { diag: true, r: 16 }); im.x = -145; im.y = -110; c.addChild(im);
        const lb = TC(h, label, 40, { w: 800, fill: INK }); lb.y = 82; c.addChild(lb);
        const bd = h.circle(40, col, { stroke: WHITE, sw: 6 }); bd.x = 150; bd.y = -110; c.addChild(bd);
        const g = new PIXI.Graphics(); g.x = 150; g.y = -110;
        if (mark === 'ok') g.moveTo(-18, 0).lineTo(-5, 14).lineTo(20, -14).stroke({ width: 9, color: WHITE, cap: 'round', join: 'round' });
        else g.moveTo(-14, -14).lineTo(14, 14).moveTo(14, -14).lineTo(-14, 14).stroke({ width: 9, color: WHITE, cap: 'round' });
        c.addChild(g); c.bd = [bd, g]; return c;
      };
      point(2, '一', f.h1, f.b1, (ic, a) => {
        const L = miniCard('原節目', OK, 'ok'), R = miniCard('變造圖文', RED, 'x'); L.x = -270; R.x = 270;
        const Lw = new PIXI.Container(), Rw = new PIXI.Container(); Lw.addChild(L); Rw.addChild(R); ic.addChild(Lw, Rw);
        const ne = TC(h, '≠', 150, { w: 800, fill: YEL, shadow: true }); ic.addChild(ne);
        tl.fromTo(L, { alpha: 0, x: -420 }, { alpha: 1, x: -270, duration: .6, ease: 'power3.out' }, a);
        tl.fromTo(R, { alpha: 0, x: 420 }, { alpha: 1, x: 270, duration: .6, ease: 'power3.out' }, a + .15);
        popIn(ne, a + .6, 3); pulse(ne, a + 1.2, .1, 3.5);
        [L, R].forEach((c, i) => c.bd.forEach(o => popIn(o, a + .9 + i * .2, 3)));
        bob(Lw, a + 1, 8, 1.8); bob(Rw, a + 1, 8, 1.8);
      });
      point(3, '二', f.h2, f.b2, (ic, a) => {
        ['授權', '推薦', '背書'].forEach((w, i) => {
          const wr = new PIXI.Container(); wr.x = (i - 1) * 310; ic.addChild(wr);
          const c = new PIXI.Container(); wr.addChild(c);
          c.addChild(h.circle(125, WHITE, { stroke: 0xC9D6EE, sw: 6 }));
          const ring = h.circle(125, null, { stroke: RED, sw: 14 }); ring.alpha = 0; c.addChild(ring);
          const sl = h.path([[-88, -88], [88, 88]], { w: 16, color: RED }); sl.alpha = .55; sl.progress = 0; c.addChild(sl);
          c.addChild(TC(h, w, 64, { w: 800, fill: INK }));
          popIn(c, a + i * .15, 2);
          const at = VS[3] + [CN_W.shouquan, CN_W.tuijian, CN_W.beishu][i] - .1;
          tl.to(ring, { alpha: 1, duration: .2 }, at); tl.to(sl, { progress: 1, duration: .25, ease: 'power2.out' }, at + .05);
          bob(wr, a + 1.8, 8, 1.8);
        });
      });
      point(4, '三', f.h3, f.b3, (ic, a) => {
        const oc = new PIXI.Container(); ic.addChild(oc);
        const ring = h.circle(190, RED, { a: .2 }); oc.addChild(ring);
        const ring2 = h.circle(190, RED, { a: .2 }); oc.addChild(ring2);
        const g = new PIXI.Graphics(), R0 = 150, pts = [];
        for (let i = 0; i < 8; i++) { const an = (i + .5) / 8 * Math.PI * 2; pts.push(Math.cos(an) * R0, Math.sin(an) * R0); }
        g.poly(pts).fill(RED).stroke({ width: 12, color: WHITE, join: 'round' }); oc.addChild(g);
        oc.addChild(TC(h, '停止', 92, { w: 800, fill: WHITE, ls: 6 }));
        const ts = VS[4] + CN_W.tingzhi - .25; popIn(oc, ts, 2.6);
        h.tick(tt => {
          const k = tt - (ts + .6);
          [ring, ring2].forEach((r, j) => { const q = k > 0 ? ((k * .6 + j * .5) % 1) : 0; r.scale.set(1 + q * .4); r.alpha = k > 0 ? .35 * (1 - q) : 0; });
          g.rotation = k > 0 ? Math.sin(k * 1.5) * .05 : 0;
        });
        [['移除', -330], ['更正', 330]].forEach(([w, x], i) => {
          const wr = new PIXI.Container(); wr.x = x; ic.addChild(wr);
          const p = pill(w, 50, WHITE, RED, 40); wr.addChild(p); popIn(p, VS[4] + [CN_W.yichu, CN_W.gengzheng][i] - .2, 2.4); bob(wr, VS[4] + CN_W.gengzheng + .5, 8, 1.8);
        });
      });

      /* ======================= 5. 查證管道 ======================= */
      const S5 = sceneAt(B[5], B[6]), a5 = B[5] + .3, v5 = VS[5];
      const p5 = pill('官方查證', 48, t.acc, WHITE); p5.x = CX; p5.y = 360; S5.addChild(p5); popIn(p5, a5);
      h.lines(f.h4).forEach((l, i) => headChars(S5, l, 64, 510 + i * 86, a5 + .3 + i * .5));
      headChars(S5, '請透過官方管道查證', 56, 720, v5 + 2.6, YEL);
      const icons = [
        ['官方網站', g => { g.circle(0, 0, 54).stroke({ width: 9, color: WHITE }); g.ellipse(0, 0, 24, 54).stroke({ width: 7, color: WHITE }); g.moveTo(-54, 0).lineTo(54, 0).moveTo(-46, -28).lineTo(46, -28).moveTo(-46, 28).lineTo(46, 28).stroke({ width: 6, color: WHITE }); }],
        ['GOODTV+', g => { g.roundRect(-62, -44, 124, 88, 18).stroke({ width: 9, color: WHITE }); g.poly([-16, -24, 26, 0, -16, 24]).fill(WHITE); }],
        ['官方社群', g => { g.roundRect(-60, -46, 120, 80, 24).fill(WHITE); g.poly([-30, 30, -38, 58, 0, 30]).fill(WHITE); [-28, 0, 28].forEach(x => g.circle(x, -6, 9).fill(t.c1)); }],
      ];
      const icAt = [v5 + 3.5, v5 + 4.5, v5 + 5.7];
      icons.forEach(([lb, draw], i) => {
        const wr = new PIXI.Container(); wr.x = CX + (i - 1) * 320; wr.y = 1000; S5.addChild(wr);
        const c = new PIXI.Container(); wr.addChild(c);
        c.addChild(h.R(290, 330, WHITE, { r: 32, c: true }));
        const cc = h.circle(86, i === 1 ? t.acc : t.c1); cc.y = -50; c.addChild(cc);
        const g = new PIXI.Graphics(); g.y = -50; draw(g); c.addChild(g);
        const tx = TC(h, lb, 42, { w: 800, fill: INK }); tx.y = 110; fitW(tx, mw(h, lb, 42, 800), 260); c.addChild(tx);
        popIn(c, icAt[i], 2);
        bob(wr, icAt[2] + .6, 8, 1.8);
        h.tick(tt => { const k = tt - icAt[2] - .8; if (k > 0) { const q = ((k / 1.2) % 3); const on = Math.floor(q) === i ? Math.sin((q % 1) * Math.PI) : 0; c.scale.set(1 + on * .07); cc.scale.set(1 + on * .12); } });
        if (i === 0) h.tick(tt => { g.rotation = tt > icAt[0] ? (tt - icAt[0]) * .8 : 0; });
      });
      const wb = new PIXI.Container(); wb.x = CX; wb.y = 1430; S5.addChild(wb);
      const wl = h.lines(f.w4), wbh = 90 + wl.length * 74;
      wb.addChild(h.R(960, wbh, RED, { r: 32, c: true, stroke: WHITE, sw: 6 })); shine(wb, 960, wbh, 2.6);
      const wt = warnTri(44, YEL); wb.addChild(wt);
      const wtx = wl.map((l, i) => { const x = TC(h, l, i ? 44 : 54, { w: 800, fill: WHITE }); fitW(x, mw(h, l, i ? 44 : 54, 800), 720); x.y = (i - (wl.length - 1) / 2) * 74; wb.addChild(x); return x; });
      { const tw = Math.max(...wtx.map(x => x.width)), gw = 102 + 36 + tw; wt.x = -gw / 2 + 51; wtx.forEach(x => { x.x = -gw / 2 + 138 + tw / 2; }); }
      popIn(wb, v5 + 6.8, 1.6);
      h.tick(tt => { const k = tt - (v5 + 7.3); wt.rotation = k > 0 ? Math.sin(k * 6) * .1 : 0; if (k > 0) wb.scale.set(1 + Math.sin(k * 3) * .015); });

      /* ======================= 6. 協助查核 ======================= */
      const S6 = sceneAt(B[6], B[7]), a6 = B[6] + .3, v6 = VS[6];
      const p6 = pill('協助查核', 48, t.acc, WHITE); p6.x = CX; p6.y = 360; S6.addChild(p6); popIn(p6, a6);
      headChars(S6, f.h5, 84, 520, a6 + .3);
      const tiles = [
        ['網址', g => { [-15, 15].forEach(x => g.roundRect(x - 24, -12, 48, 24, 12).stroke({ width: 7, color: WHITE })); }],
        ['截圖', g => { g.roundRect(-36, -28, 72, 56, 8).stroke({ width: 6, color: WHITE }); g.poly([-28, 22, -8, -2, 6, 12, 16, 3, 29, 22]).fill(WHITE); g.circle(15, -13, 6).fill(WHITE); }],
      ];
      tiles.forEach(([lb, draw], i) => {
        const wr = new PIXI.Container(); wr.x = CX + (i ? 210 : -210); wr.y = 790; S6.addChild(wr);
        const c = new PIXI.Container(); wr.addChild(c);
        c.addChild(h.R(330, 230, WHITE, { r: 30, c: true }));
        const cc = h.circle(62, t.c1); cc.y = -30; c.addChild(cc);
        const g = new PIXI.Graphics(); g.y = -30; if (i === 0) g.rotation = -.6; draw(g); c.addChild(g);
        const tx = TC(h, lb, 46, { w: 800, fill: INK }); tx.y = 70; c.addChild(tx);
        popIn(c, v6 + 1.7 + i * .6, 2);
        bob(wr, v6 + 3, 8, 1.8);
      });
      const plus = TC(h, '＋', 70, { w: 800, fill: YEL }); plus.x = CX; plus.y = 790; S6.addChild(plus); popIn(plus, v6 + 2.1, 3); pulse(plus, v6 + 2.8, .12, 4);
      const arr = new PIXI.Graphics(); arr.x = CX; arr.y = 960; S6.addChild(arr);
      arr.rect(-10, 0, 20, 90).fill(YEL).poly([-40, 80, 40, 80, 0, 130]).fill(YEL);
      tl.fromTo(arr, { alpha: 0, sy: 0 }, { alpha: 1, sy: 1, duration: .4, ease: 'power2.out' }, v6 + 2.9);
      h.tick(tt => { const k = tt - (v6 + 3.4); arr.y = 960 + (k > 0 ? Math.abs(Math.sin(k * 3.2)) * 18 : 0); });
      const dm = new PIXI.Container(); dm.x = CX; dm.y = 1190; S6.addChild(dm);
      const dmW = mw(h, '透過本台官方私訊', 56, 800, 2) + 220;
      dm.addChild(h.R(dmW, 130, t.acc, { r: 65, c: true, stroke: WHITE, sw: 6 })); shine(dm, dmW, 130, 2.8);
      const dmi = new PIXI.Graphics();
      dmi.roundRect(-36, -26, 72, 52, 8).stroke({ width: 7, color: WHITE }).moveTo(-34, -22).lineTo(0, 6).lineTo(34, -22).stroke({ width: 7, color: WHITE, join: 'round' });
      dm.addChild(dmi);
      const dmt = TC(h, '透過本台官方私訊', 56, { w: 800, fill: WHITE }); dm.addChild(dmt);
      { const gw = 76 + 28 + dmt.width; dmi.x = -gw / 2 + 38; dmt.x = -gw / 2 + 104 + dmt.width / 2; }
      popIn(dm, v6 + 3.2, 2); pulse(dm, v6 + 3.8, .025, 3);
      h.tick(tt => { dmi.rotation = tt > v6 + 3.8 ? Math.sin((tt - v6) * 5) * .12 : 0; });
      const sh = new PIXI.Container(); sh.x = CX; sh.y = 1520; S6.addChild(sh);
      const shIn = new PIXI.Container(); sh.addChild(shIn);
      const shl = h.lines(f.b5);
      shIn.addChild(h.R(960, 110 + shl.length * 76, WHITE, { r: 32, c: true }));
      const shi = new PIXI.Graphics();
      shi.moveTo(-26, 0).lineTo(26, -32).moveTo(-26, 0).lineTo(26, 32).stroke({ width: 8, color: t.c1 });
      [[-26, 0], [26, -32], [26, 32]].forEach(([x, y]) => shi.circle(x, y, 20).fill(t.c1));
      shIn.addChild(shi);
      const shA = v6 + 5.2, shC = [];
      shl.forEach((l, i) => {
        const sz = i ? 44 : 50, c = C(h, l, sz, { w: 800, fill: i ? INK : t.c1 }); const s0 = Math.min(1, 700 / c.w); c.scale.set(s0);
        c.y = (i - (shl.length - 1) / 2) * 76; c.dw = c.w * s0; shIn.addChild(c); shC.push(c);
        c.items.forEach((it, j) => tl.fromTo(it, { alpha: 0, y: 12 }, { alpha: 1, y: 0, duration: .2 }, shA + .4 + i * 1.2 + j * .07));
      });
      { const tw = Math.max(...shC.map(c => c.dw)), gw = 92 + 50 + tw; shi.x = -gw / 2 + 46; shC.forEach(c => { c.x = -gw / 2 + 142 + tw / 2; }); }
      rise(sh, shA, 60, .6); bob(shIn, shA + .6, 5, 1.4);
      pulse(shi, shA + .6, .12, 4);

      /* ======================= 7. 片尾 ======================= */
      const S7 = sceneAt(B[7], 999), v7 = VS[7];
      h.lines(f.end).forEach((l, i) => headChars(S7, l, i ? 54 : 84, 700 + i * 130, i ? v7 + 2 : v7, i ? WHITE : YEL));
      const ln = h.R(640, 6, WHITE, { r: 3, c: true, a: .8 }); ln.x = CX; ln.y = 960; S7.addChild(ln);
      tl.fromTo(ln, { sx: 0 }, { sx: 1, duration: .7, ease: 'power3.inOut' }, v7 + 3.6);
      const halo = h.glow(420, t.c2, .55); halo.anchor.set(.5); halo.x = CX; halo.y = 1180; S7.addChild(halo);
      tl.fromTo(halo, { alpha: 0, sc: .4 }, { alpha: 1, sc: 1, duration: 1.2, ease: 'power2.out' }, v7 + 4.2);
      const lp = logoPlate(680, 60, 44); lp.x = CX; lp.y = 1170; S7.addChild(lp);
      tl.fromTo(lp, { alpha: 0, sc: 1.2, blur: 14 }, { alpha: 1, sc: 1, blur: 0, duration: .9, ease: 'power3.out' }, v7 + 4.4);
      shine(lp, lp.pw, lp.ph, 3, 0);
      const ogName = f.org.replace(/^GOODTV\s*/, '');
      if (ogName) headChars(S7, ogName, 64, 1170 + lp.ph / 2 + 90, v7 + 5.1);
      const spk = new PIXI.Graphics(); S7.addChild(spk);
      const SP = Array.from({ length: 16 }, () => ({ x: CX + (rng() - .5) * 980, y: 1170 + (rng() - .5) * 420, s: 8 + rng() * 14, ph: rng() * 6, sp: 2 + rng() * 2 }));
      h.tick(tt => {
        if (tt > v7 + 3.5) halo.scale.set(1 + Math.sin((tt - v7) * 1.6) * .06);
        spk.clear(); if (tt < v7 + 4.6) return;
        SP.forEach(p => { const k = Math.max(0, Math.sin((tt - v7) * p.sp + p.ph)), r = p.s * k; if (r > .5) spk.poly([p.x, p.y - r, p.x + r * .28, p.y - r * .28, p.x + r, p.y, p.x + r * .28, p.y + r * .28, p.x, p.y + r, p.x - r * .28, p.y + r * .28, p.x - r, p.y, p.x - r * .28, p.y - r * .28]).fill({ color: YEL, alpha: .9 }); });
      });

      tl.set({}, {}, B[8]);
    },
    thumbT: CN_B[3] + 6,
  });
})();
