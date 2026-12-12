(() => {
  const numbers = [...document.querySelectorAll('.entry-step-number')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function updateScale() {
    frame = 0;
    if (reducedMotion.matches) return;

    const midpoint = window.innerHeight / 2;
    if (!midpoint) return;
    const scales = numbers.map(number => {
      const bounds = number.getBoundingClientRect();
      const distance = Math.abs(bounds.top + bounds.height / 2 - midpoint);
      const progress = Math.max(0, Math.min(1, (midpoint - distance) / (midpoint * .9)));
      return 1 + progress * progress * (3 - 2 * progress);
    });
    numbers.forEach((number, index) => {
      number.style.setProperty('--entry-number-scale', scales[index].toFixed(3));
    });
  }

  function scheduleScale() {
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(updateScale);
  }

  window.addEventListener('scroll', scheduleScale, { passive: true });
  window.addEventListener('resize', scheduleScale);
  window.addEventListener('pageshow', scheduleScale);
  reducedMotion.addEventListener('change', scheduleScale);
  document.fonts?.ready.then(scheduleScale);
  scheduleScale();
})();
