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
