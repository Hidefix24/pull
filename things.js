// The harder things to shoot at, as small solid models: x to the right, y up, z towards the player, in canvas pixels.
import { slab, box, disc, loft, move, normals, ring, turned } from './mesh.js';

const tones=text=>text.split(' ').map(c=>'#'+c);
const hex=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
const glass=tones('0d2b22 14463a 1b6650 2a8a62 45b57c 8be0a4 e6ffe4'), paper=tones('5a4632 8a6d4a b59468 d9bd8a efdcae fff1cf ffffff');
const tin=tones('232a36 3c4757 5b6a7d 8494a6 aebccb d9e3ec ffffff'), red=tones('3d0f1c 6b1a26 9c2830 cf3c3a ee6350 ff9d7c ffe0c8');
const iron=tones('0f1118 1d212c 2c3241 414a5d 616d84 97a5bb e4edf7'), brass=tones('452019 6e3a16 a5630f d9951f ffc644 ffe08a fff6cf');
const clay=tones('43180f 6e2b1c 97402a bd5a3a d97d56 eda481 ffd9c0'), enamel=tones('0e1838 182a5c 234288 3563b4 5a8dd6 93bdf0 e2f1ff'), white=tones('4b5668 76839a a3b0c2 c6d0dc dfe6ee f1f5f9 ffffff');
const green=tones('0d1b1e 1a3134 294a4b 3d6863 5f8d82 93baa9 dcefe2'), rock=tones('17121a 2a2029 41323a 5c4a4e 7d6a68 a8938b dfcdbd'), lava=tones('7a1f12 b8321a e8551f ff7f2e ffab45 ffd672 fff4c0');
const shell=tones('6b4638 a37a5c cda67c ebcfa2 f8e7c4 fff6e2 ffffff'), crust=tones('4a240f 7a4019 a9642a cf8b41 e8b061 f7d291 fff0c8'), cream=tones('7d6a72 b09ba0 d8c6c2 f0e3d6 fbf4e8 ffffff ffffff');
const rind=tones('16300f 2b5519 467e26 67a836 8fcc52 bfe888 efffd0'), stripe=tones('06130c 0b2415 12381f 1a4e2c 28693d 4f9462 a8d8b0');
const yellow=tones('5e3208 9c5c0a d18d10 f5bb1c ffd83d ffec85 fffbd8'), orange=tones('5a1a0a 97300c cf4e12 f4731e ff9640 ffbf7d ffe8c8'), pink=tones('5a1730 8f2a4a c2456a e56a88 f790a4 ffb9c4 ffe6e8'), jet=tones('08070b 08070b 0d0c12 17151d 24212b 433d50 ffffff');
const bronze=tones('2e1410 54281a 7d4422 a9652f cf8d48 edba7a ffeccb'), purple=tones('1f1038 371c5e 552e8c 7a48bb 9f70da c6a4f0 f0e2ff');
const palettes=[glass,paper,tin,red,iron,brass,clay,enamel,white,green,rock,lava,shell,crust,cream,rind,stripe,yellow,orange,pink,jet,bronze,purple];

