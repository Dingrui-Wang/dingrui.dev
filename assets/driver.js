// Compute the roadside only once. The front cameras and both pairs of
// rear lenses pass the same trees and the same exit at the same distances.
function roadside(exit){
 const {sin,cos,max}=Math;
 const edge=(z,side)=>side<0?-10:4.5+max(0,z-exit)*.124;
 const slope=(z,side)=>.16+.11*sin(z*.039+side)+.05*cos(z*.14);
 const plants={};
 for(const side of [-1,1]){
  const objects=plants[side]=[];
  for(let i=-26;i<73;i++)for(let row=0;row<3;row++){
   const z=i*5.7+row*1.8+1.7*cos(i*781+side);
   const d=row?row*8+2.6*cos(i*67+side):3.2+.63*sin(341*i);
   const h=row?5+row*3+3.3*sin(i*44+row)+2*cos(i*79+side):3.05+.77*sin(314*i+side);
   const w=row?h*(.54+.12*sin(i*41)):2.26;
   objects.push({x:edge(z,side)+side*d,y:d*slope(z,side)-(row?1.4:1),z,w,h,
    a:side*(.49+.26*sin(i*214)),variant:i&1,low:!row});
  }
  objects.sort((a,b)=>a.z-b.z);
 }
 return {plants,edge,slope};
}
// Meshes use metres, +Y up, +Z along the highway. One static vertex buffer
// holds the road, the sedan and the lorry. Only model transforms change per frame.
function highway3D(hud,road,sign,sky,wood,route){
 const canvas=document.createElement('canvas');
 const g=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
 if(!g)return;
 const program=g.createProgram();
 function shader(type,source){
  const s=g.createShader(type);
  g.shaderSource(s,'#version 300 es\n'+source);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
  g.attachShader(program,s);g.deleteShader(s);
 }
 shader(g.VERTEX_SHADER,`
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 color;
 layout(location=3) in vec3 surface;
 uniform vec4 lens,model;
 uniform vec3 eye;
 out vec3 p,n,albedo;
 out vec2 uv;
 flat out int kind;
 void main(){
  mat2 r=mat2(model.z,-model.w,model.w,model.z);
  vec3 world=position;
  world.xz=r*position.xz+model.xy;
  p=world-eye;
  n=normal;n.xz=r*n.xz;
  uv=surface.xy;kind=int(surface.z);albedo=color;
  if(kind==9){p=position;gl_Position=vec4(position.xy,1.,1.);}
  else gl_Position=vec4(p.xy*lens.xy+vec2(0.,lens.z*p.z),1.0003*p.z-.25,p.z);
 }`);
 shader(g.FRAGMENT_SHADER,`
 precision highp float;
 in vec3 p,n,albedo;
 in vec2 uv;
 flat in int kind;
 out vec4 pixel;
 uniform sampler2D sky,wood,road,signboard;
 uniform float brake;
 uniform vec4 car,lorry,lens;
 vec3 pano(vec3 v){
  return texture(sky,vec2(.538+atan(v.x,v.z)*.15915,.488-asin(clamp(v.y,-1.,1.))*.31831)).rgb;
 }
 float shadow(vec2 pt,vec2 radii){
  vec2 q=pt/radii;
  return smoothstep(.66,1.04,max(abs(q.x),abs(q.y)));
 }
 void main(){
  if(kind==9){
   vec3 v=normalize(vec3(p.x/lens.x,(p.y-lens.z)/lens.y,1.));
   vec3 s=pano(normalize(v*vec3(1.,2.55,1.)));
   s=mix(vec3(.83,.88,.90),s,smoothstep(-.02,.16,v.y));
   float t=v.x;
   float relief=texture(road,vec2(.35*t,.2)).r-.34;
   float ridge=.057+.021*sin(t*16.)+.013*cos(t*36.)+.005*cos(t*103.)+.002*sin(t*265.)+.1*relief;
   s=mix(vec3(.66,.73,.77),s,smoothstep(ridge-.002,ridge+.001,v.y));
   float nearHill=.028+.016*sin(t*22.+2.)+.006*cos(t*66.)+.004*sin(t*112.)+.11*relief;
   vec3 forest=mix(vec3(.63,.70,.70),vec3(.46,.57,.60),smoothstep(.0,.06,v.y));
   s=mix(forest,s,smoothstep(nearHill-.002,nearHill+.001,v.y));
   pixel=vec4(s,1.);return;
  }
  vec3 N=normalize(n),V=normalize(-p),L=normalize(vec3(.72,.86,.46));
  if(dot(N,V)<0.)N=-N;
  float sun=max(0.,dot(N,L));
  vec3 light=vec3(.61,.65,.71)+vec3(.56,.51,.39)*sun+.1*N.y;
  vec3 c=albedo*light;
  if(kind==1){
   vec3 asphalt=texture(road,uv).rgb;
   c=(asphalt-.34)*1.12+vec3(.37,.384,.395);
   c+=.7*(texture(road,uv*vec2(4.,2.5)).rrr-.34);
   float cover=texture(wood,vec2(uv.y*.46+.04*sin(8.*uv.y),.24+(uv.x-.3)*.65+.08*cos(4.5*uv.y))).a;
   c*=1.-.215*cover*smoothstep(-.22,.76,uv.x);
   c*=.98+.07*sin(uv.x*19.);
  }else if(kind==2){
   vec4 leaf=texture(wood,uv);
   if(leaf.a<.43)discard;
   c=leaf.rgb*albedo*(1.28-.53*uv.y);
  }else if(kind==3){
   c=texture(signboard,uv).rgb*.92;
  }else if(kind==4||kind==5){
   vec3 R=reflect(-V,N);
   vec3 env=pano(R);
   vec3 hedge=texture(wood,vec2(.5+R.x*1.6,.64-R.y*1.62)).rgb;
   env=mix(hedge*.62,env,smoothstep(.03,.46,R.y));
   float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
   c=mix(c,env,kind==4?.22+.52*fresnel:.08+.34*fresnel);
   c+=vec3(.99,.88,.65)*pow(max(0.,dot(R,L)),74.);
  }else if(kind==6){
   c=albedo+brake*vec3(.58,.095,.035);
  }else if(kind==7){
   c=albedo*(.29+texture(road,uv*vec2(4.,1.)).r*1.3);
   c*=.81+.39*sin(uv.y*3.14);
  }else if(kind==8){
   c=albedo;
  }
  if(kind==1||kind==8){
   vec2 d=p.xz-car.xy;
   d=mat2(car.z,car.w,-car.w,car.z)*d;
   c*=.39+.61*shadow(d-vec2(-.28,1.95),vec2(1.48,2.95));
   c*=.32+.68*shadow(p.xz-lorry.xy-vec2(-1.,3.8),vec2(2.85,5.75));
  }
  float haze=1.-exp(-.0038*max(0.,p.z-19.));
  c=mix(c,vec3(.78,.84,.86),haze);
  pixel=vec4(c,1.);
 }`);
 g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);
 const loc=name=>g.getUniformLocation(program,name),textures=[];
 let gone=false;
 function texture(key,unit,source){
  const texture=g.createTexture();textures.push(texture);
  g.uniform1i(loc(key),unit);
  function upload(img){
   if(gone)return;
   g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,texture);
   if(!img)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(key==='sky'?[146,190,224,255]:[66,99,53,0]));
   else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
   g.generateMipmap(g.TEXTURE_2D);
  }
  if(source.then){upload();source.then(img=>{if(img)upload(img)})}
  else upload(source);
 }
 texture('sky',0,sky);texture('wood',1,wood);texture('road',2,road);texture('signboard',3,sign);
 const {sin,cos,PI,max,min}=Math;
 const vertices=[],zero=[0,0],one=[1,1];
 function quad(a,b,c,d,hex,m=0,coords=[zero,[1,0],one,[0,1]],normals){
  const u=b.map((v,i)=>v-a[i]),v=d.map((x,i)=>x-a[i]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const col=[hex>>16,(hex>>8)&255,hex&255].map(x=>x/255);
  const corners=[a,b,c,d];
  for(const i of [0,1,2,0,2,3])vertices.push(...corners[i],...(normals?.[i]||normal),...col,...coords[i],m);
 }
 function solid(x,y,z,w,h,d,col,m=0){
  const pts=Array.from({length:8},(_,i)=>[x+(i&1?w/2:-w/2),y+(i&2?h:0),z+(i&4?d/2:-d/2)]);
  for(const face of [[0,1,3,2],[4,5,7,6],[1,3,7,5],[0,2,6,4],[2,3,7,6],[0,1,5,4]])quad(...face.map(i=>pts[i]),col,m);
 }
 function strip(x,x2,z,z2,col,y=.012){
  quad([x,y,z],[x2,y,z],[x2,y,z2],[x,y,z2],col,8);
 }
 const count=()=>vertices.length/12;
 quad([-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],0,9);
 quad([-10,0,-10],[4.5,0,-10],[4.5,0,520],[-10,0,520],0,1,[[-2.16,-1],[1.7,-1],[1.7,60],[-2.16,60]]);
 strip(-9.43,-9.24,0,480,0xfad04d);
 strip(1.82,1.99,0,route.exit,0xf7f6ef);
 for(let z=0;z<470;z+=15){
  for(const x of [-5.625,-1.875])strip(x-.09,x+.09,z,z+6,0xe9ebe6);
  if(z>=route.exit-7)for(const d of [4,11])strip(1.82,1.99,z+d,z+d+3.5,0xe9ebe6);
 }
 quad([4.49,0,route.exit],[4.5,0,route.exit],[4.5+(500-route.exit)*.124,0,500],[4.49,0,500],0x5b5c5e,8);
 quad([4.3,.01,route.exit],[4.48,.01,route.exit],[4.5+(500-route.exit)*.124,.01,500],[4.3+(500-route.exit)*.124,.01,500],0xe9ebe6,8);
 for(const side of [-1,1]){
  const x=side<0?-10:4.5,end=side<0?450:route.exit;
  const edge=z=>route.edge(z,side);
  for(let z=0;z<480;z+=10){
   const hill=(z,d)=>[edge(z)+side*d,d<2?-.05:d*route.slope(z,side),z];
   for(const d of [0,12,24,36,48])quad(hill(z,d),hill(z+10,d),hill(z+10,d+12),hill(z,d+12),0x536331,7);
  }
  for(const [h,y,col] of [[.33,.48,0xb7c2c3],[.08,.56,0x687379],[.03,.79,0xf0f0ec]])solid(x,y,end/2,.13,h,end,col);
  for(let z=1;z<end;z+=4){
   solid(x+side*.1,0,z,.12,.87,.13,0x9ca5a5);
   if(z%12===1){
    solid(x,.79,z,.13,.23,.09,0xf6f7e7);
    solid(x,.86,z-.05,.11,.08,.04,0xf4af24,8);
   }
   if(side<0)for(let k=0;k<4;k++)solid(x-.26,.7,z+k,.29,.88,.06,0x17653d);
  }
 }
 for(const z of [route.sign]){
  solid(5.2,0,z,.3,8.5,.3,0xaab3b3);
  solid(2.3,7.3,z,6.1,.29,.3,0xc0c4c6);
  quad([-1,8.65,z-.26],[5,8.65,z-.26],[5,5.85,z-.26],[-1,5.85,z-.26],0,3);
 }
 const green=count();
 for(const side of [-1,1])for(const {x,y,z,h,w,a,variant,low} of route.plants[side]){
  if(z< -8)continue;
  const u=variant/2,uv=[[u,0],[u+.5,0],[u+.5,1],[u,1]];
  const pt=(s,b)=>[x+s*w*cos(a),y+b*h,z+s*w*sin(a)];
  quad(pt(-1,1),pt(1,1),pt(1,0),pt(-1,0),low?0xe9eddd:0xbfc6bf,2,uv);
 }
 const sedan=count();
 // Body sections: longitudinal position, half width, belt height and roof.
 const sections=[[-.03,.78,.85,.96],[.13,.91,.94,1.02],[.64,.94,.97,1.075],[1.4,.95,1,1.44],[1.69,.95,1,1.49],[2.45,.95,.97,1.49],[2.8,.95,.94,1.43],[3.58,.94,.86,.98],[4.23,.9,.8,.86],[4.52,.76,.67,.71]];
 const rings=sections.map(([z,w,b,h])=>{
  const half=[[w*.89,.19,z],[w,.33,z],[w,.69*b,z],[w*.97,b,z],[w*.92,b+.035,z],[w*.77,h-.048,z],[w*.62,h,z],[0,h+.025,z]];
  return [...half.slice(0,-1).map(([x,y,z])=>[-x,y,z]),...half.reverse()];
 });
 const normals=rings.map((row,i)=>row.map(([x,y,z],j)=>{
  const left=row[max(0,j-1)],right=row[min(row.length-1,j+1)],a=rings[max(i-1,0)][j],b=rings[min(i+1,rings.length-1)][j];
  const dx=right[0]-left[0],dy=right[1]-left[1],s=(b[1]-a[1])/(b[2]-a[2]);
  return [-dy,dx,-dx*s];
 }));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<14;j++){
  const glass=(i===2||i===6)?j>=4&&j<=9:i>2&&i<6&&(j===4||j===9);
  const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
  quad(...corners.map(([a,b])=>rings[a][b]),glass?0x152631:0xf3f4f3,glass?4:5,undefined,corners.map(([a,b])=>normals[a][b]));
 }
 solid(0,.22,.025,1.62,.73,.11,0xe9ebee,5);
 solid(0,.21,-.032,1.72,.13,.08,0x1d2123);
 solid(0,.38,-.045,1.72,.12,.06,0xd7d8d6,5);
 solid(0,.51,-.042,.49,.16,.03,0x174688);
 for(let j=0;j<6;j++)solid(j*.06-.15,.55,-.06,.029,.08,.01,0xd6eaf7);
 solid(0,.74,-.05,.12,.054,.04,0xb3b4b3,5);
 for(const i of [-1,1]){
  solid(.61*i,.67,-.061,.49,.136,.05,0x550715);
  solid(.62*i,.35,-.087,.28,.035,.02,0x991821);
  solid(i,1,2.97,.25,.12,.17,0xe7eeed,5);
  solid(.755*i,.97,2.13,.09,.46,.09,0x151f26);
  for(const z of [.82,3.69]){
   for(let j=0;j<22;j++){
    const pt=(k,r,d)=>[i*d,.335+r*sin(k*PI/11),z+r*cos(k*PI/11)];
    quad(pt(j,.33,.7),pt(j,.33,.97),pt(j+1,.33,.97),pt(j+1,.33,.7),0x19191b);
    quad(pt(j,.33,.973),pt(j,.21,.973),pt(j+1,.21,.973),pt(j+1,.33,.973),0x151518);
    quad(pt(j,.21,.973),pt(j,0,.973),pt(j+1,0,.973),pt(j+1,.21,.973),j%2?0xb7bdbe:0x56595d);
   }
  }
  for(let j=0;j<2;j++)solid(i*.61,.71+.055*j,-.092,.42,.028,.023,0x990611,6);
 }
 solid(0,1.36,1.23,.61,.035,.08,0x6f0203,6);
 solid(0,.84,-.044,1.52,.012,.018,0x6f7a7c,5);
 solid(0,.61,-.051,1.5,.012,.015,0x76828a,5);
 solid(0,.34,-.065,.76,.035,.021,0x232933);
 for(const side of [-1,1]){
  solid(.61*side,.254,-.077,.21,.048,.03,0x868c88,5);
  solid(side*.965,.65,.315,.035,.124,.4,0xba1219,6);
 }
 const truck=count();
 solid(0,.21,5,2.5,.55,10,0x252928);
 solid(0,.8,4.2,2.52,3.2,8.4,0xff8938);
 solid(0,.7,9.7,2.45,2.71,2.4,0xf36c11,5);
 solid(0,.44,0,2.54,.12,.29,0xb5b7bc);
 for(const i of [-1,1]){
  for(let j=0;j<24;j++)solid(i*1.275,.9,j*.35,.044,3,.06,0xc76520);
  for(const z of [1,2,7,10])solid(i*.96,.02,z,.55,.88,.92,0x141619);
  solid(i*.88,.58,-.12,.6,.18,.11,0xd12b17);
  for(const x of [.06,.61,1.23])solid(i*x,.82,-.06,.045,3.19,.08,0xd1d2cb);
  for(let j=0;j<6;j++){
   solid(i*.41,1.1+j*.48,-.067,.32,.034,.036,0x939699);
   solid(i*.87,1.1+j*.48,-.069,.18,.045,.04,0xdfd1bf);
  }
  for(let j=0;j<6;j++)solid(i*1.18,.92+j*.51,-.1,.085,.29,.05,0xf5ebca);
 }
 solid(0,.54,-.15,.49,.22,.08,0xffcb43);
 const end=count();
 const buffer=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,new Float32Array(vertices),g.STATIC_DRAW);vertices.length=0;
 for(let i=0;i<4;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,48,i*12)}
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
 const lens=loc('lens'),eye=loc('eye'),brake=loc('brake'),car=loc('car'),lorry=loc('lorry'),model=loc('model');
 canvas.setAttribute('aria-hidden','true');canvas.style.position='absolute';canvas.style.inset='0';hud.style.position='relative';hud.before(canvas);
 return {
  paint(W,H,Y,F,height,dist,t,sedanPose,offset,lights,quality){
   const scale=min(1.33,1536/W,hud.width/W)*quality;
   const w=Math.round(W*scale),h=Math.round(H*scale);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.viewport(0,0,w,h)}
   const {x,gap,angle}=sedanPose;
   const s=[x+.42,gap+offset,cos(angle),sin(angle)],b=[-3.33,sedanPose.truck+offset,1,0];
   g.uniform4f(lens,2*F/W,2*F/H,1-2*Y/H,0);g.uniform3f(eye,-.42,height,dist-offset);
   g.uniform4f(car,...s);g.uniform4f(lorry,...b);g.uniform1f(brake,+lights);
   g.clear(g.DEPTH_BUFFER_BIT);
   function draw(from,to,pose){g.uniform4f(model,...pose);g.drawArrays(g.TRIANGLES,from,to-from)}
   draw(sedan,truck,[x,gap+dist,s[2],s[3]]);
   draw(truck,end,[-3.75,sedanPose.truck+dist,1,0]);
   draw(6,green,[0,0,1,0]);draw(green,sedan,[0,0,1,0]);draw(0,6,[0,0,1,0]);
  },
  lost:()=>g.isContextLost(),
  dispose(){
   gone=true;g.deleteBuffer(buffer);textures.forEach(tex=>g.deleteTexture(tex));g.deleteProgram(program);canvas.remove();
   g.getExtension('WEBGL_lose_context')?.loseContext();
  }
 };
}

