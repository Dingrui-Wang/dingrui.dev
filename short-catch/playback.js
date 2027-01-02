// Static plots contain the sampled signals. A single clock advances whichever
// instrument is on screen. Offscreen diagrams never schedule animation frames.
const zh=document.documentElement.lang.startsWith('zh');
const label=(en,cn)=>zh?cn:en;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let active;
function stopAll(){active?.()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()});
window.addEventListener('pagehide',stopAll);
document.addEventListener('toggle',e=>{if(e.target instanceof HTMLDialogElement&&e.target.open)stopAll()},true);
motion.addEventListener('change',stopAll);

function indexAt(times,t){
  let lo=0,hi=times.length-1;
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(times[mid]>t+1e-8)hi=mid-1;else lo=mid;
  }
  return lo;
}

function clock(host,slider,times,show,duration,auto) {
  const button=host.querySelector('.run');
  const first=times[0],last=times.at(-1),span=last-first;
  const aborter=new AbortController(),signal=aborter.signal;
  let id=0,played=false,position=first,previous=-1,delay=0;
  let visible=false;
  function set(t) {
    position=Math.max(first,Math.min(last,t));
    const i=indexAt(times,position);
    if(i===previous)return;
    previous=i;
    slider.value=times[i];
    show(i);
  }
  function stop(){
    clearTimeout(delay);
    cancelAnimationFrame(id);
    id=0;
    button.setAttribute('aria-pressed','false');
    if(active===stop)active=undefined;
  }
  function play(start){
    stopAll();
    active=stop;
    button.setAttribute('aria-pressed','true');
    const rate=span/duration;
    const began=performance.now();
    let tick=0;
    function next(now){
      if(now-tick>=40){
        tick=now;
        set(start+Math.max(0,now-began)*rate);
      }
      if(position>=last){stop();return}
      id=requestAnimationFrame(next);
    }
    id=requestAnimationFrame(next);
  }
  function manual(){played=true;stop()}
  button.addEventListener('click',()=>{
    played=true;clearTimeout(delay);
    if(id)stop();
    else play(position>=last?first:position);
  },{signal});
  slider.addEventListener('pointerdown',manual,{signal});
  slider.addEventListener('input',()=>{manual();set(slider.valueAsNumber)},{signal});
  slider.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const i=previous;
    const to={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,
              Home:0,End:times.length-1,PageUp:i+10,PageDown:i-10}[e.key];
    if(to==null)return;
    e.preventDefault();manual();
    set(times[Math.max(0,Math.min(times.length-1,to))]);
  },{signal});
  if(auto && !host.matches(".record"))slider.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||e.buttons||!e.movementX)return;
    const rect=slider.getBoundingClientRect();
    manual();set(first+span*(e.clientX-rect.left)/rect.width);
  },{signal});
  const obs='IntersectionObserver' in window?new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible){stop();return}
    if(!auto||played||entry.intersectionRatio<.65||motion.matches||navigator.connection?.saveData)return;
    clearTimeout(delay);
    delay=setTimeout(()=>{
      if(played||!visible||active||document.hidden||motion.matches||document.querySelector('dialog[open]'))return;
      played=true;play(first);
    },500);
  },{threshold:[0,.65]}):null;
  obs?.observe(host);
  button.disabled=slider.disabled=false;
  button.hidden=slider.hidden=false;
  set(slider.valueAsNumber);
  return ()=>{stop();obs?.disconnect();aborter.abort()};
}

