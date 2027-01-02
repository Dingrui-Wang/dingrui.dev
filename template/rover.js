// Optional companion. Native page scrolling remains available at all times.
(()=>{
 const $=id=>document.getElementById(id);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const mast=$('mast'), sky=$('home');
 const {sin,cos,PI,max,min}=Math,mint='#67f4dc',white='#eaf5ff';
 const rail=$('rail'),trail=$('trail'),rover=$('rover'),ink=rover.getContext('2d');
 if(!ink)return;
 const c=ink,clamp=x=>max(0,min(1,x)),ease=x=>x*x*(3-2*x);
 let yaw=-.43,pitch=.26;
 const project=([x,y,z])=>[160+805*(z*cos(yaw)+x*sin(yaw)),160+805*((y-.093)*cos(pitch)+(x*cos(yaw)-z*sin(yaw))*sin(pitch))];
 const line=(a,b,color,width)=>{ink.beginPath();ink.moveTo(...a);ink.lineTo(...b);ink.strokeStyle=color;ink.lineWidth=width*1.95;ink.stroke()};
 const disk=(x,y,r,fill)=>{ink.beginPath();ink.arc(x,y,r*1.9,0,2*PI);ink.fillStyle=fill;ink.fill()};
 const mix=(a,b,t)=>a+(b-a)*t;
 // A rotary gallop has two flights. At phase 0 the body is long and at
 // phase 0.5 the hind feet pass outside the forefeet, under a flexed spine.
 // Paw positions in the sagittal plane, forward/down in mm, 10 samples per cycle.
 const front=[[175,116],[162,177],[94,190],[6,190],[-44,161],[-44,148],[-6,131],[56,116],[120,111],[158,99]];
 const rear=[[-176,114],[-163,109],[-122,108],[-57,113],[19,129],[46,146],[38,183],[-38,190],[-128,190],[-173,158]];
 function paw(path,t,axis){
  const u=(t%1)*10,i=Math.floor(u),f=u-i;
  const a=path[(i+9)%10][axis],b=path[i][axis],d=path[(i+1)%10][axis],e=path[(i+2)%10][axis];
  return (b+.5*f*(d-a+f*(2*a-5*b+4*d-e+f*(3*(b-d)+e-a))))*.001;
 }
 function quadruped(p,heading,stride,sprint,held=0,time=0){
  // A pair of small paddles, then a long pause. The hind legs trail the
  // forepaws, while the head and tail move on a slower beat.
  const beat=2*PI*time/2.45;
  const paddle=held*ease(clamp((sin(beat+.35)+.14)*1.25));
  const wriggle=held*.003*sin(beat)+paddle*.003*sin(beat*4);
  const cycle=(stride/.2%1+1)%1,gait=cycle*2*PI,ground=.19;
  const fold=sprint*(.5-.5*cos(gait)),lean=.008*sin(gait)*sprint;
  const body=mix(mix(.046+.004*cos(2*gait),.061-.011*cos(2*gait),sprint)-.028*fold,.057,held)+wriggle;
  const hip=.072+.014*sprint-.022*fold;
  const height=end=>body+.033*fold+end*lean;
  const at=(x,y,z)=>project([p[0]+x*cos(heading)+z*sin(heading),y,p[2]+z*cos(heading)-x*sin(heading)]);
  c.lineCap='round';c.lineJoin='round';
  if(held<1){
   c.globalAlpha=1-held;
   line(at(0,ground,-.09),at(0,ground,.09),'#010d1a90',26-7*sprint*cos(2*gait));
   c.globalAlpha=1;
  }
  function legs(side){
   for(const end of [-1,1]){
    const trot=(cycle+(end*side<0?.5:0))%1,swing=PI*max(0,2*trot-1);
    const y=height(end),z=hip*end,x=.043*side;
    let fz=.072*end+.05*(trot<.5?1-4*trot:-cos(swing)),fy=ground-.036*sin(swing);
    if(sprint){
     // The leading side reverses between the front and back pairs.
     const t=cycle+1+.042*side*end,path=end>0?front:rear;
     fz=mix(fz,paw(path,t,0),sprint);
     fy=mix(fy,min(ground,paw(path,t,1)),sprint);
    }
    if(held){
     const phase=beat*4+(side<0?PI:0)+(end<0?2.3:0);
     const kick=paddle*sin(phase),curl=paddle*cos(phase);
     fz=mix(fz,end>0?.09:-.071,held)+(end>0?.016:.024)*kick;
     fy=mix(fy,end>0?.153:.197,held)+wriggle+.004*side*held-.013*curl;
    }
    const a=at(x,y,z),f=at(x*(1-end*.31*fold),fy,fz);
    // Opposing elbows and stifles. Solve for the ankle before the knee so
    // the rear hock can fold forward and push back through toe-off.
    const az=fz-end*(.022*sprint-.060*fold)-.016*held;
    const ay=fy-.024*sprint+(end>0?.033:.005)*fold-.009*held;
    const dz=az-z,dy=ay-y,dist=Math.hypot(dz,dy);
    const reach=sprint*max(0,cos(gait));
    const bend=(1-.81*reach)*Math.sqrt(max(0,(.088-.02*sprint)**2-dist**2/4))/max(.001,dist);
    const knee=max(.037*sprint,dy/2+end*dz*bend);
    const b=at(x,y+mix(knee,dy*.54,held),z+dz/2-end*mix(dy*bend+.022*fold,.027,held));
    const ankle=at(x,ay,az),near=side*cos(yaw+heading)>0;
    line(a,b,'#09162a',13);line(b,ankle,'#071021',8);
    if(sprint||held)line(ankle,f,'#071021',8);
    line(a,b,near?white:'#829abe',8);line(b,ankle,near?'#b6cadd':'#70839f',5);
    if(sprint||held)line(ankle,f,near?'#a1bacd':'#506882',4);
    disk(...b,5,'#12273e');disk(...b,2.4,mint);disk(...f,4.7+held*2.7,'#182940');
    if(held)disk(...f,4.8*held,near?white:'#8fa9c6');
   }
  }
  const side=cos(yaw+heading)>0?1:-1;
  legs(-side);
  const box=(x,y,z,w,h,l,colors,turn=0)=>{
   const s=sin(turn),k=cos(turn);
   const pts=Array.from({length:8},(_,i)=>{
    const dy=i&2?h:-h,dz=i&4?l:-l;
    return at(x+(i&1?w:-w),y+dy*k+dz*s,z+dz*k-dy*s);
   });
   const b=side>0?1:0,e=sin(yaw+heading)>0?0:4;
   for(const [j,face] of [[0,[b,b+2,b+6,b+4]],[1,[e,e+1,e+3,e+2]],[2,[0,1,5,4]]]){
    c.beginPath();for(const i of face)c.lineTo(...pts[i]);c.closePath();c.fillStyle=colors[j];c.fill();c.strokeStyle='#15223a';c.lineWidth=1.5;c.stroke();
   }
  };
  const shell=['#a7c3d6','#6b85a4',white];
  const motor=['#1e3448','#384f6a','#506985'];
  const spine=end=>Math.atan2((height(end)-body)*end,hip);
  if(held){
   const wag=.027*sin(beat*2.5)+.011*sin(beat*5);
   const root=at(0,body,-.09),mid=at(wag*.45,body-.009,-.092-held*.035);
   const end=at(wag,body-(.047+.01*cos(beat*3))*held,-.094-held*.057);
   line(root,mid,'#16263b',11);line(mid,end,'#16263b',10);
   line(root,mid,white,6);line(mid,end,white,5);disk(...end,4*held,mint);
  }
  if(sprint){
   // A narrow stabilizer unfolds as the robot lowers into the sprint.
   const root=at(0,height(-1),-hip),mid=at(0,height(-1)-.023*sprint,-hip-.056*sprint);
   const tip=at(0,height(-1)-(.033+.021*sin(gait-.5))*sprint,-hip-.096*sprint);
   line(root,mid,'#172a43',11);line(mid,tip,'#1b314a',7);
   line(root,mid,white,6);line(mid,tip,mint,3);
   for(const end of [-1,1]){
    const t=spine(end),length=hip+.03;
    box(0,body+end*length*.5*sin(t),end*length*.5*cos(t),.043,.032,length*.52,shell,t);
   }
  }else box(0,body,0,.043,.033,.104,shell);
  box(0,body-.041+.014*fold,-.025,.031,.009,.045,motor,spine(-1)*.52);
  const nose=.119+.014*sprint-.013*fold-.004*held;
  const eye=height(1)-.006-.021*fold-held*(.019+.004*sin(beat+.45));
  if(sprint||held)line(at(0,height(1),hip),at(0,eye,nose),'#16263b',17);
  const brow=.039+.013*held,depth=.022+.012*held;
  box(0,eye,nose,brow,.028+.014*held,depth,['#213547','#142236','#536881'],-.12*held);
  if(held<1){
   c.globalAlpha=1-held;
   line(at(-.028,eye-.004,nose+depth+.002),at(.028,eye-.004,nose+depth+.002),mint,4);
   c.globalAlpha=1;
  }
  if(held){
   c.globalAlpha=held;
   const blink=clamp(Math.abs(time%2.85-1.6)/.095);
   for(const ear of [-1,1]){
    const x=ear*.022;
    // Small rounded sensor flaps and two blinking lights take over the visor.
    if(ear===side){
     const tip=at(ear*(brow+.008),eye-.008+ear*wriggle,nose-.006);
     line(at(ear*(brow-.007),eye-.029,nose+.006),tip,'#101f32',14);
     line(at(ear*(brow-.007),eye-.029,nose+.006),tip,'#7c97ae',9);
    }
    line(at(x,eye-.009,nose+depth+.004),at(x,eye-.009+.012*blink,nose+depth+.004),mint,7);
   }
   c.globalAlpha=1;
  }
  legs(side);
  for(const end of [-1,1]){
   const joint=at(side*.05,height(end),end*hip);
   disk(...joint,8,'#16263b');disk(...joint,4.6,'#bad0de');
  }
  line(at(side*.045,body,-.028),at(side*.045,body,.028),'#173047',5);
  line(at(side*.045,body,-.02),at(side*.045,body,.02),mint,2);
 }
 function draw(angle,tilt,pace,sprint=0,held=0,time=0){
  yaw=angle;pitch=tilt;ink.clearRect(0,0,320,320);
  quadruped([0,0,0],0,pace,sprint,held,time);
 }
 const brand=mast.querySelector('.brand'),theme=$('theme');
 let frame=0,last=0,previous=0,direction=1,stride=0,drag=false,grab=0;
 const extent=()=>max(1,document.documentElement.scrollHeight-innerHeight);
 function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(move)}
 function scrub(e){
  const b=rail.getBoundingClientRect();
  window.scrollTo({top:extent()*clamp((e.clientY-grab-b.top)/b.height),behavior:'instant'});
 }
 function startScroll(e,startY){
  const b=rail.getBoundingClientRect();
  const diff=startY-b.top-b.height*scrollY/extent();
  grab=Math.abs(diff)<min(30,b.width/2)?diff:0;
  rail.setPointerCapture(e.pointerId);drag=true;scrub(e);wake();
 }
 rail.onpointerdown=e=>{if(e.isPrimary&&e.button===0&&!hand)startScroll(e,e.clientY)};
 rail.onpointermove=e=>{if(drag&&rail.hasPointerCapture(e.pointerId))scrub(e)};
 rail.onlostpointercapture=()=>{drag=false;wake()};
 rail.onkeydown=e=>{
  const y={ArrowDown:scrollY+64,ArrowUp:scrollY-64,Home:0,End:extent(),PageDown:scrollY+innerHeight*.85,PageUp:scrollY-innerHeight*.85}[e.key];
  if(y!==undefined){e.preventDefault();scrollTo({top:y,behavior:'instant'})}
 };
 function bump(el,sign){
  // The end of each run triggers contact once per turnaround, even on a long frame.
  const colored=el.classList.toggle('prism');
  el.animate?.([{transform:'none'},{transform:'translateX('+sign*5+'px) rotate('+sign*5+'deg)',color:'var(--accent)'},{transform:'none'}],{duration:420,easing:'ease-out'});
  if(el===theme&&el.animate){
   for(const icon of theme.querySelectorAll('svg'))icon.animate?.([
    {transform:'none'},{transform:'rotate(-28deg) scale(.46)',opacity:.35,offset:.21},
    {transform:'rotate(12deg) scale(1.15)',opacity:1,offset:.65},{transform:'none'}
   ],{duration:610});
   for(let i=0;i<5;i++){
    const spark=document.createElement('i');spark.className='crumb';if(colored)spark.style.background='hsl('+i*67+' 95% 67%)';theme.append(spark);
    const t=i*.65+.2;
    const fx=spark.animate([{transform:'translate(-6px,3px)'},{transform:'translate('+(-6-24*cos(t))+'px,'+(3-23*sin(t))+'px)',opacity:0}],{duration:380+i*43,easing:'ease-out'});
    fx.onfinish=()=>spark.remove();
   }
  }
 }
 const about=$('about'),research=$('research');
 const links=mast.querySelectorAll('nav a');
 let zone,shown,travel;
 let walk=0,pause=0,steps=0,side=1,burst;
 function inHeader(head,dt){
  const a=brand.getBoundingClientRect(),z=theme.getBoundingClientRect();
  const size=innerWidth<600?34:38,lo=a.right+size*.33,hi=z.left+z.width*.5-size*.52;
  const span=max(1,hi-lo),duration=max(3200,span*7.3);
  let sprint=0;
  if(dt&&walk<1){
   // Pick a short stretch once per crossing. Keep both contacts at trotting speed.
   if(!walk){
    const length=.53+Math.random()*.07;
    // At full gallop leave at least one full stride between the two ramps,
    // even on a narrow phone. Both ramps together cover 52% of the burst.
    const limit=duration*length*.48/385-1;
    burst=burst&&Math.random()<.54?null:{
     start:.1+Math.random()*.2,length,extra:min(2.7+Math.random(),limit)
    };
   }
   if(burst){
    const t=(walk-burst.start)/burst.length;
    sprint=ease(clamp(min(t/.23,(1-t)/.29)));
   }
   const step=min(1-walk,dt*(1+sprint*(burst?.extra||0))/duration);
   // Keep the full leg cycle legible on a short phone-sized track as well.
   steps+=mix(span*step*.0037,dt*(.00069+.00018*clamp(span/950)),sprint);
   walk+=step;
   if(walk>=1)bump(side>0?theme:brand,side);
  }else if(walk>=1&&(pause+=dt)>=670){
   walk=pause=0;side*=-1;
  }
  const returning=ease(clamp((pause-370)/300));
  return {x:lo+span*(side>0?walk:1-walk),y:head.top+head.height/2,size,turn:0,
          angle:-.43+.32*sprint-PI*(side>0?0:1)-side*PI*returning,tilt:.27-.14*sprint,pace:steps,sprint};
 }
 // Capture the pointer on the dog itself. A fast vertical swipe on the thumb
 // still scrubs the page. A sideways tug or short hold lifts the dog instead.
 let hand=null,curious=0;
 function lift(id,x,y,touch){
  if(!shown||drag||reduced.matches||hand||trail.hidden)return;
  const start=performance.now();
  hand={id,x,y,px:x,py:y,startX:x,startY:y,from:shown,start,raised:start,
    waiting:zone==='rail'&&id!=='key',touch,roll:0,velocity:0,face:cos(shown.angle)>0?1:-1};
  if(id!=='key')rover.setPointerCapture(id);
  rover.setAttribute('aria-pressed','true');wake();
 }
 function putDown(tap=false){
  if(!hand)return;
  const h=hand;
  if(tap&&performance.now()-h.start<360&&Math.hypot(h.x-h.startX,h.y-h.startY)<9){
   // A click is enough to get one small kick and a head tilt.
   if(h.waiting)h.raised=performance.now();
   h.waiting=false;h.tapped=true;h.id=null;
  }else hand=null;
  rover.setAttribute('aria-pressed','false');
  if(h.id!=='key'&&h.id!==null&&rover.hasPointerCapture(h.id))rover.releasePointerCapture(h.id);
  wake();
 }
 rover.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  if(hand?.tapped)putDown();
  lift(e.pointerId,e.clientX,e.clientY,e.pointerType==='touch');
 };
 rover.onpointermove=e=>{
  if(!hand){
   if(e.pointerType==='mouse'&&(e.movementX||e.movementY))curious=performance.now()+360;
   return;
  }
  if(hand.id!==e.pointerId)return;
  hand.x=e.clientX;hand.y=e.clientY;
  if(hand.waiting){
   const dx=Math.abs(hand.x-hand.startX),dy=Math.abs(hand.y-hand.startY);
   if(performance.now()-hand.start<205&&dy>4&&dy>dx*1.25){
    const from=hand.startY;
    putDown();startScroll(e,from);return;
   }
   if(dx>4){hand.waiting=false;hand.raised=performance.now()}
  }
  wake();
 };
 rover.onpointerup=e=>{if(hand?.id===e.pointerId)putDown(true)};
 rover.onpointercancel=rover.onlostpointercapture=e=>{if(hand?.id===e.pointerId)putDown()};
 rover.onkeydown=e=>{
  if(e.code!=='Space'&&e.code!=='Enter')return;
  e.preventDefault();
  if(shown&&!e.repeat)lift('key',shown.x,shown.y-10,false);
 };
 rover.onkeyup=e=>{if(hand?.id==='key'&&(e.code==='Space'||e.code==='Enter'))putDown(true)};
 rover.onblur=()=>{if(hand?.id==='key')putDown()};
 window.addEventListener('keydown',e=>{if(e.key==='Escape')putDown()});
 window.addEventListener('blur',()=>putDown());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)putDown()});
 function carried(now,dt){
  const h=hand,{from,face}=h;
  const time=max(0,(now-h.raised)/1000),k=ease(clamp(time/.19));
  const size=mix(from.size,min(74,max(52,from.size*1.16)),k);
  // A damped swing about the back. The grab point stays under the cursor.
  const sec=dt/1000;
  h.velocity=(h.velocity+(h.x-h.px)*.048-h.roll*145*sec)*Math.exp(-10*sec);
  h.roll=min(.27,max(-.27,h.roll+h.velocity*sec));h.px=h.x;h.py=h.y;
  const edge=size*.41,fringe=h.touch?size*.73:size*.24;
  const turn=-face*(.135+.036*sin(time*4))+h.roll;
  const x=min(innerWidth-edge,max(edge,h.x-h.roll*size*.24));
  const y=min(innerHeight-edge,max(edge,h.y+fringe+sin(time*4)*1.3));
  return {x:mix(from.x+h.x-h.startX,x,k),y:mix(from.y+h.y-h.startY,y,k),
          size,turn:rotate(from.turn,turn,k),angle:rotate(from.angle,face>0?-.8:-PI+.8,k),
          tilt:mix(from.tilt,.09,k),pace:from.pace,sprint:from.sprint*(1-k),
          held:mix(from.held||0,1,k),time};
 }
 const rotate=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t;
 // Start each transfer from the exact last frame. Its endpoint follows the live
 // reconstruction or scroll thumb. Both coordinates stay between the endpoints.
 function approach(goal,next,dt){
  if(drag||!shown){travel=null;return goal}
  if(next!==zone){
   burst=null;
   const dx=goal.x-shown.x,dy=goal.y-shown.y;
   const d=Math.hypot(dx,dy),drop=zone==='held';
   travel={from:shown,elapsed:0,duration:drop?min(720,265+d*.46):min(810,320+d*.44),
           hop:drop?min(34,d*.1):0,
           bend:drop?0:zone==='nav'?.72:next==='nav'?-.72:0,
           heading:dx<0?-PI-.43:-.43};
  }
  if(!travel)return goal;
  const {from,bend,heading,duration}=travel;
  const t=clamp((travel.elapsed+=dt)/duration);
  if(t===1){travel=null;return goal}
  const k=ease(t),arc=bend*k*(1-k);
  const x=mix(from.x,goal.x,k+arc),base=mix(from.y,goal.y,k-arc);
  const y=base-min(travel.hop,max(0,base-30))*4*k*(1-k);
  const launch=ease(clamp(t/.25)),land=ease(clamp((t-.7)/.3));
  const run=from.pace+t*duration*.0008;
  const phase=goal.pace+Math.round((run-goal.pace)/.2)*.2;
  return {x,y,size:mix(from.size,goal.size,k),turn:mix(from.turn,goal.turn,k),
          angle:from.held?rotate(from.angle,goal.angle,k):rotate(rotate(from.angle,heading,launch),goal.angle,land),
          tilt:mix(from.tilt,goal.tilt,k),pace:mix(run,phase,land),sprint:from.sprint*(1-launch),
          held:(from.held||0)*(1-ease(clamp(t/.64))),time:(from.time||0)+travel.elapsed/1000};
 }
 function move(now){
  frame=0;
  // At rest in a hand the small paw animation only needs 30 frames/s.
  if(hand&&hand.x===hand.px&&hand.y===hand.py&&now-last<32){wake();return}
  if(!hand&&zone==='nav'&&!travel&&!drag&&scrollY===previous&&now-last<(shown.sprint?15:32)){wake();return}
  const dt=min(48,now-last);last=now;
  const dy=scrollY-previous;previous=scrollY;
  if(dy)direction=Math.sign(dy);
  stride+=Math.abs(dy)*.0018;
  const intro=about.getBoundingClientRect();
  trail.hidden=(!drag&&!hand&&intro.top>innerHeight*.66)||mast.classList.contains('expanded');
  if(trail.hidden||reduced.matches){
   putDown();mast.classList.remove('roaming');shown=travel=zone=burst=null;walk=pause=steps=0;side=1;
   if(trail.hidden)return;
  }
  const ratio=clamp(scrollY/extent());
  if(rail.style.getPropertyValue('--read')!==ratio*100+'%'){
   rail.style.setProperty('--read',ratio*100+'%');
   rail.setAttribute('aria-valuenow',Math.round(ratio*100));
  }
  if(reduced.matches)return;
  if(hand?.tapped&&now-hand.start>530)putDown();
  if(hand?.waiting&&now-hand.start>205){hand.waiting=false;hand.raised=now}
  const head=mast.getBoundingClientRect();
  const reading=research && research.getBoundingClientRect().top<=head.bottom+8;
  const next=hand?'held':drag||reading?'rail':'nav';
  let goal;
  if(next==='held'){
   travel=null;
   if(!hand.waiting){shown=carried(now,dt);zone='held'}
  }else if(next==='nav'){
   goal=inHeader(head,travel||zone&&zone!==next?0:now<curious?dt*.15:dt);
  }else{
   const r=rail.getBoundingClientRect();
   goal={x:r.left+r.width/2,y:r.top+ratio*r.height,size:min(69,r.width*1.35),
         turn:direction*PI/2,angle:-.43,tilt:.27,pace:stride,sprint:0};
  }
  if(goal){shown=approach(goal,next,dt);zone=next}
  const {x,y,size,turn,angle,tilt,pace,sprint}=shown;
  // Lift only nearby glyphs and give them a little extra lead during a sprint.
  const near=y<head.bottom+size*.4;
  mast.classList.toggle('roaming',near);
  if(near)for(const link of links){
   const box=link.getBoundingClientRect(),ahead=side*70*sprint;
   link.classList.toggle('lift',x>box.left-42-max(0,ahead)&&x<box.right+42-min(0,ahead));
  }
  const location=travel?'crossing':zone;
  if(rover.dataset.location!==location)rover.dataset.location=location;
  draw(angle,tilt,pace,sprint,shown.held,shown.time);
  rover.style.width=size+'px';
  rover.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0) rotate('+turn+'rad)';
  if(hand||travel||zone==='nav')wake();
 }
 for(const event of ['scroll','resize','pageshow','visibilitychange'])window.addEventListener(event,wake,{passive:true});
 new ResizeObserver(wake).observe(document.body);
 const changes=new MutationObserver(wake);
 changes.observe(sky,{attributes:true,attributeFilter:['class']});
 changes.observe($('hamburger'),{attributes:true,attributeFilter:['aria-expanded']});
 reduced.addEventListener('change',wake);wake();
})();
