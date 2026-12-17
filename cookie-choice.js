// Shared head script. This is the only Google tag loader on club pages.
(() => {
  'use strict';
  if (window.KloppersConsent) return;
  const key = 'kc-consent-v2', legacy = 'kc-analytics-v1', target = 'G-FMYQDVP2NJ';
  const layer = window.dataLayer = window.dataLayer || [];
  function tag() { layer.push(arguments); }
  window.gtag = tag;
  const signals = (analytics, ads) => {
    const ad = ads ? 'granted' : 'denied';
    return {analytics_storage: analytics ? 'granted' : 'denied', ad_storage:ad, ad_user_data:ad, ad_personalization:ad};
  };
  tag('consent','default',signals(false,false));
  tag('set','ads_data_redaction',true);
  const blocked = () => document.documentElement.dataset.under18 === 'true';
  const empty = () => ({analytics:false,ads:false,minor:false});
  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && ['analytics','ads','minor'].every(k => typeof item[k] === 'boolean'))
        return {analytics:item.analytics,ads:item.ads && !item.minor,minor:item.minor};
    } catch {}
    return null;
  }
  function forgetCookies(analytics, ads) {
    try {
      for (const pair of document.cookie.split(';')) {
        const name = pair.trim().split('=')[0];
        if (!((!analytics && /^_(ga($|_)|gid$|gat)/.test(name)) ||
              (!ads && /^(_gcl_|_gac_|_gads$|_gpi$|__gads$|__gpi$|FPAU$|FPGCL)/.test(name)))) continue;
        for (const domain of ['', '; Domain=kloppersclub.co.za']) {
          document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+domain;
        }
      }
    } catch {}
  }
  let saved = read(), current = empty(), loaded = false;
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const url = canonical && new URL(canonical);
  // Public static pages only. Never copy arbitrary input, query strings or fragments into GA.
  const validPage = url && url.origin === location.origin &&
    /^\/(?:[a-z][a-z0-9-]*\/)*(?:[a-z][a-z0-9-]*(?:\.html)?)?$/.test(url.pathname) &&
    !/\d{7}/.test(url.pathname) && !url.search && !url.hash &&
    [url.pathname,url.pathname+'index.html',url.pathname+'.html'].includes(location.pathname);
  const sensitive = () => {
    for (const [k,v] of new URLSearchParams(location.search)) {
      if (['year','competition','category','location'].includes(k) &&
          [...(document.getElementById('gallery-'+k)?.options || [])].some(option=>option.value===v)) continue;
      if (k==='distance' && ['5','10','21.1','42.2'].includes(v)) continue;
      if (/^(gclid|wbraid|gbraid|gad_source|gad_campaignid|fbclid|msclkid)$/.test(k) && /^[A-Za-z0-9_.-]{1,250}$/.test(v) && !/^\d{7,}$/.test(v)) continue;
      if (/^utm_(source|medium|campaign|content|term|id)$/.test(k) && /^[\w .-]{1,90}$/.test(v) && !/\d{7}/.test(v)) continue;
      return true;
    }
    return location.hash && !/^#[a-z][a-z0-9_-]{0,60}$/i.test(location.hash);
  };
  function send(name) {
    if (loaded && current.analytics && !sensitive()) tag('event',name,{send_to:target});
  }
  function apply(choice) {
    const minor = choice.minor || blocked();
    const analytics = choice.analytics, ads = choice.ads && !minor;
    current = {analytics,ads,minor};
    window['ga-disable-'+target] = !analytics;
    tag('set',{allow_google_signals:ads,allow_ad_personalization_signals:ads});
    tag('consent','update',signals(analytics,ads));
    forgetCookies(analytics,ads);
    if (loaded || !analytics || !validPage || sensitive()) return;
    loaded = true;
    tag('set',{page_location:url.href,page_referrer:'',page_title:document.title,ignore_referrer:true});
    tag('js',new Date());
    if (!document.querySelector('script[src*="id=GTM-MJVPKJN2"]')) {
      layer.push({'gtm.start':Date.now(),event:'gtm.js'});
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MJVPKJN2';
      document.head.append(script);
    }
    if (url.pathname === '/photography/home') send('photography_club_view');
    if (url.pathname === '/photography/competitions.html') send('competition_view');
  }
  // Keep contact URLs and shop links away from GA enhanced outbound measurement.
  // Native anchor navigation still runs. Custom events carry no URL or link text.
  function click(e) {
    const a = e.target.closest?.('a[href]');
    if (!a || !loaded) return;
    let dest;
    try { dest = new URL(a.href,location.href); } catch { return; }
    if (dest.origin === location.origin) return;
    e.stopImmediatePropagation();
    if (!e.isTrusted || e.defaultPrevented || (e.type==='auxclick' && e.button!==1)) return;
    if (dest.protocol!=='https:') return;
    const host = dest.hostname.replace(/^www\./,'');
    if (host==='kloppers.co.za') send('outbound_kloppers_click');
    if (host==='klopperssport.co.za') send('outbound_kloppers_sport_click');
  }
  for (const type of ['click','auxclick']) window.addEventListener(type,click,true);
  const completed = new Set();
  // Future integrations call only from a verified server success handler.
  window.KloppersConsent = Object.freeze({
    confirmed(name,receipt) {
      if (!['login','sign_up','competition_entry','club_registration'].includes(name) ||
          !loaded || !current.analytics || typeof receipt!=='string' || !/^[a-f0-9-]{32,36}$/i.test(receipt)) return;
      const id = 'kc-done-'+name+'-'+receipt;
      if (completed.has(id)) return;
      try { if (sessionStorage.getItem(id)) return; sessionStorage.setItem(id,'1'); } catch {}
      completed.add(id);
      send(name);
    },
    markUnder18() {
      document.documentElement.dataset.under18='true';
      save(current.analytics,false,true);
    }
  });
  const panel = document.createElement('section');
  panel.id = 'kc-consent';
  panel.setAttribute('aria-labelledby','kc-title');
  panel.innerHTML = `
    <strong id="kc-title">Your cookie choices</strong>
    <p>Necessary cookies keep the site working. With your permission, Google Analytics measures visits and Google Ads helps Kloppers and Kloppers Sport show personalised ads based on your visits. <a href="/photography/privacy.html#cookies">Privacy notice</a></p>
    <label class="kc-age"><input type="checkbox" id="kc-minor"> I’m under 18. Keep advertising off.</label>
    <p id="kc-age-info">Allowing advertising, including through Accept All, confirms you’re 18 or older.</p>
    <div id="kc-options" hidden>
      <label><input type="checkbox" checked disabled><span><b>Necessary cookies</b>Always on for essential functions and saving your choices.</span></label>
      <label><input type="checkbox" id="kc-analytics"><span><b>Analytics cookies</b>Measure visits, competition views and shop clicks.</span></label>
      <label><input type="checkbox" id="kc-ads"><span><b>Advertising and remarketing cookies</b>Allow Google to use data for ads, personalisation and remarketing. GA4 audiences also require analytics.</span></label>
    </div>
    <div class="kc-actions">
      <button type="button" value="all">Accept All</button>
      <button type="button" value="none">Reject Optional</button>
      <button type="button" value="edit" aria-controls="kc-options" aria-expanded="false">Customise</button>
    </div>
    <button type="button" value="cancel" hidden>Cancel</button>`;
  const find = s => panel.querySelector(s);
  const options=find('#kc-options'), ana=find('#kc-analytics'), ads=find('#kc-ads'), minor=find('#kc-minor');
  const edit=find('[value=edit]'), cancel=find('[value=cancel]');
  const settings = document.createElement('button');
  settings.type='button'; settings.id='kc-settings'; settings.textContent='Cookie settings';
  settings.setAttribute('aria-controls',panel.id);
  document.body.append(panel);
  (document.querySelector('footer nav, footer:not(.site-footer)') || document.querySelector('footer') || document.body).append(settings);
  function age() {
    minor.disabled=blocked();
    if (blocked()) minor.checked=true;
    ads.disabled=minor.checked;
    if (ads.disabled) ads.checked=false;
    find('#kc-age-info').textContent=minor.checked ? 'Accept All will allow analytics only.' : 'Allowing advertising, including through Accept All, confirms you’re 18 or older.';
  }
  function show(custom) {
    panel.hidden=false;
    settings.setAttribute('aria-expanded','true');
    options.hidden=!custom;
    edit.textContent=custom?'Save choices':'Customise';
    edit.setAttribute('aria-expanded',String(custom));
    cancel.hidden=!saved && !custom;
    ana.checked=current.analytics; ads.checked=current.ads; minor.checked=current.minor;
    age();
  }
  function close() {
    panel.hidden=true;
    settings.setAttribute('aria-expanded','false');
    if (reopened) settings.focus({preventScroll:true});
    reopened=false;
  }
  function save(analytics,advertising,under18) {
    saved={analytics,ads:advertising && !under18 && !blocked(),minor:under18 || blocked()};
    try { localStorage.removeItem(legacy); localStorage.setItem(key,JSON.stringify(saved)); } catch {
      try { localStorage.removeItem(key); } catch {}
    }
    apply(saved); close();
  }
  let reopened=false;
  settings.onclick=()=>{reopened=true;show(true);ana.focus({preventScroll:true});};
  minor.onchange=()=>{
    age();
    if (minor.checked && !current.minor) {
      const analyticsDraft=ana.checked;
      const wasCustom=!options.hidden;
      const restore=reopened;
      save(current.analytics,false,true);
      reopened=restore;
      show(wasCustom);
      ana.checked=analyticsDraft;
      minor.focus({preventScroll:true});
    }
  };
  function cancelChanges(){if(saved)close();else show(false);}
  panel.onkeydown=e=>{if(e.key==='Escape')cancelChanges();};
  panel.onclick=e=>{
    const action=e.target.value;
    if(action==='edit' && options.hidden) {
      const m=minor.checked; show(true); minor.checked=m; age(); ana.focus(); return;
    }
    if(action==='cancel')return cancelChanges();
    if(action==='all')save(true,true,minor.checked);
    if(action==='none')save(false,false,minor.checked);
    if(action==='edit')save(ana.checked,ads.checked,minor.checked);
  };
  function sync(){
    saved=read();
    if (blocked() && saved && !saved.minor) return save(saved.analytics,false,true);
    if(saved) { apply(saved); close(); }
    else { apply(empty()); show(false); }
  }
  window.addEventListener('storage',e=>{if(e.key===key || e.key===null)sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  if (saved) sync();
  else {
    forgetCookies(false,false);
    show(false);
    // v1 was analytics-only. Request fresh explicit choices and never infer ad permission.
    try { localStorage.removeItem(legacy); } catch {}
  }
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
