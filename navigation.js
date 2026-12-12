const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');
function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'Menu';
  navigation.classList.remove('is-open');
}
toggle.addEventListener('click', () => {
  const expanded = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!expanded));
  toggle.textContent = expanded ? 'Menu' : 'Close';
  navigation.classList.toggle('is-open', !expanded);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
window.matchMedia('(min-width: 801px)').addEventListener('change', closeMenu);

const header = document.querySelector('.site-header');
let scheduled = false;
function updateHeaderTone() {
  const bounds = header.getBoundingClientRect();
  const elements = document.elementsFromPoint(window.innerWidth / 2, bounds.top + Math.min(bounds.height / 2, 38));
  const backdrop = elements.find(element => !header.contains(element) && element !== header);
  const darkSection = backdrop && backdrop.closest('.hero, .band, .site-footer, .card.active');
  header.classList.toggle('is-light', !darkSection);
  scheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(updateHeaderTone);
  }
}, { passive: true });
window.addEventListener('resize', updateHeaderTone);
window.addEventListener('load', updateHeaderTone);
updateHeaderTone();

const brandFamily = document.querySelector('.brand-family');
const brandToggle = document.querySelector('.brand-family-toggle');
brandToggle.addEventListener('click', () => {
  const open = brandToggle.getAttribute('aria-expanded') !== 'true';
  brandToggle.setAttribute('aria-expanded', String(open));
  brandFamily.classList.toggle('is-open', open);
});
document.addEventListener('click', event => {
  if (!brandFamily.contains(event.target)) {
    brandFamily.classList.remove('is-open');
    brandToggle.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && brandFamily.classList.contains('is-open')) {
    brandToggle.focus();
    brandFamily.classList.remove('is-open');
    brandToggle.setAttribute('aria-expanded', 'false');
  }
});


const siteMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const reveals = [
    ['.campaign-print', 12, 75, 420, true],
    ['.campaign-lens', 12, 0, 400, false],
    ['.photography-hero .wrap > *', 8, 65, 350, false],
    ['.winner-profile-photo, .winner-profile-copy', 10, 80, 370, false],
    ['.about-hero .wrap img, .about-editorial-grid', 8, 0, 340, false],
  ];
  const active = new Set();
  siteMotionPreference.addEventListener('change', event => {
    if (event.matches) active.forEach(animation => animation.cancel());
  });

  for (const [selector, distance, stagger, duration, hanging] of reveals) {
    const elements = [...document.querySelectorAll(selector)];
    if (!elements.length) continue;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        observer.unobserve(element);
        if (siteMotionPreference.matches || element.contains(document.activeElement)) continue;
        const index = elements.indexOf(element);
        const rotation = hanging ? ' rotate(' + (index % 2 ? 1 : -1) + 'deg)' : '';
        const animation = element.animate([
          { opacity: .63, transform: 'translateY(' + (hanging ? -distance : distance) + 'px)' + rotation },
          { opacity: 1, transform: 'none' },
        ], { duration, delay: Math.min(index, 3) * stagger, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
        active.add(animation);
        animation.finished.then(() => active.delete(animation), () => active.delete(animation));
      }
    }, { threshold: .12 });
    elements.forEach(element => observer.observe(element));
  }
}
