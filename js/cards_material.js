/* 圖解模板擴充：素材卡（AI 生成的去背插圖物件當底板），以及頁面下方的「節目插圖素材庫」。
   素材在 assets/materials/<節目>/<物件>.png，清單由 tools/materials.py manifest 產生 assets/materials/manifest.js。 */
(window.CardsExt = window.CardsExt || []).push((T, h) => {
  const { rgba } = h;
  /* ---- 素材卡：用 AI 生成的去背插圖物件（PNG）當底板與裝飾，可播放進場動態 ---- */
  const MATS = () => window.MATERIALS || [];
  const matById = id => { for (const c of MATS()) for (const o of c.objs) if (o.id === id) return o; return null; };
  const IMG = {}; const afterImg = () => window.__cards && window.__cards.redraw && window.__cards.redraw();
  const matImg = id => {
    if (!IMG[id]) { const im = new Image(); im.onload = () => { im.ready = true; afterImg(); }; im.src = `assets/materials/${id}.png`; IMG[id] = im; }
    return IMG[id];
  };
  const LUM = {};
  const boxLum = (m, im) => {   // 文字區平均亮度，用來自動決定字色
    if (LUM[m.id] != null) return LUM[m.id];
    const c = document.createElement('canvas'), w = 64, h = Math.max(8, Math.round(64 * m.h / m.w)); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    const [fx, fy, fw, fh] = m.box, d = x.getImageData(Math.floor(fx * w), Math.floor(fy * h), Math.max(1, Math.floor(fw * w)), Math.max(1, Math.floor(fh * h))).data;
    let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; n++; }
    return (LUM[m.id] = n ? s / n / 255 : .5);
  };
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const EASE = {
    out: p => 1 - Math.pow(1 - p, 3),
    back: p => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    bounce: p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; },
  };
  const matOpts = board => MATS().flatMap(c => c.objs.filter(o => !board || o.box).map(o => [o.id, `${c.zh}｜${o.zh}`]));

  T.material = {
    group: 'material', label: '素材卡', anim: true,
    desc: '用 AI 生成的寫實／插畫物件當底板（木板、卷軸、黑膠封套…），字直接排在物件上，可播放進場動態',
    hint: '底板素材只列出可放字的物件；裝飾物件可選任何一個。字色選「自動」會依底板亮度決定；木板、石版建議試「雕刻」或「燙金」。素材是 Codex 生成的去背 PNG，放大超過原尺寸會略模糊。',
    get fields() {
      return [
        { k: 'mat', l: '底板素材', t: 'sel', v: 'preach/walnut_plank', o: matOpts(true) },
        { k: 'text', l: '主文字', t: 'text', v: '恩典的力量' },
        { k: 'sub', l: '副文字（可留空）', t: 'text', v: '講員　王大明 牧師' },
        { k: 'ink', l: '字色／效果', t: 'sel', v: 'auto', o: [['auto', '自動'], ['dark', '深色'], ['white', '白色'], ['gold', '燙金'], ['engrave', '雕刻'], ['main', '節目主色']] },
        { k: 'deco', l: '裝飾物件', t: 'sel', v: 'preach/candlestick', o: [['', '（不加）'], ...matOpts(false)] },
        { k: 'side', l: '裝飾位置', t: 'sel', v: 'right', o: [['right', '右邊'], ['left', '左邊']] },
        { k: 'pos', l: '位置', t: 'sel', v: 'center', o: [['center', '置中'], ['bc', '下方置中'], ['bl', '左下'], ['br', '右下']] },
        { k: 'scale', l: '大小', t: 'range', v: 100, min: 40, max: 150, u: '%' },
        { k: 'anim', l: '進場動態（按「播放動態」預覽）', t: 'sel', v: 'drop', o: [['drop', '掉落彈跳'], ['swing', '吊牌搖擺'], ['pop', '彈出放大'], ['slide', '左側滑入']] },
      ];
    },
    batch: { hint: '每行一筆：主文字｜副文字（副文字可省略，省略時用左邊目前的設定）', sample: '恩典的力量｜講員　王大明 牧師\n禱告的祕訣｜講員　林小華 牧師', map: (p, S) => ({ text: p[0], sub: p[1] ?? S.sub }), file: p => p[0] },
    draw(g, S) {
      const { ctx, W, H, P, u } = g, t = g.t ?? 1, port = H >= W;
      const m = matById(S.mat); if (!m) return;
      const im = matImg(m.id), dm = S.deco ? matById(S.deco) : null, dim = dm ? matImg(dm.id) : null;
      if (!im.ready || (dim && !dim.ready)) { g.text('素材載入中…', W / 2, H / 2, { size: 40 * u, w: 700, color: '#888888', align: 'center' }); return; }
      let bw = (port ? W * .82 : W * .46) * S.scale / 100, bh = bw * m.h / m.w;
      if (bh > H * .72) { bh = H * .72; bw = bh * m.w / m.h; }
      let dh = 0, dw = 0; if (dm) { dh = Math.min(bh * 1.05, H * .6); dw = dh * dm.w / dm.h; if (dw > bw * .7) { dw = bw * .7; dh = dw * dm.h / dm.w; } }
      const ov = dm ? dw * .72 : 0, gw = bw + ov;
      const gx = S.pos === 'bl' ? 100 : S.pos === 'br' ? W - 100 - gw : (W - gw) / 2;
      const by = S.pos === 'center' ? (H - bh) / 2 : H - 90 - Math.max(bh, dh * .9);
      const bx = dm && S.side === 'left' ? gx + ov : gx;
      const dx = dm ? (S.side === 'left' ? gx : bx + bw - dw * .28) : 0, dy = by + bh - dh * .92;
      /* 裝飾物件（在板子後面先畫，看起來像擺在旁邊） */
      const dp = clamp01((t - .3) / .45);
      if (dm && dp > 0) {
        const s = EASE.back(dp);
        ctx.save(); ctx.globalAlpha = Math.min(1, dp * 1.6); ctx.translate(dx + dw / 2, dy + dh); ctx.scale(s, s); ctx.translate(-(dx + dw / 2), -(dy + dh));
        ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 26 * u; ctx.shadowOffsetY = 12 * u;
        ctx.drawImage(dim, dx, dy, dw, dh); ctx.restore(); g.mark(dx, dy, dw, dh, 40 * u);
      }
      /* 板子進場 */
      const p = clamp01(t / .75); ctx.save();
      if (S.anim === 'drop') ctx.translate(0, -(1 - EASE.bounce(p)) * (by + bh + 60));
      else if (S.anim === 'slide') ctx.translate(-(1 - EASE.out(p)) * (bx + bw + 80), 0);
      else if (S.anim === 'pop') { const s = .2 + .8 * EASE.back(p); ctx.globalAlpha = Math.min(1, p * 2); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(s, s); ctx.translate(-(bx + bw / 2), -(by + bh / 2)); }
      else if (S.anim === 'swing') { const q = clamp01(t / 1); ctx.translate(0, -(1 - EASE.out(clamp01(q * 3))) * (by + bh)); ctx.translate(bx + bw / 2, by); ctx.rotate(.32 * Math.exp(-q * 4.2) * Math.cos(q * 15)); ctx.translate(-(bx + bw / 2), -by); }
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 34 * u; ctx.shadowOffsetY = 16 * u;
      ctx.drawImage(im, bx, by, bw, bh); ctx.restore(); g.mark(bx, by, bw, bh, 48 * u);
      /* 文字 */
      const tp = clamp01((t - .55) / .35);
      if (tp > 0) {
        const [fx, fy, fw, fh] = m.box, tx = bx + fx * bw, ty = by + fy * bh, tw = fw * bw, th = fh * bh;
        const sub = S.sub || '', mf = g.fit(S.text || ' ', 800, tw, sub ? th * .6 : th, Math.min(th * (sub ? .46 : .6), 150 * u), 18, 1.18);
        const ss = Math.min(mf.size * .5, th * .24), sf = sub ? g.fit(sub, 700, tw, ss * 1.25, ss, 12, 1.2) : null;   // 副文字盡量一行，放不下先縮字
        const gap = sub ? mf.size * .28 : 0, blk = mf.h + (sf ? gap + sf.h : 0);
        let y = ty + (th - blk) / 2 + (1 - EASE.out(tp)) * 18 * u;
        const lum = boxLum(m, im), ink = S.ink === 'auto' ? (m.box[4] || (lum > .55 ? 'dark' : 'white')) : S.ink;   // textboxes.json 第 5 欄可指定預設字色
        const col = { dark: '#2A2018', white: '#FFFFFF', main: P.main }[ink];
        ctx.save(); ctx.globalAlpha *= tp;
        const draw = (f, w, yy) => f.lines.forEach((l, i) => {
          const cy = yy + f.size * f.lh * (i + .5), cx = tx + tw / 2;
          g.setFont(w, f.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          if (ink === 'gold') {
            const gr = ctx.createLinearGradient(0, cy - f.size / 2, 0, cy + f.size / 2);
            gr.addColorStop(0, '#FFF0B0'); gr.addColorStop(.45, '#E2B547'); gr.addColorStop(.55, '#B8862A'); gr.addColorStop(1, '#F6D77E');
            ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = f.size * .12; ctx.shadowOffsetY = f.size * .05; ctx.fillStyle = gr; ctx.fillText(l, cx, cy);
          } else if (ink === 'engrave') {
            ctx.fillStyle = lum > .55 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.22)'; ctx.fillText(l, cx, cy + Math.max(1.5, f.size * .035));
            ctx.fillStyle = lum > .55 ? 'rgba(45,28,12,.88)' : 'rgba(20,12,6,.82)'; ctx.fillText(l, cx, cy);
          } else {
            if (ink === 'white') { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = f.size * .14; ctx.shadowOffsetY = f.size * .04; }
            ctx.fillStyle = col; ctx.fillText(l, cx, cy);
          }
          ctx.shadowColor = 'transparent';
        });
        draw(mf, 800, y);
        if (sf) draw(sf, 700, y + mf.h + gap);
        ctx.restore();
      }
      ctx.restore();
    },
  };
  (T.__more = T.__more || []).push('material');
});

