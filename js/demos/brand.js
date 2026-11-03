/* ===== 節目包裝 ===== */

MG.add({ vc: true,
  id: 'title-reveal', cat: 'brand', title: '片頭標題揭示', sub: '節目名稱逐字聚焦出現，光線掃過、粒子收攏。',
  use: '節目片頭最後 5 秒、單元開場。', fit: '所有節目片頭', dur: 5, alpha: false, bg: 'black',
  tags: ['GSAP stagger', '模糊聚焦', '粒子', '光線掃射'],
  fields: [{ k: 'title', label: '節目名稱', v: '好消息會客室' }, { k: 'sub', label: '副標', v: 'GOOD TV 好消息電視台' }],
  prompt: `1. 0–0.8 秒：深色漸層背景（主色→近黑），中央 120 顆金色光點由四周往中心收攏。
2. 0.6–1.6 秒：節目名稱逐字出現，每字從模糊（blur 20）、放大 1.6 倍、透明，聚焦成清楚正常大小，字與字間隔 0.08 秒。
3. 1.7 秒：一道斜向強調色光帶由左掃到右，只在文字筆畫內可見（把文字拍成貼圖當 Alpha 遮罩）。
4. 2.0 秒：文字下方強調色線條由中間往兩側長出，副標淡入上移。
5. 停留時背景光點緩慢漂浮、標題輕微呼吸（scale 1→1.02）。`,
  build(s, f, t, tl, h) {
    const bg = h.grad(h.W, h.H, [h.mix(t.c1, 0x000000, .35), h.mix(t.c1, 0x000000, .85)], { radial: true }); s.addChild(bg);
    const rnd = MG.rng(11), dots = new PIXI.Container(); s.addChild(dots);
    for (let i = 0; i < 120; i++) {
      const g = h.glow(10 + rnd() * 18, t.acc, .9); g.anchor.set(.5);
      const a = rnd() * Math.PI * 2, d = 700 + rnd() * 600;
      g.x = h.cx + Math.cos(a) * d; g.y = h.cy + Math.sin(a) * d * .6; g.alpha = 0;
      dots.addChild(g);
      const tx = h.cx + (rnd() - .5) * 900, ty = h.cy + (rnd() - .5) * 360;
      tl.to(g, { x: tx, y: ty, alpha: .25 + rnd() * .6, duration: 1.2, ease: 'power3.out' }, rnd() * .4);
      const ph = rnd() * 6;
      h.tick(tt => { if (tt > 1.6) { g.y = ty + Math.sin(tt * .8 + ph) * 14; g.x = tx + Math.cos(tt * .6 + ph) * 10; } });
    }
    const word = h.chars(f.title, 150, { w: 800, fill: 0xFFFFFF, ls: 6, shadow: true }); word.x = h.cx; word.y = h.cy - 30; s.addChild(word);
    word.items.forEach((c, i) => {
      c.alpha = 0; c.sc = 1.6; c.blur = 20;
      tl.to(c, { alpha: 1, sc: 1, blur: 0, duration: .7, ease: 'power3.out' }, .6 + i * .08);
    });
    /* 光帶：以文字複製一份當遮罩 */
    const shine = h.grad(300, 400, [h.css(t.acc, 0), h.css(t.acc, .95), h.css(t.acc, 0)]);
    shine.anchor.set(.5); shine.rot = 20; shine.y = h.cy - 30; shine.x = h.cx - 900; s.addChild(shine);
    const m = h.chars(f.title, 150, { w: 800, fill: 0xFFFFFF, ls: 6 }); m.x = h.cx; m.y = h.cy - 30;
    shine.mask = h.snap(m, s); m.destroy({ children: true });
    tl.to(shine, { x: h.cx + 900, duration: .9, ease: 'power2.inOut' }, 1.7);
    const line = h.R(word.w + 80, 8, t.acc, { r: 4, c: true }); line.x = h.cx; line.y = h.cy + 75; line.sx = 0; s.addChild(line);
    tl.to(line, { sx: 1, duration: .7, ease: 'power3.inOut' }, 2.0);
    const sub = h.T(f.sub, 46, { w: 700, fill: t.acc, ls: 8 }); sub.x = h.cx; sub.y = h.cy + 145; sub.alpha = 0; s.addChild(sub);
    tl.fromTo(sub, { alpha: 0, y: h.cy + 175 }, { alpha: 1, y: h.cy + 145, duration: .6, ease: 'power2.out' }, 2.2);
    h.tick(tt => { if (tt > 2.6) word.sc = 1 + Math.sin((tt - 2.6) * 2) * .012; });
  },
});

