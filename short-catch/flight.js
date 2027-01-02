'use strict';
try {
  document.documentElement.classList.toggle('light', localStorage.getItem('theme') === 'light');
} catch {}

// The large mesh inspector and the small replay controls are independent.
const main=document.querySelector('main');
main.classList.add('instruments');
function activate(){
  import(main.dataset.playback).catch(()=>main.classList.remove('instruments'));
}
if ('IntersectionObserver' in window) {
  const obs=new IntersectionObserver(rows=>{
    if(rows.some(r=>r.isIntersecting)){obs.disconnect();activate()}
  },{rootMargin:'380px 0px'});
  for(const node of main.querySelectorAll('#controller,#physics'))obs.observe(node);
}else activate();

const copy=document.getElementById('copy-code');
const policy=document.getElementById('policy');
const chinese=document.documentElement.lang.startsWith('zh');
let revert;
copy.hidden=false;
copy.onclick=async()=>{
  try{
    await navigator.clipboard.writeText(policy.textContent);
    copy.textContent=chinese?'已复制':'Copied';
  }catch{
    const range=document.createRange(),selection=window.getSelection();
    range.selectNodeContents(policy);
    selection.removeAllRanges();selection.addRange(range);
    copy.textContent=chinese?'已选中':'Selected';
  }
  clearTimeout(revert);
  revert=setTimeout(()=>{copy.textContent=chinese?'复制':'Copy'},1700);
};

