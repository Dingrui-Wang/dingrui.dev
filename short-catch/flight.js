'use strict';
try {
  document.documentElement.classList.toggle('light', localStorage.getItem('theme') === 'light');
} catch {}

// Read the plotted samples themselves. Select an actual sample, even in the
// nonuniform 4–40 ms contact log, and preserve jumps at ignition and contact.
for (const figure of document.querySelectorAll('.trace')) {
  const plot = figure.querySelector('.plot');
  const input = plot.querySelector('input');
  const cursor = plot.querySelector('.cursor');
  const curves = Array.from(plot.querySelectorAll('polyline'), line => {
    const samples = new Map(Array.from(line.points, p => [p.x, p.y]));
    return [...samples.values()];
  });
  const times = [...new Set(Array.from(plot.querySelector('polyline').points, p => p.x))];
  const ceiling = plot.querySelector('svg').viewBox.baseVal.height;
  const time = figure.querySelector('figcaption span');
  const values = figure.querySelectorAll('.legend b');
  const markers = cursor.querySelectorAll('i');
  const {td, yd, prefix} = figure.dataset;
  let index;

  function select(i) {
    index = Math.min(times.length-1,Math.max(0,i));
    const t = times[index];
    cursor.style.left = 100*(t-times[0])/(times.at(-1)-times[0])+'%';
    time.textContent = prefix+t.toFixed(+td)+' s';
    for (let j=0; j<curves.length; j++) {
      const value = curves[j][index];
      markers[j].style.bottom = 100*value/ceiling+'%';
      values[j].textContent = value.toFixed(+yd);
    }
    input.value = t;
    input.setAttribute('aria-valuetext', [time.textContent, ...Array.from(values, b => b.parentElement.textContent)].join(', '));
  }
  function nearest(t) {
    return times.reduce((k,x,i) => Math.abs(x-t)<Math.abs(times[k]-t)?i:k,0);
  }
  select(nearest(+input.value));
  input.hidden = false;
  input.addEventListener('input', () => select(nearest(input.valueAsNumber)));
  input.addEventListener('keydown', e => {
    const to = {ArrowRight:index+1,ArrowUp:index+1,ArrowLeft:index-1,ArrowDown:index-1,
                PageUp:index+10,PageDown:index-10,Home:0,End:times.length-1}[e.key];
    if (to==null || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    select(to);
  });
  input.addEventListener('pointermove', e => {
    if (e.pointerType!=='mouse' || e.buttons) return;
    const rect=plot.getBoundingClientRect();
    select(nearest(times[0]+(times.at(-1)-times[0])*(e.clientX-rect.left)/rect.width));
  });
}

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
    document.querySelector('#film-name').textContent='Short Catch · '+(name==='mission' ? (document.documentElement.lang==='en'?'Full mission':'完整任务') : (document.documentElement.lang==='en'?'Both catches':'两次捕获'));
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
