/* ===== 音樂與敬拜 ===== */
(() => {
  /* ---------- 區域工具 ---------- */
  const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const mc = document.createElement('canvas').getContext('2d');
  const adv = (ch, size, w, font) => { mc.font = `${w} ${size}px ${font}`; return mc.measureText(ch).width; };
  const lift = (h, c, k = .45) => lum(c) < 110 ? h.mix(c, 0xFFFFFF, k) : c;
  /* 歌詞強調色：在白字＋深色描邊旁邊要明顯不同又夠亮 */
  const hiColor = (h, t) => lum(t.acc) > 235 ? (lum(t.c2) > 235 || lum(t.c2) < 60 ? 0xFFD54A : lift(h, t.c2, .3)) : lum(t.acc) < 90 ? h.mix(t.acc, 0xFFFFFF, .5) : t.acc;
  /* 單行逐字（左對齊於 x=0） */
  const row = (h, str, size, o = {}) => {
    const c = new PIXI.Container(); let x = 0; const items = [], xs = [], ws = [];
    for (const ch of [...str]) {
      const a = ch === ' ' ? size * .32 : adv(ch, size, o.w || 700, o.font || h.font) + (o.ls || 0);
      const tx = h.T(ch, size, { ...o, anchor: [.5, .5] }); tx.x = x + a / 2; c.addChild(tx);
      items.push(tx); xs.push(x); ws.push(a); x += a;
    }
    c.items = items; c.xs = xs; c.ws = ws; c.w = x; return c;
  };
  /* 量出筆畫中心，讓文字視覺置中 */
  const ink = (h, str, size, w = 700) => {
    const tx = h.T(str, size, { w }); const lb = tx.getLocalBounds();
    const { pixels, width, height } = MG.app.renderer.extract.pixels({ target: tx, resolution: 1 });
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    tx.destroy();
    if (x1 < 0) return { cx: 0, cy: 0, w: 0, h: 0 };
    const sx = lb.width / width, sy = lb.height / height;
    const l = lb.x + x0 * sx, r = lb.x + (x1 + 1) * sx, t = lb.y + y0 * sy, b = lb.y + (y1 + 1) * sy;
    return { cx: (l + r) / 2, cy: (t + b) / 2, w: r - l, h: b - t };
  };
  /* 音符圖示 */
  const note = (color, s = 1) => {
    const g = new PIXI.Graphics();
    g.ellipse(-6 * s, 14 * s, 11 * s, 8 * s).fill(color);
    g.rect(3 * s, -22 * s, 4.5 * s, 36 * s).fill(color);
    g.poly([3 * s, -22 * s, 19 * s, -13 * s, 19 * s, -5 * s, 7.5 * s, -12 * s]).fill(color);
    return g;
  };
  /* 小膠囊標籤：音符＋文字 */
  const badge = (h, str, bg, fg, size = 34) => {
    const c = new PIXI.Container();
    const tx = h.T(str, size, { w: 700, fill: fg, anchor: [0, .5], ls: 2 });
    const k = ink(h, str, size, 700); tx.y = -k.cy;
    const w = tx.width + 100;
    c.addChild(h.R(w, size + 30, bg, { r: (size + 30) / 2, a: .92 }));
    c.children[0].y = -(size + 30) / 2;
    const n = note(fg, size / 40); n.x = 34; c.addChild(n);
    tx.x = 66; c.addChild(tx); c.w = w + 4; return c;
  };

  const PS23 = '耶和華是我的牧者\n我必不致缺乏\n他使我躺臥在青草地上\n領我在可安歇的水邊';
  const KJV23 = 'The LORD is my shepherd;\nI shall not want.\nHe maketh me to lie down in green pastures:\nhe leadeth me beside the still waters.';

  /* =================================================================
     10. 卡拉 OK 動態歌詞
     ================================================================= */
  MG.add({
    id: 'karaoke', cat: 'music', title: '卡拉 OK 動態歌詞', sub: '兩行交替，當前字由左到右填色，唱完變色，下一行預備淡入。',
    use: '詩歌教唱、敬拜詩歌 MV、節目中的跟唱歌詞。', fit: '敬拜讚美、詩歌教唱、兒童節目', dur: 11, bg: 'bg_stage', theme: 'goodtv',
    tags: ['遮罩寬度依 t', '兩行交替', '逐字填色', '預備點倒數'],
    fields: [{ k: 'lyrics', label: '歌詞（每行一句）', v: PS23, type: 'textarea' }, { k: 'title', label: '曲目標示', v: '詩篇 23 篇（和合本）' }],
    prompt: `1. 畫面下方兩個歌詞位置：上行靠左（左邊距 200px、距底 260px）、下行靠右（右邊距 200px、距底 150px），歌詞 86px 粗體，白字＋深色 10px 描邊＋投影。
2. 每一行疊兩層：底層白字、上層強調色字；上層用矩形遮罩，遮罩寬度依時間 t 逐字前進（每個字在自己的時間內由左到右填滿），所以唱到哪、字就變色到哪。
3. 節奏：1.0 秒開始唱，所有字平均分配到第 10 秒，行與行之間空 0.35 秒；唱完的行整行保持強調色。
4. 一行唱完 0.15 秒後淡出（0.3 秒），同一位置的「下下一行」再 0.4 秒後由下往上淡入（0.4 秒，power2.out），所以永遠有一行在唱、一行在預備。
5. 開頭上行上方 4 顆預備圓點，0.4–1.0 秒每 0.2 秒熄一顆，像 KTV 前奏倒數；左上有音符小膠囊顯示曲目。`,
    build(s, f, t, tl, h) {
      const L = h.lines(f.lyrics).slice(0, 10); if (!L.length) L.push('—');
      const size = 86, hi = hiColor(h, t), dark = t.dark;
      const sing0 = 1.0, sing1 = 10.0, gap = .35;
      const counts = L.map(l => [...l].length), total = counts.reduce((a, b) => a + b, 0);
      const ct = (sing1 - sing0 - gap * (L.length - 1)) / total;
      let tm = sing0;
      const lines = L.map((str, i) => {
        const c = new PIXI.Container(); s.addChild(c);
        const base = row(h, str, size, { w: 800, fill: 0xFFFFFF, stroke: dark, sw: 10, shadow: true, sa: .5 });
        const top = row(h, str, size, { w: 800, fill: hi, stroke: dark, sw: 10 });
        const m = new PIXI.Graphics(); c.addChild(base, top, m); top.mask = m;
        const k = Math.min(1, 1350 / base.w); c.sc = k;
        const slot = i % 2;
        c.x = slot ? h.W - 200 - base.w * k : 200; c.y = slot ? h.H - 150 : h.H - 260;
        const st = tm, en = tm + counts[i] * ct; tm = en + gap;
        h.tick(tt => {
          let w = 0;
          if (tt >= en) w = base.w;
          else if (tt > st) { const q = (tt - st) / ct, ci = Math.min(base.xs.length - 1, Math.floor(q)), fr = q - ci; w = base.xs[ci] + base.ws[ci] * fr; }
          m.clear(); if (w > 0) m.rect(-80, -size, w + 80 + (tt >= en ? 60 : 0), size * 2).fill(0xFFFFFF);
          top.visible = w > 0;
        });
        return { c, st, en, y: c.y };
      });
      lines.forEach((ln, i) => {
        const at = i < 2 ? .2 + i * .15 : lines[i - 2].en + .55;
        ln.c.alpha = 0;
        tl.fromTo(ln.c, { alpha: 0, y: ln.y + 24 }, { alpha: 1, y: ln.y, duration: .4, ease: 'power2.out' }, at);
        if (i + 2 < lines.length) tl.to(ln.c, { alpha: 0, duration: .3 }, ln.en + .15);
      });
      /* 預備點 */
      for (let i = 0; i < 4; i++) {
        const d = h.circle(11, hi, { stroke: dark, sw: 4 }); d.x = 212 + i * 38; d.y = h.H - 340; d.alpha = 0; s.addChild(d);
        tl.to(d, { alpha: 1, duration: .2 }, .2).to(d, { alpha: 0, sc: .3, duration: .15 }, .4 + (3 - i) * .2);
      }
      const bd = badge(h, f.title, t.c1, 0xFFFFFF); bd.x = 200; bd.y = h.H - 410; s.addChild(bd);
      tl.fromTo(bd, { alpha: 0, x: 170 }, { alpha: 1, x: 200, duration: .5, ease: 'power2.out' }, .1);
      tl.set({}, {}, 11);
    },
    thumbT: 4.2,
  });

  /* =================================================================
     11. 雙語歌詞
     ================================================================= */
  MG.add({
    id: 'bilingual-lyrics', cat: 'music', title: '雙語歌詞', sub: '中文（和合本）＋英文（KJV）上下兩行同步淡入淡出。',
    use: '雙語敬拜、國際特會、英文詩歌的中英對照字幕。', fit: '敬拜讚美、國際特會、青年聚會', dur: 10, bg: 'bg_goldhall', theme: 'goodtv',
    tags: ['中英雙行', '同步淡入淡出', '模糊聚焦', '下方漸層襯底'],
    fields: [
      { k: 'zh', label: '中文歌詞（每行一句）', v: PS23, type: 'textarea' },
      { k: 'en', label: '英文歌詞（對應每行）', v: KJV23, type: 'textarea' },
      { k: 'title', label: '曲目標示', v: '詩篇 23 篇' },
    ],
    prompt: `1. 畫面下方 400px 一條由透明到黑（不透明度 0.6）的直向漸層襯底，讓歌詞在任何畫面上都看得清楚。
2. 中文 78px 粗體白字＋投影，置中於距底 255px；英文 44px 一般字重、淺強調色，置中於距底 160px；兩行中間一條 120px 強調色細線＋兩端小圓點。
3. 每組中英歌詞平均分配時間（預設 4 組、每組約 2.4 秒）：中文從下方 24px、模糊 8 淡入聚焦（0.5 秒，power2.out），英文晚 0.12 秒用同樣方式進場。
4. 換下一組前 0.4 秒，兩行一起往上 16px 淡出（power2.in）；最後一組停留到結尾。
5. 開頭 0.1 秒中央上方音符小膠囊（主色底）淡入，標示曲目。`,
    build(s, f, t, tl, h) {
      const Z = h.lines(f.zh), E = h.lines(f.en), n = Math.max(1, Math.min(Z.length, E.length, 8));
      const scrim = h.grad(h.W, 400, ['rgba(0,0,0,0)', 'rgba(0,0,0,.6)'], { dir: 'v' }); scrim.y = h.H - 400; s.addChild(scrim);
      tl.fromTo(scrim, { alpha: 0 }, { alpha: 1, duration: .5 }, 0);
      const enC = h.mix(hiColor(h, t), 0xFFFFFF, .35);
      const div = new PIXI.Container(); div.x = h.cx; div.y = h.H - 208; s.addChild(div);
      div.addChild(h.R(120, 4, hiColor(h, t), { r: 2, c: true }));
      [-72, 72].forEach(x => { const d = h.circle(5, hiColor(h, t)); d.x = x; div.addChild(d); });
      div.sx = 0; tl.to(div, { sx: 1, duration: .5, ease: 'power3.out' }, .2);
      const seg = (10 - .4) / n;
      for (let i = 0; i < n; i++) {
        const zt = h.T(Z[i] || '', 78, { w: 700, fill: 0xFFFFFF, shadow: true, sa: .6, ls: 4 });
        const et = h.T(E[i] || '', 44, { w: 400, fill: enC, shadow: true, sa: .6, ls: 1 });
        if (zt.width > 1640) zt.sc = 1640 / zt.width; if (et.width > 1640) et.sc = 1640 / et.width;
        zt.x = et.x = h.cx; zt.alpha = et.alpha = 0; s.addChild(zt, et);
        const a = .3 + i * seg, b = a + seg;
        tl.fromTo(zt, { alpha: 0, y: h.H - 241, blur: 8 }, { alpha: 1, y: h.H - 265, blur: 0, duration: .5, ease: 'power2.out' }, a);
        tl.fromTo(et, { alpha: 0, y: h.H - 131 }, { alpha: 1, y: h.H - 155, duration: .5, ease: 'power2.out' }, a + .12);
        if (i < n - 1) {
          tl.to(zt, { alpha: 0, y: h.H - 281, duration: .4, ease: 'power2.in' }, b - .4);
          tl.to(et, { alpha: 0, y: h.H - 171, duration: .4, ease: 'power2.in' }, b - .4);
        }
      }
      const bd = badge(h, f.title, t.c1, 0xFFFFFF); bd.x = h.cx - bd.w / 2; bd.y = h.H - 385; s.addChild(bd);
      tl.fromTo(bd, { alpha: 0 }, { alpha: 1, duration: .5 }, .1);
      tl.set({}, {}, 10);
    },
    thumbT: 3.4,
  });

  /* =================================================================
     12. 歌曲資訊卡
     ================================================================= */
  MG.add({
    id: 'song-info', cat: 'music', title: '歌曲資訊卡', sub: '曲名、作詞、作曲、授權編號，唱片從封套滑出旋轉。',
    use: '詩歌 MV、敬拜節目開唱前的歌曲資訊與授權標示。', fit: '敬拜讚美、詩歌 MV、音樂節目', dur: 5, bg: 'bg_stage', theme: 'goodtv',
    tags: ['唱片旋轉', '封套滑出', '等化器跳動', '資訊卡'],
    fields: [
      { k: 'title', label: '曲名', v: '恩典之路（示意）' },
      { k: 'lyric', label: '作詞', v: '示意作詞人' },
      { k: 'comp', label: '作曲', v: '示意作曲人' },
      { k: 'lic', label: '授權編號', v: '示意-0000-0000' },
    ],
    prompt: `1. 畫面左下深色半透明圓角資訊卡（寬約 1020px、高 220px，不透明度 0.82），左緣 8px 強調色直條；0.1 秒從左側滑入（0.6 秒，power3.out）。
2. 卡片左側一張 240px 方形專輯封套（主色→副色斜向漸層、同心圓紋與大音符），比卡片高出 40px；0.3 秒以 back.out(1.8) 彈出。
3. 封套後方一張黑膠唱片（溝紋、主色圓標、強調色外圈、固定的反光），0.7 秒起從封套右側滑出 120px（0.6 秒，power2.out），之後持續旋轉（每秒約 0.55 圈）。
4. 右側文字：曲名 62px 特粗白字，旁邊 4 根強調色等化器小長條依 t 跳動；下方「作詞／作曲」（34px，標籤用強調色、內容白色）與「授權編號」，0.8 秒起每行間隔 0.12 秒由右淡入。
5. 所有資訊皆為示意文字，實際使用時替換成正確曲目與授權資訊。`,
    build(s, f, t, tl, h) {
      const accT = lum(t.acc) < 90 ? h.mix(t.acc, 0xFFFFFF, .5) : t.acc;
      const card = new PIXI.Container(); card.x = 110; card.y = h.H - 300; s.addChild(card);
      const tx0 = 420;
      const title = h.T(f.title, 62, { w: 800, fill: 0xFFFFFF, anchor: [0, .5] });
      const mk = (lab, val) => {
        const c = new PIXI.Container();
        const a = h.T(lab, 34, { w: 700, fill: accT, anchor: [0, .5] }), b = h.T(val, 34, { w: 400, fill: 0xFFFFFF, anchor: [0, .5] });
        b.x = a.width + 16; c.addChild(a, b); c.w = b.x + b.width; return c;
      };
      const r1 = mk('作詞', f.lyric), r2 = mk('作曲', f.comp), r3 = mk('授權編號', f.lic);
      const tsc = Math.min(1, 560 / title.width); title.sc = tsc;
      const col2 = Math.max(330, r1.w + 60);
      const cw = Math.max(1020, tx0 + Math.max(title.width * tsc + 110, col2 + r2.w, r3.w) + 50);
      card.addChild(h.R(cw, 220, h.mix(t.dark, 0x000000, .3), { r: 24, a: .82 }));
      card.addChild(h.R(8, 170, t.acc === 0xFFFFFF ? t.c2 : t.acc, { r: 4 })); card.children[1].x = 0; card.children[1].y = 25;
      /* 唱片 */
      const R = 112, disc = new PIXI.Container(); disc.x = 150; disc.y = 80; card.addChild(disc);
      const spin = new PIXI.Container(); disc.addChild(spin);
      const dg = new PIXI.Graphics().circle(0, 0, R).fill(0x111116);
      for (let r = R - 8; r > R * .44; r -= 5) dg.circle(0, 0, r).stroke({ width: 1.5, color: 0x2C2C34 });
      spin.addChild(dg);
      spin.addChild(h.circle(R * .4, t.c1, { stroke: t.acc, sw: 5 }));
      spin.addChild(Object.assign(h.R(10, 22, t.acc, { r: 4, c: true }), { y: -R * .26 }));
      spin.addChild(Object.assign(h.R(26, 6, 0xFFFFFF, { r: 3, c: true, a: .8 }), { y: R * .24 }));
      spin.addChild(h.circle(7, 0x111116));
      const sheen = new PIXI.Graphics();
      sheen.moveTo(0, 0).arc(0, 0, R - 6, -2.4, -1.9).fill({ color: 0xFFFFFF, alpha: .1 });
      sheen.moveTo(0, 0).arc(0, 0, R - 6, .74, 1.24).fill({ color: 0xFFFFFF, alpha: .08 });
      disc.addChild(sheen);
      /* 封套 */
      const cover = new PIXI.Container(); cover.x = 150; cover.y = 80; card.addChild(cover);
      const cv = h.grad(240, 240, [t.c1, t.c2], { diag: true, r: 18 }); cv.anchor.set(.5); cover.addChild(cv);
      const rings = new PIXI.Graphics(); for (let i = 1; i <= 5; i++) rings.circle(40, 40, i * 26).stroke({ width: 2, color: 0xFFFFFF, alpha: .14 }); cover.addChild(rings);
      const rm = h.R(240, 240, 0xFFFFFF, { r: 18, c: true }); cover.addChild(rm); rings.mask = rm;
      const nn = note(0xFFFFFF, 2.3); nn.x = -10; nn.y = -6; cover.addChild(nn);
      cover.addChild(h.R(240, 240, null, { r: 18, c: true, stroke: 0xFFFFFF, sw: 3 })).alpha = .5;
      /* 文字 */
      title.x = tx0; title.y = 62; card.addChild(title);
      r1.x = tx0; r1.y = 130; r2.x = tx0 + col2; r2.y = 130; r3.x = tx0; r3.y = 180; card.addChild(r1, r2, r3);
      const eq = new PIXI.Graphics(); eq.x = tx0 + title.width * tsc + 30; eq.y = 82; card.addChild(eq);
      /* 動畫 */
      tl.fromTo(card, { x: -cw - 50, alpha: 0 }, { x: 110, alpha: 1, duration: .6, ease: 'power3.out' }, .1);
      tl.fromTo(cover, { sc: 0, rot: -10 }, { sc: 1, rot: 0, duration: .55, ease: 'back.out(1.8)' }, .3);
      tl.fromTo(disc, { x: 150 }, { x: 270, duration: .6, ease: 'power2.out' }, .7);
      [title, r1, r2, r3].forEach((o, i) => { const x0 = o.x; tl.fromTo(o, { alpha: 0, x: x0 + 40 }, { alpha: 1, x: x0, duration: .45, ease: 'power2.out' }, .8 + i * .12); });
      tl.fromTo(eq, { alpha: 0 }, { alpha: 1, duration: .3 }, 1.2);
      h.tick(tt => {
        spin.rotation = tt * TAU * .55;
        eq.clear();
        for (let i = 0; i < 4; i++) {
          const v = .3 + .7 * Math.abs(Math.sin(tt * (5.1 + i * 1.7) + i * 1.3) * Math.cos(tt * (2.3 + i * .6)));
          const hh = 10 + 34 * v; eq.roundRect(i * 13, -hh, 8, hh, 3).fill(accT);
        }
      });
      tl.set({}, {}, 5);
    },
    thumbT: 3,
  });

  /* =================================================================
     13. 音樂頻譜視覺化
     ================================================================= */
  MG.add({
    id: 'spectrum', cat: 'music', title: '音樂頻譜視覺化', sub: '圓形頻譜隨節拍跳動，中間曲名，下方播放進度。',
    use: '音樂節目、詩歌電台、Podcast 影片版、敬拜歌曲的視覺化畫面。', fit: '音樂節目、詩歌電台、Podcast', dur: 8, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['正弦合成假頻譜', '圓形對稱', '低音脈動', 'tick 每格重畫'],
    fields: [{ k: 'title', label: '曲名', v: '奇異恩典' }, { k: 'artist', label: '演唱', v: 'GOOD TV 敬拜團（示意）' }, { k: 'tag', label: '左上標示', v: '正在播放' }],
    prompt: `1. 滿版深色背景：主色壓暗的放射漸層，加 6 團緩慢漂移的柔光與 40 顆往上飄的小光點。
2. 中央半徑 200px 的唱片圓盤（主色→副色），外圈 4px 強調色細環；圓內曲名 64px 特粗白字、演唱者 34px 淺色字。
3. 圓盤外 120 根放射頻譜條（左右對稱，下方低頻、上方高頻），長度 = 14 + 振幅×150px；振幅用 3 組不同頻率的正弦疊加，再加上 112 BPM 的低音脈衝（每拍指數衰減，低頻影響較大），完全由時間 t 計算。
4. 頻譜條顏色從副色（低頻）漸變到強調色（高頻），圓頭端點，外層再畫一層較粗、半透明的光暈。
5. 0–1.2 秒：圓盤以 back.out 從 0 彈出、頻譜音量從 0 漸增；曲名 0.6 秒淡入。圓盤隨低音輕微脈動（最多放大 4%）。
6. 左上角「正在播放」小膠囊；下方播放進度條與時間（由 01:23 開始隨 t 前進）。`,
    build(s, f, t, tl, h) {
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0x000000, .5), h.mix(t.c1, 0x000000, .9)], { radial: true }));
      const rnd = MG.rng(31);
      const blobs = Array.from({ length: 6 }, (_, i) => { const g = h.glow(260 + rnd() * 160, i % 2 ? t.c2 : t.acc, .22); g.anchor.set(.5); s.addChild(g); return { g, x: rnd() * h.W, y: rnd() * h.H, ph: rnd() * 6 }; });
      const dots = Array.from({ length: 40 }, () => { const g = h.glow(4 + rnd() * 6, 0xFFFFFF, .8); g.anchor.set(.5); s.addChild(g); return { g, x: rnd() * h.W, y: rnd() * h.H, sp: 20 + rnd() * 40, ph: rnd() * 6 }; });
      const C = { x: h.cx, y: h.cy - 20 }, R0 = 222, NB = 60;
      const ringG = new PIXI.Graphics(); ringG.x = C.x; ringG.y = C.y; s.addChild(ringG);
      const lowC = lift(h, t.c2, .4), highC = lum(t.acc) < 90 ? h.mix(t.acc, 0xFFFFFF, .5) : t.acc;
      const center = new PIXI.Container(); center.x = C.x; center.y = C.y; s.addChild(center);
      const glow = h.glow(300, t.acc, .25); glow.anchor.set(.5); center.addChild(glow);
      const disc = h.grad(400, 400, [h.mix(t.c1, 0xFFFFFF, .08), h.mix(t.c2, 0x000000, .25)], { diag: true, r: 200 }); disc.anchor.set(.5); center.addChild(disc);
      center.addChild(h.circle(200, null, { stroke: highC, sw: 4 }));
      const g2 = new PIXI.Graphics(); for (let r = 150; r < 196; r += 9) g2.circle(0, 0, r).stroke({ width: 1.5, color: 0xFFFFFF, alpha: .08 }); center.addChild(g2);
      const ti = h.T(f.title, 64, { w: 800, fill: 0xFFFFFF, shadow: true, sa: .4 }); ti.y = -18;
      const ar = h.T(f.artist, 34, { w: 700, fill: 0xFFFFFF, shadow: true, sa: .4 }); ar.y = 48;
      if (ti.width > 330) ti.sc = 330 / ti.width; if (ar.width > 330) ar.sc = 330 / ar.width;
      center.addChild(ti, ar);
      tl.fromTo(center, { sc: 0 }, { sc: 1, duration: .7, ease: 'back.out(1.7)' }, .1);
      tl.fromTo([ti, ar], { alpha: 0 }, { alpha: 1, duration: .5, stagger: .1 }, .6);
      /* 左上標示 */
      const bd = badge(h, f.tag, t.c1, 0xFFFFFF); bd.x = 110; bd.y = 110; s.addChild(bd);
      tl.fromTo(bd, { alpha: 0, x: 80 }, { alpha: 1, x: 110, duration: .5 }, .3);
      /* 進度條 */
      const pb = new PIXI.Container(); pb.y = h.H - 95; s.addChild(pb);
      const L = 1100, px0 = h.cx - L / 2;
      pb.addChild(Object.assign(h.R(L, 8, 0xFFFFFF, { r: 4, a: .2 }), { x: px0, y: -4 }));
      const fill = new PIXI.Graphics(); pb.addChild(fill);
      const tA = h.T('01:23', 34, { w: 700, fill: 0xFFFFFF, anchor: [1, .5] }); tA.x = px0 - 30; pb.addChild(tA);
      const tB = h.T('04:05', 34, { w: 700, fill: 0xFFFFFF, anchor: [0, .5] }); tB.x = px0 + L + 30; pb.addChild(tB);
      tl.fromTo(pb, { alpha: 0 }, { alpha: 1, duration: .5 }, .4);
      const mmss = v => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
      h.tick(tt => {
        for (const b of blobs) { b.g.x = b.x + Math.sin(tt * .3 + b.ph) * 120; b.g.y = b.y + Math.cos(tt * .25 + b.ph) * 80; }
        for (const d of dots) { d.g.y = ((d.y - tt * d.sp) % h.H + h.H) % h.H; d.g.x = d.x + Math.sin(tt * .8 + d.ph) * 20; d.g.alpha = .3 + .5 * Math.abs(Math.sin(tt * 1.5 + d.ph)); }
        const bp = 60 / 112, kick = Math.exp(-((tt % bp) / bp) * 6), gain = clamp((tt - .2) / 1.0);
        ringG.clear();
        for (let i = 0; i < NB; i++) {
          const x = i / (NB - 1);
          let a = .35 + .25 * Math.sin(tt * 3.1 + i * .37) + .2 * Math.sin(tt * 5.3 - i * .21 + 1) + .15 * Math.sin(tt * 9.7 + i * .9);
          a = clamp(a * (1 - x * .45) + kick * (1 - x) * .65, .05, 1.2);
          const len = 14 + a * gain * 150, col = h.mix(lowC, highC, x);
          for (const sgn of [1, -1]) {
            const th = Math.PI / 2 + sgn * (i + .5) / NB * Math.PI;
            const c = Math.cos(th), sn = Math.sin(th);
            ringG.moveTo(c * R0, sn * R0).lineTo(c * (R0 + len), sn * (R0 + len)).stroke({ width: 13, color: col, cap: 'round', alpha: .18 });
            ringG.moveTo(c * R0, sn * R0).lineTo(c * (R0 + len), sn * (R0 + len)).stroke({ width: 6, color: col, cap: 'round' });
          }
        }
        center.sc = tt > .8 ? 1 + kick * .04 * gain : center.sc;
        glow.alpha = .6 + kick * .4;
        const cur = 83 + tt, k = cur / 245;
        fill.clear().roundRect(px0, -4, L * k, 8, 4).fill(highC).circle(px0 + L * k, 0, 11).fill(0xFFFFFF);
        tA.text = mmss(cur);
      });
      tl.set({}, {}, 8);
    },
    thumbT: 4,
  });

  /* =================================================================
     14. 敬拜背景 Loop
     ================================================================= */
  MG.add({
    id: 'worship-bg', cat: 'music', title: '敬拜背景 Loop', sub: '柔和流動漸層＋光束＋光點，8 秒無縫循環，可放一行歌詞。',
    use: '敬拜時段的歌詞背景、禱告時間、節目片段之間的氛圍畫面。', fit: '敬拜讚美、禱告會、靈修節目', dur: 8, hold: 0, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['無縫循環', '低解析漸層放大', '光束', '光點漂浮'],
    fields: [
      { k: 'lyric', label: '歌詞（一行）', v: '耶和華是我的牧者' },
      { k: 'show', label: '顯示歌詞', v: '顯示', type: 'select', options: ['顯示', '不顯示'] },
    ],
    prompt: `1. 全部動態以 ω = 2π/8 的整數倍計算，確保第 0 秒與第 8 秒畫面完全一致，可無限循環。
2. 底層：480×270 的 Canvas 每格重畫，主色壓暗的底色上疊 4 團大型放射漸層色光（主色、副色、強調色），中心沿不同的整數倍圓／橢圓軌跡移動，再放大 4 倍鋪滿，形成柔和流動的漸層。
3. 中層：5 道從畫面上方灑下的柔光光束（左右柔邊、上亮下淡，強調色混白），以「加亮」混合，角度隨 sin(ωt) 緩慢擺動、亮度呼吸。
4. 上層：70 顆柔光光點由下往上飄，每 8 秒剛好飄過整個畫面 1 或 2 次；左右輕微搖擺、亮度閃爍。
5. 四周暗角；中央可選放一行歌詞（78px 白字、柔和投影），亮度隨 ωt 輕微呼吸。`,
    build(s, f, t, tl, h) {
      const w = 2 * Math.PI / 8;
      const base = h.liveCanvas(480, 270); base.scale.set(4); s.addChild(base);
      const bgc = h.css(h.mix(t.c1, 0x000000, .78));
      const B = [
        { c: t.c1, m: 1, n: 1, ax: 150, ay: 70, ph: 0, r: 230, a: .55 },
        { c: t.c2, m: -1, n: 2, ax: 170, ay: 60, ph: 2, r: 210, a: .42 },
        { c: t.acc, m: 2, n: 1, ax: 120, ay: 80, ph: 4, r: 170, a: .22 },
        { c: h.mix(t.c2, 0xFFFFFF, .3), m: 1, n: -1, ax: 190, ay: 50, ph: 1, r: 190, a: .28 },
      ];
      const beams = [];
      for (let i = 0; i < 5; i++) {
        const bm = h.canvas(320, 1500, (x, W, H) => {
          const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.fillRect(0, 0, W, H);
          x.globalCompositeOperation = 'destination-in';
          const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.7, 'rgba(0,0,0,.25)'); v.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = v; x.fillRect(0, 0, W, H);
        });
        bm.anchor.set(.5, 0); bm.x = 260 + i * 350; bm.y = -120; bm.tint = h.mix(t.acc, 0xFFFFFF, .55); bm.blendMode = 'add';
        s.addChild(bm); beams.push({ bm, base: -24 + i * 12, ph: i * 1.3, k: 1 + (i % 2) });
      }
      const rnd = MG.rng(17), span = h.H + 100;
      const dots = Array.from({ length: 70 }, () => {
        const g = h.glow(5 + rnd() * 12, rnd() < .5 ? 0xFFFFFF : h.mix(t.acc, 0xFFFFFF, .4), .9); g.anchor.set(.5); g.blendMode = 'add'; s.addChild(g);
        return { g, x: rnd() * h.W, y: rnd() * span, k: rnd() < .6 ? 1 : 2, m: 1 + Math.floor(rnd() * 2), j: 1 + Math.floor(rnd() * 3), ph: rnd() * 6.28 };
      });
      const vig = h.grad(h.W, h.H, ['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.6)'], { radial: true }); s.addChild(vig);
      let ly = null;
      if (f.show !== '不顯示' && f.lyric) {
        ly = h.T(f.lyric, 78, { w: 700, fill: 0xFFFFFF, ls: 10, shadow: true, sa: .45, sb: 18, sd: 4 }); ly.x = h.cx; ly.y = h.cy;
        if (ly.width > 1600) ly.sc = 1600 / ly.width;
        const halo = h.glow(400, 0x000000, .5); halo.anchor.set(.5); halo.x = h.cx; halo.y = h.cy; halo.scale.set(Math.max(1.4, ly.width * ly.scale.x / 520), .55); s.addChild(halo, ly);
      }
      h.tick(tt => {
        base.redraw((x, W, H) => {
          x.fillStyle = bgc; x.fillRect(0, 0, W, H);
          x.globalCompositeOperation = 'lighter';
          for (const b of B) {
            const px = W / 2 + Math.cos(w * b.m * tt + b.ph) * b.ax, py = H / 2 + Math.sin(w * b.n * tt + b.ph) * b.ay;
            const g = x.createRadialGradient(px, py, 0, px, py, b.r);
            g.addColorStop(0, h.css(b.c, b.a)); g.addColorStop(1, h.css(b.c, 0));
            x.fillStyle = g; x.fillRect(0, 0, W, H);
          }
          x.globalCompositeOperation = 'source-over';
        });
        for (const b of beams) { b.bm.rot = b.base + Math.sin(w * tt + b.ph) * 4; b.bm.alpha = .1 + .08 * (.5 + .5 * Math.sin(w * b.k * tt + b.ph)); }
        for (const d of dots) {
          d.g.y = ((d.y - tt / 8 * span * d.k) % span + span) % span - 50;
          d.g.x = d.x + Math.sin(w * d.m * tt + d.ph) * 30;
          d.g.alpha = .25 + .5 * (.5 + .5 * Math.sin(w * d.j * tt + d.ph));
        }
        if (ly) ly.alpha = .9 + .1 * Math.sin(w * tt);
      });
      tl.set({}, {}, 8);
    },
    thumbT: 2,
  });
})();
