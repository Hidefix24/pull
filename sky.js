// Everything above the landscape: clouds, thin air, space. All in canvas pixels; `off` is how far the landscape has slid down.
const smooth=k=>{ const t=Math.max(0,Math.min(1,k)); return t*t*(3-2*t); };
// Colour of the air at a height in game pixels. The first one is the upper edge of the landscape.
const air=[[0,[36,56,83]],[350,[38,72,122]],[750,[27,46,104]],[1150,[14,20,58]],[1600,[6,7,24]],[2600,[3,3,11]]];
function shade(h) {
  const j=air.findIndex(([at])=>at>=h);
  if(j<1) return `rgb(${air.at(j?-1:0)[1]})`;
  const [a,from]=air[j-1], [b,to]=air[j], k=(h-a)/(b-a);
  return `rgb(${from.map((v,i)=>Math.round(v+(to[i]-v)*k))})`;
}
let seed=77;
const rand=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor(n*seed/4294967296); };
const sheet=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
function oval(c,color,x,y,w,h) {
  c.fillStyle=color;
  for(let j=-h;j<=h;j++) { const r=Math.round(w*Math.sqrt(1-(j/(h+.2))**2)); c.fillRect(Math.round(x)-r,Math.round(y)+j,2*r+1,1); }
}
function cloud(r,tones) {
  const art=sheet(r*3+30,r+24), c=art.getContext('2d'), x=art.width/2, y=art.height*.62;
  const puffs=Array.from({length:16},()=>{ const dx=rand(2*r)-r, h=Math.round((r-Math.abs(dx))*.27)+3; return [x+dx,y-h*.7,rand(12)+h+4,h]; });
  tones.forEach((color,i)=>{ for(const [a,b,w,h] of puffs) oval(c,color,a,b+[-3,1,5][i],w,h); });
  return art;
}
// Sprites: one letter per block of two pixels.
const colors={w:'#fff4d7',g:'#a9b4c6',d:'#4b5570',k:'#161a2b',r:'#e2543f',o:'#ffb23e',b:'#3f79c9',c:'#8fd3ff',n:'#6b4128',y:'#ffe08a'};
const sprites={
  deer:['           n  n','          nn nn','           nnn ','          nnnk ','  w       nnnnr',' nnnnnnnnnnn   ','nnnnnnnnnnnn   ',' nnnnnnnnnn    ',' nnwwwwwnnn    ','  nn     nn    ','  n       n    ','  k       k    '],
  deerRun:['           n  n','          nn nn','           nnn ','          nnnk ','  w       nnnnr',' nnnnnnnnnnn   ','nnnnnnnnnnnn   ',' nnnnnnnnnn    ',' nnwwwwwnnn    ','nn nn  nn nn   ','n   n  n   n   ','k   k k     k  '],
  sleigh:['       rrr          ','     wrrrrr         ','      wwwwww        ','      yyyky         ','     wwwwww r       ','  nn rwwwwrrr       ','nnnn rrwwrr         ','nnnnnrrrrrrr        ','nnnnnrrrrrrr     rr ','rrrrrrrrrrrr    rr  ','royoyoyoyoyrrrrrrr  ',' rrrrrrrrrrrrrrrr   ',' rrrrrrrrrrrrrr     ','  d    d    d    d  ','dddddddddddddddddd  '],
  balloon:['    rrwwrr    ','  rrrwwwwrrr  ',' rrrrwwwwrrrr ',' rrrrwwwwrrrr ',' rrrrwwwwrrrr ','  rrrwwwwrrr  ','   rrwwwwrr   ','    rrwwrr    ','     d  d     ','     d  d     ','     nnnn     ','     nnnn     '],
  plane:['  bb                       ','  bbb        gg            ','  wwwwwwwwwwwwwwwwwwwwwww  ',' wwwcwcwcwcwcwcwcwcwcwcwkw ','  ggggggwwwwwwwgggggggggg  ','       ggwwww              ','      gggdd                ','     ggg                   '],
  probe:['  wwww  ',' wwwwww ','wwwwwwww','wwwwwwwg','wwwwwwgg',' wwwwgg ','  wwgg  ','   gg   ','   d    ','   d    ','   d    ','  rrr   ','  www   '],
  satellite:['bcbcbc  ww  cbcbcb','cbcbcb oooo bcbcbc','bcbcbcdoyyodcbcbcb','cbcbcb oooo bcbcbc','bcbcbc  gg  cbcbcb','        d         ','       www        '],
  station:['bcb bcb          bcb bcb','cbc cbc          cbc cbc','bcb bcb   wwww   bcb bcb','cbc cbc   wggw   cbc cbc','ddddddddddddddddddddddddd','bcb bcb wwwwwwww bcb bcb','cbc cbc wgwggwgw cbc cbc','bcb bcb   oooo   bcb bcb','cbc cbc    ww    cbc cbc'],
};
// flip: the other way round.
export function sprite(ctx,name,x,y,k=2,flip=false) {
  sprites[name].forEach((line,j)=>{ const row=flip?[...line].reverse():line; for(let i=0;i<row.length;i++) if(row[i]!==' ') { ctx.fillStyle=colors[row[i]]; ctx.fillRect(Math.round(x)+i*k,Math.round(y)+j*k,k,k); } });
}
// What there is to meet on the way: height in game pixels, place, and speed across.
const sights=[['balloon',330,250,4],['plane',560,20,34],['probe',900,70,-3],['satellite',1500,40,14],['station',2150,200,-9],['satellite',2900,90,18]];

