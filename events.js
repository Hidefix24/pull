// What the events look like: leaves in the wind, the bird, the fuse of the bomb. All in canvas pixels.
import { fill } from './weapon.js';
import { text } from './type.js';
import { sprite } from './sky.js';

const smooth=k=>{ const t=Math.max(0,Math.min(1,k)); return t*t*(3-2*t); };

// How strongly it blows, 0 to 1: a breath as a warning, then the gust, then calm again.
export function gust({age,dir},{warn,wind}) {
  return dir*(.35*smooth(age/.5)+.65*smooth((age-warn)/.4))*smooth((warn+wind-age)/.6);
}

export function leaves(c,event,force) {
  const colors=['#d98a3a','#b5542f','#e9b55b','#7d8a45'], amount=Math.abs(force);
  for(let i=0;i<34;i++) {
    if(i/34>amount) break;
    const v=170+i*53%150, path=(i*97+v*event.age)%420-30, x=event.dir>0?path:360-path;
    const y=90+i*71%370+14*Math.sin(event.age*4+i), flip=Math.sin(event.age*11+i*2);
    c.fillStyle=colors[i%4];
    c.fillRect(Math.round(x),Math.round(y),i%3?7:10,Math.max(2,Math.round(6*Math.abs(flip))));
    if(i%4===0) { c.globalAlpha=.5; c.fillStyle='#fff4d7'; c.fillRect(Math.round(x-event.dir*34),Math.round(y),30,2); c.globalAlpha=1; }
  }
}

// Before it comes in, its shadow darkens the side of the picture.
export function birdShadow(c,{age,dir,y},warn) {
  if(age>warn+.25) return;
  const x=dir>0?0:360, light=c.createRadialGradient(x,2*y,4,x,2*y,58);
  light.addColorStop(0,'#14121ee0');
  light.addColorStop(1,'#14121e00');
  c.save();
  c.globalAlpha=smooth(age/.4)*smooth((warn+.25-age)/.25);
  c.fillStyle=light;
  c.fillRect(dir>0?0:300,2*y-60,60,120);
  c.restore();
}

export function drawBird(c,{x,y,dir,age,gone}) {
  const cx=2*x, cy=2*y, beat=Math.sin(age*(gone===undefined?13:30)), up=gone===undefined?0:-.35;
  // Points are given for a bird that flies to the right.
  const at=([i,j])=>[cx+dir*1.4*(i*Math.cos(up)-j*Math.sin(up)),cy+1.4*(i*Math.sin(up)+j*Math.cos(up))];
  const shape=(points,color)=>fill(c,points.map(at),color);
  const wing=(root,lift,color,k)=>shape([[root+5,-2],[root-4,-lift*.62-1],[root-11,-lift],[root-9*k,-lift*.3],[root-7,0]],color);
  wing(1,21*beat+4,'#1b1d2c',1);
  shape([[-9,-2],[-21,-5],[-19,0],[-21,4],[-9,3]],'#1b1d2c');
  shape([[-11,-2],[-4,-6],[7,-6],[13,-3],[12,3],[4,7],[-5,6],[-11,2]],'#1b1d2c');
  shape([[-8,-1],[-3,-4],[7,-4],[11,-2],[10,1],[3,2],[-5,2]],'#47506b');
  shape([[-6,2],[3,2],[10,1],[8,4],[3,6],[-4,5]],'#f4e6cf');
  shape([[9,-7],[16,-7],[18,-3],[16,1],[9,1]],'#1b1d2c');
  shape([[17,-4],[24,-2],[17,0]],'#ffb23e');
  const [ex,ey]=at([14,-4]);
  c.fillStyle='#fff4d7'; c.fillRect(Math.round(ex)-1,Math.round(ey)-1,2,2);
  wing(-1,24*beat+2,'#2a2e42',1.1);
  wing(-1,17*beat+2,'#6c7797',1);
}

export function feathers(c,{x,y,age}) {
  if(age>1.3) return;
  for(let i=0;i<14;i++) {
    const a=i*2.4, out=(14+i*13%30)*(1-Math.exp(-4*age)), sway=8*Math.sin(age*5+i);
    c.globalAlpha=Math.min(1,(1.3-age)*3);
    c.fillStyle=['#47506b','#f4e6cf','#8d98b8'][i%3];
    c.fillRect(Math.round(2*x+Math.cos(a)*out+sway),Math.round(2*y+Math.sin(a)*out+40*age*age),6,Math.abs(sway)>4?2:3);
  }
  c.globalAlpha=1;
}