// Turned round the upright axis: the lathe of mesh.js works along x.
const upright=(profile,n)=>{ const tris=turned(profile,0,{n}); return {tris:tris.map(([x,y,z])=>[-y,x,z]),bend:normals(tris).map(([x,y,z])=>[-y,x,z])}; };
const solid=tris=>({tris,bend:normals(tris)});
// Out of parts, each with its colours or how to find them, and its sharpest smooth edge.
const built=(...parts)=>{
  const of=parts.flatMap(([tris,color])=>Array(tris.length/3).fill(color));
  return {closed:true,tris:parts.flatMap(p=>p[0]),bend:parts.flatMap(([tris,,crease])=>normals(tris,crease)),ink:(x,y,z,i)=>typeof of[i/3]==='function'?of[i/3](x,y,z):of[i/3]};
};
const tilt=(tris,angle,i=0,j=1)=>tris.map(p=>{ const q=[...p], c=Math.cos(angle), s=Math.sin(angle); q[i]=p[i]*c-p[j]*s; q[j]=p[i]*s+p[j]*c; return q; });
// The other way round, so that its light falls on the outside like on a slab.
const lathe=(profile,n)=>upright(profile,n).tris.reverse();
const ball=(x,y,z,rx,ry=rx,rz=rx,n=12,k=8)=>move(lathe(Array.from({length:k+1},(_,i)=>[-Math.cos(i*Math.PI/k),Math.sin(i*Math.PI/k)]),n).map(p=>[p[0]*rx,p[1]*ry,p[2]*rz]),x,y,z);
// ink: the colours at a place of the surface. hurt: what a hit leaves behind there. closed: only the faces turned to us are drawn; glass is wound inside out, so that we see its far side and what it holds.
// stage: 1 once it was hit.
const makers=[null,
  // A message in a bottle; it flies off at the first hit.
  stage=>{
    const glassy=upright([[-22,0],[-22,9.6],[-20.5,11],[3,11],[8,8.6],[11,4.8],[16,4.4],[16.4,5.8],[19,5.8]],16).tris;
    return {...built([glassy,glass],
      [lathe([[15,0],[15,4],[19,4.2],[25,5.2],[25,0]],12),crust],
      ...stage?[]:[[tilt(lathe([[-14,0],[-14,6.4],[14,6.4],[14,0]],12),.14).map(([x,y,z])=>[x,y-7,z]),(x,y)=>Math.abs(y+7)<2.6?red:paper]]),hurt:[230,255,228],ramp:glass};
  },
  // Sardines packed in oil, their tails out, under a lid rolled back.
  stage=>{
    const curl=[1,-1].flatMap(k=>{ const line=Array.from({length:19},(_,i)=>{ const a=3.5-i*.52, r=8.4-i*.3+k*.7; return [-14.5+r*Math.cos(a),6.6+r*Math.sin(a)]; }); line.unshift([-23+k*.7,-2]); return k>0?line:line.reverse(); });
    return {...built(
      [tilt(slab([[-24,-14,6],[24,-14,6],[24,14,6],[-24,14,6]],1,13,{b:1}),Math.PI/2,1,2),(x,y,z)=>y<-12.5?Math.hypot(x/13,z/6)<1 || x<-9 && x>-19 && Math.abs(z)<(-9-x)*.8?enamel:tin:
        y>-1.5?Math.abs(x)>22 || Math.abs(z)>12?tin:brass:y<-3 && y>-11?enamel:tin],
      ...[-9,-3,3,9].flatMap((z,i)=>{
        const k=i%2?-1:1, fin=[[-13,0],[-20,8],[-23,8],[-20.5,1.5],[-23,-1.5],[-19,-2]].map(([x,y])=>[x*k,y+1]);
        return [[ball(2*k,0,z,18,5,2.9,8,8),(x,y,q)=>Math.hypot(x*k-14.5,Math.abs(q-z)-1.7)<1.5?jet:Math.abs(x*k-10)<.7 || Math.abs(q-z)<.9?enamel:white],[slab(fin,z-.9,z+.9,{b:0}),tin]];
      }),
      ...stage?[]:[[slab(curl,-12,12,{b:0}),tin]]),hurt:[20,14,22],ramp:tin};
  },
  ()=>({...solid(box(-21,21,-9,9,-10,10,1)),
    ink:(x,y,z)=>Math.abs(y)>8.5 && [-12,0,12].some(k=>Math.hypot(x-k,z)<4)?rock:clay, hurt:[67,24,15], ramp:clay}),
  ()=>({...solid([...upright([[-14,0],[-14,9],[-12,13],[-5,16],[5,16],[6,17.4],[8,17.4],[11,13],[13,7],[13.6,2],[15.5,2],[16,3.6],[19,3.6],[19.6,0]],18).tris,
      ...box(-22,-14,0,3.4,-4,4,.6),...box(14,22,0,3.4,-4,4,.6)]),
    ink:(x,y)=>y>13.4?brass:y>5.4 && y<8.2?iron:enamel, hurt:[14,24,56], ramp:enamel}),
  ()=>({...solid([...upright([[-22,0],[-22,8.4],[-20.5,9.4],[8,9.4],[12,7],[14,3.4],[18,3.4],[18,0]],16).tris,
      ...box(-4,9,17.6,19.6,-1.6,1.6,.3),...box(-4,7,21.4,23,-1.6,1.6,.3),...box(-4,-2,19,22,-1.6,1.6,.3),
      ...box(10,12.4,-9,19,-1.3,1.3,.3)]),
    ink:(x,y,z)=>x>9.6 || y>14.2 || y<-19.5?iron:y>-10 && y<3 && z>0?y<-7 || y>0?brass:paper:red, hurt:[20,14,22], ramp:red}),
  ()=>({...solid([...box(-12,12,-23,23,-9.5,9.5,1.4),...box(7,9.4,-8,4,9,11.6,.4),...box(7,9.4,11,18,9,11.6,.4)]),
    ink:(x,y,z)=>z>9.9?iron:z>8 && Math.abs(y-7.6)<.9?iron:z>9 && Math.hypot(x+6,y-15)<2.4?red:z>9 && Math.hypot(x+1,y-12)<2?brass:white, hurt:[60,70,88], ramp:white}),
  ()=>({...solid([...box(-17.4,17.4,-16,16,-13,13,1.4),...disc(-3,2,6,12.6,15.4,{b:.6,n:14}),...box(7,9.6,-6,7,12.6,15.4,.4)]),
    ink:(x,y,z)=>z>13.2?Math.hypot(x+3,y-2)<2.2?iron:brass:z>12 && Math.max(Math.abs(x)-1.5,Math.abs(y))>12.4 && Math.max(Math.abs(x)-1.5,Math.abs(y))<14?iron:green, hurt:[147,186,169], ramp:green}),
  ()=>({...solid([
      ...slab([[-24,9],[-13,3],[-7,1],[-5,-6],[-13,-10],[-13,-14],[13,-14],[13,-10],[5,-6],[7,1],[16,3],[16,12],[-12,12],[-13,10]],-6.5,6.5,{b:1.2}),
      ...box(-11,15,11.6,13,-6,6,.4)]),
    ink:(x,y)=>iron, hurt:[151,165,187], ramp:iron}),
  // A ball with dents and bumps; where it has cracked it still glows.
  ()=>({...solid(upright(Array.from({length:13},(_,i)=>[-21.4*Math.cos(i*Math.PI/12),i%12?21.4*Math.sin(i*Math.PI/12):0]),20).tris.map(p=>{
      const k=1+.11*Math.sin(p[0]*.21+1)*Math.cos(p[1]*.19)+.08*Math.sin(p[2]*.27+p[1]*.13+2);
      return p.map((v,i)=>v*k*[1.08,.94,1][i]);
    })),
    ink:(x,y,z)=>Math.abs(Math.sin(x*.17+1.3*Math.sin(y*.13))+Math.sin(z*.2+y*.11))<.13?lava:rock, hurt:[255,171,69], ramp:rock}),
  // A giant egg.
  ()=>({...built([lathe(Array.from({length:13},(_,i)=>{ const a=i*Math.PI/12, c=Math.cos(a); return [-1-24*c,i%12?18*Math.sin(a)*(1+.2*c):0]; }),18),
      (x,y,z)=>[[9,8,13],[-13,4,9],[-4,-12,16],[14,-7,-9],[-8,12,-9],[3,-2,-18],[-15,-9,-8],[12,-14,9],[2,17,6]].some(([a,b,c],i)=>Math.hypot(x-a,y-b,z-c)<2.8+i%3)?crust:shell]),
    hurt:[92,48,34],ramp:shell}),
  // A cream pie, ready to be thrown.
  ()=>({...built([lathe([[-15,0],[-15,15],[-5,21],[-5,0]],20),tin],
      [lathe([[-6,0],[-6,20],[-5,23.4],[-2,24.8],[1,23.4],[2,19],[2,0]],20).map(([x,y,z])=>{ const k=Math.hypot(x,z)>20?1+.05*Math.cos(10*Math.atan2(z,x)):1; return [x*k,y,z*k]; }),crust],
      ...[0,1,2,3,4,5,6].map(i=>{
        const k=i?1:1.35, a=i*Math.PI/3;
        return [move(lathe([[0,0],[0,7],[2.5,7.6],[4,5.6],[5.4,5.8],[7.4,3.6],[12,0]],8).map(p=>p.map(v=>v*k)),i?13*Math.cos(a):0,1,i?13*Math.sin(a):0),cream];
      }),
      [ball(0,18,0,5.4),red],[tilt(box(-.8,.8,0,7,-.8,.8,.1),-.5).map(([x,y,z])=>[x,y+21.5,z]),rind]),
    hurt:[196,40,70],ramp:cream}),
  // A watermelon in evening dress.
  stage=>({...built([ball(0,-2,0,15.5,22,15.5,18,12),(x,y,z)=>!stage && Math.abs(y-5)<1.6?jet:Math.sin(7*Math.atan2(x,z)+1.1*Math.sin(y*.55))>.25?stripe:rind],
      [tilt(box(-1.6,1.6,0,7,-1.6,1.6,.3),.3).map(([x,y,z])=>[x,y+18,z]),crust],
      ...stage?[]:[...[0,Math.PI].map(a=>[move(tilt(tilt(slab([[1,3],[18.5,9.5],[20,0],[18.5,-9.5],[1,-3]],-3,3,{b:1}),.35,2,0),a),0,4,18),red]),[box(-3.6,3.6,0,8,14,23,1),red]]),
    hurt:[240,52,74],ramp:rind}),
  // A rubber duck.
  ()=>({...built([loft([[[-26,8],[-25,6],1.5],[[-20,3],[-21,-7],7],[[-10,0],[-12,-16],13],[[3,1],[3,-18],14],[[13,-2],[13,-15],10],[[18,-6],[18,-10],3]],{n:14,e:1,steps:2}),yellow],
      [ball(8,9,0,11.5),yellow],
      [ball(19,7.6,0,8,2.4,7,10,6),orange],[ball(17.5,3.9,0,7,2,5.6,10,6),orange],
      ...[-1,1].flatMap(k=>[[ball(-5,-6,13*k,9,5.5,3,10,6),brass],[ball(13,13,8.2*k,3.4,3.4,3.4,8,5),white],[ball(14.2,13,9.8*k,2.3,2.3,2.3,8,5),jet]])),
    hurt:[122,62,10],ramp:yellow}),
  // Giant dentures, ajar.
  ()=>{
    const bow=(rx,rz,from,way)=>Array.from({length:11},(_,i)=>{ const a=(way>0?i:10-i)*Math.PI/10; return [rx*Math.cos(a),from+rz*Math.sin(a)]; });
    const gum=tilt(slab([[20,-16],...bow(20,17,3,1),[-20,-16],[-10,-16],...bow(10,8,3,-1),[10,-16]],3.5,12,{b:2}),Math.PI/2,1,2);
    const teeth=[...Array.from({length:8},(_,i)=>{ const a=(i+.5)*Math.PI/8; return [16.5*Math.cos(a),3+14.5*Math.sin(a),a]; }),...[-3,-10].flatMap(z=>[[16.5,z,0],[-16.5,z,Math.PI]])]
      .flatMap(([x,z,a])=>move(tilt(box(-2.5,2.5,-6,1,-2.7,2.7,.9),a-Math.PI/2,2,0),x,0,z));
    const half=(tris,a)=>move(tilt(move(tris,0,0,16),a,1,2),0,0,-16).map(p=>p.map(v=>v*.96));
    return {...built(...[0,Math.PI].flatMap(a=>[gum,teeth].map((t,i)=>[half(tilt(t,a),a?-.3:.3),i?white:pink]))),hurt:[90,23,48],ramp:pink};
  },
  // A mirror ball on its ring.
  ()=>({...built([lathe(Array.from({length:11},(_,i)=>[-3-21*Math.cos(i*Math.PI/10),i%10?21*Math.sin(i*Math.PI/10):0]),18),(x,y,z)=>{
        const a=(Math.atan2(z,x)/Math.PI+1)*9, b=Math.atan2(y+3,Math.hypot(x,z))/Math.PI*10+5, i=Math.floor(a), j=Math.floor(b);
        return Math.min(a-i,i+1-a)*Math.hypot(x,z)*.35<.5 || Math.min(b-j,j+1-b)*6.6<.5?iron:[tin,white,enamel,tin,pink,white,tin][(i*3+j*5)%7];
      },0],
      [lathe([[16,0],[16,5.5],[20,5.5],[20,0]],12),brass],
      [slab(ring(0,23.5,4.6,12),-1.4,1.4,{b:.4,holes:[ring(0,23.5,2.4,12)]}),brass]),
    hurt:[15,17,24],ramp:tin}),
  // A garden gnome who has seen better days.
  ()=>({...built([lathe([[-24,0],[-24,11],[-21,12.5],[-8,11.5],[-2,8],[-2,0]],14),(x,y,z)=>y<-20.5?jet:Math.abs(y+13)<1.7?Math.abs(x)<3 && z>0?brass:jet:enamel],
      [ball(0,2,0,8.6),shell],[ball(0,-4,4.4,7.8,9,6),white],[ball(0,2.4,8.6,2.6),pink],
      ...[-1,1].flatMap(k=>[[ball(3.4*k,5,7.2,1.4,1.8,1.4,6,4),jet],[ball(12*k,-9,3,4,7,4,8,6),enamel],[ball(12.5*k,-15.5,4.5,3.2,3.2,3.2,8,6),shell]]),
      [lathe([[6,0],[5,10.4],[8,9.6],[16,5.4],[26,0]],14),red]),hurt:[60,22,20],ramp:red}),
  // A toaster with wings.
  ()=>({...built([box(-18,18,-13,9,-10,10,3.4),(x,y,z)=>y<-10?jet:z>9 && Math.hypot(x,y+2)<4?red:tin],
      ...[-4,4].map(z=>[box(-12,12,6,19,z-2,z+2,1),(x,y,q)=>Math.abs(x)>10 || y>17?crust:shell]),
      [box(17,22,-3,0,-3,3,.8),jet],
      ...[0,Math.PI].map(a=>[tilt(slab([[15,-3],[28,2],[28,12],[24,10],[22,15],[18,11],[15,6]],-1.5,1.5,{b:.6}),a,2,0),white])),hurt:[20,14,22],ramp:tin}),
  // A toilet, its lid up.
  ()=>({...built([lathe([[-23,0],[-23,10],[-20,10],[-14,6.5],[-8,8],[-1,15],[1,15.6],[1,0]],16).map(([x,y,z])=>[x,y,z+3]),(x,y,z)=>y>.6 && Math.hypot(x,z-3)<10?enamel:white],
      [slab([...ring(0,0,16.4,16)],0,2.4,{b:.6,holes:[ring(0,0,10.6,16)]}).map(([x,y,z])=>[x,z+1,-y+3]),crust],
      [slab(ring(0,16,11.5,14),-10,-7.6,{b:.6}),crust],
      [box(-13,13,3,24,-20,-11,1.6),white],[box(6,11,18,20,-11,-9.4,.4),brass]),hurt:[60,70,88],ramp:white}),
  // An inflatable cow.
  ()=>({...built([ball(-4,0,0,18,12,11.5,14,10),(x,y,z)=>[[-14,6,7],[-2,-3,11],[2,9,-6],[-12,-4,-9],[-20,2,0]].some(([a,b,c])=>Math.hypot(x-a,y-b,z-c)<6.4)?jet:white],
      [ball(16,9,0,8,7.4,7.4),(x,y,z)=>z>2 && y>8?jet:white],[ball(22.5,6,0,4.6,4.8,6,10,6),pink],
      ...[-1,1].flatMap(k=>[[ball(12,15.5,6.4*k,2,2.4,4.6,8,5),jet],[ball(21.2,12,4*k,1.7,2.2,1.7,6,4),jet],[ball(14.4,18.4,3*k,1.4,3.6,1.4,6,4),crust],
        ...[-14,7].map(x=>[ball(x,-13,6*k,3.6,8,3.6,8,6),(a,b)=>b<-17.5?jet:white])]),
      [ball(-4,-12,0,5,3.4,4.4,8,5),pink],[tilt(box(-1,1,-10,2,-1,1,.3),-.5).map(([x,y,z])=>[x-22,y+2,z]),jet]),hurt:[90,96,110],ramp:white}),
  // A pickle in shining armour.
  ()=>({...built([ball(0,-3,0,10.6,23,10.6,16,12),(x,y,z)=>Math.sin(y*1.1)*Math.sin(5*Math.atan2(x,z))>.55?rind:stripe],
      [lathe([[-12,0],[-12,12.6],[-10,13.6],[-1,14],[1,12],[1,0]],16),(x,y,z)=>Math.abs(x)<1.2 || y<-9.8?brass:tin],
      [lathe([[5,0],[5,12.4],[7,13],[14,12.4],[20,8],[23,0]],16),(x,y,z)=>z>4 && y>9 && y<12?jet:z>0 && Math.abs(x)<1 || y<7?brass:tin],
      ...[-1,1].map(k=>[ball(13.5*k,-2,0,5,4.4,5,10,6),tin]),
      [ball(0,24,-2,2.2,4,5,8,6),red]),hurt:[20,14,22],ramp:rind}),
  // A piñata in the shape of a donkey.
  ()=>{ const paperish=(x,y)=>[pink,yellow,enamel,orange,rind][Math.floor((y+40)/3.2)%5];
    return {...built([box(-18,10,-7,8,-7.5,7.5,2),paperish],[tilt(box(-4.5,4.5,0,17,-5,5,1.4),-.5).map(([x,y,z])=>[x+7,y+3,z]),paperish],[box(9,25,12,21,-5,5,1.6),(x,y)=>x>21?white:paperish(x,y)],
      ...[-1,1].flatMap(k=>[[box(11,14,20,28,3.4*k-1.4,3.4*k+1.4,.5),pink],[ball(17.5,18,5*k,1.6,1.8,1,6,4),jet],...[-14,6].map(x=>[box(x-3,x+3,-21,-5,5*k-2.6,5*k+2.6,.6),paperish])]),
      [box(-22,-17,-4,6,-1.6,1.6,.5),yellow]),hurt:[74,20,60],ramp:pink}; },
  // A grand piano.
  ()=>{ const lying=tris=>tilt(tris,Math.PI/2,1,2), wing=[[-20,-13],[20,-13],[20,0],[13,5],[7,17],[-6,22],[-20,19]];
    return {...built([lying(slab(wing,-3,5,{b:.8})),(x,y,z)=>y>2.6 && Math.abs(x)<18 && z>-8?brass:iron],
      [box(-18,18,-3,1.4,-20,-12.4,.3),(x,y,z)=>y>1 && z>-16.6 && Math.abs((x+18)%5.2-2.6)<1.1 && x<17.5?jet:white],
      [tilt(slab(wing.map(([x,y])=>[x,y+4]),0,1.8,{b:.4}),Math.PI/2-.75,1,2).map(([x,y,z])=>[x,y+7,z-5]),iron],
      ...[[-16,-9],[16,-9],[-6,16]].map(([x,z])=>[lathe([[-20,0],[-20,1.6],[-17,1.6],[-3,3],[-3,0]],8).map(([a,b,c])=>[a+x,b,c+z]),(a,b)=>b<-17?brass:iron])),hurt:[151,165,187],ramp:iron}; },
  // A washing machine, socks and all.
  ()=>({...built([box(-17,17,-22,22,-13,13,2),(x,y,z)=>z>12.6 && y>13?x<-4?enamel:x>9 && Math.hypot(x-12,y-17.4)<2.6?red:x>2 && Math.hypot(x-5,y-17.4)<2.6?iron:white:y<-19?iron:white],
      [slab(ring(0,-3,13,18),12.4,15.6,{b:.8,holes:[ring(0,-3,9.4,18)]}),tin],
      [disc(0,-3,9.8,11,13.6,{b:.3,n:16}),(x,y)=>y+3<2*Math.sin(x*.6)?Math.hypot(x-3,y+7)<2.8?pink:Math.hypot(x+4,y+6)<2.6?yellow:enamel:jet]),hurt:[60,70,88],ramp:white}),
  // A jukebox.
  ()=>{ const arch=(r,low)=>[[r,low],...Array.from({length:11},(_,i)=>[r*Math.cos(i*Math.PI/10),6+r*Math.sin(i*Math.PI/10)]),[-r,low]];
    return {...built([slab(arch(17.6,-23),-10,9,{b:1.2}),(x,y)=>y<-19?jet:crust],
      [slab(arch(16.4,-19),8,11.4,{b:.8,holes:[arch(12.4,-6)]}),(x,y)=>{ const r=y>6?Math.hypot(x,y-6):Math.abs(x); return y<-7 && r<12?Math.floor(x+30)%4<2?red:brass:r>15?orange:r>13.4?yellow:pink; }],
      [disc(0,6,9.4,8,10.6,{b:.4,n:16}),(x,y)=>{ const r=Math.hypot(x,y-6); return r<2.6?red:r<3.6?white:jet; }],
      [box(-11,11,-5.6,-3.4,8,12,.4),white]),hurt:[74,20,20],ramp:orange}; },
  // A one-armed bandit.
  ()=>({...built([box(-15,15,-23,17,-10,10,2),(x,y,z)=>{
        if(z<9.6) return y<-19?jet:red;
        if(y>-3 && y<11 && Math.abs(x)<12) { const k=Math.floor((x+12)/8), a=x+12-8*k-4, b=y-4; return Math.abs(a)>3.2 || Math.abs(b)>6?jet:k===1?Math.hypot(a,b)<2.4?rind:white:Math.abs(b-2.4)<1 || Math.abs(a+b*.4+.4)<.9 && b<3?red:white; }
        return y<-9 && y>-15 && Math.abs(x)<9?jet:y>12.5 || Math.abs(y+6)<1?yellow:red; }],
      [lathe([[16,0],[16,9],[19,8.6],[24,4],[25,0]],12),yellow],
      [box(14,19,-4,-1,-2,2,.6),tin],[box(18,20.4,-4,13,-1.2,1.2,.4),tin],[ball(19.2,15,0,3.6),red],
      [box(-10,10,-19,-16,8,15,.8),brass]),hurt:[61,15,28],ramp:red}),
  // A church bell.
  ()=>({...built([lathe([[-19,0],[-19,21],[-16.6,21.6],[-13,17.6],[-4,14.2],[7,12.6],[12.6,9.6],[15,4],[15,0]],20),(x,y)=>Math.abs(y+14.4)<1 || Math.abs(y-6)<1?crust:Math.hypot(x,0)<4 && y>-10 && y<-2?bronze:brass],
      [ball(0,-20.5,0,5,4.6,5),iron],[slab(ring(0,19,6,12),-2,2,{b:.6,holes:[ring(0,19,3,12)]}),brass]),hurt:[69,32,25],ramp:brass}),
  // A bronze chicken, very sure of itself.
  ()=>({...built([ball(-2,-3,0,16,12.6,11.6,14,10),bronze],[tilt(ball(0,0,0,6.4,13,6.4,10,8),-.35).map(([x,y,z])=>[x+10,y+7,z]),bronze],[ball(14,17,0,7),bronze],
      [slab([[20,19],[28,16],[20,13.6]],-2.4,2.4,{b:.6}),yellow],[slab([[7,21],[8,28],[11.4,25],[14,29],[16.4,25],[20,27],[19,21]],-1.6,1.6,{b:.4}),red],[ball(20,11.5,0,2.2,3.6,2,8,5),red],
      ...[-1,1].flatMap(k=>[[ball(16.6,18.6,5.6*k,1.7,1.9,1.4,6,4),jet],[ball(-3,-3,11*k,10,7,2.6,10,6),crust],[box(-1,1,-21,-13,5*k-1,5*k+1,.3),yellow],[box(-2,6,-23,-20.6,5*k-2.6,5*k+2.6,.5),yellow]]),
      [slab([[-12,1],[-22,18],[-26,15],[-25,10],[-28,7],[-24,3],[-26,-1],[-14,-6]],-2.6,2.6,{b:.8}),brass]),hurt:[46,20,16],ramp:bronze}),
  // A satellite, a long way from home.
  ()=>({...built([box(-7,7,-10,10,-7,7,1),(x,y,z)=>Math.abs(y)>8.6?tin:Math.abs(y-1)<.8 || Math.abs(x-1)<.7?crust:yellow],
      ...[-1,1].map(k=>[box(k>0?9:-28,k>0?28:-9,-7.4,7.4,-1,1,.3),(x,y,z)=>Math.abs((Math.abs(x)-9)%4.8)<.8 || Math.abs(y)<.6 || Math.abs(y)>6.6?white:enamel]),
      [box(-10,10,-1,1,-1.4,1.4,.3),tin],
      [lathe([[10,0],[10,2],[12,3],[17,10],[18,10],[15,4],[14,0]],14),white],[lathe([[13,0],[13,.9],[22,.9],[22,0]],6),tin],[ball(0,22,0,2,2,2,8,5),red],
      [box(-.8,.8,-19,-9,-.8,.8,.2),tin]),hurt:[14,24,56],ramp:enamel}),
  // A flying saucer and its pilot.
  ()=>({...built([lathe([[-11,0],[-11,7],[-8,10],[-3,24],[-1,26.4],[1,26],[5,14],[7,11],[7,0]],22),(x,y,z)=>{ const r=Math.hypot(x,z), a=Math.atan2(z,x)/Math.PI*6+20; return y<-8.6?yellow:r>16 && r<21.4 && y>0 && Math.abs(a-Math.round(a))<.24?Math.round(a)%2?yellow:pink:Math.abs(y)<1.2?iron:tin; }],
      [ball(0,8,0,11,11,11,14,8),(x,y,z)=>Math.abs(z)>5 && Math.hypot(Math.abs(x)-3.8,(y-12)*.8)<2.3?jet:y<9?purple:rind]),hurt:[20,14,22],ramp:tin}),
  // A glass ball off the tree, with stars round its waist.
  ()=>({...built([ball(0,-3,0,21,21,21,20,14),(x,y,z)=>{ const a=Math.atan2(z,x)/Math.PI*6+12, d=Math.abs(a-Math.round(a)); return Math.abs(Math.abs(y+3)-8.4)<1.1?brass:Math.abs(y+3)<7 && Math.abs(y+3)*.14+d*2.6<.8?white:Math.abs(y+3)>17?brass:red; }],
      [lathe([[16,0],[16,6],[21,6],[21,0]],12),brass],[slab(ring(0,24,4.4,12),-1.2,1.2,{b:.4,holes:[ring(0,24,2.4,12)]}),brass]),hurt:[61,15,28],ramp:red}),
  // A snowman, hat, scarf and carrot.
  ()=>({...built([ball(0,-13,0,13.4,11.6,12.6,14,10),(x,y,z)=>z>8 && Math.abs(x)<1.7 && Math.abs(((y+40)%6)-3)<1.7?jet:white],[ball(0,5,0,9.6,9,9.2,14,10),white],
      ...[-1,1].map(k=>[ball(3.4*k,7.6,7.8,1.5,1.7,1.5,6,4),jet]),
      [tilt(lathe([[0,0],[0,2.2],[11,.5],[11,0]],8),-Math.PI/2,1,2),orange].map((p,i)=>i?p:p.map(([x,y,z])=>[x,y+4.6,-z<0?z:-z]).map(([x,y,z])=>[x,y,z+8])),
      [lathe([[-4.4,0],[-4.4,9.6],[-3.4,10.6],[-1,10.4],[0,8.6],[0,0]],14),red],[box(3,7,-14,-3,7.4,11.6,.8),red],
      [lathe([[11,0],[11,12],[12.6,12],[12.6,7.8],[23,7.4],[23,0]],14),(x,y)=>y>12.8 && y<15.6?red:jet],
      ...[-1,1].map(k=>[tilt(box(-.9,.9,0,16,-.9,.9,.2),-1.05*k).map(([x,y,z])=>[x+10*k,y-9,z]),crust])),hurt:[90,110,140],ramp:white}),
  // A plush penguin with a woolly hat.
  ()=>({...built([ball(0,-5,0,14.4,17,12.6,16,12),(x,y,z)=>z>2 && Math.hypot(x/10.4,(y+7)/13)<1?white:enamel],
      [ball(0,11,0,11,10,10.4,14,10),(x,y,z)=>z>2 && Math.hypot((Math.abs(x)-4)/5,(y-10)/6)<1?white:enamel],
      ...[-1,1].flatMap(k=>[[ball(4*k,12,9.2,1.9,2.4,1.5,8,5),jet],[tilt(ball(0,0,0,3.4,10,5,8,6),.34*k).map(([x,y,z])=>[x+15*k,y-4,z]),enamel],[ball(6.4*k,-22,4,6,2.6,7.6,10,6),orange]]),
      [ball(0,7.6,11,4,2,4,8,5),orange],
      [lathe([[15,0],[15,10.6],[18.4,10.6],[18.4,0]],14),white],[lathe([[18,0],[18,9],[23,6.4],[26,2],[26,0]],14),red],[ball(0,27,0,3),white]),hurt:[14,24,56],ramp:enamel}),
];
const made={};
// A maker that takes no stage is built once: a second build at the first hit would freeze a frame.
const model=(i,stage=0)=>made[2*i+(makers[i].length&&stage)]??=(()=>{
  const m=makers[i](stage), far=Math.max(...m.tris.map(p=>Math.hypot(...p))), k=Math.min(1,28.4/far); // fits its picture from every side
  return {...m,tris:m.tris.map(p=>p.map(v=>v*k)),ink:(x,y,z,j)=>m.ink(x/k,y/k,z/k,j),ramp:m.ramp.map(hex),inks:new Map(palettes.map(r=>[r,r.map(hex)]))}; })();
