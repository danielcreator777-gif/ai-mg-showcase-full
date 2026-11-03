/* 圖解模板：Canvas 2D 繪製，改字即時預覽，輸出透明底 PNG。
   六種模板：名牌、經文卡、金句卡、流程圖、對照圖、時間軸。 */
(() => {
'use strict';
const $ = s => document.querySelector(s);

/* ============ 字型、風格、畫面 ============ */
const FONTS = {
  line: { name: 'LINE Seed TW 黑體', css: "'LINE Seed TW','Microsoft JhengHei',sans-serif" },
  jh:   { name: '微軟正黑體', css: "'Microsoft JhengHei','PingFang TC',sans-serif" },
  kai:  { name: '標楷體', css: "'DFKai-SB','BiauKai','標楷體','KaiTi',serif" },
  ming: { name: '明體（新細明體）', css: "'PMingLiU','MingLiU','Songti TC','Noto Serif TC',serif" },
};
/* main 主色塊；sub 副色；pop 強調色（popInk 為強調色上的字）；ink 主色塊上的字；paper 卡片底；g1/g2 滿版漸層；bgInk 漸層上的字 */
const PRESETS = [
  { id: 'brand',   name: 'GOODTV 品牌（藍＋橘）',        main: '#1450B8', sub: '#2F86E8', pop: '#FF8A2B', popInk: '#FFFFFF', ink: '#FFFFFF', paper: '#FFFFFF', paperInk: '#16213A', g1: '#0B2E78', g2: '#2F86E8', bgInk: '#FFFFFF', font: 'line' },
  { id: 'preach',  name: '講員／特會（深黑＋金，莊重）',  main: '#12121C', sub: '#2A2A40', pop: '#F5C542', popInk: '#1A1405', ink: '#FFFFFF', paper: '#FBF6E8', paperInk: '#2A2418', g1: '#07070C', g2: '#2B2B45', bgInk: '#FFFFFF', font: 'kai' },
  { id: 'story',   name: '福音見證（暖橘＋酒紅）',        main: '#9E2A2B', sub: '#EBA55E', pop: '#F5C06A', popInk: '#4A1414', ink: '#FFFFFF', paper: '#FFF4E3', paperInk: '#5A1E1E', g1: '#F9D3A0', g2: '#EBA55E', bgInk: '#5A1E1E', font: 'jh' },
  { id: 'news',    name: '國度報導（新聞藍＋金）',        main: '#0E4A6B', sub: '#2A8CAA', pop: '#F2B134', popInk: '#10253A', ink: '#FFFFFF', paper: '#FFFFFF', paperInk: '#10253A', g1: '#0E4A6B', g2: '#2A8CAA', bgInk: '#FFFFFF', font: 'jh' },
  { id: 'music',   name: '音樂詩歌（紫＋粉，柔和）',      main: '#4A3A8C', sub: '#8E7CC3', pop: '#FFC1D6', popInk: '#3A1E45', ink: '#FFFFFF', paper: '#FBF7FF', paperInk: '#33275F', g1: '#3A2F73', g2: '#B38BDC', bgInk: '#FFFFFF', font: 'ming' },
  { id: 'family',  name: '幸福家庭（珊瑚＋奶油黃）',      main: '#D9503E', sub: '#F5A08F', pop: '#FFD27A', popInk: '#5A2E22', ink: '#FFFFFF', paper: '#FFF8EF', paperInk: '#5A2E22', g1: '#F8B49A', g2: '#E8604C', bgInk: '#FFFFFF', font: 'jh' },
  { id: 'health',  name: '健康休閒（青綠＋亮黃）',        main: '#0F8F7E', sub: '#5CCFB9', pop: '#FFB400', popInk: '#2B2100', ink: '#FFFFFF', paper: '#FFFCEE', paperInk: '#123B36', g1: '#12B5A0', g2: '#7BE0C3', bgInk: '#06302B', font: 'line' },
  { id: 'kids',    name: '溫馨兒少（糖果粉＋藍）',        main: '#E5448A', sub: '#6C8CFF', pop: '#FFD93D', popInk: '#3B2A66', ink: '#FFFFFF', paper: '#FFFFFF', paperInk: '#3B2A66', g1: '#FF8FC0', g2: '#7AA2FF', bgInk: '#FFFFFF', font: 'line' },
  { id: 'devo',    name: '禱告靈修／聖經（米＋綠，沉靜）', main: '#5E7F3A', sub: '#A5BE86', pop: '#C58B3A', popInk: '#FFFFFF', ink: '#FFFFFF', paper: '#FBF6EA', paperInk: '#4A3B2A', g1: '#F4ECDF', g2: '#D8C8AC', bgInk: '#4A3B2A', font: 'ming' },
  { id: 'youth',   name: '青年專區（黑＋螢光黃，潮）',    main: '#111111', sub: '#333333', pop: '#D7FF3A', popInk: '#111111', ink: '#FFFFFF', paper: '#FFFFFF', paperInk: '#111111', g1: '#111111', g2: '#2E2E2E', bgInk: '#FFFFFF', font: 'line' },
  { id: 'tech',    name: '資訊／AI（藍紫＋青）',          main: '#1F2E78', sub: '#6A3FD0', pop: '#4FD8FF', popInk: '#0B1B3F', ink: '#FFFFFF', paper: '#F4F6FF', paperInk: '#16245F', g1: '#16245F', g2: '#6A3FD0', bgInk: '#FFFFFF', font: 'line' },
];
const FRAMES = { '16:9': [1920, 1080], '1:1': [1080, 1080], '9:16': [1080, 1920] };
const BGS = [['checker', '透明格紋'], ['#FFFFFF', '白'], ['#101018', '黑'],
  ['bg_stage', '照片：舞台'], ['bg_sanctuary', '照片：禮拜堂'], ['bg_talk', '照片：談話'], ['bg_news', '照片：新聞'], ['bg_goldhall', '照片：金色大廳'],
  ['bg_home', '照片：居家'], ['bg_clinic', '照片：診所'], ['bg_kids', '照片：兒童'], ['bg_library', '照片：書房'], ['bg_cafe', '照片：咖啡廳'],
  ['bg_outdoor', '照片：戶外'], ['bg_tech', '照片：科技'], ['bg_v_sky', '照片：天空（直式）'], ['bg_v_street', '照片：街道（直式）']];

/* ============ 繪圖工具 ============ */
const CLOSE = '，。、；：！？）」』》〉％,.;:!?)]}”’';
const OPEN = '（「『《〈([{“‘';
const rows = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
const parts = r => r.split(/[｜|]/).map(s => s.trim());
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

function makeG(ctx, W, H, P, fontCss, u) {
  const bb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  const mark = (x, y, w, h, p = 0) => { bb.x0 = Math.min(bb.x0, x - p); bb.y0 = Math.min(bb.y0, y - p); bb.x1 = Math.max(bb.x1, x + w + p); bb.y1 = Math.max(bb.y1, y + h + p); };
  const g = { ctx, W, H, P, u, bb, mark };
  g.setFont = (w, s) => { ctx.font = `${w} ${s}px ${fontCss}`; };
  g.measure = (t, w, s) => { g.setFont(w, s); return ctx.measureText(t).width; };
  g.wrap = (t, w, s, maxW) => {
    g.setFont(w, s); const out = [];
    for (const para of String(t).split('\n')) {
      if (!para) { out.push(''); continue; }
      let line = '';
      for (const ch of para) {
        const t2 = line + ch;
        if (line && ctx.measureText(t2).width > maxW) {
          if (CLOSE.includes(ch)) { line = t2; continue; }
          if (/[A-Za-z0-9]/.test(ch) && /[A-Za-z0-9]$/.test(line)) {
            const i = line.lastIndexOf(' ');
            if (i > 0) { out.push(line.slice(0, i)); line = line.slice(i + 1) + ch; continue; }
          }
          if (OPEN.includes(line.slice(-1))) { const o = line.slice(-1); out.push(line.slice(0, -1)); line = o + ch; continue; }
          out.push(line); line = ch;
        } else line = t2;
      }
      out.push(line);
    }
    return out;
  };
  g.fit = (t, w, maxW, maxH, max, min, lh = 1.35) => {
    let s = Math.round(max), lines;
    for (; s >= min; s -= 2) { lines = g.wrap(t, w, s, maxW); if (lines.length * s * lh <= maxH) break; }
    if (s < min) { s = min; lines = g.wrap(t, w, s, maxW); }
    if (lines.length > 1 && !t.includes('\n')) {   // 讓各行長度接近，避免最後一行只剩一兩個字
      let lo = maxW * .5, hi = maxW;
      for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (g.wrap(t, w, s, mid).length === lines.length) hi = mid; else lo = mid; }
      lines = g.wrap(t, w, s, hi);
    }
    return { size: s, lines, lh, h: lines.length * s * lh, w, maxW };
  };
  g.rr = (x, y, w, h, r, fill, o = {}) => {
    ctx.save();
    if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.30)'; ctx.shadowBlur = 30 * u; ctx.shadowOffsetY = 10 * u; }
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (o.stroke) { ctx.shadowColor = 'transparent'; ctx.lineWidth = o.lw || 4; ctx.strokeStyle = o.stroke; ctx.stroke(); }
    ctx.restore(); mark(x, y, w, h, o.shadow ? 44 * u : 0);
  };
  g.circle = (cx, cy, r, fill, o = {}) => {
    ctx.save();
    if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 20 * u; ctx.shadowOffsetY = 6 * u; }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    if (o.stroke) { ctx.shadowColor = 'transparent'; ctx.lineWidth = o.lw || 6; ctx.strokeStyle = o.stroke; ctx.stroke(); }
    ctx.restore(); mark(cx - r, cy - r, r * 2, r * 2, 6);
  };
  g.text = (t, x, y, o) => {
    ctx.save(); g.setFont(o.w || 700, o.size);
    if (o.deco) ctx.font = `800 ${o.size}px 'LINE Seed TW',sans-serif`;   // 裝飾引號固定用 LINE Seed，各字型的引號樣式不一
    ctx.fillStyle = o.color; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = o.size * .28; ctx.shadowOffsetY = o.size * .06; }
    const tw = ctx.measureText(t).width;
    ctx.fillText(t, x, y); ctx.restore();
    const x0 = o.align === 'center' ? x - tw / 2 : o.align === 'right' ? x - tw : x;
    mark(x0, y - o.size * .6, tw, o.size * 1.2, o.shadow ? o.size * .3 : 0);
    return tw;
  };
  g.lines = (lines, x, y, o) => {
    const lh = o.lh || 1.35;
    lines.forEach((l, i) => { if (l) g.text(l, x, y + o.size * lh * (i + .5), o); });
    return lines.length * o.size * lh;
  };
  g.tri = (cx, cy, s, fill, dir = 'r') => {
    ctx.save(); ctx.beginPath();
    if (dir === 'r') { ctx.moveTo(cx - s * .6, cy - s); ctx.lineTo(cx + s * .8, cy); ctx.lineTo(cx - s * .6, cy + s); }
    else { ctx.moveTo(cx - s, cy - s * .6); ctx.lineTo(cx, cy + s * .8); ctx.lineTo(cx + s, cy - s * .6); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); mark(cx - s, cy - s, s * 2, s * 2);
  };
  g.bg = () => {
    const gr = ctx.createLinearGradient(0, 0, W, H); gr.addColorStop(0, P.g1); gr.addColorStop(1, P.g2);
    ctx.save(); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.restore(); mark(0, 0, W, H);
  };
  return g;
}

