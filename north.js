// The North Pole: its landscape, and what only comes by there. All in canvas pixels.
import { sprite } from './sky.js';

const smooth=k=>{ const t=Math.max(0,Math.min(1,k)); return t*t*(3-2*t); };

// Three layers, like the countryside: the firs have one of their own, so that the wind can bend them.
export function northern() {
  const sheet=()=>Object.assign(document.createElement('canvas'),{width:360,height:640});
  const layers=[sheet(),sheet(),sheet()];
  let c=layers[0].getContext('2d'), seed=4021;
  const rand=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor(n*seed/4294967296); };
  const paint=(color,x,y,w=1,h=1)=>{ c.fillStyle=color; c.fillRect(Math.floor(x),Math.floor(y),w,h); };
  const oval=(color,x,y,w,h)=>{ for(let j=-h;j<=h;j++) { const r=Math.round(w*Math.sqrt(1-(j/(h+.2))**2)); paint(color,x-r,y+j,2*r+1); } };
  const ridge=(color,height,rough=1)=>{ for(let x=0;x<360;x++) { const top=Math.floor(height(x))-rand(rough); paint(color,x,top,1,540-top); } };

  const sky=c.createLinearGradient(0,0,0,345); // the first colour is the one of the air above
  ['#243853','#244a6e','#2f6488','#5a87a6','#a3a5c4','#e9b9c0'].forEach((color,i)=>sky.addColorStop(i/5,color));
  paint(sky,0,0,360,540);
  for(let i=0;i<70;i++) { c.globalAlpha=.25+rand(50)/100; paint('#e6f3ff',rand(360),rand(200),i%9?1:2,i%9?1:2); }
  // Northern lights, quiet enough to shoot in front of.
  for(const [y,color,k] of [[92,'#6fe0b4',1],[120,'#7fb8f0',1.6]]) for(let x=0;x<360;x+=3) {
    // Separate rays, bright at the foot and fading upwards, with gaps in the curtain.
    const foot=y+16*Math.sin(x/52*k+k)+6*Math.sin(x/19), long=46+22*Math.sin(x/9+k)+rand(16), lit=Math.max(0,.35+.65*Math.sin(x/37+k*2))*(.6+rand(40)/100);
    for(let j=0;j<long;j+=3) { c.globalAlpha=.34*lit*(j<9?j/9:1-j/long); paint(color,x,foot-j,3,3); }
  }
  c.globalAlpha=1;
  oval('#c3d3e6',322,246,9,9); oval('#e9f1f8',320,244,7,7);

  // Peaks of ice, lit from the right.
  const peak=(x,top,wide,light,dark,foot=372)=>{ for(let j=0;j<foot-top;j++) { const r=j*wide/(foot-top), bend=Math.round(3*Math.sin(j/5)+2*Math.sin(j/2.3)); paint(dark,x-r,top+j,r+bend+1); paint(light,x+bend,top+j,Math.max(1,r-bend)); } };
  for(const [x,top,wide] of [[40,300,62],[128,310,58],[214,296,66],[318,304,70]]) peak(x,top,wide,'#a9b6d4','#7f90b8');
  for(const [x,top,wide] of [[-4,322,52],[84,328,46],[170,324,50],[262,326,46],[352,318,50]]) peak(x,top,wide,'#c3cfe4','#8598c0',380);
  ridge('#6f8cb0',x=>362+5*Math.sin(x/46),2);
  // The frozen sea and its floes.
  ridge('#3f6d94',x=>368+2*Math.sin(x/30));
  for(let i=0;i<34;i++) { const x=rand(380)-20, y=370+rand(16), w=14+rand(34); paint('#a9c4dc',x,y,w,2); paint('#5f8bb0',x+2,y+2,w-3,1); }
  ridge('#9fb6d2',x=>386+6*Math.sin(x/41),2);
  ridge('#8ba5c6',x=>396+5*Math.sin(x/52+1),2);

  // The igloo, with a light on.
  for(let j=0;j<26;j++) { const r=Math.round(28*Math.sqrt(1-((26-j)/26.5)**2)); paint('#7d97bc',274-r,366+j,2*r); paint('#cfdeed',274-r*.3,366+j,Math.round(r*1.3)); }
  for(let j=5;j<26;j+=7) { const r=Math.round(28*Math.sqrt(1-((26-j)/26.5)**2)); paint('#6f8ab2',274-r,366+j,2*r); for(let x=-r+(j%2?4:10);x<r;x+=13) paint('#6f8ab2',274+x,366+j,1,7); }
  paint('#7d97bc',243,377,20,15); paint('#dce8f3',245,375,17,3); paint('#4a2f2a',247,380,12,12); paint('#ffb95c',249,382,8,10); paint('#ffe3a0',251,385,4,7);
  // The North Pole itself: a striped pole with a golden ball.
  for(let j=0;j<46;j++) paint(Math.floor((j+2)/6)%2?'#f2f6fb':'#cf3c3a',196,350+j,5); paint('#00000030',196,350,1,46); oval('#d9951f',198,346,5,5); oval('#ffd75e',197,345,3,3);

  ridge('#b3c6dd',x=>401-6*Math.sin(x/56),2);
  for(let i=0;i<240;i++) paint('#dce8f366',rand(360),404+rand(54),3+rand(14));

  const fir=(x,y,h)=>{
    paint('#2b2436',x-2,y-4,4,7);
    for(let k=0;k<4;k++) for(let j=0;j<h*.34;j++) {
      const r=Math.round((j/(h*.34))*(h*(.1+.075*k)))+1, at=y-h+k*h*.22+j;
      paint('#25455a',x-r,at,2*r+1); paint('#356378',x,at,r);
      if(j<h*.15) { paint('#9db7d2',x-r,at,2*r+1); paint('#dfeaf4',x,at,r+1); }
    }
  };
  c=layers[1].getContext('2d');
  for(const [x,h] of [[6,84],[30,62],[54,74],[84,48],[326,56],[350,80]]) fir(x,436,h);

  c=layers[2].getContext('2d');
  ridge('#93abc9',x=>433+7*Math.sin(x/33),3);
  ridge('#a9bed7',x=>443+6*Math.sin(x/45),2);
  ridge('#8fa8c8',x=>466+5*Math.sin(x/38),3);
  for(let i=0;i<420;i++) paint(i%3?'#c9d9e966':'#6f8cb466',rand(360),446+rand(44),2+rand(9));
  // Barley sugar posts and a string of lights.
  for(let x=14;x<360;x+=55) {
    for(let j=0;j<54;j++) for(let i=0;i<8;i++) paint((i+j)%12<6?'#cf3c3a':'#eef3f9',x+i,463+j);
    paint('#00000038',x,463,2,54); paint('#dce8f3',x-1,459,10,5); paint('#ffffff',x,458,8,2);
    for(let i=8;i<55;i++) paint('#24344c',x+i,470+Math.round(13*(1-((i-31.5)/23.5)**2)),1,2);
    for(const [n,i] of [14,24,34,44].entries()) { const y=472+Math.round(13*(1-((i-31.5)/23.5)**2)); paint('#24344c',x+i,y-1,4,2); paint(['#ffcb57','#ee6350','#8fe08a','#8fd3ff'][(n+x)%4],x+i,y+1,4,5); paint('#ffffff',x+i+1,y+2,1,2); }
  }
  for(let i=8;i<14;i++) paint('#24344c',i-8,476,1,2);
  ridge('#7f99bd',x=>512+4*Math.sin(x/36),4);
  ridge('#6582aa',x=>526+5*Math.sin(x/35),4);
  for(let i=0;i<300;i++) paint(i%2?'#b5c9df':'#54719b',rand(360),516+rand(24),1+rand(4));

  const scene=sheet();
  for(const layer of layers) scene.getContext('2d').drawImage(layer,0,0);
  scene.layers=layers;
  return scene;
}