MG.add({ vc: true,
  id: 'side-tag', cat: 'brand', title: '直立節目側標', sub: '畫面右側直立節目名，彈性滑入，定時光澤掃過。',
  use: '節目全程常駐的右側節目標，提醒觀眾正在看哪個節目。', fit: '談話、教學、講台節目', dur: 4.5, bg: 'bg_tech', theme: 'ai',
  tags: ['GSAP elastic', '遮罩', '光澤掃過', '循環待機'],
  fields: [{ k: 'name', label: '節目名稱（直排）', v: '電腦裡的AI整理師' }, { k: 'top', label: '上方小標', v: 'AI輕鬆學' }],
  prompt: `1. 畫面右側、距離邊緣 60px，一個圓角直立長條（寬 130px），主色到副色的直向漸層，外框 6px 強調色。
2. 節目名稱直排（每字一行），白字、粗體；上方圓形小標寫節目簡稱。
3. 進場：長條從畫面右側外滑入，ease 用 back.out(1.6)，0.7 秒；文字逐字由右淡入，間隔 0.04 秒。
4. 待機：每 2 秒一道白色斜向光澤從上往下掃過長條（只在長條內可見）；小標輕微上下浮動。`,
  build(s, f, t, tl, h) {
    const chars = [...f.name.replace(/\s/g, '')];
    const fs = 64, bw = 130, bh = chars.length * fs * 1.12 + 70;
    const box = new PIXI.Container(); box.x = h.W - 60 - bw / 2; box.y = h.cy + 40; s.addChild(box);
    const back = h.R(bw + 12, bh + 12, t.acc, { r: 30, c: true }); box.addChild(back);
    const body = h.grad(bw, bh, [t.c1, t.c2], { dir: 'v', r: 26 }); body.anchor.set(.5); box.addChild(body);
    const items = chars.map((c, i) => {
      const tx = h.T(c, fs, { w: 800, fill: t.ink, shadow: 0x000000, sa: .3 }); tx.y = -bh / 2 + 35 + fs * .56 + i * fs * 1.12; box.addChild(tx); return tx;
    });
    const badge = new PIXI.Container(); badge.y = -bh / 2 - 46; box.addChild(badge);
    badge.addChild(h.R(200, 70, 0xFFFFFF, { r: 35, c: true, stroke: t.acc, sw: 5 }));
    const bt = h.T(f.top, 32, { w: 800, fill: t.c1 }); badge.addChild(bt);
    if (bt.width > 180) bt.sc = 180 / bt.width;
    const shine = h.grad(bw * 2, 120, ['rgba(255,255,255,0)', 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)'], { dir: 'v' });
    shine.anchor.set(.5); shine.rot = -25; box.addChild(shine);
    const m = h.R(bw, bh, 0xFFFFFF, { r: 26, c: true }); box.addChild(m); shine.mask = m;
    box.x = h.W + 200;
    tl.to(box, { x: h.W - 60 - bw / 2, duration: .8, ease: 'back.out(1.6)' }, .1);
    items.forEach((it, i) => { it.alpha = 0; tl.fromTo(it, { alpha: 0, x: 30 }, { alpha: 1, x: 0, duration: .35, ease: 'power2.out' }, .5 + i * .04); });
    tl.fromTo(badge, { sc: 0 }, { sc: 1, duration: .5, ease: 'back.out(2.5)' }, .7);
    h.tick(tt => {
      const k = ((tt - 1.4) % 2 + 2) % 2 / 2;
      shine.y = -bh / 2 - 150 + k * (bh + 300); shine.visible = tt > 1.4;
      badge.y = -bh / 2 - 46 + Math.sin(tt * 2.2) * 4;
    });
  },
});

MG.add({ vc: true,
  id: 'stinger', cat: 'brand', title: '百葉窗轉場 Stinger', sub: '12 條直條交錯蓋滿畫面再打開，中央節目名一閃。',
  use: '單元與單元之間、廣告進出的轉場。剪輯時放在兩段影片交界即可。', fit: '所有節目', dur: 2.4, hold: .6, bg: 'bg_news',
  tags: ['GSAP stagger', '透明轉場', '色塊'],
  fields: [{ k: 'text', label: '中央文字', v: 'GOOD TV' }],
  prompt: `1. 12 條等寬直條，主色與強調色相間。
2. 0–0.6 秒：直條由上往下依序蓋下（stagger 0.035，power3.inOut），蓋滿整個畫面。
3. 0.7 秒：中央白色文字放大彈出（back.out），停 0.4 秒後縮小消失。
4. 1.3–1.9 秒：直條依序往下退出，露出下一段畫面。
5. 背景透明；完全蓋滿的那一格（約 0.8 秒）就是剪接點。`,
  build(s, f, t, tl, h) {
    const n = 12, bw = h.W / n;
    for (let i = 0; i < n; i++) {
      const b = h.R(bw + 2, h.H, i % 2 ? t.acc : t.c1); b.x = i * bw; b.y = -h.H; s.addChild(b);
      tl.to(b, { y: 0, duration: .5, ease: 'power3.inOut' }, i * .035);
      tl.to(b, { y: h.H, duration: .5, ease: 'power3.inOut' }, 1.3 + i * .035);
    }
    const tx = h.T(f.text, 150, { w: 800, fill: 0xFFFFFF, ls: 10, shadow: true }); tx.x = h.cx; tx.y = h.cy; tx.sc = 0; s.addChild(tx);
    tl.to(tx, { sc: 1, duration: .4, ease: 'back.out(2)' }, .6).to(tx, { sc: 0, alpha: 0, duration: .3, ease: 'power2.in' }, 1.2);
  },
  thumbT: .75,
});

MG.add({ vc: true,
  id: 'chapter', cat: 'brand', title: '段落標', sub: '大號段落編號＋斜切色帶，標示節目的第幾段。',
  use: '節目分段：第一段、第二段，或單元名稱。', fit: '講座、教學、健康節目', dur: 4, bg: 'bg_clinic', theme: 'goodtv',
  tags: ['GSAP timeline', '斜切遮罩', '數字翻轉'],
  fields: [{ k: 'num', label: '段落編號', v: '01' }, { k: 'title', label: '段落名稱', v: '認識三高' }, { k: 'sub', label: '說明', v: '血壓・血糖・血脂' }],
  prompt: `1. 畫面左側一條斜切色帶（平行四邊形，主色），從左外側刷入，0.5 秒。
2. 色帶上方大號編號（240px，強調色、白色描邊），由下往上翻入。
3. 段落名稱（110px 白字）從左滑入；說明文字（48px）稍後淡入。
4. 色帶右端有一條細的強調色斜線跟著刷過。
5. 3.3 秒後全部往左刷出。`,
  build(s, f, t, tl, h) {
    const g = new PIXI.Container(); g.x = 0; g.y = h.cy + 160; s.addChild(g);
    const band = new PIXI.Graphics().poly([0, -150, 1180, -150, 1080, 150, 0, 150]).fill(t.c1); g.addChild(band);
    const slash = new PIXI.Graphics().poly([1200, -150, 1240, -150, 1140, 150, 1100, 150]).fill(t.acc); g.addChild(slash);
    const m = h.R(1400, 850, 0xFFFFFF); m.y = -700; g.addChild(m);
    const content = new PIXI.Container(); g.addChild(content); content.mask = m;
    const num = h.T(f.num, 240, { w: 800, fill: t.acc, stroke: 0xFFFFFF, sw: 10, anchor: [0, 1], shadow: true }); num.x = 110; num.y = -60; content.addChild(num);
    const ti = h.T(f.title, 110, { w: 800, fill: 0xFFFFFF, anchor: [0, .5] }); ti.x = 120; ti.y = 0; g.addChild(ti);
    const sb = h.T(f.sub, 48, { w: 400, fill: 0xFFFFFF, anchor: [0, .5], ls: 4 }); sb.x = 124; sb.y = 95; g.addChild(sb);
    const bm = h.R(1400, 320, 0xFFFFFF); bm.y = -160; g.addChild(bm); band.mask = bm;
    tl.fromTo(bm, { x: -1400 }, { x: 0, duration: .55, ease: 'power3.out' }, 0);
    tl.fromTo(slash, { x: -1400 }, { x: 0, duration: .65, ease: 'power3.out' }, .08);
    tl.fromTo(num, { y: 200 }, { y: -60, duration: .6, ease: 'back.out(1.4)' }, .3);
    tl.fromTo(ti, { x: -700, alpha: 0 }, { x: 120, alpha: 1, duration: .6, ease: 'power3.out' }, .35);
    tl.fromTo(sb, { alpha: 0, y: 125 }, { alpha: 1, y: 95, duration: .5 }, .7);
    tl.to(g, { x: -1500, duration: .55, ease: 'power3.in' }, 3.3);
  },
  thumbT: 2,
});

MG.add({ vc: true,
  id: 'countdown', cat: 'brand', title: '直播倒數', sub: '圓環倒數＋數字翻跳，直播開始前使用。',
  use: '直播、特會、節目首播開始前的倒數畫面。', fit: '直播特會、跨年禱告會', dur: 5, hold: .3, alpha: false, bg: 'black',
  tags: ['tick 每格重畫', '圓弧', '數字彈跳'],
  fields: [{ k: 'sec', label: '倒數秒數', v: 5, type: 'num' }, { k: 'title', label: '標題', v: '直播即將開始' }],
  prompt: `1. 主色深色漸層背景，中央一個直徑 520px 的圓環，底環半透明白，進度環為強調色、圓頭端點。
2. 進度環隨時間順時針減少，每秒歸零一圈（依剩餘秒數）。
3. 每換一秒，中央大數字從 1.4 倍縮回 1 倍並淡入（back.out），舊數字向上淡出。
4. 圓環外側 24 個刻度點，目前秒數以內的刻度亮起。
5. 圓環下方標題文字，最後一秒文字變強調色並放大。`,
  build(s, f, t, tl, h) {
    const N = Math.max(1, Math.min(30, Math.round(+f.sec || 5)));
    s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .4), h.mix(t.c1, 0, .85)], { radial: true }));
    const ring = new PIXI.Graphics(); ring.x = h.cx; ring.y = h.cy - 50; s.addChild(ring);
    const nums = [];
    for (let i = N; i >= 1; i--) {
      const n = h.T(String(i), 260, { w: 800, fill: 0xFFFFFF }); n.x = h.cx; n.y = h.cy - 50; n.alpha = 0; s.addChild(n); nums.push(n);
      const at = N - i;
      tl.fromTo(n, { alpha: 0, sc: 1.5 }, { alpha: 1, sc: 1, duration: .35, ease: 'back.out(2)' }, at);
      if (i > 1) tl.to(n, { alpha: 0, y: h.cy - 130, duration: .25 }, at + .8);
    }
    const ti = h.T(f.title, 64, { w: 800, fill: 0xFFFFFF, ls: 6 }); ti.x = h.cx; ti.y = h.cy + 300; s.addChild(ti);
    tl.to(ti, { sc: 1.15, duration: .3, ease: 'back.out(2)' }, N - 1);
    tl.set(ti, { tint: t.acc }, N - 1);
    tl.set({}, {}, N);
    h.tick(tt => {
      const k = 1 - (tt % 1);
      ring.clear();
      ring.circle(0, 0, 260).stroke({ width: 22, color: 0xFFFFFF, alpha: .15 });
      if (tt < N) ring.moveTo(0, -260).arc(0, 0, 260, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).stroke({ width: 22, color: t.acc, cap: 'round' });
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2 - Math.PI / 2, on = i / 24 < k && tt < N;
        ring.circle(Math.cos(a) * 320, Math.sin(a) * 320, on ? 7 : 5).fill({ color: on ? t.acc : 0xFFFFFF, alpha: on ? 1 : .25 });
      }
    });
  },
  thumbT: 1.4,
});