/* ============ 模板 ============ */
const T = {};

/* ---- 名牌 ---- */
T.nameplate = {
  label: '名牌', desc: '講員、來賓、見證人的姓名條，疊在影片上',
  hint: '輸出「滿版畫面」時，名牌已放在畫面位置，直接放進時間軸最上層即可；選「只裁切物件」則得到一張小圖，自己擺位置。',
  fields: [
    { k: 'name', l: '姓名', t: 'text', v: '陳美玲' },
    { k: 'title', l: '職稱／說明', t: 'text', v: '真情部落格 見證人' },
    { k: 'tag', l: '小標籤（可留空）', t: 'text', v: '見證' },
    { k: 'style', l: '款式', t: 'sel', v: 'bar', o: [['bar', '色塊款'], ['duo', '雙層款'], ['pill', '膠囊款'], ['line', '底線款（無底板）']] },
    { k: 'pos', l: '位置（滿版時）', t: 'sel', v: 'bl', o: [['bl', '左下'], ['br', '右下'], ['bc', '下方置中'], ['tl', '左上'], ['tr', '右上']] },
    { k: 'scale', l: '大小', t: 'range', v: 100, min: 60, max: 170, u: '%' },
  ],
  batch: { hint: '每行一位：姓名｜職稱｜標籤（職稱、標籤可省略；省略時用左邊目前的設定）', sample: '陳美玲｜真情部落格 見證人｜見證\n王大明｜牧師｜講員\n林小華｜愛＋好醫生 主持人', map: (p, S) => ({ name: p[0], title: p[1] ?? S.title, tag: p[2] ?? S.tag }), file: p => p[0] },
  draw(g, S) {
    const { W, H, P } = g, u = g.u * S.scale / 100;
    const name = S.name || ' ', title = S.title || '', tag = S.tag || '';
    const ns = 64 * u, ts = 33 * u, gs = 25 * u;
    const nw = g.measure(name, 800, ns), tw = title ? g.measure(title, 500, ts) : 0;
    const M = 110, MB = 96;
    const place = (w, h) => ({
      x: S.pos.endsWith('r') ? W - M - w : S.pos === 'bc' ? (W - w) / 2 : M,
      y: S.pos.startsWith('t') ? 96 : H - MB - h,
    });
    const tagPill = (x, y) => {
      if (!tag) return;
      const w = g.measure(tag, 700, gs) + 36 * u, h = gs * 1.75;
      g.rr(x, y - h * .62, w, h, h / 2, P.pop, { shadow: 1 });
      g.text(tag, x + w / 2, y - h * .62 + h / 2, { size: gs, w: 700, color: P.popInk, align: 'center' });
    };
    if (S.style === 'bar') {
      const padX = 34 * u, padY = 22 * u, ac = 16 * u;
      const w = Math.max(Math.max(nw, tw) + padX * 2 + ac, 420 * u), h = padY * 2 + ns * 1.15 + (title ? ts * 1.3 + 10 * u : 0);
      const { x, y } = place(w, h);
      g.rr(x, y, w, h, 12 * u, P.main, { shadow: 1 });
      g.rr(x, y, ac, h, [12 * u, 0, 0, 12 * u], P.pop);
      g.text(name, x + ac + padX, y + padY + ns * .575, { size: ns, w: 800, color: P.ink });
      if (title) g.text(title, x + ac + padX, y + padY + ns * 1.15 + 10 * u + ts * .65, { size: ts, w: 500, color: rgba(P.ink === '#FFFFFF' ? '#FFFFFF' : P.ink, .88) });
      tagPill(x + ac + padX - 8 * u, y);
    } else if (S.style === 'duo') {
      const padX = 36 * u, h1 = ns * 1.55, h2 = title ? ts * 1.8 : 0;
      const w1 = Math.max(nw + padX * 2, 360 * u), w2 = Math.max(tw + padX * 2, 260 * u);
      const { x, y } = place(Math.max(w1, w2), h1 + h2);
      g.rr(x, y, w1, h1, h2 ? [12 * u, 12 * u, 12 * u, 0] : 12 * u, P.main, { shadow: 1 });
      g.text(name, x + padX, y + h1 / 2, { size: ns, w: 800, color: P.ink });
      if (title) {
        g.rr(x, y + h1, w2, h2, [0, 0, 12 * u, 12 * u], P.pop, { shadow: 1 });
        g.text(title, x + padX, y + h1 + h2 / 2, { size: ts, w: 700, color: P.popInk });
      }
      tagPill(x + padX - 8 * u, y);
    } else if (S.style === 'pill') {
      const h = 140 * u, d = h - 24 * u, circ = !!tag;
      const w = 30 * u + (circ ? d + 24 * u : 0) + Math.max(nw * .92, tw * .9) + 50 * u;
      const { x, y } = place(w, h);
      g.rr(x, y, w, h, h / 2, P.main, { shadow: 1 });
      let tx = x + 36 * u;
      if (circ) {
        g.circle(x + 11 * u + d / 2, y + h / 2, d / 2, P.pop);
        const t2 = tag.length > 3 ? tag.slice(0, 2) : tag;
        g.text(t2, x + 11 * u + d / 2, y + h / 2, { size: t2.length > 2 ? 28 * u : 34 * u, w: 800, color: P.popInk, align: 'center' });
        tx = x + 11 * u + d + 26 * u;
      }
      g.text(name, tx, y + h * (title ? .35 : .5), { size: ns * .9, w: 800, color: P.ink });
      if (title) g.text(title, tx, y + h * .74, { size: ts * .88, w: 500, color: rgba('#FFFFFF', .88) });
    } else {
      const w = Math.max(nw, tw), h = ns * 1.1 + 16 * u + (title ? ts * 1.4 : 0);
      const { x, y } = place(w + 30 * u, h);
      g.text(name, x, y + ns * .55, { size: ns, w: 800, color: '#FFFFFF', shadow: 1 });
      g.rr(x, y + ns * 1.12, w + 30 * u, 7 * u, 3.5 * u, P.pop);
      if (title) g.text(title, x, y + ns * 1.12 + 16 * u + ts * .62, { size: ts, w: 500, color: '#FFFFFF', shadow: 1 });
      tagPill(x, y - 4 * u);
    }
  },
};

/* ---- 經文卡 ---- */
T.verse = {
  label: '經文卡', desc: '聖經經文，含出處與譯本',
  hint: '經文太長時字會自動縮小；超過約 90 字建議分兩張。譯本標示請依實際使用版本填寫。',
  fields: [
    { k: 'text', l: '經文', t: 'area', v: '神愛世人，甚至將他的獨生子賜給他們，叫一切信他的，不至滅亡，反得永生。' },
    { k: 'ref', l: '出處', t: 'text', v: '約翰福音 3:16' },
    { k: 'ver', l: '譯本（可留空）', t: 'text', v: '和合本' },
    { k: 'style', l: '款式', t: 'sel', v: 'card', o: [['card', '置中卡片'], ['bar', '下方字幕條'], ['full', '滿版背景（含背景）']] },
  ],
  batch: { hint: '每行一節：出處｜經文（譯本用左邊目前的設定）', sample: '約翰福音 3:16｜神愛世人，甚至將他的獨生子賜給他們，叫一切信他的，不至滅亡，反得永生。\n詩篇 23:1｜耶和華是我的牧者，我必不至缺乏。', map: p => ({ ref: p[0], text: p.slice(1).join('｜') }), file: p => p[0] },
  draw(g, S) {
    const { W, H, P, u } = g, port = H >= W;
    const text = S.text || ' ', ver = S.ver ? `（${S.ver}）` : '';
    if (S.style === 'full') {
      g.bg();
      g.text('“', W * .08, H * .24, { deco: 1, size: 360 * u, w: 800, color: rgba(P.bgInk, .13) });
      const f = g.fit(text, 700, W * (port ? .82 : .74), H * .5, port ? 70 * u : 84 * u, 28, 1.5);
      const rs = 36 * u, total = f.h + 44 * u + 70 * u, y0 = (H - total) / 2;
      g.lines(f.lines, W / 2, y0, { size: f.size, lh: 1.5, color: P.bgInk, align: 'center', w: 700 });
      const rt = (S.ref || '') + ver, pw = g.measure(rt, 700, rs) + 64 * u;
      g.rr(W / 2 - pw / 2, y0 + f.h + 44 * u, pw, 70 * u, 35 * u, P.pop, { shadow: 1 });
      g.text(rt, W / 2, y0 + f.h + 44 * u + 35 * u, { size: rs, w: 700, color: P.popInk, align: 'center' });
    } else if (S.style === 'bar') {
      const rs = 38 * u;
      if (!port) {
        const M = 110, w = W - 2 * M, sb = Math.min(w * .34, Math.max(g.measure(S.ref || ' ', 700, rs), g.measure(ver || ' ', 500, 26 * u)) + 70 * u);
        const f = g.fit(text, 700, w - sb - 84 * u, H * .27, 54 * u, 26, 1.45);
        const h = Math.max(f.h + 72 * u, 150 * u), y = H - 96 - h;
        g.rr(M, y, w, h, 16 * u, P.main, { shadow: 1 });
        g.rr(M + w - sb, y, sb, h, [0, 16 * u, 16 * u, 0], P.pop);
        g.lines(f.lines, M + 42 * u, y + (h - f.h) / 2, { size: f.size, lh: 1.45, color: P.ink, w: 700 });
        g.text(S.ref || '', M + w - sb / 2, y + h / 2 - (ver ? 18 * u : 0), { size: rs, w: 800, color: P.popInk, align: 'center' });
        if (ver) g.text(ver, M + w - sb / 2, y + h / 2 + 28 * u, { size: 26 * u, w: 500, color: P.popInk, align: 'center' });
      } else {
        const M = 60, w = W - 2 * M, f = g.fit(text, 700, w - 90 * u, H * .3, 60 * u, 26, 1.45);
        const h1 = f.h + 70 * u, h2 = 92 * u, y = H - 140 - h1 - h2;
        g.rr(M, y, w, h1, [16 * u, 16 * u, 0, 0], P.main, { shadow: 1 });
        g.rr(M, y + h1, w, h2, [0, 0, 16 * u, 16 * u], P.pop);
        g.lines(f.lines, M + 45 * u, y + 35 * u, { size: f.size, lh: 1.45, color: P.ink, w: 700 });
        g.text((S.ref || '') + ver, M + w / 2, y + h1 + h2 / 2, { size: rs, w: 800, color: P.popInk, align: 'center' });
      }
    } else {
      const cw = port ? W - 120 : Math.min(W * .72, W - 240), padX = 70 * u, inner = cw - padX * 2;
      const f = g.fit(text, 700, inner, H * .46, port ? 66 * u : 58 * u, 26, 1.55);
      const top = 110 * u, foot = 112 * u, ch = top + f.h + foot, x = (W - cw) / 2, y = (H - ch) / 2;
      g.rr(x, y, cw, ch, 30 * u, P.paper, { shadow: 1 });
      g.rr(x, y, cw, 16 * u, [30 * u, 30 * u, 0, 0], P.pop);
      g.text('“', x + padX - 6 * u, y + 108 * u, { deco: 1, size: 150 * u, w: 800, color: P.pop });
      g.lines(f.lines, x + padX, y + top, { size: f.size, lh: 1.55, color: P.paperInk, w: 700 });
      g.text(S.ref || '', x + cw - padX, y + top + f.h + 44 * u, { size: 40 * u, w: 800, color: P.main, align: 'right' });
      if (ver) g.text(ver, x + cw - padX, y + top + f.h + 86 * u, { size: 26 * u, w: 500, color: rgba(P.paperInk, .65), align: 'right' });
    }
  },
};

