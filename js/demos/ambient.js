/* ===== 背景與氛圍 ===== */
(() => {
  const TAU = Math.PI * 2;
  const lum = c => ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11);
  const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
  const mod = (a, b) => ((a % b) + b) % b;
  /* PIXI 8 文字 padding 會讓字形往左上偏移，預設 pad:0 */
  const fixT = h => { if (h._fixT) return; const T0 = h.T; h.T = (str, size, o = {}) => T0(str, size, { pad: 0, ...o }); h._fixT = 1; };
  /* 選填的中央標題（欄位留空就不顯示） */
  const caption = (s, f, tl, h, at = .6) => {
    if (!f.title || !String(f.title).trim()) return;
    const tx = h.T(f.title, 96, { w: 800, fill: 0xFFFFFF, ls: 8 }); tx.x = h.cx; tx.y = h.cy;
    const sh = h.glow(Math.min(900, tx.width * .7 + 200), 0x000000, .45); sh.anchor.set(.5); sh.x = h.cx; sh.y = h.cy; sh.sy = .45; s.addChild(sh, tx);
    tl.fromTo(sh, { alpha: 0 }, { alpha: 1, duration: 1.2 }, at);
    const k = tx.width > 1600 ? 1600 / tx.width : 1; tx.sc = k;
    tl.fromTo(tx, { alpha: 0, blur: 12, sc: k * 1.06 }, { alpha: 1, blur: 0, sc: k, duration: 1.2, ease: 'power2.out' }, at);
  };
  /* 柔邊圓貼圖（白色，用 tint 上色） */
  const softTex = (h, size = 256, stops = [[0, 1], [.4, .6], [.7, .22], [1, 0]]) => h.canvas(size, size, (x) => {
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, size, size);
  }).texture;

  /* 9. 粒子 */
  MG.add({
    id: 'particles', cat: 'ambient', title: '粒子氛圍', sub: '雪花／光塵／花瓣三種粒子，數百顆依時間計算，可無縫循環。',
    use: '節目背景、季節特輯（聖誕雪花、春季花瓣）、敬拜與見證的氛圍畫面。', fit: '聖誕特輯、敬拜節目、見證節目', dur: 10, hold: 0, alpha: false, bg: 'black', theme: 'goodtv',
    tags: ['依 t 計算粒子', '無縫循環', 'Graphics 花瓣', '景深'],
    fields: [
      { k: 'kind', label: '粒子種類', v: '雪花', type: 'select', options: ['雪花', '光塵', '花瓣'] },
      { k: 'count', label: '數量', v: 320, type: 'num' },
      { k: 'title', label: '中央標題（可留空）', v: '' },
    ],
    prompt: `1. 滿版背景：主色加黑的直向漸層（上亮下暗），畫面中央一團淡淡的柔光。
2. 粒子依「景深 z（0–1）」決定大小、速度、透明度：遠的小、慢、淡；近的大、快、清楚。
3. 雪花：白色柔邊圓點，垂直落下（每 10 秒落下 1–3 個畫面高度），左右以正弦小幅擺動。
4. 光塵：強調色與白色小光點，用加亮（add）混合，在原地繞小橢圓漂浮，亮度以 2–5 倍頻率閃爍。
5. 花瓣：用 Graphics 貝茲曲線畫一片花瓣，粉色系隨機上色；斜向飄落、旋轉，並用 scaleX＝cos 做翻面效果。
6. 所有位置、旋轉、閃爍的週期都是 10 秒的整數分之一，第 0 秒與第 10 秒畫面完全相同，可無限循環。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 10, P = TAU / D, kind = f.kind || '雪花', N = Math.max(30, Math.min(900, Math.round(+f.count || 320)));
      const rnd = MG.rng(29);
      const petal = kind === '花瓣', dust = kind === '光塵';
      const top = petal ? h.mix(t.c2, 0xFFFFFF, .1) : h.mix(t.c1, 0, dust ? .55 : .35), bot = h.mix(t.c1, 0, dust ? .92 : .85);
      s.addChild(h.grad(h.W, h.H, [top, bot], { dir: 'v' }));
      const hz = h.glow(700, dust ? t.acc : 0xFFFFFF, dust ? .22 : .14); hz.anchor.set(.5); hz.x = h.cx; hz.y = h.cy * .8; hz.sy = .55; s.addChild(hz);
      let tex;
      if (petal) {
        const g = new PIXI.Graphics();
        g.moveTo(0, -30).bezierCurveTo(22, -26, 26, 8, 0, 30).bezierCurveTo(-26, 8, -22, -26, 0, -30).fill(0xFFFFFF);
        g.moveTo(-6, -30).lineTo(0, -22).lineTo(6, -30).fill(0xF4E0E6);
        g.moveTo(0, -18).lineTo(0, 22).stroke({ width: 2, color: 0xE8C7D2, alpha: .8 });
        tex = h.own(MG.app.renderer.generateTexture({ target: g, resolution: 2 })); g.destroy();
      } else tex = softTex(h, 64, dust ? [[0, 1], [.25, .7], [.6, .15], [1, 0]] : [[0, 1], [.45, .85], [.75, .25], [1, 0]]);
      const cols = petal ? [0xFFC1D3, 0xF7A8C0, 0xFFE0EA, 0xF39AB5, 0xFFFFFF] : dust ? [t.acc, h.mix(t.acc, 0xFFFFFF, .5), 0xFFFFFF, h.mix(t.c2, 0xFFFFFF, .5)] : [0xFFFFFF];
      const layer = new PIXI.Container(); s.addChild(layer);
      const Ht = h.H + 120, Wt = h.W + 160;
      const ps = [];
      for (let i = 0; i < N; i++) {
        const z = Math.pow(rnd(), 1.6), sp = new PIXI.Sprite(tex); sp.anchor.set(.5);
        sp.tint = cols[Math.floor(rnd() * cols.length)];
        if (dust) sp.blendMode = 'add';
        const p = {
          sp, z, x0: rnd() * Wt, y0: rnd() * Ht, ph: rnd() * TAU, ph2: rnd() * TAU,
          ky: 1 + Math.floor(z * 2.99), m: 1 + Math.floor(rnd() * 2), n: 1 + Math.floor(rnd() * 2), q: 2 + Math.floor(rnd() * 4),
          A: (20 + rnd() * 50) * (.5 + z), B: 30 + rnd() * 110, rr: (rnd() < .5 ? -1 : 1) * (1 + Math.floor(rnd() * 2)),
          size: petal ? (.35 + z * .75) : dust ? (3 + z * 12) / 14 : (4 + z * 16) / 18,
          a: dust ? .35 + z * .65 : petal ? .75 + z * .25 : .35 + z * .6,
        };
        sp.alpha = p.a; layer.addChild(sp); ps.push(p);
      }
      ps.sort((a, b) => a.z - b.z).forEach(p => layer.addChild(p.sp));
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => {
        for (const p of ps) {
          const sp = p.sp;
          if (dust) {
            sp.x = p.x0 - 80 + Math.sin(P * p.m * tt + p.ph) * p.A * 2;
            sp.y = p.y0 - 60 + Math.cos(P * p.n * tt + p.ph2) * p.B;
            sp.alpha = p.a * (.35 + .65 * (.5 + .5 * Math.sin(P * p.q * tt + p.ph)));
            sp.scale.set(p.size);
          } else if (petal) {
            sp.y = mod(p.y0 + Ht * p.ky * tt / D, Ht) - 60;
            sp.x = mod(p.x0 + Wt * tt / D, Wt) - 80 + Math.sin(P * p.m * tt + p.ph) * p.A;
            sp.rotation = p.ph + P * p.rr * tt;
            sp.scale.set(p.size * Math.cos(P * p.q * tt + p.ph2), p.size);
          } else {
            sp.y = mod(p.y0 + Ht * p.ky * tt / D, Ht) - 60;
            sp.x = p.x0 - 80 + Math.sin(P * p.m * tt + p.ph) * p.A;
            sp.scale.set(p.size);
          }
        }
      });
    },
    thumbT: 3,
  });

  /* 10. 散景光斑 */
  MG.add({
    id: 'bokeh', cat: 'ambient', title: '散景光斑', sub: '大小不一的鏡頭散景光圓緩慢漂移、明暗閃爍，前後景模糊不同。',
    use: '溫馨訪談、見證、音樂節目的背景；字卡底圖。', fit: '見證節目、敬拜音樂、節慶特輯', dur: 12, hold: 0, alpha: false, bg: 'black', theme: 'hymn',
    tags: ['add 混合', '景深模糊', '無縫循環'],
    fields: [{ k: 'count', label: '光斑數量', v: 70, type: 'num' }, { k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 滿版深色背景（主色加黑的放射漸層）。
2. 光斑貼圖：白色圓，中心半透明、邊緣一圈較亮的光環、最外緣柔化（像相機散景），用 tint 上色（主色、副色、強調色、淡化的強調色）。
3. 分兩層：遠景大光斑（直徑 160–380px，透明度 0.12–0.3）改用邊緣更柔的貼圖模擬失焦（不用 BlurFilter，省效能）；近景小光斑（40–150px，0.25–0.6）。全部用加亮（add）混合。
4. 每顆光斑沿橢圓軌道緩慢漂移（12 秒一圈），亮度以 1–3 倍頻率正弦閃爍、大小輕微呼吸，12 秒無縫循環。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 12, P = TAU / D, N = Math.max(10, Math.min(200, Math.round(+f.count || 70))), rnd = MG.rng(41);
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .55), h.mix(t.dark, 0, .6)], { radial: true }));
      const tex = softTex(h, 256, [[0, .45], [.7, .55], [.88, .9], [.95, .5], [1, 0]]);
      const texFar = softTex(h, 128, [[0, .5], [.55, .55], [.8, .6], [1, 0]]);
      const cols = [h.mix(t.c1, 0xFFFFFF, .25), h.mix(t.c2, 0xFFFFFF, .2), t.acc, h.mix(t.acc, 0xFFFFFF, .5)];
      const far = new PIXI.Container(), near = new PIXI.Container(); s.addChild(far, near);
      const bs = [];
      for (let i = 0; i < N; i++) {
        const isFar = i < N * .45, sp = new PIXI.Sprite(isFar ? texFar : tex); sp.anchor.set(.5); sp.blendMode = 'add';
        sp.tint = cols[Math.floor(rnd() * cols.length)];
        const d = isFar ? 160 + rnd() * 220 : 40 + rnd() * 110;
        const b = { sp, x0: rnd() * h.W, y0: rnd() * h.H, ax: 40 + rnd() * 160, ay: 30 + rnd() * 90, ph: rnd() * TAU, ph2: rnd() * TAU, m: rnd() < .5 ? 1 : -1, q: 1 + Math.floor(rnd() * 3), sc: d / (isFar ? 128 : 256), a: isFar ? .12 + rnd() * .18 : .25 + rnd() * .35 };
        (isFar ? far : near).addChild(sp); bs.push(b);
      }
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => {
        for (const b of bs) {
          b.sp.x = b.x0 + Math.cos(P * b.m * tt + b.ph) * b.ax;
          b.sp.y = b.y0 + Math.sin(P * b.m * tt + b.ph) * b.ay;
          b.sp.alpha = b.a * (.55 + .45 * Math.sin(P * b.q * tt + b.ph2));
          b.sp.scale.set(b.sc * (1 + .06 * Math.sin(P * tt + b.ph2)));
        }
      });
    },
    thumbT: 4,
  });

  /* 11. 極光 Shader */
  const AURORA = `in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform float uPhase;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uAcc;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
void main(){
  vec2 uv = vTextureCoord * uInputSize.xy / uOutputFrame.zw;
  float x = uv.x * 1.7778;
  float y = 1.0 - uv.y;
  vec2 cyc = vec2(cos(uPhase), sin(uPhase));
  vec3 col = mix(uC1 * 0.10 + vec3(0.01, 0.015, 0.03), uC1 * 0.32 + vec3(0.02, 0.03, 0.05), pow(1.0 - y, 2.2));
  vec2 cell = floor(uv * vec2(220.0, 124.0));
  float hs = hash(cell);
  if (hs > 0.982) {
    vec2 sp = vec2(hash(cell + 3.1), hash(cell + 7.7));
    float d = length(fract(uv * vec2(220.0, 124.0)) - sp);
    float tw = 0.55 + 0.45 * sin(uPhase * 2.0 + hs * 60.0);
    col += vec3(smoothstep(0.22, 0.0, d)) * tw * smoothstep(0.15, 0.5, y);
  }
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float base = 0.38 + 0.1 * fi;
    float wave = fbm(vec2(x * 0.55 + fi * 3.1, fi * 7.0) + cyc * (0.55 + 0.15 * fi)) - 0.5;
    float c = base + wave * 0.42 + 0.05 * sin(x * 2.3 + fi * 2.0 + uPhase);
    float d = y - c;
    float curtain = d > 0.0 ? exp(-d * (4.5 + fi * 1.5)) : exp(-d * d * 260.0);
    float streak = fbm(vec2(x * 16.0 + fi * 5.0, fi * 3.0) + cyc * 0.9 + vec2(wave * 4.0, 0.0));
    streak = smoothstep(0.2, 0.9, streak);
    float inten = curtain * (0.4 + 0.85 * streak);
    vec3 cc = mix(uAcc, uC2, clamp(d * 3.5, 0.0, 1.0));
    cc = mix(cc, uC1 + 0.15, clamp(d * 2.2 - 0.35, 0.0, 1.0));
    glow += cc * inten * (0.75 - 0.15 * fi);
  }
  col += glow * 1.15;
  finalColor = vec4(col, 1.0);
}`;
  MG.add({
    id: 'aurora', cat: 'ambient', title: '極光 Shader', sub: '自訂 GLSL：雜訊流動的極光簾幕＋星空，顏色取自節目配色，無縫循環。',
    use: '敬拜、禱告、特會的夜空背景；節目片頭底圖。', fit: '敬拜節目、禱告會、特會直播', dur: 12, hold: 0, alpha: false, bg: 'black', theme: 'ai',
    tags: ['自訂 GLSL 濾鏡', 'fbm 雜訊', '無縫循環', '星空'],
    fields: [{ k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 用 PIXI.Filter 自訂片段著色器（GLSL ES 3.0），套在滿版矩形上；filter 解析度 0.5 以節省效能。
2. 背景：主色極暗的直向漸層（地平線稍亮），用 hash 隨機撒星點，星點亮度以 sin 閃爍。
3. 極光：3 層簾幕，每層的「底邊高度」由 fbm 雜訊（4 個 octave）沿 x 方向起伏；底邊以下急速消失，往上以指數慢慢淡出；再乘上高頻 fbm 形成直條紋。
4. 顏色：底邊用強調色，往上漸變到副色，最上方帶主色；以加法疊在夜空上。
5. 時間：uPhase = 2π × t / 12，雜訊取樣點沿圓周移動（cos、sin），所以 12 秒後回到原點，無縫循環。
6. 畫面下方疊一層近黑色山脈剪影（兩層，前深後淺）。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 12;
      const base = new PIXI.Graphics().rect(0, 0, h.W, h.H).fill(0x000000); s.addChild(base);
      const lift = c => rgb(lum(c) < 60 ? h.mix(c, 0xFFFFFF, .35) : c);
      const fl = h.filter(AURORA, { uPhase: 0, uC1: lift(t.c1), uC2: lift(t.c2), uAcc: lift(t.acc) });
      fl.resolution = .5;
      base.filters = [fl]; base.filterArea = new PIXI.Rectangle(0, 0, h.W, h.H);
      const mts = new PIXI.Graphics();
      const ridge = (yb, amp, seed, color, alpha) => {
        const r = MG.rng(seed), pts = [0, h.H]; const k1 = r() * 6, k2 = r() * 6;
        for (let x = 0; x <= h.W; x += 40) pts.push(x, yb - amp * (Math.sin(x / 260 + k1) * .6 + Math.sin(x / 97 + k2) * .25 + Math.sin(x / 41) * .08));
        pts.push(h.W, h.H); mts.poly(pts).fill({ color, alpha });
      };
      ridge(930, 90, 5, h.mix(t.c1, 0, .82), 1); ridge(1000, 60, 9, 0x05060A, 1);
      s.addChild(mts);
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => { fl.resources.u.uniforms.uPhase = mod(tt, D) / D * TAU; });
    },
    thumbT: 4,
  });

  /* 12. 光束 */
  MG.add({
    id: 'god-rays', cat: 'ambient', title: '天光光束', sub: '從左上方斜射而下的體積光，光束緩慢擺動，塵埃在光裡閃爍。',
    use: '見證、禱告、講台信息的神聖感背景；片頭與轉場底圖。', fit: '講台信息、見證節目、禱告節目', dur: 12, hold: 0, alpha: false, bg: 'black', theme: 'gospel400',
    tags: ['add 混合', '漸層光柱', '塵埃粒子', '無縫循環'],
    fields: [{ k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 滿版背景：主色加黑的直向漸層（上方稍亮），左上角一團強調色柔光（光源）。
2. 9 道光柱：同一張貼圖（水平方向中間亮兩側透明 × 垂直方向上亮下淡），寬 80–300px、長 1700px，從畫面左上外側往右下斜射（約 25–35 度），加亮（add）混合，顏色為淡化的強調色，透明度 0.1–0.28。
3. 每道光柱以不同頻率左右擺動 ±1.6 度、亮度起伏（週期為 12 秒的整數分之一）。
4. 160 顆塵埃小光點沿小橢圓漂浮，位在光柱內的會變亮（依與光柱中線的距離計算高斯亮度），光柱外幾乎看不見。
5. 12 秒無縫循環。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 12, P = TAU / D, rnd = MG.rng(53);
      const light = h.mix(t.acc, 0xFFFFFF, .35);
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .45), h.mix(t.c1, 0, .9)], { dir: 'v' }));
      const src = h.glow(700, light, .5); src.anchor.set(.5); src.x = 200; src.y = -80; src.blendMode = 'add'; s.addChild(src);
      const rt = h.canvas(256, 1024, (x, w, hh) => {
        const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, w, hh); x.globalCompositeOperation = 'destination-in';
        const v = x.createLinearGradient(0, 0, 0, hh); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.55, 'rgba(0,0,0,.45)'); v.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = v; x.fillRect(0, 0, w, hh);
      }).texture;
      const rays = [];
      for (let i = 0; i < 9; i++) {
        const sp = new PIXI.Sprite(rt); sp.anchor.set(.5, 0); sp.blendMode = 'add'; sp.tint = light;
        const w = 90 + rnd() * 240, ox = -220 + i * 150 + rnd() * 60, oy = -160;
        const r = { sp, w, ox, oy, base: -(24 + i * 1.4 + rnd() * 3), a0: .14 + rnd() * .2, m: 1 + Math.floor(rnd() * 2), n: 1 + Math.floor(rnd() * 3), ph: rnd() * TAU, ph2: rnd() * TAU };
        sp.x = ox; sp.y = oy; sp.scale.set(w / 256, 1800 / 1024); s.addChild(sp); rays.push(r);
      }
      const dt = softTex(h, 32, [[0, 1], [.3, .8], [1, 0]]);
      const dust = [];
      for (let i = 0; i < 160; i++) {
        const sp = new PIXI.Sprite(dt); sp.anchor.set(.5); sp.blendMode = 'add'; sp.tint = 0xFFFFFF; s.addChild(sp);
        dust.push({ sp, x0: rnd() * h.W * .9, y0: rnd() * h.H, ax: 20 + rnd() * 70, ay: 15 + rnd() * 50, m: 1 + Math.floor(rnd() * 2), ph: rnd() * TAU, q: 2 + Math.floor(rnd() * 4), sc: (2 + rnd() * 5) / 10, a: .6 + rnd() * .4 });
      }
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => {
        for (const r of rays) {
          r.ang = (r.base + 1.6 * Math.sin(P * r.m * tt + r.ph)) * Math.PI / 180;
          r.sp.rotation = r.ang; r.sp.alpha = r.a0 * (.65 + .35 * Math.sin(P * r.n * tt + r.ph2));
          r.dx = -Math.sin(r.ang); r.dy = Math.cos(r.ang);
        }
        for (const d of dust) {
          const x = d.x0 + Math.sin(P * d.m * tt + d.ph) * d.ax, y = d.y0 + Math.cos(P * d.m * tt + d.ph) * d.ay;
          d.sp.x = x; d.sp.y = y;
          let b = 0;
          for (const r of rays) {
            const vx = x - r.ox, vy = y - r.oy, along = vx * r.dx + vy * r.dy;
            if (along < 0 || along > 1800) continue;
            const perp = Math.abs(vx * r.dy - vy * r.dx) / (r.w * .32);
            b = Math.max(b, Math.exp(-perp * perp) * (1 - along / 2100) * r.sp.alpha / .28);
          }
          d.sp.alpha = Math.min(1, .06 + b * 1.1) * d.a * (.6 + .4 * Math.sin(P * d.q * tt + d.ph));
          d.sp.scale.set(d.sc);
        }
      });
    },
    thumbT: 4,
  });

  /* 13. 水波扭曲 */
  MG.add({
    id: 'water-ripple', cat: 'ambient', title: '水波扭曲', sub: '置換濾鏡（DisplacementFilter）讓畫面像隔著水面般晃動，可無縫循環。',
    use: '回憶片段、夢境、轉場；把攝影棚或照片做出水面倒影感。', fit: '見證節目回憶段落、戲劇節目', dur: 8, hold: 0, alpha: false, bg: 'black', theme: 'goodtv',
    assets: ['assets/img/studio.jpg'],
    tags: ['DisplacementFilter', '可平鋪雜訊貼圖', '無縫循環'],
    fields: [{ k: 'strength', label: '波動強度', v: 34, type: 'num' }, { k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 底圖：攝影棚照片鋪滿畫面（放大 1.06 倍避免邊緣露出）。
2. 置換貼圖：用 Canvas 2D 畫一張 256×256 可無縫平鋪的「水波」圖——R、G 通道各由 2–3 組整數頻率的正弦波相加（例如 sin(2π(3x+2y)/256)），再加一圈同心圓波紋；texture.source.addressMode = 'repeat'。
3. 用這張貼圖的 Sprite（放大 3 倍）建立 PIXI.DisplacementFilter，強度約 34，套在底圖上。
4. 置換 Sprite 依時間平移：8 秒內 x 移動 1 個貼圖寬、y 移動 2 個貼圖高，所以第 8 秒與第 0 秒完全相同，無縫循環。
5. 疊一層由上而下的淡藍色透明漸層與暗角，加強水面感。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 8, S = 256, SC = 3;
      const tile = h.canvas(S, S, (x) => {
        const im = x.createImageData(S, S);
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
          const u = i / S * TAU, v = j / S * TAU;
          const ring = Math.sin(Math.hypot(Math.sin(u / 2), Math.sin(v / 2)) * 14);
          const r = .45 * Math.sin(3 * u + 2 * v) + .3 * Math.sin(-2 * u + 5 * v + 1.3) + .25 * ring;
          const g = .45 * Math.sin(2 * u - 3 * v + .7) + .3 * Math.sin(5 * u + v + 2.1) + .25 * ring;
          const k = (j * S + i) * 4; im.data[k] = 128 + r * 120; im.data[k + 1] = 128 + g * 120; im.data[k + 2] = 128; im.data[k + 3] = 255;
        }
        x.putImageData(im, 0, 0);
      });
      tile.texture.source.addressMode = 'repeat'; tile.scale.set(SC); s.addChild(tile);
      const pic = new PIXI.Container(); s.addChild(pic);
      /* 底圖先轉畫到 Canvas（swiftshader 下 ImageBitmap 貼圖與其他貼圖同批次會卡住） */
      const src = PIXI.Assets.get('assets/img/studio.jpg').source.resource;
      const img = h.canvas(h.W, h.H, (x, w, hh) => { const k = Math.max(w / src.width, hh / src.height); x.drawImage(src, (w - src.width * k) / 2, (hh - src.height * k) / 2, src.width * k, src.height * k); });
      img.anchor.set(.5); img.x = h.cx; img.y = h.cy; img.scale.set(1.06); pic.addChild(img);
      const df = new PIXI.DisplacementFilter({ sprite: tile, scale: +f.strength || 34 });
      pic.filters = [df]; pic.filterArea = new PIXI.Rectangle(0, 0, h.W, h.H);
      /* 水色漸層＋暗角合成一張貼圖 */
      s.addChild(h.canvas(h.W, h.H, (x, w, hh) => {
        const l = x.createLinearGradient(0, 0, 0, hh); l.addColorStop(0, h.css(h.mix(t.c2, 0xFFFFFF, .3), .18)); l.addColorStop(.5, h.css(t.c1, .05)); l.addColorStop(1, h.css(h.mix(t.c1, 0, .6), .35));
        x.fillStyle = l; x.fillRect(0, 0, w, hh);
        const g = x.createRadialGradient(w / 2, hh / 2, hh * .35, w / 2, hh / 2, w * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, hh);
      }));
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => { const k = mod(tt, D) / D; tile.x = -k * S * SC; tile.y = -k * S * SC * 2; });
    },
    thumbT: 3,
  });

  /* 14. 流動漸層 */
  MG.add({
    id: 'gradient-flow', cat: 'ambient', title: '流動漸層背景', sub: '數個大柔光色塊緩慢移動、互相融合，像手機桌布的流動漸層。',
    use: '字卡、金句、片頭的底圖；任何需要「有動但不搶戲」的背景。', fit: '所有節目（依節目配色自動換色）', dur: 14, hold: 0, alpha: false, bg: 'black', theme: 'ai',
    tags: ['liveCanvas 低解析度', 'Lissajous 軌跡', '無縫循環'],
    fields: [{ k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 底色：主色與深色的混色。
2. 7 個超大柔光圓（直徑 1100–1700px，中心不透明、往外平滑淡出），顏色依序取主色、副色、強調色與它們的混色，透明度 0.7–0.95；為了效能，每格把色塊畫在 1/4 解析度的 Canvas 2D 上（放射漸層），再放大 4 倍鋪滿畫面。
3. 每個色塊沿 Lissajous 曲線移動（x、y 頻率為 1 或 2 圈／14 秒，振幅 250–500px），彼此重疊時自然混色，同時緩慢縮放 ±8%。
4. 最上層疊一層極淡的雜訊顆粒（透明度 4%）避免色帶。
5. 所有週期為 14 秒的整數分之一，無縫循環。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 14, P = TAU / D, rnd = MG.rng(61);
      /* 色塊畫在 1/4 解析度的 Canvas 上再放大（柔光本來就模糊，放大看不出差別，效能好很多） */
      const Q = 4, lc = h.liveCanvas(h.W / Q, h.H / Q); lc.scale.set(Q); s.addChild(lc);
      const cols = [t.c1, t.c2, t.acc, h.mix(t.c2, 0xFFFFFF, .3), h.mix(t.c1, t.acc, .5), t.c2, h.mix(t.c1, 0, .3)];
      const bl = cols.map((c, i) => ({ c, a: .7 + rnd() * .25, x0: 200 + rnd() * (h.W - 400), y0: 150 + rnd() * (h.H - 300), ax: 250 + rnd() * 250, ay: 180 + rnd() * 220, m: 1 + (i % 2), n: 1 + ((i >> 1) % 2), ph: rnd() * TAU, ph2: rnd() * TAU, r: (1100 + rnd() * 600) / 2 }));
      const grain = h.canvas(256, 256, (x) => { const r = MG.rng(3), im = x.createImageData(256, 256); for (let k = 0; k < im.data.length; k += 4) { const v = r() * 255; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); });
      const gr = new PIXI.TilingSprite({ texture: grain.texture, width: h.W, height: h.H }); gr.alpha = .04; s.addChild(gr);
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(t0 => {
        const tt = mod(t0, D);
        lc.redraw((x, w, hh) => {
          x.fillStyle = h.css(h.mix(t.c1, t.dark, .3)); x.fillRect(0, 0, w, hh);
          for (const b of bl) {
            const cx = (b.x0 + Math.sin(P * b.m * tt + b.ph) * b.ax) / Q, cy = (b.y0 + Math.cos(P * b.n * tt + b.ph2) * b.ay) / Q, r = b.r * (1 + .08 * Math.sin(P * tt + b.ph)) / Q;
            const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, h.css(b.c, b.a)); g.addColorStop(.35, h.css(b.c, b.a * .75)); g.addColorStop(.65, h.css(b.c, b.a * .3)); g.addColorStop(1, h.css(b.c, 0));
            x.fillStyle = g; x.fillRect(0, 0, w, hh);
          }
        });
      });
    },
    thumbT: 5,
  });

  /* 15. 派對彩帶 */
  MG.add({
    id: 'confetti', cat: 'ambient', title: '派對彩帶', sub: '上千片彩帶從上方噴發落下，翻轉飄動，透明疊加在任何畫面上。',
    use: '得獎、慶祝、生日、節目里程碑、抽獎揭曉。', fit: '綜藝單元、特會慶典、節目週年', dur: 6, hold: .5, bg: 'bg_stage', theme: 'goodtv',
    tags: ['依 t 計算物理', '空氣阻力', '翻面（scaleY=cos）', '透明疊加'],
    fields: [{ k: 'count', label: '彩帶數量', v: 1000, type: 'num' }],
    prompt: `1. 背景透明，可直接疊在節目畫面上。
2. 三個噴發點在畫面上緣（左、中、右），從 0.05 秒起連續噴發約 1.3 秒（前段密、後段疏）；每片彩帶以向下 ±75 度的隨機方向、300–2000 px/s 的初速射出。
3. 物理以時間 t 直接計算（不累加）：水平位移 vx(1−e^(−kτ))/k，垂直位移 (vy−vt)(1−e^(−kτ))/k + vt·τ（k 為空氣阻力 1.2–3、vt 為終端落速 110–370 px/s），再加左右飄擺 sin。
4. 彩帶形狀：小長方形（14–24×20–36px）與細長條（8×44px），顏色取主色、副色、強調色、白、金、粉紅、青、綠。
5. 每片持續旋轉，並用 scaleY = cos(翻轉速度 × τ) 做翻面效果，翻到背面時顏色變暗 40%。
6. 掉出畫面下緣即隱藏。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const N = Math.max(100, Math.min(2000, Math.round(+f.count || 1000))), rnd = MG.rng(71);
      const cols = [t.c1, t.c2, t.acc, 0xFFFFFF, 0xFFD34D, 0xFF5E7E, 0x4FD8FF, 0x7CE38B];
      const tex = PIXI.Texture.WHITE, tw = tex.width, th = tex.height;
      const box = new PIXI.Container(); s.addChild(box);
      const em = [[h.W * .2, -40], [h.cx, -40], [h.W * .8, -40]];
      const ps = [];
      for (let i = 0; i < N; i++) {
        const e = i % 3, sp = new PIXI.Sprite(tex); sp.anchor.set(.5); box.addChild(sp);
        const strip = rnd() < .22, w = strip ? 8 : 14 + rnd() * 10, hh = strip ? 44 : 20 + rnd() * 16;
        const ang = Math.PI / 2 + (rnd() - .5) * 2.6, sp0 = 300 + rnd() * 1700;
        ps.push({
          sp, col: cols[Math.floor(rnd() * cols.length)], sx: w / tw, sy: hh / th,
          t0: .05 + e * .12 + Math.pow(rnd(), 1.5) * 1.3, x0: em[e][0] + (rnd() - .5) * 80, y0: em[e][1],
          vx: Math.cos(ang) * sp0 * (e === 1 ? 1 : 1.15), vy: Math.sin(ang) * sp0 * .8, k: 1.2 + rnd() * 1.8, vt: 110 + rnd() * 260,
          A: 20 + rnd() * 45, w: 2 + rnd() * 3, ph: rnd() * TAU, r0: rnd() * TAU, spin: (rnd() - .5) * 10, fl: 4 + rnd() * 8,
        });
      }
      tl.set({}, {}, 6);
      h.tick(tt => {
        for (const p of ps) {
          const tau = tt - p.t0, sp = p.sp;
          if (tau <= 0) { sp.visible = false; continue; }
          const e = Math.exp(-p.k * tau), g = (1 - e) / p.k;
          const x = p.x0 + p.vx * g + Math.sin(p.w * tau + p.ph) * p.A * (1 - e);
          const y = p.y0 + (p.vy - p.vt) * g + p.vt * tau;
          if (y > h.H + 60 || x < -60 || x > h.W + 60) { sp.visible = false; continue; }
          sp.visible = true; sp.x = x; sp.y = y;
          sp.rotation = p.r0 + p.spin * tau;
          const c = Math.cos(p.fl * tau + p.ph);
          sp.scale.set(p.sx, p.sy * c);
          sp.tint = h.mix(p.col, 0x000000, (1 - Math.abs(c)) * .4);
        }
      });
    },
    thumbT: 1.2,
  });

  /* 16. 星空視差 */
  MG.add({
    id: 'starfield', cat: 'ambient', title: '星空視差', sub: '三層星點以不同速度橫移產生景深，亮星閃爍、偶爾劃過流星。',
    use: '敬拜、禱告、創造主題（詩篇 19 篇）的背景；片頭底圖。', fit: '敬拜節目、禱告會、兒童聖經故事', dur: 20, hold: 0, alpha: false, bg: 'black', theme: 'ai',
    tags: ['多層視差', '無縫循環', '流星', '閃爍'],
    fields: [{ k: 'meteors', label: '流星數量', v: 3, type: 'num' }, { k: 'title', label: '中央標題（可留空）', v: '' }],
    prompt: `1. 滿版夜空：主色極暗的直向漸層，加兩團很淡的副色／強調色星雲柔光。
2. 三層星點：遠層 420 顆 1–1.6px、中層 160 顆 1.5–2.5px、近層 50 顆帶柔光的亮星；每層畫成一張與畫面同寬的圖，左右各放一份接起來。
3. 視差：三層往左移動的速度比為 1：2：3（20 秒內分別移動 1、2、3 個畫面寬），所以第 20 秒與第 0 秒完全相同，無縫循環。
4. 近層亮星以 2–5 倍頻率閃爍、大小輕微變化。
5. 流星：在 20 秒內平均分布出現，每顆 0.9 秒，從右上往左下劃過約 700px，尾巴為白色→透明的漸層長條，出現與消失都淡入淡出。`,
    build(s, f, t, tl, h) {
      fixT(h);
      const D = 20, P = TAU / D, rnd = MG.rng(83);
      s.addChild(h.grad(h.W, h.H, [h.mix(t.c1, 0, .9), h.mix(t.c1, 0, .68)], { dir: 'v' }));
      [[500, 300, t.c2, .26], [1450, 700, t.acc, .16]].forEach(([x, y, c, a]) => { const g = h.glow(650, c, a); g.anchor.set(.5); g.x = x; g.y = y; g.sy = .6; g.rotation = -.3; s.addChild(g); });
      const layers = [];
      const mk = (n, r0, r1, a0, a1, k) => {
        const ctx = new PIXI.GraphicsContext();
        for (let i = 0; i < n; i++) {
          const c = rnd() < .2 ? h.mix(t.acc, 0xFFFFFF, .6) : rnd() < .3 ? h.mix(t.c2, 0xFFFFFF, .6) : 0xFFFFFF;
          ctx.circle(rnd() * h.W, rnd() * h.H, r0 + rnd() * (r1 - r0)).fill({ color: c, alpha: a0 + rnd() * (a1 - a0) });
        }
        const L = new PIXI.Container(); L.addChild(new PIXI.Graphics(ctx)); const b = new PIXI.Graphics(ctx); b.x = h.W; L.addChild(b); s.addChild(L);
        layers.push({ L, k });
      };
      mk(420, .8, 1.6, .25, .7, 1); mk(160, 1.4, 2.5, .45, .9, 2);
      const near = new PIXI.Container(); s.addChild(near); layers.push({ L: near, k: 3 });
      const gt = softTex(h, 64, [[0, 1], [.12, .9], [.35, .25], [1, 0]]);
      const tw = [];
      for (let i = 0; i < 50; i++) {
        const x = rnd() * h.W, y = rnd() * h.H, sc = (14 + rnd() * 22) / 64, ph = rnd() * TAU, q = 2 + Math.floor(rnd() * 4), c = rnd() < .3 ? h.mix(t.acc, 0xFFFFFF, .5) : 0xFFFFFF;
        for (const dx of [0, h.W]) { const sp = new PIXI.Sprite(gt); sp.anchor.set(.5); sp.x = x + dx; sp.y = y; sp.tint = c; sp.blendMode = 'add'; near.addChild(sp); tw.push({ sp, sc, ph, q }); }
      }
      const streakT = h.canvas(420, 8, (x, w, hh) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.85, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, hh / 2); x.lineTo(w, 0); x.lineTo(w, hh); x.closePath(); x.fill(); }).texture;
      const M = Math.max(0, Math.min(8, Math.round(+f.meteors || 0)));
      const ms = [];
      for (let i = 0; i < M; i++) {
        const c = new PIXI.Container(); s.addChild(c);
        const st = new PIXI.Sprite(streakT); st.anchor.set(1, .5); st.blendMode = 'add'; c.addChild(st);
        const hd = h.glow(14, 0xFFFFFF, 1); hd.anchor.set(.5); hd.blendMode = 'add'; c.addChild(hd);
        const ang = Math.PI * (.78 + rnd() * .08);
        ms.push({ c, t0: (i + .3 + rnd() * .4) * D / M, x0: 700 + rnd() * 1100, y0: 60 + rnd() * 300, ang, L: 600 + rnd() * 250 });
        c.rotation = ang;
      }
      caption(s, f, tl, h);
      tl.set({}, {}, D);
      h.tick(tt => {
        for (const l of layers) l.L.x = -mod(tt / D * h.W * l.k, h.W);
        for (const s2 of tw) { const k = .5 + .5 * Math.sin(P * s2.q * tt + s2.ph); s2.sp.alpha = .35 + .65 * k; s2.sp.scale.set(s2.sc * (.8 + .35 * k)); }
        for (const m of ms) {
          const u = (tt - m.t0) / .9;
          if (u < 0 || u > 1) { m.c.visible = false; continue; }
          m.c.visible = true; const e = 1 - Math.pow(1 - u, 2);
          m.c.x = m.x0 + Math.cos(m.ang) * m.L * e; m.c.y = m.y0 + Math.sin(m.ang) * m.L * e;
          m.c.alpha = Math.sin(u * Math.PI);
        }
      });
    },
    thumbT: 3,
  });
})();
