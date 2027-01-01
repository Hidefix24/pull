// The gun in the player's hand, and the bullet that leaves it.
import { model, BORE } from './models.js';
import { arrange, draw, project } from './render3d.js';
import { AMMO, WEAPONS } from './sim.js';

const brass=['#452019','#803916','#b55a10','#ed9216','#ffc644','#ffe590','#fffbd9'];
const ice=['#072032','#083b59','#006786','#149fc1','#58defa','#b2f6ff','#f4ffff'];
const copper=['#341521','#652a25','#aa4935','#d66339','#ff9273','#ffcc96','#fff9de'];
export const finishes=[
  brass, ice, copper,
  ['#351738','#722759','#b33e7b','#f3759e','#ff9ebe','#ffd3dc','#fff2ef'],
  ['#1e193f','#403370','#664ca9','#8d65dc','#bc92ff','#e1caff','#faf3ff'],
  ['#0a0b10','#1b1b25','#30303c','#4f5161','#7b8092','#b9becb','#f4f4ff'],
  // The moving ones: `skin` is the number of their pattern in render3d.js, `more` its other colours.
  Object.assign(['#0c0708','#1c1012','#2e1c1d','#46302e','#66504a','#97807a','#d9c8bf'],{skin:1,price:40,more:[['#4a0d10','#8f1a12','#d13a14','#ff6f1c','#ffab2e','#ffe06a','#fffbe0']]}),
  Object.assign(['#060a1c','#0d1533','#17244f','#263a74','#3f5da3','#7f9dd6','#dbe8ff'],{skin:2,price:60,more:[['#12306e','#1d56b8','#2b8df0','#4fc4ff','#97ecff','#d8fbff','#ffffff']]}),
  Object.assign(['#0b0720','#170e3a','#261a5c','#3a2b86','#5b49b5','#9a8be6','#efeaff'],{skin:3,price:80,more:[['#2c0a3e','#5c1566','#9c2788','#dc4b9f','#ff86b4','#ffc6cf','#ffffff'],['#04203c','#083f63','#0e6c93','#1fa3bf','#5fd8dc','#b5f7ea','#ffffff']]}),
  Object.assign(['#3a0a1c','#7a1430','#c02a44','#f4556a','#ff8f96','#ffcaca','#fff4f0'],{skin:4,price:100,more:[copper.with(4,'#ffab4a').with(3,'#f07f22'),brass,['#06281a','#0c4d2c','#168045','#2fbc62','#74e58c','#c3f8c0','#f6fff0'],ice,['#1e193f','#403370','#664ca9','#8d65dc','#bc92ff','#e1caff','#faf3ff']]}),
  Object.assign(['#030a07','#07140e','#0c2118','#143225','#234c39','#4d7f67','#b4dcc6'],{skin:5,price:120,more:[['#06301a','#0b5a2b','#128a3c','#22c152','#5cf07c','#b9ffc0','#f7fff4']]}),
  Object.assign(['#0d1a06','#1f3a0a','#3b6b0e','#66a315','#9bd92a','#d3f96b','#fbffd9'],{skin:6,price:150,more:[['#1a0a2c','#38155a','#602391','#9340cf','#c57cf5','#e8c0ff','#fff4ff']]})
];
export const COLORS=6; // so many of them stand still

// A polygon in whole art pixels.
export function fill(c, points, color) {
  c.fillStyle=color;
  const ys=points.map(p=>p[1]);
  const end=Math.round(Math.max(...ys));
  for(let y=Math.round(Math.min(...ys));y<end;y++){
    let left=Infinity, right=-Infinity;
    for(let i=0;i<points.length;i++){
      const [x0,y0]=points[i], [x1,y1]=points[(i+1)%points.length];
      if((y0>y+.5)===(y1>y+.5)) continue;
      const x=x0+(x1-x0)*(y+.5-y0)/(y1-y0);
      left=Math.min(left,x);
      right=Math.max(right,x);
    }
    if(right>left) c.fillRect(Math.round(left),y,Math.round(right)-Math.round(left),1);
  }
}

