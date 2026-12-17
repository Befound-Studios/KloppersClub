(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const club = document.querySelector('.feature a');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const running = new Set();
  const play = (node, frames, duration, delay = 0) => {
    if (!node || !motion.matches || !node.animate) return;
    const effect = node.animate(frames, {
      duration, delay, fill:'backwards', easing:'cubic-bezier(.18,.78,.22,1)'
    });
    running.add(effect);
    effect.oncancel = effect.onfinish = () => running.delete(effect);
  };
  // Only animate elements entering the viewport. Never hide links while waiting for JS.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const node = entry.target;
        observer.unobserve(node);
        if (node.matches(':focus-within') || entry.boundingClientRect.top < 0) return;
        const delay = Number(node.dataset.stagger || 0);
        play(node, [{opacity:.12,translate:'0 26px'}, {opacity:1,translate:'0 0'}], 680, delay);
        if (node.matches('h2')) {
          play(node.querySelector('span'), [{scale:0},{scale:1.38,offset:.65},{scale:1}], 490, 180);
        }
        if (node.matches('article')) {
          play(node.querySelector('img'), [
            {clipPath:'inset(0 72% 0 0 round 14px)'},
            {clipPath:'inset(0 0 0 0 round 14px)'}
          ], 820, delay);
        }
      });
    },{rootMargin:'0px 0px -3% 0px'});
    document.querySelectorAll('.future,.shopping h2,.pair article,#find-title,.locator').forEach(node => {
      if (node.matches('.future,article')) {
        const peers = [...node.parentElement.querySelectorAll(':scope > .future, :scope > article')];
        node.dataset.stagger = peers.indexOf(node) * 65;
      }
      observer.observe(node);
    });
  }
  let frame;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (club) for (const key of ['aim-x','aim-y','pan-x','pan-y']) club.style.removeProperty('--'+key);
  }
  if (club) {
    club.addEventListener('pointermove', event => {
      if (!motion.matches || !fine.matches || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = club.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        club.style.setProperty('--aim-x', x * 26 + 'px');
        club.style.setProperty('--aim-y', y * 18 + 'px');
        club.style.setProperty('--pan-x', -x * 12 + 'px');
        club.style.setProperty('--pan-y', -y * 8 + 'px');
      });
    },{passive:true});
    club.addEventListener('pointerleave',reset);
  }
  document.querySelector('#branch')?.addEventListener('change', () => {
    play(document.querySelector('.details [aria-live]'), [
      {opacity:.25,translate:'0 10px'}, {opacity:1,translate:'0 0'}
    ],430);
    play(document.querySelector('.locator iframe'), [{opacity:.45},{opacity:1}],580);
  });
  motion.addEventListener('change',()=> {
    reset();
    for (const effect of running) effect.cancel();
  });
})();

(() => {
  const links = [...document.querySelectorAll('.hub-nav a')];
  if (!links.length) return;
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  let pending = false;
  function update() {
    pending = false;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .32 || atEnd) current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  for (const event of ['scroll', 'resize', 'pageshow', 'load']) window.addEventListener(event, schedule, {passive:true});
  update();
})();