MG.add({ vc: true,
  id: 'promo-date', cat: 'brand', title: '播出時間 Promo 卡', sub: '「每週六 晚上 8 點」日期方塊翻轉，搭配節目名。',
  use: '節目預告片結尾的播出時間、首播日期提醒。', fit: '節目宣傳 Promo', dur: 4.5, bg: 'bg_home', theme: 'abundant',
  tags: ['3D 翻轉（scaleY）', '彈性', '資訊卡'],
  fields: [{ k: 'name', label: '節目名稱', v: '豐盛人生' }, { k: 'day', label: '播出日', v: '每週六' }, { k: 'time', label: '時間', v: '20:00' }, { k: 'ch', label: '頻道', v: 'GOOD TV 第 3 頻道' }],
  prompt: `1. 畫面右下方資訊卡：白色圓角卡片，左側是主色日期方塊，右側節目名與頻道。
2. 卡片從下方彈入（back.out），0.6 秒。
3. 日期方塊上的「播出日」與「時間」以上下翻牌方式出現（scaleY 0→1），像機場翻牌。
4. 節目名稱逐字跳出；頻道文字淡入。
5. 卡片左上角一個強調色小三角「首播」標籤，每 1.5 秒輕輕晃動一下。`,
  build(s, f, t, tl, h) {
    const card = new PIXI.Container(); card.x = h.W - 820; card.y = h.H - 330; s.addChild(card);
    card.addChild(Object.assign(h.R(720, 230, 0x000000, { r: 28, a: .25 }), { x: 8, y: 12 }));
    card.addChild(h.R(720, 230, 0xFFFFFF, { r: 28 }));
    const dbox = h.grad(250, 230, [t.c1, t.c2], { dir: 'v', r: 28 }); card.addChild(dbox);
    const day = h.T(f.day, 54, { w: 800, fill: 0xFFFFFF }); day.x = 125; day.y = 72; card.addChild(day);
    const tm = h.T(f.time, 76, { w: 800, fill: t.acc === 0xFFFFFF ? 0xFFF3B0 : t.acc }); tm.x = 125; tm.y = 158; card.addChild(tm);
    const nm = h.chars(f.name, 70, { w: 800, fill: t.c2 }); nm.x = 290 + nm.w / 2; nm.y = 85; card.addChild(nm);
    if (nm.w > 400) { nm.sc = 400 / nm.w; nm.x = 290 + 200; }
    const ch = h.T(f.ch, 36, { w: 700, fill: 0x5A6680, anchor: [0, .5] }); ch.x = 292; ch.y = 165; card.addChild(ch);
    const tag = new PIXI.Container(); tag.x = 20; tag.y = -22; card.addChild(tag);
    tag.addChild(h.R(130, 56, t.c2, { r: 12, stroke: 0xFFFFFF, sw: 4 }));
    const tg = h.T('首播', 34, { w: 800, fill: 0xFFFFFF }); tg.x = 65; tg.y = 28; tag.addChild(tg);
    tl.fromTo(card, { y: h.H + 50, alpha: 0 }, { y: h.H - 330, alpha: 1, duration: .6, ease: 'back.out(1.4)' }, .1);
    tl.fromTo(day, { sy: 0 }, { sy: 1, duration: .35, ease: 'back.out(2)' }, .6);
    tl.fromTo(tm, { sy: 0 }, { sy: 1, duration: .35, ease: 'back.out(2)' }, .8);
    nm.items.forEach((c, i) => tl.fromTo(c, { y: 30, alpha: 0 }, { y: 0, alpha: 1, duration: .35, ease: 'back.out(3)' }, .8 + i * .06));
    tl.fromTo(ch, { alpha: 0 }, { alpha: 1, duration: .4 }, 1.3);
    tl.fromTo(tag, { sc: 0 }, { sc: 1, duration: .4, ease: 'back.out(3)' }, 1.1);
    h.tick(tt => { const k = (tt % 1.5) / 1.5; tag.rot = tt > 1.6 && k < .2 ? Math.sin(k / .2 * Math.PI * 3) * 6 : 0; });
  },
  thumbT: 2.5,
});
