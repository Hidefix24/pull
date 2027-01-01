// What a thing does when it is hit or blows up: gifts that fly out, cream on the picture, a disco sky. Only for the eye: nothing here can be shot, bought or lost.
// All in canvas pixels; the gifts live in the world, cream and disco on the screen.
import { text } from './type.js';
import { LAND_Y } from './sim.js';

const smooth=k=>{ const t=Math.max(0,Math.min(1,k)); return t*t*(3-2*t); };
// One letter per block of two pixels.
const colors={k:'#1b1d2c',w:'#ffffff',c:'#fff4d7',y:'#ffd83d',a:'#d18d10',l:'#ffec85',o:'#f4731e',r:'#cf3c3a',h:'#ff9d7c',d:'#6b1a26',
  b:'#3563b4',f:'#93bdf0',s:'#c6d0dc',p:'#f790a4',q:'#c2456a',t:'#efdcae',u:'#b59468',n:'#8a6d4a',g:'#467e26',v:'#8fcc52',j:'#2c3241',m:'#7a48bb'};
const shapes={
  canopy:['      kkkkkkk      ','    kkrwrrrwrkk    ','   krrwwrrrwwrrk   ',' krrrwwrrrrrwwrrrk ','krrrwwwrrrrrwwwrrrk','krrrwwwrrrrrwwwrrrk','kkkkkkkkkkkkkkkkkkk',
    ' k               k ','  k             k  ','   k           k   ','    k         k    ','     k       k     '],
  chick:['    kkkkk    ','   kylyyyk   ','  kylyyyyyk  ','  kykyyykyk  ','  kykyyykyk  ','  kyyoooyyk  ',' kkyyyoyyykk ','kyykyyyyykyyk',' kkyyyyyyykk ','  kayyyyyak  ','   kaaaaak   ','    okkko    ','   oo   oo   '],
  message:[' kkkkkkkkkkk ','kcccccccccccu','kuuuuuuuuuutk',' kcccccccctk ',' kcnnnnnnctk ',' kcccccccctk ',' kcnnnnnnctk ',' kcccccccctk ',' kcnnncrrctk ',' kcccccrrctk ','kuuuuuuuuuutk','kcccccccccccu',' kkkkkkkkkkk '],
  wing:['kk       ','kwkk     ','kwwwkk   ',' kwwwwkk ',' kswwwwwk','  kkswwwk','    kksk ','      k  '],
  bow:['kkk           kkk','krrkk       kkrrk','krhrrkkkkkkkrrhrk','krrhrrkrhrkrrhrrk','krddrrkrrrkrrddrk','krrrrrkrdrkrrrrrk','krrrrkkkkkkkrrrrk','krrkk       kkrrk','kkk           kkk'],
  slice:['kkkkkkkkkkkkkkkkk','kgwrrrrrrrrrrrwgk','kgwrrkrrkrrkrrwgk',' kgwrrrrrrrrrwgk ',' kgvwrrkrrkrrwgk ','  kgvwrrrrrwvgk  ','   kgvwwwwwvgk   ','    kkgggggkk    ','      kkkkk      '],
  sardine:['   kk    ','  kbsk   ',' kbbswk  ',' kbkswk  ','kbbbswwk ','kbbkswwk ','kbbbfwwkk','kbbbfwwsk','kbbbfwwkk',' kbbfwk  ',' kbbfwk  ','  kbsk   ','  kbsk   ',' kbbssk  ','kbbkkssk ','kbk  ksk ','kk    kk '],
  tooth:[' kkk kkk ','kwwwkwwwk','kwwwwwwsk','kwwwwwwsk','kwwwwwwsk',' kwwwwsk ',' kwwkwsk ',' kwk kwk ',' kwk ksk ','  k   k  '],
  jaw:['  kkkkkkkkkkkkk  ',' kppppppppppppqk ','kpwwpppppppppppqk','kpppppppppppppqqk','kwwkwwkwwwkwwkwsk','kwwkwwkwwwkwwkwsk',' kk kk kkk kk kk '],
  casing:[' kkkkkkkk ',' kddddddk ',' klyyyaak ',' klyyyakk ',' klyyakk  ',' klyyk    ',' klyyak   ',' klyk     ',' klyyak   ',' klyyk    ',' klyyakk  ',' klyyyakk ',' klyyyaak ','kkkkkkkkkk','klyyyyyaak','kkkkkkkkkk'],
  feather:['       kkk','     kklak','    kclayk','   kcclayk','  kkclayyk','  kccaykk ',' kcclayk  ',' kkclayyk ',' kccayyk  ',' kclaykk  ',' kkcak    ','  kak     ',' kak      ',' kk       '],
  toast:[' kkkkkkkk ','kddddddddk','kdttttttdk','kdtccttcdk','kdttttttdk',' kttcttk  '.slice(0,10),' kttttttk ',' kdttttdk ',' kddddddk ','  kkkkkk  '],
  note:['    kkkk ','    kwwwk','    kwkwk','    kwkkk','    kwk  ','    kwk  ',' kkkkwk  ','kwwwwwk  ','kwwwwwk  ','kwwwwk   ',' kkkk    '],
  sock:[' kkkkkk  ',' krrrrk  ',' kwwwwk  ',' krrrrk  ',' kwwwwk  ',' krrrrkk ',' kwwwwwwk',' krrrrrrk','  kkkkkk '],
  coin:['  kkkk  ',' kyyyyk ','kylllyak','kylyyyak','kylyyyak','kyyyyaak',' kaaaak ','  kkkk  '],
  candy:['k      k','kk    kk','kqkkkkqk',' kpwppk ',' kppppk ','kqkkkkqk','kk    kk','k      k'],
  goldEgg:['  kkk  ',' klyyk ',' klyyk ','klyyyak','klyyyak','kyyyyak','kyyyaak',' kaaak ','  kkk  '],
  plate:[' kkkkkkkk ','kwsssssssk','kswssssssk','kskssssksk',' ksssssjk ',' kssssjjk ','  kjjjjk  ','   kkkk   '],
  penguin:['    kkkk   ','   kjjjjk  ','  kjwjjwjk ','  kjkjjkjk ','  kjjoojjk ',' kjjwwwwjjk',' kjwwwwwwjk','kjkwwwwwwkjk'.slice(0,11),' k kwwwwk k','   kwwwwk  ','   koookook'.slice(0,11)],
  lobster:['kk       kk','krk     krk','kkrk   krkk',' krrk krrk ','  krkkkrk  ','  krwrwrk  ',' krrrrrrrk ','k krrrrrk k',' k krrrk k ','   krrrk   ','  krrkrrk  ','  kk k kk  '],
  alien:['   kkkkk   ','  kvvvvvk  ',' kvvvvvvvk ',' kvkkvkkvk ',' kvkkvkkvk ','  kvvvvvk  ','   kvkvk   ','  kmmmmmk  ',' kvkmmmkvk ',' kk kmk kk ','   kk kk   '],
  puff:['  www  ',' wwwww ','wwwwwfw','wwwwwwf','wwwwfff',' wffff ','  fff  '],
  ember:['  o  ',' oyo ','oylyo',' oyo ','  o  '],
  drop:['  k  ',' kyk ',' klk ','klyyk','klyak','kyaak',' kkk '],
};
// Turned by quarters, so that the blocks stay square.
const quarter=rows=>[...rows[0]].map((_,i)=>rows.map(row=>row[i]).reverse().join(''));
const turned={};
const grid=(name,turns)=>turned[name+turns]??=turns?quarter(grid(name,turns-1)):shapes[name];
// Round x,y. bend: how far each row is pushed sideways, in blocks. flip: 1 left to right, 2 upside down.
function sprite(c,name,x,y,{turns=0,flip=0,bend=()=>0}={}) {
  const rows=grid(name,turns&3), wide=rows[0].length, high=rows.length, left=Math.round(x)-wide, top=Math.round(y)-high;
  rows.forEach((row,j)=>{
    const at=flip&2?high-1-j:j, push=2*Math.round(bend(at));
    for(let i=0,n;i<wide;i+=n) {
      for(n=1;row[i+n]===row[i];n++);
      if(row[i]===' ') continue;
      c.fillStyle=colors[row[i]];
      c.fillRect(left+2*(flip&1?wide-i-n:i)+push,top+2*at,2*n,2);
    }
  });
}

