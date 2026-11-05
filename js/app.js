/* ===== 網站介面：範例牆、播放器、縮圖、渲染模式 ===== */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const BG = Object.fromEntries(Object.entries(MG.bgs).map(([k, v]) => [k, v.src]));
  const Q = new URLSearchParams(location.search);
  const RENDER = Q.get('render');
  if (!RENDER && window.SiteFX) { SiteFX.hero($('#heroFx')); SiteFX.intro($('.hero-in')); }

  /* ---------- 字型與資料 ---------- */
  await Promise.all(['400', '700', '800'].map(w => document.fonts.load(`${w} 40px "LINE Seed TW"`, '字A1')));
  await MG.loadThemes();
  const app = await MG.initApp();
  window.addEventListener('error', e => { window.__err = String(e.message || e); });

  const demos = MG.demos;
  const theme = k => MG.themes.find(t => t.key === k) || MG.themes[0];
  const font = k => MG.fonts.find(t => t.key === k) || MG.fonts[0];

  /* =================================================================
     渲染模式：tools/render.mjs 用 index.html?render=<id> 逐格擷取
     ================================================================= */
  if (RENDER) {
    document.body.innerHTML = ''; document.body.style.background = 'transparent';
    const demo = demos.find(d => d.id === RENDER);
    if (!demo) { window.__err = '找不到範例：' + RENDER; return; }
    const f = MG.defaults(demo);
    for (const [k, v] of Q) if (k.startsWith('f.')) f[k.slice(2)] = v.replace(/\\n/g, '\n');
    const sc = await MG.makeScene(demo, f, theme(Q.get('theme') || demo.theme), font(Q.get('font') || demo.font));
    const bgKey = Q.get('bg');
    if (bgKey && BG[bgKey]) {
      const tex = await PIXI.Assets.load(BG[bgKey]); const s = new PIXI.Sprite(tex);
      const k = Math.max(sc.W / tex.width, sc.H / tex.height); s.scale.set(k); s.x = (sc.W - tex.width * k) / 2; s.y = (sc.H - tex.height * k) / 2;
      app.stage.addChild(s);
    } else if (bgKey && /^[0-9a-f]{6}$/i.test(bgKey)) { app.renderer.background.color = parseInt(bgKey, 16); app.renderer.background.alpha = 1; }
    app.stage.addChild(sc.root); app.ticker.stop();
    document.body.appendChild(app.canvas);
    window.__scene = sc;
    window.__meta = { dur: sc.dur, hold: demo.hold, W: sc.W, H: sc.H, alpha: demo.alpha };
    window.frame = t => { sc.seek(t); app.renderer.render(app.stage); return app.canvas.toDataURL('image/png'); };
    window.__ready = true; return;
  }

  /* =================================================================
     範例牆
     ================================================================= */
  SiteFX.countUp($('#statDemos'), demos.length, 0, 'fx-stats');
  SiteFX.countUp($('#statCats'), MG.cats.filter(c => demos.some(d => d.cat === c.id)).length, .15, 'fx-stats');
  SiteFX.countUp($('#statThemes'), MG.themes.length, .3, 'fx-stats');
  SiteFX.glass('.stats > div');
  $('#buildInfo').textContent = `${demos.length} 個範例 · GSAP ${gsap.version} · PixiJS ${PIXI.VERSION}`;

  const assetList = (d, f = MG.defaults(d)) => [d.assets, d.anims].flatMap(v => (typeof v === 'function' ? v(f) : v) || []);
  const cardEls = new Map();
  function card(d) {
    const b = document.createElement('button'); b.className = 'card'; b.dataset.id = d.id;
    b.innerHTML = `<div class="thumb" style="background-image:url(${BG[d.bg] || ''})"><div class="ph">${d.title}</div>
      <span class="badge">${MG.cats.find(c => c.id === d.cat).name}</span>${d.ratio === '9:16' ? '<span class="ratio">9:16</span>' : ''}</div>
      <div class="meta"><b>${d.title}</b><span>${d.sub}</span><div class="tags">${d.cat === 'image' ? '<em class="tag img">AI 生圖素材</em>' : ''}${d.tags.slice(0, 3).map(t => `<em class="tag">${t}</em>`).join('')}</div></div>`;
    b.onclick = () => openViewer(demos.indexOf(d));
    SiteFX.cardHover(b);
    if (!cardEls.has(d.id)) cardEls.set(d.id, []);
    cardEls.get(d.id).push(b);
    const star = document.createElement('span'); star.className = 'favstar'; star.dataset.id = d.id; star.setAttribute('role', 'button');
    star.onclick = e => { e.stopPropagation(); toggleFav(d.id, star); };
    $('.thumb', b).appendChild(star);
    if (thumbUrls[d.id]) putThumb(b, d, thumbUrls[d.id]);
    return b;
  }
  const thumbUrls = {};
  function putThumb(el, d, url) { const th = el.querySelector('.thumb'); th.querySelector('.ph')?.remove(); th.querySelector('img')?.remove(); const im = new Image(); im.src = url; im.alt = d.title; th.prepend(im); }
  const gal = $('#gallery');
  /* 第一個項目：完整作品範例（獨立網頁，放在 assets/featured/，在播放視窗裡開啟） */
  const FEATURED = [{
    id: 'childhood-onion', title: '童年經驗 MG動畫範例', sub: '洋蔥圈彈珠：可以拖曳、有物理與音效的互動 MG（39 秒）',
    tags: ['長大就好', '物理彈珠', '互動', '含配音與音效'], thumb: 'assets/featured/childhood-onion-thumb.png', url: 'assets/featured/childhood-onion/index.html'
  }];
  {
    const sec = document.createElement('section'); sec.className = 'cat-sec'; sec.id = 'cat-featured';
    sec.innerHTML = `<h2>🌟 完整作品 <small>用同一套技術做出來的整支互動作品，點開直接玩</small></h2><div class="grid"></div>`;
    FEATURED.forEach(f => {
      const b = document.createElement('button'); b.className = 'card feat'; b.dataset.id = f.id; b.dataset.search = (f.title + f.sub + f.tags.join() + ' 完整作品 互動 童年經驗 彈珠 洋蔥圈').toLowerCase();
      b.innerHTML = `<div class="thumb"><img src="${f.thumb}" alt="${f.title}"><span class="badge">互動網頁</span><span class="playico">▶</span></div>
        <div class="meta"><b>${f.title}</b><span>${f.sub}</span><div class="tags">${f.tags.map(x => `<em class="tag">${x}</em>`).join('')}</div></div>`;
      b.onclick = () => openFeatured(f);
      SiteFX.cardHover(b);
      sec.querySelector('.grid').appendChild(b);
    });
    gal.appendChild(sec);
  }
  function openFeatured(f) {
    let m = document.getElementById('featModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'featModal'; m.hidden = true;
      m.innerHTML = `<div class="fm-top"><b id="fmTitle"></b><a id="fmOpen" target="_blank" rel="noopener">在新分頁開啟 ↗</a><button id="fmClose" type="button" aria-label="關閉">✕</button></div><iframe id="fmFrame" title="完整作品範例" allow="autoplay; fullscreen"></iframe>`;
      document.body.appendChild(m);
      const close = () => { m.hidden = true; $('#fmFrame').src = 'about:blank'; document.body.style.overflow = ''; };
      $('#fmClose', m).onclick = close;
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) close(); });
    }
    $('#fmTitle', m).textContent = f.title; $('#fmOpen', m).href = f.url; $('#fmFrame', m).src = f.url;
    m.hidden = false; document.body.style.overflow = 'hidden';
  }
  for (const c of MG.cats) {
    const list = demos.filter(d => d.cat === c.id); if (!list.length) continue;
    const sec = document.createElement('section'); sec.className = 'cat-sec'; sec.id = 'cat-' + c.id;
    sec.innerHTML = `<h2>${c.icon} ${c.name} <small>${c.desc}</small></h2><div class="grid"></div>`;
    list.forEach(d => sec.querySelector('.grid').appendChild(card(d)));
    gal.appendChild(sec);
  }
  { // AI 生圖段落再放一次圖片類範例
    const g = document.createElement('div'); g.className = 'grid';
    demos.filter(d => d.cat === 'image').forEach(d => g.appendChild(card(d)));
    $('#flowRow').appendChild(g);
  }
  /* 分類籤 + 搜尋 */
  const chips = $('#chips');
  const mk = (id, label, n) => { const b = document.createElement('button'); b.className = 'chip' + (id === 'all' ? ' on' : ''); b.dataset.cat = id; b.innerHTML = `${label}<small>${n}</small>`; chips.appendChild(b); };
  mk('all', '全部', demos.length);
  mk('featured', '🌟 完整作品', FEATURED.length);
  MG.cats.forEach(c => { const n = demos.filter(d => d.cat === c.id).length; if (n) mk(c.id, c.icon + ' ' + c.name, n); });
  mk('fav', '★ 我的精選', 0); chips.lastChild.classList.add('fav');
  let curCat = 'all';
  const movePill = SiteFX.pill(chips, '.chip.on');
  window.addEventListener('resize', () => movePill(true));
  chips.onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.cat === 'fav') { $('#favSec').scrollIntoView({ behavior: 'smooth' }); SiteFX.pop(b); return; }
    curCat = b.dataset.cat; chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); filter();
    movePill(); SiteFX.pop(b);
    $('#gallery').scrollIntoView({ behavior: 'smooth' });
  };
  /* 捲動浮現 */
  SiteFX.reveal('.card');
  SiteFX.reveal('.howto-grid > div, .flow li, .reuse-grid .panel, .tech-grid .panel', { y: 30 });
  SiteFX.headings('.cat-sec h2, .band h2');
  /* 網址 #cat-xxx（例如從 MG動態介紹 頁點進來）：區塊是動態產生的，建好後再捲過去，並亮起對應的分類籤 */
  const catHash = location.hash.match(/^#(cat-[\w-]+|favSec|imageflow|reuse|tech)$/);
  if (catHash) {
    const target = document.getElementById(catHash[1]);
    const toTarget = smooth => target && window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - 160, behavior: smooth ? 'smooth' : 'instant' });
    if (target) {
      setTimeout(() => toTarget(false), 200); setTimeout(() => toTarget(false), 1200);   // 第二次是等版面（字型、縮圖）穩定後再對位
      const chip = chips.querySelector(`.chip[data-cat="${catHash[1].replace('cat-', '')}"]`);
      if (chip) { curCat = chip.dataset.cat; chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === chip)); movePill(true); filter(); }
      if (!SiteFX.reduce) gsap.fromTo(target.querySelector('h2'), { color: '#FF8A2B' }, { color: '#16213A', duration: 2, delay: 1.3 });
    }
  }
  $('#search').oninput = filter;
  function filter() {
    const q = $('#search').value.trim().toLowerCase();
    gal.querySelectorAll('.cat-sec').forEach(sec => {
      const okCat = curCat === 'all' || sec.id === 'cat-' + curCat; let any = false;
      sec.querySelectorAll('.card').forEach(el => {
        const d = demos.find(x => x.id === el.dataset.id);
        const hit = !q || (d ? (d.title + d.sub + d.tags.join() + (d.use || '') + d.prompt) : (el.dataset.search || '')).toLowerCase().includes(q);
        el.hidden = !(okCat && hit); any ||= !el.hidden;
      });
      sec.hidden = !any;
    });
    window.ScrollTrigger && ScrollTrigger.refresh();
  }


  /* =================================================================
     收藏／我的精選：順序＝講解順序，可寫備註；存到 assets/favorites.json（用 啟動網站.bat 開啟時）
     ================================================================= */
  const FAVLS = 'goodtv-mg-favorites';
  let favs = [];            // [{id, note}]
  let favServer = true, favTimer;
  const isFav = id => favs.some(x => x.id === id);
  try {
    const r = await fetch('api/favorites', { cache: 'no-store' });
    if (!r.ok) throw 0; favs = (await r.json()).items || [];
  } catch { favServer = false; try { favs = JSON.parse(localStorage.getItem(FAVLS) || '[]'); } catch { favs = []; } }
  favs = favs.filter(x => demos.some(d => d.id === x.id));
  function saveFavs() {
    try { localStorage.setItem(FAVLS, JSON.stringify(favs)); } catch { }
    clearTimeout(favTimer);
    favTimer = setTimeout(() => { if (favServer) fetch('api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: favs }) }).catch(() => { }); }, 400);
  }
  function refreshStars() {
    document.querySelectorAll('.favstar').forEach(el => { const on = isFav(el.dataset.id); el.classList.toggle('on', on); el.textContent = on ? '★' : '☆'; el.title = on ? '取消收藏' : '加入我的精選'; });
    const vf = $('#vFav'); if (vf && cur >= 0) { const on = isFav(demos[cur].id); vf.classList.toggle('on', on); vf.textContent = on ? '★' : '☆'; }
    $('#navFavN').textContent = favs.length;
    const chip = chips.querySelector('.chip.fav small'); if (chip) chip.textContent = favs.length;
  }
  function toggleFav(id, srcEl) {
    const i = favs.findIndex(x => x.id === id), d = demos.find(x => x.id === id);
    if (i >= 0) { favs.splice(i, 1); toast(`已取消收藏「${d.title}」`); }
    else { favs.push({ id, note: '' }); toast(`已加入我的精選（共 ${favs.length} 個）：${d.title}`); }
    saveFavs(); renderFavs(); refreshStars();
    SiteFX.pop(srcEl); if (i < 0 && !SiteFX.reduce) { gsap.fromTo('#navFav', { scale: 1.25 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
  }
  function renderFavs() {
    const grid = $('#favGrid'); grid.innerHTML = '';
    cardEls.forEach((arr, id) => cardEls.set(id, arr.filter(el => el.isConnected)));
    favs.forEach((x, i) => {
      const d = demos.find(v => v.id === x.id);
      const box = document.createElement('div'); box.className = 'favitem';
      const c = card(d); c.onclick = () => openViewer(demos.indexOf(d), true); const wrap = document.createElement('div'); wrap.style.position = 'relative'; wrap.appendChild(c);
      const no = document.createElement('span'); no.className = 'no'; no.textContent = i + 1; $('.thumb', c).appendChild(no);
      const tools = document.createElement('div'); tools.className = 'favtools';
      tools.innerHTML = `<input placeholder="備註：要講什麼" maxlength="80"><button title="往前">←</button><button title="往後">→</button><button class="del" title="移除">✕</button>`;
      const inp = $('input', tools); inp.value = x.note || '';
      inp.oninput = () => { x.note = inp.value; saveFavs(); };
      const [bl, br, bd] = tools.querySelectorAll('button');
      bl.onclick = () => { if (i > 0) { [favs[i - 1], favs[i]] = [favs[i], favs[i - 1]]; saveFavs(); renderFavs(); refreshStars(); } };
      br.onclick = () => { if (i < favs.length - 1) { [favs[i + 1], favs[i]] = [favs[i], favs[i + 1]]; saveFavs(); renderFavs(); refreshStars(); } };
      bd.onclick = () => toggleFav(d.id);
      box.append(wrap, tools); grid.appendChild(box);
      if (!SiteFX.reduce) gsap.from(box, { y: 16, autoAlpha: 0, duration: .35, delay: i * .03, ease: 'power2.out', clearProps: 'all' });
    });
    $('#favEmpty').hidden = favs.length > 0;
    $('#favPlay').disabled = $('#favCopy').disabled = $('#favClear').disabled = !favs.length;
    $('#favSub').textContent = favs.length ? `共 ${favs.length} 個，依這個順序講解` : '要向大家講解的效果';
    refreshStars();
    window.ScrollTrigger && ScrollTrigger.refresh();
  }
  $('#favPlay').onclick = () => { if (favs.length) openViewer(demos.findIndex(d => d.id === favs[0].id), true); };
  $('#favCopy').onclick = async () => {
    const t = favs.map((x, i) => { const d = demos.find(v => v.id === x.id); return `${i + 1}. ${d.title}（${MG.cats.find(c => c.id === d.cat).name}）${x.note ? '－' + x.note : ''}`; }).join('\n');
    try { await navigator.clipboard.writeText(t); } catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    toast('已複製講解清單');
  };
  $('#favClear').onclick = () => { if (!favs.length || !confirm(`清空全部 ${favs.length} 個精選？`)) return; favs = []; saveFavs(); renderFavs(); };
  $('#vFav').onclick = () => { if (cur >= 0) toggleFav(demos[cur].id, $('#vFav')); };

  /* 通用提示詞 */
  $('#masterPrompt').textContent = `請用 GSAP 3.15 + PixiJS 8 製作一段電視節目 MG 動畫：【效果名稱】。

【用途】【用在哪個節目、哪個時機，例如：講道節目講到重點經文時】
【畫面規格】1920×1080，29.97 fps，長度約【5】秒；背景透明，需輸出含 Alpha 的影片。
【內容】【要出現的文字、數字、名單】
【配色】主色【#1450B8】、強調色【#FF8A2B】、文字色【#FFFFFF】
【字型】LINE Seed TW（中文字距略寬、行距 1.4 倍）
【動態設計】
1. 進場：【怎麼出現，例如由左滑入＋彈性回彈，0.6 秒】
2. 停留：【停留時的微動，例如光澤掃過、緩慢呼吸】
3. 退場：【怎麼離開】

【技術要求】
1. 所有動畫放在同一條 gsap.timeline({ paused: true })，用 tl.time(t) 逐格控制。
2. 粒子與循環動畫以時間 t 計算，亂數用固定種子，確保每次渲染相同。
3. 可修改的文字集中在程式最上方的設定物件。
4. 重要文字放在 5% 安全框內，字級不小於 36px。
5. 提供 window.frame(t) 回傳 PNG，逐格輸出後用 ffmpeg 轉 ProRes 4444 透明 MOV。`;

  /* =================================================================
     縮圖：用同一個 Pixi App 依序把每個範例畫到指定時間點
     ================================================================= */
  let viewerOpen = false;
  const thumbQueue = [...demos];
  const bgImgs = {};
  const loadImg = src => bgImgs[src] ||= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function makeThumb(d) {
    const sc = await MG.makeScene(d, MG.defaults(d), theme(d.theme), font(d.font));
    app.stage.addChild(sc.root); sc.seek(d.thumbT ?? Math.min(sc.dur * .7, sc.dur - .1));
    app.renderer.render(app.stage);
    const snap = document.createElement('canvas'); snap.width = sc.W / 2; snap.height = sc.H / 2;
    snap.getContext('2d').drawImage(app.canvas, 0, 0, snap.width, snap.height);
    app.stage.removeChild(sc.root); sc.destroy();
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270; const x = cv.getContext('2d');
    const bgSrc = BG[d.bg];
    if (bgSrc) { const im = await loadImg(bgSrc); if (im) x.drawImage(im, 0, 0, 480, 270); }
    else if (d.bg === 'black') { x.fillStyle = '#000'; x.fillRect(0, 0, 480, 270); }
    else if (d.bg === 'green') { x.fillStyle = '#00FF00'; x.fillRect(0, 0, 480, 270); }
    else { x.fillStyle = '#E9EDF3'; x.fillRect(0, 0, 480, 270); }
    if (sc.H > sc.W) { const w = 270 * sc.W / sc.H; x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 480, 270); x.drawImage(snap, (480 - w) / 2, 0, w, 270); }
    else x.drawImage(snap, 0, 0, 480, 270);
    const url = cv.toDataURL('image/jpeg', .82);
    thumbUrls[d.id] = url;
    for (const el of cardEls.get(d.id) || []) putThumb(el, d, url);
  }
  async function pumpThumbs() {
    while (thumbQueue.length) {
      if (viewerOpen) return;
      const d = thumbQueue.shift();
      try { await makeThumb(d); } catch (e) { console.error('縮圖失敗', d.id, e); }
      await new Promise(r => setTimeout(r, 16));
    }
  }
  app.ticker.stop();
  setTimeout(pumpThumbs, 3200); // 等頁首進場動畫跑完再產生縮圖，避免搶主執行緒

  /* =================================================================
     播放器
     ================================================================= */
  let cur = -1, scene = null, f = {}, time = 0, playing = true, building = 0;
  const vThemeSel = $('#vTheme'), vFontSel = $('#vFont'), vBgSel = $('#vBgSel');
  MG.themes.forEach(t => vThemeSel.add(new Option(t.colors ? `${t.name}｜${t.colors}` : t.name, t.key)));
  MG.fonts.forEach(t => vFontSel.add(new Option(t.name, t.key)));
  [['checker', '透明（棋盤格）'], ...Object.entries(MG.bgs).map(([k, v]) => [k, v.name]), ['black', '黑色'], ['green', '綠幕 #00FF00']].forEach(([k, n]) => vBgSel.add(new Option(n, k)));
  $('#vCanvas').appendChild(app.canvas);

  app.ticker.add(tk => {
    if (!scene || !viewerOpen) return;
    const d = demos[cur];
    if (playing) {
      time += tk.deltaMS / 1000 * +$('#vSpeed').value;
      const end = scene.dur + d.hold;
      if (time > end) { if ($('#vLoop').checked && !rec) time = 0; else { time = scene.dur; playing = false; syncPlay(); } }
    }
    scene.seek(Math.min(time, scene.dur));
    $('#vScrub').value = Math.round(Math.min(time, scene.dur) / scene.dur * 1000);
    $('#vTime').textContent = `${Math.min(time, scene.dur).toFixed(1)} / ${scene.dur.toFixed(1)}`;
  });

  async function rebuild(keepTime) {
    const d = demos[cur]; const my = ++building;
    $('#vLoading').hidden = false;
    let sc;
    try { sc = await MG.makeScene(d, { ...f }, theme(vThemeSel.value), font(vFontSel.value)); }
    catch (e) { console.error(e); $('#vLoading').textContent = '載入失敗：' + e.message; return; }
    if (my !== building) { sc.destroy(); return; }
    if (scene) { app.stage.removeChild(scene.root); scene.destroy(); }
    scene = sc; app.stage.addChild(sc.root);
    $('#vLoading').hidden = true; $('#vLoading').textContent = '載入中…';
    if (!keepTime) { time = 0; playing = true; syncPlay(); }
    $('#vStage').classList.toggle('portrait', d.ratio === '9:16');
    $('#vStage').style.setProperty('--ar', d.ratio === '9:16' ? '9/16' : '16/9');
    updatePrompt();
  }
  function setBg(k) {
    const el = $('#vBg'); el.className = 'v-bg'; el.style.backgroundImage = '';
    if (BG[k]) el.style.backgroundImage = `url(${BG[k]})`; else el.classList.add(k);
    vBgSel.value = k;
  }
  function fieldsUI(d) {
    const box = $('#vFields'); box.innerHTML = '';
    for (const x of d.fields) {
      const lab = document.createElement('label'); lab.textContent = x.label;
      let inp;
      if (x.type === 'select') { inp = document.createElement('select'); x.options.forEach(o => inp.add(new Option(o, o))); }
      else if (x.type === 'textarea' || String(x.v).includes('\n')) { inp = document.createElement('textarea'); inp.rows = Math.min(8, String(x.v).split('\n').length + 1); }
      else { inp = document.createElement('input'); inp.type = x.type === 'num' ? 'number' : 'text'; if (x.type === 'num') inp.step = 'any'; }
      inp.value = f[x.k];
      let tm; inp.addEventListener('input', () => { f[x.k] = x.type === 'num' ? +inp.value : inp.value; clearTimeout(tm); tm = setTimeout(() => rebuild(true), 260); });
      lab.appendChild(inp); box.appendChild(lab);
    }
    if (!d.fields.length) box.innerHTML = '<p class="hint">這個範例沒有文字欄位，可以換配色、字型與背景。</p>';
  }
  function updatePrompt() {
    const d = demos[cur];
    $('#vPrompt').textContent = MG.promptFor(d, f, theme(vThemeSel.value), font(vFontSel.value));
    const show = txt => { $('#vImgPromptBox').hidden = !txt; if (txt) $('#vImgPrompt').textContent = txt; };
    show(d.imagePrompt ? d.imagePrompt.trim() : '');
    if (d.bg.startsWith('bg_')) {   // 背景也是 AI 生圖：附上背景的生圖提示詞
      fetch(`assets/img/prompts/${d.bg}.txt`).then(r => r.ok ? r.text() : '').then(t => {
        if (!t || cur < 0 || demos[cur] !== d) return;
        show((d.imagePrompt ? d.imagePrompt.trim() + '\n\n' : '') + '【背景：' + MG.bgs[d.bg].name + '】\n' + t.trim());
      }).catch(() => { });
    }
  }
  let playlist = null;   // 精選講解模式：目前這份清單的 demo id 陣列；一般瀏覽為 null
  const stepViewer = dir => {
    if (playlist && playlist.length) {
      const k = playlist.indexOf(demos[cur].id), n = playlist[(k + dir + playlist.length) % playlist.length];
      openViewer(demos.findIndex(d => d.id === n), true);
    } else openViewer(cur + dir);
  };
  async function openViewer(i, fromFav) {
    if (fromFav === true) playlist = favs.map(x => x.id); else if (fromFav === false || fromFav === undefined && !playlist) playlist = null;
    i = (i + demos.length) % demos.length;
    cur = i; const d = demos[i]; f = MG.defaults(d);
    const wasOpen = viewerOpen;
    viewerOpen = true; $('#viewer').hidden = false; document.body.style.overflow = 'hidden';
    if (!SiteFX.reduce) {
      if (!wasOpen) {
        SiteFX.heroApp?.ticker.stop();
        gsap.fromTo('#viewer', { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: 'power2.out' });
        gsap.fromTo('#vStage', { scale: .92, y: 30 }, { scale: 1, y: 0, duration: .55, ease: 'power3.out' });
        gsap.fromTo('.v-side', { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .5, delay: .1, ease: 'power3.out' });
      } else gsap.fromTo('.v-title b', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .35, ease: 'power3.out' });
    }
    $('#vCat').textContent = MG.cats.find(c => c.id === d.cat).name;
    $('#vName').textContent = d.title; $('#vSub').textContent = d.sub;
    const lk = playlist ? playlist.indexOf(d.id) : -1;
    $('#vIdx').textContent = lk >= 0 ? `${lk + 1} / ${playlist.length}` : `${i + 1} / ${demos.length}`;
    const vl = $('#vList'); vl.hidden = lk < 0; if (lk >= 0) vl.textContent = '★ 精選講解';
    const note = (favs.find(x => x.id === d.id) || {}).note; $('#vSub').textContent = d.sub + (note ? `　｜　講解重點：${note}` : '');
    refreshStars();
    vThemeSel.value = d.theme || 'goodtv'; vFontSel.value = d.font || 'line';
    swatch();
    setBg(d.bg); fieldsUI(d);
    if (!SiteFX.reduce) gsap.from('#vFields > *', { x: 24, autoAlpha: 0, duration: .35, stagger: .04, delay: .15, ease: 'power2.out' });
    $('#vCode').textContent = `MG.add({\n  id: '${d.id}', dur: ${d.dur}, ratio: '${d.ratio}',\n  fields: ${JSON.stringify(d.fields.map(x => ({ [x.k]: x.v })))},\n  build${d.build.toString().replace(/^(async\s+)?build/, '').replace(/^function\s*/, '')}\n});`;
    $('#vInfo').innerHTML = `<dt>用途</dt><dd>${d.use || d.sub}</dd>` +
      (d.fit ? `<dt>適合的節目</dt><dd>${d.fit}</dd>` : '') +
      `<dt>技術</dt><dd>${d.tags.join('、')}</dd><dt>規格</dt><dd>${d.ratio === '9:16' ? '1080×1920 直式' : '1920×1080'}・約 ${d.dur} 秒・${d.alpha ? '透明背景（可疊加）' : '滿版畫面'}</dd>` +
      (assetList(d, f).length ? `<dt>使用的圖片素材（${assetList(d, f).length} 個）</dt><dd>${[...new Set(assetList(d, f).map(a => a.split('/').pop()))].join('、')}</dd>` : '') +
      `<dt>重做方式</dt><dd>到「提示詞」分頁複製提示詞，貼給 Claude Code／Codex；或用 <code>node tools/render.mjs ${d.id} --alpha</code> 直接輸出影片。</dd>`;
    history.replaceState(null, '', '#demo=' + d.id);
    app.ticker.start();
    await rebuild(false);
  }
  function closeViewer() {
    playlist = null;
    viewerOpen = false; $('#viewer').hidden = true; document.body.style.overflow = '';
    SiteFX.heroApp?.ticker.start();
    $('#viewer').classList.remove('full');
    if (scene) { app.stage.removeChild(scene.root); scene.destroy(); scene = null; }
    app.renderer.resize(1920, 1080); app.ticker.stop();
    history.replaceState(null, '', location.pathname);
    pumpThumbs();
  }
  const syncPlay = () => { $('#vPlay').textContent = playing ? '❚❚' : '▶'; };
  $('#vPlay').onclick = () => { if (!playing && scene && time >= scene.dur) time = 0; playing = !playing; syncPlay(); };
  $('#vReplay').onclick = () => { time = 0; playing = true; syncPlay(); };
  $('#vScrub').oninput = e => { if (!scene) return; time = e.target.value / 1000 * scene.dur; playing = false; syncPlay(); };
  $('#vClose').onclick = closeViewer;
  $('#vPrev').onclick = () => stepViewer(-1);
  $('#vNext').onclick = () => stepViewer(1);
  $('#vSafeTg').onchange = e => { $('#vSafe').hidden = !e.target.checked; };
  $('#vFull').onclick = () => { $('#viewer').classList.toggle('full'); if (!document.fullscreenElement) $('#viewer').requestFullscreen?.().catch(() => { }); else document.exitFullscreen(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('#viewer').classList.remove('full'); });
  const hexs = c => '#' + c.toString(16).padStart(6, '0').toUpperCase();
  /* 節目配色：自訂下拉選單，每個選項前有主色／副色／強調色小色塊 */
  const dd = $('#themeDD');
  const chipsHTML = t => `<span class="tsw"><i style="background:${hexs(t.c1)}"></i><i style="background:${hexs(t.c2)}"></i><i style="background:${hexs(t.acc)}"></i></span>`;
  dd.innerHTML = `<button type="button" class="dd-btn" aria-haspopup="listbox"><span class="dd-cur"></span><b>▾</b></button><ul class="dd-list" role="listbox" hidden></ul>`;
  const ddList = $('.dd-list', dd), ddBtn = $('.dd-btn', dd);
  MG.themes.forEach(t => {
    const li = document.createElement('li'); li.dataset.key = t.key; li.setAttribute('role', 'option');
    li.innerHTML = `${chipsHTML(t)}<span class="tn">${t.name}<small>${t.colors}</small></span>`;
    li.onclick = () => { vThemeSel.value = t.key; vThemeSel.dispatchEvent(new Event('change')); closeDD(); };
    ddList.appendChild(li);
  });
  const closeDD = () => { ddList.hidden = true; ddBtn.classList.remove('open'); };
  ddBtn.onclick = e => { e.stopPropagation(); const open = ddList.hidden; ddList.hidden = !open; ddBtn.classList.toggle('open', open); if (open) $('li.on', ddList)?.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('click', e => { if (!dd.contains(e.target)) closeDD(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ddList.hidden) { closeDD(); e.stopPropagation(); } }, true);
  function syncTheme() {
    const t = theme(vThemeSel.value);
    $('.dd-cur', dd).innerHTML = `${chipsHTML(t)}<span class="tn">${t.name}<small>${t.colors}</small></span>`;
    ddList.querySelectorAll('li').forEach(li => li.classList.toggle('on', li.dataset.key === t.key));
  }
  function swatch() {
    syncTheme();
    const t = theme(vThemeSel.value);
    $('#vSwatch').innerHTML = [['主色', t.c1], ['副色', t.c2], ['強調', t.acc]].map(([n, c]) => `<span class="sw"><i style="background:${hexs(c)}"></i>${n} ${hexs(c)}</span>`).join('');
  }
  vThemeSel.addEventListener('change', swatch);
  vThemeSel.onchange = vFontSel.onchange = () => rebuild(true);
  vBgSel.onchange = () => setBg(vBgSel.value);
  $('#vTabs').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $('#vTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.v-side .tab').forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab);
    if (b.dataset.tab === 'prompt') updatePrompt();
  };
  document.addEventListener('keydown', e => {
    if (!viewerOpen || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape' && !document.fullscreenElement) closeViewer();
    else if (e.key === 'ArrowRight') stepViewer(1);
    else if (e.key === 'ArrowLeft') stepViewer(-1);
    else if (e.key === 's' || e.key === 'S') $('#vFav').click();
    else if (e.key === ' ') { e.preventDefault(); $('#vPlay').click(); }
    else if (e.key === 'r' || e.key === 'R') $('#vReplay').click();
    else if (e.key === 'f' || e.key === 'F') $('#vFull').click();
  });

  /* 複製 */
  const toast = m => SiteFX.toast($('#toast'), m);
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    SiteFX.pop(b);
    const txt = document.getElementById(b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(txt); } catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    toast('已複製到剪貼簿');
  });

  /* 存 PNG */
  const download = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); };
  $('#vShot').onclick = () => { app.renderer.render(app.stage); download(app.canvas.toDataURL('image/png'), `${demos[cur].id}_${time.toFixed(1)}s.png`); };

  /* 輸出透明 MOV／MP4：交給本機伺服器用 tools/render.mjs 逐格渲染，完成後下載 */
  const fmtSel = $('#vFmt'), movBtn = $('#vMov'), prog = $('#vProg');
  const fmtLabel = () => { movBtn.textContent = fmtSel.value === 'mp4' ? '⬇ 輸出 MP4' : '⬇ 輸出透明 MOV'; };
  fmtSel.onchange = fmtLabel; fmtLabel();
  // 線上（靜態）版沒有渲染伺服器：把輸出影片區換成說明，改用存 PNG／錄 WebM
  if (!favServer) movBtn.closest('.export').innerHTML = '<b class="ex-title">輸出影片（給 Premiere／剪映）</b><p class="hint">線上版沒有渲染伺服器，無法輸出 MOV／MP4。請用下方「存 PNG」或「錄製透明 WebM」；需要透明 MOV 請向分享者索取本機版。</p>';
  let exporting = false;
  movBtn.onclick = async () => {
    if (exporting || cur < 0) return;
    const d = demos[cur], bgKey = vBgSel.value;
    const body = { id: d.id, fields: f, theme: vThemeSel.value, font: vFontSel.value, format: fmtSel.value,
      bg: MG.bgs[bgKey] ? bgKey : bgKey === 'green' ? '00FF00' : bgKey === 'black' ? '000000' : (MG.bgs[d.bg] ? d.bg : '000000') };
    let job;
    try {
      const r = await fetch('api/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json()).error || r.status); job = (await r.json()).job;
    } catch (e) { toast('無法輸出：請用「啟動網站.bat」開啟網站（' + e.message + '）'); return; }
    exporting = true; movBtn.disabled = true; prog.hidden = false;
    const bar = $('.rbar i', prog), txt = $('span', prog); bar.style.width = '0%';
    const t0 = Date.now();
    const tickJob = async () => {
      let st; try { st = await (await fetch('api/render/' + job, { cache: 'no-store' })).json(); } catch { st = { state: 'error', error: '伺服器沒有回應' }; }
      const pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      bar.style.width = (st.state === 'done' ? 100 : pct) + '%';
      const sec = Math.round((Date.now() - t0) / 1000);
      if (st.state === 'queued') txt.textContent = `排隊中（前面還有 ${st.ahead} 支）…`;
      else if (st.state === 'running') txt.textContent = st.total ? `渲染中 ${st.done}/${st.total} 格（${pct}%）・已過 ${sec} 秒` : `啟動渲染中…（${sec} 秒）`;
      if (st.state === 'done') {
        txt.textContent = `完成：${st.url.split('/').pop()}（${(st.size / 1048576).toFixed(1)} MB，${sec} 秒）`;
        const a = document.createElement('a'); a.href = st.url; a.download = st.url.split('/').pop(); a.click();
        toast('影片已輸出並下載'); exporting = false; movBtn.disabled = false; return;
      }
      if (st.state === 'error') { txt.textContent = '輸出失敗：' + (st.error || '').slice(-160); exporting = false; movBtn.disabled = false; return; }
      setTimeout(tickJob, 800);
    };
    tickJob();
  };

  /* 錄製透明 WebM */
  let rec = null;
  $('#vRec').onclick = () => {
    if (rec) return;
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    const stream = app.canvas.captureStream(30);
    rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16e6 });
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => { download(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })), `${demos[cur].id}.webm`); rec = null; $('#vRec').textContent = '錄製透明 WebM'; toast('已輸出 WebM'); };
    time = 0; playing = true; syncPlay(); rec.start();
    $('#vRec').textContent = '錄製中…';
    const stopAt = () => { if (!rec) return; if (time >= scene.dur + .2 || !playing) rec.stop(); else requestAnimationFrame(stopAt); };
    requestAnimationFrame(stopAt);
  };

  /* 精選區塊初始化（要等播放器相關變數都建立後） */
  renderFavs();

  /* 網址 #demo=xxx 直接開啟 */
  const m = location.hash.match(/demo=([\w-]+)/);
  if (m) { const i = demos.findIndex(d => d.id === m[1]); if (i >= 0) openViewer(i); }
})();