export const rampOf=i=>makers[i]?[null,glass,tin,clay,enamel,red,white,green,iron,rock,shell,cream,rind,yellow,pink,tin,red,tin,white,white,rind,pink,iron,white,orange,red,brass,bronze,enamel,tin,red,white,enamel][i]:null;

const LIGHT=[-.48,-.72,.5];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Which place of the surface each cell of a square picture shows: its depth, the place on the model and the light there.
function cast({n,u,thing,stage},size,scale) {
  const {tris,bend,closed}=model(thing,stage), v=cross(n,u), half=size/2-.5;
  const turn=([x,y,z])=>[0,1,2].map(k=>x*u[k]+y*n[k]+z*v[k]);
  const depth=new Float32Array(size*size).fill(-1e9), place=new Array(size*size).fill(null);
  const at=tris.map(p=>{ const [x,y,z]=turn(p); return [half+x*scale,half+y*scale,z]; });
  const lit=bend.map(p=>turn(p).reduce((sum,k,i)=>sum+k*LIGHT[i],0));
  for(let i=0;i<at.length;i+=3) {
    const [a,b,c]=[at[i],at[i+1],at[i+2]], whole=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(whole)<1e-6 || closed && whole>0) continue;
    const from=k=>Math.max(0,Math.ceil(Math.min(a[k],b[k],c[k]))), to=k=>Math.min(size-1,Math.floor(Math.max(a[k],b[k],c[k])));
    for(let y=from(1);y<=to(1);y++) for(let x=from(0);x<=to(0);x++) {
      const p=((b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x))/whole, q=((c[0]-x)*(a[1]-y)-(c[1]-y)*(a[0]-x))/whole, r=1-p-q;
      if(p<-1e-6 || q<-1e-6 || r<-1e-6) continue;
      const z=p*a[2]+q*b[2]+r*c[2], k=y*size+x;
      if(z<=depth[k]) continue;
      depth[k]=z;
      place[k]={i,p,q,r,light:p*lit[i]+q*lit[i+1]+r*lit[i+2]};
    }
  }
  return place;
}
const spot=({thing,stage},{i,p,q,r})=>{ const {tris}=model(thing,stage); return [0,1,2].map(k=>p*tris[i][k]+q*tris[i+1][k]+r*tris[i+2][k]); };