// Four small rearward views. Use a single shared texture strip, with a much
// lower pixel count than the windshield and no additional WebGL contexts.
function rearViews(route){
 const {sin,cos,min,max,PI,abs}=Math;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false});
 const width=120,main=180,wide=64,scale=1.5;
 canvas.width=2*width*scale;canvas.height=(main+wide)*scale;
 c.scale(scale,scale);c.lineJoin='round';
 let last=-1,previous,painted=false;
 function poly(pts,color,thickness=0){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
  if(thickness){c.lineWidth=thickness;c.strokeStyle=color;c.stroke()}
  else{c.fillStyle=color;c.fill()}
 }
 function gradient(top,bottom,a,b){
  const g=c.createLinearGradient(0,top,0,bottom);
  g.addColorStop(0,a);g.addColorStop(1,b);return g;
 }
 // Coordinates relative to the tractor's nose. Depth increases toward the rear.
 function mirror(side,convex,dist,car,trees,sky){
  const h=convex?wide:main,f=convex?57:193;
  const pan=side*(convex?.92:.218),tilt=convex?.646:.184;
  const cs=cos(pan),sn=sin(pan),cp=cos(tilt),sp=sin(tilt);
  const x0=1.47*side,eye=2.55,near=.24,axis=h/2-f*sp/cp;
  function camera(x,d,y=0){
   const u=x-x0,v=d-.28,z=u*sn+v*cs;
   return [u*cs-v*sn,(y-eye)*cp+z*sp,z*cp-(y-eye)*sp];
  }
  const screen=([x,y,z])=>[width/2+f*x/z,h/2-f*y/z];
  // Clip faces crossing the mirror plane as the sedan draws alongside.
  function face(points,col){
   let a=camera(...points[points.length-1]);
   const pixels=[];
   for(const p of points){
    const b=camera(...p);
    if((a[2]<near)!==(b[2]<near)){
     const k=(near-a[2])/(b[2]-a[2]);
     pixels.push(screen([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,near]));
    }
    if(b[2]>=near)pixels.push(screen(b));
    a=b;
   }
   if(pixels.length>2)poly(pixels,col);
  }
  const band=(x,w,a,b,y,color)=>face([[x,a,y],[x+w,a,y],[x+w,b,y],[x,b,y]],color);
  const fence=(x,a,b,lo,hi,color)=>face([[x,a,lo],[x,b,lo],[x,b,hi],[x,a,hi]],color);
  c.save();c.translate(side===1?width:0,convex?main:0);
  c.beginPath();c.rect(0,0,width,h);c.clip();
  c.fillStyle=gradient(axis,h,'#8e9d76','#57633d');c.fillRect(0,0,width,h);
  if(axis>0){
   if(sky)c.drawImage(sky,side===-1?30:1550,306,380,194,0,0,width,axis);
   else{c.fillStyle='#b8d5ea';c.fillRect(0,0,width,axis)}
  }
  const limit=convex?26:148,edge=d=>route.edge(dist-d,1);
  band(-10,14.5,-8,250,0,gradient(axis,h,'#828689','#41474e'));
  if(side===1&&dist>route.exit-8){
   face([[4.5,-8],[edge(-8),-8],[4.5,dist-route.exit]],'#696b6c');
  }
  for(const x of [-9.39,1.82])band(x,.17,-8,240,.008,x<0?'#fbce54':'#f3efe3');
  for(const x of [-5.64,-1.92]){
   if(side>0)continue;
   for(let z=dist%15-15;z<limit;z+=15)band(x,.16,z-6,z,.01,'#f5f2e8');
  }
  const bound=side<0?-10:4.5,start=side<0?-8:max(-8,dist-route.exit);
  if(trees){
   for(const plant of route.plants[side]){
    const d=dist-plant.z;
    if(d>limit)continue;
    if(d< -3)break;
    const pos=camera(plant.x,d,plant.y);
    if(pos[2]<1)continue;
    const [x,y]=screen(pos),r=f*plant.w/pos[2],size=f*plant.h/pos[2];
    if(x+r<0||x-r>width)continue;
    c.drawImage(trees[plant.variant],x-r,y-size,2*r,size);
   }
  }
  if(start<limit){
   fence(bound,start,limit,.46,.81,'#7e898c');
   fence(bound,start,limit,.71,.83,'#d7dcd9');
   for(let d=(dist-1)%4-4;d<min(limit,61);d+=4){
    if(d<start)continue;
    fence(bound,d,d+.13,0,.81,'#596266');
    if(side<0)for(let k=0;k<4;k++)fence(bound-.25,d+k,d+k+.25,.83,1.58,'#235848');
    if(Math.round(dist-d)%12===1){
     fence(bound,d,d+.18,.83,1.04,'#e7e8d9');
     fence(bound,d,d+.18,.9,.98,'#ffb351');
    }
   }
  }
  // The driver can see the back of the same exit sign just after passing it.
  const gate=dist-route.sign;
  if(side>0&&gate>0){
   band(5.15,.22,gate,gate+.18,0,'#93998e');
   face([[5.15,gate],[5.41,gate],[5.41,gate,8.5],[5.15,gate,8.5]],'#989c9a');
   face([[-1,gate,5.85],[5.1,gate,5.85],[5.1,gate,8.65],[-1,gate,8.65]],'#7f8788');
  }
  // The actual car is in the left lane while it overtakes. Both lenses see
  // its front, roof and passenger side, with the same bounds as the main mesh.
  if(side<0&&car.gap<2){
   const x=car.x,z=-car.gap,front=z-4.52;
   const body=(ps,col)=>face(ps.map(([a,b,h])=>[x+a,z-b,h]),col);
   band(x-1.08,2.2,front-.22,z+.28,0,'#16202ba8');
   for(const a of [-.76,.76])band(x+a-.15,.3,front,front+.7,.15,'#121822');
   body([[.93,.16,.19],[.94,3.8,.18],[.75,4.52,.38],[.76,4.52,.73],[.94,3.6,.95],[.94,.26,1]],'#c0c6c7');
   for(const d of [.8,3.7]){
    for(const [r,m] of [[.33,'#16191b'],[.205,'#868a8b'],[.109,'#313b43']]){
     body(Array.from({length:14},(_,j)=>[.97,d+r*cos(j*PI/7),.33+r*sin(j*PI/7)]),m);
    }
   }
   body([[.91,.54,1],[.71,1.52,1.47],[.71,2.81,1.46],[.92,3.57,.96]],'#263b46');
   body([[.94,1.99,.99],[.71,2.03,1.45],[.71,2.17,1.45],[.94,2.29,.99]],'#0d1924');
   body([[.95,.28,.36],[.95,3.78,.36],[.95,3.78,.47],[.95,.28,.47]],'#828c93');
   body([[-.7,1.46,1.48],[.7,1.46,1.48],[.7,2.8,1.46],[-.7,2.8,1.46]],'#f7fbff');
   body([[-.71,2.8,1.46],[.71,2.8,1.46],[.89,3.53,.91],[-.89,3.53,.91]],'#1b2f3e');
   body([[-.93,3.52,.93],[.93,3.52,.93],[.82,4.52,.73],[-.82,4.52,.73]],'#fffef8');
   body([[-.82,4.52,.74],[.82,4.52,.74],[.79,4.52,.2],[-.79,4.52,.2]],'#e3e7e9');
   body([[-.48,4.52,.624],[.48,4.52,.624],[.37,4.52,.28],[-.37,4.52,.28]],'#15222d');
   body([[-.2,4.52,.46],[.2,4.52,.46],[.2,4.52,.335],[-.2,4.52,.335]],'#11558e');
   for(const i of [-1,1]){
    body([[.44*i,4.52,.63],[.84*i,4.51,.7],[.78*i,4.51,.54],[.46*i,4.52,.53]],'#7497aa');
    body([[.4*i,4.52,.65],[.84*i,4.51,.72],[.78*i,4.51,.618],[.48*i,4.52,.57]],'#ffffff');
    body([[i*.91,3,.96],[i*1.1,3,1],[i*1.11,3,1.1],[i*.89,3,1.1]],'#f2f4f4');
   }
  }
  // Inside edge of the mirror catches the blue cab, then the trailer.
  const bodyX=side*1.245;
  fence(bodyX,2.6,15.8,.92,3.7,'#1c406b');
  fence(bodyX,2.6,15.8,1.26,1.45,'#63b5ce');
  fence(bodyX,2.6,15.8,3.56,3.7,'#99b6c6');
  fence(bodyX,1.1,2.6,.52,3.45,'#166bab');
  for(const z of [1.4,11.8,13.2])fence(bodyX,z,z+.9,0,.92,'#161c26');
  c.fillStyle=gradient(0,h,'#b6d6ef27','#14243d37');c.fillRect(0,0,width,h);
  c.restore();
 }
 return function update(t,dist,car,trees,sky,force){
  if(force||t<last||(!painted&&trees)||(t-last>=.04&&(dist!==previous||car.gap<4))){
   for(const side of [-1,1]){
    mirror(side,false,dist,car,trees,sky);
    mirror(side,true,dist,car,trees,sky);
   }
   last=t;previous=dist;painted=!!trees;
  }
  return canvas;
 };
}

