(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const modal = byId('wf-modal'), menu = byId('km-watches');
  const root = '/watch-faces/';
  const cards = new Map([...document.querySelectorAll('.wf-card')].map(a => [a.dataset.design, a]));
  if (!modal || !modal.showModal || !cards.size) return;
  let device = /Android/i.test(navigator.userAgent) ? 'galaxy' : 'apple';
  let current = '';
  function choose(key) {
    device = key;
    for (const btn of modal.querySelectorAll('[data-device]')) {
      const chosen = btn.dataset.device === key;
      btn.setAttribute('aria-pressed', String(chosen));
      byId('wf-' + btn.dataset.device).hidden = !chosen;
    }
    byId('wf-art').dataset.show = key;
    byId('wf-advanced').open = byId('wf-concept').open = false;
  }
  function display(id) {
    const card = cards.get(id);
    if (!card) return;
    current = id;
    const name = card.querySelector('strong').firstChild.textContent;
    const path = root + 'km-' + id;
    const views = card.querySelector('.wf-pair').cloneNode(true);
    for (const picture of views.querySelectorAll('img')) picture.loading = 'eager';
    byId('wf-art').replaceChildren(views);
    byId('wf-name').textContent = name;
    byId('wf-label').textContent = 'KM ' + name;
    byId('wf-code').src = root + id + '-qr.svg';
    const file = byId('wf-file');
    file.href = path + '.watchface';
    byId('wf-iphone').href = path + '-apple.jpg';
    byId('wf-android').href = path + '-galaxy.jpg';
    byId('wf-zip').href = path + '-galaxy.zip';
    byId('wf-zip').textContent = 'Download ' + name + ' ZIP';
    for (const b of byId('wf-styles').children) b.setAttribute('aria-pressed', String(b.value===id));
    choose(device);
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    modal.querySelector('.wf-content').scrollTop = 0;
    // Safari hands off only when the server identifies the file as an Apple Watch face.
    file.hidden = true;
    const status = byId('wf-compat');
    status.textContent = 'You can also use the photo below.';
    fetch(file.href,{method:'HEAD'}).then(response=>{
      if(current !== id) return;
      if(response.ok && response.headers.get('content-type')?.split(';')[0].trim()==='application/vnd.apple.watchface') {
        file.hidden = false;
        status.textContent = 'This file hasn’t been tested on a watch. If it won’t open, use the photo below.';
      } else status.textContent = 'Use the photo below to set up your watch.';
    }).catch(()=>{ if (current===id) status.textContent = 'Use the photo below to set up your watch.'; });
  }
  for (const [id,card] of cards) {
    const button=document.createElement('button');
    button.textContent=card.querySelector('strong').firstChild.textContent;
    button.value=id;
    button.addEventListener('click',()=>{ display(id); byId('wf-close').focus(); });
    byId('wf-styles').append(button);
  }
  for (const a of document.querySelectorAll('a[data-design]')) {
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0) return;
      e.preventDefault();
      if(menu?.open){menu.open=false;menu.querySelector('summary').focus();}
      display(a.dataset.design);
    });
  }
  for(const btn of modal.querySelectorAll('[data-device]')) btn.onclick=()=>choose(btn.dataset.device);
  byId('wf-advanced').ontoggle=e=>{if(e.target.open)byId('wf-dial').src='/km-'+current+'.png';};
  byId('wf-concept').ontoggle=e=>{if(e.target.open)byId('wf-sample').src='/km-'+current+'-concept.webp';};
  byId('wf-close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();
  });
  modal.addEventListener('close',()=>{
    if(cards.has(location.hash.slice(1))) history.replaceState(null,'',location.pathname+location.search);
  });
  if(menu) {
    document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
  }
  const fromHash=()=>display(location.hash.slice(1));
  window.addEventListener('hashchange',fromHash);
  fromHash();
})();