export const GOLD_RAMP=['#4a2408','#8a4d0c','#c07a14','#eaa822','#ffcf45','#ffe98a','#fffbe0'];
const golds=GOLD_RAMP.map(hex);
// Colour of every cell, or null beside the thing.
export function paintThing(clay,size,scale) {
  const {ink,inks,hurt}=model(clay.thing,clay.stage);
  return cast(clay,size,scale).map(cell=>{
    if(!cell) return null;
    const at=spot(clay,cell);
    for(const m of clay.marks) {
      const d=Math.hypot(at[0]-m.at[0],at[1]-m.at[1],at[2]-m.at[2]);
      if(d>2.2*m.r) continue;
      // A star of cracks round a hole.
      const angle=Math.atan2(at[1]-m.at[1],at[0]-m.at[0]+at[2]-m.at[2]);
      if(d<m.r*(.75+Math.max(0,Math.sin(5*angle+m.seed))**4*1.4)) return clay.gold?golds[0]:hurt;
    }
    const tones=inks.get(ink(...at,cell.i)), tone=2.7+2.9*cell.light, step=k=>Math.max(1,Math.min(6,Math.round(k)));
    if(!clay.gold) return tones[step(tone)];
    const [r,g,b]=tones[3];
    return golds[step(tone+(r+g+b-400)/200)]; // light and dark parts stay apart, so that it is still recognised
  });
}
// The hit leaves its mark on the nearest place that shows. x, y in canvas pixels from the centre.
export function scar(clay,x,y,share) {
  let best=null, near=1e9;
  cast(clay,56,1).forEach((cell,k)=>{
    if(!cell) return;
    const d=Math.hypot(k%56-27.5-x,Math.floor(k/56)-27.5-y);
    if(d<near) { near=d; best=cell; }
  });
  if(best) clay.marks.push({at:spot(clay,best),r:1.3+7*Math.min(.3,share),seed:Math.random()*6});
  if(clay.marks.length>24) clay.marks.shift();
}