// The camera looks over the gun from behind. All in canvas pixels.
const cx=180, cy=200, focal=760;
const REST={x:90,y:70}; // where the barrel points between two shots, in game pixels
const seat=[{x:180,y:492,z:16.2},{x:180,y:494,z:19.6},{x:180,y:486,z:15.6},{x:180,y:494,z:18.4},{x:180,y:494,z:19.6},{x:180,y:496,z:20.4},{x:180,y:502,z:19},
  {x:180,y:492,z:16.6},{x:180,y:496,z:19},{x:180,y:494,z:19.6},{x:180,y:486,z:15},{x:180,y:496,z:18.6},{x:180,y:496,z:20.4},{x:180,y:498,z:21.4},{x:180,y:506,z:22}];
// What a shot does to the hand. flip: how far the barrel climbs, push: how far the gun jumps at us, roll: twist, calm: how fast it settles.
// Single shots kick by their power; the automatics stay below, as their kicks add up.
// fire: size of the flash, shake: of the picture in pixels, blast: the field lights up.
export const recoil=[
  {flip:140,push:1.5,roll:.06,calm:8,fire:1.25,shake:4},{flip:60,push:1.3,roll:.03,calm:14,fire:1.15,shake:2.5},
  {flip:300,push:2.6,roll:.16,calm:5.6,fire:1.75,shake:9,blast:true},{flip:42,push:.8,roll:.05,calm:20,fire:.9,shake:1.8},
  {flip:230,push:2.8,roll:.1,calm:5.4,fire:2,shake:9,blast:true},{flip:210,push:3,roll:.06,calm:4.6,fire:1.7,shake:10,blast:true},
  {flip:170,push:3,roll:.12,calm:4.4,fire:1.7,shake:10.5},
  {flip:180,push:1.7,roll:.08,calm:7,fire:1.4,shake:5.5},{flip:38,push:.8,roll:.05,calm:19,fire:1,shake:2},
  {flip:85,push:1.6,roll:.04,calm:12,fire:1.35,shake:3.5},{flip:210,push:1.7,roll:.12,calm:7,fire:1.4,shake:5},
  {flip:270,push:3.2,roll:.12,calm:4.8,fire:2.4,shake:11,blast:true},{flip:150,push:2.2,roll:.05,calm:7,fire:1.45,shake:6},
  {flip:240,push:3.6,roll:.07,calm:3.8,fire:2.3,shake:13,blast:true},{flip:150,push:3.2,roll:.1,calm:3.6,fire:2.2,shake:12,blast:true}
];
const tilt=.2; // held a little slanted, so that its side shows; turns round the bore, so the aim stays true
const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// The place the barrel points at, and how far the gun is lowered to stay below it.
function goal(p) {
  const y=Math.min(2*p.y,440);
  return [2*p.x,y,Math.max(0,y-260)*.4];
}

function pose(index,age,aim) {
  const {flip,push,roll,calm}=recoil[index];
  // Up within two frames, then back down slowly.
  const kick=(1-Math.exp(-70*age))*Math.exp(-((calm*age)**1.6));
  const back=1-Math.exp(-3.8*age)*(1+3.8*age);
  const [x,y,low]=goal(aim), [u,v]=goal(REST);
  // Parallel lines meet at one point of the picture: point the barrel there and it aims exactly at the tap.
  let d=[x+(u-x)*back-cx,cy-y-(v-y)*back+flip*kick,-focal];
  const l=Math.hypot(...d);
  d=d.map(k=>k/l);
  const r=[-d[2],0,d[0]], n=Math.hypot(r[0],r[2]);
  r[0]/=n; r[2]/=n;
  const up=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]];
  const cant=tilt+roll*kick+(aim.roll ?? 0), c=Math.cos(cant), s=Math.sin(cant);
  const a=up.map((k,i)=>k*c-r[i]*s), b=r.map((k,i)=>k*c+up[i]*s);
  const gun=model(index), at=seat[index], z=at.z-push*kick;
  const place=[(at.x-cx+(aim.side ?? 0))*z/focal,(cy-at.y-low*(1-back)-(aim.drop ?? 0))*z/focal,-z];
  const rows=[0,1,2].map(i=>[d[i],a[i],b[i]]);
  const t=rows.map((row,i)=>place[i]-row[0]*gun.rear-row[1]*BORE);
  const mid=rows.map((row,i)=>t[i]+row[0]*2.4);
  return {r:rows,t,cx,cy,f:focal,mid,radius:9.5};
}

