// Orthographic inspection in metres. Only the selected assembly is requested.
// The mesh carries the renderer's neutral pose, material and baked sky visibility.
const vertex = '#version 300 es\n' + String.raw`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float light;
layout(location=3) in vec3 base;
layout(location=4) in vec3 finish;
uniform vec3 origin,extent,pivot,right,up,eye;
uniform vec2 scale;
out vec3 N,C,P;
out float ao;
flat out vec3 M;
void main(){
 P=origin+point*extent;
 vec3 q=P-pivot;
 gl_Position=vec4(vec2(dot(q,right),dot(q,up))*scale,-dot(q,eye)/400.,1.);
 N=vec3(dot(normal,right),dot(normal,up),dot(normal,eye));
 C=base; ao=light; M=finish;
}`;
const fragment = '#version 300 es\n' + String.raw`
precision highp float;
in vec3 N,C,P;
in float ao;
flat in vec3 M;
out vec4 color;
float gloss(float d, float k) { return exp2(-k*d*d); }
void main(){
 vec3 n=normalize(N);
 float metal=M.x, rough=M.y, kind=round(M.z*255.);
 // Broad skylight, warm grazing light and reflected strips of the studio.
 vec3 r=reflect(vec3(0,0,-1),n);
 float l=max(0.,dot(n,normalize(vec3(-.6,.75,.66))));
 float f=max(0.,dot(n,normalize(vec3(.64,-.25,.42))));
 float rim=pow(1.-abs(n.z),3.);
 float sharp=mix(160.,12.,rough);
 float shine=gloss(r.y-.32+.2*r.x,sharp)+.5*gloss(r.x+.46,sharp*.6);
 float oc=.36+.64*ao;
 vec3 material=C;
 if(kind==1.){
   material*=.97+.026*sin(P.z*3.44)+.012*sin(P.z*28.);
 }else if(kind==2.){
   // Match the film's 304.8 mm ceramic tile pitch. Fade seams as the
   // camera pulls back. No texture images or extra triangles.
   vec2 st=vec2(atan(P.y,P.x)*min(4.5,length(P.xy)),P.z)/.3048;
   vec2 g=vec2(1.,1.7320508);
   vec2 a=mod(st+.5*g,g)-.5*g,b=mod(st,g)-.5*g;
   vec2 cell=dot(a,a)<dot(b,b)?a:b;
   vec2 v=abs(cell);
   float edge=max(v.x,dot(v,vec2(.5,.8660254)));
   float fw=max(.005,fwidth(edge));
   float joint=smoothstep(.467-.5*fw,.505+.5*fw,edge);
   float variation=fract(dot(st-cell,vec2(.481,.217)));
   material*=1.+(1.-smoothstep(.10,.29,fw))*(.36*(variation-.5)-.63*joint);
 }
 vec3 p=material*(vec3(.39,.45,.54)+l*vec3(.72,.67,.59)+f*vec3(.18,.22,.33));
 p+=vec3(.59,.76,1.)*(.15*rim+.09*max(0.,n.y));
 p+=vec3(.86,.95,1.)*shine*metal*(.49-.31*rough);
 p+=vec3(1.,.75,.48)*gloss(r.y+.65+.3*r.x,sharp*1.15)*.27*metal;
 p*=oc*1.10;
 color=vec4(p,1.);
}`;

async function readMesh(response) {
  if (!response.ok) throw Error('Mesh unavailable');
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [signature,count,length]=new Uint32Array(bytes,0,3);
  if(signature!==0x314d4353 || bytes.byteLength!==36+count*16+length*4) throw Error('Invalid mesh');
  const packed=new Uint8Array(bytes,36,count*16), attributes=new Uint8Array(count*16);
  for(let k=0;k<16;k++){
    for(let i=0,base=k*count;i<count;i++) attributes[16*i+k]=packed[base+i];
  }
  const indices=new Uint32Array(bytes,36+count*16,length);
  for(let i=1;i<length;i++) indices[i]+=indices[i-1];
  return {attributes,indices,origin:new Float32Array(bytes,12,3),extent:new Float32Array(bytes,24,3)};
}

