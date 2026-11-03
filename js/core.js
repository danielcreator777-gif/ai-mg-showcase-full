/* =====================================================================
   GOODTV MG 效果展示：核心引擎（GSAP 3.15 + PixiJS 8）
   - MG.add(def)      登記一個效果範例
   - Scene            每次播放的場景：stage 容器、paused timeline、tick 勾子
   - MG.h             共用繪圖 helper（文字、圓角框、漸層、圖片、WebP 循環…）
   所有動畫都由時間 t 決定（tl.time(t) + tick(t)），可逐格渲染成影片。
   ===================================================================== */
(() => {
  const MG = window.MG = { demos: [], cats: [], W: 1920, H: 1080 };

  /* ---------- 分類 ---------- */
  MG.cats = [
    { id: 'brand', name: '節目包裝', icon: '🎬', desc: '片頭、側標、轉場、段落標、倒數' },
    { id: 'people', name: '人物與資訊條', icon: '🪪', desc: '姓名標、來賓卡、跑馬燈、CTA' },
    { id: 'cards', name: '字卡與重點', icon: '🗂️', desc: '條列、金句、螢光筆、問答、流程' },
    { id: 'charts', name: '動態圖表', icon: '📊', desc: '數字、長條、圓餅、折線、時間軸' },
    { id: 'fx', name: '效果字・花字', icon: '💥', desc: '綜藝字、打字機、粒子字、霓虹' },
    { id: 'bible', name: '聖經與講台', icon: '📖', desc: '經文卡、跟讀、原文、家譜、路線' },
    { id: 'music', name: '音樂與敬拜', icon: '🎵', desc: '動態歌詞、雙語歌詞、頻譜' },
    { id: 'credits', name: '片尾', icon: '🎞️', desc: 'End Credits、下集預告、訂閱' },
    { id: 'ambient', name: '背景與氛圍', icon: '✨', desc: '粒子、Shader、光芒、水波' },
    { id: 'image', name: 'AI 生圖 × 動態', icon: '🖼️', desc: '去背 PNG、WebP 循環、逐格、綠幕去背' },
    { id: 'social', name: '社群直式 9:16', icon: '📱', desc: 'Hook 標題、留言卡、進度條' },
    { id: 'tech3d', name: '3D 與物理', icon: '🧊', desc: 'Three.js 立體場景、Matter.js 物理碰撞' },
  ];

  /* ---------- 預覽背景（AI 生成，依節目與主題分類；9:16 另有直式） ---------- */
  MG.bgs = {
    studio: { name: '攝影棚（藍）', src: 'assets/img/studio.jpg' },
    studio2: { name: '攝影棚（科技）', src: 'assets/img/studio2.jpg' },
    room: { name: '剪貼風房間', src: 'assets/img/room.jpg' },
    scene: { name: '節目情境圖', src: 'assets/img/scene.jpg' },
    bg_talk: { name: '談話節目（會客室）', src: 'assets/img/bg_talk.jpg' },
    bg_sanctuary: { name: '教堂（講道・經文）', src: 'assets/img/bg_sanctuary.jpg' },
    bg_goldhall: { name: '深色金色講堂', src: 'assets/img/bg_goldhall.jpg' },
    bg_home: { name: '溫馨客廳（家庭）', src: 'assets/img/bg_home.jpg' },
    bg_clinic: { name: '健康診所', src: 'assets/img/bg_clinic.jpg' },
    bg_tech: { name: 'AI 科技空間', src: 'assets/img/bg_tech.jpg' },
    bg_stage: { name: '敬拜舞台', src: 'assets/img/bg_stage.jpg' },
    bg_news: { name: '新聞專題棚', src: 'assets/img/bg_news.jpg' },
    bg_outdoor: { name: '戶外晨光（奔跑・詩篇）', src: 'assets/img/bg_outdoor.jpg' },
    bg_kids: { name: '兒童主日學教室', src: 'assets/img/bg_kids.jpg' },
    bg_library: { name: '書房（教學・聖經知識）', src: 'assets/img/bg_library.jpg' },
    bg_cafe: { name: '咖啡廳（真情分享）', src: 'assets/img/bg_cafe.jpg' },
    bg_v_sky: { name: '直式：晨光天空', src: 'assets/img/bg_v_sky.jpg' },
    bg_v_street: { name: '直式：街景散景', src: 'assets/img/bg_v_street.jpg' },
  };

  /* ---------- 節目風格（配色） ---------- */
  const N = s => parseInt(String(s).replace('#', ''), 16);
  /* 各節目配色的顏色名稱（主色＋副色＋強調色） */
  MG.colorNames = {
    goodtv: '寶藍＋天藍＋橘', kingdom: '寶藍＋亮藍＋淡天藍', abundant: '珊瑚紅＋深紅＋奶油黃', goal: '天藍＋淺藍＋白',
    winner: '近黑＋深灰藍＋金黃', blog: '杏黃＋焦橘＋磚紅', share: '橘黃＋橘紅＋深藍', gospel400: '深海藍＋湖水藍＋金黃',
    kouzhu: '深藍＋藍綠＋亮黃', renewal: '米白＋駝色＋草綠', bible365: '森林綠＋嫩綠＋淡黃', shorts: '酒紅＋深藍紫＋米黃',
    ai: '深靛藍＋紫＋螢光青', hymn: '朱紅＋橘＋金黃',
  };
  MG.themes = [{ key: 'goodtv', name: 'GOOD TV 預設', colors: '寶藍＋天藍＋橘', c1: 0x1450B8, c2: 0x2F86E8, acc: 0xFF8A2B, ink: 0xFFFFFF, dark: 0x14233F }];
  MG.loadThemes = async () => {
    try {
      const list = await (await fetch('assets/programs.json')).json();
      for (const p of list) {
        const c1 = N(p.bg[0]), c2 = N(p.bg[1]);
        const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
        MG.themes.push({
          key: p.key, name: (p.pre ? p.pre + ' ' : '') + p.name, colors: MG.colorNames[p.key] || '', c1, c2, acc: N(p.accent), ink: N(p.ink || 'FFFFFF'),
          dark: lum(c1) > 150 ? 0x2A2118 : 0x101828, em: 'EM_' + p.key, hosts: p.hosts,
        });
      }
    } catch (e) { console.warn('programs.json 讀取失敗', e); }
  };
  MG.fonts = [
    { key: 'line', name: 'LINE Seed TW（預設）', family: 'LINE Seed TW' },
    { key: 'jh', name: '微軟正黑體', family: 'Microsoft JhengHei' },
    { key: 'kai', name: '標楷體', family: 'DFKai-SB, BiauKai, KaiTi' },
    { key: 'ming', name: '新細明體', family: 'PMingLiU, MingLiU' },
  ];

  /* ---------- 登記 ---------- */
  MG.add = def => {
    def.dur = def.dur || 5; def.hold = def.hold ?? 1.2; def.ratio = def.ratio || '16:9';
    def.fields = def.fields || []; def.tags = def.tags || [];
    def.alpha = def.alpha ?? true; def.bg = def.bg || 'studio';
    MG.demos.push(def);
  };

  /* ---------- 固定種子亂數 ---------- */
  MG.rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  /* ---------- 方便 GSAP 補間的屬性 ---------- */
  const P = PIXI.Container.prototype;
  const def = (k, get, set) => Object.defineProperty(P, k, { get, set, configurable: true });
  def('sc', function () { return this.scale.x; }, function (v) { this.scale.set(v); });
  def('sx', function () { return this.scale.x; }, function (v) { this.scale.x = v; });
  def('sy', function () { return this.scale.y; }, function (v) { this.scale.y = v; });
  def('rot', function () { return this.rotation * 180 / Math.PI; }, function (v) { this.rotation = v * Math.PI / 180; });
  def('px', function () { return this.pivot.x; }, function (v) { this.pivot.x = v; });
  def('py', function () { return this.pivot.y; }, function (v) { this.pivot.y = v; });
  def('blur', function () { return this._bl ? this._bl.strength : 0; }, function (v) {
    if (!this._bl) { this._bl = new PIXI.BlurFilter({ strength: 0, quality: 3 }); this.filters = [...(this.filters || []), this._bl]; }
    this._bl.strength = v; this._bl.enabled = v > 0.05;
  });

  /* ---------- 資源快取 ---------- */
  const texCache = new Map(), animCache = new Map();
  MG.loadTex = async url => {
    if (!texCache.has(url)) texCache.set(url, PIXI.Assets.load(url));
    return texCache.get(url);
  };
  /* 解碼動態 WebP（每格轉成 Texture） */
  MG.loadAnim = async url => {
    if (animCache.has(url)) return animCache.get(url);
    const p = (async () => {
      const buf = await (await fetch(url)).arrayBuffer();
      const frames = [];
      if ('ImageDecoder' in window) {
        const dec = new ImageDecoder({ data: buf, type: 'image/webp' });
        await dec.tracks.ready;
        const n = dec.tracks.selectedTrack.frameCount;
        let dur = 0.05;
        for (let i = 0; i < n; i++) {
          const { image } = await dec.decode({ frameIndex: i });
          if (i === 0 && image.duration) dur = image.duration / 1e6;
          const bmp = await createImageBitmap(image); image.close();
          frames.push(PIXI.Texture.from(bmp));
        }
        return { frames, fps: 1 / dur };
      }
      const t = await PIXI.Assets.load(url); return { frames: [t], fps: 20 };
    })();
    animCache.set(url, p); return p;
  };

  /* =================================================================
     Scene：一次播放
     ================================================================= */
  class Scene {
    constructor(demo, f, theme, font) {
      this.demo = demo; this.f = f; this.t = theme; this.font = font;
      this.W = demo.ratio === '9:16' ? 1080 : 1920; this.H = demo.ratio === '9:16' ? 1920 : 1080;
      this.root = new PIXI.Container();
      this.tl = gsap.timeline({ paused: true });
      this.ticks = []; this.own = []; this.time = 0;
      this.h = makeHelpers(this);
    }
    async build() {
      const list = v => (typeof v === 'function' ? v(this.f) : v) || [];
      await Promise.all([...list(this.demo.assets).map(MG.loadTex), ...list(this.demo.anims).map(MG.loadAnim)]);
      await this.demo.build(this.root, this.f, this.t, this.tl, this.h);
      this.seek(0);
    }
    get dur() { return Math.max(this.demo.dur, this.tl.duration()); }
    seek(t) {
      this.time = t;
      this.tl.time(Math.min(t, this.tl.duration()), true);
      for (const fn of this.ticks) fn(t);
      hideZero(this.root);
    }
    destroy() {
      this.tl.kill();
      this.root.destroy({ children: true });
      for (const x of this.own) try { x.destroy(true); } catch { }
    }
  }
  MG.Scene = Scene;
  /* 縮放為 0 的物件（進場前）當格不繪製：零尺寸矩陣在逐格輸出時可能讓繪圖卡住 */
  function hideZero(c) {
    const z = Math.abs(c.scale.x) < 1e-4 || Math.abs(c.scale.y) < 1e-4;
    c.renderable = !z;
    if (!z && c.children) for (const k of c.children) hideZero(k);
  }

  /* =================================================================
     Helpers：demo.build(s, f, t, tl, h) 的第五個參數
     ================================================================= */
  function makeHelpers(sc) {
    const h = {
      W: sc.W, H: sc.H, cx: sc.W / 2, cy: sc.H / 2, theme: sc.t,
      font: sc.font.family,
      rnd: MG.rng(7),
      tick: fn => sc.ticks.push(fn),
      own: x => (sc.own.push(x), x),

      /* 文字：T('字', 80, {w:800, fill, stroke, sw, shadow, ls, wrap, lh, align, anchor:[.5,.5], font}) */
      T(str, size = 60, o = {}) {
        const style = {
          fontFamily: o.font || h.font, fontSize: size, fontWeight: String(o.w || 700), fill: o.fill ?? 0xFFFFFF,
          align: o.align || 'center', letterSpacing: o.ls || 0, lineHeight: size * (o.lh || 1.3),
          wordWrap: !!o.wrap, wordWrapWidth: o.wrap || 0, breakWords: true, padding: o.pad ?? Math.ceil(size * .25),
        };
        if (o.stroke !== undefined) style.stroke = { color: o.stroke, width: o.sw || size * .12, join: 'round' };
        if (o.shadow) style.dropShadow = { color: o.shadow === true ? 0x000000 : o.shadow, alpha: o.sa ?? .45, blur: o.sb ?? size * .08, distance: o.sd ?? size * .06, angle: Math.PI / 2 };
        if (o.italic) style.fontStyle = 'italic';
        const t = new PIXI.Text({ text: str, style, resolution: o.res || 1.5 });
        const a = o.anchor || [.5, .5]; t.anchor.set(a[0], a[1]);
        /* vc：依中文字實際筆畫垂直置中（LINE Seed 等字型的中文字在文字框裡偏上） */
        if ((o.vc ?? sc.demo.vc) && !String(str).includes('\n')) t.pivot.y = MG.inkOffset(style.fontFamily, style.fontWeight) * size;
        return t;
      },
      /* 逐字：回傳容器，children 為每個字（各自置中錨點），整排置中於 (0,0) */
      chars(str, size = 80, o = {}) {
        const c = new PIXI.Container(); let x = 0;
        const gap = o.gap ?? 0;
        const arr = [...str].map(ch => {
          const t = h.T(ch, size, o);
          const ww = ch === ' ' ? size * .35 : Math.max(size * .3, measure(ch, size, o));
          t.x = x + ww / 2; x += ww + gap; c.addChild(t); return t;
        });
        for (const t of arr) t.x -= (x - gap) / 2;
        c.items = arr; c.w = x - gap; return c;
      },
      /* 多行文字逐字：lines 以 \n 分行，回傳 {c, items(依閱讀順序)} */
      para(str, size = 70, o = {}) {
        const c = new PIXI.Container(); const items = [];
        const lines = str.split('\n'); const lh = size * (o.lh || 1.5);
        lines.forEach((ln, i) => {
          const row = h.chars(ln, size, o);
          row.y = (i - (lines.length - 1) / 2) * lh;
          if (o.align === 'left') row.x = row.w / 2;
          c.addChild(row); items.push(...row.items); row.items.forEach(t => t.line = i);
        });
        c.items = items; return c;
      },
      /* 圓角框：R(w,h,color,{r, a, stroke, sw, c:置中}) */
      R(w, hh, color = 0xFFFFFF, o = {}) {
        const g = new PIXI.Graphics();
        const x = o.c ? -w / 2 : 0, y = o.c ? -hh / 2 : 0;
        if (o.r) g.roundRect(x, y, w, hh, o.r); else g.rect(x, y, w, hh);
        if (color !== null) g.fill({ color, alpha: o.a ?? 1 });
        if (o.stroke !== undefined) g.stroke({ color: o.stroke, width: o.sw || 4, alignment: 1 });
        return g;
      },
      circle(r, color = 0xFFFFFF, o = {}) {
        const g = new PIXI.Graphics().circle(0, 0, r);
        if (color !== null) g.fill({ color, alpha: o.a ?? 1 });
        if (o.stroke !== undefined) g.stroke({ color: o.stroke, width: o.sw || 4 });
        return g;
      },
      /* Canvas 2D 畫成貼圖（漸層、光暈、陰影…） */
      canvas(w, hh, draw, res = 1) {
        const cv = document.createElement('canvas'); cv.width = w * res; cv.height = hh * res;
        const x = cv.getContext('2d'); x.scale(res, res); draw(x, w, hh);
        const tex = h.own(PIXI.Texture.from(cv));
        const s = new PIXI.Sprite(tex); s.scale.set(1 / res); return s;
      },
      /* 可每格重畫的 Canvas（給粒子、圖表等）：回傳 sprite，sprite.redraw(fn) */
      liveCanvas(w, hh) {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
        const ctx = cv.getContext('2d');
        const tex = h.own(PIXI.Texture.from(cv));
        const s = new PIXI.Sprite(tex);
        s.ctx = ctx; s.redraw = fn => { ctx.clearRect(0, 0, w, hh); fn(ctx, w, hh); tex.source.update(); };
        return s;
      },
      grad(w, hh, colors, o = {}) {
        return h.canvas(w, hh, (x) => {
          const g = o.radial ? x.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, Math.max(w, hh) / 2)
            : o.dir === 'v' ? x.createLinearGradient(0, 0, 0, hh) : x.createLinearGradient(0, 0, w, hh * (o.diag ? 1 : 0));
          colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), typeof c === 'number' ? css(c, o.alphas ? o.alphas[i] : 1) : c));
          x.fillStyle = g;
          if (o.r) { x.beginPath(); x.roundRect(0, 0, w, hh, o.r); x.fill(); } else x.fillRect(0, 0, w, hh);
        }, o.res || 1);
      },
      /* 柔光圓點（粒子、光暈用） */
      glow(r, color = 0xFFFFFF, a = 1) {
        return h.canvas(r * 2, r * 2, x => {
          const g = x.createRadialGradient(r, r, 0, r, r, r);
          g.addColorStop(0, css(color, a)); g.addColorStop(.35, css(color, a * .55)); g.addColorStop(1, css(color, 0));
          x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
        });
      },
      img(url, o = {}) {
        const s = new PIXI.Sprite(PIXI.Assets.get(url)); s.anchor.set(...(o.anchor || [.5, .5]));
        if (o.h) s.scale.set(o.h / s.texture.height); if (o.w) s.scale.set(o.w / s.texture.width);
        return s;
      },
      /* WebP 循環動畫（透明底角色等），依時間換格 */
      anim(url, o = {}) {
        const box = new PIXI.Container();
        const p = MG._animNow(url);
        const s = new PIXI.Sprite(p.frames[0]); s.anchor.set(...(o.anchor || [.5, 1]));
        if (o.h) s.scale.set(o.h / s.texture.height);
        box.addChild(s); box.sprite = s;
        const fps = o.fps || p.fps, off = o.offset || 0;
        h.tick(t => { s.texture = p.frames[Math.floor((t + off) * fps) % p.frames.length]; });
        return box;
      },
      /* 把容器拍成一張圖（Sprite），可當「文字形狀」的 Alpha 遮罩：shine.mask = h.snap(word) */
      snap(c, parent) {
        const b = c.getLocalBounds();
        const tex = h.own(MG.app.renderer.generateTexture({ target: c, resolution: 1 }));
        const s = new PIXI.Sprite(tex); s.x = c.x + b.x * c.scale.x; s.y = c.y + b.y * c.scale.y;
        if (parent) parent.addChild(s); return s;
      },
      /* 遮罩：回傳 Graphics，已設為 target.mask */
      mask(target, x, y, w, hh, o = {}) {
        const m = h.R(w, hh, 0xFFFFFF, o); m.x = x; m.y = y;
        (o.parent || target.parent || target).addChild(m); target.mask = m; return m;
      },
      /* 自訂濾鏡（GLSL ES 3.0 片段著色器） */
      filter(frag, uniforms = {}) {
        const res = {};
        for (const [k, v] of Object.entries(uniforms)) res[k] = { value: v, type: Array.isArray(v) ? `vec${v.length}<f32>` : 'f32' };
        return new PIXI.Filter({ glProgram: PIXI.GlProgram.from({ vertex: VERT, fragment: frag, name: 'mg-filter' }), resources: { u: res } });
      },
      /* 線條逐步畫出：pts=[[x,y],...]，回傳 Graphics 與 progress 屬性（0→1） */
      path(pts, o = {}) {
        const g = new PIXI.Graphics(); g.progress = 0;
        const segs = []; let total = 0;
        for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
        const draw = () => {
          g.clear(); if (g.progress <= 0) return;
          let left = total * g.progress; g.moveTo(...pts[0]);
          for (let i = 1; i < pts.length && left > 0; i++) {
            const k = Math.min(1, left / segs[i - 1]);
            g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k); left -= segs[i - 1];
          }
          g.stroke({ width: o.w || 6, color: o.color ?? 0xFFFFFF, cap: 'round', join: 'round', alpha: o.a ?? 1 });
        };
        h.tick(draw); return g;
      },
      hex: c => '#' + c.toString(16).padStart(6, '0'),
      css,
      mix(a, b, k) {
        const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * k, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * k, bl = (a & 255) + ((b & 255) - (a & 255)) * k;
        return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
      },
      lines: str => String(str || '').split('\n').map(s => s.trim()).filter(Boolean),
      /* 「標籤:數值」多行 → [{label, value}] */
      pairs: str => h.lines(str).map(l => { const m = l.split(/[:：,，]/); return { label: m[0].trim(), value: parseFloat(m[1]) || 0 }; }),
      sfx: () => { },
    };
    const mctx = document.createElement('canvas').getContext('2d');
    function measure(ch, size, o) { mctx.font = `${o.w || 700} ${size}px ${o.font || h.font}`; return mctx.measureText(ch).width + (o.ls || 0); }
    return h;
  }
  /* 量「國」字筆畫中心相對文字框中心的偏移（字級的比例），每種字型字重只量一次 */
  const inkCache = new Map();
  MG.inkOffset = (family, weight) => {
    const key = family + '|' + weight;
    if (inkCache.has(key)) return inkCache.get(key);
    let off = 0;
    try {
      const t = new PIXI.Text({ text: '國', style: { fontFamily: family, fontSize: 100, fontWeight: weight, lineHeight: 130, padding: 25 }, resolution: 1 });
      const cv = MG.app.renderer.extract.canvas(t), x = cv.getContext('2d'), w = cv.width, hh = cv.height;
      const d = x.getImageData(0, 0, w, hh).data; let top = -1, bot = -1;
      for (let y = 0; y < hh; y++) { let ink = false; for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 40) { ink = true; break; } if (ink) { if (top < 0) top = y; bot = y; } }
      if (top >= 0) off = ((top + bot) / 2 - hh / 2) / 100;
      t.destroy(true);
    } catch (e) { console.warn('inkOffset', e); }
    inkCache.set(key, off); return off;
  };
  const css = (c, a = 1) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`;
  MG.css = css;
  const _animReady = new Map();
  MG._animNow = url => { const v = _animReady.get(url); if (!v) throw new Error('動畫未預載：' + url + '（請寫在 demo.anims）'); return v; };
  const _la = MG.loadAnim;
  MG.loadAnim = async url => { const v = await _la(url); _animReady.set(url, v); return v; };

  const VERT = `in vec2 aPosition;
