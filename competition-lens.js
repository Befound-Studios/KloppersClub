(() => {
  const lens = document.querySelector('.campaign-lens');
  if (!lens) return;

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  function setOffset(x, y) {
    lens.style.setProperty('--lens-x', x.toFixed(2) + 'px');
    lens.style.setProperty('--lens-y', y.toFixed(2) + 'px');
  }
  const reset = () => setOffset(0, 0);

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    const bounds = lens.getBoundingClientRect();
    const x = (bounds.left + bounds.width / 2 - event.clientX) / (bounds.width / 2 + 90);
    const y = (bounds.top + bounds.height / 2 - event.clientY) / (bounds.height / 2 + 90);
    const distance = Math.hypot(x, y);
    const strength = 8 * Math.max(0, 1 - distance) * Math.min(1, distance * 5);
    const divisor = distance || 1;
    setOffset(x / divisor * strength, y / divisor * strength);
  }, { passive: true });

  window.addEventListener('pointerout', event => {
    if (!event.relatedTarget) reset();
  }, { passive: true });
  window.addEventListener('scroll', reset, { passive: true });
  window.addEventListener('blur', reset);
  motion.addEventListener('change', reset);
})();
