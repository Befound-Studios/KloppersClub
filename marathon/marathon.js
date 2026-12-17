'use strict';
const $=id=>document.getElementById(id);
const menu=document.querySelector('.menu');
menu.onclick=()=>menu.setAttribute('aria-expanded',String($('nav').classList.toggle('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('open'))menu.click()});
const closed=Date.now()>=Date.parse('2027-02-03T18:00:00+02:00');
if(closed)document.querySelectorAll('[data-enter]').forEach(a=>{
  a.href='calendar.html#collection';a.textContent=Date.now()>=Date.parse('2027-02-05T19:30:00+02:00')?'Entries closed':'Entry info';
});
if($('days')){
 const dates={
  3:['Online entries close','18:00','Complete payment on ChipTimer before the deadline. Places are limited.'],
  4:['Entries & number collection','16:00 – 19:30','Manual entries subject to availability. Collect your number at the main rugby field.'],
  5:['Last manual entries','15:00 – 19:30','Collect your number at the main rugby field. Manual entries only while places remain.'],
  6:['Race day','05:30 – 06:00','42.2 km · 05:30<br>21.1 km · 05:40<br>10 km · 05:50<br>5 km · 06:00<br>Number collection only from 04:30 to 05:15.']
 };
 let month=1, chosen=6;
 const render=()=>{
  let date=new Date(2027,month,1),label=date.toLocaleDateString('en-ZA',{month:'long',year:'numeric'});
  $('month').textContent=label;
  $('days').innerHTML=['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<b>'+d+'</b>').join('')+'<span></span>'.repeat((date.getDay()+6)%7);
  for(let d=1;d<=new Date(2027,month+1,0).getDate();d++){
   const ev=month===1&&dates[d],el=document.createElement(ev?'button':'span');
   el.textContent=d;
   if(ev){el.setAttribute('aria-label',d+' February 2027 '+ev[0]);el.setAttribute('aria-pressed',d===chosen);el.onclick=()=>{chosen=d;render();$('days').querySelector('[aria-pressed=true]').focus({preventScroll:true})}}
   $('days').append(el);
  }
  const [title,time,text]=dates[chosen];
  $('agenda').innerHTML=month===1?'<p class="tag">'+chosen+' February 2027 · SAST</p><h2>'+title+'</h2><b>'+time+'</b><p>'+text+'</p><a class="more" href="'+(chosen===6?'#schedule':chosen===3&&!closed?'https://enter.chiptimer.co.za/?event=kloppers-marathon-2027-2027':'#collection')+'">'+(chosen===6?'View start times':chosen===3&&!closed?'Enter on ChipTimer':'Collection details')+'</a>':'<p class="tag">'+label+'</p><h2>No events listed</h2><p>Choose “Back to race day” for the February 2027 schedule.</p>';
 };
 $('prev').onclick=()=>{month--;render()};$('next').onclick=()=>{month++;render()};$('reset').onclick=()=>{month=1;chosen=6;render()};render();
 const distance=new URLSearchParams(location.search).get('distance');
 document.querySelectorAll('[data-km]').forEach(el=>el.classList.toggle('selected',el.dataset.km===distance));
}
if($('items')){
 const filters=['year','type','distance'],cards=[...$('items').children];
 const update=()=>{
  cards.forEach(c=>c.hidden=filters.some(k=>$(k).value&&c.dataset[k]&&c.dataset[k]!==$(k).value));
  const n=cards.filter(c=>!c.hidden).length;
  $('count').textContent=n?n+(n===1?' result':' results'):'No matches yet. Try another race or reset the filters.';
 };
 filters.forEach(k=>$(k).onchange=update);
 $('clear').onclick=()=>{filters.forEach(k=>$(k).value='');update()};update();
 const modal=document.querySelector('dialog');
 document.querySelectorAll('.art').forEach(a=>a.onclick=e=>{if(!modal.showModal)return;e.preventDefault();const img=modal.querySelector('img');img.src=a.href;img.alt=a.querySelector('img').alt;modal.showModal()});
 modal.querySelector('button').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()};
}

// Reveal a section once, only when it enters the viewport.
const motionOK = matchMedia('(prefers-reduced-motion: no-preference)');
if ('IntersectionObserver' in window && motionOK.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      reveal.unobserve(el);
      if (!motionOK.matches || el.contains(document.activeElement)) continue;
      el.classList.add('arrive');
      el.addEventListener('animationend', e => {
        if (e.target === el) el.classList.remove('arrive');
      });
    }
  }, {threshold:0});
  document.querySelectorAll(' main > section,main > div > section,main > .strip,footer .footer-inner').forEach(el=>reveal.observe(el));
}

