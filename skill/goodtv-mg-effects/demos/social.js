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
})();