// Where the bullet leaves the barrel, in game pixels.
export function muzzle(index,aim,kit) {
  const [x,y]=project(pose(index,0,aim),model(index).muzzleAt(kit));
  return {x:x/2,y:y/2};
}

// Fades out before the sides of the picture.
export function beam(c,pose,lamp,reach,spread) {
  const [x,y]=project(pose,lamp);
  let [u,v]=project(pose,[lamp[0]+reach,lamp[1],lamp[2]]);
  const k=Math.min(1,(u>x?346-x:x-14)/Math.max(1,Math.abs(u-x)));
  u=x+(u-x)*k; v=y+(v-y)*k; spread*=k;
  const l=Math.hypot(u-x,v-y)||1, nx=-(v-y)/l, ny=(u-x)/l;
  const light=c.createLinearGradient(x,y,u,v);
  light.addColorStop(0,'#fff2b588');
  light.addColorStop(1,'#ffe98000');
  for(const k of [1,.55]) fill(c,[[x-nx*7*k,y-ny*7*k],[x+nx*7*k,y+ny*7*k],[u+nx*spread*k,v+ny*spread*k],[u-nx*spread*k,v-ny*spread*k]],light);
}

// The pump and the bolt are worked by hand, a moment after the shot.
const byHand={4:.4,5:.5,13:.65};
// Where the empty case of a shot is, in the space of the camera: out to the right, over the top, down past us. Null before and after.
// Each has a flight of its own, so a burst leaves a string of them and the kick of the next shot does not move those in the air.
export function ejected(index,{age,aim,id}) {
  const {port}=model(index), birth=byHand[index] ?? .03, t=age-birth;
  if(!port || t<=0 || t>1.3) return null;
  const {r,t:from}=pose(index,birth,aim), luck=k=>.5+.5*Math.sin(id*k);
  const fly=[(4+1.6*luck(7.3))*t,(8+2*luck(3.7))*t-15*t*t,1.5*t];
  return {at:r.map((row,i)=>row[0]*port[0]+row[1]*port[1]+row[2]*port[2]+from[i]+fly[i]),axis:luck(2.9)>.5?1:2,angle:t*(17+9*luck(5.1))};
}

// How each one is loaded, p from 0 to 1: the gun comes up and leans over to show it, and a jolt says it is in.
const fed={4:[[.2,-3.4,2.6],[.35,.7,.5]],5:[[.4,4.6,1.6],[.4,1.15,0]]}; // one by one, from where to where
function reloading(index,p) {
  const go=(a,b)=>{ const x=Math.max(0,Math.min(1,(p-a)/(b-a))); return x*x*(3-2*x); };
  const gun=model(index), jolt=at=>p>at?Math.exp(-26*(p-at)):0, pull=Math.max(0,1-Math.abs(p-.84)/.09);
  // The magazine leaves below the picture: the gun steps aside to show it, a handgun more as it holds it in the grip.
  const grip=index===0 || index===7, up=still?.matches?0:go(0,.12)-go(.88,1), move={drop:(grip?-64:-34)*up, roll:(grip?.62:.4)*up, side:(grip?-95:gun.groups.mag?-60:0)*up, slide:0, spin:0, parts:{}};
  const {groups}=gun;
  if(groups.cylinder) {
    Object.assign(move.parts,{swing:(index===6?2.3:1.5)*(go(.08,.22)-go(.74,.86))});
    move.spin=-4*Math.PI*go(.1,.9);
    move.drop+=9*jolt(.84);
  } else if(gun.hinge) {
    Object.assign(move.parts,{open:.62*(go(.06,.22)-go(.76,.88)),shells:p<.4?2*go(.2,.36):2*(1-go(.44,.68))});
    move.drop+=10*jolt(.86);
  } else if(fed[index]) {
    const n=WEAPONS[index].mag, k=(p-.12)/.66*n, [from,to]=fed[index];
    if(k>0 && k<n) { const x=Math.min(1,k%1/.75), e=x*x*(3-2*x); if(x<1) move.shell={at:from.map((v,i)=>v+(to[i]-v)*e),axis:1,angle:0}; else move.drop+=4; }
    move.slide=index===5?1.15*(go(.04,.12)-go(.82,.92)):1.15*pull;
  } else {
    const fall=Math.min(1,Math.max(0,(p-.06)/.24)), far=p<.36?fall*fall:1-go(.42,.62);
    move.parts.mag=gun.loads?[5*(1-go(.56,.72)),-7*far,0]:[-1.5*far,-6*far,0];
    move.drop+=12*jolt(.62);
    if(!gun.loads) move.slide=(index===1?.8:1.15)*pull;
  }
  return move;
}

