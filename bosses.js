// What the bosses look like, and what they throw. Painted once small, one dot for each block of two pixels, then shown twice as large.
import { text } from './type.js';

const WIDE=60, TALL=56, INK='#1b1d2c';
const sheet=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// The tools of a painter: everything in dots, x counted from the middle.
function brush(c,mid,top) {
  const dot=(color,x,y,w=1,h=1)=>{ c.fillStyle=color; c.fillRect(mid+Math.round(x),top+Math.round(y),Math.round(w),Math.round(h)); };
  return {
    dot,
    both(color,x,y,w=1,h=1) { dot(color,x,y,w,h); dot(color,-x-w,y,w,h); },
    oval(color,x,y,w,h) { for(let j=-h;j<=h;j++) { const r=Math.round(w*Math.sqrt(1-(j/(h+.3))**2)); dot(color,x-r,y+j,2*r+1); } },
    line(color,x,y,to,down,thick=1) { const n=Math.ceil(Math.max(Math.abs(to-x),Math.abs(down-y))); for(let i=0;i<=n;i++) dot(color,x+(to-x)*i/n-thick/2+.5,y+(down-y)*i/n-thick/2+.5,thick,thick); },
    // Rows from top to bottom, each [left, right].
    rows(color,y,list) { list.forEach(([a,b],j)=>dot(color,a,y+j,b-a+1)); },
    angry(y,x,color=INK) { for(let i=0;i<5;i++) this.both(color,x+i,y+2-Math.floor(i/2),1,2); }
  };
}
// A dark edge around all that was painted.
function outlined(w,h,top,paint) {
  const art=sheet(w,h), c=art.getContext('2d'), edge=sheet(w,h), e=edge.getContext('2d');
  paint(brush(c,w/2,top));
  for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1]]) e.drawImage(art,i,j);
  e.globalCompositeOperation='source-in'; e.fillStyle=INK; e.fillRect(0,0,w,h);
  e.globalCompositeOperation='source-over'; e.drawImage(art,0,0);
  return edge;
}

