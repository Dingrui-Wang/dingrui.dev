// Draw the landscape once. Rotating the orb never repaints the horizon.
(()=>{
 const svg='http://www.w3.org/2000/svg',skyline=document.getElementById('terrain');
 const make=(tag,attrs,parent)=>{
  const node=document.createElementNS(svg,tag);
  for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
  parent.append(node);return node;
 };
 const {sin,cos,exp,round}=Math;
 let seed=92;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stars=make('svg',{viewBox:'0 0 1600 900',preserveAspectRatio:'none',class:'starlight','aria-hidden':'true'},skyline);
 let specks='';
 for(let i=0;i<125;i++){
  const x=round(random()*1600),y=round(random()*740);
  if(x>500&&x<1100&&y>95)continue;
  specks+='M'+x+' '+y+'h'+(.1+random()).toFixed(1);
 }
 make('path',{d:specks},stars);
 for(let i=0;i<10;i++)make('circle',{cx:round(random()*1600),cy:round(random()*680),r:1.35},stars);
 const bump=(u,m,s)=>exp(-((u-m)**2)/(s*s));
 function profile(u,z,near){
  if(near){
   return 276+199*z+48*cos(6.6*u-3.35+z*2)
    -(143+32*sin(z*5))*bump(u,.085-.14*z,.155+.04*z)
    -(122+14*cos(z*4))*bump(u,.94+.15*z,.21)
    +23*sin(13*u+5*z)+8*sin(19*u-5*z);
  }
  return 236+120*z-155*bump(u,.07+.21*z,.126+.07*z)
   -144*bump(u,.915-.148*z,.146+.05*z)
   +17*cos(14*u-6*z)+23*sin(9*u+5*z)+14*sin(23*u+4*z);
 }
 function sheet(near){
  const scene=make('svg',{class:near?'ridge near':'ridge far',viewBox:'0 0 1600 400',preserveAspectRatio:'none'},skyline);
  const defs=make('defs',{},scene);
  const gradient=make('linearGradient',{id:near?'near-ink':'far-ink',x1:'0%',x2:'100%',y1:'0%',y2:'0%'},defs);
  for(const [i,tone] of ['a','b','c','d','e'].entries()){
   make('stop',{offset:(i*25)+'%','stop-color':'var(--ridge-'+tone+')'},gradient);
  }
  const lines=near?36:31,band=make('g',{stroke:'url(#'+gradient.id+')',fill:'none'},scene);
  for(let i=0;i<lines;i++){
   const z=i/(lines-1);
   // Smooth uniform quadratic splines. Increase spacing in the foreground.
   let x=-64,y=round(profile(x/1600,z,near)),path='M'+x+' '+y;
   for(let j=0;j<=27;j++){
    const xx=j*64,yy=round(profile(xx/1600,z,near));
    path+='Q'+x+' '+y+' '+((xx+x)/2)+' '+((yy+y)/2);x=xx;y=yy;
   }
   make('path',{d:path,'stroke-opacity':(.22+.64*(1-z)**2).toFixed(2)},band);
  }
 }
 sheet(false);sheet(true);
})();