export function weapon(c,index,time,age,aim,kit,bullets=[],hot=false,shots=[]) {
  const gun=model(index), metal=finishes[kit.finish ?? index%COLORS];
  const load=aim.reload>0?reloading(index,aim.reload):null;
  const view=pose(index,age,load?{...aim,drop:load.drop,roll:load.roll,side:load.side}:aim);
  const hand=byHand[index], pull=Math.max(0,hand?1-Math.abs(age-hand)/.16:1-Math.abs(age-.05)/.05);
  const spent=shots.flatMap(shot=>{
    const flying=shot.weapon===index && ejected(index,shot);
    // From the space of the camera to that of the gun as it stands now.
    return flying?[{...flying,at:[0,1,2].map(k=>view.r.reduce((n,row,i)=>n+row[k]*(flying.at[i]-view.t[i]),0))}]:[];
  });
  if(load?.shell) spent.push(load.shell);
  const step=Math.min(1,age*6);
  const parts=arrange(gun,kit,0,{
    slide:Math.max((index===1?.8:1.15)*pull,load?.slide ?? 0), spent, ...load?.parts,
    turn:(step*step*(3-2*step)-1)*Math.PI/3+(load?.spin ?? 0),
    hammer:.6*Math.max(0,1-Math.abs(age-.1)/.09),
  });
  const cycle=time%13;
  const sweep=cycle<1.6?[-4+cycle*10,2.6,1]:[-99,1,0];
  c.save();
  c.resetTransform();
  c.beginPath();
  c.rect(0,0,360,540);
  c.clip();
  // All that leaves the barrel is farther away than the gun, so the gun is drawn over it.
  if(kit.lamp) beam(c,view,gun.lamp,16,46);
  const heavy=recoil[index].blast && !kit.silencer, shot=Math.max(0,1-age/(heavy?.13:.095));
  const [x,y]=project(view,gun.muzzleAt(kit));
  if(shot) flash(c,x,y,shot,(kit.silencer?.32:.75)*recoil[index].fire,metal);
  if(heavy) blast(c,view,x,y,age,index===2 || index===10);
  smoke(c,age,heavy?1.9:1,birth=>project(pose(index,birth,aim),gun.muzzleAt(kit)));
  if(hot) steam(c,time,x,y);
  for(const b of bullets) WEAPONS[b.weapon].pellets?pellet(c,b):tracer(c,b,b.ammo==='normal'?WEAPONS[b.weapon].color:AMMO[b.ammo].color);
  draw(c,index,parts,view,metal,{sweep,lamp:1,flash:shot*(kit.silencer?.35:1)});
  c.restore();
}

