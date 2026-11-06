/* ===== 範例影片頁：選單定位、播放器、定位點（可多個、可存檔） ===== */
(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const SITE = window.SITE || {};   // js/site-config.js：videoBase 有值＝線上版，影片從該網址讀取
  const LS ='goodtv-mg-video-catalog';
  const fmt = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; };
  const fmtLen = t => { t = Math.round(t || 0); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
  const parseT = s => { const p = String(s).trim().split(':').map(Number); if (p.some(isNaN)) return null; return p.reduce((a, b) => a * 60 + b, 0); };
  const toast = m => window.SiteFX ? SiteFX.toast($('#toast'), m) : alert(m);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 讀取影片清單與目錄 ---------- */
  let files = [], cat = { cats: [], videos: {} }, serverOK = true;
  try {
    files = await (await fetch('api/videos')).json();
    cat = await (await fetch('api/catalog', { cache: 'no-store' })).json();
  } catch {
    serverOK = false;
    try { cat = await (await fetch('assets/videos/catalog.json', { cache: 'no-store' })).json(); } catch { }
    // 線上版只列出已上傳的影片（catalog 裡有 web 檔名者），沒設 web 的不公開
    files = Object.keys(cat.videos || {}).filter(k => !SITE.videoBase || cat.videos[k].web).map(file => ({ file }));
  }
  try { const local = JSON.parse(localStorage.getItem(LS) || 'null'); if (!serverOK && local) cat = local; } catch { }
  cat.cats ||= []; cat.videos ||= {};
  if (!cat.cats.find(c => c.id === 'new')) cat.cats.push({ id: 'new', name: '其他（新加入的影片）' });
  /* 只顯示已整理進目錄（catalog）的影片；資料夾裡新放進去、還沒整理的檔案預設不顯示。需要時網址加 ?all=1 才會列在「其他（新加入的影片）」。 */
  const SHOW_NEW = new URLSearchParams(location.search).has('all');
  for (const f of files) if (cat.videos[f.file] || SHOW_NEW) cat.videos[f.file] ||= { cat: 'new', title: f.file.replace(/\.[^.]+$/, ''), desc: '', cues: [] };
  const exist = new Set(files.map(f => f.file));
  const ids = new Map();
  const vids = cat.cats.flatMap(c => Object.entries(cat.videos).filter(([f, v]) => v.cat === c.id && exist.has(f)).map(([f, v]) => ({ file: f, v, c })));
  vids.forEach((x, i) => { x.id = 'v' + (i + 1); ids.set(x.id, x); });
  $('#vCount').textContent = `${vids.length} 支影片`;

  /* ---------- 存檔 ---------- */
  let saveTimer;
  const setState = (m, warn) => { const s = $('#saveState'); s.textContent = m; s.classList.toggle('warn', !!warn); };
  function save() {
    clearTimeout(saveTimer);
    setState('儲存中…');
    saveTimer = setTimeout(async () => {
      try { localStorage.setItem(LS, JSON.stringify(cat)); } catch { }
      if (!serverOK) return setState(SITE.videoBase ? '定位點只暫存在你的瀏覽器，不會影響其他人' : '已暫存在這個瀏覽器（請用「啟動網站.bat」開啟才會存成檔案）', true);
      try {
        const r = await fetch('api/catalog', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cat) });
        if (!r.ok) throw 0;
        setState('已儲存 ' + new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }));
      } catch { setState('存檔失敗，已暫存在瀏覽器', true); }
    }, 500);
  }
  setState(serverOK ? '定位點會自動存檔' : '目前只能暫存在瀏覽器', !serverOK);

  /* ---------- 選單 ---------- */
  const menu = $('#menuList'), list = $('#vlist');
  for (const c of cat.cats) {
    const mine = vids.filter(x => x.c === c); if (!mine.length) continue;
    menu.insertAdjacentHTML('beforeend', `<div class="mcat">${esc(c.name)}</div>`);
    list.insertAdjacentHTML('beforeend', `<h2 class="vcat-title" id="cat-${c.id}">${esc(c.name)}</h2>`);
    for (const x of mine) {
      const a = document.createElement('a'); a.className = 'mitem'; a.href = '#' + x.id; a.dataset.id = x.id;
      a.innerHTML = `<img src="${poster(x.file)}" alt=""><div><b></b><small></small></div>`;
      a.onclick = e => { e.preventDefault(); go(x.id); };
      menu.appendChild(a); x.menu = a;
      list.appendChild(section(x));
      refreshMenu(x);
    }
  }
  /* ---------- YouTube 影片（沒有定位點，直接嵌入） ----------
     after：放在某支本機影片的下面（填該影片檔名）；沒有 after 的集中放在最後的「AI 教學 MG 動畫」分類。 */
  const YT = [
    { id: 'sqx1fN2JTpw', qa: 'MG', title: 'GOODTV × MG 動畫介紹（完整版 V5）', desc: 'GOODTV MG 動畫介紹完整版 V5（YouTube 版），取代先前的 v4 版本。', replace: 'GOODTV_MG動畫完整版_v4.mp4' },
    { id: '1_QvuM1wEjA', qa: '模型', title: 'AI模型等級這麼多怎麼選', desc: 'AI 模型等級這麼多，要怎麼選？（直式短影音，YouTube Shorts）。對應常見問題的「AI 模型與 Token」。', after: '雷恩抽色_9x16_upload.mp4', portrait: true },
    { id: 'bNASuQ-PXGM', qa: 'AI輕鬆學', title: '#32 不會忘記的行程管家', desc: '《AI輕鬆學》#32（YouTube 版），接在 #31 之後。', after: '#31 AI輕鬆學_電腦裡的AI整理師.mp4' },
    { id: 't-EtTr-iW6Y', qa: 'Codex', title: '教會AI實戰營_Codex實戰應用', desc: '教會 AI 實戰營：Codex 實戰應用（YouTube 版）。', after: '#31 AI輕鬆學_電腦裡的AI整理師.mp4' },
    { id: 'ssvr3hJrthA', qa: '資安', title: '使用AI Agent 前資安課 MG動畫01', desc: 'AI Agent 使用前要先知道的資安觀念（MG 動畫 01）。對應常見問題的「AI 資安與隱私」。' },
    { id: 'unGEh2Obknw', qa: 'Skills', title: 'Skills是什麼?和提示詞有什麼不同。', desc: '說明 Skills 是什麼，以及它和提示詞（Prompt）有什麼不同。對應常見問題的「AI Agent」與「提示詞怎麼寫」。' },
  ];
  if (YT.length) {
    const ytBuild = (y, sid) => {
      const a = document.createElement('a'); a.className = 'mitem'; a.href = '#' + sid;
      a.innerHTML = `<img src="https://i.ytimg.com/vi/${y.id}/mqdefault.jpg" alt=""><div><b>${esc(y.title)}</b><small>YouTube 影片</small></div>`;
      a.onclick = e => { e.preventDefault(); document.getElementById(sid).scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', '#' + sid); };
      const el = document.createElement('section'); el.className = 'vsec yt'; el.id = sid;
      el.innerHTML = `<div class="vsec-head"><h2 class="vt">${esc(y.title)}</h2><div class="chips"><span class="vchip o">YouTube</span>${y.portrait ? '<span class="vchip o">9:16 直式</span>' : ''}</div></div>
        <p class="vdesc">${esc(y.desc)}</p>
        <p class="vqa">對應問答：<a href="faq.html?cat=video">影片專區</a>${y.qa ? ` ・ <a href="faq.html?q=${encodeURIComponent(y.qa)}">搜尋「${esc(y.qa)}」</a>` : ''}</p>
        <div class="vbody"><div class="vp"><div class="vyt${y.portrait ? ' portrait' : ''}"><iframe src="https://www.youtube-nocookie.com/embed/${y.id}?rel=0" title="${esc(y.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
        <p class="vyt-link"><a href="https://youtu.be/${y.id}" target="_blank" rel="noopener">在 YouTube 開啟 ↗</a></p></div></div>`;
      return { a, el };
    };
    const tail = {};   // 每支本機影片後面已插入到哪個元素（維持順序）
    let n = 0, hasTail = false; const swapped = {};
    YT.forEach(y => {
      const sid = 'yt' + (++n), { a, el } = ytBuild(y, sid), host = y.after && vids.find(v => v.file === y.after), old = y.replace && vids.find(v => v.file === y.replace);
      if (old) {   // 換版：放在舊版的位置，舊版隱藏（檔案與定位點資料都保留）
        old.menu.before(a); old.el.before(el);
        old.menu.hidden = true; old.el.hidden = true; old.menu.style.display = 'none'; old.el.style.display = 'none'; if (old.video) old.video.pause(); old.hidden = true; swapped[y.replace] = sid;
      } else if (host) {
        const t = tail[y.after] || { m: host.menu, s: host.el };
        t.m.after(a); t.s.after(el); tail[y.after] = { m: a, s: el };
      } else {
        if (!hasTail) {
          menu.insertAdjacentHTML('beforeend', `<div class="mcat">AI 教學 MG 動畫（YouTube）</div>`);
          list.insertAdjacentHTML('beforeend', `<h2 class="vcat-title" id="cat-youtube">AI 教學 MG 動畫（YouTube）</h2>`);
          hasTail = true;
        }
        menu.appendChild(a); list.appendChild(el);
      }
    });
    $('#vCount').textContent = `${vids.filter(x => !x.hidden).length + YT.length} 支影片`;
    window.__ytSwapped = swapped;
    const ym = location.hash.match(/^#(yt\d+)$/); if (ym) setTimeout(() => { const t = document.getElementById(ym[1]); t && t.scrollIntoView({ behavior: 'instant', block: 'start' }); window.scrollBy(0, 1); setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 300); }, 600);
  }
  function poster(file) { return 'assets/videos/posters/' + encodeURIComponent(file.replace(/\.[^.]+$/, '')) + '.jpg'; }
  function refreshMenu(x) {
    $('b', x.menu).textContent = x.v.title;
    $('small', x.menu).innerHTML = `${x.len ? fmtLen(x.len) + ' · ' : ''}<span class="cn">${x.v.cues.length}</span> 個定位點`;
  }
  function go(id, cueIdx, smooth = true) {
    const x = ids.get(id); if (!x) return;
    const top = () => x.el.getBoundingClientRect().top + scrollY - 90;
    window.scrollTo({ top: top(), behavior: smooth ? 'smooth' : 'instant' });
    // 平滑捲動可能被版面變動（影片資訊載入、ScrollTrigger 重算）打斷，結束後再對位一次
    setTimeout(() => { if (Math.abs(x.el.getBoundingClientRect().top - 90) > 30) window.scrollTo({ top: top(), behavior: 'instant' }); activate(x); }, smooth ? 900 : 300);
    activate(x);
    history.replaceState(null, '', '#' + id + (cueIdx ? '/' + cueIdx : ''));
    if (cueIdx) setTimeout(() => jump(x, cueIdx - 1), 400);
  }

  /* ---------- 每支影片區塊 ---------- */
  function section(x) {
    const el = document.createElement('section'); el.className = 'vsec'; el.id = x.id; x.el = el;
    el.innerHTML = `
      <div class="vsec-head"><h2 class="vt"></h2><div class="chips"></div></div>
      <p class="vdesc"></p>
      <div class="vbody">
        <div class="vp">
          <video preload="metadata" controls playsinline poster="${poster(x.file)}" src="${SITE.videoBase ? SITE.videoBase + encodeURIComponent(x.v.web || x.file) : 'videos/' + encodeURIComponent(x.file)}"></video>
          <div class="vbar" title="點一下跳到該位置"><div class="track"><div class="fill"></div></div></div>
          <div class="vstrip"></div>
        </div>
        <div class="cues">
          <div class="cues-head"><b>定位點 <span class="cc"></span></b>
            <button class="ib edit-only" data-act="sort" title="依時間排序">⇅</button></div>
          <div class="cues-opts">
            <label title="從定位點開始播放，播到下一個定位點時自動暫停"><input type="checkbox" class="seg"> 播到下一點自動暫停</label>
          </div>
          <div class="clist"></div>
          <button class="addcue edit-only">＋ 在目前時間加入定位點（M）</button>
        </div>
      </div>`;
    const v = $('video', el);
    x.video = v;
    $('.vt', el).textContent = x.v.title;
    $('.vdesc', el).textContent = x.v.desc || '';
    v.addEventListener('loadedmetadata', () => {
      x.len = v.duration; x.portrait = v.videoHeight > v.videoWidth;
      el.classList.toggle('portrait', x.portrait); x.menu.classList.toggle('portrait', x.portrait);
      $('.chips', el).innerHTML = `<span class="vchip">${fmtLen(v.duration)}</span><span class="vchip">${v.videoWidth}×${v.videoHeight}</span>${x.portrait ? '<span class="vchip o">9:16 直式</span>' : ''}<span class="vchip">${esc(x.file)}</span>`;
      refreshMenu(x); drawMarks(x);
    });
    v.addEventListener('play', () => { activate(x); for (const o of vids) if (o !== x && !o.video.paused) o.video.pause(); });
    v.addEventListener('timeupdate', () => { updateFill(x); highlight(x); });
    v.addEventListener('seeked', () => { updateFill(x); highlight(x); });
    el.addEventListener('pointerdown', () => activate(x));
    $('.vbar', el).addEventListener('click', e => {
      const r = $('.track', el).getBoundingClientRect(); if (!v.duration) return;
      v.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * v.duration; x.stopAt = null;
    });
    $('.addcue', el).onclick = () => addCue(x);
    $('[data-act=sort]', el).onclick = () => { sortCues(x); renderCues(x); save(); };
    /* 標題與說明可在編輯模式直接改 */
    for (const [sel, key] of [['.vt', 'title'], ['.vdesc', 'desc']]) {
      const n = $(sel, el);
      n.addEventListener('input', () => { x.v[key] = n.textContent.trim(); refreshMenu(x); save(); });
      n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); n.blur(); } });
    }
    renderCues(x);
    return el;
  }

  function sortCues(x) { x.v.cues.sort((a, b) => a.t - b.t); }
  function renderCues(x) {
    const box = $('.clist', x.el), strip = $('.vstrip', x.el), cues = x.v.cues;
    $('.cc', x.el).textContent = `（${cues.length}）`;
    box.innerHTML = ''; strip.innerHTML = '';
    if (!cues.length) box.innerHTML = `<div class="cempty">還沒有定位點。<br>打開右上角「編輯定位點」，播放到想要的位置後按「＋ 在目前時間加入定位點」或按 M。</div>`;
    cues.forEach((c, i) => {
      const row = document.createElement('div'); row.className = 'cue';
      row.innerHTML = `<span class="n">${i + 1}</span>
        <span class="tm view-only">${fmt(c.t)}</span><span class="lb view-only"></span>
        <input class="tmi edit-only" value="${fmt(c.t)}" title="時間（分:秒）">
        <input class="lb edit-only" placeholder="定位點名稱">
        <button class="ib edit-only" data-a="now" title="改成目前播放時間">⌖</button>
        <button class="ib edit-only" data-a="up" title="往上移">↑</button>
        <button class="ib del edit-only" data-a="del" title="刪除">✕</button>`;
      $('span.lb', row).textContent = c.label || '（未命名）';
      const lbi = $('input.lb', row); lbi.value = c.label || '';
      lbi.oninput = () => { c.label = lbi.value; drawMarks(x); stripBtns(x); save(); };
      const tmi = $('input.tmi', row);
      tmi.onchange = () => { const t = parseT(tmi.value); if (t === null) { tmi.value = fmt(c.t); return; } c.t = t; tmi.value = fmt(t); drawMarks(x); save(); };
      row.onclick = e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (e.target.tagName === 'INPUT') return;
        if (a === 'del') { cues.splice(i, 1); renderCues(x); save(); return; }
        if (a === 'now') { c.t = +x.video.currentTime.toFixed(2); renderCues(x); save(); return; }
        if (a === 'up') { if (i) { [cues[i - 1], cues[i]] = [cues[i], cues[i - 1]]; renderCues(x); save(); } return; }
        jump(x, i);
      };
      box.appendChild(row);
    });
    stripBtns(x); drawMarks(x); refreshMenu(x); highlight(x);
  }
  function stripBtns(x) {
    const strip = $('.vstrip', x.el); strip.innerHTML = '';
    x.v.cues.forEach((c, i) => { const b = document.createElement('button'); b.innerHTML = `<i>${i + 1}</i>`; b.append(c.label || fmt(c.t)); b.onclick = () => jump(x, i); strip.appendChild(b); });
  }
  function drawMarks(x) {
    const tr = $('.track', x.el); tr.querySelectorAll('.mk').forEach(m => m.remove()); tr._lastPx = undefined; tr._row = 0;
    const d = x.video.duration; if (!d) return;
    x.v.cues.forEach((c, i) => {
      const m = document.createElement('div'); m.className = 'mk'; m.style.left = (c.t / d * 100) + '%'; m.title = `${i + 1}. ${c.label || ''}（${fmt(c.t)}）`;
      m.innerHTML = `<span>${i + 1}</span>`;
      const w = tr.getBoundingClientRect().width || 600, px = c.t / d * w;
      const prev = tr._lastPx ?? -99; tr._row = px - prev < 20 ? ((tr._row || 0) + 1) % 3 : 0; tr._lastPx = px;
      $('span', m).style.bottom = (20 + tr._row * 17) + 'px';
      m.onclick = e => { e.stopPropagation(); jump(x, i); };
      tr.appendChild(m);
    });
  }
  function updateFill(x) { const d = x.video.duration; $('.fill', x.el).style.width = d ? (x.video.currentTime / d * 100) + '%' : 0; }
  function curIdx(x) { let k = -1; x.v.cues.forEach((c, i) => { if (x.video.currentTime >= c.t - .05) k = i; }); return k; }
  function highlight(x) {
    const k = curIdx(x);
    x.el.querySelectorAll('.clist .cue').forEach((r, i) => r.classList.toggle('on', i === k));
    x.el.querySelectorAll('.vstrip button').forEach((r, i) => r.classList.toggle('on', i === k));
  }

  /* ---------- 跳到定位點 ---------- */
  function jump(x, i) {
    const c = x.v.cues[i]; if (!c) return;
    activate(x);
    const v = x.video;
    v.currentTime = c.t;
    const next = x.v.cues.filter(o => o.t > c.t + .05).sort((a, b) => a.t - b.t)[0];
    x.stopAt = $('.seg', x.el).checked && next ? next.t : null;
    v.play().catch(() => { });
    history.replaceState(null, '', '#' + x.id + '/' + (i + 1));
    if (window.SiteFX && !SiteFX.reduce) {
      SiteFX.pop(x.el.querySelectorAll('.clist .cue')[i]);
      const mk = x.el.querySelectorAll('.vbar .mk')[i]; if (mk) gsap.fromTo(mk, { scaleY: 2.2 }, { scaleY: 1, duration: .6, ease: 'elastic.out(1,.4)' });
      const st = x.el.querySelectorAll('.vstrip button')[i]; st && SiteFX.pop(st);
    }
  }
  function addCue(x) {
    const t = +x.video.currentTime.toFixed(2);
    x.v.cues.push({ t, label: `定位點 ${x.v.cues.length + 1}` });
    sortCues(x); renderCues(x); save();
    toast(`已在 ${fmt(t)} 加入定位點`);
    if (document.body.classList.contains('editing')) {
      const k = x.v.cues.findIndex(c => c.t === t); const inp = x.el.querySelectorAll('.clist input.lb')[k]; inp?.focus(); inp?.select();
    }
  }
  /* 「播到下一點自動暫停」用每格檢查，比 timeupdate 準 */
  (function loop() {
    for (const x of vids) if (x.stopAt != null && !x.video.paused && x.video.currentTime >= x.stopAt - .03) { x.video.pause(); x.video.currentTime = x.stopAt; x.stopAt = null; }
    requestAnimationFrame(loop);
  })();

  /* ---------- 目前作用中的影片 ---------- */
  let active = null;
  function activate(x) {
    if (active === x) return;
    active?.el.classList.remove('active'); active = x; x.el.classList.add('active');
  }
  const io = new IntersectionObserver(es => {
    const vis = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!vis) return;
    const x = ids.get(vis.target.id);
    vids.forEach(o => o.menu.classList.toggle('on', o === x));
    { // 只捲動左側選單本身，不要用 scrollIntoView（會打斷整頁的平滑捲動）
      const mc = $('#vmenu'), r = x.menu.getBoundingClientRect(), cr = mc.getBoundingClientRect();
      if (r.top < cr.top + 40) mc.scrollTop -= cr.top + 40 - r.top; else if (r.bottom > cr.bottom - 20) mc.scrollTop += r.bottom - cr.bottom + 20;
    }
    if (!active || active.video.paused) activate(x);
  }, { threshold: [.35, .6, .9], rootMargin: '-76px 0px 0px 0px' });
  vids.forEach(x => io.observe(x.el));

  /* ---------- 編輯模式 ---------- */
  const editTg = $('#editMode');
  const setEdit = on => {
    editTg.checked = on; document.body.classList.toggle('editing', on);
    document.querySelectorAll('.vt, .vdesc').forEach(n => n.contentEditable = on ? 'true' : 'false');
    try { localStorage.setItem(LS + '-edit', on ? '1' : ''); } catch { }
  };
  editTg.onchange = () => setEdit(editTg.checked);
  try { setEdit(!!localStorage.getItem(LS + '-edit')); } catch { setEdit(false); }

  /* ---------- 鍵盤 ---------- */
  document.addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName;
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || document.activeElement?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
    const x = active; if (!x) return;
    const v = x.video, k = e.key;
    if (/^[1-9]$/.test(k)) { jump(x, +k - 1); e.preventDefault(); }
    else if (k === ' ') { e.preventDefault(); v.paused ? v.play() : v.pause(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); v.currentTime = Math.max(0, v.currentTime - 5); }
    else if (k === 'ArrowRight') { e.preventDefault(); v.currentTime = Math.min(v.duration || 0, v.currentTime + 5); }
    else if (k === ']') { const n = x.v.cues.findIndex(c => c.t > v.currentTime + .1); if (n >= 0) jump(x, n); }
    else if (k === '[') { const i = curIdx(x); const p = v.currentTime - (x.v.cues[i]?.t ?? 0) > 1.5 ? i : i - 1; if (p >= 0) jump(x, p); }
    else if (k === 'f' || k === 'F') { const p = $('.vp', x.el); document.fullscreenElement ? document.exitFullscreen() : p.requestFullscreen?.(); }
    else if ((k === 'm' || k === 'M') && document.body.classList.contains('editing')) addCue(x);
    else if (k === 'e' || k === 'E') setEdit(!editTg.checked);
    else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); const i = vids.indexOf(x) + (k === 'ArrowDown' ? 1 : -1); if (vids[i]) { x.video.pause(); go(vids[i].id); } }
  });
  /* 全螢幕時讓 <video> 不搶走鍵盤 */
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) document.activeElement?.blur(); });

  /* ---------- 匯出／匯入 ---------- */
  $('#btnExport').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(cat, null, 1)], { type: 'application/json' }));
    a.download = `影片定位點_${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#btnImport').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      for (const [file, v] of Object.entries(d.videos || {})) if (cat.videos[file]) Object.assign(cat.videos[file], v);
      vids.forEach(x => { x.v = cat.videos[x.file]; $('.vt', x.el).textContent = x.v.title; $('.vdesc', x.el).textContent = x.v.desc || ''; renderCues(x); });
      save(); toast('已匯入定位點');
    } catch { toast('檔案格式不正確'); }
    e.target.value = '';
  };

  /* ---------- 網站動態（GSAP + PixiJS） ---------- */
  if (window.SiteFX) {
    SiteFX.hero($('#heroFx'), { dots: 20 }); SiteFX.intro($('.vhero .hero-in'));
    if (!SiteFX.reduce) {
      gsap.from('.mitem, .mcat', { x: -30, autoAlpha: 0, duration: .5, stagger: .035, ease: 'power3.out', delay: .3 });
      SiteFX.reveal('.vsec', { y: 50 }); SiteFX.headings('.vcat-title');
      editTg.addEventListener('change', () => gsap.from('.edit-only:not([hidden])', { autoAlpha: 0, x: 10, duration: .3, stagger: .01 }));
    }
  }

  /* ---------- 網址 #v3/2 直接跳到第 3 支影片的第 2 個定位點 ---------- */
  const fm = location.hash.match(/^#file=([^/]+)(?:\/(\d+))?/);   // 其他頁用檔名連結：videos.html#file=<檔名>
  if (fm) {
    const fn = decodeURIComponent(fm[1]), x = vids.find(v => v.file === fn), sw = window.__ytSwapped && window.__ytSwapped[fn];
    if (sw) setTimeout(() => { const t = document.getElementById(sw); t && t.scrollIntoView({ behavior: 'instant', block: 'start' }); window.scrollBy(0, 1); setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 300); }, 600);
    else if (x) setTimeout(() => go(x.id, fm[2] ? +fm[2] : 0, false), 500);
  }
  const m = location.hash.match(/^#(v\d+)(?:\/(\d+))?/);
  if (m) setTimeout(() => go(m[1], m[2] ? +m[2] : 0, false), 500);
})();