/* ---- 金句卡的其他款式 ---- */
const quoteTag = (g, tag, x, y, light) => {
  if (!tag) return;
  const { P, u } = g, s = 28 * u, w = g.measure(tag, 700, s) + 44 * u, h = s * 1.8;
  g.rr(x, y, w, h, h / 2, light ? P.main : P.pop, { shadow: !light });
  g.text(tag, x + w / 2, y + h / 2, { size: s, w: 700, color: light ? P.ink : P.popInk, align: 'center' });
};
const noDash = s => String(s || '').replace(/^[\s—–\-]+/, '');
const QUOTE_ALT = {
  /* 左右分欄：左邊色塊放大引號，右邊白底文字 */
  split(g, S) {
    const { W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    if (!port) {
      const M = 110, w = W - 2 * M, lw = 300 * u, pad = 70 * u, f = g.fit(text, 800, w - lw - pad * 2, H * .5, 76 * u, 30, 1.45);
      const h = Math.max(f.h + (who ? 160 : 110) * u, 380 * u), x = M, y = (H - h) / 2;
      g.rr(x, y, w, h, 30 * u, P.paper, { shadow: 1 });
      g.rr(x, y, lw, h, [30 * u, 0, 0, 30 * u], P.main);
      g.text('“', x + lw / 2, y + h * .56, { deco: 1, size: 300 * u, color: P.pop, align: 'center' });
      if (tag) { const t = g.fit(tag, 700, lw - 50 * u, 80 * u, 30 * u, 18, 1.3); g.lines(t.lines, x + lw / 2, y + h - 40 * u - t.h, { size: t.size, lh: 1.3, color: P.ink, align: 'center', w: 700 }); }
      const hh = f.h + (who ? 70 * u : 0);
      g.lines(f.lines, x + lw + pad, y + (h - hh) / 2, { size: f.size, lh: 1.45, color: P.paperInk, w: 800 });
      if (who) g.text(who, x + w - pad, y + (h - hh) / 2 + f.h + 40 * u, { size: 38 * u, w: 700, color: P.main, align: 'right' });
    } else {
      const M = 60, w = W - 2 * M, topH = 260 * u, pad = 64 * u, f = g.fit(text, 800, w - pad * 2, H * .4, 80 * u, 30, 1.45);
      const h = topH + f.h + (who ? 150 : 100) * u, x = M, y = (H - h) / 2;
      g.rr(x, y, w, h, 30 * u, P.paper, { shadow: 1 });
      g.rr(x, y, w, topH, [30 * u, 30 * u, 0, 0], P.main);
      g.text('“', x + w / 2, y + topH * .62, { deco: 1, size: 300 * u, color: P.pop, align: 'center' });
      if (tag) quoteTag(g, tag, x + pad, y + 28 * u, false);
      g.lines(f.lines, x + pad, y + topH + 50 * u, { size: f.size, lh: 1.45, color: P.paperInk, w: 800 });
      if (who) g.text(who, x + w - pad, y + h - 70 * u, { size: 38 * u, w: 700, color: P.main, align: 'right' });
    }
  },
  /* 大字海報：主色滿版、靠左大字 */
  poster(g, S) {
    const { ctx, W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    ctx.save(); ctx.fillStyle = P.main; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = rgba(P.sub, .5); ctx.beginPath(); ctx.arc(W * .9, H * .12, H * .4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgba(P.pop, .22); ctx.beginPath(); ctx.arc(W * .06, H * .95, H * .16, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); g.mark(0, 0, W, H);
    const x = W * (port ? .11 : .1), mw = W * (port ? .78 : .74), f = g.fit(text, 800, mw, H * .55, (port ? 120 : 130) * u, 34, 1.3);
    const total = f.h + (who ? 110 * u : 0), y0 = (H - total) / 2;
    g.rr(x - 38 * u, y0 + 10 * u, 14 * u, f.h - 20 * u, 7 * u, P.pop);
    g.lines(f.lines, x, y0, { size: f.size, lh: 1.3, color: P.ink, w: 800 });
    if (who) g.text(who, x, y0 + f.h + 62 * u, { size: 42 * u, w: 700, color: P.pop });
    quoteTag(g, tag, x - 38 * u, H * .09, false);
  },
  /* 雙線書卷框：米白底、雙線外框，適合經文、靈修 */
  frame(g, S) {
    const { ctx, W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    ctx.save(); ctx.fillStyle = P.paper; ctx.fillRect(0, 0, W, H); ctx.restore(); g.mark(0, 0, W, H);
    const o = 46 * u, i = 72 * u;
    g.rr(o, o, W - 2 * o, H - 2 * o, 18 * u, 'rgba(0,0,0,0)', { stroke: P.main, lw: 7 * u });
    g.rr(i, i, W - 2 * i, H - 2 * i, 10 * u, 'rgba(0,0,0,0)', { stroke: P.pop, lw: 2.5 * u });
    [[i, i], [W - i, i], [i, H - i], [W - i, H - i]].forEach(([cx, cy]) => g.rr(cx - 11 * u, cy - 11 * u, 22 * u, 22 * u, 4 * u, P.pop));
    const mw = W - 2 * (port ? 190 : 260) * u, f = g.fit(text, 800, mw, H * .46, (port ? 96 : 92) * u, 32, 1.55);
    const total = f.h + 70 * u + (who ? 90 * u : 0), y0 = (H - total) / 2 + 10 * u;
    if (tag) g.text(tag, W / 2, y0 - 70 * u, { size: 30 * u, w: 700, color: P.main, align: 'center' });
    g.lines(f.lines, W / 2, y0, { size: f.size, lh: 1.55, color: P.paperInk, align: 'center', w: 800 });
    const dy = y0 + f.h + 34 * u;
    g.rr(W / 2 - 200 * u, dy - 1.5 * u, 160 * u, 3 * u, 1.5 * u, P.pop); g.rr(W / 2 + 40 * u, dy - 1.5 * u, 160 * u, 3 * u, 1.5 * u, P.pop);
    ctx.save(); ctx.translate(W / 2, dy); ctx.rotate(Math.PI / 4); g.rr(-9 * u, -9 * u, 18 * u, 18 * u, 2 * u, P.pop); ctx.restore();
    if (who) g.text(who, W / 2, dy + 62 * u, { size: 38 * u, w: 700, color: P.main, align: 'center' });
  },
  /* 便利貼：略微傾斜、貼膠帶 */
  note(g, S) {
    const { ctx, W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    const cw = port ? W - 200 : Math.min(W * .5, 880), pad = 64 * u, f = g.fit(text, 800, cw - pad * 2, H * .5, 72 * u, 28, 1.4);
    const topPad = tag ? pad + 34 * u : pad, h = topPad + f.h + (who ? 100 : 40) * u + pad * .4, x = (W - cw) / 2, y = (H - h) / 2;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-3 * Math.PI / 180); ctx.translate(-W / 2, -H / 2);
    g.rr(x, y, cw, h, 10 * u, P.pop, { shadow: 1 });
    g.rr(W / 2 - 100 * u, y - 26 * u, 200 * u, 52 * u, 6 * u, 'rgba(255,255,255,.62)');
    if (tag) g.text(tag, x + pad, y + pad * .75, { size: 26 * u, w: 700, color: rgba(P.popInk, .72) });
    g.lines(f.lines, x + pad, y + topPad, { size: f.size, lh: 1.4, color: P.popInk, w: 800 });
    if (who) g.text(who, x + cw - pad, y + topPad + f.h + 52 * u, { size: 36 * u, w: 700, color: P.popInk, align: 'right' });
    ctx.restore();
  },
  /* 對話氣泡：口語分享、訪談金句 */
  bubble(g, S) {
    const { ctx, W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = noDash(S.who), tag = S.tag || '';
    const bw = port ? W - 160 : Math.min(W * .68, 1200), pad = 70 * u, f = g.fit(text, 800, bw - pad * 2, H * .42, 72 * u, 28, 1.4);
    const bh = f.h + pad * 2, foot = who ? 150 * u : 80 * u, x = (W - bw) / 2, y = (H - bh - foot) / 2;
    g.rr(x, y, bw, bh, 52 * u, P.paper, { shadow: 1 });
    ctx.save(); ctx.fillStyle = P.paper; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 30 * u; ctx.shadowOffsetY = 10 * u;
    ctx.beginPath(); ctx.moveTo(x + 110 * u, y + bh - 4); ctx.lineTo(x + 230 * u, y + bh - 4); ctx.lineTo(x + 110 * u, y + bh + 78 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    g.mark(x + 100 * u, y + bh, 140 * u, 80 * u);
    g.rr(x + 36 * u, y - 24 * u, 90 * u, 90 * u, 45 * u, P.pop, { shadow: 1 });
    g.text('“', x + 81 * u, y + 30 * u, { deco: 1, size: 120 * u, color: P.popInk, align: 'center' });
    g.lines(f.lines, x + pad, y + pad, { size: f.size, lh: 1.4, color: P.paperInk, w: 800 });
    if (who) {
      const ay = y + bh + 78 * u + 6 * u;
      g.circle(x + 110 * u + 12 * u, ay + 34 * u, 38 * u, P.main, { shadow: 1 });
      g.text(who[0], x + 122 * u, ay + 36 * u, { size: 40 * u, w: 800, color: P.ink, align: 'center' });
      g.text(who, x + 176 * u, ay + 36 * u, { size: 38 * u, w: 700, color: P.bgInk, shadow: 1 });
    }
    quoteTag(g, tag, x + bw - g.measure(tag || ' ', 700, 28 * u) - 44 * u - 40 * u, y - 26 * u, false);
  },
  /* 無底板字幕：白字加陰影，直接疊在影片上 */
  caption(g, S) {
    const { W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    const M = port ? 60 : 110, mw = W - 2 * M, f = g.fit(text, 800, mw * (port ? 1 : .82), H * .32, (port ? 84 : 78) * u, 30, 1.35);
    const tagH = tag ? 64 * u : 0, whoH = who ? 84 * u : 0, y = H - 100 - (tagH + f.h + whoH);
    quoteTag(g, tag, M, y, false);
    g.lines(f.lines, M, y + tagH, { size: f.size, lh: 1.35, color: '#FFFFFF', w: 800, shadow: 1 });
    if (who) { g.rr(M, y + tagH + f.h + 20 * u, 70 * u, 7 * u, 3.5 * u, P.pop); g.text(who, M, y + tagH + f.h + 62 * u, { size: 38 * u, w: 700, color: P.pop, shadow: 1 }); }
  },
};

/* ---- 金句卡 ---- */
T.quote = {
  label: '金句卡', desc: '講員金句、來賓分享、社群貼文圖卡',
  hint: '含背景的款式（滿版漸層、大字海報、雙線書卷框）適合直接發社群；其餘款式是透明底，可疊在影片上。畫面比例可選 16:9／1:1（IG）／9:16（Reels、Shorts）。',
  fields: [
    { k: 'text', l: '金句', t: 'area', v: '禱告不是要改變神，\n而是讓神改變我們。' },
    { k: 'who', l: '署名（講員／來賓）', t: 'text', v: '— 講員姓名' },
    { k: 'tag', l: '節目／來源標籤（可留空）', t: 'text', v: '大衛鮑森講座' },
    { k: 'style', l: '款式', t: 'sel', v: 'full', o: [['full', '滿版漸層（含背景）'], ['card', '白色卡片'], ['bar', '色條字幕'], ['split', '左右分欄卡'], ['poster', '大字海報（含背景）'], ['frame', '雙線書卷框（含背景）'], ['note', '便利貼'], ['bubble', '對話氣泡'], ['caption', '無底板字幕（白字陰影）']] },
  ],
  batch: { hint: '每行一句：金句｜署名｜標籤（署名、標籤可省略；金句內要換行請用 / ）', sample: '禱告不是要改變神，/而是讓神改變我們。｜講員姓名｜大衛鮑森講座\n愛是恆久忍耐，又有恩慈。｜哥林多前書 13:4', map: (p, S) => ({ text: p[0].replace(/\s*\/\s*/g, '\n'), who: p[1] ?? S.who, tag: p[2] ?? S.tag }), file: p => p[0].replace(/\s*\/\s*/g, '') },
  draw(g, S) {
    if (QUOTE_ALT[S.style]) return QUOTE_ALT[S.style](g, S);
    const { W, H, P, u } = g, port = H >= W, text = S.text || ' ', who = S.who || '', tag = S.tag || '';
    const tagPill = (x, y, light) => {
      if (!tag) return;
      const s = 28 * u, w = g.measure(tag, 700, s) + 44 * u, h = s * 1.8;
      g.rr(x, y, w, h, h / 2, light ? P.main : P.pop, { shadow: !light });
      g.text(tag, x + w / 2, y + h / 2, { size: s, w: 700, color: light ? P.ink : P.popInk, align: 'center' });
    };
    if (S.style === 'full') {
      g.bg();
      g.text('“', W * .07, H * (port ? .17 : .27), { deco: 1, size: (port ? 420 : 520) * u, w: 800, color: rgba(P.bgInk, .13) });
      const f = g.fit(text, 800, W * (port ? .8 : .74), H * (port ? .42 : .5), (port ? 100 : 108) * u, 32, 1.4);
      const gap = 40 * u, ws = who ? 46 * u + gap : 0, total = f.h + 36 * u + ws, y0 = (H - total) / 2 + 10 * u;
      g.lines(f.lines, W / 2, y0, { size: f.size, lh: 1.4, color: P.bgInk, align: 'center', w: 800 });
      g.rr(W / 2 - 70 * u, y0 + f.h + 14 * u, 140 * u, 8 * u, 4 * u, P.pop);
      if (who) g.text(who, W / 2, y0 + f.h + 36 * u + gap + 12 * u, { size: 40 * u, w: 700, color: P.bgInk, align: 'center' });
      tagPill(W / 2 - (g.measure(tag, 700, 28 * u) + 44 * u) / 2, H * .1);
    } else if (S.style === 'card') {
      const cw = port ? W - 120 : Math.min(W * .62, 1120), padX = 76 * u, f = g.fit(text, 800, cw - padX * 2, H * .4, (port ? 84 : 76) * u, 30, 1.45);
      const top = 120 * u, foot = who ? 120 * u : 70 * u, ch = top + f.h + foot, x = (W - cw) / 2, y = (H - ch) / 2;
      g.rr(x, y, cw, ch, 32 * u, P.paper, { shadow: 1 });
      g.rr(x, y, cw, 16 * u, [32 * u, 32 * u, 0, 0], P.pop);
      g.text('“', x + padX - 6 * u, y + 122 * u, { deco: 1, size: 170 * u, w: 800, color: P.pop });
      g.lines(f.lines, x + padX, y + top, { size: f.size, lh: 1.45, color: P.paperInk, w: 800 });
      if (who) g.text(who, x + cw - padX, y + top + f.h + 52 * u, { size: 38 * u, w: 700, color: P.main, align: 'right' });
      tagPill(x + padX, y - 26 * u, true);
    } else {
      const M = port ? 60 : 110, w = W - 2 * M, bw = 18 * u, padX = 52 * u;
      const f = g.fit(text, 800, w - bw - padX * 2, H * (port ? .3 : .32), (port ? 78 : 70) * u, 28, 1.4);
      const h = f.h + (who ? 130 * u : 80 * u), y = H - 110 - h;
      g.rr(M, y, w, h, 18 * u, rgba(P.main, .94), { shadow: 1 });
      g.rr(M, y, bw, h, [18 * u, 0, 0, 18 * u], P.pop);
      g.lines(f.lines, M + bw + padX, y + 38 * u, { size: f.size, lh: 1.4, color: P.ink, w: 800 });
      if (who) g.text(who, M + w - padX, y + 38 * u + f.h + 36 * u, { size: 34 * u, w: 700, color: P.pop, align: 'right' });
      tagPill(M + bw + padX, y - 26 * u, false);
    }
  },
};

/* ---- 流程圖 ---- */
T.flow = {
  label: '流程圖', desc: '步驟、禱告五步、課程流程、做法說明',
  hint: '每行一個步驟，用「｜」分隔標題與說明（說明可省略）。最多 8 步；9:16 直式會自動改成由上往下。',
  fields: [
    { k: 'title', l: '圖表標題（可留空）', t: 'text', v: '如何禱告：五個步驟' },
    { k: 'steps', l: '步驟（每行：標題｜說明）', t: 'area', v: '感恩｜先數算今天領受的恩典\n認罪｜誠實面對，求神赦免\n祈求｜把需要告訴天父\n代求｜為家人朋友禱告\n交託｜以阿們結束，安心信靠', rows: 7 },
    { k: 'dir', l: '方向', t: 'sel', v: 'h', o: [['h', '橫向（左到右）'], ['v', '直向（上到下）']] },
  ],
  draw(g, S) {
    const { W, H, P, u } = g, port = H >= W;
    const st = rows(S.steps).slice(0, 8).map(r => { const p = parts(r); return { t: p[0] || '', d: p.slice(1).join('｜') }; });
    if (!st.length) return;
    const n = st.length, horiz = S.dir === 'h' && !port, titleH = S.title ? 130 * u : 0;
    const title = () => {
      if (!S.title) return;
      const s = 50 * u, w = Math.min(W - 160, g.measure(S.title, 800, s) + 90 * u);
      return { w, s };
    };
    if (horiz) {
      const M = 90, gap = n > 5 ? 46 : 62, avail = W - 2 * M, cw = Math.min(400, (avail - gap * (n - 1)) / n);
      const total = cw * n + gap * (n - 1), x0 = (W - total) / 2, inner = cw - 44;
      const ts = (n <= 3 ? 48 : n <= 5 ? 41 : 33) * u, d = 88 * u;
      const items = st.map(s => ({ tf: g.fit(s.t, 800, inner, ts * 2.6, ts, 22, 1.25), df: s.d ? g.fit(s.d, 500, inner, ts * 4.2, ts * .68, 17, 1.4) : null }));
      const ch = Math.max(250 * u, d / 2 + 24 * u + Math.max(...items.map(i => i.tf.h + (i.df ? 16 * u + i.df.h : 0))) + 32 * u);
      const y0 = (H - (titleH + d / 2 + ch)) / 2, cardTop = y0 + titleH + d / 2;
      const tt = title(); if (tt) { g.rr((W - tt.w) / 2, y0 + 6 * u, tt.w, 84 * u, 42 * u, P.main, { shadow: 1 }); g.text(S.title, W / 2, y0 + 48 * u, { size: tt.s, w: 800, color: P.ink, align: 'center' }); }
      st.forEach((s, i) => {
        const x = x0 + i * (cw + gap), it = items[i];
        g.rr(x, cardTop, cw, ch, 24 * u, P.paper, { shadow: 1 });
        g.rr(x + 22 * u, cardTop + ch - 12 * u, cw - 44 * u, 8 * u, 4 * u, P.pop);
        g.circle(x + cw / 2, cardTop, d / 2, P.main, { stroke: P.paper, lw: 7 * u, shadow: 1 });
        g.text(String(i + 1), x + cw / 2, cardTop + 2 * u, { size: 44 * u, w: 800, color: P.ink, align: 'center' });
        let yy = cardTop + d / 2 + 24 * u;
        yy += g.lines(it.tf.lines, x + cw / 2, yy, { size: it.tf.size, lh: 1.25, color: P.main, align: 'center', w: 800 });
        if (it.df) g.lines(it.df.lines, x + cw / 2, yy + 16 * u, { size: it.df.size, lh: 1.4, color: rgba(P.paperInk, .85), align: 'center', w: 500 });
        if (i < n - 1) g.tri(x + cw + gap / 2, cardTop + ch / 2, 20 * u, P.pop, 'r');
      });
    } else {
      const M = port ? 70 : 150, gapY = n > 5 ? 22 * u : 34 * u, availH = H - 2 * 80 - titleH;
      const rowH = Math.min(190 * u, (availH - gapY * (n - 1)) / n), d = Math.min(96 * u, rowH * .82);
      const cw = Math.min(W - 2 * M - d - 36 * u, 1180), tw0 = d + 36 * u + cw, x0 = (W - tw0) / 2, cx = x0 + d + 36 * u;
      const y0 = (H - (titleH + rowH * n + gapY * (n - 1))) / 2;
      const tt = title(); if (tt) { g.rr((W - tt.w) / 2, y0 + 4 * u, tt.w, 84 * u, 42 * u, P.main, { shadow: 1 }); g.text(S.title, W / 2, y0 + 46 * u, { size: tt.s, w: 800, color: P.ink, align: 'center' }); }
      st.forEach((s, i) => {
        const y = y0 + titleH + i * (rowH + gapY), cy = y + rowH / 2, pad = 34 * u;
        if (i < n - 1) { g.rr(x0 + d / 2 - 4 * u, cy + d / 2 - 2, 8 * u, rowH + gapY - d + 4, 4 * u, rgba(P.pop, 1)); }
        g.rr(cx, y, cw, rowH, 22 * u, P.paper, { shadow: 1 });
        g.rr(cx, y, 12 * u, rowH, [22 * u, 0, 0, 22 * u], P.pop);
        g.circle(x0 + d / 2, cy, d / 2, P.main, { stroke: P.paper, lw: 6 * u, shadow: 1 });
        g.text(String(i + 1), x0 + d / 2, cy + 2 * u, { size: d * .46, w: 800, color: P.ink, align: 'center' });
        const ts = Math.min(44 * u, rowH * .32);
        const tf = g.fit(s.t, 800, cw - pad * 2 - 12 * u, rowH * .4, ts, 20, 1.2);
        const df = s.d ? g.fit(s.d, 500, cw - pad * 2 - 12 * u, rowH - tf.h - 26 * u, ts * .72, 16, 1.35) : null;
        const hh = tf.h + (df ? 8 * u + df.h : 0); let yy = y + (rowH - hh) / 2;
        yy += g.lines(tf.lines, cx + pad + 12 * u, yy, { size: tf.size, lh: 1.2, color: P.main, w: 800 });
        if (df) g.lines(df.lines, cx + pad + 12 * u, yy + 8 * u, { size: df.size, lh: 1.35, color: rgba(P.paperInk, .85), w: 500 });
      });
    }
  },
};

/* ---- 對照圖 ---- */
T.compare = {
  label: '對照圖', desc: 'A vs B：觀點對照、迷思與真相、前後比較',
  hint: '左右各自一欄，每行一個項目。符號可選圓點、✕／✓ 或編號。直式 9:16 會上下排列。',
  fields: [
    { k: 'title', l: '圖表標題（可留空）', t: 'text', v: '宗教 vs 關係' },
    { k: 'lt', l: '左欄標題', t: 'text', v: '規則' },
    { k: 'li', l: '左欄項目（每行一項）', t: 'area', v: '做對了才被愛\n靠自己努力\n害怕犯錯被責備\n結果：疲累', rows: 5 },
    { k: 'rt', l: '右欄標題', t: 'text', v: '恩典' },
    { k: 'ri', l: '右欄項目（每行一項）', t: 'area', v: '被愛了才去做\n靠神的能力\n犯錯仍可回到父親身邊\n結果：喜樂自由', rows: 5 },
    { k: 'vs', l: '中間字', t: 'text', v: 'VS' },
    { k: 'mark', l: '項目符號', t: 'sel', v: 'xv', o: [['xv', '左 ✕　右 ✓'], ['dot', '圓點'], ['num', '編號']] },
  ],
  draw(g, S) {
    const { W, H, P, u } = g, port = H >= W;
    const L = rows(S.li).slice(0, 7), R = rows(S.ri).slice(0, 7);
    const compact = port && H < W * 1.3;   // 1:1 直排時縮小間距
    const titleH = S.title ? (compact ? 110 : 130) * u : 0;
    const gapC = (port ? (compact ? 110 : 140) : 56) * u, M = port ? 70 : 100;
    const pw = port ? W - 2 * M : (W - 2 * M - gapC) / 2;
    const hh = (compact ? 80 : 100) * u, vm = compact ? 50 : 90;
    const bodyMax = port ? (H - 2 * vm - titleH - gapC) / 2 - hh : H - 2 * vm - titleH - hh;
    const measure = items => {
      for (let s = 46 * u; s >= 20; s -= 2) {
        const ls = items.map(t => g.wrap(t, 700, s, pw - 150 * u)), hs = ls.map(l => l.length * s * 1.3 + 22 * u);
        const tot = hs.reduce((a, b) => a + b, 0);
        if (tot <= bodyMax - 36 * u) return { s, ls, hs, tot };
      }
      const s = 20, ls = items.map(t => g.wrap(t, 700, s, pw - 150 * u)), hs = ls.map(l => l.length * s * 1.3 + 22 * u);
      return { s, ls, hs, tot: hs.reduce((a, b) => a + b, 0) };
    };
    const ml = measure(L), mr = measure(R), fs = Math.min(ml.s, mr.s);
    const fix = m => { const ls = m === ml ? L : R; const lines = ls.map(t => g.wrap(t, 700, fs, pw - 150 * u)); const hs = lines.map(l => l.length * fs * 1.3 + 22 * u); return { ls: lines, hs, tot: hs.reduce((a, b) => a + b, 0) }; };
    const A = fix(ml), B = fix(mr);
    const bodyH = Math.max(Math.max(A.tot, B.tot) + 40 * u, 260 * u);
    const totalH = port ? titleH + (hh + bodyH) * 2 + gapC : titleH + hh + bodyH;
    const y0 = (H - totalH) / 2;
    const tt = S.title && Math.min(W - 160, g.measure(S.title, 800, 50 * u) + 90 * u);
    if (S.title) { g.rr((W - tt) / 2, y0 + 6 * u, tt, 84 * u, 42 * u, P.main, { shadow: 1 }); g.text(S.title, W / 2, y0 + 48 * u, { size: 50 * u, w: 800, color: P.ink, align: 'center' }); }
    const panel = (x, y, head, m, items, side) => {
      const hc = side === 0 ? P.main : P.pop, hi = side === 0 ? P.ink : P.popInk;
      g.rr(x, y, pw, hh + bodyH, 26 * u, P.paper, { shadow: 1 });
      g.rr(x, y, pw, hh, [26 * u, 26 * u, 0, 0], hc);
      g.text(head || ' ', x + pw / 2, y + hh / 2, { size: 52 * u, w: 800, color: hi, align: 'center' });
      let yy = y + hh + (bodyH - m.tot) / 2;
      items.forEach((_, i) => {
        const lines = m.ls[i], cy = yy + 15 * u + fs * 1.3 / 2, bx = x + 62 * u;
        if (S.mark === 'xv') {
          g.circle(bx, cy, 25 * u, side === 0 ? '#D64545' : '#2E9E5B');
          g.text(side === 0 ? '✕' : '✓', bx, cy + 1, { size: 28 * u, w: 800, color: '#FFFFFF', align: 'center' });
        } else if (S.mark === 'num') {
          g.circle(bx, cy, 25 * u, hc); g.text(String(i + 1), bx, cy + 1, { size: 28 * u, w: 800, color: hi, align: 'center' });
        } else g.circle(bx, cy, 11 * u, hc);
        g.lines(lines, x + 112 * u, yy + 11 * u, { size: fs, lh: 1.3, color: P.paperInk, w: 700 });
        yy += m.hs[i];
      });
    };
    if (!port) {
      const ty = y0 + titleH; panel(M, ty, S.lt, A, L, 0); panel(M + pw + gapC, ty, S.rt, B, R, 1);
      g.circle(W / 2, ty + (hh + bodyH) / 2, 62 * u, P.pop, { stroke: '#FFFFFF', lw: 8 * u, shadow: 1 });
      g.text(S.vs || 'VS', W / 2, ty + (hh + bodyH) / 2 + 2, { size: 46 * u, w: 800, color: P.popInk, align: 'center' });
    } else {
      const ty = y0 + titleH; panel(M, ty, S.lt, A, L, 0); panel(M, ty + hh + bodyH + gapC, S.rt, B, R, 1);
      const cy = ty + hh + bodyH + gapC / 2;
      const vr = (compact ? 44 : 58) * u;
      g.circle(W / 2, cy, vr, P.pop, { stroke: '#FFFFFF', lw: 7 * u, shadow: 1 });
      g.text(S.vs || 'VS', W / 2, cy + 2, { size: vr * .72, w: 800, color: P.popInk, align: 'center' });
    }
  },
};

/* ---- 時間軸 ---- */
T.timeline = {
  label: '時間軸', desc: '歷史、人生轉折、讀經進度、活動日程',
  hint: '每行一個節點：標籤｜事件｜說明（說明可省略）。橫向最多 7 個節點、直向最多 8 個。',
  fields: [
    { k: 'title', l: '圖表標題（可留空）', t: 'text', v: '一年讀完一遍聖經' },
    { k: 'items', l: '節點（每行：標籤｜事件｜說明）', t: 'area', v: '1 月｜摩西五經｜創世記到申命記\n3 月｜歷史書｜約書亞記到以斯帖記\n5 月｜詩歌智慧書｜約伯記到雅歌\n8 月｜先知書｜以賽亞書到瑪拉基書\n11 月｜福音書與書信｜馬太福音到啟示錄', rows: 7 },
    { k: 'dir', l: '方向', t: 'sel', v: 'h', o: [['h', '橫向（左到右）'], ['v', '直向（上到下）']] },
  ],
  draw(g, S) {
    const { W, H, P, u } = g, port = H >= W;
    const it = rows(S.items).slice(0, 8).map(r => { const p = parts(r); return { l: p[0] || '', e: p[1] || '', d: p.slice(2).join('｜') }; });
    if (!it.length) return;
    const horiz = S.dir === 'h' && !port, titleH = S.title ? 120 * u : 0;
    const drawTitle = y0 => {
      if (!S.title) return;
      const s = 50 * u, w = Math.min(W - 160, g.measure(S.title, 800, s) + 90 * u);
      g.rr((W - w) / 2, y0, w, 84 * u, 42 * u, P.main, { shadow: 1 }); g.text(S.title, W / 2, y0 + 42 * u, { size: s, w: 800, color: P.ink, align: 'center' });
    };
    if (horiz) {
      const n = Math.min(it.length, 7), M = 100, step = (W - 2 * M) / n, cw = Math.min(2 * step - 28, 470), ly = H / 2 + titleH / 2 + 10;
      drawTitle(110 * u);
      g.rr(M - 20, ly - 7, W - 2 * M + 40, 14, 7, P.main);
      it.slice(0, n).forEach((s, i) => {
        const x = M + step * (i + .5), up = i % 2 === 0, inner = cw - 44;
        const tf = g.fit(s.e, 800, inner, 110 * u, 38 * u, 20, 1.25), df = s.d ? g.fit(s.d, 500, inner, 90 * u, 26 * u, 16, 1.35) : null;
        const ch = 24 * u + tf.h + (df ? 8 * u + df.h : 0) + 24 * u, stem = 46 * u;
        const cy = up ? ly - 24 * u - stem - ch : ly + 24 * u + stem;
        const cxx = Math.min(Math.max(x, 60 + cw / 2), W - 60 - cw / 2);
        g.rr(x - 3 * u, up ? cy + ch : ly, 6 * u, stem + 24 * u, 3 * u, P.main);
        g.rr(cxx - cw / 2, cy, cw, ch, 20 * u, P.paper, { shadow: 1 });
        g.rr(cxx - cw / 2, up ? cy + ch - 9 * u : cy, cw, 9 * u, up ? [0, 0, 20 * u, 20 * u] : [20 * u, 20 * u, 0, 0], P.pop);
        let yy = cy + (up ? 20 * u : 28 * u);
        yy += g.lines(tf.lines, cxx, yy, { size: tf.size, lh: 1.25, color: P.main, align: 'center', w: 800 });
        if (df) g.lines(df.lines, cxx, yy + 8 * u, { size: df.size, lh: 1.35, color: rgba(P.paperInk, .85), align: 'center', w: 500 });
        const ls = 30 * u, lw = g.measure(s.l, 800, ls) + 40 * u, lyy = up ? ly + 36 * u : ly - 36 * u - 54 * u;
        g.rr(x - lw / 2, lyy, lw, 54 * u, 27 * u, P.main, { shadow: 1 });
        g.text(s.l, x, lyy + 27 * u, { size: ls, w: 800, color: P.ink, align: 'center' });
        g.circle(x, ly, 22 * u, P.pop, { stroke: P.paper === '#FFFFFF' ? '#FFFFFF' : P.paper, lw: 8 * u, shadow: 1 });
      });
    } else {
      const n = it.length, M = port ? 70 : 120, lineX = port ? 250 : W * .27, availH = H - 2 * 80 - titleH, step = availH / n;
      const y0 = 80 + titleH; drawTitle(80);
      const cardX = lineX + 56 * u, cw = Math.min(W - cardX - M, 1100), ch = Math.min(step - 22 * u, 190 * u);
      g.rr(lineX - 7, y0 + step / 2 - ch / 2, 14, step * (n - 1) + ch, 7, P.main);
      it.forEach((s, i) => {
        const cy = y0 + step * (i + .5), pad = 34 * u;
        const tf = g.fit(s.e, 800, cw - pad * 2, ch * .5, Math.min(42 * u, ch * .3), 20, 1.2);
        const df = s.d ? g.fit(s.d, 500, cw - pad * 2, ch - tf.h - 26 * u, tf.size * .7, 15, 1.35) : null;
        g.rr(cardX, cy - ch / 2, cw, ch, 20 * u, P.paper, { shadow: 1 });
        g.rr(cardX, cy - ch / 2, 10 * u, ch, [20 * u, 0, 0, 20 * u], P.pop);
        const hh = tf.h + (df ? 8 * u + df.h : 0); let yy = cy - hh / 2;
        yy += g.lines(tf.lines, cardX + pad + 8 * u, yy, { size: tf.size, lh: 1.2, color: P.main, w: 800 });
        if (df) g.lines(df.lines, cardX + pad + 8 * u, yy + 8 * u, { size: df.size, lh: 1.35, color: rgba(P.paperInk, .85), w: 500 });
        const ls = Math.min(30 * u, ch * .22), lw = g.measure(s.l, 800, ls) + 40 * u, lh = ls * 1.9;
        g.rr(lineX - 50 * u - lw, cy - lh / 2, lw, lh, lh / 2, P.main, { shadow: 1 });
        g.text(s.l, lineX - 50 * u - lw / 2, cy, { size: ls, w: 800, color: P.ink, align: 'center' });
        g.circle(lineX, cy, 21 * u, P.pop, { stroke: '#FFFFFF', lw: 7 * u, shadow: 1 });
      });
    }
  },
};

/* ---- 聖經地圖／路線圖 ---- */
const VIEWS = {
  asia:   ['小亞細亞與希臘（保羅旅程、七教會）', 20, 38, 34, 42.5],
  med:    ['地中海世界（保羅旅程、到羅馬）', 4, 40, 30, 44.5],
  israel: ['以色列地（耶穌的腳蹤）', 32.8, 37.8, 30.5, 33.8],
  exodus: ['埃及與西奈（出埃及）', 28, 40, 27.5, 33],
  near:   ['中東（亞伯拉罕、被擄）', 24, 53, 22, 40],
  all:    ['聖經世界全圖', 4, 52, 24, 45],
};
/* 地名座標為示意（經度,緯度），部分古地點位置學界仍有不同看法 */
const PLACES = {
  '耶路撒冷': [35.22, 31.78], '伯利恆': [35.20, 31.70], '伯大尼': [35.26, 31.77], '拿撒勒': [35.30, 32.70], '迦拿': [35.34, 32.75],
  '迦百農': [35.58, 32.88], '加利利海': [35.58, 32.83], '耶利哥': [35.46, 31.86], '伯特利': [35.22, 31.93], '示羅': [35.29, 32.06],
  '示劍': [35.28, 32.21], '撒馬利亞': [35.19, 32.28], '米吉多': [35.18, 32.58], '該撒利亞': [34.90, 32.50], '約帕': [34.75, 32.05],
  '亞實突': [34.65, 31.80], '迦薩': [34.47, 31.50], '別是巴': [34.80, 31.25], '希伯崙': [35.10, 31.53], '但': [35.65, 33.25],
  '推羅': [35.20, 33.27], '西頓': [35.37, 33.56], '大馬士革': [36.29, 33.51], '西奈山': [33.97, 28.54], '拉美西斯': [31.83, 30.80],
  '歌珊': [31.90, 30.60], '孟菲斯': [31.25, 29.85], '亞歷山大': [29.92, 31.20], '加低斯': [34.42, 30.69], '尼波山': [35.72, 31.77],
  '哈蘭': [39.03, 36.86], '吾珥': [46.10, 30.96], '巴比倫': [44.42, 32.54], '尼尼微': [43.15, 36.36], '書珊': [48.25, 32.19],
  '亞拉臘山': [44.30, 39.70], '安提阿': [36.16, 36.20], '大數': [34.89, 36.92], '撒拉米': [33.90, 35.18], '帕弗': [32.42, 34.76],
  '別加': [30.85, 36.96], '彼西底的安提阿': [31.19, 38.30], '以哥念': [32.49, 37.87], '路司得': [32.45, 37.58], '特庇': [33.35, 37.35],
  '特羅亞': [26.17, 39.76], '腓立比': [24.29, 41.01], '帖撒羅尼迦': [22.94, 40.64], '庇哩亞': [22.20, 40.52], '雅典': [23.73, 37.98],
  '哥林多': [22.88, 37.91], '以弗所': [27.34, 37.94], '米利都': [27.28, 37.53], '拔摩': [26.55, 37.31], '米拉': [29.98, 36.26],
  '佳美澗': [24.83, 34.93], '米利大': [14.40, 35.90], '敘拉古': [15.29, 37.07], '部丟利': [14.12, 40.82], '羅馬': [12.50, 41.90],
  '士每拿': [27.14, 38.42], '別迦摩': [27.18, 39.13], '推雅推喇': [27.84, 38.92], '撒狄': [28.04, 38.49], '非拉鐵非': [28.52, 38.35],
  '老底嘉': [29.11, 37.84],
};
const ALIAS = { '安提阿(敘利亞)': '安提阿', '敘利亞安提阿': '安提阿', '彼西底安提阿': '彼西底的安提阿', '西乃山': '西奈山', '西乃': '西奈山', '拔摩島': '拔摩', '馬爾他': '米利大', '迦勒底的吾珥': '吾珥', '巴別': '巴比倫', '蘇薩': '書珊', '利未': '', '馬太': '' };
const SEAS = [['地中海', 18, 34.3], ['黑海', 34.5, 43.3], ['紅海', 35.6, 25.6], ['波斯灣', 51.4, 27.4], ['裏海', 51, 41], ['愛琴海', 25.1, 38.9], ['死海', 35.58, 31.5]];
const REGIONS = [['埃及', 30, 26.4], ['西奈半島', 33.7, 29.7], ['加利利', 35.45, 33.0], ['猶大', 34.95, 31.45], ['敘利亞', 38.3, 35.2], ['小亞細亞', 32.3, 39.4], ['希臘', 22, 39.4], ['義大利', 12.4, 42.9], ['美索不達米亞', 43.8, 34.9], ['阿拉伯', 42.5, 26.5], ['亞拉伯曠野', 36.5, 29.3]];
const GALILEE = [35.56, 32.89, 35.63, 32.86, 35.66, 32.80, 35.65, 32.72, 35.58, 32.69, 35.54, 32.75, 35.53, 32.83];   // 加利利海（Natural Earth 50m 沒有，手繪示意）
const lookup = name => {
  const n = ALIAS[name] ?? name;
  if (PLACES[n]) return PLACES[n];
  const k = Object.keys(PLACES).filter(x => x.includes(n) || (n.length > 1 && n.includes(x)));
  return k.length === 1 ? PLACES[k[0]] : null;
};
function parseMap(text) {
  const groups = []; let cur = null;
  const start = t => { cur = { title: t || '', pts: [] }; groups.push(cur); };
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line) { cur = null; continue; }
    if (line.startsWith('#')) { start(line.replace(/^#+\s*/, '')); continue; }
    if (!cur) start('');
    const p = parts(line); let name = p[0], ll = null; const desc = p.slice(1).join('｜');
    const m = name.match(/^(.+?)@\s*(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)$/);
    if (m) { name = m[1].trim(); ll = [+m[2], +m[3]]; } else ll = lookup(name);
    cur.pts.push({ name, desc, ll });
  }
  return groups.filter(g => g.pts.length);
}
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return .299 * r + .587 * g + .114 * b; };
const ROUTE_COLORS = p => [p.pop, '#E5484D', '#2EA66B', '#7A5CE0', '#1E88E5'];

T.map = {
  label: '地圖', desc: '聖經地圖、路線圖：保羅旅程、出埃及、耶穌的腳蹤（示意地圖）',
  hint: '地名依順序連成路線。換一條路線：空一行，或用「# 路線名稱」開頭。找不到的地名可寫「地名@經度,緯度」。地圖為示意，不是精確比例；古地名位置各家說法不同，播出前請編審確認。',
  fields: [
    { k: 'title', l: '圖表標題（可留空）', t: 'text', v: '保羅第一次宣教旅程' },
    { k: 'view', l: '地圖範圍', t: 'sel', v: 'asia', o: Object.entries(VIEWS).map(([k, v]) => [k, v[0]]) },
    { k: 'places', l: '地點（每行：地名｜說明；說明可省略）', t: 'area', rows: 9, v: '安提阿｜教會差派出發\n撒拉米｜在居比路登陸\n帕弗｜遇見術士以呂馬\n別加｜馬可離開\n彼西底的安提阿｜安息日講道\n以哥念｜門徒滿有喜樂\n路司得｜被當作神明\n特庇｜傳福音\n安提阿｜回程報告' },
    { k: 'line', l: '路線樣式', t: 'sel', v: 'arrow', o: [['arrow', '實線＋箭頭'], ['solid', '實線'], ['dash', '虛線']] },
    { k: 'num', l: '地點標記', t: 'sel', v: 'number', o: [['number', '編號'], ['dot', '圓點']] },
    { k: 'legend', l: '地點清單', t: 'sel', v: 'on', o: [['on', '顯示'], ['off', '不顯示']] },
    { k: 'names', l: '海名與地區名', t: 'sel', v: 'on', o: [['on', '顯示'], ['off', '不顯示']] },
    { k: 'base', l: '底圖', t: 'sel', v: 'map', o: [['map', '含海陸地圖（卡片）'], ['none', '只有路線、標記與清單（透明）']] },
  ],
  warn(S) {
    const bad = parseMap(S.places).flatMap(g => g.pts).filter(p => !p.ll).map(p => p.name);
    return bad.length ? `找不到地名：${[...new Set(bad)].join('、')}（可寫「地名@經度,緯度」自訂，或參考下方可用地名）` : '';
  },
  extra: () => Object.keys(PLACES).join('、'),
  draw(g, S) {
    const { ctx, W, H, P, u } = g, port = H >= W, DATA = window.MAP_DATA;
    const groups = parseMap(S.places), [, lon0, lon1, lat0, lat1] = VIEWS[S.view] || VIEWS.asia;
    const items = []; groups.forEach((gr, gi) => { if (gr.title || groups.length > 1) items.push({ h: 1, title: gr.title || `路線 ${gi + 1}`, gi }); gr.pts.forEach((p, i) => items.push({ n: i + 1, gi, ...p })); });
    const legendOn = S.legend === 'on' && items.some(i => !i.h && i.ll);
    const M = 60, titleH = S.title ? 120 * u : 0, top = M + titleH, cols = port && H < W * 1.3 ? 2 : 1;
    const rowOf = i => i.h ? 56 * u : (i.desc ? 84 * u : 58 * u);
    let R, LG = null;
    if (!port) {
      const lw = 440 * u; R = { x: M, y: top, w: W - 2 * M - (legendOn ? lw + 28 * u : 0), h: H - top - M };
      if (legendOn) LG = { x: W - M - lw, y: top, w: lw, h: R.h };
    } else {
      const per = Math.ceil(items.length / cols), lh = legendOn ? items.slice(0, per).reduce((s, i) => s + rowOf(i), 0) * (cols === 1 ? 1 : 1.05) + 56 * u : 0;
      R = { x: M, y: top, w: W - 2 * M, h: H - top - M - (legendOn ? lh + 28 * u : 0) };
      if (legendOn) LG = { x: M, y: H - M - lh, w: W - 2 * M, h: lh };
    }
    const a = ((lon1 - lon0) * Math.cos((lat0 + lat1) / 2 * Math.PI / 180)) / (lat1 - lat0);
    let cw = R.w, ch = cw / a; if (ch > R.h) { ch = R.h; cw = ch * a; }
    let cy = R.y + (R.h - ch) / 2; const cx = R.x + (R.w - cw) / 2, X = lo => cx + (lo - lon0) / (lon1 - lon0) * cw, Y = la => cy + (lat1 - la) / (lat1 - lat0) * ch;
    if (LG && !port) { LG.y = cy; LG.h = ch; }
    if (port) { const grp = ch + (LG ? 28 * u + LG.h : 0); cy = top + (H - top - M - grp) / 2; if (LG) LG.y = cy + ch + 28 * u; }   // 直式：地圖與清單連在一起置中
    if (S.title) {
      const s = 50 * u, w = Math.min(W - 120, g.measure(S.title, 800, s) + 90 * u), tx = !port && LG ? R.x + R.w / 2 : W / 2;
      g.rr(tx - w / 2, M + 4 * u, w, 84 * u, 42 * u, P.main, { shadow: 1 });
      g.text(S.title, tx, M + 46 * u, { size: s, w: 800, color: P.ink, align: 'center' });
    }
    const sea = mixHex(P.main, P.sub, .3), land = P.paper, base = S.base === 'map' && DATA;
    const lsz = Math.min(34 * u, Math.max(20 * u, cw / 44));
    if (base) {
      g.rr(cx, cy, cw, ch, 26 * u, sea, { shadow: 1 });
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 26 * u); ctx.clip();
      const path = rings => { ctx.beginPath(); for (const r of rings) { ctx.moveTo(X(r[0]), Y(r[1])); for (let i = 2; i < r.length; i += 2) ctx.lineTo(X(r[i]), Y(r[i + 1])); ctx.closePath(); } };
      path(DATA.land); ctx.fillStyle = land; ctx.fill('evenodd'); ctx.lineWidth = 2 * u; ctx.strokeStyle = rgba(P.main, .55); ctx.stroke();
      path(DATA.lakes.concat([GALILEE])); ctx.fillStyle = sea; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rgba(sea, .9); ctx.lineWidth = Math.max(2 * u, cw / 500); ctx.lineJoin = 'round';
      for (const r of DATA.rivers) { ctx.beginPath(); ctx.moveTo(X(r[0]), Y(r[1])); for (let i = 2; i < r.length; i += 2) ctx.lineTo(X(r[i]), Y(r[i + 1])); ctx.stroke(); }
      if (S.names === 'on') {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const inV = (lo, la) => lo > lon0 + (lon1 - lon0) * .04 && lo < lon1 - (lon1 - lon0) * .04 && la > lat0 + (lat1 - lat0) * .05 && la < lat1 - (lat1 - lat0) * .05;
        const big = S.view === 'israel' ? 0 : 1;
        g.setFont(700, lsz * .95); ctx.fillStyle = 'rgba(255,255,255,.62)';
        for (const [n, lo, la] of SEAS) if (inV(lo, la) && (big || n === '死海')) ctx.fillText(n, X(lo), Y(la));
        g.setFont(800, lsz * 1.1); ctx.fillStyle = rgba(P.paperInk, .36);
        for (const [n, lo, la] of REGIONS) if (inV(lo, la) && (big || ['加利利', '猶大'].includes(n))) ctx.fillText(n, X(lo), Y(la));
      }
      ctx.restore();
      g.rr(cx, cy, cw, ch, 26 * u, 'rgba(0,0,0,0)', { stroke: rgba('#FFFFFF', .9), lw: 5 * u });
    }
    /* 路線 */
    const colors = ROUTE_COLORS(P), lw = Math.max(6 * u, cw / 230), placed = [], seen = {};
    const arrow = (x, y, ang, s, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(-s * .7, -s * .75); ctx.lineTo(s * .9, 0); ctx.lineTo(-s * .7, s * .75); ctx.closePath(); ctx.fillStyle = col; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3 * u; ctx.stroke(); ctx.fill(); ctx.restore(); };
    groups.forEach((gr, gi) => {
      const col = colors[gi % colors.length], pts = gr.pts.filter(p => p.ll).map(p => [X(p.ll[0]), Y(p.ll[1])]);
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
        if (len < 2) continue;
        const qx = (x0 + x1) / 2 - dy / len * len * .1, qy = (y0 + y1) / 2 + dx / len * len * .1;
        for (const pass of [0, 1]) {
          ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = pass ? lw : lw + 6 * u; ctx.strokeStyle = pass ? col : 'rgba(255,255,255,.88)';
          if (S.line === 'dash') ctx.setLineDash([lw * 2.2, lw * 1.6]);
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke(); ctx.restore();
        }
        g.mark(Math.min(x0, x1, qx), Math.min(y0, y1, qy), Math.abs(x1 - x0) + Math.abs(qx - x0), Math.abs(y1 - y0) + Math.abs(qy - y0), lw);
        if (S.line === 'arrow') { const t = .55, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * qx + t * t * x1, py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * qy + t * t * y1; arrow(px, py, Math.atan2(2 * (1 - t) * (qy - y0) + 2 * t * (y1 - qy), 2 * (1 - t) * (qx - x0) + 2 * t * (x1 - qx)), lw * 1.5, col); }
      }
    });
    /* 標記與地名 */
    const badgeR = (S.num === 'number' ? 18 : 10) * u * Math.min(1.4, Math.max(.8, cw / 1300 + .35));
    const hit = (r, rs) => rs.some(q => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
    const pins = [];
    groups.forEach((gr, gi) => gr.pts.forEach((p, i) => {
      if (!p.ll) return; const k = p.ll.join(','), c = seen[k] = (seen[k] || 0) + 1;
      pins.push({ x: X(p.ll[0]), y: Y(p.ll[1]), n: i + 1, gi, name: p.name, first: c === 1 });
    }));
    for (let it = 0; it < 8; it++) for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {   // 標記太近時互相推開，避免重疊
      const dx = pins[j].x - pins[i].x, dy = pins[j].y - pins[i].y, d = Math.hypot(dx, dy), mn = badgeR * 2.15;
      if (d < mn) { const nx = d ? dx / d : 1, ny = d ? dy / d : -1, pu = (mn - d) / 2; pins[i].x -= nx * pu; pins[i].y -= ny * pu; pins[j].x += nx * pu; pins[j].y += ny * pu; }
    }
    pins.forEach(p => placed.push({ x: p.x - badgeR, y: p.y - badgeR, w: badgeR * 2, h: badgeR * 2 }));
    pins.forEach(p => {
      const col = colors[p.gi % colors.length];
      g.circle(p.x, p.y, badgeR, col, { stroke: '#FFFFFF', lw: 4 * u, shadow: 1 });
      if (S.num === 'number') g.text(String(p.n), p.x, p.y + 1 * u, { size: badgeR * 1.15, w: 800, color: lum(col) > .62 ? '#111111' : '#FFFFFF', align: 'center' });
    });
    pins.forEach(p => {
      if (!p.first) return;
      const tw = g.measure(p.name, 700, lsz), th = lsz * 1.25, r = badgeR + 8 * u;
      const cand = [[r, -th / 2, 'left'], [-r - tw, -th / 2, 'left'], [-tw / 2, -r - th, 'left'], [-tw / 2, r, 'left'], [r, -r - th * .6, 'left'], [-r - tw, r - th * .4, 'left']];
      let pick = cand.find(([ox, oy]) => { const rc = { x: p.x + ox, y: p.y + oy, w: tw, h: th }; return !hit(rc, placed) && rc.x > cx + 4 && rc.x + tw < cx + cw - 4 && rc.y > cy + 4 && rc.y + th < cy + ch - 4; }) || cand[0];
      const [ox, oy] = pick; placed.push({ x: p.x + ox, y: p.y + oy, w: tw, h: th });
      ctx.save(); g.setFont(700, lsz); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
      ctx.lineWidth = 6 * u; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.strokeText(p.name, p.x + ox, p.y + oy + th / 2);
      ctx.fillStyle = P.paperInk; ctx.fillText(p.name, p.x + ox, p.y + oy + th / 2); ctx.restore();
      g.mark(p.x + ox - 4, p.y + oy, tw + 8, th, 3);
    });
    /* 地點清單 */
    if (LG) {
      g.rr(LG.x, LG.y, LG.w, LG.h, 26 * u, P.paper, { shadow: 1 });
      const pad = 26 * u, colW = (LG.w - pad * 2) / cols, perCol = cols === 1 ? items.length : Math.ceil(items.length / cols);
      const total = items.reduce((s, i) => s + rowOf(i), 0), k = cols === 1 ? Math.min(1, (LG.h - pad * 2) / total) : 1;
      let col = 0, y = LG.y + pad, cnt = 0;
      items.forEach(it => {
        if (cols === 2 && cnt >= perCol && col === 0) { col = 1; y = LG.y + pad; }
        cnt++; const x = LG.x + pad + col * colW, rh = rowOf(it) * k, c = colors[it.gi % colors.length];
        if (it.h) {
          const s = 28 * u * k, w = g.measure(it.title, 800, s) + 36 * u;
          g.rr(x, y + 6 * u * k, w, rh - 12 * u * k, (rh - 12 * u * k) / 2, c);
          g.text(it.title, x + w / 2, y + rh / 2, { size: s, w: 800, color: lum(c) > .62 ? '#111111' : '#FFFFFF', align: 'center' });
        } else {
          const r = 22 * u * k, ok = !!it.ll;
          g.circle(x + r, y + rh / 2, r, ok ? c : '#B0B6C3');
          g.text(String(it.n), x + r, y + rh / 2 + 1 * u, { size: 24 * u * k, w: 800, color: ok && lum(c) <= .62 ? '#FFFFFF' : '#111111', align: 'center' });
          const tx = x + r * 2 + 16 * u, mw = colW - r * 2 - 28 * u, ns = 31 * u * k;
          const fitOne = (t, w, s0, min) => { let s = s0; while (s > min && g.measure(t, w, s) > mw) s -= 1; let tt = t; while (tt.length > 1 && g.measure(tt, w, s) > mw) tt = tt.slice(0, -1); return [tt === t ? t : tt + '…', s]; };
          const [n1, s1] = fitOne(it.name + (ok ? '' : '（找不到）'), 800, ns, 16);
          if (it.desc) {
            g.text(n1, tx, y + rh * .34, { size: s1, w: 800, color: P.paperInk });
            const [d1, s2] = fitOne(it.desc, 500, 25 * u * k, 14); g.text(d1, tx, y + rh * .72, { size: s2, w: 500, color: rgba(P.paperInk, .72) });
          } else g.text(n1, tx, y + rh / 2, { size: s1, w: 800, color: P.paperInk });
        }
        y += rh;
      });
    }
  },
};

(window.CardsExt || []).forEach(f => f(T, { rows, parts, rgba }));   // js/cards_more.js：音樂、青年、學堂、食譜類新款
const GROUPS = { music: '音樂節目', youth: '青年專區', class: '好信息學堂', food: '食譜', material: 'AI 插圖素材' };
const ORDER = ['nameplate', 'verse', 'quote', 'flow', 'compare', 'timeline', 'map', ...(T.__more || [])];

/* ============ 狀態 ============ */
const KEY = 'goodtv.cards.v1';
let st = { tpl: 'nameplate', preset: 'brand', font: 'auto', frame: '16:9', bg: 'checker', crop: 'full', scale: '1', vals: {} };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 沒有儲存也能用 */ }
if (!T[st.tpl]) st.tpl = 'nameplate';
if (T[location.hash.slice(1)]) st.tpl = location.hash.slice(1);   // cards.html#verse 直接開啟該模板（實操教學頁的連結用）
const save =() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 忽略 */ } };
const defaults = k => Object.fromEntries(T[k].fields.map(f => [f.k, f.v]));
const vals = () => {   // 同一個物件原地補齊預設值，介面與繪圖才會共用同一份資料
  const cur = st.vals[st.tpl] || (st.vals[st.tpl] = {});
  for (const [k, d] of Object.entries(defaults(st.tpl))) if (!(k in cur)) cur[k] = d;
  return cur;
};

/* ============ 繪製與輸出 ============ */
function render(S, scale, opts = {}) {
  const P = PRESETS.find(p => p.id === st.preset) || PRESETS[0];
  const fkey = st.font === 'auto' ? P.font : st.font, [W, H] = FRAMES[st.frame] || FRAMES['16:9'];
  const cv = opts.canvas || document.createElement('canvas');
  cv.width = W * scale; cv.height = H * scale;
  const ctx = cv.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, W, H);
  const g = makeG(ctx, W, H, P, FONTS[fkey].css, Math.min(W, H) / 1080);
  g.t = opts.t;   // 動態模板的進度 0～1；未指定時畫最終畫面
  T[st.tpl].draw(g, S);
  return { cv, W, H, bb: g.bb };
}
function exportCanvas(S, scale) {
  const r = render(S, scale);
  if (st.crop !== 'crop' || r.bb.x1 < r.bb.x0) return r.cv;
  const pad = 8, x = Math.max(0, Math.floor(r.bb.x0 - pad)), y = Math.max(0, Math.floor(r.bb.y0 - pad));
  const w = Math.min(r.W, Math.ceil(r.bb.x1 + pad)) - x, h = Math.min(r.H, Math.ceil(r.bb.y1 + pad)) - y;
  const out = document.createElement('canvas'); out.width = w * scale; out.height = h * scale;
  out.getContext('2d').drawImage(r.cv, x * scale, y * scale, w * scale, h * scale, 0, 0, w * scale, h * scale);
  return out;
}
let raf = 0;
function redraw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const r = render(vals(), 1, { canvas: $('#cv') });
    $('#stage').style.aspectRatio = `${r.W} / ${r.H}`;
    const tp = T[st.tpl]; $('#warn').textContent = tp.warn ? tp.warn(vals()) : '';
    const sc = +st.scale;
    if (st.crop === 'crop' && r.bb.x1 > r.bb.x0) {
      const w = Math.min(r.W, Math.ceil(r.bb.x1 + 8)) - Math.max(0, Math.floor(r.bb.x0 - 8)), h = Math.min(r.H, Math.ceil(r.bb.y1 + 8)) - Math.max(0, Math.floor(r.bb.y0 - 8));
      $('#sizeInfo').textContent = `輸出尺寸 ${w * sc} × ${h * sc} px（裁切物件，透明底）`;
    } else $('#sizeInfo').textContent = `輸出尺寸 ${r.W * sc} × ${r.H * sc} px`;
  });
}
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2400); };
const blobOf = cv => new Promise(res => cv.toBlob(res, 'image/png'));
const safe = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 16) || 'card';
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const fname = (S, extra) => `${st.tpl}_${safe(extra ?? (S.name || S.ref || S.title || S.text || S.steps || S.items || ''))}_${st.preset}.png`;

