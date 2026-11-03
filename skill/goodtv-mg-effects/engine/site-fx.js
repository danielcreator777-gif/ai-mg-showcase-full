/* =====================================================================
   網站本身的動態（GSAP 3.15 + ScrollTrigger + PixiJS 8）
   - SiteFX.hero(canvas)      頁首 Pixi 場景：漂浮的 MG 元件線稿、光點、光束、滑鼠視差
   - SiteFX.intro(root)       頁首文字進場（逐字、底線、數字滾動、按鈕）
   - SiteFX.reveal(sel)       捲動到畫面時依序浮現
   - SiteFX.countUp(el, n)    數字滾動
   - SiteFX.pop(el)           點擊回饋
   ===================================================================== */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const SiteFX = window.SiteFX = { reduce };
  const VERT = `in vec2 aPosition;
out vec2 vTextureCoord;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
void main(void){
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(position, 0.0, 1.0);
  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;

  /* ---------- 擬真玻璃折射（Chromium：backdrop-filter 套 SVG 位移濾鏡） ----------
     依元素圓角矩形算出「邊緣透鏡」位移圖：越靠近邊緣，背後畫面彎得越多；
     再把紅綠藍用不同強度位移，做出玻璃邊緣的色散。元素尺寸改變時自動重算。 */
  const NS = 'http://www.w3.org/2000/svg';
  let defs = null, gid = 0;
  const lensMap = (w, h, r, bezel) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    const hw = w / 2, hh = h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - hw, py = y + .5 - hh, qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), sdf = out + Math.min(Math.max(qx, qy), 0) - r;
      const dist = -sdf; let nx = 0, ny = 0, m = 0;
      if (dist < bezel) {
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
        else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
        const t = 1 - Math.max(0, dist) / bezel; m = t * t * (3 - 2 * t);     // 邊緣最強，往內平滑歸零
      }
      const i = (y * w + x) * 4;
      d[i] = 128 + nx * m * 127; d[i + 1] = 128 + ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0); return cv.toDataURL('image/png');
  };
  SiteFX.liquidGlass = (el, o = {}) => {
    if (!el || !/Chrome\//.test(navigator.userAgent)) return;   // 只有 Chromium 支援把 SVG 濾鏡用在 backdrop-filter
    if (!defs) { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'; defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs); document.body.appendChild(svg); }
    const id = 'lg' + (++gid), S = o.scale ?? 36;
    const f = document.createElementNS(NS, 'filter');
    f.setAttribute('id', id); f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB'); f.setAttribute('x', 0); f.setAttribute('y', 0);
    f.innerHTML = `<feImage result="map" x="0" y="0" preserveAspectRatio="none"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${S}" xChannelSelector="R" yChannelSelector="G" result="dR"/>
      <feColorMatrix in="dR" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${S * .9}" xChannelSelector="R" yChannelSelector="G" result="dG"/>
      <feColorMatrix in="dG" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${S * .8}" xChannelSelector="R" yChannelSelector="G" result="dB"/>
      <feColorMatrix in="dB" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
    defs.appendChild(f);
    const img = f.querySelector('feImage'), maps = [...f.querySelectorAll('feDisplacementMap')];
    const build = () => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h) return;
      const r = Math.min(o.radius ?? (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), h / 2, w / 2);
      ['width', 'height'].forEach((k, i) => { f.setAttribute(k, [w, h][i]); img.setAttribute(k, [w, h][i]); });
      img.setAttribute('href', lensMap(w, h, r, o.bezel ?? Math.min(22, h * .4)));
    };
    build(); new ResizeObserver(build).observe(el);
    const css = `url(#${id}) blur(${o.blur ?? 2}px) saturate(${o.sat ?? 175}%) brightness(${o.bright ?? 1.04})`;
    el.style.backdropFilter = css; el.style.webkitBackdropFilter = css;
    // 滑鼠移入時折射變強，像液體玻璃被按壓
    if (!reduce && o.hover !== false) {
      el.addEventListener('pointerenter', () => maps.forEach((m, i) => gsap.to(m, { attr: { scale: S * (1 - i * .1) * 1.45 }, duration: .45, ease: 'power3.out' })));
      el.addEventListener('pointerleave', () => maps.forEach((m, i) => gsap.to(m, { attr: { scale: S * (1 - i * .1) }, duration: .7, ease: 'elastic.out(1,.5)' })));
    }
  };

  /* ---------- 導覽列玻璃：捲動後加深、定時光澤掃過 ---------- */
  const nav = document.querySelector('.sitenav');
  if (nav) {
    const sync = () => nav.classList.toggle('scrolled', scrollY > 10);
    addEventListener('scroll', sync, { passive: true }); sync();
    const sh = document.createElement('i'); sh.className = 'nav-sheen'; nav.prepend(sh);
    SiteFX.liquidGlass(nav, { scale: 42, bezel: 24, blur: 2.5, sat: 180 });
    if (!reduce) gsap.fromTo(sh, { backgroundPosition: '150% 0%' }, { backgroundPosition: '-50% 0%', duration: 1.6, ease: 'power2.inOut', delay: 1, repeat: -1, repeatDelay: 7 });
  }

  /* ---------- 頁首 Pixi 場景 ---------- */
  SiteFX.hero = async (canvas, o = {}) => {
    const host = canvas.parentElement;
    const app = new PIXI.Application();
    await app.init({ canvas, resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true, preference: 'webgl' });
    const W = () => app.screen.width, H = () => app.screen.height;
    const world = new PIXI.Container(); app.stage.addChild(world);
    const ORANGE = 0xFF8A2B, WHITE = 0xFFFFFF, SKY = 0x8FC4FF;
    const rnd = (s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)(17);

    /* 柔光貼圖 */
    const glowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return PIXI.Texture.from(c);
    })();

    /* 1) 背景：水波折射 Shader（水底是 GOODTV 藍色磁磚＋橘白圓點；自動水滴＋滑鼠漣漪） */
    const water = new PIXI.Graphics(); world.addChild(water);
    const drawWater = () => water.clear().rect(0, 0, W(), H()).fill(0x0B2E78);
    drawWater(); app.renderer.on('resize', drawWater);
    const N_DROP = 8, U = { uTime: { value: 0, type: 'f32' }, uRes: { value: [1, 1], type: 'vec2<f32>' }, uMouse: { value: [0, 0], type: 'vec2<f32>' }, uDown: { value: 0, type: 'f32' } };
    for (let i = 0; i < N_DROP; i++) U['uD' + i] = { value: [0, 0, -99, 0], type: 'vec4<f32>' };
    const dropU = [...Array(N_DROP).keys()].map(i => `uniform vec4 uD${i};`).join('\n');
    const dropSum = [...Array(N_DROP).keys()].map(i => `h+=drop(uD${i},p);`).join('');
    const WATER = `in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uDown;
${dropU}
float drop(vec4 d, vec2 p){ float ph=uTime-d.z; if(ph<0.0||ph>5.0) return 0.0; float r=length(p-d.xy);
  return sin(r*30.0-ph*9.0)*exp(-r*2.3)*exp(-ph*1.0)*smoothstep(0.0,0.12,ph)*0.02*d.w; }
float H(vec2 p){
  float t=uTime;
  float h=sin(p.x*3.0+t*1.2+sin(p.y*2.0))*0.010+sin(p.y*4.0-t*1.5+p.x*2.0)*0.008+sin((p.x+p.y)*7.0+t*2.0)*0.004;
  ${dropSum}
  float rm=length(p-uMouse); h+=uDown*sin(rm*34.0-t*11.0)*exp(-rm*2.6)*0.02;
  return h; }
vec3 floorCol(vec2 q){
  vec2 g=q*2.6; vec2 id=floor(g); vec2 f=fract(g)-0.5; float ck=mod(id.x+id.y,2.0);
  vec3 base=mix(vec3(0.05,0.17,0.46),vec3(0.10,0.33,0.76),ck);
  float k=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
  float cir=smoothstep(0.2,0.17,length(f));
  vec3 cc=k<0.45?vec3(1.0,0.54,0.17):(k<0.8?vec3(0.62,0.80,1.0):vec3(0.95,0.97,1.0));
  base=mix(base,cc,cir*0.55);
  float grout=smoothstep(0.465,0.5,max(abs(f.x),abs(f.y)));
  return mix(base,vec3(0.03,0.10,0.28),grout); }
void main(){
  vec2 fc=vTextureCoord*uInputSize.xy/uOutputFrame.zw;
  vec2 px=fc*uRes; vec2 uv=(2.0*px-uRes)/uRes.y; uv.y=-uv.y;
  float e=0.005; float h0=H(uv);
  vec2 gr=vec2(H(uv+vec2(e,0.0))-H(uv-vec2(e,0.0)),H(uv+vec2(0.0,e))-H(uv-vec2(0.0,e)))/(2.0*e);
  float lap=(H(uv+vec2(e*2.0,0.0))+H(uv-vec2(e*2.0,0.0))+H(uv+vec2(0.0,e*2.0))+H(uv-vec2(0.0,e*2.0))-4.0*h0)/(4.0*e*e);
  vec2 off=gr*0.55; vec2 drift=vec2(uTime*0.012,0.0);
  vec3 col; col.r=floorCol(uv+off+drift).r; col.g=floorCol(uv+off*1.05+drift).g; col.b=floorCol(uv+off*1.1+drift).b;
  float caus=pow(clamp(0.5+lap*0.0012,0.0,1.0),3.5); col+=vec3(0.6,0.85,1.0)*caus*0.5;
  vec3 N=normalize(vec3(-gr*2.2,1.0)); vec3 L=normalize(vec3(-0.4,0.5,0.8));
  float spec=pow(clamp(dot(reflect(-L,N),vec3(0.0,0.0,1.0)),0.0,1.0),90.0);
  float fr=0.06+0.5*pow(1.0-N.z,3.0)+0.3*length(gr);
  vec3 sky=mix(vec3(0.25,0.5,0.95),vec3(0.75,0.88,1.0),N.y*0.5+0.5);
  col=mix(col,sky,clamp(fr,0.0,0.6)); col+=vec3(1.0)*spec*1.4;
  float side=smoothstep(-1.9,0.9,uv.x);           // 左側壓暗，讓標題清楚
  col*=mix(0.34,0.88,side);
  col*=1.0-0.18*dot(uv*0.5,uv*0.5);
  finalColor=vec4(col,1.0); }`;
    let waterFilter = null;
    try {
      waterFilter = new PIXI.Filter({ glProgram: PIXI.GlProgram.from({ vertex: VERT, fragment: WATER, name: 'water-refraction' }), resources: { u: U } });
      water.filters = [waterFilter]; water.filterArea = app.screen;
    } catch (e) { console.warn('水波 Shader 失敗，改用純色', e); }
    const WU = waterFilter?.resources.u.uniforms;
    const toUV = (x, y) => [(2 * x - W()) / H(), -(2 * y - H()) / H()];
    let di = 0;
    const addDrop = (x, y, s = 1) => { if (!WU) return; WU['uD' + di] = [...toUV(x, y), wt, s]; di = (di + 1) % N_DROP; };
    let wt = 0, lastDrop = 0, lastMove = 0;
    app.ticker.add(tk => {
      wt += tk.deltaMS / 1000;
      if (!WU) return;
      WU.uTime = wt; WU.uRes = [W(), H()];
      if (wt - lastDrop > 1.3) { lastDrop = wt; addDrop(W() * (.35 + rnd() * .65), H() * (.1 + rnd() * .8), .8 + rnd() * .5); }
    });
    host.addEventListener('pointermove', e => {
      const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (WU) WU.uMouse = toUV(x, y);
      if (wt - lastMove > .18) { lastMove = wt; addDrop(x, y, .55); }
    });
    host.addEventListener('pointerdown', e => { const r = host.getBoundingClientRect(); addDrop(e.clientX - r.left, e.clientY - r.top, 1.4); if (WU) gsap.to(WU, { uDown: 1, duration: .3 }); });
    window.addEventListener('pointerup', () => { if (WU) gsap.to(WU, { uDown: 0, duration: .6 }); });

    /* 2) 漂浮 MG 元件線稿（每個都是本站範例的縮影） */
    const layer = new PIXI.Container(); world.addChild(layer);
    const items = [];
    const ghost = (draw, x, y, depth) => { const g = new PIXI.Graphics(); draw(g); g.x = x; g.y = y; g.depth = depth; g.alpha = 0; layer.addChild(g); items.push(g); return g; };
    // 姓名標
    const lt = ghost(g => { g.roundRect(0, 0, 300, 58, 10).fill({ color: WHITE, alpha: .1 }).stroke({ color: WHITE, width: 2, alpha: .45 }); g.rect(0, 58, 210, 30).fill({ color: ORANGE, alpha: .55 }); }, .58, .22, .6);
    // 倒數圓環
    const ring = ghost(() => { }, .86, .2, .9);
    // 長條圖
    const bars = ghost(() => { }, .7, .72, .75);
    // 直立側標
    ghost(g => { g.roundRect(0, 0, 56, 230, 18).fill({ color: SKY, alpha: .12 }).stroke({ color: WHITE, width: 2, alpha: .4 }); for (let i = 0; i < 6; i++) g.roundRect(14, 22 + i * 32, 28, 18, 4).fill({ color: WHITE, alpha: .35 }); }, .95, .5, 1.1);
    // 對話框
    ghost(g => { g.roundRect(0, 0, 190, 86, 26).fill({ color: WHITE, alpha: .1 }).stroke({ color: WHITE, width: 2, alpha: .4 }); g.poly([30, 86, 18, 112, 62, 86]).fill({ color: WHITE, alpha: .1 }); for (let i = 0; i < 3; i++) g.circle(60 + i * 34, 43, 7).fill({ color: ORANGE, alpha: .8 }); }, .52, .62, .5);
    // 播放鍵
    ghost(g => { g.circle(0, 0, 46).stroke({ color: WHITE, width: 3, alpha: .45 }); g.poly([-12, -18, 22, 0, -12, 18]).fill({ color: ORANGE, alpha: .85 }); }, .8, .44, .7);
    // 經文卡
    ghost(g => { g.roundRect(0, 0, 220, 130, 12).stroke({ color: 0xF2D27A, width: 2, alpha: .55 }); for (let i = 0; i < 3; i++) g.rect(24, 30 + i * 26, 172 - i * 40, 8).fill({ color: 0xF2D27A, alpha: .45 }); }, .63, .06, .4);

    /* 會動的部分：圓環弧、長條高度 */
    const ringP = { a: 0 }, barH = [.4, .7, .5, .9, .6];
    gsap.to(ringP, { a: 1, duration: 3, ease: 'none', repeat: -1 });
    barH.forEach((v, i) => gsap.to(barH, { [i]: .2 + rnd() * .8, duration: 1.4 + rnd(), ease: 'sine.inOut', repeat: -1, yoyo: true, delay: i * .2 }));
    app.ticker.add(() => {
      ring.clear(); ring.circle(0, 0, 54).stroke({ color: WHITE, width: 6, alpha: .15 });
      ring.moveTo(0, -54).arc(0, 0, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringP.a).stroke({ color: ORANGE, width: 6, alpha: .9, cap: 'round' });
      bars.clear(); barH.forEach((v, i) => bars.roundRect(i * 34, -v * 120, 22, v * 120, 4).fill({ color: i === 3 ? ORANGE : WHITE, alpha: i === 3 ? .8 : .35 }));
      bars.rect(-10, 0, 180, 2).fill({ color: WHITE, alpha: .4 });
    });

    /* 3) 光點粒子 */
    const dots = new PIXI.Container(); world.addChild(dots);
    const P = Array.from({ length: o.dots || 28 }, () => {
      const s = new PIXI.Sprite(glowTex); s.anchor.set(.5); const r = 4 + rnd() * 12; s.scale.set(r / 64);
      s.tint = rnd() < .3 ? ORANGE : WHITE; s.alpha = 0; dots.addChild(s);
      return { s, x: rnd(), y: rnd(), sp: .15 + rnd() * .5, ph: rnd() * 6, base: .15 + rnd() * .45 };
    });
    let t = 0;
    app.ticker.add(tk => {
      t += tk.deltaMS / 1000;
      for (const p of P) {
        const y = ((p.y - t * .012 * p.sp) % 1 + 1) % 1;
        p.s.x = p.x * W() + Math.sin(t * .5 + p.ph) * 18; p.s.y = y * H();
        p.s.alpha = p.base * (.6 + .4 * Math.sin(t * 1.4 + p.ph)) * fadeIn.v;
      }
      const k = Math.min(1, H() / 700); layer.scale.set(k);   // 頁首較矮時線稿縮小
      for (const g of items) { g.y = (g.by * H() + Math.sin(t * .6 + g.depth * 5) * 10 * g.depth + par.y * 40 * g.depth) / k; g.x = (g.bx * W() + par.x * 60 * g.depth) / k; }
    });
    items.forEach(g => { g.bx = g.x; g.by = g.y; });
    const fadeIn = { v: 0 };
    gsap.to(fadeIn, { v: 1, duration: 1.6, delay: .2 });
    items.forEach((g, i) => gsap.fromTo(g, { alpha: 0 }, { alpha: 1, duration: 1, delay: .6 + i * .12 }));
    items.forEach((g, i) => gsap.fromTo(g.scale, { x: .6, y: .6 }, { x: 1, y: 1, duration: 1, ease: 'back.out(2)', delay: .6 + i * .12 }));
    /* 窄螢幕：線稿靠右、縮小並變淡，避免壓到左側的文字與統計卡 */
    const fit = () => { const k = W() < 1100 ? .8 : 1; items.forEach(g => { g.bx = g.bx0 + (W() < 1100 ? .45 * (1 - g.bx0) : 0); g.by = g.by0 * (W() < 1100 ? .8 : 1); g.baseAlpha = W() < 1100 ? .55 : 1; }); };
    items.forEach(g => { g.bx0 = g.bx; g.by0 = g.by; }); fit(); app.renderer.on('resize', fit);
    function narrow() { return W() < 760; }

    /* 4) 滑鼠視差（GSAP quickTo 平滑跟隨） */
    const par = { x: 0, y: 0 };
    const qx = gsap.quickTo(par, 'x', { duration: .9, ease: 'power3' }), qy = gsap.quickTo(par, 'y', { duration: .9, ease: 'power3' });
    host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); qx((e.clientX - r.left) / r.width - .5); qy((e.clientY - r.top) / r.height - .5); });

    /* 看不到就停，省電 */
    new IntersectionObserver(es => { es[0].isIntersecting ? app.ticker.start() : app.ticker.stop(); }).observe(host);
    if (reduce) { app.ticker.stop(); fadeIn.v = 1; items.forEach(g => g.alpha = 1); app.render(); }
    SiteFX.heroApp = app;
    return app;
  };

  /* ---------- 文字拆字 ---------- */
  const split = el => {
    const txt = el.textContent; el.textContent = ''; el.setAttribute('aria-label', txt);
    return [...txt].map(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch === ' ' ? ' ' : ch; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return s; });
  };
  SiteFX.split = split;

  /* ---------- 頁首進場 ---------- */
  SiteFX.intro = root => {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform' } });
    const eb = root.querySelector('.eyebrow'), h1 = root.querySelector('h1'), lead = root.querySelector('.lead');
    if (eb) tl.from(eb, { y: -20, autoAlpha: 0, duration: .6 });
    if (h1) {
      const chars = split(h1);
      tl.from(chars, { yPercent: 110, autoAlpha: 0, rotate: 8, duration: .7, stagger: .05, ease: 'back.out(1.8)' }, '-=.3');
      tl.fromTo(h1, { '--ul': 0 }, { '--ul': 1, duration: .8, ease: 'power3.inOut' }, '-=.3');
    }
    if (lead) tl.from(lead, { y: 24, autoAlpha: 0, duration: .7 }, '-=.5');
    tl.addLabel('stats', '-=.4');
    tl.from(root.querySelectorAll('.stats > div'), { y: 30, autoAlpha: 0, scale: .9, duration: .6, stagger: .08, ease: 'back.out(2)' }, 'stats');
    tl.call(() => window.dispatchEvent(new Event('fx-stats')), null, 'stats');   // 統計卡出現時，數字才開始累加
    tl.from(root.querySelectorAll('.hero-btns > *'), { y: 20, autoAlpha: 0, duration: .5, stagger: .07 }, '-=.3');
    return tl;
  };

  /* ---------- 數字滾動 ---------- */
  SiteFX.countUp = (el, n, delay = .9, when = null) => {
    if (reduce || !isFinite(n)) { el.textContent = n; return; }
    const o = { v: 0 }; el.textContent = '0';
    const go = () => gsap.to(o, { v: n, duration: 1.8, delay, ease: 'power2.out', onUpdate: () => el.textContent = Math.round(o.v), onComplete: () => { el.textContent = n; gsap.fromTo(el, { scale: 1.18 }, { scale: 1, duration: .5, ease: 'back.out(3)', transformOrigin: 'left center' }); } });
    when ? window.addEventListener(when, go, { once: true }) : go();
  };

  /* ---------- 捲動浮現 ---------- */
  SiteFX.reveal = (sel, o = {}) => {
    if (reduce || !window.ScrollTrigger) return;
    gsap.set(sel, { autoAlpha: 0, y: o.y ?? 40 });
    ScrollTrigger.batch(sel, {
      start: 'top 92%',
      onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, duration: .7, stagger: .07, ease: 'power3.out', overwrite: true }),
    });
  };
  /* 區段標題左側色條長出 */
  SiteFX.headings = sel => {
    if (reduce || !window.ScrollTrigger) return;
    document.querySelectorAll(sel).forEach(h => {
      gsap.from(h, { x: -30, autoAlpha: 0, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 90%' } });
    });
  };

  /* ---------- 卡片懸停：縮圖推近＋光澤掃過 ---------- */
  SiteFX.cardHover = card => {
    if (reduce) return;
    const shine = document.createElement('i'); shine.className = 'shine'; card.querySelector('.thumb')?.appendChild(shine);
    card.addEventListener('mouseenter', () => {
      gsap.to(card, { y: -6, duration: .35, ease: 'power3.out' });
      gsap.to(card.querySelector('.thumb img'), { scale: 1.06, duration: .6, ease: 'power3.out' });
      gsap.fromTo(shine, { xPercent: -120 }, { xPercent: 220, duration: .8, ease: 'power2.inOut' });
    });
    card.addEventListener('mouseleave', () => {
      gsap.to(card, { y: 0, duration: .4, ease: 'power3.out' });
      gsap.to(card.querySelector('.thumb img'), { scale: 1, duration: .5 });
    });
  };

  /* ---------- 玻璃卡：滑鼠反光＋3D 傾斜＋定時光澤掃過 ---------- */
  SiteFX.glass = (sel, o = {}) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      SiteFX.liquidGlass(el, { scale: 34, bezel: 20, blur: 3, sat: 165, hover: false });
      if (!el.querySelector('.glass-sheen')) { const sh = document.createElement('i'); sh.className = 'glass-sheen'; el.appendChild(sh); }
      if (reduce) return;
      const rx = gsap.quickTo(el, 'rotationX', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
        rx((.5 - py) * (o.tilt ?? 10)); ry((px - .5) * (o.tilt ?? 10));
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); el.style.setProperty('--mx', '25%'); el.style.setProperty('--my', '-10%'); });
      el.addEventListener('pointerenter', () => gsap.fromTo(el.querySelector('.glass-sheen'), { backgroundPosition: '160% 0%' }, { backgroundPosition: '-60% 0%', duration: .9, ease: 'power2.inOut' }));
      // 每隔幾秒依序掃過一道光，像玻璃反光
      gsap.fromTo(el.querySelector('.glass-sheen'), { backgroundPosition: '160% 0%' }, { backgroundPosition: '-60% 0%', duration: 1.1, ease: 'power2.inOut', repeat: -1, repeatDelay: 5, delay: 2.5 + i * .25 });
    });
  };

  /* ---------- 點擊回饋 ---------- */
  SiteFX.pop = el => { if (!reduce && el) gsap.fromTo(el, { scale: .92 }, { scale: 1, duration: .45, ease: 'back.out(3)', clearProps: 'scale' }); };

  /* ---------- 分類籤底下的滑動色塊 ---------- */
  SiteFX.pill = (bar, sel = '.on') => {
    const pill = document.createElement('i'); pill.className = 'pill'; bar.prepend(pill);
    const go = (instant) => {
      const on = bar.querySelector(sel); if (!on) return;
      const v = { x: on.offsetLeft, width: on.offsetWidth, height: on.offsetHeight, y: on.offsetTop };
      instant || reduce ? gsap.set(pill, v) : gsap.to(pill, { ...v, duration: .45, ease: 'power3.out' });
    };
    go(true); return go;
  };

  /* ---------- 吐司訊息 ---------- */
  SiteFX.toast = (el, msg) => {
    el.textContent = msg; el.hidden = false;
    gsap.killTweensOf(el);
    gsap.fromTo(el, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .35, ease: 'back.out(2)' });
    gsap.to(el, { y: 20, autoAlpha: 0, duration: .3, delay: 1.8, onComplete: () => el.hidden = true });
  };
})();