const span=(from,to)=>from+Math.random()*(to-from);
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i,i*2.4+Math.random()));
// Thrown out from the rim of the thing, which would hide them at its centre.
const thrown=(kind,x,y,a,out,speed,pull,life)=>({kind,x:x+Math.cos(a)*out,y:y+Math.sin(a)*out,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-60,pull,age:0,life,seed:Math.random()*6});
const inwards=x=>x<180?1:-1;

const word=(str,x,y)=>({kind:'word',str,x:Math.max(90,Math.min(270,x+84*inwards(x))),y:y-8,vx:0,vy:-24,pull:0,age:0,life:.8,seed:0});
const bits=(name,n,x,y,pull=300,speed=[80,190],life=1.8)=>many(n,(i,a)=>({...thrown('bit',x,y,a,20,span(...speed),pull,life),name}));
// Someone who was inside and leaves by parachute.
const leaves=(name,x,y)=>({kind:'jumper',name,x,y,vx:9*inwards(x),vy:42,pull:0,age:0,life:5,seed:0});
// Most of the harder things: a cry, a sound, and what they throw out at each hit and at the end.
const throws=(sound,cry,name,few,lots,...how)=>({x,y,gone})=>({sound,extras:[...bits(name,gone?lots:few,x,y,...how),...cry?[word(cry,x,y)]:[]]});
const escape=(make,who)=>how=>{ const r=make(how); return how.gone?{...r,extras:[...r.extras,leaves(who,how.x,how.y)]}:r; };