// Retain the browser's regular link to commands.csv even without JS.
async function commands() {
  const panel=document.querySelector('.record');
  const response=await fetch(panel.dataset.log);
  if(!response.ok)return;
  const stages=[[],[]];
  for(const row of (await response.text()).trim().split('\n').slice(1)){
    const [stage,...sample]=row.split(',').map(Number);
    stages[stage].push(sample);
  }
  const pick=selector=>panel.querySelector(selector);
  const buttons=[...panel.querySelectorAll('button[data-stage]')];
  const input=pick('input'),engines=pick('.engines'),rings=pick('.ring-outline');
  const booster=engines.innerHTML;
  const code=document.querySelector('#policy');
  const amount=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const format=(n,unit)=>amount.format(Math.abs(n)<.005?0:n).replace('-','−')+unit;
  let unbind;
  function stage(k) {
    unbind?.();
    const rows=stages[k];
    buttons.forEach((b,j)=>{b.disabled=false;b.setAttribute('aria-pressed',String(j===k))});
    pick('#hinge').textContent=k?label('Aft flap 2 command','后襟翼 2 指令'):label('Grid fin 2 command','栅格舵 2 指令');
    pick('#nozzle').textContent=k?'E33':'E0';
    rings.querySelectorAll('.bell').forEach(n=>n.remove());
    engines.innerHTML=k?'<circle cx="18.9" cy="0" r="13"/><circle cx="-9.45" cy="-16.36" r="13"/><circle cx="-9.45" cy="16.36" r="13"/>':booster;
    if(k)rings.insertAdjacentHTML('beforeend','<circle class="bell" cx="27.36" cy="-47.4" r="21"/><circle class="bell" cx="-54.72" cy="0" r="21"/><circle class="bell" cx="27.36" cy="47.4" r="21"/>');
    const lights=[...engines.children];
    const last=rows.at(-1)[0],peak=Math.max(...rows.map(r=>Math.max(r[4],r[8])))*1.06;
    const y=v=>90-87*v/peak;
    const marker=pick('.f-marker'),dot=marker.querySelector('circle'),events=pick('.events');
    events.replaceChildren();
    pick('.feed').hidden=false;
    for(const [sel,col] of [['.f-demand',4],['.f-actual',8]]){
      const shape=rows.map((r,i)=>(i?'L':'M')+(500*r[0]/last).toFixed(2)+' '+y(r[col]).toFixed(2)).join('');
      pick(sel).setAttribute('d',shape);
    }
    for(const [i,row] of rows.entries()){
      if(i&&rows[i-1][3]===row[3])continue;
      const jump=document.createElement('button');
      jump.type='button';
      jump.dataset.mask=row[3];
      const count=row[3].toString(2).replaceAll('0','').length;
      jump.textContent=count+label(' engines',' 台')+' · '+row[0].toFixed(2)+'s';
      jump.onclick=()=>{input.value=row[0];input.dispatchEvent(new Event('input'))};
      events.append(jump);
    }
    let lastMask;
    function update(i){
      const [t,h,w,mask,pc,gimbal,fin,fired,actual]=rows[i];
      if(mask!==lastMask){
        let count=0;
        lights.forEach((l,j)=>{
          const on=!!(mask&(1<<j));
          l.toggleAttribute('data-off',!on);
          if(on)count++;
        });
        pick('#active-count').textContent=count;
        lastMask=mask;
      }
      lights.forEach((l,j)=>l.classList.toggle('burning',!!(fired&(1<<j))));
      engines.style.setProperty('--pressure',Math.min(1,.26+actual*.9));
      pick('#requested').textContent=(pc*100).toFixed(1)+'%';
      pick('#actual').textContent=(actual*100).toFixed(1)+'%';
      marker.setAttribute('transform','translate('+t/last*500+' 0)');
      dot.setAttribute('cy',y(actual));
      events.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.mask===mask)));
      pick('#pressure').textContent=(pc*100).toFixed(1)+'%';
      pick('#height').textContent=format(h,' m');
      pick('#vertical').textContent=format(w,' m/s');
      pick('#gimbal').textContent=format(gimbal,'°');
      pick('#fin').textContent=format(fin,'°');
      pick('#elapsed').textContent='+'+t.toFixed(3)+' s';
      input.setAttribute('aria-valuetext', [pick('#elapsed'),pick('#height'),pick('#vertical'),pick('#active-count'),pick('#pressure')].map(e=>e.textContent).join(', '));
    }
    input.max=rows.at(-1)[0];
    input.value=0;
    unbind=clock(panel,input,rows.map(r=>r[0]),update,rows.at(-1)[0]*1000,true);
  }
  buttons.forEach((b,j)=>b.onclick=()=>stage(j));
  for (const [selector,lines] of [['.engine-map',[3,4,7]],['.telemetry div:nth-child(1)',[2,3]],['.telemetry div:nth-child(2)',[4]],
      ['.telemetry div:nth-child(3)',[5,6]],['.telemetry div:nth-child(4)',[7]]]){
    const target=pick(selector);
    target.onpointerenter=()=>lines.forEach(k=>code.children[k-1].setAttribute('data-emphasis',''));
    target.onpointerleave=()=>lines.forEach(k=>code.children[k-1].removeAttribute('data-emphasis'));
  }
  stage(0);
}
commands().catch(()=>{ /* The static first sample is always present. */ });

