(() => {
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const loading = document.createElement('script');
  loading.src = '/club-loading.js';
  loading.onerror = () => document.documentElement.classList.add('kc-ready');
  document.head.appendChild(loading);
  if (!('startViewTransition' in document) && motion.matches) {
    document.querySelector('main')?.animate?.([{opacity:.5,translate:'0 12px'},{opacity:1,translate:'0 0'}],
      {duration:380,easing:'cubic-bezier(.2,.72,.24,1)'});
  }
})();
