// 童年經驗第 1 集短影音 D：洋蔥圈彈珠
// 物理：Matter.js（2D 平面，固定 120Hz）；畫面：Three.js（3D 彈珠與弧線）
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Matter from 'matter-js';
import SUBS from './subs.json';
import landB64 from './sfx/land.mp3';
import clickB64 from './sfx/click.mp3';

const { Engine, Bodies, Body, Composite, Constraint, Events } = Matter;

// ---- 場地（世界座標，y 向下，與畫布 1:1 對應）----
const W = 1100, H = 1080, CX = 550, CY = 575, TUBE = 26;
const LAYERS = [
  { key: '外', R: 470, color: '#3FA9CF', band: 'rgba(63,169,207,.16)', name: '最外面' },
  { key: '中', R: 335, color: '#E9B820', band: 'rgba(245,207,62,.24)', name: '更裡面' },
  { key: '內', R: 200, color: '#EE6A4F', band: 'rgba(238,106,79,.24)', name: '最深最深' },
];
const gapX = (a, b) => (LAYERS[a].R + LAYERS[b].R) / 2;

// t = 該詞開口時間（字詞表，校對版 39.24 秒音檔）
const LEAD = 0.15;
const EVENTS = [
  { t: 10.84, text: ['夫妻', '關係'], layer: 0, r: 44, x: CX - gapX(0, 1) },
  { t: 12.88, text: ['親子', '關係'], layer: 0, r: 44, x: CX + gapX(0, 1) },
  { t: 16.08, text: ['職業', '選擇'], layer: 0, r: 44, x: CX - gapX(0, 1) },
  { t: 20.72, text: ['疾病'], layer: 0, r: 44, x: CX + gapX(0, 1) },
  { t: 22.48, text: ['偏差', '行為'], layer: 0, r: 44, x: CX - gapX(0, 1) },
  { t: 26.0, text: ['情緒', '系統'], layer: 1, r: 48, x: CX - gapX(1, 2) },
  { t: 28.16, text: ['性格', '系統'], layer: 1, r: 48, x: CX + gapX(1, 2) },
  { t: 34.72, text: ['對自己', '的看法'], layer: 2, r: 50, x: CX - 70 },
  { t: 36.92, text: ['自我', '形象'], layer: 2, r: 118, x: CX + 24, hero: true },
];

const $ = (id) => document.getElementById(id);
const audio = $('audio'), stage = $('stage');
const params = { gravity: 1, bounce: 0.3, friction: 0.08, air: 0.006, pull: 1, sfx: 0.6 };
const FIXED = 1000 / 120;

// ---- 音效（內嵌在 app.js，雙擊開檔也能用）----
// 瀏覽器要求使用者操作後才能出聲，所以在第一次按下時才建立
let actx = null, bus = null, silent = false, hitCount = 0;
const plays = {};
const buffers = {}, lastPlay = { land: 0, click: 0 };
const LAYER_RATE = [1.3, 1.08, 0.9]; // 外層小球音高高，越內層越低

