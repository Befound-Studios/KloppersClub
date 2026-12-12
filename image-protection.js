// Casual-copy deterrence only. Not DRM; screenshots and browser tools remain available.
(() => {
  const protectedMedia = 'img, picture, .photography-hero, .campaign-art, .campaign-camera, [data-protected-image]';
  const isMedia = event => event.target instanceof Element && event.target.closest(protectedMedia);
  const isControl = target => target instanceof Element && target.closest('a, button, input, select, textarea, [role="button"]');
  const mark = root => {
    if (root instanceof HTMLImageElement) root.draggable = false;
    root.querySelectorAll?.('img').forEach(img => { img.draggable = false; });
  };
  mark(document);
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node instanceof Element) mark(node);
  }))).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('contextmenu', event => {
    if (isMedia(event)) event.preventDefault();
  });
  document.addEventListener('dragstart', event => {
    if (isMedia(event)) event.preventDefault();
  });
  // Only suppress ordinary clicks on unlinked artwork. Navigation, gallery buttons,
  // keyboard accessibility and explicit authorised downloads remain functional.
  for (const type of ['click', 'dblclick', 'auxclick']) {
    document.addEventListener(type, event => {
      if (isMedia(event) && !isControl(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }
})();