const answers={
  brick:throws('clack','OUILLE !','plate',0,0),
  gnome:throws('grumble','GRRR !','plate',0,0),
  toaster:throws('sparkle','DING !','toast',2,8),
  pot:({x,y,gone,first})=>({sound:first||gone?'splat':'clack',extras:[...bits('drop',gone?10:4,x,y,420),...gone?[{kind:'bit',name:'lobster',x,y,vx:40*inwards(x),vy:-190,pull:260,age:0,life:2.4,seed:0}]:[]]}),
  toilet:throws('splat','PLOUF !','puff',5,16,200,[60,170],1.3),
  cow:throws('moo','MEUH !','puff',3,12,-30,[40,120],1.2),
  extinguisher:throws('hiss',null,'puff',7,22,-20,[50,170],1.4),
  pickle:throws('clack','EN GARDE !','plate',1,7),
  pinata:throws('sparkle',null,'candy',4,22,260),
  fridge:escape(throws('clack',null,'puff',2,10,60),'penguin'),
  piano:throws('piano',null,'note',2,12,-60,[40,120]),
  washer:throws('splat',null,'sock',2,12,240),
  safe:throws('coins',null,'coin',3,18),
  jukebox:throws('combo',null,'note',3,16,-60,[40,130]),
  slot:throws('coins','JACKPOT !','coin',4,24),
  anvil:throws('bell','CLONG !','ember',5,16,300),
  bell:throws('bell','DONG !','note',0,8,-40),
  chicken:throws('quack','COT COT !','goldEgg',1,8),
  meteorite:throws('grumble',null,'ember',7,26,120,[60,200]),
  satellite:throws('beep','AU SECOURS !','ember',2,14,120),
  saucer:escape(throws('beep','?!','ember',3,18,120),'alien'),
  bauble:throws('sparkle','DRING !','candy',2,12),
  snowman:throws('splat','BRRR !','puff',4,16,120,[50,150],1.3),
  plush:throws('quack','COUIC !','sardine',1,7,260),
  egg:({x,y,gone})=>({sound:'chick',extras:gone
    ?[{kind:'chick',x,y,vx:9*inwards(x),vy:42,pull:0,age:0,life:5,seed:0}]
    :many(7,(i,a)=>thrown('drop',x,y,a,18,span(60,130),420,1.2))}),
  pie:()=>({sound:'splat',cream:true,extras:[]}),
  bottle:({x,y,first})=>({extras:first?[{kind:'message',x,y:y-10,vx:34*inwards(x),vy:-75,pull:-20,age:0,life:3,seed:0}]:[]}),
  melon:({x,y,gone,first})=>({sound:'splat',extras:[
    ...first?[{kind:'bow',x:x+22*inwards(x),y:y-6,vx:55*inwards(x),vy:-70,pull:190,age:0,life:2.5,seed:0}]:[],
    ...gone?[...many(6,(i,a)=>thrown('slice',x,y,a,14,span(90,170),260,2)),...many(12,(i,a)=>thrown('pip',x,y,a,8,span(80,230),380,1.4))]:[]]}),
  duck:({x,y,gone})=>({sound:'quack',extras:[
    ...many(gone?12:4,(i,a)=>thrown('feather',x,y,a,26,span(35,gone?120:70),75,1.8)),
    word('COIN',x,y)]}),
  can:({x,y,gone})=>({sound:'splat',extras:many(gone?6:2,i=>{
    const side=gone?(i-2.5)/2.5:i?1:-1;
    return {kind:'sardine',x:x+side*(gone?44:26),y:y+span(-12,12),vx:side*span(14,30),vy:-span(110,170),pull:-40,age:0,life:2.4,seed:i*1.7};
  })}),
  teeth:({x,y,gone})=>({sound:'clack',extras:gone
    ?many(12,(i,a)=>thrown('tooth',x,y,a,16,span(80,190),330,1.8))
    :[{kind:'jaws',x:x+22*inwards(x),y:y-10,vx:80*inwards(x),vy:-120,pull:260,age:0,life:1.8,seed:0},{kind:'casing',x:x-24*inwards(x),y:y-6,vx:-95*inwards(x),vy:-150,pull:330,age:0,life:1.6,seed:0}]}),
  disco:({x,y,gone})=>({sound:'sparkle',disco:true,extras:gone?many(20,(i,a)=>thrown('shard',x,y,a,20,span(25,130),35,span(2,3))):[]}),
};
// first: nothing had hit it before. gone: this hit, or the fire, blew it up.
// gold: coins fall out of it as well, a few at each hit and a shower at the end.
export function react(id,how) {
  const r=answers[id]?.(how) ?? {extras:[]};
  return how.gold?{...r,extras:[...r.extras,...bits('coin',how.gone?26:6,how.x,how.y,420,[60,170],2.2)]}:r;
}