function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  actx = new (window.AudioContext || window.webkitAudioContext)();
  bus = actx.createGain();
  bus.gain.value = params.sfx;
  bus.connect(actx.destination);
  for (const [name, b64] of Object.entries({ land: landB64, click: clickB64 })) {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    actx.decodeAudioData(bytes.buffer).then((buf) => { buffers[name] = buf; });
  }
}
function play(name, gain, rate = 1) {
  if (!actx || !buffers[name] || silent) return;
  const now = actx.currentTime;
  if (name in lastPlay) { // 同一種聲音連發時間隔開，避免機關槍
    if (now - lastPlay[name] < 0.045) return;
    lastPlay[name] = now;
  }
  const src = actx.createBufferSource(), g = actx.createGain();
  src.buffer = buffers[name];
  src.playbackRate.value = rate;
  g.gain.value = gain;
  src.connect(g).connect(bus);
  src.start();
  plays[name] = (plays[name] || 0) + 1;
}
// 只看法線方向的撞擊速度：滾動時不算，弧線是多段組成才不會一路嗒嗒響
function impactSpeed(pair) {
  const { bodyA: a, bodyB: b, collision: { normal: n } } = pair;
  return Math.abs((a.velocity.x - b.velocity.x) * n.x + (a.velocity.y - b.velocity.y) * n.y);
}
function collisionSound(pair) {
  const A = pair.bodyA.plugin.ball, B = pair.bodyB.plugin.ball;
  if (!A && !B) return;
  const v = impactSpeed(pair);
  if (v < 1.6) return;
  const gain = Math.min(1, (v / 16) ** 1.1);
  const jitter = 1 + ((hitCount++ * 37) % 7 - 3) * 0.012; // 每次音高略不同，不會像同一個聲音重播
  const ev = A || B;
  if (A && B) play('click', 0.2 + gain * 0.6, (A.hero || B.hero ? 0.8 : 1.15) * jitter);
  else if (ev.hero) play('land', 0.25 + gain * 0.75, 0.62 * jitter);
  else play('land', 0.12 + gain * 0.6, LAYER_RATE[ev.layer] * jitter);
}

// ---- 物理世界 ----
let engine, balls = [], arcBodies = [], nextEvent = 0, simT = 0, drag = null;

function buildWorld() {
  engine = Engine.create({ positionIterations: 10, velocityIterations: 8 });
  engine.gravity.y = params.gravity;
  arcBodies = [];
  LAYERS.forEach((L, li) => {
    const n = Math.ceil(Math.PI * L.R / 16);
    const seg = Math.PI * L.R / n * 1.2;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * i / n;
      const b = Bodies.rectangle(CX + L.R * Math.cos(a), CY + L.R * Math.sin(a), seg, TUBE,
        { isStatic: true, angle: a + Math.PI / 2, friction: 1, restitution: 0, label: 'arc', plugin: { layer: li } });
      arcBodies.push(b);
    }
    for (const s of [-1, 1]) {
      arcBodies.push(Bodies.circle(CX + s * L.R, CY, TUBE / 2,
        { isStatic: true, friction: 1, restitution: 0, label: 'arc', plugin: { layer: li } }));
    }
  });
  const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 1, label: 'wall' });
  Composite.add(engine.world, [...arcBodies,
    wall(W / 2, H + 40, W + 400, 80), wall(-40, 0, 80, H * 4), wall(W + 40, 0, 80, H * 4), wall(W / 2, -760, W + 400, 80)]);
  Events.on(engine, 'collisionStart', (e) => {
    for (const p of e.pairs) {
      collisionSound(p);
      const ball = p.bodyA.plugin.ball ? p.bodyA : p.bodyB.plugin.ball ? p.bodyB : null;
      const other = ball === p.bodyA ? p.bodyB : p.bodyA;
      if (ball && !ball.plugin.landed && other.label === 'arc') {
        ball.plugin.landed = true;
        flash[other.plugin.layer] = ball.plugin.ball.hero ? 2.2 : 1;
      }
    }
  });
}

function spawn(ev) {
  const body = Bodies.circle(ev.x, -ev.r - 30, ev.r, {
    restitution: params.bounce, friction: params.friction, frictionStatic: 0.3,
    frictionAir: params.air, density: 0.0012, label: 'ball', plugin: { ball: ev },
  });
  Composite.add(engine.world, body);
  const view = viewFor(ev);
  view.group.visible = true;
  balls.push({ body, ev, view });
  refreshChips();
}

function stepPhysics() {
  if (drag) drag.c.stiffness = 0.05 * params.pull;
  Engine.update(engine, FIXED);
  simT += FIXED / 1000;
  for (const b of balls) { // 限速，避免拖得太猛穿牆
    const v = b.body.velocity, s = Math.hypot(v.x, v.y);
    if (s > 42) Body.setVelocity(b.body, { x: v.x * 42 / s, y: v.y * 42 / s });
  }
}

