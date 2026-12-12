const form = document.querySelector('.gallery-filters');
const year = document.querySelector('#gallery-year');
const competition = document.querySelector('#gallery-competition');
const galleryLocation = document.querySelector('#gallery-location');
const category = document.querySelector('#gallery-category');
const cards = [...document.querySelectorAll('.gallery-placeholder')];
const status = document.querySelector('#gallery-results-status');
const empty = document.querySelector('#gallery-no-results');
const emptyMessage = document.querySelector('#gallery-empty-message');

function validValue(select, value, fallback) {
  return [...select.options].some(option => option.value === value) ? value : fallback;
}
const params = new URL(window.location.href).searchParams;
year.value = validValue(year, params.get('year'), '2027');
competition.value = validValue(competition, params.get('competition'), 'round-1');
galleryLocation.value = validValue(galleryLocation, params.get('location'), 'all');
category.value = validValue(category, params.get('category'), 'all');

const galleryLoading = document.querySelector('#gallery-loading');
const galleryProgress = document.querySelector('#gallery-image-progress');
const galleryImages = [...document.querySelectorAll('#gallery-results img:is(.gallery-placeholder-photo, [data-gallery-photo="competition"])')];
let galleryProgressFrame = 0;

function scheduleGalleryProgress() {
  if (galleryProgressFrame) return;
  galleryProgressFrame = requestAnimationFrame(() => {
    galleryProgressFrame = 0;
    let total = 0;
    let settled = 0;
    for (const image of galleryImages) {
      const bounds = image.getBoundingClientRect();
      if (!bounds.height || bounds.bottom <= 0 || bounds.top >= window.innerHeight) continue;
      total += 1;
      if (image.complete) settled += 1;
    }
    galleryProgress.max = total || 1;
    galleryProgress.value = settled;
    galleryLoading.hidden = settled === total;
  });
}

for (const image of galleryImages) {
  image.addEventListener('load', scheduleGalleryProgress);
  image.addEventListener('error', scheduleGalleryProgress);
}
window.addEventListener('scroll', scheduleGalleryProgress, { passive: true });
window.addEventListener('resize', scheduleGalleryProgress);
window.addEventListener('pageshow', scheduleGalleryProgress);

function filterGalleries() {
  let count = 0;
  cards.forEach(card => {
    const matches = (year.value === 'all' || card.dataset.year === year.value) &&
      (competition.value === 'all' || card.dataset.competition === competition.value) &&
      (galleryLocation.value === 'all' || card.dataset.location === galleryLocation.value) &&
      (category.value === 'all' || card.dataset.category === category.value);
    card.hidden = !matches;
    if (matches) count += 1;
  });
  empty.hidden = count > 0;
  emptyMessage.textContent = 'No galleries match these filters. Try another competition or category.';
  status.textContent = count > 0
    ? count + (count === 1 ? ' gallery · coming soon' : ' galleries · coming soon')
    : 'No galleries to show';
  const url = new URL(window.location.href);
  url.searchParams.delete('period');
  url.searchParams.set('year', year.value);
  url.searchParams.set('competition', competition.value);
  url.searchParams.set('location', galleryLocation.value);
  url.searchParams.set('category', category.value);
  window.history.replaceState(null, '', url);
  scheduleGalleryProgress();
}
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('change', filterGalleries);
form.addEventListener('reset', event => {
  event.preventDefault();
  year.value = '2027';
  competition.value = 'round-1';
  galleryLocation.value = 'all';
  category.value = 'all';
  filterGalleries();
});
filterGalleries();


/* Gallery artwork only. Supply verified original metadata via data-photo-metadata and
   an optional full-size display image via data-full-src. Never mark portraits. */