// A grenade goes off.
export function fireball(c,{x,y,age,small}) {
  if(age>(small?.25:.5)) return;
  if(small) age*=2; // an explosive round: short and small, so that the target stays in sight
  const blob=(px,py,r,color)=>{ c.fillStyle=color; for(let j=-Math.floor(r);j<=r;j++) { const h=Math.round(Math.sqrt(r*r-j*j)); c.fillRect(Math.round(px)-h,Math.round(py)+j,2*h,1); } };
  const k=1-(1-age/.5)**3;
  for(const [size,color,till] of [[1,'#5a4a4e',.5],[.85,'#d4562f',.3],[.65,'#ffb23e',.22],[.4,'#fff4d7',.14]]) if(age<till)
    for(let i=0;i<9;i++) { const a=i*2.4, d=(i?16+38*k:0)*size*(small?.4:1); blob(x+Math.cos(a)*d,y+Math.sin(a)*d*.9-14*k,(20+i%3*6)*size*(small?.4:1)*(1-age/till)**.5,color); }
  if(age<.25 && !small) for(let i=0;i<60;i++) { const a=i*Math.PI/30, r=30+90*(1-(1-age/.25)**2); if(i%6<5-18*age) { c.fillStyle='#fff4d7'; c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),3,3); } }
}

// A bomb that was left alone goes off far out in the field: fire, clods of earth, then smoke. Nothing red: no life was lost.
export function groundBlast(c,{x,y,age}) {
  if(age>1.4) return;
  const blob=(px,py,r,color)=>{ c.fillStyle=color; for(let j=-Math.floor(r);j<=r;j++) { const h=Math.round(Math.sqrt(r*r-j*j)); c.fillRect(Math.round(px)-h,Math.round(py)+j,2*h,1); } };
  // Smoke rises behind the fire and shrinks away, so that its pixels stay clean.
  for(let i=0;i<7;i++) {
    const t=(age-.08-i*.04)/1.1;
    if(t<=0 || t>=1) continue;
    const r=(9+i%3*4)*Math.sin(Math.PI*t**.5), px=x+12*Math.sin(i*2.4)*(1+t), py=y-10-i*5-46*t;
    blob(px,py,r,'#4d4648');
    blob(px-r*.25,py-r*.25,r*.6,'#7d7270');
  }
  if(age<.34) for(const [size,color,till] of [[1,'#a8451f',.34],[.78,'#ff8a2e',.27],[.55,'#ffd34f',.2],[.32,'#fffbe0',.13]]) if(age<till)
    for(let i=0;i<7;i++) { const k=1-(1-age/.34)**3, a=Math.PI*(1+i/6), d=(6+24*k)*size; blob(x+Math.cos(a)*d,y-6+Math.sin(a)*d*1.2,17*size*(1-age/till)**.5,color); }
  for(let i=0;i<18;i++) {
    const v=60+i*37%90, a=-Math.PI/2+(i/17-.5)*1.7, px=x+Math.cos(a)*v*age, py=y+Math.sin(a)*v*1.5*age+190*age*age;
    if(py>y+3) continue;
    c.fillStyle=['#3a2a1c','#5d4429','#7d6a35'][i%3];
    c.fillRect(Math.round(px),Math.round(py),i%3?3:4,i%3?3:4);
  }
}

// A life is lost: the rim of the picture turns red for a moment, the middle stays clear.
export function hurtRim(c,age) {
  if(age>.5) return;
  const rim=c.createRadialGradient(180,270,190,180,270,335);
  rim.addColorStop(0,'#e0283000');
  rim.addColorStop(1,'#e02830');
  c.save();
  c.resetTransform();
  c.globalAlpha=.8*(1-age/.5)**1.5;
  c.fillStyle=rim;
  c.fillRect(0,0,360,540);
  c.restore();
}

// A thing set on fire: small flames that lick upwards from it.
export function flames(c,x,y,scale,time) {
  for(let i=0;i<12;i++) {
    const t=(time*2.2+i*.38)%1, s=Math.max(2,Math.round(5*(1-t)*scale**.5));
    c.fillStyle=t<.25?'#fffbe0':t<.55?'#ffc644':'#ff7a3c';
    c.fillRect(Math.round(x+(20*Math.sin(i*2.4)+4*Math.sin(time*9+i))*scale),Math.round(y+(6*Math.cos(i*1.7)-32*t)*scale),s,s);
  }
}