function surface(gl,mesh,signal) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,source);
    gl.compileShader(s);
    gl.attachShader(program,s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vb=gl.createBuffer(), ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.attributes,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  const B=gl.UNSIGNED_BYTE;
  [[3,gl.UNSIGNED_SHORT,0],[3,gl.BYTE,6],[1,B,9],[3,B,10],[3,B,13]].forEach(([size,type,offset],i)=>{
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,size,type,true,16,offset);
  });
  const uniform=name=>gl.getUniformLocation(program,name);
  const pivot=uniform('pivot'),right=uniform('right'),up=uniform('up'),eye=uniform('eye'),scale=uniform('scale');
  gl.uniform3fv(uniform('origin'),mesh.origin);
  gl.uniform3fv(uniform('extent'),mesh.extent);
  gl.enable(gl.DEPTH_TEST);
  signal.addEventListener('abort',()=>{
    gl.deleteBuffer(ib); gl.deleteBuffer(vb);
    gl.deleteProgram(program);
  },{once:true});
  const count=mesh.indices.length;
  return (pose,w,h)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(pivot,pose.center);
    gl.uniform3fv(right,pose.right);
    gl.uniform3fv(up,pose.up);
    gl.uniform3fv(eye,pose.eye);
    gl.uniform2f(scale,2/w,2/h);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
  };
}

// A focus is [centre, azimuth, elevation, shortest span, roll]. Metres, degrees.
const presets={
 ship: {
  focus:[[0,0,-25],26,-77,13.3],
  other:[[-1,3.8,18],-29,16,17],
  fit:[[0,0,0],-24,8,62]
 },
 booster: {
  focus:[[0,5.55,30.4],41,46,7.3],
  other:[[0,0,-35],48,-82,12.7],
  fit:[[0,0,0],20,6,84]
 },
 tower: {
  focus:[[-7.5,0,91],39,29,39],
  other:[[-1,5.3,96],-37,21,15],
  fit:[[-17,0,78],40,5,179]
 }
};
const rotate=(a,b,t)=>{
  const c=Math.cos(t),s=Math.sin(t);
  return [a.map((v,i)=>c*v+s*b[i]),b.map((v,i)=>c*v-s*a[i])];
};
function look([center,a,e,span],roll) {
  a*=Math.PI/180; e*=Math.PI/180;
  const [eye,up]=rotate([Math.cos(a),Math.sin(a),0],[0,0,1],e);
  const [r,u]=rotate([-Math.sin(a),Math.cos(a),0],up,roll);
  return {center:[...center],right:r,up:u,eye,span};
}