let art=null;
function paint() {
  const low=['#ffd9b8','#d9a7a4','#8d7f9c'], high=['#e8eefc','#a9bbdd','#6f83b3'];
  const shapes=[cloud(62,low),cloud(44,low),cloud(80,low),cloud(70,high),cloud(48,high)];
  const clouds=Array.from({length:34},(_,i)=>{
    const h=90+i*19+rand(24);
    return {shape:shapes[h<400?rand(3):3+rand(2)],h,x:rand(420)-90,near:i%3===0?1.3:i%3===1?1:.8,drift:3+rand(7),thin:h>430};
  });
  const stars=Array.from({length:190},(_,i)=>({x:rand(360),y:rand(620),size:i%13===0?2:1,color:['#fff4d7','#cfe0ff','#ffd9b0'][i%3],phase:rand(60)/10}));
  const moon=sheet(92,92), c=moon.getContext('2d');
  oval(c,'#8f93a8',46,46,44,44); oval(c,'#d9d7d0',43,43,41,41); oval(c,'#f4efe0',38,38,33,33);
  for(const [x,y,r] of [[30,28,8],[54,40,11],[34,58,7],[62,62,6],[22,44,4],[48,20,4],[70,34,4]]) { oval(c,'#a7a6ad',x,y,r,Math.round(r*.85)); oval(c,'#c4c1bd',x+1,y+2,r-2,Math.round(r*.6)); }
  const saturn=sheet(120,70), s=saturn.getContext('2d');
  const ring=(from,to)=>{ for(let x=-58;x<58;x++) for(let y=-34;y<34;y++) { const a=x*.94+y*.34, b=(-x*.34+y*.94)/.3, d=Math.hypot(a,b); if(d>34 && d<56 && b>from && b<=to) { s.fillStyle=d>47?'#b58f63':d>44?'#4a3a3c':'#e8c88e'; s.fillRect(60+x,35+y,1,1); } } };
  ring(-99,0);
  oval(s,'#a8744a',60,35,24,24); oval(s,'#dba763',58,33,22,21); oval(s,'#f3cf8e',55,29,15,13);
  for(const y of [26,38,45]) { s.fillStyle='#b9824f'; const r=Math.round(Math.sqrt(22**2-(y-34)**2)); s.fillRect(59-r,y,2*r,2); }
  ring(0,99);
  return {clouds,stars,moon,saturn};
}