// A burning fuse on the edge of the disc: sparks, a glow and a thread of smoke.
export function fuse(c,clay,x,y,scale,time) {
  const fx=x+clay.u[0]*19*scale, fy=y+clay.u[1]*19*scale, glow=(15+4*Math.sin(time*31))*scale;
  const light=c.createRadialGradient(fx,fy,0,fx,fy,glow);
  light.addColorStop(0,'#ffd34fd0');
  light.addColorStop(1,'#ff5a2000');
  c.fillStyle=light;
  c.fillRect(fx-glow,fy-glow,2*glow,2*glow);
  for(let i=0;i<5;i++) {
    const t=(time*1.6+i/5)%1, r=Math.round((2+3*t)*scale**.5);
    c.globalAlpha=.6*(1-t);
    c.fillStyle='#cfc3bd';
    c.fillRect(Math.round(fx+5*Math.sin(time*3+i*2))-r,Math.round(fy-34*t)-r,2*r,2*r);
  }
  c.globalAlpha=1;
  for(let i=0;i<8;i++) {
    const t=(time*5+i*.37)%1, a=i*2.4+Math.floor(time*5+i*.37)*1.9, s=t<.5?3:2;
    c.fillStyle=t<.4?'#fffbe0':i%2?'#ffc644':'#ff7a3c';
    c.fillRect(Math.round(fx+Math.cos(a)*15*t*scale)-1,Math.round(fy+Math.sin(a)*15*t*scale)-1,s,s);
  }
}

