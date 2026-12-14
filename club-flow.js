(() => {
  const bar = document.querySelector('body > header');
  if (!bar) return;
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const pending = new Set();
  let intent, slow, timeout;
  function internal(event) {
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin ||
        link.pathname === location.pathname || link.hash) return;
    return link;
  }
  function warm(event) {
    const link = internal(event);
    if (!link || !link.closest('header,.feature') || pending.has(link.href) || pending.size >= 4) return;
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '')) return;
    clearTimeout(intent);
    intent = setTimeout(() => {
      if (!link.matches(':hover,:focus') || pending.has(link.href)) return;
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = link.href;
      pending.add(link.href);
      document.head.appendChild(hint);
    }, 160);
  }
  function clear() {
    clearTimeout(intent);
    clearTimeout(slow);
    clearTimeout(timeout);
    bar.classList.remove('kc-await');
  }
  document.addEventListener('pointerover', warm, {passive:true});
  document.addEventListener('focusin', warm);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    clear();
    if (!motion.matches || !internal(event)) return;
    slow = setTimeout(() => bar.classList.add('kc-await'), 320);
    timeout = setTimeout(clear, 10000);
  });
  window.addEventListener('pageswap',clear);
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',clear);
  window.addEventListener('keydown',event => { if (event.key === 'Escape') clear(); });
  if (!('startViewTransition' in document) && motion.matches) {
    document.querySelector('main')?.animate?.([{opacity:.5,translate:'0 12px'},{opacity:1,translate:'0 0'}],
      {duration:380,easing:'cubic-bezier(.2,.72,.24,1)'});
  }
})();
