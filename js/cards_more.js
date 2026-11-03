/* 圖解模板擴充：音樂節目、青年專區、好信息學堂、食譜類 共 11 款。
   由 cards.js 在建立 T 之後呼叫（window.CardsExt）。每款：fields、draw(g,S)，同 cards.js 的寫法。
   所有示範文字都是示意資料；歌詞、人名、營養數值使用前須確認授權與正確性。 */
(window.CardsExt = window.CardsExt || []).push((T, h) => {
  const { rows, parts, rgba } = h;
  const BGM = { k: 'bgm', l: '背景', t: 'sel', v: 'none', o: [['none', '透明（疊在影片上）'], ['full', '滿版漸層（可直接發社群）']] };
  const pr = r => parts(r);
  const num = (s, d = 0) => { const n = parseFloat(String(s).replace(/[^\d.]/g, '')); return isNaN(n) ? d : n; };

  /* 勾勾（用路徑畫，不依賴字型） */
  function check(g, cx, cy, s, color, lw) {
    const { ctx } = g; ctx.save(); ctx.beginPath();
    ctx.moveTo(cx - s * .55, cy + s * .02); ctx.lineTo(cx - s * .12, cy + s * .45); ctx.lineTo(cx + s * .6, cy - s * .42);
    ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.stroke(); ctx.restore();
    g.mark(cx - s, cy - s, s * 2, s * 2);
  }
  /* 帶標題欄的卡片：回傳內容起點。h 為整張卡高度（含標題欄） */
  function panel(g, S, o) {
    const { W, H, P, u } = g;
    if (S.bgm === 'full') g.bg();
    const x = (W - o.w) / 2, y = o.y ?? (H - o.h) / 2, hh = o.title ? 112 * u : 0;
    g.rr(x, y, o.w, o.h, 30 * u, P.paper, { shadow: 1 });
    if (o.title) {
      g.rr(x, y, o.w, hh, [30 * u, 30 * u, 0, 0], P.main); g.rr(x, y + hh, o.w, 8 * u, 0, P.pop);
      const tagW = o.tag ? g.measure(o.tag, 700, 28 * u) + 40 * u : 0;
      const f = g.fit(o.title, 800, o.w - 88 * u - (tagW ? tagW + 30 * u : 0), hh - 22 * u, 46 * u, 24, 1.1);
      g.lines(f.lines, x + 44 * u, y + (hh - f.h) / 2, { size: f.size, lh: 1.1, color: P.ink, w: 800 });
      if (o.tag) { g.rr(x + o.w - tagW - 36 * u, y + hh / 2 - 27 * u, tagW, 54 * u, 27 * u, P.pop); g.text(o.tag, x + o.w - tagW / 2 - 36 * u, y + hh / 2, { size: 28 * u, w: 700, color: P.popInk, align: 'center' }); }
    }
    return { x, y, w: o.w, hh, top: y + hh + 8 * u };
  }
  const pw = (g, land = 1500) => g.H >= g.W ? g.W - 100 : Math.min(land, g.W - 260);

  /* ================= A1 歌詞字卡 ================= */
  T.lyric = {
    group: 'music', label: '歌詞字卡', desc: '單頁歌詞，含曲名與段落標籤（音樂節目、敬拜）',
    hint: '歌詞請填已取得授權的內容；示範文字只是示意。歌詞條與無底板款是透明底，可直接疊在影片下方。',
    fields: [
      { k: 'title', l: '曲名', t: 'text', v: '（示意）詩歌曲名' },
      { k: 'part', l: '段落標籤（可留空）', t: 'text', v: '副歌' },
      { k: 'text', l: '歌詞（每行一句）', t: 'area', v: '歌詞第一行放在這裡\n歌詞第二行放在這裡\n歌詞第三行放在這裡\n歌詞第四行放在這裡', rows: 5 },
      { k: 'who', l: '演唱／作詞（可留空）', t: 'text', v: '演唱：示範團隊' },
      { k: 'style', l: '款式', t: 'sel', v: 'card', o: [['card', '置中卡片'], ['band', '下方歌詞條'], ['plain', '無底板（白字加陰影）']] },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g, port = H >= W, text = rows(S.text).join('\n') || ' ', title = S.title || '', part = S.part || '', who = S.who || '';
      if (S.style === 'band') {
        const M = port ? 60 : 150, f = g.fit(text, 800, W - 2 * M, H * .28, (port ? 62 : 66) * u, 30, 1.45);
        const topH = (title || part) ? 62 * u : 0, bh = topH + f.h + 70 * u + (who ? 40 * u : 0), y = H - bh - 40 * u;
        g.rr(0, y, W, bh, 0, rgba(P.main, .94)); g.rr(0, y, W, 7 * u, 0, P.pop);
        let yy = y + 30 * u;
        if (topH) {
          let x = M;
          if (part) { const w = g.measure(part, 700, 26 * u) + 34 * u; g.rr(x, yy, w, 44 * u, 22 * u, P.pop); g.text(part, x + w / 2, yy + 22 * u, { size: 26 * u, w: 700, color: P.popInk, align: 'center' }); x += w + 18 * u; }
          if (title) g.text(title, x, yy + 22 * u, { size: 30 * u, w: 700, color: P.pop });
          yy += topH;
        }
        g.lines(f.lines, W / 2, yy, { size: f.size, lh: 1.45, color: P.ink, w: 800, align: 'center' });
        if (who) g.text(who, W - M, y + bh - 40 * u, { size: 26 * u, w: 500, color: rgba(P.ink, .8), align: 'right' });
      } else if (S.style === 'plain') {
        const M = port ? 60 : 140, f = g.fit(text, 800, W - 2 * M, H * .3, (port ? 66 : 72) * u, 30, 1.4);
        const y = H - 110 * u - f.h - (who ? 56 * u : 0) - (part ? 70 * u : 0);
        if (part) { const w = g.measure(part, 700, 28 * u) + 38 * u; g.rr((W - w) / 2, y, w, 48 * u, 24 * u, P.pop); g.text(part, W / 2, y + 24 * u, { size: 28 * u, w: 700, color: P.popInk, align: 'center' }); }
        const y2 = y + (part ? 70 * u : 0);
        g.lines(f.lines, W / 2, y2, { size: f.size, lh: 1.4, color: '#FFFFFF', w: 800, align: 'center', shadow: 1 });
        if (who) g.text(who, W / 2, y2 + f.h + 34 * u, { size: 30 * u, w: 700, color: P.pop, align: 'center', shadow: 1 });
      } else {
        const cw = port ? W - 120 : Math.min(W * .64, 1220), f = g.fit(text, 800, cw - 130 * u, H * .46, 70 * u, 30, 1.5);
        const ch = (title ? 112 * u : 0) + f.h + 90 * u + (who ? 56 * u : 0);
        const p = panel(g, S, { w: cw, h: ch, title, tag: part });
        g.lines(f.lines, p.x + cw / 2, p.top + 40 * u, { size: f.size, lh: 1.5, color: P.paperInk, w: 800, align: 'center' });
        if (who) g.text(who, p.x + cw - 44 * u, p.y + ch - 40 * u, { size: 28 * u, w: 500, color: rgba(P.paperInk, .7), align: 'right' });
      }
    },
  };

  /* ================= A2 曲目表 ================= */
  T.setlist = {
    group: 'music', label: '曲目表', desc: '節目或音樂會的曲目順序，可標出目前這一首',
    hint: '每行一首：曲名｜演唱者（演唱者可省略），最多 8 首。「目前第幾首」可用來在直播或預告時標出正在唱的歌。',
    fields: [
      { k: 'title', l: '標題', t: 'text', v: '今晚的曲目' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '音樂會' },
      { k: 'items', l: '曲目（每行：曲名｜演唱者）', t: 'area', v: '示範曲目一｜示範歌手 A\n示範曲目二｜示範歌手 B\n示範曲目三｜示範合唱團\n示範曲目四｜示範歌手 A\n示範曲目五｜全體', rows: 7 },
      { k: 'cur', l: '目前第幾首（0＝不標示）', t: 'range', v: 2, min: 0, max: 8, u: '' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g;
      const it = rows(S.items).slice(0, 8).map(r => { const p = pr(r); return { t: p[0] || '', s: p.slice(1).join('｜') }; });
      if (!it.length) return;
      const n = it.length, cw = pw(g, 1300), hh = S.title ? 112 * u : 0;
      const rowH = Math.min(108 * u, (H * .8 - hh - 60 * u) / n), ch = hh + 8 * u + n * rowH + 48 * u;
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      it.forEach((s, i) => {
        const y = p.top + 24 * u + i * rowH, cur = +S.cur === i + 1, d = Math.min(64 * u, rowH * .66), cy = y + rowH / 2;
        if (cur) g.rr(p.x + 22 * u, y + 4 * u, cw - 44 * u, rowH - 8 * u, 18 * u, rgba(P.pop, .28));
        else if (i) g.rr(p.x + 60 * u, y, cw - 120 * u, 2 * u, 1 * u, rgba(P.paperInk, .1));
        g.circle(p.x + 44 * u + d / 2, cy, d / 2, cur ? P.pop : P.main);
        g.text(String(i + 1), p.x + 44 * u + d / 2, cy + 1, { size: d * .48, w: 800, color: cur ? P.popInk : P.ink, align: 'center' });
        const sz = Math.min(46 * u, rowH * .46), sw = s.s ? g.measure(s.s, 500, sz * .7) : 0;
        const f = g.fit(s.t, 800, cw - 44 * u - d - 40 * u - 44 * u - (sw ? sw + 30 * u : 0), rowH * .8, sz, 20, 1.1);
        g.lines(f.lines, p.x + 44 * u + d + 28 * u, cy - f.h / 2, { size: f.size, lh: 1.1, color: P.paperInk, w: 800 });
        if (s.s) g.text(s.s, p.x + cw - 44 * u, cy, { size: sz * .7, w: 500, color: rgba(P.paperInk, .75), align: 'right' });
        if (cur) { g.text('正在播放', p.x + cw - 44 * u - sw - 28 * u, cy, { size: 22 * u, w: 800, color: P.main, align: 'right' }); }
      });
    },
  };

  /* ================= A3 活動／音樂會海報卡 ================= */
  T.event = {
    group: 'music', label: '活動海報卡', desc: '音樂會、特會、直播活動的預告卡（含日期、地點、演出者）',
    hint: '海報款含滿版背景，適合直接發社群；資訊條款是透明底，可疊在影片下方。日期地點請與主辦單位確認。',
    fields: [
      { k: 'kind', l: '類別標籤', t: 'text', v: '音樂會' },
      { k: 'title', l: '活動名稱', t: 'area', v: '（示意）感恩音樂會', rows: 2 },
      { k: 'date', l: '日期時間', t: 'text', v: '11 月 15 日（六）19:30' },
      { k: 'place', l: '地點', t: 'text', v: '示範教會 大禮堂' },
      { k: 'who', l: '演出者／主持（每行一項）', t: 'area', v: '演出：示範樂團\n主持：示範主持人', rows: 3 },
      { k: 'note', l: '備註（可留空）', t: 'text', v: '免費入場・歡迎邀請朋友' },
      { k: 'style', l: '款式', t: 'sel', v: 'poster', o: [['poster', '海報（滿版背景）'], ['strip', '資訊條（透明底）']] },
    ],
    draw(g, S) {
      const { ctx, W, H, P, u } = g, port = H >= W, kind = S.kind || '', date = S.date || '', place = S.place || '', note = S.note || '';
      const title = String(S.title || ' ').replace(/\n+/g, ' ').trim() || ' ', who = rows(S.who);
      if (S.style === 'strip') {
        const cw = pw(g, 1500), tf = g.fit(title, 800, cw - 100 * u, 130 * u, 56 * u, 28, 1.15);
        const ch = 40 * u + tf.h + 18 * u + 56 * u + (who.length ? 44 * u : 0) + 34 * u, y = H - ch - 70 * u;
        g.rr((W - cw) / 2, y, cw, ch, 26 * u, rgba(P.main, .95), { shadow: 1 }); g.rr((W - cw) / 2, y, 14 * u, ch, [26 * u, 0, 0, 26 * u], P.pop);
        let yy = y + 36 * u, x = (W - cw) / 2 + 50 * u;
        if (kind) { const w = g.measure(kind, 700, 24 * u) + 30 * u; g.rr(x, yy - 8 * u, w, 40 * u, 20 * u, P.pop); g.text(kind, x + w / 2, yy + 12 * u, { size: 24 * u, w: 700, color: P.popInk, align: 'center' }); x += w + 18 * u; }
        g.lines(tf.lines, x, yy - 14 * u + (kind ? 0 : 0), { size: tf.size, lh: 1.15, color: P.ink, w: 800 });
        yy += tf.h + 22 * u;
        g.text([date, place].filter(Boolean).join('　｜　'), (W - cw) / 2 + 50 * u, yy + 20 * u, { size: 34 * u, w: 700, color: P.pop });
        if (who.length) g.text(who.join('　'), (W - cw) / 2 + 50 * u, yy + 70 * u, { size: 28 * u, w: 500, color: rgba(P.ink, .85) });
        return;
      }
      g.bg();
      /* 裝飾圓 */
      ctx.save(); ctx.fillStyle = rgba(P.pop, .20); ctx.beginPath(); ctx.arc(port ? W * .92 : W * .86, port ? H * .1 : H * .22, (port ? 260 : 330) * u, 0, 7); ctx.fill();
      ctx.fillStyle = rgba(P.sub, .30); ctx.beginPath(); ctx.arc(port ? W * .05 : W * .78, port ? H * .95 : H * .98, (port ? 300 : 280) * u, 0, 7); ctx.fill(); ctx.restore();
      const M = port ? 84 : 150, mw = port ? W - 2 * M : W * .62;
      const tf = g.fit(title, 800, mw, H * (port ? .26 : .34), (port ? 118 : 120) * u, 44, 1.2);
      const hasKind = !!kind, total = (hasKind ? 78 * u : 0) + tf.h + 54 * u + 96 * u + (place ? 74 * u : 0) + who.length * 58 * u + (note ? 100 * u : 0);
      let y = (H - total) / 2;
      if (hasKind) { const w = g.measure(kind, 700, 32 * u) + 48 * u; g.rr(M, y, w, 56 * u, 28 * u, P.pop); g.text(kind, M + w / 2, y + 28 * u, { size: 32 * u, w: 700, color: P.popInk, align: 'center' }); y += 78 * u; }
      g.lines(tf.lines, M, y, { size: tf.size, lh: 1.2, color: P.bgInk, w: 800, shadow: 1 }); y += tf.h + 22 * u;
      g.rr(M, y, 150 * u, 8 * u, 4 * u, P.pop); y += 40 * u;
      if (date) { const dw = Math.min(mw, g.measure(date, 800, 46 * u) + 64 * u); g.rr(M, y, dw, 80 * u, 40 * u, P.paper, { shadow: 1 }); g.text(date, M + dw / 2, y + 40 * u, { size: 46 * u, w: 800, color: P.main, align: 'center' }); }
      y += 96 * u;
      if (place) { g.text('◆ ' + place, M, y + 20 * u, { size: 40 * u, w: 700, color: P.bgInk, shadow: 1 }); y += 74 * u; }
      who.forEach(l => { g.text(l, M, y + 20 * u, { size: 34 * u, w: 500, color: P.bgInk, shadow: 1 }); y += 58 * u; });
      if (note) { const nw = g.measure(note, 700, 30 * u) + 56 * u; g.rr(M, y + 30 * u, nw, 62 * u, 31 * u, rgba('#000000', .28)); g.text(note, M + nw / 2, y + 61 * u, { size: 30 * u, w: 700, color: P.bgInk, align: 'center' }); }
    },
  };

  /* ================= B3 投票圖卡 ================= */
  T.vote = {
    group: 'youth', label: '投票圖卡', desc: '二到四個選項的投票結果，領先者自動標出',
    hint: '每行一個選項：選項｜百分比。領先的選項會自動用強調色。票數與百分比請填實際結果；示範數字只是示意。',
    fields: [
      { k: 'q', l: '題目', t: 'text', v: '你比較想先聊哪個主題？（示意）' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '投票結果' },
      { k: 'opts', l: '選項（每行：選項｜百分比）', t: 'area', v: '信仰與工作｜46\n感情與家庭｜32\n情緒與壓力｜22', rows: 5 },
      { k: 'note', l: '備註（可留空）', t: 'text', v: '共 1,234 人投票（示意）' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g;
      const it = rows(S.opts).slice(0, 4).map(r => { const p = pr(r); return { t: p[0] || '', v: Math.max(0, Math.min(100, num(p[1], 0))) }; });
      if (!it.length) return;
      const n = it.length, cw = pw(g, 1200), mx = Math.max(...it.map(i => i.v)), blk = 128 * u;
      const ch = 112 * u + 8 * u + n * blk + (S.note ? 70 * u : 30 * u) + 36 * u;
      const p = panel(g, S, { w: cw, h: ch, title: S.q, tag: S.tag });
      it.forEach((o, i) => {
        const y = p.top + 28 * u + i * blk, win = o.v === mx && mx > 0, bx = p.x + 52 * u, bw = cw - 104 * u, by = y + 54 * u;
        const lf = g.fit(o.t, 800, bw - 230 * u, 50 * u, 40 * u, 20, 1.1);
        g.lines(lf.lines, bx, y + 8 * u, { size: lf.size, lh: 1.1, color: P.paperInk, w: 800 });
        if (win) { const tx = bx + g.measure(o.t, 800, lf.size) + 16 * u; g.rr(tx, y + 8 * u + (lf.h - 36 * u) / 2, 78 * u, 36 * u, 18 * u, P.pop); g.text('領先', tx + 39 * u, y + 8 * u + lf.h / 2, { size: 22 * u, w: 800, color: P.popInk, align: 'center' }); }
        g.text(o.v + '%', bx + bw, y + 8 * u + lf.h / 2, { size: 46 * u, w: 800, color: win ? P.main : rgba(P.paperInk, .7), align: 'right' });
        g.rr(bx, by, bw, 34 * u, 17 * u, rgba(P.main, .12));
        if (o.v > 0) g.rr(bx, by, Math.max(34 * u, bw * o.v / 100), 34 * u, 17 * u, win ? P.pop : P.sub);
      });
      if (S.note) g.text(S.note, p.x + cw / 2, p.y + ch - 50 * u, { size: 26 * u, w: 500, color: rgba(P.paperInk, .65), align: 'center' });
    },
  };

  /* ================= B4 懶人包 ================= */
  T.tips = {
    group: 'youth', label: '懶人包', desc: '一頁看完 3～6 個重點（青年、教學、健康節目都可用）',
    hint: '每行一個重點：標題｜說明（說明可省略），最多 6 點。橫向畫面超過 3 點會自動分兩欄。',
    fields: [
      { k: 'title', l: '標題', t: 'text', v: '懶人包：三步開始每天讀經' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '重點整理' },
      { k: 'items', l: '重點（每行：標題｜說明）', t: 'area', v: '固定時間｜每天挑同一個時段，十分鐘就好\n從福音書開始｜先讀馬可福音，故事性強\n寫一句心得｜讀完用一句話記下來', rows: 7 },
      { k: 'note', l: '底部一句話（可留空）', t: 'text', v: '' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g, port = H >= W;
      const it = rows(S.items).slice(0, 6).map(r => { const p = pr(r); return { t: p[0] || '', d: p.slice(1).join('｜') }; });
      if (!it.length) return;
      const n = it.length, cols = !port && n > 3 ? 2 : 1, rn = Math.ceil(n / cols), cw = cols === 2 ? Math.min(W - 200, 1640) : pw(g, 1240);
      const cellH = Math.min(176 * u, (H * .8 - 160 * u - (S.note ? 80 * u : 0)) / rn), ch = 112 * u + 8 * u + rn * cellH + 56 * u + (S.note ? 80 * u : 0);
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      const gap = 36 * u, colW = (cw - 88 * u - gap * (cols - 1)) / cols;
      it.forEach((s, i) => {
        const c = cols === 2 ? (i < rn ? 0 : 1) : 0, r = cols === 2 ? (i < rn ? i : i - rn) : i;
        const x = p.x + 44 * u + c * (colW + gap), y = p.top + 28 * u + r * cellH, d = Math.min(78 * u, cellH * .6);
        g.circle(x + d / 2, y + cellH / 2 - 8 * u, d / 2, P.pop);
        g.text(String(i + 1), x + d / 2, y + cellH / 2 - 6 * u, { size: d * .58, w: 800, color: P.popInk, align: 'center' });
        const tw = colW - d - 28 * u, ts = Math.min(42 * u, cellH * .26);
        const tf = g.fit(s.t, 800, tw, cellH * .4, ts, 20, 1.15), df = s.d ? g.fit(s.d, 500, tw, cellH * .46, ts * .68, 15, 1.35) : null;
        const hh = tf.h + (df ? 8 * u + df.h : 0); let yy = y + (cellH - hh) / 2 - 8 * u;
        yy += g.lines(tf.lines, x + d + 28 * u, yy, { size: tf.size, lh: 1.15, color: P.main, w: 800 });
        if (df) g.lines(df.lines, x + d + 28 * u, yy + 8 * u, { size: df.size, lh: 1.35, color: rgba(P.paperInk, .82), w: 500 });
        if (r < rn - 1) g.rr(x, y + cellH - 6 * u, colW, 2 * u, 1 * u, rgba(P.paperInk, .1));
      });
      if (S.note) { const ny = p.y + ch - 80 * u, nw = Math.min(cw - 88 * u, g.measure(S.note, 800, 34 * u) + 80 * u); g.rr(p.x + (cw - nw) / 2, ny, nw, 60 * u, 30 * u, P.main); g.text(S.note, p.x + cw / 2, ny + 30 * u, { size: 34 * u, w: 800, color: P.ink, align: 'center' }); }
    },
  };

  /* ================= B5 反應貼圖組 ================= */
  T.react = {
    group: 'youth', label: '反應貼圖', desc: '「哇」「真的嗎」「+1」這類疊在影片上的反應字貼紙',
    hint: '每行一張貼紙，最多 9 張。選「只裁切物件」可得到一整張貼圖組；要單張請用「批次輸出」，每行會輸出成一個透明 PNG。',
    fields: [
      { k: 'words', l: '貼紙文字（每行一張）', t: 'area', v: '哇！\n真的嗎？\n+1\n阿們\n太神啦\n笑死', rows: 6 },
      { k: 'style', l: '款式', t: 'sel', v: 'burst', o: [['burst', '爆炸星芒'], ['bubble', '對話氣泡'], ['tag', '膠囊標籤']] },
    ],
    batch: { hint: '每行一張貼紙，每張輸出成一個透明 PNG（單張置中）。', sample: '哇！\n真的嗎？\n+1\n阿們', map: p => ({ words: p[0] }), file: p => p[0] },
    draw(g, S) {
      const { ctx, W, H, P, u } = g, port = H >= W;
      const ws = rows(S.words).slice(0, 9); if (!ws.length) return;
      const n = ws.length, cols = n === 1 ? 1 : port ? 2 : Math.min(3, n), rn = Math.ceil(n / cols);
      const cw = Math.min(n === 1 ? 760 * u : 520 * u, (W - 120) / cols), chh = Math.min(cw * .74, (H - 120) / rn);
      const x0 = (W - cols * cw) / 2, y0 = (H - rn * chh) / 2;
      ws.forEach((w, i) => {
        const c = i % cols, r = Math.floor(i / cols), cx = x0 + c * cw + cw / 2, cy = y0 + r * chh + chh / 2, rot = ((i % 3) - 1) * 5 * Math.PI / 180 + (i % 2 ? .03 : -.03);
        const R = Math.min(cw, chh) * .46;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        const fs = (() => { let s = R * .72; while (s > 24 && g.measure(w, 800, s) > R * 1.5) s -= 2; return s; })();
        if (S.style === 'bubble') {
          const bw = Math.max(R * 1.5, g.measure(w, 800, fs) + R * .6), bh = R * 1.2;
          ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u;
          ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * .42); ctx.moveTo(-bw * .25, bh / 2 - 2); ctx.lineTo(-bw * .38, bh / 2 + R * .34); ctx.lineTo(-bw * .05, bh / 2 - 2);
          ctx.fillStyle = P.paper; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 7 * u; ctx.strokeStyle = P.main; ctx.stroke();
          g.mark(cx - bw / 2 - 40, cy - bh / 2 - 40, bw + 80, bh + R * .34 + 80);
          ctx.restore(); g.text(w, cx, cy - 4 * u, { size: fs, w: 800, color: P.main, align: 'center' }); return;
        }
        if (S.style === 'tag') {
          const bw = Math.max(R * 1.3, g.measure(w, 800, fs * .9) + R * 1.05), bh = R * .95;
          ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u;
          ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fillStyle = P.main; ctx.fill(); ctx.shadowColor = 'transparent';
          ctx.beginPath(); ctx.arc(-bw / 2 + bh * .42, 0, bh * .17, 0, 7); ctx.fillStyle = P.pop; ctx.fill();
          g.mark(cx - bw / 2 - 40, cy - bh / 2 - 40, bw + 80, bh + 80);
          ctx.restore(); g.text(w, cx + bh * .26, cy, { size: fs * .9, w: 800, color: P.ink, align: 'center' }); return;
        }
        const pts = 14; ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u;
        ctx.beginPath();
        for (let k = 0; k < pts * 2; k++) { const a = k * Math.PI / pts, rr = k % 2 ? R * .78 : R * 1.02; ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr * (1.15), Math.sin(a) * rr * .92); }
        ctx.closePath(); ctx.fillStyle = P.pop; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 8 * u; ctx.lineJoin = 'round'; ctx.strokeStyle = P.paper; ctx.stroke();
        g.mark(cx - R * 1.3, cy - R * 1.2, R * 2.6, R * 2.4);
        ctx.restore(); g.text(w, cx, cy, { size: fs, w: 800, color: P.popInk, align: 'center' });
      });
    },
  };

  /* ================= C3 課程大綱 ================= */
  T.syllabus = {
    group: 'class', label: '課程大綱', desc: '好信息學堂、查經班的課程列表，目前這一課高亮',
    hint: '每行一課：課名｜重點（重點可省略），最多 10 課。已上完的課打勾，未上的淡色顯示。示範內容只是示意。',
    fields: [
      { k: 'title', l: '課程名稱', t: 'text', v: '基督徒新生命（八堂課）' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '好信息學堂' },
      { k: 'items', l: '課程（每行：課名｜重點）', t: 'area', v: '認識福音｜神為什麼愛我\n信靠耶穌｜如何成為神的兒女\n讀聖經｜每天讀一點\n禱告｜學習與神說話\n教會生活｜在群體中成長\n靈命成長｜面對軟弱\n服事｜用恩賜愛人\n傳揚｜分享你的故事', rows: 9 },
      { k: 'cur', l: '目前第幾課（0＝不標示）', t: 'range', v: 3, min: 0, max: 10, u: '' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g, port = H >= W;
      const it = rows(S.items).slice(0, 10).map(r => { const p = pr(r); return { t: p[0] || '', d: p.slice(1).join('｜') }; });
      if (!it.length) return;
      const n = it.length, cols = !port && n > 5 ? 2 : 1, rn = Math.ceil(n / cols), cw = cols === 2 ? Math.min(W - 200, 1640) : pw(g, 1240);
      const rowH = Math.min(112 * u, (H * .8 - 150 * u) / rn), ch = 112 * u + 8 * u + rn * rowH + 56 * u;
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      const gap = 30 * u, colW = (cw - 80 * u - gap * (cols - 1)) / cols;
      it.forEach((s, i) => {
        const c = cols === 2 ? (i < rn ? 0 : 1) : 0, r = cols === 2 ? (i < rn ? i : i - rn) : i, cur = +S.cur === i + 1, done = +S.cur > i + 1, fut = +S.cur > 0 && !cur && !done;
        const x = p.x + 40 * u + c * (colW + gap), y = p.top + 28 * u + r * rowH, d = Math.min(64 * u, rowH * .6), cy = y + rowH / 2;
        if (cur) g.rr(x - 10 * u, y + 3 * u, colW + 20 * u, rowH - 6 * u, 18 * u, rgba(P.pop, .28));
        g.circle(x + d / 2, cy, d / 2, cur ? P.pop : done ? P.sub : fut ? rgba(P.main, .35) : P.main);
        if (done) check(g, x + d / 2, cy, d * .26, P.ink, 6 * u);
        else g.text(String(i + 1), x + d / 2, cy + 1, { size: d * .5, w: 800, color: cur ? P.popInk : P.ink, align: 'center' });
        const tw = colW - d - 26 * u, ts = Math.min(40 * u, rowH * .36);
        const tf = g.fit(s.t, 800, tw, rowH * .42, ts, 18, 1.1), df = s.d ? g.fit(s.d, 500, tw, rowH * .4, ts * .68, 14, 1.25) : null;
        const hh = tf.h + (df ? 4 * u + df.h : 0); let yy = cy - hh / 2;
        yy += g.lines(tf.lines, x + d + 26 * u, yy, { size: tf.size, lh: 1.1, color: fut ? rgba(P.paperInk, .45) : P.main, w: 800 });
        if (df) g.lines(df.lines, x + d + 26 * u, yy + 4 * u, { size: df.size, lh: 1.25, color: fut ? rgba(P.paperInk, .4) : rgba(P.paperInk, .8), w: 500 });
      });
    },
  };

  /* ================= C4 檢查表／本週任務卡 ================= */
  T.checklist = {
    group: 'class', label: '檢查表', desc: '本週任務、課後作業、小組預備清單，可標出已完成幾項',
    hint: '每行一項，最多 8 項。「已完成幾項」會從上面開始打勾。',
    fields: [
      { k: 'title', l: '標題', t: 'text', v: '本週任務' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '第 3 週' },
      { k: 'items', l: '項目（每行一項）', t: 'area', v: '每天讀一章聖經\n寫下一個感謝的事\n為一位朋友禱告\n在小組分享心得', rows: 6 },
      { k: 'done', l: '已完成幾項', t: 'range', v: 2, min: 0, max: 8, u: ' 項' },
      { k: 'note', l: '底部一句話（可留空）', t: 'text', v: '完成後在小組群組回報' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g;
      const it = rows(S.items).slice(0, 8); if (!it.length) return;
      const n = it.length, cw = pw(g, 1180), rowH = Math.min(104 * u, (H * .8 - 190 * u) / n), ch = 112 * u + 8 * u + n * rowH + 48 * u + (S.note ? 70 * u : 0);
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      it.forEach((t, i) => {
        const y = p.top + 24 * u + i * rowH, cy = y + rowH / 2, done = i < +S.done, bs = Math.min(56 * u, rowH * .58), bx = p.x + 52 * u;
        if (i) g.rr(p.x + 52 * u, y, cw - 104 * u, 2 * u, 1 * u, rgba(P.paperInk, .1));
        g.rr(bx, cy - bs / 2, bs, bs, 12 * u, done ? P.main : 'rgba(0,0,0,0)', { stroke: P.main, lw: 5 * u });
        if (done) check(g, bx + bs / 2, cy, bs * .28, P.ink, 7 * u);
        const f = g.fit(t, 800, cw - 104 * u - bs - 36 * u, rowH * .8, Math.min(44 * u, rowH * .44), 20, 1.1), tx = bx + bs + 30 * u;
        g.lines(f.lines, tx, cy - f.h / 2, { size: f.size, lh: 1.1, color: done ? rgba(P.paperInk, .5) : P.paperInk, w: 800 });
        if (done) g.rr(tx, cy, Math.min(cw - 104 * u - bs - 36 * u, g.measure(f.lines[0], 800, f.size)), 4 * u, 2 * u, rgba(P.paperInk, .45));
      });
      if (S.note) { const ny = p.y + ch - 78 * u, nw = Math.min(cw - 104 * u, g.measure(S.note, 800, 32 * u) + 80 * u); g.rr(p.x + (cw - nw) / 2, ny, nw, 56 * u, 28 * u, P.pop); g.text(S.note, p.x + cw / 2, ny + 28 * u, { size: 32 * u, w: 800, color: P.popInk, align: 'center' }); }
    },
  };

  /* ================= D1 食材清單卡 ================= */
  T.ingredients = {
    group: 'food', label: '食材清單', desc: '食譜的食材與份量，含份數標籤',
    hint: '每行一項：食材｜份量，最多 12 項，超過 6 項橫向畫面自動分兩欄。示範食材只是示意。',
    fields: [
      { k: 'title', l: '料理名稱', t: 'text', v: '蔬菜雞肉湯（示意）' },
      { k: 'tag', l: '份數標籤（可留空）', t: 'text', v: '2–3 人份' },
      { k: 'items', l: '食材（每行：食材｜份量）', t: 'area', v: '雞腿肉｜300 克\n洋蔥｜1 顆\n紅蘿蔔｜1 根\n高麗菜｜1/4 顆\n馬鈴薯｜2 顆\n水｜1000 毫升', rows: 8 },
      { k: 'note', l: '調味（可留空）', t: 'text', v: '調味：鹽、黑胡椒少許' },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g, port = H >= W;
      const it = rows(S.items).slice(0, 12).map(r => { const p = pr(r); return { t: p[0] || '', a: p.slice(1).join('｜') }; });
      if (!it.length) return;
      const n = it.length, cols = (!port && n > 6) || (port && n > 8) ? 2 : 1, rn = Math.ceil(n / cols), cw = cols === 2 ? Math.min(W - 220, 1500) : pw(g, 1080);
      const rowH = Math.min(78 * u, (H * .78 - 190 * u) / rn), ch = 112 * u + 8 * u + rn * rowH + 56 * u + (S.note ? 76 * u : 0);
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      const gap = 48 * u, colW = (cw - 88 * u - gap * (cols - 1)) / cols;
      it.forEach((s, i) => {
        const c = cols === 2 ? (i < rn ? 0 : 1) : 0, r = cols === 2 ? (i < rn ? i : i - rn) : i;
        const x = p.x + 44 * u + c * (colW + gap), cy = p.top + 28 * u + r * rowH + rowH / 2, sz = Math.min(38 * u, rowH * .5);
        g.circle(x + 8 * u, cy, 8 * u, P.pop);
        const aw = s.a ? g.measure(s.a, 800, sz) : 0, nm = g.measure(s.t, 800, sz);
        g.text(s.t, x + 30 * u, cy, { size: sz, w: 800, color: P.paperInk });
        if (s.a) {
          const x1 = x + 30 * u + nm + 14 * u, x2 = x + colW - aw - 14 * u;
          for (let dx = x1; dx < x2; dx += 16 * u) g.circle(dx, cy + sz * .28, 2 * u, rgba(P.paperInk, .3));
          g.text(s.a, x + colW, cy, { size: sz, w: 800, color: P.main, align: 'right' });
        }
      });
      if (S.note) g.text(S.note, p.x + cw / 2, p.y + ch - 50 * u, { size: 30 * u, w: 700, color: rgba(P.paperInk, .7), align: 'center' });
    },
  };

  /* ================= D2 食譜步驟圖 ================= */
  T.recipe = {
    group: 'food', label: '食譜步驟', desc: '料理或點心的步驟圖，每步可附火候與時間標籤',
    hint: '每行一步：步驟｜說明｜標籤（說明、標籤可省略，例如「中火 5 分鐘」），最多 6 步。直式 9:16 會由上往下。',
    fields: [
      { k: 'title', l: '料理名稱', t: 'text', v: '三步驟蔬菜雞肉湯（示意）' },
      { k: 'tag', l: '右上標籤（可留空）', t: 'text', v: '約 30 分鐘' },
      { k: 'steps', l: '步驟（每行：步驟｜說明｜標籤）', t: 'area', v: '備料｜蔬菜切塊，雞肉切小片｜10 分鐘\n爆香｜洋蔥炒到軟，加入雞肉｜中火 5 分鐘\n燉煮｜加水與蔬菜，蓋鍋燉到軟｜小火 15 分鐘', rows: 7 },
      BGM,
    ],
    draw(g, S) {
      const { W, H, P, u } = g, port = H >= W;
      const it = rows(S.steps).slice(0, 6).map(r => { const p = pr(r); return { t: p[0] || '', d: p[1] || '', g: p.slice(2).join('｜') }; });
      if (!it.length) return;
      const n = it.length, cols = port ? 1 : n <= 3 ? n : Math.ceil(n / 2), rn = Math.ceil(n / cols), cw = port ? W - 100 : Math.min(W - 180, 1700), gap = 28 * u;
      const innerW = cw - 72 * u, cardW = (innerW - gap * (cols - 1)) / cols, availH = H * .84 - 112 * u - 72 * u;
      const cardH = Math.min(port ? 230 * u : 380 * u, (availH - gap * (rn - 1)) / rn), ch = 112 * u + 8 * u + rn * cardH + (rn - 1) * gap + 64 * u;
      const p = panel(g, S, { w: cw, h: ch, title: S.title, tag: S.tag });
      it.forEach((s, i) => {
        const c = i % cols, r = Math.floor(i / cols), x = p.x + 36 * u + c * (cardW + gap), y = p.top + 28 * u + r * (cardH + gap), d = Math.min(76 * u, cardH * .34);
        g.rr(x, y, cardW, cardH, 22 * u, rgba(P.main, .07)); g.rr(x, y, 10 * u, cardH, [22 * u, 0, 0, 22 * u], P.pop);
        g.circle(x + 34 * u + d / 2, y + 28 * u + d / 2, d / 2, P.main);
        g.text(String(i + 1), x + 34 * u + d / 2, y + 28 * u + d / 2 + 1, { size: d * .52, w: 800, color: P.ink, align: 'center' });
        const tx = x + 34 * u + d + 24 * u, tw = cardW - (tx - x) - 30 * u, ts = Math.min(44 * u, cardH * .2);
        const tf = g.fit(s.t, 800, tw, d, ts, 20, 1.1); g.lines(tf.lines, tx, y + 28 * u + (d - tf.h) / 2, { size: tf.size, lh: 1.1, color: P.main, w: 800 });
        const tagH = s.g ? 56 * u : 0, dy = y + 28 * u + d + 18 * u;
        if (s.d) { const df = g.fit(s.d, 500, cardW - 68 * u, cardH - (dy - y) - tagH - 28 * u, ts * .82, 16, 1.4); g.lines(df.lines, x + 34 * u, dy, { size: df.size, lh: 1.4, color: rgba(P.paperInk, .88), w: 500 }); }
        if (s.g) { const tw2 = g.measure(s.g, 700, 26 * u) + 36 * u; g.rr(x + 34 * u, y + cardH - 24 * u - 46 * u, tw2, 46 * u, 23 * u, P.pop); g.text(s.g, x + 34 * u + tw2 / 2, y + cardH - 24 * u - 23 * u, { size: 26 * u, w: 700, color: P.popInk, align: 'center' }); }
      });
    },
  };

  /* ================= D3 營養成分卡 ================= */
  T.nutrition = {
    group: 'food', label: '營養成分卡', desc: '每份熱量與營養素，含每日參考值比例條',
    hint: '每行一項：名稱｜數值｜單位｜每日參考值%。示範數值只是示意，使用前請營養師確認並註明來源。',
    fields: [
      { k: 'title', l: '標題', t: 'text', v: '蔬菜雞肉湯・每份（示意）' },
      { k: 'cal', l: '熱量數字', t: 'text', v: '180' },
      { k: 'unit', l: '熱量單位', t: 'text', v: '大卡' },
      { k: 'items', l: '營養素（每行：名稱｜數值｜單位｜%）', t: 'area', v: '蛋白質｜18｜克｜30\n碳水化合物｜16｜克｜6\n脂肪｜5｜克｜8\n鈉｜520｜毫克｜26', rows: 6 },
      { k: 'note', l: '底部說明（可留空）', t: 'text', v: '數值為示意，使用前請營養師確認' },
      BGM,
    ],
    draw(g, S) {
      const { ctx, W, H, P, u } = g, port = H >= W;
      const it = rows(S.items).slice(0, 6).map(r => { const p = pr(r); return { t: p[0] || '', v: p[1] || '', u: p[2] || '', pct: Math.max(0, Math.min(100, num(p[3], 0))) }; });
      const n = it.length, cw = pw(g, 1480), R = (port ? 150 : 170) * u, rowH = Math.min(104 * u, 480 * u / Math.max(n, 1));
      const bodyH = port ? R * 2 + 50 * u + n * rowH : Math.max(R * 2, n * rowH), ch = 112 * u + 8 * u + 56 * u + bodyH + 40 * u + (S.note ? 70 * u : 0);
      const p = panel(g, S, { w: cw, h: ch, title: S.title });
      const cx = port ? p.x + cw / 2 : p.x + 60 * u + R, cy = p.top + 40 * u + R;
      ctx.save(); ctx.lineWidth = 26 * u; ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(P.main, .14); ctx.beginPath(); ctx.arc(cx, cy, R - 14 * u, 0, 7); ctx.stroke();
      ctx.strokeStyle = P.pop; ctx.beginPath(); ctx.arc(cx, cy, R - 14 * u, -Math.PI / 2, Math.PI * 1.1); ctx.stroke(); ctx.restore(); g.mark(cx - R, cy - R, R * 2, R * 2);
      const cs = g.measure(S.cal || ' ', 800, 100 * u) > R * 1.3 ? 78 * u : 100 * u;
      g.text(S.cal || '', cx, cy - 16 * u, { size: cs, w: 800, color: P.main, align: 'center' });
      g.text(S.unit || '', cx, cy + cs * .55, { size: 34 * u, w: 700, color: rgba(P.paperInk, .7), align: 'center' });
      const rx = port ? p.x + 56 * u : cx + R + 70 * u, rw = port ? cw - 112 * u : p.x + cw - rx - 56 * u, ry = port ? cy + R + 36 * u : p.top + 40 * u + (bodyH - n * rowH) / 2;
      it.forEach((s, i) => {
        const y = ry + i * rowH, sz = Math.min(36 * u, rowH * .38);
        g.text(s.t, rx, y + rowH * .3, { size: sz, w: 800, color: P.paperInk });
        g.text(s.v + (s.u ? ' ' + s.u : ''), rx + rw, y + rowH * .3, { size: sz, w: 800, color: P.main, align: 'right' });
        const bw = rw - 96 * u;
        g.rr(rx, y + rowH * .66, bw, 18 * u, 9 * u, rgba(P.main, .12));
        if (s.pct > 0) g.rr(rx, y + rowH * .66, Math.max(18 * u, bw * s.pct / 100), 18 * u, 9 * u, P.sub);
        if (s.pct > 0) g.text(s.pct + '%', rx + rw, y + rowH * .66 + 9 * u, { size: 24 * u, w: 700, color: rgba(P.paperInk, .7), align: 'right' });
      });
      if (S.note) g.text(S.note, p.x + cw / 2, p.y + ch - 48 * u, { size: 26 * u, w: 500, color: rgba(P.paperInk, .65), align: 'center' });
    },
  };

  (T.__more = T.__more || []).push('lyric', 'setlist', 'event', 'vote', 'tips', 'react', 'syllabus', 'checklist', 'ingredients', 'recipe', 'nutrition');
});