export function drawSky(ctx,off,time) {
  art??=paint();
  const cam=off/2;
  const sky=ctx.createLinearGradient(0,0,0,540);
  for(let i=0;i<=6;i++) sky.addColorStop(i/6,shade((off-90*i)/2));
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,360,540);
  const night=smooth((cam-450)/750);
  if(night) for(const {x,y,size,color,phase} of art.stars) {
    ctx.globalAlpha=night*(size>1?.75+.25*Math.sin(time*2+phase):.75);
    ctx.fillStyle=color;
    ctx.fillRect(x,(y+off*.05)%560|0,size,size);
  }
  ctx.globalAlpha=1;
  // Far away things hardly move while we climb.
  if(cam>1150) ctx.drawImage(art.moon,238,Math.round(Math.min(150,-95+(cam-1150)*.42)));
  if(cam>1900) ctx.drawImage(art.saturn,24,Math.round(Math.min(190,-75+(cam-1900)*.34)));
  // Now and then a shooting star.
  const t=time%7;
  if(night>.6 && t<.5) for(let i=0;i<14;i++) {
    const n=Math.floor(time/7)*97%240;
    ctx.globalAlpha=(1-i/14)*(1-t*2)*night;
    ctx.fillStyle='#fff4d7';
    ctx.fillRect(Math.round(60+n+(t*300-i*5)),Math.round(50+n%130+(t*150-i*2.5)),2,2);
  }
  ctx.globalAlpha=1;
  const round=smooth((cam-850)/850);
  if(round) earth(ctx,560-135*round,round,time);
  for(const {shape,h,x,near,drift,thin} of art.clouds) {
    const y=(off-2*h)*near+120*(1-near);
    if(y<-80 || y>540) continue;
    ctx.globalAlpha=thin?.38:near>1?.9:.72;
    ctx.drawImage(shape,Math.round((x+drift*time+260)%(620)-260),Math.round(y));
  }
  ctx.globalAlpha=1;
  for(const [name,h,x,speed] of sights) {
    const y=off-2*h+170;
    if(y>-40 && y<540) sprite(ctx,name,((x+speed*time)%440+440)%440-60,y+4*Math.sin(time+h));
  }
}

// The round Earth below us, with its thin blue shell.
function earth(ctx,top,k,time) {
  const R=620, y=top+R;
  ctx.globalAlpha=k;
  const shell=ctx.createRadialGradient(180,y,R-6,180,y,R+46);
  shell.addColorStop(0,'#a9e4ffff'); shell.addColorStop(.14,'#5fb4ffb0'); shell.addColorStop(.5,'#2f6fd050'); shell.addColorStop(1,'#1a3a9000');
  ctx.fillStyle=shell;
  ctx.fillRect(0,Math.max(0,top-50),360,600);
  for(let j=Math.floor(top);j<540;j+=2) {
    const deep=j-top, r=Math.sqrt(Math.max(0,R*R-(y-j)**2));
    ctx.fillStyle=deep<4?'#c9f1ff':deep<10?'#79c4f2':deep<26?'#3f86cc':deep<60?'#2b62a8':'#1f4a87';
    ctx.fillRect(Math.round(180-r),j,Math.round(2*r),2);
  }
  for(let i=0;i<26;i++) {
    const x=((i*83+time*3)%460)-50, edge=y-Math.sqrt(Math.max(0,R*R-(x+20-180)**2)), j=edge+12+i*37%100;
    ctx.fillStyle=i%4===1?'#4f8a5c':'#dff1fb';
    ctx.globalAlpha=k*(i%4===1?.75:.6);
    if(j<540) ctx.fillRect(Math.round(x),Math.round(j),24+i*13%40,i%3?2:4);
  }
  ctx.globalAlpha=1;
}