// The drawings illustrate just the measured quantities. No second dynamics
// engine or shader loop is needed to move a mass marker or a support rail.
function drawing(figure) {
  const name=figure.dataset.trace;
  const sketch=figure.querySelector('.sketch');
  const readouts=figure.closest('article').querySelector('.readouts');
  const node=selector=>sketch.querySelector(selector);
  const el=(x,y,text,anchor='middle',style='')=>`<text class="${style}" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const xy=(e,x,y=0)=>e.setAttribute('transform','translate('+x+' '+y+')');
  const dims=(e,x,y)=>{e.setAttribute('width',x);e.setAttribute('height',y)};
  const mark=(query,x,y,text)=>{
    const part=node(query);
    xy(part,x,y);
    part.querySelector('text').textContent=text;
  };
  function mount(art,titles) {
    // All SVG fragments and labels here are local constants.
    sketch.innerHTML='<svg viewBox="0 0 460 154" class="diagram" aria-hidden="true">'+art+'</svg>';
    readouts.innerHTML=titles.map(t=>'<span>'+t+'<b></b></span>').join('');
    readouts.hidden=false;
    const values=readouts.querySelectorAll('b');
    return (...args)=>args.forEach((v,i)=>{values[i].textContent=v});
  }

  if(name==='mass'||name==='wind'){
    const shell='<defs><linearGradient id="skin-'+name+'" x2="0" y2="1"><stop stop-color="#647787"/><stop offset=".23" stop-color="#bccad5"/><stop offset=".48" stop-color="#8496a7"/><stop offset=".81" stop-color="#425770"/><stop offset="1" stop-color="#23364c"/></linearGradient></defs>'+
      '<g class="vehicle" stroke="#304050" stroke-width="1"><path fill="url(#skin-'+name+')" d="M56 54h332v44H56z"/>'+
      repeat(35,i=>'<path opacity=".5" stroke-width=".55" d="M'+(65+i*9.15)+' 54v44"/>')+
      '<path stroke="#eee" stroke-opacity=".5" d="M56 62h332M59 72h307"/>'+
      '<path d="M388 54H409V98H388M390 55l5 8 6 -8 6 8M390 98l5 -8 6 8 6 -8" fill="none" stroke="#9eafbf" stroke-width="2"/>'+
      '<g fill="#4a586d" stroke="#a9bace">'+
      repeat(5,j=>'<path d="M56 '+(56+j*8)+'l-6 -1h-10l-2 8h12l6 -1z"/>')+
      '<path d="M369 54l2 -18 3 -3 2 3 2 18zM369 98l2 18 3 3 2 -3 2 -18z"/><rect x="361" y="71" width="23" height="10" rx="4"/></g>'+
      '<path d="M368 52v48 M375 52v48 M368 70h10v13h-10z" fill="#627284"/></g>';
    if(name==='mass'){
      const write=mount(shell+
        '<g class="ghost"><path stroke-dasharray="3 4" d="M0 29v91"/></g>'+
        '<path class="datum" d="M230 46v65M226 46h8M226 111h8"/>'+
        '<path class="cg-distance hot-line" fill="none"/>'+
        '<g class="centre"><path class="hot-line" d="M0 29v95"/><circle cy="76" r="8" fill="#0c1622" stroke="var(--accent)" stroke-width="2.5"/><circle cy="76" r="3" fill="var(--accent)"/>'+
        el(0,20,label('Centre of mass','质心'),'middle','hot')+'<text class="cg-value" x="0" y="142" text-anchor="middle"></text></g>'+
        el(233,125,'0','start')+el(406,125,'+z','end'),
        [label('Mass · m','总质量 · m'),label('Pitch inertia · I⊥','俯仰惯量 · I⊥')]);
      return ([delta],[mass,cg,inertia])=>{
        const x=230+cg*344/72;
        xy(node('.ghost'),230+(cg-delta)*344/72);
        xy(node('.centre'),x);
        node('.cg-distance').setAttribute('d','M'+x+' 107H230');
        node('.cg-value').textContent='CG = '+cg.toFixed(2)+' m';
        write(mass.toFixed(2)+' t',inertia.toFixed(2)+' × 10⁶ kg·m²');
      };
    }
    const write=mount(shell+repeat(3,j=>{
      const x=230+(1-j)*133.25;
      return '<g transform="translate('+x+' 0)" class="station s'+(j+1)+'">'+
        '<path class="stream" d="M-19 31V45Q-28 77 -19 106v26 M19 31V45Q28 77 19 106v26"/>'+
        '<path class="wind-arrow" d="M0 28v95"/><path class="arrow-end" d="M-5 0L0 8L5 0z"/>'+
        '<circle cy="76" r="5" stroke="#111c29" fill="var(--series)" stroke-width="2"/>'+
        el(0,20,'','middle','speed')+'</g>';
    }),[label('Airspeed · ‖u‖','相对空速 · ‖u‖'),label('Dynamic pressure · q','动压 · q')]);
    const stations=sketch.querySelectorAll('.station');
    return (series,[q,speed],t)=>{
      stations.forEach((g,j)=>{
        const v=series[j],h=69+v*12.7;
        g.querySelector('.speed').textContent=v.toFixed(2)+' m/s';
        g.querySelector('.stream').style.strokeDashoffset=-(t-369)*10;
        g.querySelector('.wind-arrow').setAttribute('d','M0 28v'+h);
        xy(g.querySelector('.arrow-end'),0,28+h);
      });
      write(speed.toFixed(2)+' m/s',q.toFixed(1)+' Pa');
    };
  }
  if(name==='ignition'){
    const engine=(j,x)=>'<g transform="translate('+x+' 3)">'+
      '<path d="M-18 25h36v12q-13 9-9 13Q26 57 39 85H-39Q-26 57-9 50q4-4-9-13z" fill="#33475b" stroke="#a4b7ca" stroke-width="1.5"/>'+
      '<path d="M-17 30h34M-17 35h34M-19 57h38M-31 70h62M-38 81h76" stroke="#9aa7b8" fill="none"/>'+
      '<path class="chamber" d="M-14 28h28v8Q2 46 7 53Q25 65 34 85h-68Q-25 65 -7 53q5-7-7-17z" fill="'+('url(#chamber-heat)')+'"/>'+
      (j?'<path class="requested" d="M-24 23h48v22M-24 23v22" stroke="var(--blue)" stroke-dasharray="4 3" fill="none" stroke-width="2"/>':
         '<g transform="translate(0 85)"><g class="jet"><path d="M-34 0L-21 51 0 62 21 51 34 0z" fill="url(#exhaust)"/><path d="M-20 0L0 44 20 0z" fill="url(#exhaust)" opacity=".8"/></g></g>')+
      el(0,15,j?label('E0 request','E0 指令'):label('E0 actual','E0 实际'),'middle',j?'cold':'hot')+
      '</g>';
    const write=mount('<defs><linearGradient id="exhaust" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".27" stop-color="#ffa44d" stop-opacity=".85"/><stop offset="1" stop-color="#ff773f" stop-opacity="0"/></linearGradient><linearGradient id="chamber-heat" x2="1" y2="0"><stop stop-color="#ee7932"/><stop offset=".5" stop-color="#fffae3"/><stop offset="1" stop-color="#ee7932"/></linearGradient></defs>'+
       engine(0,115)+engine(1,345)+el(345,117,label('Target','目标'),'middle','cold')+
       '<g class="pressure-marker"><path class="hot-line" d="M-15 -4v8h6"/>'+el(0,5,'','start','hot')+'</g>',
       [label('E0 chamber · Pc','E0 室压 · Pc'),label('Total thrust · ΣF','总推力 · ΣF')]);
    return ([request,p],[thrust],t)=>{
      sketch.querySelectorAll('.chamber')[1].style.opacity=request/60;
      node('.jet').setAttribute('transform','scale(1 '+Math.min(1,p/50*(.97+.03*Math.sin(t*75)))+')');
      node('.chamber').style.opacity=p?Math.min(1,p/35):0;
      node('.requested').style.opacity=request ? .85 : 0;
      mark('.pressure-marker',160,36,p.toFixed(1)+'%');
      write((.35*p).toFixed(2)+' MPa',thrust.toFixed(2)+' MN');
    };
  }
  if(name==='thermal'){
    const write=mount(
      '<defs><linearGradient id="tile-hot"><stop stop-color="#ff8437"/><stop offset="1" stop-color="#ff8131" stop-opacity="0"/></linearGradient>'+
      '<pattern id="felt" width="12" height="9" patternUnits="userSpaceOnUse"><path d="M0 4Q3 0 6 4t6 0" fill="none" stroke="#a9bacb" stroke-width="1"/></pattern>'+
      '<pattern id="tile" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1" fill="#8291a3"/></pattern></defs>'+
      // The three solid layers are drawn in the measured 33:33:4 ratio.
      '<path d="M131 33H329V116H131Z" fill="#34495f" stroke="#a9bacb"/>'+
      '<path d="M131 33H224V116H131Z" fill="url(#tile)"/><path d="M224 33H317V116H224Z" fill="url(#felt)"/>'+
      '<path d="M317 33H329V116H317Z" fill="#aabed2"/><path d="M224 33V116" stroke="#9eafbf"/>'+
      '<path class="heat" d="M131 33H224V116H131Z" fill="url(#tile-hot)"/>'+
      '<path d="M131 32V117" stroke="var(--accent)" stroke-width="4"/><path d="M329 32V117" stroke="var(--blue)" stroke-width="4"/>'+
      '<g class="flux">'+repeat(5,i=>'<path d="M0 '+(43+i*16)+'h-78m70-4 8 4-8 4"/>')+'</g>'+
      '<path d="M333 73h56v-8" stroke="var(--blue)" fill="none"/>'+
      '<path d="M131 120v6h93v-6m0 6h93v-6m0 6h12v-6" fill="none" stroke="var(--quiet)"/>'+
      el(177,145,label('Tile','隔热砖'))+el(271,145,label('Felt','隔热毡'))+
      '<path d="M324 126l9 15h13" stroke="var(--quiet)" fill="none"/>'+el(352,145,label('Steel','钢背壁'),'start')+
      el(128,22,'','end','hot skin')+el(389,58,'','middle','cold wall'),
      [label('Surface heat flux','表面热流密度'),label('Temperature difference','表面与背壁温差')]);
    return ([outside,inside],[flux])=>{
      node('.heat').style.opacity=Math.max(0,(outside-300)/1250);
      const arrows=node('.flux'),size=Math.min(1,Math.sqrt(Math.abs(flux)/300000));
      arrows.style.opacity=.32+.68*size;
      arrows.setAttribute('transform','translate('+(flux>=0?118:118-78*(.18+.82*size))+' 0) scale('+((flux>=0?1:-1)*(.18+.82*size))+' 1)');
      node('.skin').textContent=outside.toFixed(0)+' K';
      node('.wall').textContent=inside.toFixed(0)+' K';
      write((flux/1000).toFixed(2)+' kW/m²',(outside-inside).toFixed(1)+' K');
    };
  }
  if(name==='support'){
    const side=(j,x)=>'<g class="arm s'+(j+1)+'" transform="translate('+x+' 0)">'+
      '<path d="M-50 118h100v8h-100z" fill="#586b84" stroke="#9cabbd"/>'+
      '<path d="M-14 117V99h28v18" fill="#33485c" stroke="#a9bacb"/>'+
      '<path d="M0 85v31" stroke="#b7c7d7" stroke-width="5"/>'+
      '<path class="spring" fill="none" stroke="#97abc1" stroke-width="2"/>'+
      '<g class="piston"><path d="M0 0v30" stroke="#a9bacb" stroke-width="5"/>'+
      '<path d="M-45 0h90v7h-90z" fill="#3c5269" stroke="#b9c9de"/>'+
      '<path d="M-30 -10h60l-4 10h-52z" fill="#8095ab" stroke="#bfcede"/>'+
      '<path class="load" fill="none" stroke="var(--series)" stroke-width="2.5"/>'+
      '<circle class="touch" r="4" fill="var(--series)"/></g>'+
      el(0,147,j?label('South','南侧'):label('North','北侧'))+el(0,17,'','middle','load-text')+'</g>';
    const write=mount(side(0,112)+side(1,348),
      [label('North compression · δ','北侧压缩量 · δ'),label('South compression · δ','南侧压缩量 · δ')]);
    const arms=sketch.querySelectorAll('.arm');
    return (series,compression)=>{
      arms.forEach((g,j)=>{
        const load=series[j],y=59+compression[j]*.118;
        const height=118-y-7;
        xy(g.querySelector('.piston'),0,y);
        g.querySelector('.spring').setAttribute('d',[-28,28].map(x=>
          'M'+x+' '+(y+7)+repeat(10,n=>'l'+(n===0?8:n===9?-8:n%2?-16:16)+' '+height/10)).join(''));
        g.querySelector('.load-text').textContent=load.toFixed(2)+' MN';
        g.querySelector('.touch').style.opacity=load?1:0;
        g.querySelector('.load').setAttribute('d',load?'M0 -3V'+(-load*28)+'m-5 7 5 -7 5 7':'');
      });
      write(compression[0].toFixed(1)+' mm',compression[1].toFixed(1)+' mm');
    };
  }
}

// Read the original decimal coordinates instead of an SVGPoint's float32.
// A vertical jump contains two samples at one instant. Use the latter value.
for (const figure of document.querySelectorAll('.trace')) {
  const plot=figure.querySelector('.plot'),input=plot.querySelector('input');
  const cursor=plot.querySelector('.cursor'),markers=cursor.querySelectorAll('i');
  const time=figure.querySelector('figcaption span'),values=figure.querySelectorAll('.legend b');
  const {td,yd,prefix,readings}=figure.dataset;
  const lines=Array.from(plot.querySelectorAll('polyline'),line=>
    new Map(line.getAttribute('points').trim().split(/\s+/).map(s=>s.split(',').map(Number))));
  const times=[...lines[0].keys()],first=times[0],span=times.at(-1)-first;
  const ceiling=plot.querySelector('svg').viewBox.baseVal.height;
  const extras=readings.split(';').map(s=>s.split(',').map(Number));
  const paint=drawing(figure);
  function show(i){
    const t=times[i],series=lines.map(points=>points.get(t));
    cursor.style.left=100*(t-first)/span+'%';
    time.textContent=prefix+t.toFixed(+td)+' s';
    series.forEach((v,j)=>{
      markers[j].style.bottom=100*v/ceiling+'%';
      values[j].textContent=v.toFixed(+yd);
    });
    paint(series,extras[i],t);
    input.setAttribute('aria-valuetext',[time.textContent,...Array.from(values,b=>b.parentElement.textContent)].join(', '));
  }
  clock(figure,input,times,show,8000,true);
}

async function atmosphere(){
  const fig=document.querySelector('#soundings');
  const response=await fetch(fig.dataset.file);
  if(!response.ok)return;
  const data=Object.entries(await response.json()),slider=fig.querySelector('input');
  const canvas=fig.querySelector('canvas'),svg=fig.querySelector('svg');
  canvas.width=data.length*3;
  const ctx=canvas.getContext('2d');
  const strong=fig.querySelector('strong');
  function select(){
    const idx=slider.valueAsNumber,[day,[gust,...speed]]=data[idx];
    strong.textContent=day+' · '+label('Gust ','阵风 ')+gust.toFixed(1)+' m/s';
    slider.setAttribute('aria-valuetext',strong.textContent);
    ctx.clearRect(0,0,canvas.width,56);
    data.forEach(([,r],i)=>{
      ctx.fillStyle=i===idx?'#feaf6a':'#609ace';
      ctx.fillRect(i*3,56-r[0]*2.4,2,r[0]*2.4);
    });
    let grid='',bars='';
    for(let i=0;i<13;i++){
      const y=13+(12-i)*13,x=64+3.7*speed[i];
      if(i%3===0)grid+='<text x="52" y="'+(y+4)+'" text-anchor="end">'+i+' km</text>';
      bars+='<path d="M64 '+y+'H'+x+'" stroke="var(--blue)" opacity=".42" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="var(--blue)"/>';
    }
    for(let v=0;v<=80;v+=20){
      const x=64+v*3.7;
      grid+='<path stroke="var(--hair)" d="M'+x+' 4v168"/><text x="'+x+'" y="192" text-anchor="middle">'+v+'</text>';
    }
    svg.innerHTML=grid+bars;
  }
  slider.oninput=select;slider.value=data.findIndex(([,v])=>v[0]===Math.max(...data.map(([,r])=>r[0])));
  select();fig.hidden=false;
}
atmosphere().catch(()=>{});