// Regular links remain playable if scripting, native dialogs or codecs are missing.
const cinema = document.querySelector('#cinema');
const film = cinema.querySelector('video');
const chapters = cinema.querySelector('.chapters');
const breaks = [...chapters.querySelectorAll('button')];
const failure = cinema.querySelector('.video-error');
for (const trigger of document.querySelectorAll('[data-film]')) {
  trigger.addEventListener('click', e => {
    if (!cinema.showModal || e.altKey || e.metaKey || e.shiftKey || e.ctrlKey) return;
    e.preventDefault();
    const name=trigger.dataset.film;
    chapters.hidden=name!=='mission';
    failure.hidden=true;
    failure.querySelector('a').href=trigger.href;
    document.querySelector('#film-name').textContent='Short Catch · '+(name==='mission' ? (chinese?'完整任务 · 299 字节版':'Full mission · 299 bytes') : (chinese?'两次捕获 · 299 字节版':'Both catches · 299 bytes'));
    for (const [lang,label] of [['en','English'],['zh','中文']]) {
      const track=document.createElement('track');
      Object.assign(track,{kind:'captions',srclang:lang,label,src:name+'.'+lang+'.vtt'});
      film.append(track);
    }
    cinema.showModal();
    film.src=trigger.href;
    film.play().catch(()=>{ /* Native controls remain usable if autoplay is disabled. */ });
  });
}
cinema.querySelector('.close').onclick=()=>cinema.close();
cinema.addEventListener('click',e=>{
  if(e.target!==cinema)return;
  const r=cinema.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) cinema.close();
});
cinema.addEventListener('close',()=>{
  film.pause();
  film.removeAttribute('src');
  film.replaceChildren();
  film.load();
});
film.addEventListener('error',()=>{if(cinema.open && film.hasAttribute('src'))failure.hidden=false});
for (const button of breaks) button.onclick=()=>{
  film.currentTime=+button.dataset.time;
  film.play().catch(()=>{});
};
film.addEventListener('timeupdate',()=>{
  if(chapters.hidden) return;
  const current=breaks.filter(b=>film.currentTime>=+b.dataset.time).at(-1);
  breaks.forEach(b=>b===current?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
});
window.addEventListener('pagehide',()=>{if(cinema.open)cinema.close()});

// Leave the large still as a regular link when scripts or dialogs are unavailable.
const inspector=document.querySelector('#inspector');
let view;
function photo(trigger){
  view.abort();
  view=new AbortController();
  const {signal}=view;
  inspector.querySelector('canvas')?.remove();
  const box=inspector.querySelector('.viewport');
  const img=trigger.querySelector('img').cloneNode();
  img.loading='eager';
  box.prepend(img);
  inspector.dataset.ready='fallback';
  let scale=1,x=0,y=0;
  function show(){
    x=Math.max(-box.clientWidth*(scale-1)/2,Math.min(x,box.clientWidth*(scale-1)/2));
    y=Math.max(-box.clientHeight*(scale-1)/2,Math.min(y,box.clientHeight*(scale-1)/2));
    img.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  }
  for(const button of inspector.querySelectorAll('.model-actions button')) {
    button.addEventListener('click',()=>{
      const k=button.dataset.action;
      scale=Math.max(1,Math.min(5,k==='reset'?1:k==='in'?scale*1.5:scale/1.5));
      show();
    },{signal});
  }
  img.ondragstart=()=>false;
  img.onpointerdown=e=>img.setPointerCapture(e.pointerId);
  img.onpointermove=e=>{if(img.hasPointerCapture(e.pointerId)){x+=e.movementX;y+=e.movementY;show()}};
  signal.addEventListener('abort',()=>img.remove(),{once:true});
}
for(const trigger of document.querySelectorAll('a[data-model]')){
  trigger.addEventListener('click',async e=>{
    if(!inspector.showModal||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    view?.abort();
    view=new AbortController();
    const {signal}=view;
    const {title,focus,other}=trigger.dataset;
    inspector.dataset.ready='loading';
    inspector.querySelector('#model-name').textContent=title;
    inspector.querySelector('[data-action=focus]').textContent=focus;
    inspector.querySelector('[data-action=other]').textContent=other;
    inspector.showModal();
    try{
      const {inspect}=await import(inspector.dataset.module);
      if(!signal.aborted)await inspect(inspector,trigger,signal);
    }catch{
      if(!signal.aborted)photo(trigger);
    }
  });
}
inspector.querySelector('.close').onclick=()=>inspector.close();
inspector.addEventListener('click',e=>{
  if(e.target!==inspector)return;
  const r=inspector.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)inspector.close();
});
inspector.addEventListener('close',()=>{
  if(inspector.open)return;
  view?.abort();view=null;
  delete inspector.dataset.ready;
});
window.addEventListener('pagehide',()=>{if(inspector.open)inspector.close()});

// Keep the cover in the critical path. Decode the silent loop only while visible.
const loop=document.querySelector('#ascent'),toggle=document.querySelector('#loop-switch');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches||navigator.connection?.saveData, inFrame=false;
function playLoop(){
  const on=inFrame&&!paused&&!document.hidden&&!document.querySelector('dialog[open]');
  if(!on){loop.pause();return}
  if(!loop.src)loop.src=loop.dataset.file;
  loop.muted=true;
  loop.play().catch(e=>{if(e.name!=='AbortError'){paused=true;switchState()}});
}
function switchState(){
  toggle.setAttribute('aria-label',paused?(chinese?'播放发射背景':'Play launch background'):(chinese?'暂停发射背景':'Pause launch background'));
  toggle.classList.toggle('paused',!!paused);
}
toggle.onclick=()=>{paused=!paused;switchState();playLoop()};
loop.onplaying=()=>loop.classList.add('visible');
loop.onerror=()=>{toggle.hidden=true;loop.classList.remove('visible')};
if('IntersectionObserver' in window){
  toggle.hidden=false;switchState();
  new IntersectionObserver(([entry])=>{inFrame=entry.isIntersecting;playLoop()}).observe(loop);
  document.addEventListener('visibilitychange',playLoop);
  document.addEventListener('toggle',e=>{if(e.target instanceof HTMLDialogElement)playLoop()},true);
  reduce.addEventListener('change',()=>{paused=reduce.matches;switchState();playLoop()});
}