out vec2 vTextureCoord;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
vec4 filterVertexPosition(void){
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0);
}
vec2 filterTextureCoord(void){ return aPosition * (uOutputFrame.zw * uInputSize.zw); }
void main(void){ gl_Position = filterVertexPosition(); vTextureCoord = filterTextureCoord(); }`;
  MG.VERT = VERT;

  /* =================================================================
     Player：一個 Pixi App，負責播放、拖曳時間軸、截圖、錄影、縮圖
     ================================================================= */
  MG.initApp = async () => {
    const app = new PIXI.Application();
    await app.init({ width: 1920, height: 1080, backgroundAlpha: 0, antialias: true, preference: 'webgl', preserveDrawingBuffer: true, autoStart: true,
      /* 逐格輸出很慢，預設的資源回收（60 秒沒畫到就清掉）會讓長片後段先建好的圖形破圖 → 關掉 */
      renderableGCActive: false, textureGCActive: false });
    MG.app = app; return app;
  };
  MG.makeScene = async (demo, f, theme, font) => {
    const sc = new Scene(demo, f, theme, font);
    if (MG.app.renderer.width !== sc.W || MG.app.renderer.height !== sc.H) MG.app.renderer.resize(sc.W, sc.H);
    await sc.build(); return sc;
  };
  MG.defaults = demo => Object.fromEntries(demo.fields.map(x => [x.k, x.v]));

  /* =================================================================
     可複製提示詞
     ================================================================= */
  MG.promptFor = (demo, f, theme, font) => {
    const W = demo.ratio === '9:16' ? 1080 : 1920, H = demo.ratio === '9:16' ? 1920 : 1080;
    const hx = c => '#' + c.toString(16).padStart(6, '0').toUpperCase();
    const content = demo.fields.map(x => {
      const v = f[x.k];
      if (x.type === 'select') return `- ${x.label}：${v}`;
      return String(v).includes('\n') ? `- ${x.label}：\n${String(v).split('\n').map(s => '    ' + s).join('\n')}` : `- ${x.label}：${v}`;
    }).join('\n') || '- （無文字內容）';
    return `請用 GSAP 3.15 + PixiJS 8 製作一段電視節目 MG 動畫：「${demo.title}」。