// Snow that never stops falling, thin enough to shoot through. down: how far the picture has climbed.
export function snow(c,time,down) {
  for(let i=0;i<46;i++) {
    const far=i%3, v=16+far*11, x=(i*83+14*Math.sin(time*.7+i))%372-6, y=(i*59+v*time+down*(.3+.2*far))%560-10;
    c.globalAlpha=.35+.2*far; c.fillStyle='#f4f9ff';
    c.fillRect(Math.round(x),Math.round(y),far?2:1,far?2:1);
  }
  c.globalAlpha=1;
}
// The gust, seen: flakes driven across.
export function drift(c,event,force) {
  const amount=Math.abs(force);
  for(let i=0;i<60 && i/60<amount;i++) {
    const v=190+i*53%190, path=(i*97+v*event.age)%430-35, x=event.dir>0?path:360-path, y=60+i*71%430+10*Math.sin(event.age*4+i), long=i%4?4:22;
    c.globalAlpha=i%4?.9:.5; c.fillStyle='#f4f9ff';
    c.fillRect(Math.round(x),Math.round(y),long,i%4?4:2);
  }
  c.globalAlpha=1;
}
// push: which way it blows at this moment, -1 to 1.
export function blizzard(c,{age},{warn,lasts},push,still) {
  const k=smooth(age/warn)*smooth((warn+lasts-age)/.5);
  c.globalAlpha=.34*k; c.fillStyle='#a9c0dc'; c.fillRect(0,0,360,540);
  for(let i=0;i<110;i++) {
    const v=260+i*37%200, t=still?0:age, x=((i*67+130*Math.sin(age*.9)*(still?0:1)+i%7*push*18)%400+400)%400-20, y=(i*83+v*t)%570-15, big=i%5===0;
    c.globalAlpha=(big?.9:.65)*k; c.fillStyle='#f6fbff';
    for(let j=0;j<(big?3:2);j++) c.fillRect(Math.round(x-j*push*5),Math.round(y-j*5),big?5:3,big?5:3);
  }
  c.globalAlpha=1;
}
// A herd on its way, in front of the firs.
export function herd(c,{age,dir},still) {
  for(let i=0;i<5;i++) {
    const path=-40+age*74-i*38-(i%2)*9, x=dir>0?path:360-path-30, run=still?0:age*9+i*1.7;
    sprite(c,Math.sin(run)>0?'deer':'deerRun',x,426+(i%2)*9-3*Math.abs(Math.sin(run)),2,dir<0);
  }
}
// He waves, the reindeer pull, the bells ring. x: the middle of the sleigh, in game pixels.
export function sleigh(c,{x,y,dir,age},still) {
  const cx=2*x, cy=2*y+(still?0:3*Math.sin(age*2.4));
  c.fillStyle='#2b1d28';
  for(let i=0;i<96;i+=2) c.fillRect(Math.round(cx+dir*(20+i)),Math.round(cy+2+3*Math.sin(i/15)),2,1);
  for(const i of [1,0]) { const run=still?0:age*10+i*1.5; sprite(c,Math.sin(run)>0?'deer':'deerRun',cx+dir*(52+36*i)-15,cy-12+2*Math.sin(run),2,dir<0); }
  sprite(c,'sleigh',cx-20,cy-17,2,dir<0);
  for(let i=0;i<9;i++) { c.globalAlpha=.8-.08*i; c.fillStyle=i%2?'#ffe08a':'#ffffff'; c.fillRect(Math.round(cx-dir*(26+i*9)),Math.round(cy+8+5*Math.sin(age*5+i*2)),2,2); }
  c.globalAlpha=1;
}
// A present under its little parachute. x, y in game pixels, on the picture.
export function present(c,{x,y,n},age) {
  const cx=2*Math.round(x+Math.sin(age*3+n)), cy=2*Math.round(y), [box,ribbon]=[['#cf3c3a','#ffe08a'],['#3f79c9','#ffffff'],['#4e9a4a','#ffcb57']][n%3];
  const row=(w,j,h,color)=>{ c.fillStyle=color; c.fillRect(cx-w,cy+j,2*w,h); };
  row(8,-32,2,'#1b1d2c'); row(14,-30,2,'#1b1d2c'); row(18,-28,8,'#1b1d2c');
  row(8,-30,2,'#ffffff'); row(12,-28,2,'#ffffff'); row(16,-26,4,'#f4efe6'); c.fillStyle='#ee6350'; c.fillRect(cx-6,cy-28,12,6);
  c.fillStyle='#1b1d2c'; for(let j=0;j<12;j+=2) for(const s of [-1,1]) c.fillRect(cx+s*(16-j)-1,cy-20+j,2,2);
  row(12,-8,20,'#1b1d2c'); row(10,-6,16,box); row(10,-6,4,ribbon); row(2,-6,16,ribbon); row(6,-10,3,ribbon);
}