(() => {
 const dialog=document.querySelector('#gallery-lightbox');if(!dialog)return;
 const title=dialog.querySelector('h2'),large=dialog.querySelector('.gallery-lightbox-image img'),meta=dialog.querySelector('.gallery-lightbox-meta');
 const fields=[['camera','Camera'],['lens','Lens'],['aperture','Aperture'],['shutter','Shutter speed'],['iso','ISO'],['focalLength','Focal length'],['exposureCompensation','Exposure compensation'],['exposureMode','Exposure mode'],['metering','Metering'],['whiteBalance','White balance'],['flash','Flash'],['date','Date captured'],['dimensions','Dimensions'],['fileSize','File size'],['resolution','Resolution'],['colorSpace','Colour space']];
 const stage = large.parentElement;
 const galleryMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
 const browse = dialog.querySelector('.gallery-photo-navigation');
 const position = browse.querySelector('.gallery-photo-position');
 const steps = [...browse.querySelectorAll('[data-photo-step]')];
 const photos = [];
 let displayed = [];
 let index = 0;
 let opener = null;
 let oldOverflow = '';
 let imageMotion;
 let touchStart;

 function showPhoto(direction = 0) {
  const { img, card, demo } = displayed[index];
  title.textContent = card.querySelector('h2,h3')?.textContent || 'Full photograph';
  large.src = img.dataset.fullSrc || img.currentSrc || img.src;
  large.alt = img.alt || (demo ? 'Gallery placeholder illustration' : title.textContent);
  meta.replaceChildren();
  let values = {};
  try {
    values = JSON.parse(img.dataset.photoMetadata || '{}') || {};
  } catch {
    // A photograph can be displayed without its metadata.
  }
  if (demo) {
    values = {
      camera: 'Canon EOS 5D Mark II', lens: 'EF85mm f/1.2L II USM',
      aperture: 'ƒ/4.0', shutter: '1/80 s', iso: 250,
      focalLength: '85 mm', dimensions: '3187 × 4658', fileSize: '7.68 MB',
    };
  }
  const heading = document.createElement('h3');
  heading.textContent = demo ? 'Sample metadata · demo only' : 'Photo metadata';
  meta.append(heading);
  const list = document.createElement('dl');
  for (const [key, label] of fields) {
    const value = values[key];
    if ((typeof value !== 'string' && typeof value !== 'number') || String(value).trim() === '') continue;
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = String(value);
    list.append(term, description);
  }
  if (list.childElementCount) {
    meta.append(list);
  } else {
    const message = document.createElement('p');
    message.textContent = 'Original camera metadata not available.';
    meta.append(message);
  }
  browse.hidden = displayed.length < 2;
  position.textContent = (index + 1) + ' / ' + displayed.length;
  steps[0].disabled = index === 0;
  steps[1].disabled = index === displayed.length - 1;

  imageMotion?.cancel();
  if (galleryMotion.matches || !large.animate) return;
  const transform = direction ? 'translateX(' + (direction * 20) + 'px)' : 'scale(.94)';
  imageMotion = large.animate([
    { opacity: .4, transform },
    { opacity: 1, transform: 'none' },
  ], { duration: direction ? 210 : 260, easing: 'cubic-bezier(.2,.7,.3,1)' });
 }

 function stepPhoto(direction) {
  const next = index + direction;
  if (next < 0 || next >= displayed.length) return;
  index = next;
  showPhoto(direction);
  if (steps.includes(document.activeElement) && document.activeElement.disabled) {
    steps.find(button => !button.disabled)?.focus();
  }
 }

 document.querySelectorAll('#gallery-results img.gallery-placeholder-photo,#gallery-results img[data-gallery-photo="competition"]').forEach(img => {
  if (img.dataset.photoRole === 'portrait' || img.closest('.photographer-profile,[data-photo-role="portrait"]')) return;
  const demo = img.classList.contains('gallery-placeholder-photo');
  const card = img.closest('article') || img.parentElement;
  let button = card.querySelector('.gallery-full-image');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-full-image';
    button.textContent = 'View full screen ';
    const arrow = document.createElement('span');
    arrow.className = 'site-arrow site-arrow--external';
    arrow.setAttribute('aria-hidden', 'true');
    button.append(arrow);
    button.setAttribute('aria-haspopup', 'dialog');
    img.after(button);
  }
  const photo = { img, card, demo, button };
  photos.push(photo);
  button.addEventListener('click', () => {
    displayed = photos.filter(item => item.button.getClientRects().length > 0);
    index = displayed.indexOf(photo);
    if (index < 0) return;
    opener = button;
    oldOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    showPhoto();
  });
 });

 steps.forEach(button => button.addEventListener('click', () => stepPhoto(Number(button.dataset.photoStep))));
 dialog.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepPhoto(event.key === 'ArrowLeft' ? -1 : 1);
 });

 stage.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch') return;
  if (!event.isPrimary) {
    touchStart = null;
    return;
  }
  touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
 });
 stage.addEventListener('pointercancel', () => { touchStart = null; });
 stage.addEventListener('pointerup', event => {
  if (touchStart?.id !== event.pointerId) return;
  const x = event.clientX - touchStart.x;
  const y = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(x) >= 42 && Math.abs(x) > Math.abs(y) * 1.5) stepPhoto(x < 0 ? 1 : -1);
 });

 galleryMotion.addEventListener('change', event => {
  if (event.matches) imageMotion?.cancel();
 });
 dialog.querySelector('.gallery-lightbox-close').addEventListener('click', () => dialog.close());
 dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
 });
 dialog.addEventListener('close', () => {
  document.body.style.overflow = oldOverflow;
  imageMotion?.cancel();
  touchStart = null;
  large.removeAttribute('src');
  opener?.focus();
 });
})();
