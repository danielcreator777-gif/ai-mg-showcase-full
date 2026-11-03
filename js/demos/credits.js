/* ===== 片尾 ===== */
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

  /* =============================== 7. 片尾名單 =============================== */
  MG.add({
    id: 'end-credits', cat: 'credits', title: '片尾名單滾動', sub: '職稱靠右、姓名靠左的雙欄名單，平滑往上捲動。',
    use: '節目結尾的製作群名單 End Credits。', fit: '所有節目片尾、特會紀錄', dur: 14, hold: 1, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['tick 時間計算', '雙欄對齊', '上下漸隱', '等速捲動'],
    fields: [
      { k: 'head', label: '標題', v: '製作團隊' },
      { k: 'list', label: '名單（職稱：姓名，多人用、分隔）', v: '製作人：陳美玲\n導演：張志明\n主持人：林牧師\n企劃編劇：黃以琳\n攝影：李大衛、吳建宏\n剪輯：周雅文\n動畫設計：許家豪\n音效混音：蔡宗翰\n燈光：鄭國華\n化妝造型：謝佳穎\n行政統籌：郭淑芬\n特別感謝：台北恩典教會', type: 'textarea' },
      { k: 'end', label: '結尾標誌文字', v: 'GOOD TV 好消息電視台' },
    ],
    prompt: `1. 滿版深色背景：主色壓暗的直向漸層，上下各 220px 漸層遮罩，讓名單從底部淡入、到頂部淡出。
2. 名單雙欄：以畫面中線為界，職稱（40px、強調色）靠右對齊在中線左側 40px，姓名（50px 白字）靠左對齊在中線右側 40px；同一職稱多位姓名往下排。
3. 開頭先有標題（64px）＋強調色短線，名單最後接節目標誌文字。
4. 捲動以時間 t 計算：0.3 秒開始，前 0.6 秒加速、最後 1.2 秒減速，中段等速往上（約每秒 150px），最後標誌停在畫面正中央。
5. 標誌停下後，背後柔光慢慢亮起、標誌輕微呼吸。`,
    build(s, f, t, tl, h) {
      const top = h.mix(t.c1, 0x000000, .72), bot = h.mix(t.c1, 0x000000, .9);
      s.addChild(h.grad(h.W, h.H, [top, bot], { dir: 'v' }));
      const roleC = lum(t.acc) > 120 ? t.acc : h.mix(t.acc, 0xFFFFFF, .6);
      const content = new PIXI.Container(); s.addChild(content);
      let y = 0;
      const hd = T(h, f.head, 64, { w: 800, fill: 0xFFFFFF, ls: 10 }); hd.x = h.cx; hd.y = y; content.addChild(hd);
      const hl = h.R(120, 6, roleC, { r: 3, c: true }); hl.x = h.cx; hl.y = y + 62; content.addChild(hl);
      y += 190;
      for (const line of h.lines(f.list)) {
        const i = line.search(/[:：]/);
        const role = i >= 0 ? line.slice(0, i).trim() : '', names = (i >= 0 ? line.slice(i + 1) : line).split(/[、,，]/).map(x => x.trim()).filter(Boolean);
        if (role) { const r = T(h, role, 40, { w: 700, fill: roleC, anchor: [1, .5], ls: 4 }); r.x = h.cx - 40; r.y = y; content.addChild(r); fitW(r, mw(h, role, 40, 700, 4), 760); }
        names.forEach((n, k) => { const o = T(h, n, 50, { w: 700, fill: 0xFFFFFF, anchor: [0, .5], ls: 4 }); o.x = h.cx + 40; o.y = y + k * 72; content.addChild(o); fitW(o, mw(h, n, 50, 700, 4), 760); });
        y += Math.max(1, names.length) * 72 + 34;
      }
      y += 260;
      const endG = new PIXI.Container(); endG.x = h.cx; endG.y = y; content.addChild(endG);
      const glow = h.glow(420, roleC, .35); glow.anchor.set(.5); glow.sy = .5; glow.alpha = 0; endG.addChild(glow);
      const et = T(h, f.end, 76, { w: 800, fill: 0xFFFFFF, ls: 8, shadow: true }); endG.addChild(et); fitW(et, mw(h, f.end, 76, 800, 8), 1500);
      const el = h.R(260, 6, roleC, { r: 3, c: true }); el.y = 75; endG.addChild(el);
      /* 上下漸隱遮罩 */
      const ft = h.grad(h.W, 220, [top, h.css(top, 0)], { dir: 'v' }); s.addChild(ft);
      const fb = h.grad(h.W, 220, [h.css(bot, 0), bot], { dir: 'v' }); fb.y = h.H - 220; s.addChild(fb);
      /* 捲動：梯形速度曲線，以 t 計算 */
      const y0 = h.H + 80, y1 = h.cy - y, T0 = .3, TT = 14 - 2.3, A = .6, D = 1.2, vmax = 1 / (TT - A / 2 - D / 2);
      const frac = tau => tau <= 0 ? 0 : tau >= TT ? 1 : tau < A ? vmax * tau * tau / (2 * A) : tau < TT - D ? vmax * (tau - A / 2) : 1 - vmax * (TT - tau) * (TT - tau) / (2 * D);
      tl.to(glow, { alpha: 1, duration: 1.2, ease: 'sine.out' }, T0 + TT - .3);
      tl.set({}, {}, 14);
      h.tick(tt => {
        content.y = y0 + (y1 - y0) * frac(tt - T0);
        if (tt > T0 + TT) endG.scale.set(1 + Math.sin((tt - T0 - TT) * 2) * .012);
      });
    },
    thumbT: 5,
  });

  /* =============================== 8. 感謝牆 =============================== */
  MG.add({
    id: 'thanks-wall', cat: 'credits', title: '感謝／協辦單位牆', sub: '協辦與感謝單位以卡片格狀依序彈入。',
    use: '特會、活動、節目結尾感謝合作教會、協辦與贊助單位。', fit: '特會直播、跨年禱告會、公益專案', dur: 6, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['GSAP stagger', '格狀排版', 'back.out 彈入', '自動縮字'],
    fields: [
      { k: 'head', label: '標題', v: '特別感謝' },
      { k: 'units', label: '單位（每行一個）', v: '台北恩典教會\n新竹喜樂教會\n台中活水教會\n高雄平安教會\n花蓮希望之家\n好鄰居關懷協會\n愛心志工服務團\n青年敬拜團隊', type: 'textarea' },
      { k: 'foot', label: '底部文字', v: '謝謝每一位同心擺上的夥伴' },
    ],
    prompt: `1. 滿版背景：主色到深色的放射漸層，散布緩慢漂浮的強調色柔光點。
2. 0–0.6 秒：上方標題（72px 白字）由上滑下淡入，下方強調色短線由中間往兩側長出。
3. 0.6 秒起：單位卡片（白色圓角 380×130，左側強調色直條，單位名 40px 深色字，太長自動縮字）以 3 或 4 欄格狀排列，依序從 0 放大彈入（back.out(1.8)，間隔 0.12 秒）。
4. 全部出現後，底部感謝文字淡入上移。
5. 待機：卡片各自以不同相位輕微上下浮動，一道白色光澤依序掃過每張卡。`,
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0x000000, .35), h.mix(t.c1, 0x000000, .85)], { radial: true }));
      const rnd = MG.rng(5);
      for (let i = 0; i < 26; i++) {
        const g = h.glow(14 + rnd() * 26, t.acc, .5); g.anchor.set(.5); const x = rnd() * h.W, y = rnd() * h.H, ph = rnd() * 6; g.x = x; g.y = y; g.alpha = .3 + rnd() * .4; s.addChild(g);
        h.tick(tt => { g.y = y - ((tt * 12 + ph * 40) % 200) + 100; g.x = x + Math.sin(tt * .5 + ph) * 20; });
      }
      const hd = T(h, f.head, 72, { w: 800, fill: 0xFFFFFF, ls: 12, shadow: true }); hd.x = h.cx; hd.y = 165; s.addChild(hd);
      const hl = h.R(160, 6, lum(t.acc) > 90 ? t.acc : 0xFFFFFF, { r: 3, c: true }); hl.x = h.cx; hl.y = 235; s.addChild(hl);
      tl.fromTo(hd, { alpha: 0, y: 125 }, { alpha: 1, y: 165, duration: .55, ease: 'power3.out' }, .05);
      tl.fromTo(hl, { sx: 0 }, { sx: 1, duration: .5, ease: 'power3.out' }, .3);
      const units = h.lines(f.units).slice(0, 12), n = units.length;
      const cols = n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), cw = 380, chh = 130, gx = 34, gy = 32;
      const gw = cols * cw + (cols - 1) * gx, gh = rows * chh + (rows - 1) * gy, gy0 = 300 + (620 - gh) / 2;
      const stripe = vis(t.acc, t);
      units.forEach((u, i) => {
        const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
        const rowW = inRow * cw + (inRow - 1) * gx;
        const card = new PIXI.Container(); card.x = h.cx - rowW / 2 + c * (cw + gx) + cw / 2; card.y = gy0 + r * (chh + gy) + chh / 2; s.addChild(card);
        card.addChild(Object.assign(h.R(cw, chh, 0x000000, { r: 20, a: .25, c: true }), { x: 5, y: 8 }));
        card.addChild(h.R(cw, chh, 0xFFFFFF, { r: 20, c: true }));
        card.addChild(Object.assign(h.R(12, chh - 40, stripe, { r: 6 }), { x: -cw / 2 + 22, y: -chh / 2 + 20 }));
        const tx = T(h, u, 40, { w: 700, fill: t.dark }); tx.x = 12; card.addChild(tx); fitW(tx, mw(h, u, 40, 700), cw - 90);
        const sh = h.grad(90, chh, ['rgba(255,255,255,0)', h.css(stripe, .22), 'rgba(255,255,255,0)']); sh.y = -chh / 2; card.addChild(sh);
        const sm = h.R(cw, chh, 0xFFFFFF, { r: 20, c: true }); card.addChild(sm); sh.mask = sm;
        const at = .6 + i * .12, ph = i * .7;
        tl.fromTo(card, { sc: 0, alpha: 0 }, { sc: 1, alpha: 1, duration: .5, ease: 'back.out(1.8)' }, at);
        const by = card.y;
        h.tick(tt => {
          if (tt > at + .6) card.y = by + Math.sin((tt - at) * 1.8 + ph) * 4;
          const k = ((tt - 2.2 - i * .15) % 3 + 3) % 3 / .7; sh.visible = tt > 2.2 + i * .15 && k < 1; sh.x = -cw / 2 - 90 + k * (cw + 90);
        });
      });
      const ft = T(h, f.foot, 44, { w: 700, fill: 0xFFFFFF, ls: 6 }); ft.x = h.cx; ft.y = 975; s.addChild(ft); fitW(ft, mw(h, f.foot, 44, 700, 6), 1600);
      tl.fromTo(ft, { alpha: 0, y: 1000 }, { alpha: .92, y: 975, duration: .6, ease: 'power2.out' }, .8 + n * .12);
      tl.set({}, {}, 6);
    },
    thumbT: 4,
  });

  /* =============================== 9. 下集預告 =============================== */
  MG.add({
    id: 'next-episode', cat: 'credits', title: '下集預告＋訂閱', sub: '下集標題與播出時間，游標按下訂閱、鈴鐺搖晃。',
    use: '節目最後的下集預告、提醒訂閱與開啟通知。', fit: 'YouTube 版節目、帶狀節目片尾', dur: 6.5, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['GSAP timeline', '按鈕按壓', '鈴鐺搖晃', '程式繪製圖示'],
    fields: [
      { k: 'label', label: '標籤', v: '下集預告' },
      { k: 'title', label: '下集標題', v: '從破碎到完整\n一位母親的禱告', type: 'textarea' },
      { k: 'time', label: '播出時間', v: '下週六 晚上 8:00' },
      { k: 'btn', label: '按鈕文字', v: '訂閱' },
      { k: 'done', label: '按下後文字', v: '已訂閱' },
    ],
    prompt: `1. 滿版主色深色漸層背景。左側 16:9 預告畫面框（760×428，主色→副色漸層＋中央白色播放鍵，播放鍵周圍光圈每秒擴散一次），左上角強調色「下集預告」標籤。
2. 0.1 秒：畫面框由左滑入（0.6 秒 power3.out）；標籤彈出（back.out）。
3. 0.5 秒：右側下集標題（68px 白字，最多兩行）逐行淡入上移；0.9 秒播出時間（46px，強調色）與時鐘圖示淡入。
4. 1.3 秒：強調色訂閱按鈕與白色鈴鐺圖示彈入。
5. 2.0 秒：白色游標從右下移到按鈕（0.6 秒 power2.inOut），2.7 秒按下：按鈕縮到 0.9 倍再回彈，按鈕變灰、文字變「已訂閱」，點擊處擴散一圈白色漣漪。
6. 3.0 秒：鈴鐺左右搖晃（角度逐漸衰減，1 秒），之後每 2.2 秒再搖一次；游標淡出。`,
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0x000000, .55), h.mix(t.c1, 0x000000, .88)], { diag: true }));
      const accT = lum(t.acc) > 90 ? t.acc : h.mix(t.acc, 0xFFFFFF, .55);
      /* 預告畫面框 */
      const pv = new PIXI.Container(); pv.x = 140; pv.y = 300; s.addChild(pv);
      pv.addChild(Object.assign(h.R(760, 428, 0x000000, { r: 24, a: .35 }), { x: 10, y: 14 }));
      pv.addChild(h.grad(760, 428, [t.c1, t.c2], { r: 24, diag: true }));
      pv.addChild(h.R(760, 428, null, { r: 24, stroke: 0xFFFFFF, sw: 4 }));
      const ring = new PIXI.Graphics(); ring.x = 380; ring.y = 214; pv.addChild(ring);
      const play = new PIXI.Container(); play.x = 380; play.y = 214; pv.addChild(play);
      play.addChild(h.circle(70, 0xFFFFFF, { a: .95 }));
      play.addChild(new PIXI.Graphics().poly([-20, -32, 36, 0, -20, 32]).fill(lum(t.c1) > 160 ? t.dark : t.c1));
      const tag = new PIXI.Container(); tag.x = 30; tag.y = -24; pv.addChild(tag);
      const tw = mw(h, f.label, 40, 800, 4) + 60;
      tag.addChild(h.R(tw, 70, t.acc, { r: 14, stroke: 0xFFFFFF, sw: 4 }));
      const tt0 = T(h, f.label, 40, { w: 800, fill: on(t.acc, t), ls: 4 }); tt0.x = tw / 2; tt0.y = 35; tag.addChild(tt0);
      tl.fromTo(pv, { x: -800, alpha: 0 }, { x: 140, alpha: 1, duration: .6, ease: 'power3.out' }, .1);
      tl.fromTo(tag, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, .5);
      /* 右欄 */
      const X = 1000, MW = 800;
      const ttl = T(h, f.title, 68, { w: 800, fill: 0xFFFFFF, anchor: [0, 0], wrap: MW, lh: 1.35, align: 'left' }); ttl.anchor.y = 0; ttl.x = X; ttl.y = 280; s.addChild(ttl);
      if (ttl.height > 260) ttl.scale.set(260 / ttl.height);
      const tBottom = 280 + Math.min(ttl.height, 260);
      const clk = new PIXI.Graphics().circle(0, 0, 24).stroke({ width: 5, color: accT }).moveTo(0, -13).lineTo(0, 0).lineTo(10, 7).stroke({ width: 5, color: accT, cap: 'round', join: 'round' });
      clk.x = X + 26; clk.y = tBottom + 60; s.addChild(clk);
      const tm = T(h, f.time, 46, { w: 700, fill: accT, anchor: [0, .5], ls: 3 }); tm.x = X + 70; tm.y = tBottom + 60; s.addChild(tm); fitW(tm, mw(h, f.time, 46, 700, 3), MW - 70);
      tl.fromTo(ttl, { alpha: 0, y: 320 }, { alpha: 1, y: 280, duration: .6, ease: 'power3.out' }, .5);
      tl.fromTo([clk, tm], { alpha: 0 }, { alpha: 1, duration: .5 }, .9);
      /* 按鈕＋鈴鐺 */
      const by = Math.max(tBottom + 210, 740);
      const bw = Math.max(280, mw(h, f.done, 46, 800, 4) + 90);
      const btn = new PIXI.Container(); btn.x = X + bw / 2; btn.y = by; s.addChild(btn);
      const bOn = h.R(bw, 104, t.acc, { r: 52, c: true }); btn.addChild(bOn);
      const bOff = h.R(bw, 104, 0x5B6272, { r: 52, c: true }); bOff.alpha = 0; btn.addChild(bOff);
      const l1 = T(h, f.btn, 46, { w: 800, fill: on(t.acc, t), ls: 4 }); btn.addChild(l1);
      const l2 = T(h, f.done, 46, { w: 800, fill: 0xFFFFFF, ls: 4 }); l2.alpha = 0; btn.addChild(l2);
      const bell = new PIXI.Container(); bell.x = X + bw + 110; bell.y = by - 52; s.addChild(bell);
      const bg = new PIXI.Graphics();
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; pts.push(Math.cos(a) * 30, 34 + Math.sin(a) * 28); }
      pts.push(32, 74, 42, 86, -42, 86, -32, 74);
      bg.circle(0, 4, 8).fill(0xFFFFFF).poly(pts).fill(0xFFFFFF).circle(0, 96, 11).fill(0xFFFFFF);
      bell.addChild(bg);
      tl.fromTo(btn, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2)' }, 1.3);
      tl.fromTo(bell, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2)' }, 1.45);
      /* 游標 */
      const cur = new PIXI.Graphics().poly([0, 0, 0, 56, 14, 43, 25, 67, 35, 62, 24, 39, 42, 38]).fill(0xFFFFFF).stroke({ width: 4, color: 0x111111, join: 'round' });
      cur.x = 1900; cur.y = 1100; s.addChild(cur);
      const rip = new PIXI.Graphics(); s.addChild(rip);
      tl.fromTo(cur, { x: 1880, y: 1080, alpha: 0 }, { x: X + bw / 2 + 10, y: by + 5, alpha: 1, duration: .6, ease: 'power2.inOut' }, 2.0);
      tl.to(btn, { sc: .9, duration: .1, ease: 'power2.in' }, 2.7).to(btn, { sc: 1, duration: .4, ease: 'back.out(3)' }, 2.8);
      tl.to(cur, { sc: .88, duration: .1 }, 2.7).to(cur, { sc: 1, duration: .2 }, 2.8);
      tl.set([bOff, l2], { alpha: 1 }, 2.8); tl.set([bOn, l1], { alpha: 0 }, 2.8);
      tl.to(cur, { alpha: 0, x: '+=60', y: '+=60', duration: .5 }, 3.6);
      h.tick(tt => {
        rip.clear();
        if (tt > 2.75 && tt < 3.35) { const k = (tt - 2.75) / .6; rip.circle(X + bw / 2 + 10, by + 5, 20 + k * 90).stroke({ width: 6, color: 0xFFFFFF, alpha: 1 - k }); }
        let r = 0;
        if (tt > 3) { const k = (tt - 3) % 2.2; if (k < 1) r = Math.sin(k * Math.PI * 7) * 22 * (1 - k); }
        bell.rot = r;
        ring.clear(); if (tt > .8) { const k = (tt - .8) % 1; ring.circle(0, 0, 70 + k * 50).stroke({ width: 5, color: 0xFFFFFF, alpha: .6 * (1 - k) }); }
      });
      tl.set({}, {}, 6.5);
    },
    thumbT: 3.4,
  });

  /* =============================== 10. 版權卡 =============================== */
  MG.add({
    id: 'copyright-card', cat: 'credits', title: '版權結尾卡', sub: '簡潔的版權宣告，淡入淡出收尾。',
    use: '節目最後一秒的版權宣告、出品單位與網址。', fit: '所有節目', dur: 6, hold: .4, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['淡入淡出', '慢速推近', '極簡排版'],
    fields: [
      { k: 'brand', label: '出品單位', v: 'GOOD TV 好消息電視台' },
      { k: 'copy', label: '版權文字', v: '© 2026 GOOD TV 版權所有' },
      { k: 'note', label: '說明', v: '本節目內容未經授權，請勿轉載或重製' },
      { k: 'web', label: '網址', v: 'www.goodtv.tv' },
    ],
    prompt: `1. 滿版近黑背景，中央一團主色柔光，整體非常簡潔。
2. 0.3–1.3 秒：出品單位（80px 白色粗體）慢慢淡入（power1.out），下方強調色細線由中間往兩側展開。
3. 1.0 秒起：版權文字（42px）、說明（36px 灰白）、網址（38px 強調色）依序淡入，間隔 0.25 秒。
4. 全程整組極慢推近（scale 1→1.04），營造沉穩感。
5. 5.0–5.8 秒：全部淡出到黑。`,
    build(s, f, t, tl, h) {
      s.addChild(h.R(h.W, h.H, h.mix(t.dark, 0x000000, .6)));
      const gl = h.glow(700, t.c1, .45); gl.anchor.set(.5); gl.x = h.cx; gl.y = h.cy; gl.sy = .6; s.addChild(gl);
      const g = new PIXI.Container(); g.x = h.cx; g.y = h.cy; s.addChild(g);
      const accT = lum(t.acc) > 90 ? t.acc : h.mix(t.acc, 0xFFFFFF, .55);
      const b = T(h, f.brand, 80, { w: 800, fill: 0xFFFFFF, ls: 8 }); b.y = -150; g.addChild(b); fitW(b, mw(h, f.brand, 80, 800, 8), 1600);
      const ln = h.R(300, 4, accT, { r: 2, c: true }); ln.y = -80; g.addChild(ln);
      const c = T(h, f.copy, 42, { w: 700, fill: 0xFFFFFF, ls: 3 }); c.y = 0; g.addChild(c); fitW(c, mw(h, f.copy, 42, 700, 3), 1600);
      const n = T(h, f.note, 36, { w: 400, fill: 0xC9CED8, ls: 3 }); n.y = 70; g.addChild(n); fitW(n, mw(h, f.note, 36, 400, 3), 1600);
      const w = T(h, f.web, 38, { w: 700, fill: accT, ls: 4 }); w.y = 150; g.addChild(w);
      tl.fromTo(gl, { alpha: 0 }, { alpha: 1, duration: 1.5, ease: 'sine.out' }, 0);
      tl.fromTo(b, { alpha: 0 }, { alpha: 1, duration: 1, ease: 'power1.out' }, .3);
      tl.fromTo(ln, { sx: 0 }, { sx: 1, duration: .9, ease: 'power2.inOut' }, .7);
      [c, n, w].forEach((o, i) => tl.fromTo(o, { alpha: 0 }, { alpha: 1, duration: .8, ease: 'power1.out' }, 1 + i * .25));
      tl.fromTo(g, { sc: 1 }, { sc: 1.04, duration: 5.8, ease: 'none' }, 0);
      tl.to([g, gl], { alpha: 0, duration: .8, ease: 'power1.in' }, 5);
      tl.set({}, {}, 6);
    },
    thumbT: 3,
  });
})();
