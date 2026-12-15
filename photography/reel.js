(() => {
  const panel = document.querySelector('#city-reel');
  const video = panel.querySelector('video');
  const [play, sound, close] = panel.querySelectorAll('button');
  const key = 'kc-bloem-reel-closed';
  try { if (sessionStorage.getItem(key)) return; } catch {}
  const label = (button, text) => {
    button.title = text;
    button.setAttribute('aria-label', text);
  };
  function sync() {
    label(play, video.paused ? 'Play reel' : 'Pause reel');
    play.querySelector('path').setAttribute('d',video.paused ? 'M6 3 21 12 6 21Z' : 'M5 4h5v16H5ZM14 4h5v16h-5Z');
    label(sound, video.muted ? 'Turn sound on' : 'Mute reel');
    sound.classList.toggle('silent',video.muted);
    sound.querySelector('.waves').setAttribute('d',video.muted ? 'm15 9 7 7m0-7-7 7' : 'M15 8q4 4 0 8M18 4q8 8 0 16');
  }
  ['play','pause','volumechange'].forEach(event => video.addEventListener(event,sync));
  let closed = false;
  function dismiss() {
    closed = true;
    video.pause();
    video.removeAttribute('src');
    video.load();
    panel.remove();
    try { sessionStorage.setItem(key,'1'); } catch {}
  }
  close.onclick = dismiss;
  panel.onkeydown = e => { if(e.key === 'Escape') dismiss(); };
  play.onclick = () => video.paused ? video.play().catch(sync) : video.pause();
  sound.onclick = () => {
    video.muted = !video.muted;
    if (!video.muted && video.paused) video.play().catch(sync);
  };
  const consent = window.innerWidth > 630 ? null : document.querySelector('#kc-consent');
  async function start() {
    if (closed || (consent && !consent.hidden)) return;
    panel.hidden = false;
    video.src = '/photography/bloemfontein-reel.mp4';
    video.muted = false;
    sync();
    try { await video.play(); }
    catch (error) {
      if (closed || error.name !== 'NotAllowedError') return;
      video.muted = true;
      sync();
      video.play().catch(sync);
    }
  }
  if (consent && !consent.hidden) {
    const observer = new MutationObserver(() => {
      if (consent.hidden) { observer.disconnect(); start(); }
    });
    observer.observe(consent,{attributes:true,attributeFilter:['hidden']});
  } else start();
})();