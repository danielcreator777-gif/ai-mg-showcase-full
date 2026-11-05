/* 導覽列最右方：「網站限時關閉」倒數計時（全站共用）。
   ★ 要調整關閉時間，只改下面這一行（格式：年-月-日T時:分:秒+08:00，台灣時間）。
   這是固定的截止時間，所有人看到的剩餘時間都一樣，重新整理也不會重算。 */
(function () {
  const CLOSE_AT = '2026-11-08T05:12:36+08:00';
  const end = Date.parse(CLOSE_AT);
  const host = document.querySelector('.sitenav-in');
  if (!host || !isFinite(end)) return;
  const box = document.createElement('span');
  box.className = 'nav-count';
  box.setAttribute('role', 'timer');
  box.innerHTML = '<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 3h6"/></svg><span class="nc-label">限時關閉</span><b class="nc-time">--:--:--</b>';
  host.appendChild(box);
  const t = box.querySelector('.nc-time'), pad = n => String(n).padStart(2, '0');
  function tick() {
    const left = end - Date.now();
    if (left <= 0) { t.textContent = '00:00:00'; box.classList.add('end'); box.querySelector('.nc-label').textContent = '已到關閉時間'; return false; }
    const s = Math.floor(left / 1000);
    t.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
    box.classList.toggle('urgent', left < 3600 * 1000);
    return true;
  }
  tick();
  const iv = setInterval(() => { if (!tick()) clearInterval(iv); }, 1000);
})();
