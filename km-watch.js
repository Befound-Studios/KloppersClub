(() => {
 const byId=id=>document.getElementById(id);
 const menu=byId('km-watches'), panel=byId('kw-panel'), help=byId('kw-help');
 const pair=byId('kw-pair'), dial=byId('kw-dial'), mode=byId('kw-mode');
 let id,name;
 function preview(idle) {
   dial.hidden=!idle; pair.hidden=idle;
   if(idle)dial.querySelector('img').src='/km-'+id+'.png';
   else pair.src='/km-'+id+'-concept.webp';
   pair.alt=name+' workout concept on Apple Watch (left) and Samsung Galaxy Watch (right)';
   byId('kw-caption').textContent=idle?'Galaxy Watch · Face preview · Sample data':'Workout concept · Apple Watch / Galaxy Watch';
   byId('kw-info').textContent=idle?'The face shows your time, heart rate when available and the date. Open Run launches the run app.':'Sample readings show the workout layout. The run app displays time, heart rate, kilometres and elapsed time. The installed design may differ.';
   mode.textContent=idle?'View both workout concepts':'Preview the Galaxy watch face';
 }
 function select(btn) {
   id=btn.dataset.look; name=btn.textContent;
   byId('kw-name').textContent=name;
   for(const b of byId('kw-picks').children)b.setAttribute('aria-pressed',String(b.dataset.look===id));
   preview(false);
 }
 for(const b of menu.querySelectorAll('button')){
   const copy=b.cloneNode(true);
   byId('kw-picks').append(copy);copy.onclick=()=>select(copy);
   b.onclick=()=>{menu.open=false;menu.querySelector('summary').focus();select(b);panel.showModal();panel.scrollTop=0};
 }
 document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});
 mode.onclick=()=>preview(dial.hidden);
 for(const b of panel.querySelectorAll('[data-setup]'))b.onclick=()=>{
   const galaxy=b.dataset.setup==='galaxy',link=byId('kw-download');
   byId('kw-galaxy').hidden=!galaxy;byId('kw-apple').hidden=galaxy;
   byId('kw-title').textContent=galaxy?name+' · Galaxy setup':'Apple Watch · Developer setup';
   byId('kw-select').textContent='KM '+name;
   link.href=galaxy?'/km-'+id+'-test.zip':'/km-apple-source.zip';
   link.textContent=galaxy?'Download '+name+' ZIP':'Download watchOS source ZIP';
   help.showModal();help.scrollTop=0;
 };
 for(const d of [panel,help]){
   d.querySelector('.kw-close').onclick=()=>d.close();
   d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 }
})();