// The fixed mesh lighting is baked offline. Use the same orthographic units
// for the gauges as for the rim so they stay aligned across screen sizes.
function instruments(route,dash,housing){
 const {PI,cos,sin,min,max,round}=Math;
 const rear=rearViews(route);
 let panel,frame;
 const make=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 const arc=(c,r,a,b,color,width)=>{
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 };
 const text=(c,str,x,y,px,col,face='Arial, sans-serif',weight='600')=>{
  c.textAlign='center';c.font=weight+' '+px+'px '+face;c.fillStyle=col;c.fillText(str,x,y);
 };
 const angle=f=>(-.72+1.44*f)*PI-PI/2;
 function gauges(){
  const pane=make(704,244),c=pane.getContext('2d');c.scale(2,2);c.translate(176,61);
  for(const s of [-1,1]){
   c.save();c.translate(s*105,0);
   const dial=c.createRadialGradient(0,-8,2,0,1,51);
   dial.addColorStop(0,'#1c2834');dial.addColorStop(.8,'#0b1118');dial.addColorStop(1,'#0f1d29');
   c.fillStyle=dial;c.beginPath();c.arc(0,0,50.9,0,2*PI);c.fill();
   arc(c,48,angle(0),angle(1),'#d0deef',.55);
   if(s>0){
    arc(c,46,angle(.33),angle(.51),'#76ddac',2.6);
    arc(c,46,angle(.79),angle(1),'#fc5a37',2.6);
   }else arc(c,46,angle(0),angle(.83),'#66b4cc',1.3);
   for(let i=0;i<=60;i++){
    c.save();c.rotate(angle(i/60));c.fillStyle=i>47&&s>0?'#ff8b67':'#eaf3fa';
    const major=i%10===0;
    c.fillRect(major?39:42.5,major?-1:-.42,major?9:4,major?1.9:.85);
    c.restore();
    if(major){
     const u=angle(i/60);text(c,String(i*(s>0?.5:2)),31*cos(u),31*sin(u)+3,9,'#f4f9ff');
    }
   }
   text(c,s>0?'rpm ×100':'km/h',0,34,7.4,'#c2d3e2');
   c.restore();
  }
  text(c,'D',-31,-31,10,'#b3ffdb');
  text(c,'TRUCK',18,-31,7.5,'#adc6da');
  text(c,'km/h',0,29,10.5,'#bed2e5');
  c.fillStyle='#8cc6f44a';c.fillRect(-36,-25,72,.72);
  return pane;
 }
 const faces=gauges();
 function needle(c,x,f){
  c.save();c.translate(x,0);c.rotate(angle(f));
  c.fillStyle='#0009';c.fillRect(-8,1,51,2.4);
  c.fillStyle='#ff542b';c.beginPath();
  c.moveTo(-8,-2.1);c.lineTo(45,-.66);c.lineTo(45,.66);c.lineTo(-8,2.1);c.fill();
  c.fillStyle='#ffdfb6';c.fillRect(7,-.82,37,.55);
  c.beginPath();c.arc(0,0,6.2,0,PI*2);c.fillStyle='#090c0e';c.fill();
  arc(c,5.6,0,2*PI,'#748291',1.3);
  c.restore();
 }
 dash.then(img=>panel=img);housing.then(img=>frame=img);
 return function inside(c,W,H,dist,t,car,trees,sky,speed,accel,inset,force){
  const X=W/2,sz=min(1.05,max(.73,W/860)),trim=min(1.04,W/755);
  c.save();c.translate(0,inset);
  const gleam=c.createLinearGradient(0,0,W,0);
  gleam.addColorStop(0,'#0008127a');gleam.addColorStop(.24,'#142d3600');gleam.addColorStop(.79,'#fffada09');gleam.addColorStop(1,'#1119216a');
  c.fillStyle=gleam;c.fillRect(0,0,W,H);
  const strip=c.createLinearGradient(0,0,0,98);
  strip.addColorStop(0,'#04243296');strip.addColorStop(1,'#0b354100');
  c.fillStyle=strip;c.fillRect(0,0,W,98);
  const views=rear(t,dist,car,trees,sky,force);
  for(const right of [false,true]){
   c.save();
   if(right){c.translate(W,0);c.scale(-1,1)}
   const w=min(64,W*.064),pillar=c.createLinearGradient(0,0,w,0);
   for(const [k,v] of [[0,'#02060b'],[.47,'#181e24'],[.72,'#393f46'],[.76,'#13181d'],[1,'#10151d']])pillar.addColorStop(k,v);
   c.save();c.transform(1,0,-.055*trim,1,0,0);
   c.fillStyle=pillar;c.fillRect(0,0,w,H);
   c.fillStyle='#04080ee6';c.fillRect(w-3,0,5,H);
   c.fillStyle='#879098';c.fillRect(w-5,0,.8,H);
   c.restore();
   // Driver's side mirror is closer than the one on the passenger door.
   const size=min(1.09,W/710)*(right?.83:1);
   c.translate(-32*size,right?133:105);
   c.scale(size,size);
   if(frame)c.drawImage(frame,0,0,196,290);
   else{
    c.fillStyle='#101720';c.beginPath();c.roundRect(45,4,145,282,30);c.fill();
   }
   for(const [y,h,offset] of [[15,180,0],[204.5,65,180]]){
    c.save();c.beginPath();c.roundRect(57.5,y,121,h,13);c.clip();
    // Only the passenger housing is flipped. Both rear cameras already
    // use driver-relative X, so the trailer is always on the inside edge.
    if(right){c.translate(236,0);c.scale(-1,1)}
    c.drawImage(views,right?180:0,offset*1.5,180,offset?96:270,57.5,y,121,h);
    const g=c.createLinearGradient(57,y,145,y+h);
    g.addColorStop(0,'#cbe4f340');g.addColorStop(.46,'#dbeef100');g.addColorStop(1,'#0c182b6b');
    c.fillStyle=g;c.fillRect(57,y,123,h);c.restore();
   }
   c.restore();
  }
  c.translate(X,H);c.scale(sz,sz);
  if(panel){
   const w=max(1840,W/sz);
   c.drawImage(panel,-w/2,-260,w,260);
  }else{
   c.fillStyle='#151b21';c.fillRect(-W,-152,W*2,152);
   arc(c,250,-PI,0,'#10161d',32);
  }
  c.translate(0,-95);c.drawImage(faces,-176,-61,352,122);
  const km=speed*3.6;
  needle(c,-105,km/120);
  needle(c,105,min(.96,(640+km*8+max(-130,accel*215))/3000));
  text(c,String(round(km)),0,15,43,'#f2fcff');
  if(accel<-.8)text(c,'BRAKE',0,42,8,'#ff815e');
  c.restore();
 };
}

