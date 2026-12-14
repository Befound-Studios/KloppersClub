/* Foreground progress. Background hints never enter this state. */
(() => {
  const root = document.documentElement;
  const gallery = document.querySelector('#gallery-loading');
  const dialog = document.querySelector('#gallery-lightbox');
  const large = dialog?.querySelector('.gallery-lightbox-image img');
  let leaving = false, shown = false, safety, frame;
  function update() {
    frame = 0;
    const busy = leaving || document.readyState !== 'complete' ||
      (dialog?.open ? !!large?.src && !large.complete : !!gallery && !gallery.hidden);
    if (busy) {
      root.classList.remove('kc-done');
      root.classList.add('kc-busy');
    } else {
      if (shown) root.classList.add('kc-done');
      root.classList.remove('kc-busy');
      shown = false;
    }
    root.classList.add('kc-ready');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  document.addEventListener('animationstart', event => {
    if (event.animationName === 'kc-progress' && root.classList.contains('kc-busy')) shown = true;
  });
  const observer = new MutationObserver(schedule);
  if (gallery) observer.observe(gallery,{attributes:true,attributeFilter:['hidden']});
  if (dialog) observer.observe(dialog,{attributes:true,subtree:true,attributeFilter:['open','src']});
  large?.addEventListener('load',schedule);
  large?.addEventListener('error',schedule);
  function reset() {
    clearTimeout(safety);
    leaving = false;
    update();
  }
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (!a || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        a.target || a.hasAttribute('download') || a.origin !== location.origin || a.pathname === location.pathname) return;
    leaving = true;
    update();
    clearTimeout(safety);
    safety = setTimeout(reset,18000);
  });
  window.addEventListener('load',schedule);
  window.addEventListener('pageshow',reset);
  window.addEventListener('pagehide',() => {
    clearTimeout(safety);
    leaving = shown = false;
    root.classList.remove('kc-busy','kc-done');
  });
  window.addEventListener('keydown',e => { if (e.key === 'Escape') reset(); });
  update();
})();
/* Low-priority hints only. Never delay navigation or cache private responses. */
(() => {
  const connection = navigator.connection;
  const small = matchMedia('(max-width: 800px), (pointer: coarse)');
  const allowed = () => navigator.onLine && !document.hidden &&
    !connection?.saveData && !/2g|3g/.test(connection?.effectiveType || '');
  const seen = new Set();
  let pages = 0, intent, nextTimer;
  function hint(address, image = false) {
    if (!allowed() || !address) return;
    const url = new URL(address, location.href);
    if (url.origin !== location.origin || url.hash || seen.has(url.href)) return;
    if (!image && (url.pathname === location.pathname || pages >= (small.matches ? 1 : 4))) return;
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = image ? 'image' : 'document';
    link.fetchPriority = 'low';
    link.href = url.href;
    seen.add(url.href);
    if (!image) pages++;
    document.head.append(link);
  }
  function warm(event) {
    const a = event.target.closest('header a[href],.feature a[href],.campaign-actions a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    clearTimeout(intent);
    intent = setTimeout(() => {
      if (a.matches(':hover,:focus')) hint(a.href);
    }, 160);
  }
  document.addEventListener('pointerover',warm,{passive:true});
  document.addEventListener('focusin',warm);

  function idleWork() {
    if (!allowed()) return;
    const hub = document.querySelector('.feature a[href]');
    const gallery = document.querySelector('#primary-nav a[href="galleries.html"]');
    const contest = document.querySelector('#primary-nav a[href="competitions.html"]');
    const entry = document.querySelector('#primary-nav a[href="enter.html"]');
    const destination = hub || (location.pathname.endsWith('/competitions.html') ? entry : contest);
    if (destination) hint(destination.href);
    if (small.matches) return;
    if (gallery && !document.querySelector('.inspiration-grid')) hint(gallery.href);
    if (hub) hint('/assets/bloemfontein-photography-field-portrait.webp', true);
    if (destination === contest && contest && location.pathname !== contest.pathname) {
      hint('/assets/round-one-camera-lens.webp', true);
    }
  }
  function schedule() {
    if ('requestIdleCallback' in window) window.requestIdleCallback(idleWork,{timeout:3000});
    else setTimeout(idleWork,900);
  }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load',schedule,{once:true});
  // Only warm the next screen of local previews, never every original.
  if ('IntersectionObserver' in window && allowed()) {
    const observer = new IntersectionObserver(entries => {
      for (const {target:img,isIntersecting} of entries) {
        if (!isIntersecting || !allowed()) continue;
        observer.unobserve(img);
        if (img.complete || !img.src || new URL(img.src).origin !== location.origin) continue;
        if (img.getBoundingClientRect().top >= innerHeight) img.fetchPriority = 'low';
        img.loading = 'eager';
      }
    },{rootMargin:small.matches ? '180px 0px' : '600px 0px'});
    document.querySelectorAll('main img[loading="lazy"]').forEach(img => observer.observe(img));
  }
  const dialog = document.querySelector('#gallery-lightbox');
  const large = dialog?.querySelector('.gallery-lightbox-image img');
  if (!large) return;
  function next() {
    clearTimeout(nextTimer);
    if (!dialog.open || !allowed() || !large.complete || small.matches) return;
    nextTimer = setTimeout(() => {
      if (!dialog.open) return;
      const photos = [...document.querySelectorAll('#gallery-results img:is(.gallery-placeholder-photo,[data-gallery-photo="competition"])')]
        .filter(img => img.getClientRects().length && !img.closest('.photographer-profile,[data-photo-role="portrait"]'));
      const source = img => new URL(img.dataset.fullSrc || img.currentSrc || img.src,location.href).href;
      const i = photos.findIndex(img => source(img) === large.src);
      const upcoming = photos[i + 1];
      if (i >= 0 && upcoming && (upcoming.dataset.fullSrc || !upcoming.complete)) hint(source(upcoming),true);
    }, 180);
  }
  large.addEventListener('load',next);
  next();
})();