/* ============ 介面 ============ */
function buildTabs() {
  const el = $('#tabs'); el.innerHTML = '';
  let grp = null;
  ORDER.forEach(k => {
    const gk = T[k].group || '';
    if (gk !== grp) { grp = gk; const s = document.createElement('span'); s.className = 'cgrp'; s.textContent = GROUPS[gk] || '基本'; el.appendChild(s); }
    const b = document.createElement('button'); b.className = 'ctab' + (k === st.tpl ? ' on' : ''); b.textContent = T[k].label; b.onclick = () => { st.tpl = k; save(); buildTabs(); buildFields(); redraw(); }; el.appendChild(b); });
}
function buildFields() {
  const tpl = T[st.tpl], v = vals(), box = $('#fields'); box.innerHTML = '';
  $('#tplDesc').textContent = tpl.desc; $('#hint').textContent = tpl.hint; $('#batch').hidden = !tpl.batch;
  $('#extra').hidden = !tpl.extra; if (tpl.extra) $('#extraBody').textContent = tpl.extra();
  $('#play').hidden = $('#rec').hidden = !tpl.anim;
  tpl.fields.forEach(f => {
    const d = document.createElement('div'); d.className = 'fld';
    const lab = document.createElement('label'); lab.textContent = f.l; d.appendChild(lab);
    let inp;
    if (f.t === 'text') { inp = document.createElement('input'); inp.type = 'text'; }
    else if (f.t === 'area') { inp = document.createElement('textarea'); inp.rows = f.rows || 3; }
    else if (f.t === 'sel') { inp = document.createElement('select'); f.o.forEach(([val, name]) => { const o = document.createElement('option'); o.value = val; o.textContent = name; inp.appendChild(o); }); }
    else { inp = document.createElement('input'); inp.type = 'range'; inp.min = f.min; inp.max = f.max; const rv = document.createElement('span'); rv.className = 'rv'; rv.textContent = v[f.k] + f.u; lab.appendChild(rv); inp.oninput = () => rv.textContent = inp.value + f.u; }
    inp.value = v[f.k];
    const upd = () => { v[f.k] = f.t === 'range' ? +inp.value : inp.value; save(); redraw(); };
    inp.addEventListener('input', upd); inp.addEventListener('change', upd);
    d.appendChild(inp); box.appendChild(d);
  });
}
function buildCommon() {
  const fill = (sel, list, cur, onch) => { sel.innerHTML = ''; list.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.appendChild(o); }); sel.value = cur; sel.onchange = () => { onch(sel.value); save(); redraw(); }; };
  const sw = () => { const P = PRESETS.find(p => p.id === st.preset) || PRESETS[0]; $('#swatch').innerHTML = [P.main, P.sub, P.pop, P.paper, P.g1, P.g2].map(c => `<i style="background:${c}"></i>`).join(''); };
  fill($('#preset'), PRESETS.map(p => [p.id, p.name]), st.preset, v => { st.preset = v; sw(); });
  fill($('#font'), [['auto', '依風格自動'], ...Object.entries(FONTS).map(([k, f]) => [k, f.name])], st.font, v => st.font = v);
  fill($('#frame'), Object.keys(FRAMES).map(k => [k, k + '　' + FRAMES[k].join('×')]), st.frame, v => st.frame = v);
  fill($('#bgSel'), BGS, st.bg, v => { st.bg = v; applyBg(); });
  fill($('#crop'), [['full', '滿版畫面（直接放時間軸）'], ['crop', '只裁切物件']], st.crop, v => st.crop = v);
  fill($('#scale'), [['1', '1×'], ['2', '2×（高解析）']], st.scale, v => st.scale = v);
  sw(); applyBg();
}
function applyBg() {
  const s = $('#stage'); s.classList.toggle('checker', st.bg === 'checker');
  s.style.backgroundImage = ''; s.style.backgroundColor = '';
  if (st.bg === 'checker') return;
  if (st.bg.startsWith('#')) s.style.backgroundColor = st.bg; else s.style.backgroundImage = `url(assets/img/${st.bg}.jpg)`;
}

