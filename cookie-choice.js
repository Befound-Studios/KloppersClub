(() => {
  // Both containers share the consent defaults and gtag initialisation in the page head.
  const containerUrl = 'https://www.googletagmanager.com/gtm.js?id=GTM-PQ86K4PC';
  if (!Array.from(document.scripts).some(script => script.src === containerUrl)) {
    const container = document.createElement('script');
    container.async = true;
    container.src = containerUrl;
    document.head.appendChild(container);
  }
  const panel = document.createElement('section');
  panel.id = 'kc-consent';
  panel.setAttribute('aria-label', 'Analytics cookies');
  panel.innerHTML = '<p>May we use Google Analytics cookies to see how visitors use Kloppers Club? <a href="/photography/privacy.html">Privacy notice</a></p><div><button type="button" value="denied">Decline</button><button type="button" value="granted">Allow analytics</button></div>';
  panel.hidden = true;
  document.body.append(panel);
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.id = 'kc-settings';
  settings.textContent = 'Cookie settings';
  settings.setAttribute('aria-controls',panel.id);
  const footer = document.querySelector('footer nav, footer:not(.site-footer)') || document.querySelector('footer') || document.body;
  footer.append(settings);
  settings.onclick = () => {
    panel.hidden = false;
    panel.querySelector('button').focus();
  };
  let choice;
  try { choice = localStorage.getItem('kc-analytics-v1'); } catch {}
  if (!['granted','denied'].includes(choice)) panel.hidden = false;
  panel.querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      try { localStorage.setItem('kc-analytics-v1', button.value); } catch {}
      gtag('consent','update',{analytics_storage:button.value});
      panel.hidden = true;
      if (choice) settings.focus({preventScroll:true});
      choice = button.value;
    };
  });
})();

/* Kloppers Club click rays */
(() => {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  if (!Element.prototype.animate) return;
  const ns = 'http://www.w3.org/2000/svg';
  const rays = document.createElementNS(ns, 'svg');
  rays.setAttribute('aria-hidden', 'true');
  rays.setAttribute('viewBox', '0 0 40 40');
  Object.assign(rays.style, {
    position: 'fixed', width: '40px', height: '40px', zIndex: '2147483647',
    pointerEvents: 'none', transformOrigin: 'center'
  });
  for (const [stroke, width] of [['white', 4], ['#0b0b43', 2]]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M3 20h6M8 8l4.3 4.3M20 3v6M32 8l-4.3 4.3M37 20h-6');
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', width);
    path.setAttribute('stroke-linecap', 'round');
    rays.appendChild(path);
  }
  let pulse;
  function clear() {
    if (pulse) pulse.cancel();
    rays.remove();
  }
  enabled.addEventListener('change', clear);
  window.addEventListener('pagehide', clear);
  window.addEventListener('pointerdown', event => {
    if (!enabled.matches || event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    clear();
    rays.style.left = (event.clientX - 20) + 'px';
    rays.style.top = (event.clientY - 20) + 'px';
    (event.target.closest('dialog[open]') || document.body).appendChild(rays);
    pulse = rays.animate([
      { opacity: .65, transform: 'scale(.34)' },
      { opacity: 1, transform: 'scale(.64)', offset: .2 },
      { opacity: 0, transform: 'scale(1)' }
    ], { duration: 320, easing: 'ease-out' });
    pulse.onfinish = () => rays.remove();
  }, { capture: true, passive: true });
})();

(() => {
  const flow = document.createElement('script');
  flow.src = '/club-flow.js';
  document.head.appendChild(flow);
})();
