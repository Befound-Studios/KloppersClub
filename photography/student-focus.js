(() => {
  const kit = document.getElementById('student-kit');
  if (!kit || !window.IntersectionObserver || !Element.prototype.animate) return;
  const intro = kit.querySelector('.kit-intro');
  const lines = [...kit.querySelectorAll('.kit-lines p')];
  const bars = kit.querySelectorAll('.kit-progress i');
  const skip = kit.querySelector('.kit-skip');
  const replay = kit.querySelector('.kit-replay');
  const title = kit.querySelector('h2');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const durations = [1450, 1800, 1950];
  const details = kit.querySelectorAll('.student-copy,.kit-ribbon');
  let timer, started = false, transition;
  function reveal(instant = false) {
    clearTimeout(timer);
    transition?.cancel();
    const finish = () => {
      const moveFocus = intro.contains(document.activeElement);
      intro.hidden = true;
      details.forEach(el => el.inert = false);
      replay.hidden = motion.matches;
      kit.classList.add('kit-ready');
      if (moveFocus) title.focus({preventScroll:true});
    };
    if (instant || motion.matches) return finish();
    transition = intro.animate([
      {clipPath:'inset(0 0 0 0)',opacity:1},
      {clipPath:'inset(48% 0 48% 0)',opacity:.92,offset:.8},
      {clipPath:'inset(50% 0 50% 0)',opacity:0}
    ],{duration:300,easing:'cubic-bezier(.7,0,.2,1)'});
    transition.onfinish = finish;
  }
  function frame(n) {
    lines.forEach((el,i) => el.hidden = i !== n);
    intro.querySelector('.kit-count').textContent = '0'+(n+1)+' / 03';
    intro.style.setProperty('--duration', durations[n]+'ms');
    bars.forEach((bar,i) => bar.className = i<n ? 'done' : i===n ? 'current' : '');
    timer = setTimeout(() => n===2 ? reveal() : frame(n+1),durations[n]);
  }
  function play(manual) {
    started = true;
    kit.classList.remove('kit-ready');
    intro.hidden = false;
    details.forEach(el => el.inert = true);
    frame(0);
    if (manual) {
      kit.scrollIntoView({block:'start',behavior:'smooth'});
      skip.focus({preventScroll:true});
    }
  }
  skip.onclick = () => reveal(true);
  replay.onclick = () => play(true);
  intro.onkeydown = event => { if (event.key==='Escape') reveal(true); };
  motion.addEventListener('change', () => reveal(true));
  if (motion.matches) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!started && entry.intersectionRatio>=.28 && !motion.matches) play(false);
    else if (started && !entry.isIntersecting && !intro.hidden) reveal(true);
  },{threshold:[0,.28]});
  observer.observe(kit);
  intro.hidden = false;
  details.forEach(el => el.inert = true);
})();