【用途】${demo.use || demo.sub}
【畫面規格】${W}×${H}，29.97 fps，長度約 ${demo.dur} 秒；${demo.alpha ? '背景透明，之後要疊在節目畫面上，需輸出含 Alpha 的影片。' : '滿版不透明畫面。'}
【內容】
${content}
【配色】主色 ${hx(theme.c1)}、副色 ${hx(theme.c2)}、強調色 ${hx(theme.acc)}、文字色 ${hx(theme.ink)}（${theme.name} 風格：${theme.colors || ''}）
【字型】${font.name.replace('（預設）', '')}，中文字距略寬、行距 1.4 倍。

【動態設計】
${demo.prompt.trim()}

【技術要求】
1. 所有動畫放在同一條 gsap.timeline({ paused: true })，用 tl.time(t) 逐格控制，方便無頭瀏覽器逐格渲染成影片。
2. 粒子、Shader、循環動畫一律以時間 t 計算，亂數用固定種子，確保每次渲染結果相同。
3. 可修改的文字與數字集中在程式最上方的設定物件，改字只要改一行。
4. 重要文字放在畫面四周 5% 的安全框內；文字用 PIXI.Text，字級不小於 36px，確保電視上看得清楚。
5. 交付：可直接開啟預覽的 HTML，並提供 window.frame(t) 回傳該時間點 PNG，用來逐格輸出 PNG 序列，再以 ffmpeg 轉成 ${demo.alpha ? 'ProRes 4444 透明 MOV' : 'H.264 MP4'}。${demo.imagePrompt ? `

【需要的圖片素材】
先用下列提示詞生成素材（Codex CLI 或 GPT Image），再用 Python 做綠幕去背、依連通區域切出每個物件，存成透明 PNG：
${demo.imagePrompt.trim()}` : ''}`;
  };
})();
