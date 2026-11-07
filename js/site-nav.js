/* 手機版導覽列：改成「選單」按鈕，點開後項目由上往下排列（桌面版不受影響）。 */
(function () {
  const nav = document.querySelector('.sitenav'), inn = document.querySelector('.sitenav-in');
  if (!nav || !inn || inn.querySelector('.nav-burger')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'nav-burger'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', '開啟選單');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>選單</span>';
  inn.appendChild(b);
  const set = o => {
    nav.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? '關閉選單' : '開啟選單');
    b.querySelector('span').textContent = o ? '關閉' : '選單';
    b.querySelector('path').setAttribute('d', o ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16');
  };
  b.addEventListener('click', e => { e.stopPropagation(); set(!nav.classList.contains('open')); });
  document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target)) set(false); });
  inn.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  addEventListener('resize', () => { if (innerWidth > 760) set(false); });
  let y = scrollY;
  addEventListener('scroll', () => { if (nav.classList.contains('open') && Math.abs(scrollY - y) > 90) set(false); y = scrollY; }, { passive: true });
})();
