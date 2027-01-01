// Draws the 3D guns as pixel art, after dotta-experiments: surfaces give a tone and a ramp instead of a colour,
// a second pass looks the colour up in seven tones and adds outlines, lit edges and the shadow on the wall.
import { model, RAMPS } from './models.js';

const W=360, H=640;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{ x=clamp(x); return x*x*(3-2*x); };
const tones=text=>text.split(' ').map(c=>'#'+c);
const ramps={
  gun:tones('0d0e13 181a20 25282f 363a42 4e535b 7b8188 c4c8c6'),
  rubber:tones('08090c 111216 1c1e23 2b2e34 40444b 5d626a 8d9299'),
  steel:tones('14171d 282d37 454d5a 6b7686 9ba8b6 d0d9e0 ffffff'),
  brass:tones('2e1812 5c3418 935f1c c48d2f e6ba52 f9e08c fffad8'),
  red:tones('2a070e 590f1b 971a26 d72f35 fa5a48 ffa57e ffeeda'),
  lamp:tones('2a2620 5b5340 978a60 d1c284 f3e7ad fff8dc ffffff'),
  bone:tones('2f2a2c 57504c 8a8274 b8b09b d9d2bb f0ebd8 ffffff'),
  wood:tones('1d0a0c 3a1512 5e2618 8a3e20 b35c2c d68a48 f6c98a'),
  sky:tones('0b1230 14305c 1d5f8f 2f9cc4 73d3e6 c4f5f5 ffffff'),
};

// --- poses. A pose turns the model (r: rows), moves it (t) and says how it falls on the screen.
export function project(pose,p) {
  const [x,y,z]=pose.r.map((row,i)=>row[0]*p[0]+row[1]*p[1]+row[2]*p[2]+pose.t[i]);
  return [pose.cx-pose.f*x/z,pose.cy+pose.f*y/z];
}

// Rotation by `angle` round `axis` through `pivot`, then a shift. Column-major.
function place([tx,ty,tz],axis=2,angle=0,pivot=[0,0,0]) {
  const c=Math.cos(angle), s=Math.sin(angle), m=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const a=(axis+1)%3, b=(axis+2)%3;
  m[a*4+a]=c; m[a*4+b]=s; m[b*4+a]=-s; m[b*4+b]=c;
  [tx,ty,tz].forEach((t,i)=>{ m[12+i]=t+pivot[i]-m[i]*pivot[0]-m[4+i]*pivot[1]-m[8+i]*pivot[2]; });
  return m;
}

// Which groups are seen, and where each one stands.
export function arrange(gun,kit,gap=0,{slide=0,turn=0,hammer=0,spent=[],mag=[0,0,0],swing=0,open=0,shells=0}={}) {
  return Object.entries(gun.groups).flatMap(([name,g])=>{
    if(g.kit==='spent') return spent.map(({at,axis,angle})=>({g,m:place(at,axis,angle)}));
    if(g.kit && (g.kit[0]==='!'?kit[g.kit.slice(1)]:!kit[g.kit])) return [];
    if(g.inside && gap<.02 && !open) return [];
    const k=ease(gap*1.4-g.late), t=g.apart.map(v=>v*k);
    if(name==='slide' || g.rides==='slide' || name==='handle') t[0]-=slide;
    if(name==='mag' || gun.loads===name) mag.forEach((v,i)=>{ t[i]+=v; });
    if(name==='cylinder' || g.rides==='cylinder') { t[1]-=.35*swing; t[2]+=swing; }
    if(open && gun.hinge.includes(name)) { if(name==='rounds') t[0]-=shells; return [{g,m:place(t,2,-open,[1.5,.4,0])}]; }
    if(name==='cylinder' || g.rides==='cylinder') return [{g,m:place(t,0,turn,[0,.62,0])}];
    if(name==='hammer') return [{g,m:place(t,2,hammer,[-1.6,.8,0])}];
    return [{g,m:place(t)}];
  });
}