// pose: idle, throw (its arm is up) or hurt.
const painters={
  scarecrow(b,pose) {
    const up=pose==='throw', hurt=pose==='hurt';
    b.dot('#6b4128',-1,26,3,24); b.dot('#8a5a34',-1,26,1,24);                       // the pole
    b.line('#7a4c2c',-23,28,up?10:23,28,3);                                         // the cross beam
    if(up) b.line('#7a4c2c',10,28,20,12,3);
    b.rows('#8f3a36',23,Array.from({length:19},(_,j)=>[-9-j*.2,9+j*.2]));          // the coat
    b.rows('#b5504a',23,Array.from({length:19},(_,j)=>[-9-j*.2,-4]));
    for(let i=-12;i<13;i+=4) b.dot('#8f3a36',i,42,2,2+(i+12)%3);
    b.dot('#4f79a8',3,31,5,5); b.dot('#7fa6cf',3,31,5,1); b.dot('#e0b85a',-9,36,4,4); b.dot('#f4d98a',-9,36,4,1); // patches
    for(const y of [27,32,37]) b.dot('#f2c84b',-1,y,2,2);
    const sleeve=(s,raised)=>{
      if(raised) { b.line('#8f3a36',8,27,17,15,6); b.line('#b5504a',7,25,15,14,2); for(const [x,y] of [[16,5],[20,6],[24,9],[18,4],[23,13]]) b.line('#f2c84b',19,13,x,y); }
      else { b.line('#8f3a36',s*8,27,s*19,29,6); b.line(s<0?'#b5504a':'#a3443f',s*8,25,s*19,27,2); for(const [x,y] of [[26,26],[27,29],[26,32],[24,34]]) b.line('#f2c84b',s*21,29,s*x,y); }
    };
    sleeve(-1,false); sleeve(1,up);
    b.oval('#c9a266',0,15,10,9); b.oval('#e0bf85',-2,13,7,6);                       // a head of sackcloth
    b.dot('#a8834d',-6,24,13,2); b.dot('#f2c84b',-8,25,17,1);
    for(const x of [-8,-4,1,5]) b.dot('#f2c84b',x,26,2,2);
    if(hurt) for(const s of [-1,1]) { b.line(INK,s*5-2,12,s*5+2,16); b.line(INK,s*5+2,12,s*5-2,16); }
    else { b.both(INK,3,13,4,3); b.both('#ffb23e',4,14,2,1); b.angry(10,2); }
    b.dot(INK,-6,19,13,1); for(let x=-5;x<7;x+=3) b.dot(INK,x,18,1,3);              // a sewn mouth
    b.oval('#a9792c',0,7,16,2); b.oval('#d9a53e',0,6,15,1);                         // the hat
    b.rows('#d9a53e',-1,[[-4,3],[-6,5],[-7,6],[-7,7],[-8,7],[-8,8]]); b.rows('#f0c565',-1,[[-4,0],[-6,-1],[-7,-2],[-7,-3],[-8,-3]]);
    b.dot('#8f3a36',-8,4,17,2); b.dot('#f2c84b',14,8,4,1);
  },
  santa(b,pose) {
    const up=pose==='throw', hurt=pose==='hurt';
    b.oval('#9c5a30',15,24,8,9); b.oval('#c27a44',13,22,5,6); b.dot('#e0b85a',11,15,8,2); // his sack
    b.oval('#a92f33',0,26,13,9); b.oval('#d2413f',-3,25,9,8);                       // the coat
    b.dot('#f6f1e6',-2,24,4,11);
    if(up) { b.line('#a92f33',9,23,20,10,7); b.line('#d2413f',8,21,18,9,3); b.oval('#f6f1e6',20,9,4,2); b.oval('#3f6b47',21,5,3,3); }
    else { b.line('#a92f33',10,24,18,31,7); b.oval('#f6f1e6',18,31,3,2); }
    b.line('#d2413f',-11,24,-19,29,7); b.oval('#f6f1e6',-19,30,3,2); b.oval('#3f6b47',-20,33,3,2);
    b.oval('#f0b48c',0,14,8,7);                                                     // the face
    b.oval('#f6f1e6',0,21,10,6); b.rows('#f6f1e6',26,[[-7,7],[-6,6],[-4,4],[-3,2],[-1,1]]); b.both('#f6f1e6',7,14,3,6); // the beard
    b.oval('#d8d2cc',3,23,6,4); b.oval('#f6f1e6',1,22,6,4);
    b.both('#ee7f6a',4,16,3,2);
    b.oval('#ffffff',-3,18,4,1); b.oval('#ffffff',3,18,4,1); b.dot('#e0604e',-1,15,3,3); b.dot('#ffb09c',-1,15,1,1);
    if(hurt) b.both(INK,2,13,4,1); else { b.both(INK,3,12,2,3); b.both('#ffffff',3,12,1,1); }
    b.angry(9,2,'#ffffff');
    b.dot(INK,-2,20,5,hurt?3:2); if(up || hurt) b.dot('#a92f33',-1,21,3,1);
    b.rows('#c23838',-2,[[3,8],[0,11],[-3,12],[-5,12],[-6,11],[-7,8],[-7,7]]); b.rows('#e0524a',-1,[[0,4],[-3,2],[-5,0],[-6,-1],[-7,-2]]); // the hat
    b.oval('#ffffff',13,4,3,3); b.dot('#d8d2cc',13,6,2,1);
    b.oval('#f6f1e6',0,7,9,2); b.dot('#ffffff',-8,5,15,2);
    // The front of the sleigh, and its runners.
    b.rows('#8a2230',33,Array.from({length:11},(_,j)=>[-24+j*.9,24-j*.9])); b.rows('#b8323c',34,Array.from({length:8},(_,j)=>[-22+j*.9,20-j*.9]));
    b.dot('#f2c84b',-25,32,51,2); b.dot('#ffe59a',-25,32,30,1);
    b.both('#f2c84b',23,28,3,5); b.both('#ffe59a',23,27,3,2);
    for(let i=-2;i<3;i++) b.oval('#f2c84b',i*8,39,2,2); for(let i=-2;i<3;i++) b.dot('#fff6cf',i*8-1,38,1,1);
    b.both('#7d8798',12,44,2,4); b.both('#c6d0dc',8,48,12,2); b.both('#c6d0dc',20,46,2,3);
  },
  // It looks to the right.
  duck(b,pose) {
    const up=pose==='throw', hurt=pose==='hurt';
    b.rows('#e09a1c',20,[[-27,-25],[-27,-22],[-26,-18],[-25,-14],[-24,-12]]);       // the tail
    b.oval('#e09a1c',-2,33,22,13); b.oval('#ffcb2e',-3,31,21,12); b.oval('#ffe064',-6,27,13,6);
    if(up) { b.rows('#f0ac22',12,Array.from({length:17},(_,j)=>[-16+j*.5,-7+j*.55])); b.rows('#ffdd5a',12,Array.from({length:13},(_,j)=>[-16+j*.5,-12+j*.5])); }
    else { b.oval('#e09a1c',-7,34,11,6); b.oval('#ffd548',-8,32,10,5); for(const x of [-15,-11,-7]) b.line('#e09a1c',x,37,x+3,34); }
    b.oval('#e09a1c',9,17,12,11); b.oval('#ffcb2e',8,16,11,10); b.oval('#ffe064',5,12,6,4);
    if(up || hurt) { b.rows('#f0762a',15,[[17,22],[17,26],[17,27],[17,25]]); b.rows('#8f2a2a',19,[[17,22],[17,21]]); b.rows('#d4562f',21,[[17,23],[17,24],[17,21]]); }
    else { b.rows('#f0762a',16,[[17,22],[17,26],[17,27]]); b.rows('#d4562f',19,[[17,26],[17,23]]); }
    if(hurt) { b.line(INK,9,12,14,16); b.line(INK,14,12,9,16); }
    else { b.oval('#ffffff',12,14,3,3); b.dot(INK,13,13,3,4); b.dot('#ffffff',13,13,1,1); }
    for(let i=0;i<8;i++) b.dot('#8a4a12',7+i,8+Math.floor(i/2),1,2);                // one cross eyebrow
    b.rows('#f2c84b',-2,[[2,2],[2,2],[2,3]]);                                       // the crown
    for(const x of [1,8,15]) { b.rows('#f2c84b',-1,[[x,x+1],[x,x+1],[x-1,x+2],[x-1,x+2]]); b.dot('#e2543f',x,-2,2,2); }
    b.dot('#f2c84b',0,3,18,5); b.dot('#ffe99c',0,3,18,1); b.dot('#b8862a',0,7,18,1);
    b.dot('#e2543f',3,4,2,2); b.dot('#3f9fd9',8,4,2,2); b.dot('#5cbf5a',13,4,2,2);
  },
  mother(b,pose) {
    const up=pose==='throw', hurt=pose==='hurt';
    b.oval('#3e6f86',0,14,14,13); b.oval('#5b9bb0',-1,13,12,11);                    // the dome
    b.oval('#6fb83e',0,14,7,7); b.oval('#a5e060',-1,12,6,5); b.dot('#6fb83e',-4,20,9,5); // its pilot
    b.line('#6fb83e',-4,7,-6,3); b.line('#6fb83e',4,7,6,3); b.both('#dff7b8',5,2,2,2);
    if(hurt) b.both(INK,1,13,5,1); else { b.both(INK,2,12,4,4); b.both('#ff6269',3,14,2,1); b.angry(9,1); }
    b.dot(INK,-2,18,5,up||hurt?3:1);
    b.line('#c8eef4',-9,6,-11,12,2); b.dot('#c8eef4',-7,4,2,2);
    b.oval('#4b5570',0,30,27,7); b.oval('#8c9ab4',0,28,27,6); b.oval('#c6d0dc',-2,26,23,4); b.oval('#8c9ab4',0,25,14,1);
    for(let i=-3;i<4;i++) { b.oval(up?'#ff6269':i%2?'#ffd83d':'#f790a4',i*7.5,30-Math.abs(i)*.5,2,1); b.dot('#ffffff',i*7.5-1,29-Math.abs(i)*.5,1,1); }
    b.oval('#343b52',0,37,13,3); b.oval(up?'#b9ff7a':'#5d8a3c',0,38,9,2);          // where it drops from
    for(const s of [-1,1]) { b.line('#8c9ab4',s*17,35,s*20,42,2); b.oval('#c6d0dc',s*20,43,2,1); }
  }
};
const shots={
  scarecrow(b) { b.dot('#4e7a3a',-1,1,3,4); b.dot('#7fae58',0,1,1,3); b.oval('#b8501c',0,11,8,6); b.oval('#ee8a2c',-5,11,3,6); b.oval('#ee8a2c',5,11,3,6); b.oval('#ffa641',0,11,3,6); b.both(INK,2,8,3,3); b.both('#ffe064',3,9,1,1); b.dot(INK,-4,13,9,2); b.dot('#ffe064',-2,13,2,1); b.dot('#ffe064',2,13,1,1); },
  santa(b) { b.dot('#2f7d4d',-7,5,15,13); b.dot('#49a568',-7,5,11,10); b.dot('#f2c84b',-1,5,3,13); b.dot('#f2c84b',-7,9,15,3); b.both('#ffe59a',1,2,4,3); b.both('#f2c84b',2,3,2,1); b.dot('#e2543f',-5,13,3,3); b.dot('#e2543f',4,13,3,3); b.line('#6b4128',0,4,4,0); b.dot('#fff6cf',4,0,2,2); b.dot('#ff7a3c',5,1,1,1); },
  duck(b) { b.oval('#c9b48e',0,10,6,8); b.oval('#f4e6cf',-1,9,5,7); b.oval('#ffffff',-2,6,2,2); b.both(INK,1,9,2,2); b.angry(6,1); b.dot(INK,-1,13,3,1); for(const [x,y] of [[4,13],[-4,14],[3,4]]) b.dot('#c98f4a',x,y,1,1); },
  mother(b) { b.oval('#3f7d2a',0,11,7,7); b.oval('#7fd63f',-1,10,6,6); b.oval('#d8ff9a',-3,7,2,2); b.both(INK,1,9,2,3); b.dot(INK,-2,14,5,1); b.dot('#7fd63f',-6,2,2,2); b.dot('#7fd63f',5,0,2,2); }
};
// What flies about when one of them is hit or bursts.
const scraps={ scarecrow:['#f2c84b','#ee8a2c','#b8501c'], santa:['#f6f1e6','#d2413f','#49a568'], duck:['#ffe064','#f4e6cf','#e09a1c'], mother:['#b9ff7a','#c6d0dc','#3f7d2a'] };