// shortcut: past 80 the oldest vanish at once, fade them if it ever shows.
export const addExtras=(list,more)=>[...more.some(e=>e.kind==='word')?list.filter(e=>e.kind!=='word'):list,...more].slice(-80);
export function advanceExtras(list,dt) {
  for(const e of list) { e.age+=dt; e.vy+=e.pull*dt; e.x+=e.vx*dt; e.y+=e.vy*dt; }
  return list.filter(e=>e.age<e.life && e.y<2*LAND_Y); // the tall grass takes what comes down
}

const paint={
  chick(c,{x,y,age}) {
    const sway=Math.sin(age*2.4), px=x+7*sway;
    sprite(c,'canopy',px,y-25,{bend:j=>j>6?-(j-6)*sway*.25:0});
    sprite(c,'chick',px-3*sway,y,{flip:age%.5<.25?1:0});
  },
  bit(c,{name,x,y,age,seed}) { sprite(c,name,x,y,{turns:['note','puff','lobster'].includes(name)?0:Math.floor(seed+age*5)}); },
  jumper(c,{name,x,y,age}) {
    const sway=Math.sin(age*2.4), px=x+7*sway;
    sprite(c,'canopy',px,y-25,{bend:j=>j>6?-(j-6)*sway*.25:0});
    sprite(c,name,px-3*sway,y,{flip:age%.5<.25?1:0});
  },
  message(c,{x,y,age}) {
    const flip=age%.24<.12?2:0, py=y+3*Math.sin(age*8);
    sprite(c,'wing',x-20,py+(flip?7:-7),{flip});
    sprite(c,'wing',x+20,py+(flip?7:-7),{flip:flip+1});
    sprite(c,'message',x,py);
  },
  bow(c,{x,y,age}) { sprite(c,'bow',x,y,{bend:j=>(j-4)*.3*Math.sin(age*7)}); },
  slice(c,{x,y,age,seed}) { sprite(c,'slice',x,y,{turns:Math.floor(seed+age*5)}); },
  pip(c,{x,y}) { c.fillStyle=colors.k; c.fillRect(Math.round(x)-2,Math.round(y)-3,4,6); c.fillStyle=colors.u; c.fillRect(Math.round(x)-2,Math.round(y)-3,2,2); },
  sardine(c,{x,y,vx,age,seed}) {
    // The tail beats most; bubbles stay behind.
    sprite(c,'sardine',x,y,{flip:vx<0?1:0,bend:j=>Math.sin(age*13+seed-j*.45)*j*.11});
    for(let i=0;i<2;i++) { const t=(age*1.3+i*.5+seed)%1, s=i?4:6, bx=Math.round(x+(i?9:-9)+4*Math.sin(t*6)), by=Math.round(y+20+26*t); c.fillStyle=colors.w; c.fillRect(bx,by,s,s); c.fillStyle=colors.f; c.fillRect(bx+2,by+2,s-2,s-2); }
  },
  tooth(c,{x,y,age,seed}) { sprite(c,'tooth',x,y,{turns:Math.floor(seed+age*6)}); },
  jaws(c,{x,y,age}) {
    const open=Math.round(4*Math.abs(Math.cos(age*15)));
    c.fillStyle=colors.d; c.fillRect(Math.round(x)-13,Math.round(y)-4-open,26,8+2*open);
    sprite(c,'jaw',x,y-6-open);
    sprite(c,'jaw',x,y+6+open,{flip:2});
  },
  casing(c,{x,y,age}) { sprite(c,'casing',x,y,{turns:Math.floor(age*7)}); },
  feather(c,{x,y,age,seed}) { const sway=Math.sin(age*4+seed); sprite(c,'feather',x+9*sway,y,{flip:sway>0?1:0}); },
  drop(c,{x,y}) { sprite(c,'drop',x,y); },
  // A star of light that slowly opens and closes.
  shard(c,{x,y,age,seed}) {
    const px=Math.round(x), py=Math.round(y), s=2*Math.round(2+2.5*Math.abs(Math.sin(age*2.5+seed)));
    c.fillStyle=['#ffb4ea','#a8e6ff','#ffe9a0'][Math.floor(seed)%3];
    c.fillRect(px-s,py-1,2*s,2); c.fillRect(px-1,py-s,2,2*s);
    c.fillStyle=colors.w; c.fillRect(px-3,py-3,6,6);
  },
  word(c,{str,x,y}) {
    const px=Math.round(x), py=Math.round(y);
    for(const [i,j] of [[-2,0],[2,0],[0,-2],[0,2],[2,2],[0,0]]) text(c,str,px+i,py+j,3,i||j?colors.k:colors.y,'center');
  },
};
export function drawExtra(c,extra) {
  if(extra.kind!=='word') c.globalAlpha=Math.max(0,Math.min(1,(extra.life-extra.age)*4)); // its outline would show through
  paint[extra.kind](c,extra);
  c.globalAlpha=1;
}

