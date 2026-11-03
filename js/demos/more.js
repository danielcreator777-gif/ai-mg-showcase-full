/* ===== 補缺口範例：音樂節目、青年專區、好信息學堂、食譜類 ===== */
(() => {
  const WH = 0xFFFFFF;
  const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
  const rl = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c >> 16 & 255) + .7152 * f(c >> 8 & 255) + .0722 * f(c & 255); };
  const cr = (a, b) => { const x = rl(a), y = rl(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const onC = c => cr(c, WH) >= cr(c, 0x161A24) ? WH : 0x161A24;                 // 色底上的字
  const fit = (o, maxW) => { if (o.width > maxW) o.scale.set(o.scale.x * maxW / o.width); return o; };
  /* 深色底上的強調色 */
  const hiOf = (h, t) => lum(t.acc) > 235 ? (lum(t.c2) > 235 || lum(t.c2) < 60 ? 0xFFD54A : t.c2) : lum(t.acc) < 90 ? h.mix(t.acc, WH, .5) : t.acc;
  /* 白底上看得見的強調色 */
  const accW = (h, t) => [t.acc, t.c2, t.c1].find(c => cr(c, WH) >= 3) ?? h.mix(t.c1, t.dark, .5);
  const strongW = (h, t) => [t.c1, h.mix(t.c1, t.dark, .5), t.dark].find(c => cr(c, WH) >= 4.5) ?? 0x161A24;
  const dist = (a, b) => Math.hypot((a >> 16 & 255) - (b >> 16 & 255), (a >> 8 & 255) - (b >> 8 & 255), (a & 255) - (b & 255));
  const paper = (h, w, hh, r = 26) => {
    const c = new PIXI.Container(), sh = h.R(w, hh, 0x000000, { r, a: .25 }); sh.x = 8; sh.y = 14; c.addChild(sh);
    c.addChild(h.R(w, hh, WH, { r, a: .97 })); c.x = -w / 2; c.y = -hh / 2; return c;
  };
  const lines = (str, n) => String(str || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, n);
  const mmss = sec => { sec = Math.max(0, Math.round(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };

  /* =================================================================
     A4. 「正在播放」曲名條
     ================================================================= */
  MG.add({
    id: 'now-playing', cat: 'music', title: '「正在播放」曲名條', sub: '換歌時從左滑入，唱片旋轉、等化器跳動，進度線走完後滑出。',
    use: '音樂節目、詩歌串播、直播背景音樂的曲名提示。', fit: '為祢唱新歌、經典音樂河、寧靜時分、演奏版詩歌', dur: 6, bg: 'bg_stage', theme: 'goodtv',
    tags: ['唱片旋轉', '等化器', '進度線', '滑入滑出'],
    fields: [
      { k: 'title', label: '曲名', v: '示意曲名' },
      { k: 'artist', label: '演唱／演奏', v: '示意演唱者' },
      { k: 'info', label: '節目或專輯（可留空）', v: '示範節目' },
    ],
    prompt: `1. 畫面左下深色半透明圓角資訊條（寬 980px、高 170px，不透明度 0.88），左緣 10px 強調色直條；0.1 秒從左側滑入（0.6 秒，power3.out）。
2. 左側黑膠唱片（半徑 62px，溝紋、主色圓標、強調色外圈、固定反光）持續旋轉（每秒約 0.54 圈）。
3. 文字：上方小標「NOW PLAYING　正在播放」（22px 強調色），中間曲名 52px 特粗白字，下方「演唱者・節目」30px；0.5 秒起每行間隔 0.1 秒由右淡入。
4. 右側 5 根強調色等化器小長條依時間跳動。
5. 底部 6px 進度線從 0.8 秒起等速走到 4.8 秒；5.2 秒整條往左滑出淡出（0.6 秒，power2.in）。`,
    build(s, f, t, tl, h) {
      const hi = hiOf(h, t), dark = h.mix(t.dark, 0x000000, .25), CW = 980, CH = 170;
      const card = new PIXI.Container(); card.x = 110; card.y = h.H - CH - 120; s.addChild(card);
      card.addChild(h.R(CW, CH, dark, { r: 28, a: .88 }));
      const bar = h.R(10, CH - 44, hi, { r: 5 }); bar.y = 22; card.addChild(bar);
      const R = 62, disc = new PIXI.Container(); disc.x = 108; disc.y = CH / 2; card.addChild(disc);
      const spin = new PIXI.Container(); disc.addChild(spin);
      const dg = new PIXI.Graphics().circle(0, 0, R).fill(0x111116);
      for (let r = R - 6; r > R * .46; r -= 5) dg.circle(0, 0, r).stroke({ width: 1.5, color: 0x2C2C34 });
      spin.addChild(dg, h.circle(R * .4, t.c1, { stroke: hi, sw: 4 }), h.circle(5, 0x111116));
      spin.addChild(Object.assign(h.R(8, 16, hi, { r: 3, c: true }), { y: -R * .22 }));
      const sheen = new PIXI.Graphics(); sheen.moveTo(0, 0).arc(0, 0, R - 4, -2.4, -1.9).fill({ color: WH, alpha: .12 }); disc.addChild(sheen);
      const lab = h.T('NOW PLAYING　正在播放', 22, { w: 700, fill: hi, anchor: [0, .5], ls: 2 }); lab.x = 210; lab.y = 36;
      const title = h.T(f.title, 52, { w: 800, fill: WH, anchor: [0, .5] }); title.x = 210; title.y = 86; fit(title, 520);
      const sub = h.T([f.artist, f.info].filter(Boolean).join('　・　'), 30, { w: 400, fill: WH, anchor: [0, .5] }); sub.x = 210; sub.y = 134; sub.alpha = .85; fit(sub, 560);
      card.addChild(lab, title, sub);
      const eq = new PIXI.Graphics(); eq.x = CW - 150; eq.y = CH / 2 + 4; card.addChild(eq);
      const base = h.R(CW - 60, 6, WH, { r: 3, a: .2 }); base.x = 30; base.y = CH - 18; card.addChild(base);
      const fill = h.R(CW - 60, 6, hi, { r: 3 }); fill.x = 30; fill.y = CH - 18; fill.sx = 0; card.addChild(fill);
      tl.fromTo(card, { x: -CW - 60, alpha: 0 }, { x: 110, alpha: 1, duration: .6, ease: 'power3.out' }, .1);
      [lab, title, sub].forEach((o, i) => tl.fromTo(o, { alpha: 0, x: o.x + 40 }, { alpha: o === sub ? .85 : 1, x: o.x, duration: .45, ease: 'power2.out' }, .5 + i * .1));
      tl.to(fill, { sx: 1, duration: 4, ease: 'none' }, .8);
      tl.to(card, { x: -CW - 60, alpha: 0, duration: .6, ease: 'power2.in' }, 5.2);
      h.tick(tm => {
        spin.rotation = tm * 3.4;
        eq.clear();
        for (let i = 0; i < 5; i++) { const v = .25 + .75 * Math.abs(Math.sin(tm * 5.2 + i * 1.37) * Math.cos(tm * 2.1 + i)); const hh = 18 + 70 * v; eq.roundRect(i * 24, -hh / 2, 14, hh, 5).fill(hi); }
      });
      tl.set({}, {}, 6);
    },
    thumbT: 2.2,
  });

  /* =================================================================
     B1. VS 對決
     ================================================================= */
  MG.add({
    id: 'vs-battle', cat: 'cards', title: 'VS 對決', sub: '兩方立場從左右撞進畫面，中間 VS 爆出衝擊環。',
    use: '辯論題、觀點對決、二選一討論的開場。', fit: '共享觀點、今天不講理、維他命施、機智青年生活', dur: 6, bg: 'bg_talk', theme: 'share',
    tags: ['左右撞入', 'VS 衝擊環', '閃白', '斜切面板'],
    fields: [
      { k: 'title', label: '討論題目', v: '週末應該先休息還是先服事？（示意）' },
      { k: 'ln', label: '左方名稱', v: '先休息派' },
      { k: 'ls', label: '左方立場', v: '體力夠，才有力氣愛人' },
      { k: 'rn', label: '右方名稱', v: '先服事派' },
      { k: 'rs', label: '右方立場', v: '愛人本身就是充電' },
    ],
    prompt: `1. 上方題目膠囊（主色底、白外框）0.1 秒從上滑入（0.5 秒，power3.out）。
2. 左右兩塊斜切面板（高 520px，中間留 16px 縫隙）各從畫面外撞進中央（0.5 秒，power4.out）：左用主色，右用強調色或深色（取與左方差異大的）。
3. 兩方名稱 78px 特粗、立場 40px，0.7 秒起分別由左右滑入淡入。
4. 0.9 秒中間圓形 VS 徽章從 3 倍縮到 1（back.out(2.2)），同時出現一圈白色衝擊環擴大淡出（0.7 秒），並閃白一下（不透明度 0.45→0）。
5. 之後 VS 徽章輕微左右搖擺（旋轉 ±3°，週期 1.4 秒）直到結束。`,
    build(s, f, t, tl, h) {
      const hi = hiOf(h, t), cL = t.c1;
      const cR = [t.acc, t.c2, h.mix(t.dark, 0x000000, .2)].find(c => lum(c) < 235 && dist(c, cL) > 110) ?? h.mix(t.dark, 0x000000, .2);
      const PH = 520, top = h.cy - PH / 2 + 50, cx = h.cx, W = h.W, sl = 70;
      const L = new PIXI.Container(), R = new PIXI.Container(); s.addChild(L, R);
      L.addChild(new PIXI.Graphics().poly([0, top, cx + sl, top, cx - sl, top + PH, 0, top + PH]).fill({ color: cL, alpha: .96 }));
      R.addChild(new PIXI.Graphics().poly([cx + sl + 16, top, W, top, W, top + PH, cx - sl + 16, top + PH]).fill({ color: cR, alpha: .96 }));
      const mkSide = (name, stance, color, x, parent) => {
        const c = new PIXI.Container(); c.x = x; c.y = top + PH / 2; parent.addChild(c);
        const a = h.T(name, 78, { w: 800, fill: onC(color), anchor: [.5, .5] }); a.y = -36; fit(a, 640);
        const b = h.T(stance, 40, { w: 500, fill: onC(color), anchor: [.5, .5], wrap: 600, align: 'center', lh: 1.35 }); b.y = 60; b.alpha = .92;
        c.addChild(a, b); return c;
      };
      const tl_ = mkSide(f.ln, f.ls, cL, cx * .5 - 20, L), tr_ = mkSide(f.rn, f.rs, cR, cx * 1.5 + 20, R);
      const pill = new PIXI.Container(); const tt = h.T(f.title, 50, { w: 800, fill: onC(t.c1), anchor: [.5, .5] }); fit(tt, 1300);
      pill.addChild(h.R(tt.width + 100, 92, t.c1, { r: 46, c: true, stroke: WH, sw: 4 }), tt); pill.x = cx; pill.y = top - 70; s.addChild(pill);
      const badge = new PIXI.Container(); badge.x = cx + 8; badge.y = top + PH / 2; s.addChild(badge);
      const bd = h.mix(t.dark, 0x000000, .35);
      badge.addChild(h.circle(112, WH, { a: 1 }), h.circle(96, bd), h.T('VS', 112, { w: 800, fill: WH, anchor: [.5, .5] }));
      const ring = h.circle(110, WH, { stroke: WH, sw: 10 }); ring.alpha = 0; ring.x = badge.x; ring.y = badge.y; s.addChild(ring);
      const flash = h.R(W, h.H, WH, { a: 1 }); flash.alpha = 0; s.addChild(flash);
      tl.fromTo(pill, { alpha: 0, y: top - 130 }, { alpha: 1, y: top - 70, duration: .5, ease: 'power3.out' }, .1);
      tl.fromTo(L, { x: -W * .7 }, { x: 0, duration: .5, ease: 'power4.out' }, .2);
      tl.fromTo(R, { x: W * .7 }, { x: 0, duration: .5, ease: 'power4.out' }, .2);
      [tl_, tr_].forEach((c, i) => { tl.fromTo(c, { alpha: 0, x: c.x + (i ? 120 : -120) }, { alpha: 1, x: c.x, duration: .5, ease: 'power3.out' }, .7); });
      tl.fromTo(badge, { alpha: 0, sc: 3 }, { alpha: 1, sc: 1, duration: .5, ease: 'back.out(2.2)' }, .9);
      tl.fromTo(ring, { alpha: .9, sc: .6 }, { alpha: 0, sc: 2.6, duration: .7, ease: 'power2.out' }, 1.0);
      tl.fromTo(flash, { alpha: .45 }, { alpha: 0, duration: .35, ease: 'power2.out' }, .95);
      h.tick(tm => { if (tm > 1.5) badge.rotation = Math.sin((tm - 1.5) / 1.4 * Math.PI * 2) * .05; });
      tl.set({}, {}, 6);
    },
    thumbT: 3.5,
  });

  /* =================================================================
     B2. 投票揭曉
     ================================================================= */
  MG.add({
    id: 'vote-reveal', cat: 'charts', title: '投票揭曉', sub: '各選項百分比條與數字同步成長，最後領先者被標出。',
    use: '觀眾投票、問卷結果、二選一討論的結果揭曉。', fit: '共享觀點、今天不講理、維他命施、直播互動', dur: 8, bg: 'bg_talk', theme: 'share',
    tags: ['條形成長', '數字滾動', '領先標示', '透明疊加'],
    fields: [
      { k: 'q', label: '題目', v: '你比較想先聊哪個主題？（示意）' },
      { k: 'opts', label: '選項:百分比（一行一個，最多 4 個）', type: 'textarea', v: '信仰與工作:46\n感情與家庭:32\n情緒與壓力:22' },
      { k: 'note', label: '備註（可留空）', v: '共 1,234 人投票（示意）' },
    ],
    prompt: `1. 中央白色圓角卡片（寬 1500px）放大淡入；頂部主色標題帶放題目（白字 50px）。
2. 每個選項一列：左側選項名（46px 特粗深色），右側百分比數字（60px），下方灰色軌道＋色條。
3. 1.2 秒起每列間隔 0.25 秒，色條與數字同步由 0 成長到目標值（1.8 秒，power3.out）。
4. 4.8 秒領先選項的色條換成強調色，整列放大 4%（back.out），右側彈出「領先」徽章；其餘選項降到 55% 不透明度。
5. 右下角小字備註（示意數據）。`,
    build(s, f, t, tl, h) {
      const base = strongW(h, t), win = accW(h, t), ink = 0x161A24;
      const it = lines(f.opts, 4).map(l => { const a = l.split(/[:：]/); return { k: (a[0] || '').trim(), v: Math.max(0, Math.min(100, parseFloat(a[1]) || 0)) }; });
      const n = Math.max(1, it.length), CW = 1500, HD = 120, RH = 150, CH = HD + n * RH + (f.note ? 80 : 40);
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 30; s.addChild(c);
      c.addChild(paper(h, CW, CH));
      const L = -CW / 2, T = -CH / 2;
      c.addChild(new PIXI.Graphics().roundRect(L, T, CW, HD, 26).fill(t.c1).rect(L, T + 40, CW, HD - 40).fill(t.c1));
      const q = h.T(f.q, 50, { w: 800, fill: onC(t.c1), anchor: [0, .5] }); q.x = L + 56; q.y = T + HD / 2; fit(q, CW - 112); c.addChild(q);
      const mx = Math.max(...it.map(o => o.v)), rows = [];
      it.forEach((o, i) => {
        const y = T + HD + 20 + i * RH, g = new PIXI.Container(); c.addChild(g);
        const lab = h.T(o.k, 46, { w: 800, fill: ink, anchor: [0, .5] }); lab.x = L + 60; lab.y = y + 36; fit(lab, 900);
        const pc = h.T('0%', 60, { w: 800, fill: ink, anchor: [1, .5] }); pc.x = L + CW - 60; pc.y = y + 34;
        const tr = h.R(CW - 120, 34, 0xE3E8F0, { r: 17 }); tr.x = L + 60; tr.y = y + 80;
        const bar = h.R(CW - 120, 34, base, { r: 17 }); bar.x = L + 60; bar.y = y + 80; bar.sx = 0;
        const barW = h.R(CW - 120, 34, win, { r: 17 }); barW.x = L + 60; barW.y = y + 80; barW.sx = 0; barW.alpha = 0;
        g.addChild(tr, bar, barW, lab, pc);
        const isWin = o.v === mx && mx > 0, badge = new PIXI.Container();
        if (isWin) { const bt = h.T('領先', 28, { w: 800, fill: onC(win), anchor: [.5, .5] }); badge.addChild(h.R(92, 44, win, { r: 22, c: true }), bt); badge.x = lab.x + lab.width + 70; badge.y = lab.y; badge.alpha = 0; g.addChild(badge); }
        g.pivot.set(0, 0);
        const p = { v: 0 }; rows.push({ g, p, bar, barW, pc, o, isWin, badge, y: y + 60 });
        tl.fromTo(g, { alpha: 0 }, { alpha: 1, duration: .4 }, 1.0 + i * .25);
        tl.to(p, { v: o.v, duration: 1.8, ease: 'power3.out' }, 1.2 + i * .25);
      });
      if (f.note) { const nt = h.T(f.note, 30, { w: 400, fill: ink, anchor: [1, .5] }); nt.alpha = .6; nt.x = L + CW - 50; nt.y = T + CH - 36; c.addChild(nt); }
      rows.forEach(r => {
        if (r.isWin) {
          tl.to(r.barW, { alpha: 1, duration: .35 }, 4.8);
          tl.fromTo(r.badge, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(3)' }, 4.9);
          tl.to(r.g, { sc: 1.04, duration: .3, ease: 'back.out(2)' }, 4.8);
        } else tl.to(r.g, { alpha: .55, duration: .4 }, 4.8);
      });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, .2);
      h.tick(() => { rows.forEach(r => { r.pc.text = Math.round(r.p.v) + '%'; r.bar.sx = r.barW.sx = Math.max(0, Math.min(1, r.p.v / 100)); }); });
      tl.set({}, {}, 8);
    },
    thumbT: 5.8,
  });

  /* =================================================================
     C1. 課程單元片頭卡
     ================================================================= */
  MG.add({
    id: 'lesson-title', cat: 'brand', title: '課程單元片頭卡', sub: '第 N 課大數字落下，課名揭示，學習目標逐條打勾出現。',
    use: '好信息學堂、查經班、系列課程每一課開頭。', fit: '好信息學堂、RPG 復興禱告、空中主日學', dur: 7, bg: 'bg_library', theme: 'bible365',
    tags: ['數字落下', '文字遮罩揭示', '勾線畫出', '透明疊加'],
    fields: [
      { k: 'series', label: '系列名稱', v: '基督徒新生命' },
      { k: 'no', label: '第幾課', v: '3' },
      { k: 'name', label: '課名', v: '讀聖經：每天讀一點' },
      { k: 'goals', label: '學習目標（一行一個，最多 4 個）', type: 'textarea', v: '知道為什麼要讀聖經\n學會從哪裡開始讀\n建立每天讀經的習慣' },
    ],
    prompt: `1. 畫面中央深色半透明圓角面板（寬 1560px），0.1 秒放大淡入（0.6 秒，back.out(1.3)）。
2. 左側強調色圓形放「第 N 課」：「第」「課」小字、中間數字 190px 特粗，0.4 秒從上方落下彈跳（bounce.out）。
3. 右側上方系列名稱小標籤（強調色底膠囊），課名 84px 特粗白字，0.8 秒起用由左至右的遮罩揭示（0.7 秒，power3.inOut）。
4. 課名下方細線畫出；學習目標每條 1.6 秒起間隔 0.4 秒由右滑入，前方圓形打勾圖示的勾線 0.25 秒畫出。`,
    build(s, f, t, tl, h) {
      const hi = hiOf(h, t), dark = h.mix(t.dark, 0x000000, .2), gs = lines(f.goals, 4), PW = 1560, PH = 440 + Math.max(0, gs.length - 1) * 84;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(Object.assign(h.R(PW, PH, dark, { r: 36, a: .9 }), { x: -PW / 2, y: -PH / 2 }));
      const cc = new PIXI.Container(); cc.x = -PW / 2 + 260; cc.y = 0; c.addChild(cc);
      cc.addChild(h.circle(188, hi), h.circle(168, hi, { stroke: onC(hi), sw: 3 }));
      const a = h.T('第', 42, { w: 800, fill: onC(hi), anchor: [.5, .5] }); a.y = -138;
      const nn = h.T(String(f.no), 170, { w: 800, fill: onC(hi), anchor: [.5, .5] }); nn.y = -2; fit(nn, 220);
      const b = h.T('課', 42, { w: 800, fill: onC(hi), anchor: [.5, .5] }); b.y = 138;
      cc.addChild(a, nn, b);
      const X0 = -PW / 2 + 520, W0 = PW - 520 - 70;
      const tag = new PIXI.Container(); const tt = h.T(f.series, 34, { w: 700, fill: onC(hi), anchor: [0, .5] }); tt.x = 28; tt.y = 28;
      tag.addChild(h.R(tt.width + 56, 56, hi, { r: 28, c: false }), tt); tag.x = X0; tag.y = -PH / 2 + 56; c.addChild(tag);
      const name = h.T(f.name, 84, { w: 800, fill: WH, anchor: [0, .5] }); name.x = X0; name.y = -PH / 2 + 190; fit(name, W0); c.addChild(name);
      const mk = new PIXI.Graphics().rect(0, -60, W0 + 40, 120).fill(WH); mk.x = X0; mk.y = name.y; c.addChild(mk); name.mask = mk; mk.sx = 0;
      const ln = h.R(W0, 6, hi, { r: 3 }); ln.x = X0; ln.y = name.y + 76; ln.sx = 0; c.addChild(ln);
      const rows = [];
      gs.forEach((g, i) => {
        const r = new PIXI.Container(); r.x = X0; r.y = name.y + 150 + i * 84; c.addChild(r);
        r.addChild(h.circle(26, hi, { }), Object.assign(h.T(g, 44, { w: 500, fill: WH, anchor: [0, .5] }), { x: 66 }));
        fit(r.children[1], W0 - 90);
        const ck = h.path([[-11, 1], [-3, 10], [12, -9]], { w: 6, color: onC(hi) }); r.addChild(ck);
        rows.push({ r, ck });
      });
      tl.fromTo(c, { alpha: 0, sc: .9 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(1.3)' }, .1);
      tl.fromTo(cc, { y: -520, alpha: 0 }, { y: 0, alpha: 1, duration: .9, ease: 'bounce.out' }, .4);
      tl.fromTo(tag, { alpha: 0, x: X0 - 40 }, { alpha: 1, x: X0, duration: .45, ease: 'power2.out' }, .6);
      tl.to(mk, { sx: 1, duration: .7, ease: 'power3.inOut' }, .8);
      tl.to(ln, { sx: 1, duration: .6, ease: 'power3.out' }, 1.3);
      rows.forEach(({ r, ck }, i) => {
        tl.fromTo(r, { alpha: 0, x: X0 + 60 }, { alpha: 1, x: X0, duration: .45, ease: 'power3.out' }, 1.6 + i * .4);
        tl.to(ck, { progress: 1, duration: .25, ease: 'power2.out' }, 1.85 + i * .4);
      });
      tl.set({}, {}, 7);
    },
    thumbT: 4.2,
  });

  /* =================================================================
     C2. 檢查表打勾
     ================================================================= */
  MG.add({
    id: 'checklist-reveal', cat: 'cards', title: '檢查表打勾', sub: '任務逐項出現，勾線畫出、文字畫上刪除線，右下計數同步增加。',
    use: '本週任務、課後作業、預備清單、行前提醒。', fit: '好信息學堂、RPG 復興禱告、幸福家庭、健康生活', dur: 8, bg: 'bg_library', theme: 'renewal',
    tags: ['勾線畫出', '刪除線', '計數同步', '紙卡'],
    fields: [
      { k: 'title', label: '標題', v: '本週任務' },
      { k: 'items', label: '項目（一行一個，最多 6 個）', type: 'textarea', v: '每天讀一章聖經\n寫下一個感謝的事\n為一位朋友禱告\n在小組分享心得' },
      { k: 'done', label: '要打勾的項數', v: 3, type: 'num' },
    ],
    prompt: `1. 中央白色圓角卡片（寬 1400px）放大淡入；頂部主色標題帶（白字 52px）。
2. 每項一列：左側方形核取方塊（主色外框 6px、圓角 12px），右側項目文字 46px。0.9 秒起每 0.35 秒由左滑入。
3. 前 N 項打勾：2.2 秒起每 0.9 秒一項——方塊填滿主色並彈跳（back.out(3)），白色勾線 0.25 秒畫出，文字變淡並畫上一條由左至右的刪除線（0.4 秒）。
4. 右下角「已完成 k / n」計數隨打勾同步增加。`,
    build(s, f, t, tl, h) {
      const base = strongW(h, t), ink = 0x161A24, it = lines(f.items, 6), n = Math.max(1, it.length), dn = Math.max(0, Math.min(n, Math.round(+f.done || 0)));
      const CW = 1400, HD = 120, RH = 104, CH = HD + n * RH + 110;
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy + 20; s.addChild(c); c.addChild(paper(h, CW, CH));
      const L = -CW / 2, T = -CH / 2;
      c.addChild(new PIXI.Graphics().roundRect(L, T, CW, HD, 26).fill(t.c1).rect(L, T + 40, CW, HD - 40).fill(t.c1));
      const tt = h.T(f.title, 52, { w: 800, fill: onC(t.c1), anchor: [0, .5] }); tt.x = L + 56; tt.y = T + HD / 2; fit(tt, CW - 112); c.addChild(tt);
      const times = [];
      it.forEach((str, i) => {
        const y = T + HD + 30 + i * RH + RH / 2, row = new PIXI.Container(); c.addChild(row);
        if (i) { const sp = h.R(CW - 120, 2, ink, { r: 1, a: .1 }); sp.x = L + 60; sp.y = y - RH / 2; row.addChild(sp); }
        const bx = L + 60;
        const box = new PIXI.Container(); box.x = bx + 30; box.y = y; row.addChild(box);
        box.addChild(h.R(60, 60, null, { r: 12, c: true, stroke: base, sw: 6 }));
        const fillB = h.R(60, 60, base, { r: 12, c: true }); fillB.alpha = 0; box.addChild(fillB);
        const ck = h.path([[-14, 1], [-4, 12], [15, -11]], { w: 8, color: onC(base) }); box.addChild(ck);
        const tx = h.T(str, 46, { w: 700, fill: ink, anchor: [0, .5] }); tx.x = bx + 100; tx.y = y; fit(tx, CW - 340); row.addChild(tx);
        const strike = h.R(tx.width, 5, ink, { r: 2, a: .5 }); strike.x = tx.x; strike.y = y - 2; strike.sx = 0; row.addChild(strike);
        tl.fromTo(row, { alpha: 0, x: -40 }, { alpha: 1, x: 0, duration: .45, ease: 'power3.out' }, .9 + i * .35);
        if (i < dn) {
          const at = 2.2 + i * .9; times.push(at);
          tl.to(fillB, { alpha: 1, duration: .15 }, at);
          tl.fromTo(box, { sc: .8 }, { sc: 1, duration: .45, ease: 'back.out(3)' }, at);
          tl.to(ck, { progress: 1, duration: .25, ease: 'power2.out' }, at + .1);
          tl.to(tx, { alpha: .5, duration: .3 }, at + .2); tl.to(strike, { sx: 1, duration: .4, ease: 'power2.out' }, at + .2);
        }
      });
      const cnt = h.T('', 36, { w: 800, fill: base, anchor: [1, .5] }); cnt.x = L + CW - 56; cnt.y = T + CH - 46; c.addChild(cnt);
      h.tick(tm => { cnt.text = `已完成 ${times.filter(x => x + .3 <= tm).length} / ${n}`; });
      tl.fromTo(c, { alpha: 0, sc: .94 }, { alpha: 1, sc: 1, duration: .6, ease: 'power3.out' }, .2);
      tl.set({}, {}, 8);
    },
    thumbT: 6,
  });

  /* =================================================================
     D4. 料理計時器
     ================================================================= */
  MG.add({
    id: 'cooking-timer', cat: 'charts', title: '料理計時器', sub: '圓環倒數與冒泡鍋氣，時間到時環閃光、鈴鐺搖晃並出現完成字樣。',
    use: '食譜節目的燉煮、烘烤、靜置時間提示（動畫以加速呈現倒數）。', fit: '健康新煮流、跟著阿達叔叔一起做點心', dur: 8, bg: 'bg_home', theme: 'kingdom',
    tags: ['圓環倒數', '冒泡', '鈴鐺搖晃', '即時畫布'],
    fields: [
      { k: 'label', label: '步驟名稱', v: '小火燉煮' },
      { k: 'mins', label: '總分鐘數（動畫加速倒數）', v: 15, type: 'num' },
      { k: 'done', label: '完成字樣', v: '時間到！關火' },
    ],
    prompt: `1. 中央深色半透明圓角面板（寬 900px、高 760px）放大淡入。
2. 面板內一圈圓環（半徑 250px）：底環為白色 15%，進度環為強調色，從滿圈 1.0 秒起等速倒數到 0（共 5 秒，加速呈現）。
3. 環內中央顯示倒數時間（mm:ss，150px 特粗），上方步驟名稱 52px，時間數字隨進度同步變化。
4. 環內下方持續有半透明氣泡由下往上飄升（固定種子亂數）。
5. 6.1 秒時間到：環變成強調色並閃光，右上角鈴鐺圖示快速搖晃（旋轉 ±18°），下方彈出「完成字樣」膠囊（back.out(2.5)）。`,
    build(s, f, t, tl, h) {
      const hi = hiOf(h, t), dark = h.mix(t.dark, 0x000000, .2), PW = 900, PH = 860, R = 250, total = Math.max(1, (+f.mins || 1) * 60);
      const c = new PIXI.Container(); c.x = h.cx; c.y = h.cy; s.addChild(c);
      c.addChild(Object.assign(h.R(PW, PH, dark, { r: 40, a: .9 }), { x: -PW / 2, y: -PH / 2 }));
      const lb = h.T(f.label, 54, { w: 800, fill: WH, anchor: [.5, .5] }); lb.y = -PH / 2 + 76; fit(lb, PW - 160); c.addChild(lb);
      const ring = h.liveCanvas(660, 660); ring.anchor?.set(.5); ring.y = 20; c.addChild(ring);
      const bell = new PIXI.Container(); bell.x = PW / 2 - 90; bell.y = -PH / 2 + 86; c.addChild(bell);
      bell.addChild(new PIXI.Graphics().moveTo(-26, 24).bezierCurveTo(-26, -34, 26, -34, 26, 24).lineTo(32, 32).lineTo(-32, 32).closePath().fill(hi), h.circle(8, hi));
      const dn = new PIXI.Container(); const dt = h.T(f.done, 52, { w: 800, fill: onC(hi), anchor: [.5, .5] }); fit(dt, PW - 200);
      dn.addChild(h.R(dt.width + 90, 90, hi, { r: 45, c: true }), dt); dn.y = PH / 2 - 70; dn.alpha = 0; c.addChild(dn);
      const rnd = MG.rng(7), bub = Array.from({ length: 18 }, () => ({ x: (rnd() - .5) * R * 1.2, p: rnd() * 5, sp: .5 + rnd() * .6, r: 6 + rnd() * 12 }));
      const bl = new PIXI.Graphics(); bl.y = 20; c.addChild(bl);
      const o = { p: 0 };
      tl.fromTo(c, { alpha: 0, sc: .92 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(1.3)' }, .1);
      tl.to(o, { p: 1, duration: 5, ease: 'none' }, 1.0);
      tl.fromTo(dn, { alpha: 0, sc: 0 }, { alpha: 1, sc: 1, duration: .5, ease: 'back.out(2.5)' }, 6.1);
      h.tick(tm => {
        const left = total * (1 - o.p);
        const fin = o.p >= 1;
        ring.redraw((ctx, w, hh) => {
          const cx = w / 2, cy = hh / 2; ctx.lineWidth = 34; ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
          const col = '#' + hi.toString(16).padStart(6, '0');
          const glow = fin ? .5 + .5 * Math.abs(Math.sin((tm - 6) * 7)) * Math.max(0, 1 - (tm - 6) / 1.5) : 0;
          ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10 + glow * 50;
          ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (fin ? 1 : 1 - o.p)); ctx.stroke();
          ctx.shadowBlur = 0; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 130px ${h.font || '"LINE Seed TW"'}, sans-serif`; ctx.fillText(mmss(left), cx, cy + 4);
        });
        bl.clear(); bub.forEach(b => { const k = ((tm * b.sp + b.p) % 4) / 4, y = R * .85 - k * R * 1.6, a = Math.sin(k * Math.PI) * .35; bl.circle(b.x + Math.sin(tm * 2 + b.p) * 10, y, b.r).fill({ color: WH, alpha: a }); });
        bell.rotation = tm > 6.1 && tm < 7.6 ? Math.sin((tm - 6.1) * 22) * .32 * (1 - (tm - 6.1) / 1.5) : 0;
      });
      tl.set({}, {}, 8);
    },
    thumbT: 6.8,
  });

  /* =================================================================
     D5. 食材彈出（AI 生圖素材表去背）
     ================================================================= */
  const FOOD = ['carrot', 'onion', 'cabbage', 'chicken', 'potato', 'tomato', 'mushroom', 'egg', 'pot'];
  const FOOD_URL = k => `assets/cut/food_${k}.png`;
  const foodKey = (name, i) => {
    const m = [[/蘿蔔/, 'carrot'], [/洋蔥/, 'onion'], [/高麗|白菜|菜/, 'cabbage'], [/雞|肉|腿/, 'chicken'], [/馬鈴薯|薯|地瓜/, 'potato'], [/番茄|蕃茄/, 'tomato'], [/菇/, 'mushroom'], [/蛋/, 'egg'], [/水|湯|鍋|高湯/, 'pot']].find(([r]) => r.test(name));
    return m ? m[1] : FOOD[i % FOOD.length];
  };
  MG.add({
    id: 'food-pop', cat: 'image', title: '食材彈出', sub: 'AI 生成的食材貼紙逐一彈出，附名稱與份量標籤。',
    use: '食譜節目的食材介紹、備料清單。', fit: '健康新煮流、跟著阿達叔叔一起做點心', dur: 7, bg: 'bg_home', theme: 'bible365',
    tags: ['去背貼紙', '彈出', '漂浮', 'AI 生圖素材表'],
    fields: [
      { k: 'title', label: '料理名稱', v: '蔬菜雞肉湯（示意）' },
      { k: 'items', label: '食材:份量（一行一個，最多 6 個）', type: 'textarea', v: '胡蘿蔔:1 根\n洋蔥:1 顆\n高麗菜:1/4 顆\n雞腿肉:300 克\n馬鈴薯:2 顆\n番茄:2 顆' },
    ],
    assets: FOOD.map(FOOD_URL),
    prompt: `1. 上方主色標題帶（白字 56px，寬度依文字）0.1 秒從上滑入（0.5 秒，power3.out）。
2. 食材貼紙排成 3×2 方格，每格白色圓角卡片＋貼紙（高 220px）＋名稱（40px 特粗）＋份量膠囊（強調色底，30px）。
3. 0.7 秒起每 0.3 秒一格：卡片放大淡入（back.out(1.8)），貼紙隨後彈出並微微旋轉落定（back.out(2.4)）。
4. 全部出現後貼紙以固定週期輕微上下漂浮（±6px）直到結束。
5. 貼紙取自 AI 生成的食材素材表（綠幕或洋紅底去背後切出），食材名稱含「蘿蔔、洋蔥、菜、雞、薯、番茄、菇、蛋、湯」會自動配對對應貼紙。`,
    imagePrompt: `一張 9 個可愛平面向量貼紙風食材插畫的素材表，以 3 × 3 格狀排列，背景為單一完全均勻的純洋紅色 #FF00FF：紅蘿蔔、黃洋蔥、綠高麗菜、烤雞腿、馬鈴薯、紅番茄、棕色香菇、雞蛋、灰色湯鍋。貼紙有粗白色外框，物件之間留大片空白，不碰到圖片邊緣，沒有陰影，不要有文字、標誌、人物或手。`,
    build(s, f, t, tl, h) {
      const it = lines(f.items, 6).map(l => { const a = l.split(/[:：]/); return { k: (a[0] || '').trim(), v: (a[1] || '').trim() }; });
      const n = Math.max(1, it.length), cols = n <= 3 ? n : 3, rn = Math.ceil(n / cols), CWd = 480, CHd = 420, gap = 40;
      const GW = cols * CWd + (cols - 1) * gap, GH = rn * CHd + (rn - 1) * gap, x0 = h.cx - GW / 2, y0 = h.cy - GH / 2 + 70;
      const strong = strongW(h, t), hi = accW(h, t);
      const tt = h.T(f.title, 56, { w: 800, fill: onC(t.c1), anchor: [.5, .5] }); fit(tt, 1300);
      const tag = new PIXI.Container(); tag.addChild(h.R(tt.width + 110, 96, t.c1, { r: 48, c: true, stroke: WH, sw: 4 }), tt); tag.x = h.cx; tag.y = y0 - 80; s.addChild(tag);
      tl.fromTo(tag, { alpha: 0, y: tag.y - 60 }, { alpha: 1, y: tag.y, duration: .5, ease: 'power3.out' }, .1);
      const floaters = [];
      it.forEach((o, i) => {
        const col = i % cols, row = Math.floor(i / cols), card = new PIXI.Container(); card.x = x0 + col * (CWd + gap) + CWd / 2; card.y = y0 + row * (CHd + gap) + CHd / 2; s.addChild(card);
        const sh = h.R(CWd, CHd, 0x000000, { r: 30, a: .22, c: true }); sh.x = 6; sh.y = 12; card.addChild(sh, h.R(CWd, CHd, WH, { r: 30, a: .97, c: true }));
        const st = new PIXI.Container(); st.y = -50; card.addChild(st);
        const im = h.img(FOOD_URL(foodKey(o.k, i)), { h: 230, anchor: [.5, .5] }); st.addChild(im);
        const nm = h.T(o.k, 42, { w: 800, fill: strong, anchor: [.5, .5] }); nm.y = 120; fit(nm, CWd - 50); card.addChild(nm);
        if (o.v) { const vt = h.T(o.v, 30, { w: 700, fill: onC(hi), anchor: [.5, .5] }); fit(vt, CWd - 110); const vp = new PIXI.Container(); vp.addChild(h.R(vt.width + 44, 52, hi, { r: 26, c: true }), vt); vp.y = 176; card.addChild(vp); }
        const at = .7 + i * .3;
        tl.fromTo(card, { alpha: 0, sc: .7 }, { alpha: 1, sc: 1, duration: .45, ease: 'back.out(1.8)' }, at);
        tl.fromTo(st, { sc: 0, rot: -18 }, { sc: 1, rot: 0, duration: .55, ease: 'back.out(2.4)' }, at + .15);
        floaters.push({ st, at, p: i * .9 });
      });
      h.tick(tm => floaters.forEach(o => { if (tm > o.at + 1) o.st.y = -50 + Math.sin((tm - o.at) * 2.2 + o.p) * 6; }));
      tl.set({}, {}, 7);
    },
    thumbT: 4.5,
  });
})();