// Build the mesh once. Idle rotation and dragging use the same projection.
(()=>{
 const shell=document.getElementById('orb');
 const canvas=document.getElementById('field');
 if(!canvas||!shell)return;
 function makeField(canvas){
  const {sin,cos,PI,min,max}=Math;
  const mesh=new Float32Array((3*11*144+240)*8);
  const fourth=new Float32Array(mesh.length/8);
  let seed=42,j=0;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // xyz, intensity, three displacement terms and pointer sensitivity.
  function point(x,y,z,light,dx,dy,dz,shade,w=0){
   fourth[j>>3]=w;
   mesh[j++]=x;mesh[j++]=y;mesh[j++]=z;mesh[j++]=light;
   mesh[j++]=dx;mesh[j++]=dy;mesh[j++]=dz;mesh[j++]=shade;
  }
  // Three folded ribbons. Project a fourth coordinate through a perspective divide.
  const ctx=canvas.getContext('2d',{alpha:true}),cs=cos(-.29),sn=sin(-.29);
  for(let band=0;band<3;band++){
   const k=band*2*PI/3;
   for(let m=0;m<11;m++){
    const v=m/5-1;
    for(let i=0;i<144;i++){
     const u=(i+rnd()*.23)*2*PI/144;
     const a=2*u+k+.74*v,w=.34*cos(3*u+k)+.16*v;
     const r=(.8+.28*cos(a)+.11*v);
     const x=r*cos(u),y=r*sin(u)*.86,z=.58*sin(a)+v*.21+.13*cos(3*u);
     const shade=(.48+.38*rnd()+.26*cos(v*PI))*(m===0||m===10?1.8:1);
     point(x,y+.13*cos(3*u+k),z,shade,.17*cos(a),.2*sin(3*u+k),.22*w,rnd(),w);
    }
   }
  }
  for(let i=0;i<240;i++){
   const a=rnd()*PI*2,r=.65+rnd()*.78;
   point(r*cos(a),r*sin(a),rnd()-.5,.07+rnd()*.3,0,0,0,rnd());
  }
  // Each projected point keeps its own displacement and velocity.
  const spring=new Float32Array(mesh.length/2);
  let last=0,settle=0;
  let pixels,n,buffer;
  // Sparse splatting avoids scanning the empty space around the sphere.
  const changed=new Uint32Array(mesh.length/2);
  let size=0;
  function add(i,value){
   if(value<.001)return;
   if(buffer[i]===0)changed[size++]=i;
   buffer[i]+=value;
  }
  return ({width,dark,rotation,breath,pull,angle4})=>{
   if(width!==n){
    canvas.width=canvas.height=n=width;
    pixels=ctx.createImageData(n,n);buffer=new Float32Array(n*n);
   }
   const C=n*.5,R=n*.271,light=R/(dark?29:36)*(1+.105*breath);
   const tx=C+n*pull.x,ty=C+n*pull.y,inv=1/R;
   const [u,v,w,h]=rotation;
   const a=1-2*(v*v+w*w),b=2*(u*v-h*w),c=2*(u*w+h*v);
   const d=2*(u*v+h*w),e=1-2*(u*u+w*w),f=2*(v*w-h*u);
   const g=2*(u*w-h*v),k=2*(v*w+h*u),l=1-2*(u*u+v*v);
   const ax=a*cs+b*sn,ay=b*cs-a*sn,bx=d*cs+e*sn,by=e*cs-d*sn,zx=g*cs+k*sn,zy=k*cs-g*sn;
   const now=performance.now(),dt=min(.05,(now-last)/1000);last=now;
   if(pull.strength)settle=now+800;
   const active=now<settle;
   if(!active&&settle){spring.fill(0);settle=0}
   const damping=Math.exp(-13*dt),wave=.18*breath;
   const ca=cos(angle4),sa=sin(angle4);
   const data=pixels.data;data.fill(0);size=0;
   for(let j=0;j<mesh.length;j+=8){
    // Rotate in ZW before projecting 4D to 3D, then apply the draggable camera.
    const z0=mesh[j+2]+wave*mesh[j+6],w0=fourth[j>>3],scale=1/(1-.28*(w0*ca+z0*sa));
    const x=(mesh[j]+wave*mesh[j+4])*scale,y=(mesh[j+1]+wave*mesh[j+5])*scale,z=(z0*ca-w0*sa)*scale;
    let px=C+R*(ax*x+ay*y+c*z),py=C+R*(bx*x+by*y+f*z);
    const depth=zx*x+zy*y+l*z;
    if(active){
     const idx=j>>1,ox=spring[idx],oy=spring[idx+1];
     const dx=tx-px-ox,dy=ty-py-oy;
     const dist=1+(dx*dx+dy*dy)*inv*inv*5;
     const force=pull.strength*(pull.pressed?1.45:1)*(17+48*mesh[j+7])*max(.15,1+depth)/(dist*dist);
     const vx=spring[idx+2]=spring[idx+2]*damping+(dx*force-110*ox)*dt;
     const vy=spring[idx+3]=spring[idx+3]*damping+(dy*force-110*oy)*dt;
     px+=(spring[idx]=ox+vx*dt);py+=(spring[idx+1]=oy+vy*dt);
    }
    if(px<0||py<0||px>=n-1||py>=n-1)continue;
    const ink=light*mesh[j+3]*(.32+.68*min(1,max(0,depth*.85+.52)));
    const m=px|0,o=py|0,A=px-m,B=py-o,i=o*n+m;
    add(i,ink*(1-A)*(1-B));add(i+1,ink*A*(1-B));add(i+n,ink*(1-A)*B);add(i+n+1,ink*A*B);
   }
   for(let i=0;i<size;i++){
    const key=changed[i],m=key*4,s=buffer[key];buffer[key]=0;
    if(s<.013)continue;
    const b=max(-1,min(1,(key%n-C+((key/n|0)-C)*.44)/R));
    if(dark){
     const extra=max(0,s-.72)*68;
     data[m]=97+max(0,b)*158+extra;data[m+1]=146+max(0,-b)*101+max(0,b)*22+extra;
     data[m+2]=255;data[m+3]=s*250;
    }else{
     data[m]=24+max(0,b)*112;data[m+1]=67+max(0,-b)*83;data[m+2]=182;data[m+3]=s*210;
    }
   }
   ctx.putImageData(pixels,0,0);
  };
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const ready=()=>shell.classList.add('drawn');
 let render,visible=true,worker,drag=null,spin=0,rotation=[0,0,0,1],drawRequest=0;
 const still=()=>motion.matches||!!navigator.connection?.saveData;
 let prior,scheduled=0,produced=0,busy=false;
 let angle4=0,breath=0,pointer=null,pull={x:0,y:0,strength:0},resume=0;
 function send(){
  if(!render||!visible||document.hidden||!shell.offsetWidth)return;
  const wait=(navigator.hardwareConcurrency<=2||still()?40:28)-(performance.now()-produced);
  if(wait>1){if(!scheduled)scheduled=setTimeout(()=>{scheduled=0;send()},wait);return}
  const frame=state();
  if(prior&&prior.width===frame.width&&prior.dark===frame.dark&&prior.rotation===rotation&&prior.pull===pull&&prior.breath===breath)return;
  prior=frame;produced=performance.now();render(frame);
 }
 function refresh(){if(!drawRequest)drawRequest=requestAnimationFrame(()=>{drawRequest=0;send()})}
 // Screen-space angular displacement. A unit quaternion avoids poles and gimbal lock.
 function turn(dx,dy,immediate=false){
  const angle=Math.hypot(dx,dy);if(!angle)return;
  const r=Math.sin(angle/2)/angle,X=-dy*r,Y=dx*r,W=Math.cos(angle/2),[x,y,z,w]=rotation;
  const next=[W*x+X*w+Y*z,W*y+Y*w-X*z,W*z+X*y-Y*x,W*w-X*x-Y*y],scale=1/Math.hypot(...next);
  rotation=next.map(v=>v*scale);
  if(immediate)send();else refresh();
 }
 function stopSpin(){cancelAnimationFrame(spin);spin=0}
 function coast(vx,vy){
  stopSpin();if(still())return;
  let at=performance.now();
  function next(now){
   const dt=Math.max(0,Math.min(48,now-at));at=now;
   const friction=Math.exp(-dt/245);
   turn(vx*dt,vy*dt);vx*=friction;vy*=friction;
   spin=visible&&!document.hidden&&!still()&&Math.hypot(vx,vy)>.00017?requestAnimationFrame(next):0;
   if(!spin)refresh();
  }
  spin=requestAnimationFrame(next);
 }
 function center(){resume=performance.now()+650;stopSpin();angle4=0;rotation=[0,0,0,1];refresh()}
 let moved=false;
 shell.addEventListener('pointerdown',e=>{
  if(drag||!e.isPrimary||e.button!==0)return;
  stopSpin();moved=false;
  if(e.pointerType==='mouse')pointer={x:e.clientX,y:e.clientY};
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0,ratio:Math.PI/shell.clientWidth,distance:0};
  shell.setPointerCapture(e.pointerId);shell.classList.add('held');refresh();
 });
 shell.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y,dt=Math.max(6,e.timeStamp-drag.t);
  drag.distance+=Math.hypot(x,y);if(drag.distance>3)moved=true;
  const vx=x*drag.ratio,vy=y*drag.ratio;
  const speed=v=>Math.max(-.008,Math.min(.008,v/dt));
  drag.vx=.45*drag.vx+.55*speed(vx);drag.vy=.45*drag.vy+.55*speed(vy);
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
  turn(vx,vy);
 });
 function release(e){
  if(e.pointerId!==drag?.id)return;
  const end=drag;drag=null;shell.classList.remove('held');
  if(shell.hasPointerCapture(e.pointerId))shell.releasePointerCapture(e.pointerId);
  if(e.type==='pointerup'&&moved&&e.timeStamp-end.t<90)coast(end.vx,end.vy);
  refresh();
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])shell.addEventListener(type,release);
 shell.onclick=e=>{
  if(e.detail&&moved)return;
  if(e.detail>1){center();return}
  if(!e.detail||still())turn(.42,0);
 };
 shell.addEventListener('keydown',e=>{
  resume=performance.now()+650;
  const delta={ArrowLeft:[-.29,0],ArrowRight:[.29,0],ArrowUp:[0,-.29],ArrowDown:[0,.29]}[e.key];
  if(e.key==='Home'){e.preventDefault();center()}
  if(delta){e.preventDefault();stopSpin();turn(...delta)}
 });
 function state(){
  const moving=(drag&&moved)||spin||!still();
  const scale=moving?1.12:Math.min(1.6,Math.max(1.35,devicePixelRatio));
  const width=Math.max(180,Math.min(moving?392:510,Math.round(shell.clientWidth*1.65*scale)));
  return {width,breath,pull,angle4,dark:document.documentElement.dataset.theme!=='light',rotation};
 }
 function start(){
  let slow=navigator.hardwareConcurrency<=2;
  try{
   if(!canvas.transferControlToOffscreen||!window.Worker)throw Error();
   const code='const make='+makeField.toString()+';let draw;onmessage=({data})=>{if(data.canvas)draw=make(data.canvas);else{draw(data);postMessage(1)}}';
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   worker=new Worker(url);URL.revokeObjectURL(url);
   const off=canvas.transferControlToOffscreen();
   let pending;
   worker.onmessage=()=>{
    ready();busy=false;
    if(pending){const next=pending;pending=null;render(next)}
   };
   worker.postMessage({canvas:off},[off]);
   render=v=>{if(busy){pending=v;return}busy=true;worker.postMessage(v)};
  }catch{slow=true;worker?.terminate();const draw=makeField(canvas);render=v=>{draw(v);ready()}}

  // Sample pointer position at animation cadence, never per mouse event.
  let timer=0,phase=0,last=0,due=0;

  window.addEventListener('pointermove',e=>{
   if(visible&&!still()&&e.pointerType==='mouse')pointer={x:e.clientX,y:e.clientY};
  },{passive:true});
  function clearPointer(){pointer=null}
  window.addEventListener('blur',clearPointer);
  document.addEventListener('pointerleave',clearPointer);
  function attract(dt){
   if(!pointer&&!pull.strength)return;
   let x=pull.x,y=pull.y,target=0;
   if(pointer){
    const box=canvas.getBoundingClientRect();
    const u=(pointer.x-box.left)/box.width-.5,v=(pointer.y-box.top)/box.height-.5;
    target=Math.min(1,Math.max(0,(.51-Math.hypot(u,v))*8));
    if(target){
     const rate=pull.strength?1-Math.exp(-dt/42):1;
     x+=(u-x)*rate;y+=(v-y)*rate;
    }
   }
   const strength=target+(pull.strength-target)*Math.exp(-dt/(target?85:110));
   pull={x,y,strength:strength<.01?0:strength,pressed:!!drag};
  }
  // Keep the frame cadence aligned to the display, skipping busy frames.
  function drift(now){
   if(!visible||document.hidden||still())return;
   timer=requestAnimationFrame(drift);
   if(now<due-1)return;
   const interval=1000/(slow?20:30);
   due=Math.max(due+interval,now+interval*.6);

   if(busy)return;
   const dt=Math.max(0,Math.min(80,now-last));last=now;
   attract(dt);
   if(drag||spin||now<resume){send();return}
   angle4+=dt*.000146;phase+=dt*.00116;breath=Math.sin(phase);
   turn(dt*.000088,-dt*.000016,true);
  }
  function activity(){
   const pause=!visible||document.hidden||still();
   shell.classList.toggle('rest',pause);
   cancelAnimationFrame(timer);
   if(pause){
    clearPointer();pull={x:0,y:0,strength:0};breath=0;
   }else{
    last=due=performance.now();timer=requestAnimationFrame(drift);
   }
   send();
  }
  navigator.connection?.addEventListener?.('change',activity);
  document.addEventListener('visibilitychange',activity);
  window.addEventListener('resize',send);
  motion.addEventListener('change',activity);
  document.addEventListener('themechange',send);
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;activity()}).observe(shell);
  activity();
 }
 requestAnimationFrame(start);
})();