// The strong ones: the field lights up, a ring of pressure, sparks. The revolver also spits fire out of the gap before its cylinder.
function blast(c,view,x,y,age,gap) {
  if(age<.05 && !still?.matches) {
    c.save();
    c.globalCompositeOperation='lighter';
    c.globalAlpha=.3*(1-age/.05);
    c.fillStyle='#ffb066';
    c.fillRect(0,0,360,540);
    c.restore();
  }
  const t=age/.16;
  if(t<1) for(let i=0;i<40;i++) {
    const a=i*Math.PI/20, r=18+74*(1-(1-t)**3), s=t<.5?3:2;
    if(i%5<4-3*t) { c.fillStyle=t<.4?'#fff4d7':'#ffcc96'; c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.8),s,s); }
  }
  if(age<.4) for(let i=0;i<14;i++) {
    const a=-Math.PI/2+(i/13-.5)*2.5, v=170+i*67%190, life=.18+i*37%20/100;
    if(age>life) continue;
    c.fillStyle=age<life*.5?'#fff4d7':i%2?'#ffc644':'#ff7a3c';
    const s=age<life*.6?3:2;
    c.fillRect(Math.round(x+Math.cos(a)*v*age),Math.round(y+Math.sin(a)*v*age+420*age*age),s,s);
  }
  const jet=gap?1-age/.09:0;
  if(jet>0) for(const s of [-1,1]) {
    // Three thin tongues a side, the middle one longest.
    for(const [lean,long] of [[-.8,.6],[.9,.65],[0,1]]) for(const [k,color] of [[1,'#ff7a3c'],[.7,'#ffd34f'],[.4,'#fffbe0']])
      fill(c,[project(view,[1.1-.32*k,BORE,.4*s]),project(view,[1.1+.32*k,BORE,.4*s]),project(view,[1.1+lean*k*jet,BORE+.1,s*(.5+2*long*k*jet)])],color);
  }
}

function flash(c,x,y,k,size,metal) {
  const r=46*size*(.55+.45*k);
  const light=c.createRadialGradient(x,y,0,x,y,86*size);
  light.addColorStop(0,'#ffd98ac0');
  light.addColorStop(1,'#ff9a3000');
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha=k;
  c.fillStyle=light;
  c.fillRect(x-86*size,y-86*size,172*size,172*size);
  c.restore();
  // Three nested stars, long and short rays in turn.
  for(const [scale,color] of [[1,metal[3]],[.74,'#ffd34f'],[.46,'#fffbe0']])
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4+.2, q=r*scale*(i%2?.58:1), w=r*scale*.2;
      fill(c,[[x-Math.sin(a)*w,y+Math.cos(a)*w],[x+Math.cos(a)*q,y+Math.sin(a)*q],[x+Math.sin(a)*w,y-Math.cos(a)*w]],color);
    }
}

// Each puff stays where the muzzle was when it came out. It shrinks instead of fading, so that its pixels stay clean.
function smoke(c,age,size,from) {
  for(let i=0;i<5;i++) {
    const birth=.03+i*.05, t=age-birth;
    if(t<0 || t>.42) continue;
    const [x,y]=from(birth);
    const r=size*(4+i%3*2)*Math.sin(Math.PI*(t/.42)**.6), px=x+(i%2?1:-1)*(3+20*t)*(i*.3+.3), py=y-34*t-i*2;
    for(const [k,color,o] of [[1,'#a89a9c',0],[.6,'#d8c9bd',-r*.3]])
      for(let j=-Math.floor(r*k);j<=r*k;j++) {
        const half=Math.round(Math.sqrt((r*k)**2-j*j));
        c.fillStyle=color;
        c.fillRect(Math.round(px+o)-half,Math.round(py+o)+j,2*half,1);
      }
  }
}

// Overheated: puffs keep rising from the muzzle until the barrel is cold.
function steam(c,time,x,y) {
  for(let i=0;i<8;i++) {
    const t=(time*1.3+i/8)%1, r=3+9*Math.sin(Math.PI*t), px=x+Math.sin(i*2.3+time*2)*(3+14*t), py=y-75*t;
    c.fillStyle=t<.3?'#ffcc96':i%2?'#d8c9bd':'#fff4d7';
    for(let j=-Math.floor(r);j<=r;j++) {
      const half=Math.round(Math.sqrt(r*r-j*j)*(1-t*.6));
      c.fillRect(Math.round(px)-half,Math.round(py)+j,2*half,1);
    }
  }
}

// The centre follows the collision path. Only the projected size changes with depth.
export function tracerSize(distance,speed) {
  return {radius:.9+9/(1+distance/24), length:Math.min(2*distance,speed*.2/(1+distance/70))};
}

