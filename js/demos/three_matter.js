/* ===== 3D 與物理：Three.js（立體場景）、Matter.js（2D 物理碰撞） =====
   兩個套件都放在 js/vendor（three-0.149.0.min.js、matter-0.19.0.min.js），離線可用。
   逐格渲染規則一樣：畫面只由時間 t 決定。
   - Three.js：每格依 t 設定旋轉、弧線長度後 renderer.render，再把它的 canvas 當成 Pixi 貼圖更新。
   - Matter.js：建立場景時就用固定步長（1/60 秒）把整段物理先算完存起來，播放或渲染時依 t 取位置，
     所以可以任意跳轉，每次輸出結果都一樣。 */
(() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p); };
  const outBack = p => { p = clamp(p); const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const DEG = Math.PI / 180;
  const ll = s => { const m = String(s).split(/[｜|]/); const [lon, lat] = (m[1] || '').split(/[,，]/).map(Number); return { name: m[0].trim(), lon, lat }; };

  /* =================================================================
     1. 3D 地球儀宣教路線（Three.js）
     ================================================================= */
  MG.add({
    id: 'globe-routes-3d', cat: 'tech3d', title: '3D 地球儀宣教路線', sub: 'Three.js 立體地球：從起點拉出弧線飛到各地，地球跟著轉、地名跟著標記走',
    use: '國度報導、宣教專題、海外頻道介紹、特會巡迴地點', fit: '好消息國度瞭望、華人走進世界 宣教腳蹤、國度視野 好消息會客室',
    dur: 10, hold: 1.2, alpha: true, bg: 'bg_news', theme: 'kingdom', font: 'line', tags: ['Three.js', '3D 地球', '大圓弧線', '3D→2D 地名投影'],
    fields: [
      { k: 'tag', label: '小標', v: '國度報導' },
      { k: 'title', label: '標題', v: 'GOOD TV 海外頻道' },
      { k: 'sub', label: '副標', v: '把好消息傳到世界各地' },
      { k: 'origin', label: '起點（名稱｜經度,緯度）', v: '台北｜121.5,25.0' },
      { k: 'places', label: '目的地（每行：名稱｜經度,緯度）', type: 'textarea', v: '東京｜139.7,35.7\n雅加達｜106.8,-6.2\n洛杉磯｜-118.2,34.0\n耶路撒冷｜35.2,31.8' },
    ],
    prompt: `1. 0–1.2 秒：立體地球從 0.7 倍放大進場（back.out），同時從側面轉到起點；左側小標、標題、副標依序淡入上滑。
2. 地球用海岸線資料畫成貼圖：海洋為主色深色，陸地為副色，外圈加大氣光暈（Fresnel 邊緣光）。
3. 每個目的地間隔 1.5 秒：從起點沿大圓拉出弧線（高度依距離），線頭帶發光小球，地球同步轉到這一段的中點。
4. 弧線到達時，目的地出現脈衝光圈，地名膠囊標籤（2D 文字）跟著 3D 座標投影移動，轉到背面時淡出。
5. 全部畫完後地球慢慢自轉；所有動態只由時間 t 決定，可逐格輸出透明 MOV。`,
    async build(s, f, t, tl, h) {
      const { W, H } = h;
      const origin = ll(f.origin), dests = h.lines(f.places).map(ll).filter(p => isFinite(p.lon) && isFinite(p.lat)).slice(0, 8);
      /* ---- Three.js 場景 ---- */
      const cv = document.createElement('canvas');
      const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      R.setPixelRatio(1); R.setSize(W, H, false); R.setClearColor(0x000000, 0);
      h.own({ destroy() { R.dispose(); R.forceContextLoss(); } });
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
      cam.position.set(0, 0, 8.6);
      scene.add(new THREE.AmbientLight(0xffffff, .78));
      const sun = new THREE.DirectionalLight(0xffffff, .42); sun.position.set(-4, 3, 6); scene.add(sun);
      const RAD = 1.5, holder = new THREE.Group(), globe = new THREE.Group();
      holder.position.x = 1.55; holder.add(globe); scene.add(holder);
      /* 貼圖：等距圓柱投影，經度 -180→180 對應 x 0→寬 */
      const tw = 2048, th = 1024, tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
      const x = tc.getContext('2d');
      const sea = h.mix(t.c1, 0x020814, .45), land = h.mix(t.c2, 0xFFFFFF, .25);
      x.fillStyle = h.css(sea); x.fillRect(0, 0, tw, th);
      x.strokeStyle = h.css(0xFFFFFF, .07); x.lineWidth = 2;
      for (let lo = -180; lo <= 180; lo += 20) { x.beginPath(); x.moveTo((lo + 180) / 360 * tw, 0); x.lineTo((lo + 180) / 360 * tw, th); x.stroke(); }
      for (let la = -80; la <= 80; la += 20) { x.beginPath(); x.moveTo(0, (90 - la) / 180 * th); x.lineTo(tw, (90 - la) / 180 * th); x.stroke(); }
      x.beginPath();
      for (const r of window.WORLD_LAND || []) { x.moveTo((r[0] + 180) / 360 * tw, (90 - r[1]) / 180 * th); for (let i = 2; i < r.length; i += 2) x.lineTo((r[i] + 180) / 360 * tw, (90 - r[i + 1]) / 180 * th); x.closePath(); }
      x.fillStyle = h.css(land); x.fill('evenodd'); x.strokeStyle = h.css(h.mix(land, 0xFFFFFF, .5), .8); x.lineWidth = 2; x.stroke();
      const map = new THREE.CanvasTexture(tc); map.anisotropy = 4;
      globe.add(new THREE.Mesh(new THREE.SphereGeometry(RAD, 96, 64), new THREE.MeshPhongMaterial({ map, shininess: 6, specular: 0x1a2230 })));
      /* 大氣光暈（Fresnel） */
      const glowC = new THREE.Color(h.hex(h.mix(t.c2, 0xFFFFFF, .35)));
      holder.add(new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.16, 64, 48), new THREE.ShaderMaterial({
        uniforms: { c: { value: glowC } }, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 c; varying vec3 vN; void main(){ float k = pow(clamp(0.66 - dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 3.2); gl_FragColor = vec4(c, k * 0.7); }',
      })));
      const v3 = (lon, lat, r = RAD) => { const ph = (90 - lat) * DEG, th2 = (lon + 180) * DEG; return new THREE.Vector3(-r * Math.sin(ph) * Math.cos(th2), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th2)); };
      const Z = new THREE.Vector3(0, 0, 1);   // 光圈平面的法線，轉成朝地表外
      const lumA = ((t.acc >> 16 & 255) * .3 + (t.acc >> 8 & 255) * .59 + (t.acc & 255) * .11);
      const acc = new THREE.Color(h.hex(lumA > 180 ? 0xFFC34D : t.acc));   // 強調色太淺（例如國度視野的淺藍）時改用金色，弧線才看得清楚
      /* 弧線：大圓插值＋抬高 */
      const T0 = 1.6, GAP = 1.7, FLY = 1.15;
      const arcs = dests.map((d, i) => {
        const a = v3(origin.lon, origin.lat).normalize(), b = v3(d.lon, d.lat).normalize(), ang = a.angleTo(b);
        const pts = []; for (let k = 0; k <= 80; k++) {
          const u = k / 80, p = new THREE.Vector3().copy(a).multiplyScalar(Math.sin((1 - u) * ang) / Math.sin(ang)).add(b.clone().multiplyScalar(Math.sin(u * ang) / Math.sin(ang)));
          pts.push(p.normalize().multiplyScalar(RAD * (1.005 + (.12 + .3 * ang / Math.PI) * Math.sin(Math.PI * u))));
        }
        const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 120, .014, 8, false);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: acc })); globe.add(mesh);
        const head = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); globe.add(head);
        const ring = new THREE.Mesh(new THREE.RingGeometry(.05, .075, 40), new THREE.MeshBasicMaterial({ color: acc, transparent: true, side: THREE.DoubleSide }));
        /* 地球轉向的目標偏向目的地，遠距離（例如洛杉磯）到達時地名才不會在地球邊緣 */
        const pos = v3(d.lon, d.lat, RAD * 1.004); ring.position.copy(pos); ring.quaternion.setFromUnitVectors(Z, pos.clone().normalize()); globe.add(ring);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 10), new THREE.MeshBasicMaterial({ color: acc })); dot.position.copy(pos); globe.add(dot);
        const mid = a.clone().lerp(b, .62).normalize(), midLon = Math.atan2(mid.z, -mid.x) / DEG - 180;
        return { d, curve, geo, mesh, head, ring, dot, pos, start: T0 + i * GAP, midLon, midLat: Math.asin(mid.y) / DEG };
      });
      const oPos = v3(origin.lon, origin.lat, RAD * 1.004);
      const oDot = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); oDot.position.copy(oPos); globe.add(oDot);
      const oRing = new THREE.Mesh(new THREE.RingGeometry(.07, .1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }));
      oRing.position.copy(oPos); oRing.quaternion.setFromUnitVectors(Z, oPos.clone().normalize()); globe.add(oRing);
      /* 地球朝向：關鍵影格（經度、緯度傾角），兩點之間 smoothstep，經度走最短方向 */
      const keys = [{ t: 0, lon: origin.lon - 70, lat: 10 }, { t: 1.2, lon: origin.lon, lat: Math.max(-20, Math.min(35, origin.lat)) }];
      arcs.forEach(a => { const k = { lon: a.midLon, lat: Math.max(-25, Math.min(35, a.midLat)) }; keys.push({ t: a.start + FLY * .85, ...k }, { t: a.start + GAP + .15, ...k }); });   // 轉到這段中點後停住，讓地名看得到
      keys.push({ t: T0 + arcs.length * GAP + 1.2, lon: (keys[keys.length - 1].lon) + 25, lat: keys[keys.length - 1].lat });
      for (let i = 1; i < keys.length; i++) { let d = keys[i].lon - keys[i - 1].lon; while (d > 180) d -= 360; while (d < -180) d += 360; keys[i].lon = keys[i - 1].lon + d; }
      const face = tt => {
        if (tt <= keys[0].t) return keys[0];
        for (let i = 1; i < keys.length; i++) if (tt <= keys[i].t) { const k = smooth((tt - keys[i - 1].t) / (keys[i].t - keys[i - 1].t)); return { lon: keys[i - 1].lon + (keys[i].lon - keys[i - 1].lon) * k, lat: keys[i - 1].lat + (keys[i].lat - keys[i - 1].lat) * k }; }
        const L = keys[keys.length - 1]; return { lon: L.lon + (tt - L.t) * 3, lat: L.lat };
      };
      /* ---- Pixi：Three 畫面當貼圖、左側標題、地名標籤 ---- */
      const tex = h.own(PIXI.Texture.from(cv)), spr = new PIXI.Sprite(tex); s.addChild(spr);
      const tag = h.T(f.tag, 34, { w: 700, fill: t.ink === 0xFFFFFF ? 0xFFFFFF : t.ink, anchor: [0, .5] });
      const tagBox = new PIXI.Container(); const tb = h.R(tag.width + 48, 58, t.acc === 0xFFFFFF ? t.c2 : t.acc, { r: 29 }); tb.y = -29; tag.x = 24; tagBox.addChild(tb, tag);
      const tagIsLight = (t.acc === 0xFFFFFF); if (!tagIsLight) tag.style.fill = 0x0B1B3F;
      const title = h.T(f.title, 84, { w: 800, anchor: [0, .5], shadow: true, wrap: 760, align: 'left' });
      const sub = h.T(f.sub, 38, { w: 500, anchor: [0, .5], fill: 0xE6EEFF, shadow: true, wrap: 760, align: 'left' });
      const L = new PIXI.Container(); L.x = 130; L.y = H / 2; s.addChild(L);
      tagBox.y = -title.height / 2 - 70; title.y = 0; sub.y = title.height / 2 + 46; L.addChild(tagBox, title, sub);
      tl.fromTo(tagBox, { alpha: 0, y: tagBox.y + 30 }, { alpha: 1, y: tagBox.y, duration: .6, ease: 'power3.out' }, .3)
        .fromTo(title, { alpha: 0, y: 30 }, { alpha: 1, y: 0, duration: .7, ease: 'power3.out' }, .45)
        .fromTo(sub, { alpha: 0, y: sub.y + 30 }, { alpha: 1, y: sub.y, duration: .7, ease: 'power3.out' }, .65);
      const label = (name, big) => {
        const c = new PIXI.Container(), tx = h.T(name, big ? 36 : 32, { w: 800, fill: 0x0B1B3F, anchor: [0, .5] });
        const bg = h.R(tx.width + 36, big ? 56 : 50, 0xFFFFFF, { r: big ? 28 : 25, a: .95 }); bg.y = -(big ? 28 : 25); tx.x = 18;
        const stem = h.R(4, 26, 0xFFFFFF, { r: 2 }); stem.x = 2; stem.y = 4; c.addChild(stem, bg, tx); s.addChild(c); return c;
      };
      const oLab = label(origin.name, true), labs = arcs.map(a => label(a.d.name, false));
      const wp = new THREE.Vector3(), nrm = new THREE.Vector3(), camDir = new THREE.Vector3();
      const place = (lab, local, alpha) => {
        wp.copy(local).applyMatrix4(globe.matrixWorld); nrm.copy(wp).sub(holder.position).normalize();
        camDir.copy(cam.position).sub(wp).normalize(); const facing = nrm.dot(camDir);
        const p = wp.clone().project(cam); lab.x = (p.x + 1) / 2 * W + 14; lab.y = (1 - p.y) / 2 * H - 36;
        lab.alpha = alpha * clamp((facing - .12) / .25);
      };
      h.tick(tt => {
        const intro = outBack(tt / 1.2), fc = face(tt);
        holder.scale.setScalar(.7 + .3 * intro);
        globe.rotation.set(fc.lat * DEG, -(fc.lon + 90) * DEG, 0, 'XYZ');
        const pulse = k => 1 + .9 * ((tt * .9 + k) % 1);
        oRing.scale.setScalar(pulse(0)); oRing.material.opacity = 1 - ((tt * .9) % 1);
        arcs.forEach((a, i) => {
          const p = clamp((tt - a.start) / FLY), e = 1 - Math.pow(1 - p, 2.2);
          a.geo.setDrawRange(0, Math.floor(e * 120) * 8 * 6); a.mesh.visible = p > 0;
          a.head.visible = p > 0 && p < 1; if (a.head.visible) a.head.position.copy(a.curve.getPointAt(e));
          const arr = clamp((tt - a.start - FLY) / .35);
          a.dot.visible = a.ring.visible = arr > 0; a.dot.scale.setScalar(outBack(arr));
          a.ring.scale.setScalar(pulse(i * .23) * arr); a.ring.material.opacity = arr * (1 - ((tt * .9 + i * .23) % 1));
        });
        holder.updateMatrixWorld(true);
        R.render(scene, cam); tex.source.update();
        place(oLab, oPos, clamp((tt - .9) / .4));
        arcs.forEach((a, i) => place(labs[i], a.pos, clamp((tt - a.start - FLY) / .35)));
      });
      tl.set({}, {}, 10);
    },
  });

  /* =================================================================
     2. PNG 物件掉落堆疊（Matter.js）
     ================================================================= */
  const SETS = {
    '音樂（樂器、音符、唱片）': ['music/gold_notes', 'music/vinyl', 'music/cassette', 'music/ribbon_mic', 'music/violin', 'music/guitar', 'music/piano_keys', 'music/record_sleeve'],
    '兒少（積木、星星、蠟筆）': ['kids/star', 'kids/toy_blocks', 'kids/crayons', 'kids/picture_book', 'kids/paper_plane', 'kids/rainbow', 'kids/chalkboard'],
    '混合（音樂＋兒少）': ['music/gold_notes', 'music/vinyl', 'kids/star', 'kids/toy_blocks', 'music/cassette', 'kids/crayons', 'music/violin', 'kids/picture_book'],
  };
  const ROUND = new Set(['music/vinyl', 'kids/star']);
  const SIZE = { 'music/guitar': 360, 'music/violin': 300, 'music/piano_keys': 210, 'kids/balloons': 300, 'kids/rainbow': 210, 'music/vinyl': 230 };   // 物件高度（px），未列的用預設
  const url = id => `assets/materials/${id}.png`;
  MG.add({
    id: 'physics-drop-png', cat: 'tech3d', title: 'PNG 物件掉落堆疊', sub: 'Matter.js 物理：AI 生成的去背物件從天而降，撞到標題卡彈開、在地面堆疊',
    use: '節目片頭、單元開場、歌曲資訊卡、兒少節目轉場', fit: '為祢唱新歌、你喜歡過的詩歌、經典音樂河、小珍珠與阿達叔叔、神奇故事屋',
    dur: 7, hold: 1.2, alpha: true, bg: 'bg_stage', theme: 'hymn', font: 'line', tags: ['Matter.js', '物理碰撞', '去背 PNG', '預先模擬'],
    fields: [
      { k: 'set', label: '素材組', type: 'select', options: Object.keys(SETS), v: Object.keys(SETS)[0] },
      { k: 'title', label: '標題', v: '為祢唱新歌' },
      { k: 'sub', label: '副標（歌名・演唱者）', v: '本週主題曲｜演唱：敬拜團' },
      { k: 'n', label: '物件數量（6–30）', type: 'num', v: '18' },
    ],
    assets: f => SETS[f.set] ? SETS[f.set].map(url) : SETS[Object.keys(SETS)[0]].map(url),
    prompt: `1. 0.2 秒：標題卡（主色底、白字，強調色細條）彈出放大進場（back.out），固定在畫面中上方，當作物理世界裡的靜止障礙物。
2. 0.8 秒起：去背 PNG 物件每 0.15 秒從畫面上方左右兩側落下，帶隨機旋轉與水平初速（固定種子）。
3. 物理：重力 1.4、彈性 0.35、摩擦 0.6；圓形物件（唱片、星星）用圓形碰撞，其餘用矩形；撞到標題卡會彈開，最後在地面堆疊。
4. 整段物理在建立時用 1/60 秒固定步長先算完，播放時依時間取位置，可逐格輸出透明 MOV。
5. 5.6 秒：標題卡輕微彈跳一下收尾。`,
    async build(s, f, t, tl, h) {
      const { W, H } = h, M = Matter, ids = SETS[f.set] || SETS[Object.keys(SETS)[0]];
      const N = Math.max(6, Math.min(30, parseInt(f.n) || 18)), rnd = MG.rng(11);
      /* 標題卡 */
      const card = new PIXI.Container(); const tt = h.T(f.title, 92, { w: 800, fill: t.ink, anchor: [.5, .5] });
      const st = h.T(f.sub, 38, { w: 700, fill: h.mix(t.ink, t.c1, .15), anchor: [.5, .5] });
      const cw = Math.max(tt.width, st.width) + 140, ch = 260;
      const bg = h.R(cw, ch, t.c1, { r: 34, c: true }); const bar = h.R(cw - 80, 10, t.acc === 0xFFFFFF ? t.c2 : t.acc, { r: 5, c: true }); bar.y = ch / 2 - 30;
      tt.y = -40; st.y = 54; card.addChild(bg, bar, tt, st); card.x = W / 2; card.y = H * .34; s.addChild(card);
      tl.fromTo(card, { alpha: 0, sc: .5 }, { alpha: 1, sc: 1, duration: .6, ease: 'back.out(1.7)' }, .2)
        .to(card, { sc: 1.05, duration: .18, ease: 'power2.out' }, 5.6).to(card, { sc: 1, duration: .5, ease: 'elastic.out(1,.5)' }, 5.78);
      /* 物理世界 */
      const eng = M.Engine.create({ gravity: { x: 0, y: 1.4 } }); eng.positionIterations = 10; eng.velocityIterations = 8;
      const ground = H - 24;
      M.Composite.add(eng.world, [
        M.Bodies.rectangle(W / 2, ground + 60, W * 2, 120, { isStatic: true, friction: .8 }),
        M.Bodies.rectangle(-60, H / 2, 120, H * 3, { isStatic: true }), M.Bodies.rectangle(W + 60, H / 2, 120, H * 3, { isStatic: true }),
        M.Bodies.rectangle(card.x, card.y, cw, ch, { isStatic: true, chamfer: { radius: 30 }, restitution: .4 }),
      ]);
      const objs = [];
      for (let i = 0; i < N; i++) {
        const id = ids[i % ids.length], sp = h.img(url(id), { h: (SIZE[id] || 190) * (.85 + rnd() * .3) });
        sp.visible = false; s.addChild(sp);
        const w = sp.width * .86, hh = sp.height * .86, left = i % 2 === 0;
        const x0 = left ? 120 + rnd() * (card.x - cw / 2 - 220) : card.x + cw / 2 + 100 + rnd() * (W - (card.x + cw / 2) - 220);
        const opt = { restitution: .35, friction: .6, frictionAir: .008, angle: (rnd() - .5) * 1.2 };
        const body = ROUND.has(id) ? M.Bodies.circle(x0, -200, Math.min(w, hh) / 2, opt) : M.Bodies.rectangle(x0, -200, w, hh, opt);
        objs.push({ sp, body, at: Math.round((.8 + i * .15) * 60), vx: (left ? -1 : 1) * (1 + rnd() * 3), spin: (rnd() - .5) * .2 });
      }
      /* 預先模擬：每 1/60 秒記錄位置與角度 */
      const steps = Math.ceil(7.5 * 60) + 1, rec = objs.map(() => new Float32Array(steps * 3).fill(NaN));
      for (let k = 0; k < steps; k++) {
        objs.forEach(o => { if (k === o.at) { M.Composite.add(eng.world, o.body); M.Body.setVelocity(o.body, { x: o.vx, y: 4 }); M.Body.setAngularVelocity(o.body, o.spin); } });
        objs.forEach((o, i) => { if (k >= o.at) { rec[i][k * 3] = o.body.position.x; rec[i][k * 3 + 1] = o.body.position.y; rec[i][k * 3 + 2] = o.body.angle; } });
        M.Engine.update(eng, 1000 / 60);
      }
      M.Engine.clear(eng);
      h.tick(time => {
        const fk = time * 60, k0 = Math.min(steps - 2, Math.floor(fk)), u = clamp(fk - k0);
        objs.forEach((o, i) => {
          const r = rec[i], a = k0 * 3, b = a + 3;
          if (isNaN(r[a])) { o.sp.visible = false; return; }
          const bx = isNaN(r[b]) ? r[a] : r[a] + (r[b] - r[a]) * u, by = isNaN(r[b + 1]) ? r[a + 1] : r[a + 1] + (r[b + 1] - r[a + 1]) * u;
          o.sp.visible = true; o.sp.x = bx; o.sp.y = by; o.sp.rotation = isNaN(r[b + 2]) ? r[a + 2] : r[a + 2] + (r[b + 2] - r[a + 2]) * u;
        });
      });
      tl.set({}, {}, 7);
    },
  });
})();