// Thick cream thrown at the picture: x and y of each dollop, its size, how far it runs down.
const dollops=[[4,40,40,0],[52,8,34,16],[102,0,24,8],[0,120,34,40],[14,196,26,60],[0,290,38,30],[8,372,28,50],[0,470,42,20],[48,520,24,6],
  [356,30,44,0],[300,6,32,20],[252,0,22,10],[360,112,30,50],[348,180,28,36],[360,262,34,56],[350,350,30,30],[360,440,40,24],[322,522,26,4]];
export function drawCream(c,age) {
  if(age>=2) return;
  const size=smooth(age/.12)*(1-smooth((age-1.6)/.4)), run=smooth((age-.3)/1.7);
  // First the shaded rims of all, then the cream, so that they melt into one another.
  const blob=(x,y,r)=>{ for(let j=-2*Math.floor(r/2);j<=r;j+=2) { const h=2*Math.round(Math.sqrt(r*r-j*j)/2); if(h) c.fillRect(x-h,2*Math.round(y/2)+j,2*h,2); } };
  for(const [color,off,by] of [['#b09ba0',0,0],['#fbf4e8',4,-2],['#ffffff',14,-5]]) {
    c.fillStyle=color;
    for(const [x,y,full,down] of dollops) {
      const r=full*size-off;
      blob(x,y+by,r);
      // It runs down in a drip, thin above and round at its end.
      const px=2*Math.round((x<180?x+full*.3:x-full*.3)/2), wide=full*.42*size-off, from=2*Math.round((y+full*.7*size+by)/2), long=2*Math.round(.8*down*run), w=2*Math.round(wide*.35);
      if(off===14 || wide<=0) continue;
      if(w) c.fillRect(px-w,from,2*w,long);
      blob(px,from+long,wide);
    }
  }
}

// A mirror ball lights the whole country. The colour turns once in eight seconds. glow: 0 to 1, fades it in and out.
const tints=[[122,47,176],[47,85,192],[31,125,150],[176,58,140]];
export function drawDisco(c,time,calm,glow=1) {
  const t=calm?0:time, k=t/2%4, from=tints[Math.floor(k)], to=tints[(Math.floor(k)+1)%4];
  c.globalAlpha=.5*glow;
  c.fillStyle=`rgb(${from.map((v,i)=>Math.round(v+(to[i]-v)*(k%1)))})`;
  c.fillRect(0,0,360,540);
  // Its spots wander over sky and field, wider at the sides as on a ball.
  for(let j=0;j<9;j++) for(let i=0;i<8;i++) {
    const a=(((i+j%2*.5)/8+t*.035*(j%2?1:-1))%1+1)%1*Math.PI, x=180-215*Math.cos(a), w=6+2*Math.round(4*Math.sin(a));
    c.globalAlpha=(.3+.25*Math.sin(a))*glow;
    c.fillStyle=['#ffd6f4','#c9f1ff','#fff2bd'][(i+j)%3];
    c.fillRect(Math.round(x-w/2),24+j*60+(i%2?8:0),w,8);
  }
  c.globalAlpha=1;
}