// Shot is no bullet: a round lead ball, a short grey streak behind it.
function pellet(c,b) {
  const dx=b.x-b.origin.x, dy=b.y-b.origin.y, distance=Math.hypot(dx,dy);
  if(!distance) return;
  const {radius,length}=tracerSize(distance,Math.hypot(b.vx,b.vy)), r=Math.max(2.5,radius*.5), x=Math.round(2*b.x), y=Math.round(2*b.y);
  const ball=(px,py,size,shade)=>{
    c.fillStyle=shade;
    for(let j=-Math.floor(size);j<=size;j++) { const half=Math.round(Math.sqrt(size*size-j*j)); c.fillRect(Math.round(px)-half,Math.round(py)+j,2*half+1,1); }
  };
  c.save();
  c.fillStyle=b.ammo==='normal'?'#d5d8e2':AMMO[b.ammo].color;
  for(let s=r;s<length*.35;s+=2) {
    c.globalAlpha=.55*(1-s/(length*.35));
    c.fillRect(Math.round(x-dx/distance*s),Math.round(y-dy/distance*s),2,2);
  }
  c.globalAlpha=1;
  ball(x,y,r+1,'#17171d');
  ball(x,y,r,'#5d6270');
  ball(x-r*.2,y-r*.2,r*.65,'#949bab');
  ball(x-r*.35,y-r*.35,r*.25,'#f4f4ff');
  c.restore();
}

// A tracer round: its base burns, and the trail is wide near us and thin far away.
function tracer(c,b,color) {
  const dx=b.x-b.origin.x, dy=b.y-b.origin.y, distance=Math.hypot(dx,dy);
  if(!distance) return;
  const speed=Math.hypot(b.vx,b.vy), ux=dx/distance, uy=dy/distance;
  const {blast:shell}=WEAPONS[b.weapon], fat=shell?2.2:1;
  let {radius:r,length}=tracerSize(distance,speed);
  r*=fat;
  const x=Math.round(2*b.x), y=Math.round(2*b.y);
  const dot=(px,py,size,shade)=>{ c.fillStyle=shade; c.fillRect(Math.round(px-size/2),Math.round(py-size/2),size,size); };
  c.save();
  for(const [share,shade,from] of [[1.15,color,0],[.6,'#fff3c4',.45]])
    for(let s=length;s>0;s-=2) {
      const k=1-s/length;
      if(k<from) continue;
      c.globalAlpha=Math.ceil((k-from)/(1-from)*5)/5*.8;
      dot(x-ux*s,y-uy*s,Math.max(1,Math.round(tracerSize(distance-s/2,speed).radius*share*Math.min(fat,1.5))),shade);
    }
  // Sparks fall out of the trail.
  for(let i=0;i<7;i++) {
    const s=length*(.15+i*.16), a=Math.sin(b.id*7.1+i*2.4), age=s/speed/2;
    if(s>2*distance) break;
    c.globalAlpha=1-i/8;
    dot(x-ux*s-uy*a*(3+60*age),y-uy*s+ux*a*(3+60*age)+90*age*age,i<3&&r>3?2:1,i%2?'#fff3c4':color);
  }
  c.globalAlpha=1;
  // The round itself: flat base, straight copper body, pointed nose. Never so small that its shape is lost.
  const w=Math.max(2.2,r*.62), half=w*(shell?1.5:2.7);
  const slice=(from,to,left,right,shade,grow=0)=>{
    const nose=s=>s<.05?1:Math.sqrt(Math.max(0,1-((s-.05)/.95)**2));
    const at=(s,side)=>{
      const q=s*(half+grow), e=side*(w*nose(s)+grow);
      return [x+ux*q-uy*e,y+uy*q+ux*e];
    };
    const steps=[0,.2,.4,.6,.8,1].map(k=>from+(to-from)*k);
    fill(c,[...steps.map(s=>at(s,left)),...steps.reverse().map(s=>at(s,right))],shade);
  };
  slice(-1,1,-1,1,'#2b1418',1);
  slice(-1,1,-1,1,'#c4682f');
  slice(-1,.9,.3,1,'#7a3417');
  slice(-1,.8,-.75,-.2,'#ffc98a');
  slice(-1,-.72,-1,1,color);
  if(w>3) slice(-.5,-.38,-1,1,'#5a2413');
  c.restore();
}