// A short, direction-aware trail. Only redraw while the mouse is moving.
const fineMouse = matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none)');
if (fineMouse.matches && motionOK.matches) {
  const orange = getComputedStyle(document.documentElement).getPropertyValue('--orange').trim();
  const trail = document.createElement('canvas');
  trail.id='pace-lines';
  trail.setAttribute('aria-hidden','true');
  const ctx=trail.getContext('2d');
  document.body.append(trail);
  let last, frame, strokes=[];
  function clearTrail(){
    cancelAnimationFrame(frame); frame=0; last=null; strokes=[];
    ctx.clearRect(0,0,innerWidth,innerHeight);
  }
  function resizeTrail(){
    const scale=Math.min(devicePixelRatio||1,2);
    trail.width=innerWidth*scale; trail.height=innerHeight*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    clearTrail();
  }
  function draw(t){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    strokes=strokes.filter(s=>t-s.t<145);
    ctx.lineCap='round';
    strokes.forEach(({x,y,a,len,t:born})=>{
      const f=Math.min(1,1-(t-born)/145);
      ctx.save(); ctx.translate(x,y); ctx.rotate(a);
      for(let i=-1;i<=1;i++){
        const start=10+Math.abs(i)*9+i*4, end=start+len*(i===0?1:.62)*f;
        const ink=ctx.createLinearGradient(-start,0,-end,0);
        ink.addColorStop(0,i===1?'#183b78':orange);
        ink.addColorStop(1,i===1?'#183b7800':orange+'00');
        ctx.globalAlpha=.82*f;ctx.strokeStyle=ink;ctx.lineWidth=i===0?2.8:1.6;
        ctx.beginPath();ctx.moveTo(-start,i*5);ctx.lineTo(-end,i*5);ctx.stroke();
      }
      ctx.restore();
    });
    frame=strokes.length?requestAnimationFrame(draw):0;
  }
  resizeTrail();
  addEventListener('resize',resizeTrail);
  addEventListener('blur',clearTrail);
  document.documentElement.addEventListener('pointerleave',clearTrail);
  motionOK.addEventListener('change',clearTrail);
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!motionOK.matches||!fineMouse.matches)return;
    const x=e.clientX,y=e.clientY,t=performance.now(),prev=last;
    last={x,y,t};
    if(!prev||t-prev.t>100)return;
    const dx=x-prev.x,dy=y-prev.y,speed=Math.hypot(dx,dy)/Math.max(5,t-prev.t);
    if(speed<.09 || (strokes.length && t-strokes[strokes.length-1].t<14))return;
    strokes.push({x,y,t,a:Math.atan2(dy,dx),len:Math.min(100,20+speed*32)});
    if(!frame)frame=requestAnimationFrame(draw);
  },{passive:true});
}

if ($('race-select')) {
  const picker = $('race-select');
  const instructions = $('race-help').textContent;
  const register = document.querySelector('header [data-enter]');
  function switchRace() {
    const soon = picker.value === 'upcoming';
    $('current-race').hidden = soon;
    $('future-race').hidden = !soon;
    register.hidden = soon;
    $('race-help').textContent = soon
      ? 'More races will be announced here. Check back for entry dates and race details.'
      : instructions;
  }
  picker.addEventListener('change',switchRace);
  $('show-current').addEventListener('click',()=>{
    picker.value='bloemfontein';
    switchRace();
    picker.focus();
    picker.scrollIntoView({block:'center'});
  });
  window.addEventListener('pageshow',switchRace);
  switchRace();
}

/* Start painting in CSS. Never keep the page covered for a slow external resource. */
(() => {
  const overlay = document.querySelector('.km-sweep');
  if (!overlay) return;
  const clear = () => overlay.remove();
  if (getComputedStyle(overlay).display === 'none') return clear();
  const loaded = new Promise(resolve => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', resolve, {once:true});
  });
  const stripe = overlay.firstElementChild.getAnimations()[0];
  Promise.all([loaded, stripe?.finished]).then(() => {
    if (overlay.isConnected && getComputedStyle(overlay).visibility !== 'hidden')
      overlay.classList.add('km-loaded');
  }, clear);
  overlay.addEventListener('animationend', e => {
    if (e.animationName !== 'km-stripe') clear();
  });
  window.addEventListener('pagehide', clear, {once:true});
  window.addEventListener('keydown', clear, {once:true});
  window.addEventListener('pointerdown', clear, {once:true,passive:true});
})();