$('#dl').onclick = async () => {
  const S = vals(), cv = exportCanvas(S, +st.scale), b = await blobOf(cv);
  download(b, fname(S)); toast(`已下載 ${cv.width}×${cv.height} 透明 PNG`);
};
$('#cp').onclick = async () => {
  try { const b = await blobOf(exportCanvas(vals(), +st.scale)); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast('已複製，可直接貼到剪輯軟體、簡報或訊息'); }
  catch (e) { toast('此瀏覽器無法複製，請改用下載'); }
};
$('#reset').onclick = () => { delete st.vals[st.tpl]; save(); buildFields(); redraw(); toast('已重設為範例內容'); };
$('#batch').onclick = () => { const b = T[st.tpl].batch; $('#batchHint').textContent = b.hint; if (!$('#batchText').value.trim() || $('#batchText').dataset.tpl !== st.tpl) $('#batchText').value = b.sample; $('#batchText').dataset.tpl = st.tpl; $('#batchDlg').showModal(); };
$('#batchGo').onclick = async e => {
  e.preventDefault(); $('#batchDlg').close();
  const b = T[st.tpl].batch, base = vals(), list = rows($('#batchText').value);
  let n = 0;
  for (const line of list) {
    const p = parts(line), S = Object.assign({}, base, b.map(p, base));
    const blob = await blobOf(exportCanvas(S, +st.scale)); download(blob, `${st.tpl}_${String(++n).padStart(2, '0')}_${safe(b.file(p))}_${st.preset}.png`);
    await new Promise(r => setTimeout(r, 350));
  }
  toast(`已輸出 ${n} 張`);
};

