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
  $('agenda').innerHTML=month===1?'<p class="tag">'+chosen+' February 2027 · SAST</p><h2>'+title+'</h2><b>'+time+'</b><p>'+text+'</p><a class="more" href="'+(chosen===6?'#schedule':chosen===3&&!closed?'https://enter.chiptimer.co.za/?event=kloppers-marathon-2027-2027':'#collection')+'">'+(chosen===6?'View start times':chosen===3&&!closed?'Enter on ChipTimer':'Collection details')+' →</a>':'<p class="tag">'+label+'</p><h2>No events listed</h2><p>Choose “Back to race day” for the February 2027 schedule.</p>';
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