/* ---- 節目插圖素材庫：點縮圖套用到素材卡，⬇ 下載原始 PNG ---- */
window.addEventListener('DOMContentLoaded', () => {
  const box = document.getElementById('libBody'); if (!box || !window.MATERIALS) return;
  const n = window.MATERIALS.reduce((s, c) => s + c.objs.length, 0);
  document.getElementById('libCount').textContent = `${window.MATERIALS.length} 類節目、${n} 個物件`;
  box.innerHTML = window.MATERIALS.map(c => `<div class="libcat"><h3>${c.zh}</h3><div class="libgrid">${c.objs.map(o => `
    <figure class="libitem${o.box ? ' board' : ''}" data-id="${o.id}" title="${o.box ? '點一下當底板' : '點一下當裝飾物件'}">
      <img src="assets/materials/${o.id}.png" alt="${o.zh}" loading="lazy">
      <figcaption>${o.zh}${o.box ? '<b>可放字</b>' : ''}<a href="assets/materials/${o.id}.png" download="${o.id.replace('/', '_')}.png" title="下載 PNG">⬇</a></figcaption>
    </figure>`).join('')}</div></div>`).join('');
  box.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const f = e.target.closest('.libitem'); if (!f || !window.__cards) return;
    const o = window.MATERIALS.flatMap(c => c.objs).find(x => x.id === f.dataset.id);
    window.__cards.use('material', o.box ? { mat: o.id } : { deco: o.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