/* 動態模板：播放進場動畫；錄製時用 MediaRecorder 存成透明 WebM（VP9 含 alpha） */
let playing = false;
function play(rec) {
  if (playing) return;
  const cv = $('#cv'), dur = 1700, hold = rec ? 1300 : 700; let mr = null;
  if (rec) {
    const mime = ['video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (!mime) { toast('此瀏覽器不支援錄影，請用 Chrome 或 Edge'); return; }
    const chunks = []; mr = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 12e6 });
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => { download(new Blob(chunks, { type: 'video/webm' }), fname(vals()).replace(/\.png$/, '.webm')); toast('已輸出透明 WebM（1920×1080）'); };
    mr.start();
  }
  playing = true; const t0 = performance.now();
  const step = now => {
    const e = now - t0; render(vals(), 1, { canvas: cv, t: Math.min(1, e / dur) });
    if (e < dur + hold) requestAnimationFrame(step); else { playing = false; if (mr) mr.stop(); redraw(); }
  };
  requestAnimationFrame(step);
}
$('#play').onclick = () => play(false);
$('#rec').onclick = () => play(true);

/* ============ 啟動 ============ */
buildTabs(); buildCommon(); buildFields();
const ready = Promise.all(['400', '700', '800'].map(w => document.fonts.load(`${w} 40px "LINE Seed TW"`).catch(() => 0)));
redraw(); ready.then(redraw); document.fonts.ready.then(redraw);
window.__cards = { st, T, PRESETS, render, exportCanvas, redraw,
  use(k, patch) { st.tpl = k; Object.assign(vals(), patch || {}); save(); buildTabs(); buildFields(); redraw(); } };
})();
