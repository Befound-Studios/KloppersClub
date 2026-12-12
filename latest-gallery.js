(async () => {
  const strip = document.querySelector('.inspiration-grid');
  const caption = document.querySelector('[data-gallery-caption]');
  if (!strip || !caption) return;

  try {
    const galleryUrl = new URL('galleries.html', document.baseURI);
    const response = await fetch(galleryUrl, { cache: 'no-cache' });
    if (!response.ok) return;
    const gallery = new DOMParser().parseFromString(await response.text(), 'text/html');
    const seen = new Set();
    const photos = [...gallery.querySelectorAll('#gallery-results img[data-gallery-photo="competition"]')]
      .filter(image => !image.classList.contains('gallery-placeholder-photo') &&
        !image.closest('[data-status="upcoming"], [data-status="draft"], [data-photo-role="portrait"], .photographer-profile'))
      .map(image => {
        const src = image.getAttribute('src')?.trim();
        if (!src) return null;
        const url = new URL(src, galleryUrl);
        if (url.origin !== galleryUrl.origin) return null;
        const publishedAt = image.dataset.publishedAt || image.closest('[data-published-at]')?.dataset.publishedAt;
        return { url: url.href, alt: image.alt, published: Date.parse(publishedAt) || 0 };
      })
      .filter(Boolean)
      .sort((a, b) => b.published - a.published)
      .filter(photo => {
        if (seen.has(photo.url)) return false;
        seen.add(photo.url);
        return true;
      })
      .slice(0, 3);

    if (!photos.length) return;
    const figures = photos.map(photo => {
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = photo.url;
      image.alt = photo.alt;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.draggable = false;
      figure.append(image);
      return figure;
    });
    strip.replaceChildren(...figures);
    caption.textContent = 'Latest competition photographs';
  } catch {
    // Retain the illustrative gallery if the published gallery cannot load.
  }
})();