const made={};
const body=(id,pose)=>made[id+pose]??=outlined(WIDE,TALL,3,b=>painters[id](b,pose));

export function drawBoss(c,{id,x,y,dir,age,flash,gone,beaten,throwIn,shots:air},aim,still) {
  const up=gone===undefined && throwIn<aim && air.length<2, pose=flash>0 || beaten?'hurt':up?'throw':'idle', picture=body(id,pose);
  const shake=still?0:flash>0?(Math.floor(flash*60)%2?2:-2):0, float=still?0:2*Math.round(1.5*Math.sin(age*3));
  const cx=2*Math.round(x)+shake, cy=2*Math.round(y)+float, flip=id==='duck'?dir<0:cx<180; // an arm is raised on the side of the middle
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(cx,cy);
  if(flip) c.scale(-1,1);
  if(beaten && !still) c.rotate(Math.round(gone*9)*.18);
  c.drawImage(picture,-WIDE,-TALL,2*WIDE,2*TALL);
  c.restore();
  if(beaten) for(let i=0;i<7;i++) { const t=(gone*1.6+i/7)%1; c.globalAlpha=.7*(1-t); c.fillStyle=i%2?'#cfc3bd':'#8d8288'; const r=2*Math.round(3+5*t); c.fillRect(cx+14*Math.sin(i*2.4)-r,cy+20+60*t-r,2*r,2*r); }
  c.globalAlpha=1;
}
export function drawShot(c,id,{x,y,left,hard,age,n},size,still) {
  const picture=(made['shot'+id]??=outlined(24,22,1,shots[id])), s=2*size, cx=Math.round(2*x), cy=Math.round(2*y);
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(cx,cy);
  if(!still) c.rotate(Math.round(6*Math.sin(age*3+n))*.06);
  c.drawImage(picture,Math.round(-12*s),Math.round(-11*s),Math.round(24*s),Math.round(22*s));
  c.restore();
  if(!hard) return;
  // A hard one wears two iron bands, one for each shot it takes.
  for(let i=0;i<left;i++) { const r=Math.round((14+4*i)*size*1.6); c.fillStyle=i?'#c6d0dc':'#ffcb57'; for(let k=0;k<20;k++) { const a=k*Math.PI/10+(still?0:age*(i?-1:1)); if(k%5<3) c.fillRect(Math.round(cx+Math.cos(a)*r)-2,Math.round(cy+Math.sin(a)*r)-2,4,4); } }
}
export function burstShot(c,{id,x,y,age,big}) {
  const lasts=big?.9:.5;
  if(age>lasts) return;
  for(let i=0;i<(big?34:16);i++) {
    const a=i*2.4, v=(big?70:45)+i*37%60, s=i%3?4:6;
    c.globalAlpha=Math.min(1,(lasts-age)*5);
    c.fillStyle=scraps[id][i%3];
    c.fillRect(2*Math.round((2*x+Math.cos(a)*v*age*1.6)/2),2*Math.round((2*y+Math.sin(a)*v*age*1.6+150*age*age)/2),s,s);
  }
  c.globalAlpha=1;
}
// Its name, what is left of it, and under it the time it still stays.
export function bossBar(c,name,share,time) {
  const w=200, x=180-w/2, y=22;
  for(const [i,j] of [[-2,0],[2,0],[0,-2],[0,2],[2,2],[0,0]]) text(c,name,180+i,6+j,2,i||j?INK:'#fff4d7','center');
  c.fillStyle=INK; c.fillRect(x-2,y-2,w+4,14);
  c.fillStyle='#534749'; c.fillRect(x,y,w,6);
  c.fillStyle=share>.5?'#ff6269':share>.25?'#ff8a3c':'#ffcb57'; c.fillRect(x,y,2*Math.ceil(w/2*Math.max(0,share)),6);
  c.fillStyle='#8fd3ff'; c.fillRect(x,y+8,2*Math.ceil(w/2*Math.max(0,time)),2);
}