// A short, deterministic longitudinal simulation. Positions in metres refer to
// the ego front bumper and the sedan's rear bumper. No steering input.
export function driveTruck(box,preview,reduced,route,assets){
 const q=s=>box.querySelector(s),screen=q('canvas'),result=q('.result'),pause=q('.pause');
 const {sin,cos,PI,max,min,abs}=Math,clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 const {cut,initial:cruise}=route;
 route={...route,...roadside(route.exit)};
 const {dash,mirror}=assets;
 const cockpit=instruments(route,dash,mirror);
 let c=screen.getContext('2d'),W,H=600,X,Y,F,eye,dist,speed,t,arrival,paused,done,closest,reaction,accel;
 let frame,last,seed=13,back;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const boxFill=(x,y,w,h,col,r=0)=>{
  c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 };
 const path=(pts,col,width=0)=>{
  c.beginPath();for(const p of pts)c.lineTo(...p);
  if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}else{c.fillStyle=col;c.fill()}
 };
 const oval=(x,y,w,h,col)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=col;c.fill()};
 function grad(a,b,...stops){
  const g=c.createLinearGradient(0,a,0,b);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
 }
 function halo(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');boxFill(x-r,y-r,r*2,r*2,g);
 }
 function txt(s,x,y,size,color='#fff',weight=650){
  c.font=weight+' '+size+'px Manrope, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y);
 }
 function cache(w,h,draw){
  const target=document.createElement('canvas'),old=c;
  target.width=Math.ceil(w);target.height=h;c=target.getContext('2d');draw();c=old;return target;
 }
 // Build small reusable foliage, asphalt and sign textures once at entry.
 let trees,panorama;
 const sky=assets.sky.then(img=>panorama=img);
 const wood=assets.woodland.then(img=>{
  if(!img)return null;
  const atlas=cache(img.width,img.height,()=>{
   c.drawImage(img,0,0);
   const pixels=c.getImageData(0,0,img.width,img.height),d=pixels.data;
   for(let i=0;i<d.length;i+=4)if(d[i+2]>d[i+1]+8){
    d[i]=66;d[i+1]=88;d[i+2]=36;d[i+3]=0;
   }
   c.putImageData(pixels,0,0);
  });
  trees=[0,1].map(i=>cache(384,384,()=>{
   c.drawImage(atlas,i*512,0,512,512,0,0,384,384);
   c.globalCompositeOperation='source-atop';c.fillStyle=grad(0,384,'#eafff710','#04191d7a');c.fillRect(0,0,384,384);
  }));
  return atlas;
 });
 const road=cache(512,256,()=>{
  const im=c.createImageData(512,256);
  for(let i=0;i<im.data.length;i+=4){
   const x=(i/4%512)/512,l=87+random()*16-8*Math.cos((x-.5)*4*PI)**6+sin(x*42)*2;
   im.data.set([l-4,l,l+4,255],i);
  }
  c.putImageData(im,0,0);
 });
 const sign=cache(600,280,()=>{
  boxFill(0,0,600,280,'#007557',14);boxFill(6,6,588,268,'white',12);boxFill(14,14,572,252,'#007153',8);
  c.lineJoin='round';
  // 出口 in strokes so the sign works even without CJK system fonts.
  for(const p of [[[114,46],[114,169]],[[65,56],[65,100],[163,100],[163,56]],[[55,121],[55,169],[173,169],[173,121]],[[225,56],[344,56],[344,165],[225,165],[225,50]]])path(p,'white',12);
  txt('E X I T   4 2',201,231,45);
  path([[415,202],[538,79]],'white',24);
  path([[442,70],[547,70],[547,175]],'white',24);
 });
 let engine,slow=0,quality=1;
 try{engine=highway3D(screen,road,sign,sky,wood,route)}catch(e){console.warn('Using canvas fallback',e)}
 box.dataset.renderer=engine?'webgl':'canvas';
 function resize(){
  const b={width:screen.clientWidth,height:screen.clientHeight};
  if(!b.height)return;
  W=H*b.width/b.height;X=W/2;
  const scale=min(1.65,1600/W,Math.max(1,b.height*devicePixelRatio/H));
  screen.width=Math.round(W*scale);screen.height=Math.round(H*scale);
  c.setTransform(screen.width/W,0,0,screen.height/H,0,0);c.lineJoin='round';
  seed=733;
  back=cache(W,600,()=>{
   boxFill(0,0,W,600,grad(0,340,'#4e8ec3','#91c7ea','#e6ede8','#ffe4bd'));
   for(let i=0;i<33;i++){
    const x=random()*W,y=random()*190;
    for(let j=0;j<38;j++)oval(x+random()*168,y+random()*15,10+random()*67,random()*14,'#fffef518');
   }
   halo(W*.76,130,260,'#fff1c58c');
   for(let i=0;i<5;i++){
    const pts=[[0,600]];
    for(let x=0;x<W+5;x+=3){
     const u=x/W;
     pts.push([x,206+i*17-abs(u-.5)*100+26*sin(11*u+i*4)+13*sin(21*u+i)+6*sin(52*u)+random()*6]);
    }
    pts.push([W,600]);path(pts,['#93b7c1','#82a8af','#709998','#598482','#507468'][i]);
   }
  });
  paint();
 }
 // Perspective with a small left offset for the driver. Z moves down the road.
 const P=(x,z,h=0)=>[X+(x+.42)*F/max(.3,z),Y+(eye-h)*F/max(.3,z)];
 function strip(left,right,a,b,h,color){
  path([P(left,a,h),P(right,a,h),P(right,b,h),P(left,b,h)],color);
 }
 function environment(){

  if(panorama){
   c.drawImage(panorama,886,248,448,245,0,0,W,Y+1);
   const hills=[[0,Y+1]];
   for(let x=0;x<W+4;x+=4)hills.push([x,Y-21+9*sin(.015*x)+4*sin(.055*x)+2*sin(x)]);
   hills.push([W,Y+1]);path(hills,'#91a7a5');
  }
  else c.drawImage(back,0,Y-255);
  boxFill(0,Y,W,H,grad(Y,Y+150,'#82977d','#84904b','#667836'));
  const start=max(2,eye*F/(H-Y));
  // Scroll a perspective texture in world coordinates, not in frame time.
  for(let y=Math.floor(Y);y<H;y+=2){
   const z=eye*F/max(1,y+1-Y),w=3.75*F/z;
   const u=X+.42*F/z-w/2;
   c.drawImage(road,0,((dist+z)*31)%255,512,1,u-2*w,y,w*3,2);
  }
  strip(-10.2,-9.375,start,400,0,'#616767');
  strip(1.875,4.42,start,400,0,'#65686a');
  for(const x of [-7.5,-3.75,0]){
   for(const a of [-.87,.87])strip(x+a-.19,x+a+.19,start,300,0,'#161b201a');
   strip(x-1.865,x-1.77,start,300,0,'#11191e45');
  }
  for(const x of [-5.625,-1.875])for(let i=-1;i<17;i++){
   const z=i*15-dist%15;if(z+6>start)strip(x-.15,x,max(start,z),z+6,0,'#e9ebdf');
  }
  strip(-9.4,-9.22,start,350,0,'#ffd44a');
  const exit=max(start,route.exit-dist);
  strip(1.79,1.94,start,exit,0,'#f8f6e8');
  for(let z=exit;z<300;z+=7)strip(1.79,1.94,z,z+3.4,0,'#f8f6e8');
  const edge=z=>route.edge(z+dist,1);
  path([P(4.3,exit),P(edge(exit),exit),P(edge(400),400),P(4.3,400)],'#626665');
  path([P(edge(exit),exit),P(edge(400),400)],'#edeee1',2);
  for(let z=18-dist%18;z<160;z+=18){
   if(z<start)continue;
   const shade=side=>P(side,z+.85*side);
   path([P(-10,z-3),shade(-5),P(-9,z+5)],'#06170f22');
   if(trees&&z<exit){
    const [u,v]=P(.96,z),w=8*F/z;
    c.save();c.globalAlpha=.31;c.globalCompositeOperation='multiply';
    c.drawImage(trees[0],u-w*.5,v,w,w*.18);c.restore();
   }
  }
  for(const side of [-1,1]){
   const x=route.edge(0,side),row=route.plants[side];
   if(trees)for(let j=row.length-1;j>=0;j--){
    const plant=row[j],z=plant.z-dist;
    if(z<2)break;
    if(z>175)continue;
    const [u,v]=P(plant.x,z,plant.y),w=plant.w*F/z,h=plant.h*F/z;
    if(u+w<0||u-w>W)continue;
    c.drawImage(trees[plant.variant],u-w,v-h,w*2,h);
   }
   const end=side<0?300:exit;
   if(end>start){
    const panel=(a,b,color)=>path([P(x,start,a),P(x,start,b),P(x,end,b),P(x,end,a)],color);
    for(let z=4-dist%4;z<min(180,end);z+=4){
     if(z<start)continue;
     const [a,b]=P(x,z,.83),r=F/z;
     boxFill(a,b,.12*r,.83*r,'#5a6668');
     boxFill(a,b,.052*r,.83*r,'#adb6b7');
     if(side<0)boxFill(a,b-.86*r,.22*r,.95*r,'#196649');
    }
    panel(.47,.83,'#65747a');panel(.59,.71,'#a8b7b9');panel(.78,.83,'#e1e2d6');panel(.48,.52,'#d7ddd7');
    for(let z=12-dist%12;z<min(140,end);z+=12){
     if(z<start)continue;
     const [a,b]=P(x,z,.99),r=F/z;
     boxFill(a,b,.15*r,.2*r,'#f3f5e1');boxFill(a,b+.03*r,.13*r,.1*r,'#ffa925');
    }
   }
  }
  const z=route.sign-dist;
  if(z>2){
   const r=F/z,[u,v]=P(5.3,z,8.35);
   boxFill(u,v,.29*r,r*8.35,'#535857');boxFill(u,v,.14*r,r*8.35,'#c7cecb');
   boxFill(u-6*r,v+.42*r,6.35*r,.24*r,'#979e9f');
   c.drawImage(sign,u-6.3*r,v-.35*r,6*r,2.8*r);
   if(z>6)strip(-1,4.4,z+1,z+2,0,'#1e2c3b39');
  }
  halo(X,Y,W*.36,'#e1ebdf55');
 }
 function lorry(x,z){
  const [u,v]=P(x,z),r=F/z;
  c.save();c.translate(u,v);c.scale(r,r);
  oval(0,0,1.65,.17,'#1b2527b0');
  boxFill(-1.16,-.95,2.32,.93,'#151921');
  boxFill(-1.27,-4,2.54,3.54,'#803920');
  boxFill(-1.2,-3.92,2.4,3.17,grad(-4,-.7,'#fba156','#d36a2d','#b15626'));
  for(const i of [-1,1]){
   boxFill(.7*i-.4,-.64,.8,.18,'#d72f21');
   for(const d of [.04,.45,1.12])boxFill(d*i,-3.92,.045,3.16,'#c6b8a4');
   for(let j=0;j<6;j++)boxFill(1.2*i,-3.88+j*.56,.07,.29,'#ffeede');
  }
  boxFill(-.25,-.67,.5,.21,'#e5a84b');
  c.restore();
 }
 // The sedan rotates into the lane. Project the silhouette, side glass, roof
 // and rear separately so the visible side changes during the manoeuvre.
 function sedan(x,z,angle,braking){
  if(z+4.6<1)return;
  const u=cos(angle),v=sin(angle);
  const local=(a,b,h)=>P(x+a*u+b*v,z+b*u-a*v,h);
  const body=(ps,col,w)=>path(ps.map(p=>local(...p)),col,w);
  const side=(x+.42)*u-z*v<0?1:-1;
  body([[-1,-.2,0],[1.1,-.2,0],[1.4,4.7,0],[-1,4.7,0]],'#171a20a1');
  for(const b of [.82,3.8]){
   const [a,y]=local(.83*side,b,.32),r=F/max(.3,z+b);
   oval(a,y,r*.2,r*.33,'#161c21');oval(a,y,.11*r,.18*r,'#6a727b');
  }
  const [a,b]=local(0,0,1.1),r=F/max(.3,z);
  const wall=(pts,col)=>body(pts.map(([w,d,h])=>[w*side,d,h]),col);
  wall([[.9,0,.24],[.94,3.9,.24],[.84,4.6,.47],[.85,4.3,.96],[.67,2.8,1.47],[.69,1.5,1.48],[.89,0,1]],grad(b-r*.25,b+.85*r,'#f3f5ef','#9fa9ae','#596772'));
  wall([[.84,.85,1],[.7,1.57,1.43],[.69,2.7,1.43],[.85,3.59,.98]],'#1f303e');
  body([[-.69,1.53,1.45],[.69,1.53,1.45],[.63,2.68,1.48],[-.63,2.68,1.48]],'#f6f7ed');
  body([[-.86,.42,1.04],[-.7,1.51,1.46],[.7,1.51,1.46],[.86,.42,1.04]],grad(b-.5*r,b,'#7c9aa9','#1e303e','#1b232c'));
  for(let i=1;i<7;i++)body([[-.67,.43+i*.13,1.05+i*.05],[.67,.43+i*.13,1.05+i*.05]],'#bfd6e62b',.7);
  body([[-.91,0,.98],[-.86,.42,1.04],[.86,.42,1.04],[.91,0,.98]],'#fafaf5');
  for(const i of [-1,1])body([[.94*i,2.8,1.05],[1.05*i,2.8,1.15],[1.15*i,2.8,1.14],[1.12*i,2.8,1.02]],'#b2c1ca');
  // The wheel discs are on the near side only. A rear view hides the
  // forward wheels behind the bodywork, especially when it turns away.
  const visibleSide=z>0&&abs((x+.42)*u-z*v)>1;
  if(visibleSide)for(const i of [1.01,3.54]){
   const [u,v]=local(.95*side,i,.33),scale=F/max(.3,z+i);
   const area=min(.24,Math.abs((x+.42)*cos(angle)-z*sin(angle))/(z+i+.6)*.33);
   oval(u,v,scale*max(.035,area),scale*.31,'#151921');oval(u,v,scale*max(.015,area*.62),scale*.21,'#869099');
  }
  c.save();c.translate(a,b);c.scale(r,r);
  boxFill(-.92,.1,1.84,.8,grad(.1,.9,'#e5e9e9','#cdd6dc','#f3f3ec','#929ea6'),.13);
  boxFill(-.83,.77,1.66,.15,'#2e3439',.06);
  boxFill(-.55,.47,1.1,.022,'#88939b');
  boxFill(-.23,.51,.46,.15,'#124ca2',.015);
  txt('A·6D 42',0,.627,.112);
  oval(0,.29,.066,.049,'#626d76');oval(0,.29,.044,.031,'#e3eaed');
  for(const i of [-1,1]){
   c.save();c.scale(i,1);
   path([[.23,.28],[.9,.16],[.88,.41],[.38,.42]],'#65141c');
   path([[.28,.29],[.86,.22],[.79,.35],[.4,.36]],braking?'#ff3b23':'#c92d26');
   boxFill(.52,.72,.24,.036,'#8d1d1b');
   if(braking){
    halo(.66,.32,.5,'#ff2600ad');boxFill(.43,.285,.37,.036,'#ffdcc0');
   }
   c.restore();
  }
  if(braking)boxFill(-.29,-.31,.58,.035,'#ff342a');
  c.restore();
 }
 let approach;
 const traffic=()=>route.pose(t,dist);
 function paint(force=false){
  if(!W||!box.open)return;
  const a=1-ease(arrival),car=traffic(),offset=1.6+a*9;
  F=min(785,W*.74)*(1-.13*a);eye=2.41+a*3.6;
  Y=199-71*a+accel*1.35+(reduced?0:.58*sin(dist*.58));
  if(engine){
   c.clearRect(0,0,W,H);
   engine.paint(W,H,Y,F,eye,dist,t,car,offset,car.lights,quality);
   if(car.lights&&car.gap>1&&car.gap<21){
    for(const i of [-1,1]){
     const [a,b]=P(car.x+i*.61,car.gap+offset,.75);
     halo(a,b,.51*F/(car.gap+offset),'#ff340081');
    }
   }
  }else{
   environment();
   lorry(-3.75,car.truck+offset);
   sedan(car.x,car.gap+offset,car.angle,car.lights);
  }
  cockpit(c,W,H,dist,t,car,trees,panorama,speed,accel,a*260,force);
  if(a<.08&&!done){
   const danger=car.gap<12&&t>cut&&car.x<2.13;
   if(danger)boxFill(0,0,W,110,grad(0,110,'#bb1b156e','#dc2d1600'));
   const state=car.gap< -4.52?'← White sedan':car.gap<3&&t<cut?'Overtaking':'White sedan';
   const message=t<cut?state+'   ·   '+Math.round(car.speed*3.6)+' km/h':(danger?'Cut-in':'White sedan')+'   ·   '+max(0,car.gap).toFixed(1)+' m';
   const position=W>675?156:X;
   boxFill(position-123,24,246,36,danger?'#921e10e8':'#051e32c2',18);txt(paused?'Paused':message,position,48,17);
  }
  if(a>.01){
   const zoom=1+.64*(1-a);
   c.save();c.globalAlpha=a;c.translate(X,H/2);c.scale(zoom,zoom);
   c.drawImage(preview,0,0,preview.width,456,-X,-H/2,W,H);c.restore();
  }
  const value=String(Math.round(speed*3.6));
  if(box.dataset.speed!==value)box.dataset.speed=value;
 }
 const held=new Map(),buttons=[...box.querySelectorAll('[data-pedal]')];
 function controls(){
  for(const b of buttons)b.classList.toggle('on',[...held.values()].includes(b.dataset.pedal));
 }
 function clear(){held.clear();controls()}
 function finish(hit){
  done=true;clear();pause.disabled=true;
  const title=document.createElement('strong');
  title.textContent=hit?'Collision':'Cut-in avoided';
  const timing=reaction==null?'No braking':reaction<0?'Braked before the cut-in':'Braked '+reaction.toFixed(2)+' s after the cut-in';
  q('.result [role=status]').replaceChildren(title,timing+' · Minimum gap '+max(0,closest).toFixed(1)+' m');
  result.hidden=false;box.dataset.state=hit?'collision':'clear';
  if(hit&&approach){
   q('.result [role=status]').append(document.createElement('br'),'Replay · just before impact');
   [t,dist,speed]=approach;
  }
  q('.result button').focus({preventScroll:true});
 }
 function step(dt){
  t+=dt;
  const pedals=[...held.values()],brake=pedals.includes('brake');
  if(brake&&reaction==null)reaction=t-cut;
  const goal=brake?-7.4:pedals.includes('gas')?1:0;
  accel+=(goal-accel)*(1-Math.exp(-dt*12));
  const next=max(0,min(96/3.6,speed+accel*dt));
  dist+=(speed+next)*dt/2;speed=next;
  const {gap,x}=traffic();
  if(abs(x)<2.13){
   if(gap>7.5||!approach)approach=[t,dist,speed];
   closest=min(closest,gap);
   if(gap<=0){finish(true);return}
  }
  if(t>=route.end)finish(false);
 }
 function loop(now){
  if(!box.open||done||paused)return;
  let dt=min(.12,(now-last)/1000);
  if(dt>=.022){
   // Lower the 3D resolution independently of the instruments. On machines
   // without hardware acceleration, keep the same physics in the 2D renderer.
   if(engine){
    slow=dt>.062?slow+1:max(0,slow-1);
    if(slow>=5&&quality===1){quality=.66;slow=0}
    if(engine.lost()||slow>=7){
     engine.dispose();engine=null;box.dataset.renderer='canvas';
    }
   }
   last=now;
   if(arrival<1)arrival=min(1,arrival+dt/1.05);
   else while(dt>0&&!done){const h=min(dt,1/90);step(h);dt-=h}
   paint();
  }
  if(!done)frame=requestAnimationFrame(loop);
 }
 function toggle(){
  if(done)return;
  paused=!paused;clear();pause.textContent=paused?'Resume':'Pause';
  box.dataset.state=paused?'paused':'running';cancelAnimationFrame(frame);paint();
  if(!paused){last=performance.now();frame=requestAnimationFrame(loop)}
 }
 function restart(){
  cancelAnimationFrame(frame);clear();closest=Infinity;reaction=null;
  approach=null;speed=cruise;t=dist=accel=0;paused=done=false;result.hidden=true;
  pause.disabled=false;pause.textContent='Pause';pause.focus({preventScroll:true});box.dataset.state='running';
  last=performance.now();paint(true);frame=requestAnimationFrame(loop);
 }
 const ctl=new AbortController(),on=(target,event,fn)=>target.addEventListener(event,fn,{signal:ctl.signal});
 for(const b of buttons){
  on(b,'keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(!paused&&!done)held.set(e.code,b.dataset.pedal);controls()}});
  on(b,'contextmenu',e=>e.preventDefault());
  on(b,'pointerdown',e=>{
   if(done||paused||e.button!==0)return;
   b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.pedal);controls();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,e=>{held.delete(e.pointerId);controls()});
 }
 function key(e){
  const pedal={ArrowDown:'brake',KeyS:'brake',ArrowUp:'gas',KeyW:'gas',Space:'brake'}[e.code];
  if(e.code==='KeyR'&&e.type==='keydown'&&!e.repeat)restart();
  if(!pedal||e.metaKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();
  if(e.type==='keyup')held.delete(e.code);
  else if(!done&&!paused)held.set(e.code,pedal);
  controls();
 }
 on(box,'keydown',key);on(box,'keyup',key);
 on(pause,'click',toggle);on(q('.restart'),'click',restart);on(q('.result button'),'click',restart);
 on(window,'blur',clear);on(document,'visibilitychange',()=>{if(document.hidden&&!paused&&!done)toggle()});
 on(window,'resize',resize);
 on(box,'close',()=>{cancelAnimationFrame(frame);ctl.abort();engine?.dispose();clear();screen.width=1;screen.height=1;result.hidden=true});
 arrival=reduced?1:0;restart();resize();
 Promise.all([wood,sky,dash,mirror]).then(()=>{if(!ctl.signal.aborted&&(paused||done))paint(true)});
}