// The corners of every visible group, for framing.
export const corners=list=>list.flatMap(({g,m})=>Array.from({length:8},(_,i)=>{
  const p=[0,1,2].map(k=>(i>>k&1?g.max:g.min)[k]);
  return [0,1,2].map(k=>m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k]);
}));

// --- shaders
const solidVert=`#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec3 normal; layout(location=2) in vec4 data;
uniform mat4 group; uniform mat3 turn; uniform vec3 shift; uniform vec4 lens; uniform vec2 size; uniform mat4 sun;
out vec3 P,N,V,O; flat out vec4 D; out vec3 S;
void main(){
  vec4 v=vec4(turn*(group*vec4(at,1.)).xyz+shift,1.);
  P=at; O=normal; N=turn*mat3(group)*normal; V=v.xyz; D=data;
  S=(sun*v).xyz*.5+.5;
  float w=-v.z;
  float a=lens.w-14.,b=lens.w+14.; // nearest and farthest depth
  gl_Position=vec4((lens.x*w+lens.z*v.x)/size.x*2.-w,w-(lens.y*w-lens.z*v.y)/size.y*2.,((a+b)*w-2.*a*b)/(b-a),w);
}`;
const solidFrag=`#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 P,N,V,O,S; flat in vec4 D;
uniform sampler2DShadow shade; uniform vec3 sweep; uniform float flash,lampOn,clock; uniform int skin; uniform vec4 lens;
layout(location=0) out vec4 A; layout(location=1) out vec4 B;
const vec3 L=vec3(-.3927,.7292,.5609);
float hash(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*4375.5);}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  #define C(a,b,c) hash(i+vec3(a,b,c))
  return mix(mix(mix(C(0,0,0),C(1,0,0),f.x),mix(C(0,1,0),C(1,1,0),f.x),f.y),
             mix(mix(C(0,0,1),C(1,0,1),f.x),mix(C(0,1,1),C(1,1,1),f.x),f.y),f.z)*2.-1.;
}
float comb(vec2 p,out vec2 cell){
  const vec2 s=vec2(1.,1.7320508); vec2 h=s*.5;
  vec2 a=mod(p,s)-h,b=mod(p-h,s)-h,v=dot(a,a)<dot(b,b)?a:b,q=abs(v);
  cell=p-v; return max(dot(q,s*.5),q.x)*2.;
}
// The moving skins. They change tone and ramp only, so that they stay as crisp as the rest.
// coat: the painted parts carry the whole pattern, the bare gun metal only its brightest lines. Ramps 10 and up are the skin's own.
void dress(bool coat,float light,inout float t,inout float ramp){
  vec2 q=abs(O.z)>.6?P.xy:abs(O.y)>.6?P.xz:P.zy;
  if(skin==1){ // lava between slabs of crust
    float w=(coat?.3:.09)*(1.+.3*sin(clock*1.7+P.x*.8));
    float r=abs(noise(P*1.5+vec3(-clock*.3,clock*.08,0.))+.45*noise(P*3.4+vec3(clock*.22,0.,clock*.15)));
    if(r<w){ ramp=10.; t=.2+.78*(1.-r/w)+.1*light; }
  } else if(skin==2){ // arcs that leap nine times a second
    float beat=floor(clock*9.),near=9.;
    for(int k=0;k<5;k++){
      float f=float(k),h=hash(vec3(f,floor(clock*2.6+f*.37),3.));
      if(h<(coat?.12:.5)) continue;
      float y=f*1.05-3.+h+.5*noise(vec3(P.x*1.3,beat*3.1,f*9.))+.2*noise(vec3(P.x*5.,beat*5.3,f*7.));
      near=min(near,abs(P.y-y));
    }
    float w=coat?.3:.12;
    if(near<w){ ramp=10.; t=near<.05?1.:.12+.62*(1.-near/w); }
  } else if(skin==3){ // clouds of stars
    float n=noise(P*.8+vec3(clock*.16,0.,clock*.1))+.5*noise(P*2.1-vec3(clock*.12,clock*.07,0.));
    if(coat){
      if(n>.12){ ramp=10.; t=light*.55+(n-.12)*.6; }
      else if(n<-.3){ ramp=11.; t=light*.55-(n+.3)*.6; }
      else t=light*.7;
    }
    vec2 cell=floor(q*2.6),c=fract(q*2.6)-.5;
    float h=hash(vec3(cell,7.)); c-=(vec2(h*7.,h*13.)-floor(vec2(h*7.,h*13.))-.5)*.5;
    float s=.24*max(0.,sin(clock*(1.4+h*2.)+h*40.)); c=abs(c);
    if(h>(coat?.45:.72)&&(min(c.x,c.y)<.05&&max(c.x,c.y)<s||c.x+c.y<s*.55)){ ramp=10.; t=1.; }
  } else if(skin==4){ // a rainbow that also turns with the angle
    float f=fract(P.x*.17+P.y*.1-clock*.16+.05*noise(P*1.2)+N.x*.12)*6.;
    if(coat||fract(f*.5)<.09){ float i=floor(f); ramp=i<.5?0.:9.+i; if(!coat) t=max(t,.6); }
  } else if(skin==5){ // falling signs
    vec2 g=q*vec2(2.5,2.),cell=floor(g),c=fract(g);
    float h=hash(vec3(cell.x,1.,4.)),fall=fract(cell.y*.12+clock*(.22+h*.3)+h*9.);
    vec2 bit=floor(c*vec2(4.,5.));
    float on=step(.45,hash(vec3(bit+cell*5.,floor(clock*3.+h*8.))));
    if(bit.x<3.&&bit.y<4.&&on>.5&&fall<(coat?.75:.16)){ ramp=10.; t=fall<.13?1.:.8-fall*.7; }
  } else if(skin==6){ // bubbles rise through slime
    if(coat) t=light+.16*noise(P*1.1+vec3(0.,-clock*.35,clock*.12));
    for(int k=0;k<2;k++){
      float f=float(k),size=1.5+f*.9,x=q.x*size+f*.4,col=floor(x),h=hash(vec3(col,f,2.));
      float y=q.y*size-clock*(.35+h*.5)-h*9.,row=floor(y),r=hash(vec3(col,row,f+5.));
      vec2 c=vec2(fract(x)-.5+.12*sin(clock*2.+r*20.),fract(y)-.5);
      float d=length(c),R=.12+r*.24;
      if(r<(coat?.25:.7)||d>R) continue;
      ramp=10.; t=d>R-.09?.8:length(c-vec2(-.35,.35)*R)<R*.3?1.:.25+light*.4;
    }
  }
}
void main(){
  int kind=int(D.x+.5);
  vec3 v=normalize(-V),n=normalize(N);
  if(dot(n,v)<0.) n=-n;
  if(kind==8){ float q=fract(P.y*.9+P.z*.8); if(q>.13&&(q<.2||q>.25)) discard; } // only the reflections of a pane
  float sh=0.;
  for(int i=0;i<4;i++) sh+=texture(shade,vec3(S.xy+(vec2(i&1,i>>1)-.5)/512.,S.z-.004));
  sh=smoothstep(.08,.92,sh*.25);
  float day=max(dot(n,L),0.)*mix(.22,1.,sh);
  float matte=day*.54+.23+n.y*.07+max(dot(n,v),0.)*.08;
  vec3 R=reflect(-v,n);
  float metal=(R.y*.2+.3+smoothstep(.5,.86,dot(R,L))*.42+smoothstep(.16,.05,abs(R.x+R.y*.35-.42))*.2+sin(R.x*7.+R.y*3.)*.07)*mix(.68,1.,sh)+day*.16;
  // The light that runs along the gun: a core with a tail and a thin glint ahead of it.
  float x=P.x+P.y*.55+P.z*.2-sweep.x,back=-x/sweep.y;
  float glow=(x>0.?smoothstep(.3,0.,x):smoothstep(1.,0.,back))*sweep.z;
  float core=smoothstep(.085,.05,abs(x+.04))*sweep.z,lead=smoothstep(.03,.015,abs(x-.3))*sweep.z;
  float run=glow*glow*.26*(metal*1.3+.15)+core*.38*(metal*.9+.35)+lead*.16;
  float t=matte;
  if(kind==1) t=metal+run;
  else if(kind==2){
    t=matte*.78+metal*.3+pow(glow,1.4)*.3+core*.34+lead*.16;
    float g=noise(P*vec3(1.3,3.4,2.)); t+=g>.4?.02:g<-.45?-.02:0.;
  } else if(kind==3){
    vec2 cell; float wall=comb(vec2(P.x-P.y*.3,P.y)*3.3,cell);
    if(abs(O.z)>.8){
      float level=max(floor((matte+D.z)*7.+hash(cell.xyx)*.9-.25),1.);
      t=(level-step(.84,wall)+.5)/7.-D.z;
    }
  } else if(kind==4){
    float a=abs(O.z)>.9?P.x*9.:atan(O.z,O.y)*4.138,b=(abs(O.z)>.9?P.y:P.x)*9.;
    t=metal+run-max(step(fract(a+b),.3),step(fract(a-b),.3))*.16;
  } else if(kind==5) t=day*.12+.06;
  else if(kind==6){
    float g=P.x*3.2-P.y*.9+noise(P*vec3(1.6,.7,1.))*1.3;
    t=matte*.85+metal*.22+(fract(g*1.7)<.28?-.13:0.)+(fract(g*.6+.3)<.2?.07:0.);
  } else if(kind==7){
    t=D.y>7.5?.32+smoothstep(.2,.9,dot(n,vec3(-.5,.6,.6)))*.5+smoothstep(.08,.03,abs(fract((V.x+V.y)*.7)-.5))*.25
      :mix(day*.3+.3,1.,lampOn);
  } else if(kind==8) t=.72;
  float ramp=D.y;
  if(skin>0&&D.y<1.5&&kind!=5) dress(D.y<.5,t,t,ramp);
  t+=D.z+flash*.6*smoothstep(-2.,4.,P.x)*(abs(n.x)*.3+max(n.y,0.)*.35+.12);
  float z=clamp((-V.z-lens.w+14.)/28.,0.,1.)*255.;
  A=vec4(clamp(t,0.,1.),(ramp+.5)/16.,D.w/255.,1.);
  B=vec4(n.xy*.5+.5,floor(z)/255.,fract(z));
}`;
const sunVert=`#version 300 es
layout(location=0) in vec3 at; uniform mat4 group; uniform mat3 turn; uniform vec3 shift; uniform mat4 sun;
void main(){ gl_Position=sun*vec4(turn*(group*vec4(at,1.)).xyz+shift,1.); }`;
const sunFrag=`#version 300 es
void main(){}`;
const fullVert=`#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`;
const inkFrag=`#version 300 es
precision highp float; precision highp int;
uniform sampler2D tone,form,ramps; uniform ivec2 area; uniform float grain,wall; uniform vec3 star;
out vec4 color;
const vec3 L=vec3(-.3927,.7292,.5609);
bool on(ivec2 p){ return p.x>=0&&p.y>=0&&p.x<area.x&&p.y<area.y; }
vec4 T(ivec2 p){ return on(p)?texelFetch(tone,p,0):vec4(0.); }
vec4 F(ivec2 p){ return on(p)?texelFetch(form,p,0):vec4(0.); }
vec3 normal(vec4 f){ vec2 n=f.xy*2.-1.; return vec3(n,sqrt(max(0.,1.-dot(n,n)))); }
float depth(vec4 f){ return (f.z*255.+f.w)/255.*28.; }
vec3 pick(float ramp,float tone){ return texelFetch(ramps,ivec2(int(tone),int(ramp*16.)),0).rgb; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  ivec2 way[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  vec4 here=T(p); color=vec4(0.);
  if(here.a>.5){
    vec4 f=F(p); vec3 n=normal(f); float z=depth(f),slope=(1.2+.7/max(n.z,.15))*grain,behind=0.,edge=0.;
    for(int i=0;i<4;i++){
      vec4 q=T(p+way[i]); if(q.a<.5) continue;
      vec4 g=F(p+way[i]); vec3 m=normal(g); float dz=z-depth(g);
      if(dz>slope*2.4||(abs(q.b-here.b)>.002&&dz>.2*grain)) behind=1.;
      if(dot(n,m)<.86&&abs(dz)<slope&&dot(n-m,L)>.05) edge=1.;
    }
    float t=here.r-behind*.3+edge*(1.-behind)*.13;
    color=vec4(pick(here.g,clamp(floor(t*7.),0.,6.)),1.);
  } else {
    for(int i=0;i<4;i++){ vec4 q=T(p+way[i]); if(q.a>.5) color=vec4(pick(q.g,7.),1.); }
    if(color.a<.5&&wall>0.){
      // Soft shadow of the outline on the wall behind.
      float s=0.;
      for(int j=-3;j<=3;j++) for(int i=-3;i<=3;i++) s+=T(p+ivec2(vec2(-9.,15.)*wall)+ivec2(vec2(i,j)*4.*wall)).a*(4.-abs(float(i)))*(4.-abs(float(j)));
      color=vec4(vec3(0.),floor(s/256.*.62*24.)/24.);
    }
  }
  vec2 d=abs(floor(gl_FragCoord.xy)-star.xy);
  if(star.z>.5&&((d.x<.5&&d.y<=star.z)||(d.y<.5&&d.x<=star.z)||d.x+d.y<star.z*.42))
    color=vec4(d.x+d.y<star.z*.7?vec3(1.):vec3(1.,.8,.45),1.);
}`;