// How present an event is, 0 to 1: it comes with the warning and leaves softly.
const presence=(age,warn,lasts)=>smooth(age/warn)*smooth((warn+lasts-age)/.5);
export function rain(c,{age},{warn,lasts},still) {
  const k=presence(age,warn,lasts);
  c.globalAlpha=.3*k; c.fillStyle='#2c3f63'; c.fillRect(0,0,360,540);
  c.globalAlpha=.75*k;
  for(let i=0;i<70;i++) {
    const v=620+i*37%240, y=(i*83+(still?0:v*age))%580-30, x=(i*47+i*i*3)%380-y*.12+20;
    c.fillStyle=i%3?'#a9cdf2':'#e2f1ff';
    c.fillRect(2*Math.round(x/2),2*Math.round(y/2),2,i%3?14:20);
  }
  c.globalAlpha=1;
}
// A bank of fog across the middle: what falls through it only shows faintly.
export function fog(c,{age,dir},{warn,lasts},still) {
  const k=presence(age,warn,lasts), drift=(still?0:age*16*dir);
  for(const [color,alpha,grow] of [['#b9b7c4',.3,10],['#d9d5da',.36,0],['#f0ebe8',.3,-12]]) {
    c.globalAlpha=alpha*k; c.fillStyle=color;
    for(let y=180;y<330;y+=6) {
      const edge=Math.min(y-180,330-y), out=Math.max(0,1-edge/42);
      for(let i=0;i<4;i++) {
        const wide=130*(1-out)+24+grow+18*Math.sin(y*.09+i*2), x=((i*110+drift+30*Math.sin(y*.05+i))%440+440)%440-40;
        if(wide>4) c.fillRect(2*Math.round((x-wide/2)/2),y,2*Math.round(wide/2),6);
      }
    }
  }
  c.globalAlpha=1;
}
export function stormSky(c,{age},{warn,lasts}) {
  c.globalAlpha=.5*presence(age,warn,lasts); c.fillStyle='#1c2140'; c.fillRect(0,0,360,540);
  for(let i=0;i<9;i++) for(const [r,color] of [[34,'#2b2f4a'],[24,'#474b6b']]) {
    c.globalAlpha=.95*presence(age,warn,lasts); c.fillStyle=color;
    for(let j=-r;j<=r;j+=4) { const h=2*Math.round(Math.sqrt(r*r-j*j)*.7); c.fillRect(i*46-6-h,(i%2?14:4)+j-(r===24?6:0),2*h,4); }
  }
  c.globalAlpha=1;
}
// One jagged stroke from the clouds to the thing. The picture itself never flashes.
export function bolt(c,{x,y,age}) {
  if(age>.35) return;
  c.globalAlpha=1-age/.35;
  for(const [wide,color] of [[10,'#8fb4ff'],[4,'#fffbe0']]) {
    c.fillStyle=color;
    for(let k=0,px=x+30;k<8;k++) {
      const to=k===7?x:x+30*(1-k/7)+(k%2?16:-16), a=30+(y-30)*k/8, b=30+(y-30)*(k+1)/8;
      for(let j=a;j<b;j+=4) c.fillRect(Math.round(px+(to-px)*(j-a)/(b-a)-wide/2),Math.round(j),wide,4);
      px=to;
    }
  }
  c.globalAlpha=1;
}
export function saucer(c,{x,age},{warn,lasts},still) {
  const k=presence(age,warn,lasts), cx=Math.round(2*x+(still?0:4*Math.sin(age*3))), cy=Math.round(-40+72*k);
  if(age>=warn) for(let y=cy+14;y<540;y+=6) {
    const wide=16+(y-cy)*.13;
    c.globalAlpha=(.3+(still?0:.1*Math.sin(y*.07+age*12)))*k; c.fillStyle='#b9ffcf';
    c.fillRect(2*Math.round((cx-wide)/2),y,2*Math.round(wide),6);
  }
  c.globalAlpha=1;
  const row=(w,y,h,color)=>{ c.fillStyle=color; c.fillRect(cx-w,cy+y,2*w,h); };
  row(16,-20,4,'#1b1d2c'); row(20,-16,12,'#1b1d2c'); row(14,-16,12,'#8fcc52'); row(10,-14,4,'#dff7b8');
  row(34,-4,4,'#1b1d2c'); row(46,0,10,'#1b1d2c'); row(42,0,4,'#c6d0dc'); row(42,4,4,'#76839a'); row(26,10,4,'#1b1d2c');
  for(let i=-3;i<=3;i++) { c.fillStyle=(i+Math.floor(still?0:age*4))%2?'#ffd83d':'#f790a4'; c.fillRect(cx+i*12-2,cy+3,4,4); }
}
// A parcel under a balloon: hit it for credits.
export function crate(c,{x,y,age}) {
  const cx=2*Math.round(x), cy=2*Math.round(y+2*Math.sin(age*2.5));
  const disc=(r,oy,color,ox=0)=>{ c.fillStyle=color; for(let j=-r;j<r;j+=2) { const h=2*Math.round(Math.sqrt(r*r-(j+1)*(j+1))/2); c.fillRect(cx+ox-h,cy+oy+j,2*h,2); } };
  disc(20,-30,'#1b1d2c'); disc(18,-30,'#cf3c3a'); disc(12,-33,'#ee6350',-3); disc(4,-38,'#ffc8b0',-6);
  c.fillStyle='#1b1d2c'; c.fillRect(cx-1,cy-12,2,12);
  c.fillRect(cx-14,cy-2,28,24); c.fillStyle='#d9951f'; c.fillRect(cx-12,cy,24,20); c.fillStyle='#ffc644'; c.fillRect(cx-12,cy,24,6);
  c.fillStyle='#8f2a4a'; c.fillRect(cx-3,cy,6,20); c.fillRect(cx-12,cy+8,24,4);
}
// An aeroplane with a banner in tow: hit the banner for credits. `towed`: how far behind it hangs, in game pixels.
export function plane(c,{x,y,dir,age,paid},towed) {
  const cx=2*Math.round(x), cy=2*Math.round(y);
  if(!paid) {
    const from=cx-dir*2*(towed[0]-7), to=cx-dir*2*(towed.at(-1)+7), left=Math.min(from,to), wide=Math.abs(to-from);
    c.fillStyle='#1b1d2c';
    c.fillRect(Math.min(from,cx-dir*24),cy,Math.abs(from-cx+dir*24),2);
    for(let i=0;i<wide;i+=2) {
      const wave=2*Math.round(1.2*Math.sin(i*.09-age*7*dir));
      c.fillStyle='#1b1d2c'; c.fillRect(left+i,cy-11+wave,2,22);
      c.fillStyle='#cf3c3a'; c.fillRect(left+i,cy-9+wave,2,18);
    }
    text(c,'PULL !',left+wide/2,cy-5,2,'#fff4d7','center');
  }
  sprite(c,'plane',cx-26,cy-8,2,dir<0);
}
// Without weight: dust that hangs in the air and rises.
export function floating(c,{age},{warn,lasts},still) {
  const k=presence(age,warn,lasts);
  for(let i=0;i<60;i++) {
    const y=540-((i*97+i*i*53+(still?0:age*(14+i%5*6)))%560), x=(i*137+i*i*29)%360+(still?0:8*Math.sin(age+i));
    c.globalAlpha=k*(i%3?.45:.8); c.fillStyle=i%4?'#9fe0ff':'#fffbe0';
    c.fillRect(2*Math.round(x/2),2*Math.round(y/2),i%3?2:4,i%3?2:4);
  }
  c.globalAlpha=1;
}
// A black hole at the side: what is bright turns around it and falls in.
export function hole(c,{x,age},{warn,lasts},still) {
  const k=presence(age,warn,lasts), cx=2*Math.round(x), cy=190, turn=still?0:age;
  for(let i=0;i<110;i++) {
    const t=(i*.137+i*i*.0713+turn*.45)%1, r=(28+110*(1-t)**1.6)*k, a=i*2.4+turn*1.6+4*t;
    c.globalAlpha=k*Math.min(1,t*2.2); c.fillStyle=t>.75?'#fffbe0':t>.5?'#ffcb57':t>.25?'#ef6a5a':'#8d4fd0';
    c.fillRect(2*Math.round((cx+Math.cos(a)*r)/2),2*Math.round((cy+Math.sin(a)*r*.55)/2),t>.6?4:2,2);
  }
  c.globalAlpha=1;
  const disc=(r,color)=>{ c.fillStyle=color; for(let j=-r;j<r;j+=2) { const h=2*Math.round(Math.sqrt(Math.max(0,r*r-(j+1)**2))/2); c.fillRect(cx-h,cy+j,2*h,2); } };
  if(k>.1) { disc(2*Math.round(11*k),'#ffcb57'); disc(2*Math.round(10*k),'#05040a'); }
}
// Seven geese in a V, far away.
export function geese(c,{age,dir}) {
  for(let i=0;i<7;i++) {
    const row=Math.ceil(i/2), side=i%2?1:-1, x=dir>0?-20+age*62-row*17:380-age*62+row*17, y=96+side*row*9+4*Math.sin(age*1.3+i), beat=Math.sin(age*7+i*.8);
    c.fillStyle='#1b1d2c';
    c.fillRect(2*Math.round((x-5)/2),2*Math.round(y/2),12,2);
    c.fillRect(2*Math.round((x+dir*7)/2),2*Math.round(y/2)-2,4,2);
    for(const s of [-1,1]) for(let j=1;j<4;j++) c.fillRect(2*Math.round((x+s*j*2)/2),2*Math.round((y-j*2.4*beat)/2),4,2);
  }
}
// Curtains of light over the stars.
export function aurora(c,{age},{warn,lasts},still) {
  const k=presence(age,warn,lasts), t=still?0:age;
  for(const [base,low,high,speed] of [[70,'#5dffb0','#3aa0d8',.5],[120,'#b07cff','#ef6ab0',-.35]])
    for(let x=0;x<360;x+=4) {
      const y=base+24*Math.sin(x*.016+t*speed)+9*Math.sin(x*.045-t*speed*2), tall=70+26*Math.sin(x*.03+t*.7);
      for(let j=0;j<5;j++) { c.globalAlpha=k*.3*(1-j/5)*(.7+.3*Math.sin(x*.11+t)); c.fillStyle=j<2?low:high; c.fillRect(x,2*Math.round((y-j*tall/5)/2),4,2*Math.ceil(tall/10)); }
    }
  c.globalAlpha=1;
}
// A shower of shooting stars.
export function shooting(c,{age,dir}) {
  for(let i=0;i<16;i++) {
    const t=age-.3-i*.28;
    if(t<0 || t>.8) continue;
    const x=(i*131)%360-dir*80+dir*t*260, y=20+(i*67)%190+t*130;
    for(let j=0;j<16;j++) { c.globalAlpha=(1-j/16)*(1-t/.8); c.fillStyle=j<3?'#fffbe0':'#9fc8ff'; c.fillRect(2*Math.round((x-dir*j*5)/2),2*Math.round((y-j*2.5)/2),j<3?4:2,2); }
  }
  c.globalAlpha=1;
}