function dueEvents(t) {
  while (nextEvent < EVENTS.length && t >= EVENTS[nextEvent].t - LEAD) spawn(EVENTS[nextEvent++]);
}

// 跳播／重播：清空後從 0 重新模擬到目標時間，結果與正常播放相同
function rebuildTo(t) {
  endDrag();
  for (const b of balls) b.view.group.visible = false;
  balls = []; nextEvent = 0; simT = 0;
  silent = true; // 快轉重算時不出聲
  buildWorld();
  for (let i = 0, n = Math.round(t * 120); i < n; i++) { dueEvents(i / 120); stepPhysics(); }
  dueEvents(t);
  silent = false;
  flash.fill(0);
  refreshChips();
}

// ---- Three.js 場景 ----
const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: $('gl') });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const FOV = 14;
const camera = new THREE.PerspectiveCamera(FOV, W / H, 100, 12000);
camera.position.z = (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;

const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
sun.position.set(-260, 420, 1500);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -760, right: 760, top: 760, bottom: -760, near: 100, far: 3200 });
sun.shadow.radius = 10;
sun.shadow.bias = -0.0006;
scene.add(sun);

const tx = (x) => x - W / 2, ty = (y) => H / 2 - y;
const flash = [0, 0, 0];
const arcMats = [];

function wallTexture() {
  const c = document.createElement('canvas');
  c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.fillStyle = '#FFF6E6'; g.fillRect(0, 0, W, H);
  LAYERS.forEach((L) => { // 洋蔥剖面：由外往內一層層疊色
    g.beginPath(); g.arc(CX, CY, L.R, 0, Math.PI); g.closePath();
    g.fillStyle = L.band; g.fill();
  });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 46px "LINE Seed TW"';
  LAYERS.forEach((L) => {
    g.fillStyle = L.color;
    g.fillText(L.key, CX - L.R, CY - 44);
    g.fillText(L.key, CX + L.R, CY - 44);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function buildStage() {
  // 牆面保持原色，陰影另用一層 ShadowMaterial 疊上去，才不會整面變暗
  const Z = -60, k = 1 + 60 / camera.position.z;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshBasicMaterial({ map: wallTexture(), toneMapped: false }));
  wall.position.z = Z;
  wall.scale.setScalar(k * 1.002);
  scene.add(wall);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.2, H * 1.2),
    new THREE.ShadowMaterial({ opacity: 0.2, color: 0x3a2c1c }));
  shade.position.z = Z + 1;
  shade.receiveShadow = true;
  scene.add(shade);

  LAYERS.forEach((L, i) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: L.color, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15,
      emissive: L.color, emissiveIntensity: 0,
    });
    arcMats[i] = m;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(L.R, TUBE / 2, 28, 180, Math.PI), m);
    arc.rotation.z = Math.PI; // 開口朝上
    arc.position.set(tx(CX), ty(CY), 0);
    arc.castShadow = true;
    scene.add(arc);
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(TUBE / 2, 24, 16), m);
      cap.position.set(tx(CX + s * L.R), ty(CY), 0);
      cap.castShadow = true;
      scene.add(cap);
    }
  });
}

function hash(s) { let h = 7; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; }