export async function inspect(dialog,trigger,signal) {
  const viewport=dialog.querySelector('.viewport');
  const ruler=dialog.querySelector('.ruler');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label',dialog.querySelector('.orbit-help').textContent);
  canvas.tabIndex=0;
  viewport.prepend(canvas);
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL unavailable');
  signal.addEventListener('abort',()=>{
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  },{once:true});
  const mesh=await readMesh(await fetch(trigger.dataset.mesh,{signal}));
  if(signal.aborted)return;
  const draw=surface(gl,mesh,signal);
  const model=presets[trigger.dataset.model];
  let pose,width,height,frame=0,selection='focus',settle=0;
  const watch=(el,event,handler,settings={})=>el.addEventListener(event,handler,{...settings,signal});
  const buttons=[...dialog.querySelectorAll('[data-action]')];
  let fast=false;
  function paint() {
    frame=0;
    if(signal.aborted || !width || !height)return;
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt((fast?650000:1800000)/(width*height)));
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
    const mpp=pose.span/Math.min(width,height);
    draw(pose,width*mpp,height*mpp);
    const step=mpp*(width<540?64:96);
    const mag=Math.pow(10,Math.floor(Math.log10(step)));
    const unit=mag*(step/mag>=5?5:step/mag>=2?2:1);
    ruler.style.width=unit/mpp+'px';
    ruler.textContent=(unit<1?Math.round(unit*100)+' cm':Math.round(unit)+' m');
  }
  function invalidate(drag=false) {
    if(drag){
      fast=true;clearTimeout(settle);
      settle=setTimeout(()=>{fast=false;invalidate()},160);
    }
    if(!frame)frame=requestAnimationFrame(paint);
  }
  function focus(name){
    selection=name;
    const landscape=width/height>1.18;
    pose=look(model[name],name==='fit'&&landscape?Math.PI*.406:0);
    if(name==='fit')pose.span*=Math.min(width,height)/(landscape?Math.min(width,height*1.85):height);
    for(const button of buttons)if(button.dataset.action in model){
      button.setAttribute('aria-pressed',String(button.dataset.action===name));
    }
    invalidate();
  }
  function resize(){
    if(width===viewport.clientWidth&&height===viewport.clientHeight)return;
    width=viewport.clientWidth;height=viewport.clientHeight;
    if(selection==='fit')focus(selection);
    else invalidate();
  }
  const limit=model.fit[3]*1.3,near=trigger.dataset.model==='tower'?3:.85;
  function shift(dx,dy){
    const mpp=pose.span/Math.min(width,height);
    pose.center=pose.center.map((v,i)=>v+(-pose.right[i]*dx+pose.up[i]*dy)*mpp);
  }
  function zoom(factor,x=width/2,y=height/2){
    const old=pose.span;
    const val=Math.min(limit,Math.max(near,old*factor));
    shift((width/2-x)*(1-val/old),(height/2-y)*(1-val/old));
    pose.span=val;
    invalidate(true);
  }
  function orbit(dx,dy) {
    const k=3.25/Math.min(width,height);
    [pose.eye,pose.right]=rotate(pose.eye,pose.right,-dx*k);
    [pose.eye,pose.up]=rotate(pose.eye,pose.up,dy*k);
    invalidate(true);
  }
  function action(kind){
    if(kind in model)focus(kind);
    else if(kind==='reset')focus('focus');
    else if(kind==='in'||kind==='out') zoom(kind==='in' ? .71 : 1/.71);
  }
  for(const button of buttons)watch(button,'click',()=>action(button.dataset.action));
  watch(dialog,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const moves={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowDown:[0,24],ArrowUp:[0,-24]};
    const key={'+':'in','=':'in','-':'out','0':'reset','f':'fit'}[e.key];
    if(moves[e.key]){
      if(e.shiftKey){shift(...moves[e.key]);invalidate()}
      else orbit(...moves[e.key]);
    }else if(key)action(key);
    else return;
    e.preventDefault();
  });
  function local(e){
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  }
  watch(canvas,'wheel',e=>{
    e.preventDefault();
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
    zoom(Math.exp(Math.max(-.55,Math.min(.55,dy*.0016))),...local(e));
  },{passive:false});
  watch(canvas,'contextmenu',e=>e.preventDefault());
  watch(canvas,'dblclick',e=>{
    const [x,y]=local(e);shift(width/2-x,height/2-y);zoom(.5);
  });
  const points=new Map();
  function pair(){
    const [[x,y],[u,v]]=[...points.values()];
    return [(x+u)/2,(y+v)/2,Math.max(1,Math.hypot(x-u,y-v))];
  }
  watch(canvas,'pointerdown',e=>{
    if(points.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,local(e));
    canvas.classList.add('orbiting');
  });
  watch(canvas,'pointermove',e=>{
    const before=points.get(e.pointerId);
    if(!before)return;
    const multi=points.size===2?pair():null;
    const [x,y]=local(e);
    points.set(e.pointerId,[x,y]);
    if(multi){
      const [cx,cy,d]=pair();
      shift(cx-multi[0],cy-multi[1]);zoom(multi[2]/d,cx,cy);
    }else if(e.shiftKey||(e.buttons&6)){
      shift(x-before[0],y-before[1]);invalidate(true);
    }else orbit(x-before[0],y-before[1]);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])watch(canvas,event,e=>{
    points.delete(e.pointerId);
    if(!points.size)canvas.classList.remove('orbiting');
  });
  const observer=new ResizeObserver(resize);
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);clearTimeout(settle);observer.disconnect();
  },{once:true});
  resize(); focus('focus');
  observer.observe(viewport);
  canvas.focus({preventScroll:true});
  cancelAnimationFrame(frame);
  paint();
  dialog.dataset.ready='true';
}