const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let state=null, failed=false;
function boot() {
  const canvas=document.createElement('canvas');
  canvas.width=W; canvas.height=H;
  const gl=canvas.getContext('webgl2',{antialias:false,depth:false,alpha:true});
  if(!gl) throw new Error('WebGL2 is missing');
  function program(vert,frag) {
    const p=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]) {
      const s=gl.createShader(type);
      gl.shaderSource(s,code); gl.compileShader(s); gl.attachShader(p,s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
      const {name}=gl.getActiveUniform(p,i);
      u[name]=gl.getUniformLocation(p,name);
    }
    return {p,u};
  }
  function image(format,w,h) {
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
    for(const k of ['MIN_FILTER','MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl.NEAREST);
    for(const k of ['WRAP_S','WRAP_T']) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(...parts) {
    const f=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    for(const [at,t] of parts) gl.framebufferTexture2D(gl.FRAMEBUFFER,at,gl.TEXTURE_2D,t,0);
    return f;
  }
  const shade=image(gl.DEPTH_COMPONENT24,512,512);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  for(const k of ['MIN_FILTER','MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl.LINEAR);
  const sun=target([gl.DEPTH_ATTACHMENT,shade]);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const tone=image(gl.RGBA8,W,H), form=image(gl.RGBA8,W,H);
  const solid=target([gl.COLOR_ATTACHMENT0,tone],[gl.COLOR_ATTACHMENT1,form],[gl.DEPTH_ATTACHMENT,image(gl.DEPTH_COMPONENT24,W,H)]);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  return {canvas,gl,shade,sun,tone,form,solid,ramps:image(gl.RGBA8,8,16),paint:null,guns:[],empty:gl.createVertexArray(),
    solidP:program(solidVert,solidFrag),sunP:program(sunVert,sunFrag),inkP:program(fullVert,inkFrag)};
}

function upload(s,index) {
  const {gl}=s, vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,model(index).vertices,gl.STATIC_DRAW);
  [[0,3,0],[1,3,12],[2,4,24]].forEach(([i,n,at])=>{ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,at); });
  return vao;
}
function dye(s,paint) {
  const {gl}=s, data=new Uint8Array(8*16*4);
  [...RAMPS,...(paint.more ?? [])].forEach((name,j)=>{
    const list=name==='paint'?paint:ramps[name] ?? name;
    for(let i=0;i<8;i++) {
      const n=parseInt(list[i%7].slice(1),16), k=i<7?1:.6;
      data.set([(n>>16)*k,(n>>8&255)*k,(n&255)*k,255],(j*8+i)*4);
    }
  });
  gl.bindTexture(gl.TEXTURE_2D,s.ramps);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,8,16,gl.RGBA,gl.UNSIGNED_BYTE,data);
  s.paint=paint;
}
// From the space of the camera to the light, over a ball round `c`.
function sunlight(c,radius) {
  const f=[-.3927,.7292,.5609], l=Math.hypot(f[0],f[2]), r=[f[2]/l,0,-f[0]/l];
  const u=[f[1]*r[2],f[2]*r[0]-f[0]*r[2],-f[1]*r[0]];
  const m=new Float32Array(16);
  [r,u,f.map(v=>-v)].forEach((a,i)=>{
    for(let k=0;k<3;k++) m[k*4+i]=a[k]/radius;
    m[12+i]=-(a[0]*c[0]+a[1]*c[1]+a[2]*c[2])/radius;
  });
  m[15]=1;
  return m;
}

// Draws one gun over `ctx`. pose.mid: what the camera looks at in its own space; pose.radius: how far the gun reaches from there.
export function draw(ctx,index,parts,pose,paint,{pixel=1,sweep=[-99,1,0],flash=0,lamp=0,wall=0,star=[0,0,0]}={}) {
  if(failed) return false;
  try {
    // A phone may take the graphics context away while the game sleeps: start again with a new one.
    if(state?.gl.isContextLost()) state=null;
    state??=boot();
  } catch(error) {
    failed=true;
    console.error(error);
    return false;
  }
  const s=state, {gl}=s;
  const w=Math.ceil(W/pixel), h=Math.ceil(H/pixel);
  s.guns[index]??=upload(s,index);
  if(s.paint!==paint) dye(s,paint);
  const sun=sunlight(pose.mid,pose.radius);
  const turn=new Float32Array(9);
  pose.r.forEach((row,i)=>row.forEach((v,k)=>{ turn[k*3+i]=v; }));

  function solids({p,u}) {
    gl.useProgram(p);
    gl.uniformMatrix3fv(u.turn,false,turn);
    gl.uniform3fv(u.shift,pose.t);
    gl.uniformMatrix4fv(u.sun,false,sun);
    gl.bindVertexArray(s.guns[index]);
    return ()=>{
      for(const {g,m} of parts) {
        gl.uniformMatrix4fv(u.group,false,m);
        gl.drawArrays(gl.TRIANGLES,g.first,g.count);
      }
    };
  }
  gl.enable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.sun);
  gl.viewport(0,0,512,512);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  solids(s.sunP)();

  gl.bindFramebuffer(gl.FRAMEBUFFER,s.solid);
  gl.viewport(0,0,w,h);
  gl.clearColor(0,0,0,0);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const go=solids(s.solidP), {u}=s.solidP, far=-pose.mid[2];
  gl.uniform4f(u.lens,pose.cx/pixel,pose.cy/pixel,pose.f/pixel,far);
  gl.uniform2f(u.size,w,h);
  gl.uniform3fv(u.sweep,sweep);
  gl.uniform1f(u.flash,flash);
  gl.uniform1f(u.lampOn,lamp);
  gl.uniform1i(u.skin,paint.skin ?? 0);
  gl.uniform1f(u.clock,calm?.matches?3:performance.now()/1000);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,s.shade);
  gl.uniform1i(u.shade,0);
  go();

  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,w,h);
  gl.disable(gl.DEPTH_TEST);
  const ink=s.inkP;
  gl.useProgram(ink.p);
  gl.bindVertexArray(s.empty);
  [['tone',s.tone],['form',s.form],['ramps',s.ramps]].forEach(([name,t],i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.uniform1i(ink.u[name],i);
  });
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform2i(ink.u.area,w,h);
  gl.uniform1f(ink.u.grain,far/pose.f*pixel);
  gl.uniform1f(ink.u.wall,wall/pixel);
  gl.uniform3f(ink.u.star,Math.round(star[0]/pixel),h-1-Math.round(star[1]/pixel),Math.round(star[2]/pixel));
  gl.drawArrays(gl.TRIANGLES,0,3);

  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(s.canvas,0,H-h,w,h,0,0,w*pixel,h*pixel);
  return true;
}