function swirlTexture(color, seed) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 1024, 512);
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 12; i++) {
    const y0 = rnd() * 512, amp = 30 + rnd() * 90, k = 1 + Math.floor(rnd() * 3), ph = rnd() * 6.28;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 8) {
      const y = y0 + amp * Math.sin(x / 1024 * 6.283 * k + ph);
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.lineWidth = 8 + rnd() * 34;
    g.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,.55)' : i % 3 === 1 ? 'rgba(255,246,230,.28)' : 'rgba(40,30,60,.14)';
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function labelTexture(lines, hero) {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(longest >= 3 ? 112 : 142, 300 / lines.length * 1.05);
  g.font = `800 ${size}px "LINE Seed TW"`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  lines.forEach((l, i) => {
    const y = S / 2 + (i - (lines.length - 1) / 2) * size * 1.12;
    g.lineWidth = hero ? 26 : 22;
    g.strokeStyle = 'rgba(43,42,51,.88)';
    g.strokeText(l, S / 2, y);
    g.fillStyle = '#FFFFFF';
    g.fillText(l, S / 2, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const views = new Map();
const sphereGeo = new THREE.SphereGeometry(1, 56, 40);
function viewFor(ev) {
  if (views.has(ev)) return views.get(ev);
  const group = new THREE.Group();
  const spin = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    map: swirlTexture(LAYERS[ev.layer].color, hash(ev.text.join(''))),
    roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, metalness: 0,
    emissive: 0xffffff, emissiveIntensity: 0,
  });
  const ball = new THREE.Mesh(sphereGeo, mat);
  ball.castShadow = true;
  const h = hash(ev.text[0]);
  ball.rotation.set((h % 628) / 100, (h % 311) / 100, 0); // 每顆紋路方向不同
  spin.add(ball);
  spin.scale.setScalar(ev.r);
  group.add(spin);
  // 字印在球上，跟著球一起轉（見 draw）
  const label = new THREE.Sprite(new THREE.SpriteMaterial({
    map: labelTexture(ev.text, ev.hero), transparent: true, toneMapped: false, depthTest: false,
  }));
  label.scale.setScalar(ev.r * 2.05);
  label.position.z = ev.r + 1;
  label.renderOrder = 10;
  group.add(label);
  group.visible = false;
  scene.add(group);
  const v = { group, spin, mat, label };
  views.set(ev, v);
  return v;
}

function draw() {
  for (const b of balls) {
    const { x, y } = b.body.position;
    b.view.group.position.set(tx(x), ty(y), 0);
    b.view.spin.rotation.z = -b.body.angle;
    b.view.label.material.rotation = -b.body.angle;
    b.view.mat.emissiveIntensity = drag && drag.ball === b ? 0.1 : 0;
  }
  flash.forEach((f, i) => {
    arcMats[i].emissiveIntensity = f * 0.55;
    flash[i] = Math.max(0, f - 0.035);
  });
  renderer.render(scene, camera);
}

// 整頁依視窗等比縮放：橫窗左右並排，直窗上下排
let scale = 1;
function fit() {
  const app = $('app'), vw = innerWidth, vh = innerHeight, port = vw / vh < 0.85;
  app.classList.toggle('port', port);
  const DW = port ? 1000 : 1640, DH = port ? 1640 : 1000;
  scale = Math.min(vw / DW, vh / DH);
  app.style.transform = `translate(${(vw - DW * scale) / 2}px, ${(vh - DH * scale) / 2}px) scale(${scale})`;
  renderer.setPixelRatio(Math.min(2, Math.max(1, devicePixelRatio * scale)));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
}

// ---- 拖曳 ----
function worldPos(e) {
  const r = stage.getBoundingClientRect();
  return {
    x: Math.max(10, Math.min(W - 10, (e.clientX - r.left) / r.width * W)),
    y: Math.max(10, Math.min(H - 10, (e.clientY - r.top) / r.height * H)),
  };
}
function ballAt(p) {
  let best = null, bd = Infinity;
  for (const b of balls) {
    const d = Math.hypot(b.body.position.x - p.x, b.body.position.y - p.y) - b.ev.r;
    if (d < 14 && d < bd) { best = b; bd = d; }
  }
  return best;
}
function endDrag() {
  if (!drag) return;
  Composite.remove(engine.world, drag.c);
  drag = null;
  stage.classList.remove('dragging');
}
stage.addEventListener('pointerdown', (e) => {
  const p = worldPos(e), ball = ballAt(p);
  if (!ball) return;
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  const c = Constraint.create({ pointA: p, bodyB: ball.body, pointB: { x: 0, y: 0 }, length: 0, stiffness: 0.05 * params.pull, damping: 0.12 });
  Composite.add(engine.world, c);
  drag = { c, ball };
  stage.classList.add('dragging');
});
stage.addEventListener('pointermove', (e) => {
  const p = worldPos(e);
  if (drag) drag.c.pointA = p;
  else stage.classList.toggle('can-grab', !!ballAt(p));
});
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, endDrag);

// ---- 介面 ----
const seek = $('seek'), playBtn = $('play');
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let subIdx = -2;

function refreshChips() {
  LAYERS.forEach((L, i) => {
    const on = balls.filter((b) => b.ev.layer === i);
    const row = $(`layer${i}`);
    row.classList.toggle('on', on.length > 0);
    row.querySelector('.chips').textContent = on.length ? on.map((b) => b.ev.text.join('')).join('、') : '';
  });
}
function updateUI(t) {
  if (!seeking) seek.value = t;
  $('time').textContent = `${fmt(t)} / ${fmt(audio.duration || 39)}`;
  const i = SUBS.findIndex((s) => t >= s.s - 0.02 && t < s.e + 0.04);
  if (i !== subIdx) { subIdx = i; $('sub').textContent = i >= 0 ? SUBS[i].t : ''; }
}
function setPlayLabel() {
  playBtn.textContent = audio.paused ? (audio.ended ? '重播' : '播放') : '暫停';
}
async function toggle() {
  initAudio();
  if (audio.paused) {
    if (audio.ended) audio.currentTime = 0;
    await audio.play();
  } else audio.pause();
}
playBtn.onclick = toggle;
$('restart').onclick = () => { audio.currentTime = 0; rebuildTo(0); };
audio.addEventListener('play', setPlayLabel);
audio.addEventListener('pause', setPlayLabel);
audio.addEventListener('ended', setPlayLabel);
audio.addEventListener('loadedmetadata', () => { seek.max = audio.duration; });

let seeking = false;
seek.addEventListener('input', () => { seeking = true; updateUI(+seek.value); });
seek.addEventListener('change', () => { audio.currentTime = +seek.value; seeking = false; rebuildTo(+seek.value); });
addEventListener('pointerdown', initAudio);
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
});

const sliders = {
  gravity: (v) => { engine.gravity.y = v; },
  bounce: (v) => balls.forEach((b) => { b.body.restitution = v; }),
  friction: (v) => balls.forEach((b) => { b.body.friction = v; }),
  air: (v) => balls.forEach((b) => { b.body.frictionAir = v; }),
  pull: () => {},
  sfx: (v) => { if (bus) bus.gain.value = v; },
};
const DEFAULTS = { ...params };
function bindSlider(k) {
  const el = $(`p-${k}`), out = $(`v-${k}`);
  el.value = params[k]; out.textContent = (+params[k]).toFixed(k === 'air' ? 3 : 2);
  el.oninput = () => {
    params[k] = +el.value;
    out.textContent = params[k].toFixed(k === 'air' ? 3 : 2);
    sliders[k](params[k]);
  };
}
$('reset').onclick = () => {
  Object.assign(params, DEFAULTS);
  for (const k in sliders) { bindSlider(k); sliders[k](params[k]); }
};

// ---- 主迴圈 ----
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(now - last, 50);
  last = now;
  while (acc >= FIXED) { acc -= FIXED; stepPhysics(); }
  dueEvents(audio.currentTime);
  updateUI(audio.currentTime);
  draw();
  requestAnimationFrame(loop);
}

async function main() {
  await Promise.all([document.fonts.load('800 46px "LINE Seed TW"', '外中內'), document.fonts.ready]);
  buildWorld();
  buildStage();
  for (const k in sliders) bindSlider(k);
  refreshChips();
  fit();
  addEventListener('resize', fit);
  window.__mb = { // 測試用
    get balls() { return balls; }, EVENTS, rebuildTo, stepPhysics, dueEvents, LAYERS, CX, CY, params, plays, get actx() { return actx; }, buffers,
  };
  requestAnimationFrame((t) => { last = t; loop(t); });
}
main();
