// The first screen: the workshop by lamplight, the chosen gun coming apart over the drawing board, and the way into the game.
import { pistol } from './art.js';
import { text, button, measure, panel, armsRow } from './type.js';
import { THINGS } from './sim.js';
import { createClay, advance, drawClay } from './clay.js';
import { drawLogo } from './logo.js';

const ink='#1a1119', cream='#fff4d7', gold='#ffcb57';
const PLAY={x:40,y:468,w:164,h:50}, MODE={x:219,y:468,w:101,h:50}, THING={x:40,y:530,w:164,h:44}, PLACE={x:219,y:530,w:101,h:44}, ARMS=590;
const calm=matchMedia('(prefers-reduced-motion: reduce)');

let room=null;
function paint() {
  const art=Object.assign(document.createElement('canvas'),{width:360,height:640}), c=art.getContext('2d');
  let seed=19;
  const rand=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor(n*seed/4294967296); };
  const box=(color,x,y,w,h)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
  const light=(x,y,r,stops)=>{ const g=c.createRadialGradient(x,y,8,x,y,r); stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s)); c.fillStyle=g; c.fillRect(0,0,360,640); };
  box('#141116',0,0,360,640);
  light(180,275,300,['#6d5138','#3d2f2a','#1d181c','#120f14']);
  // The drawing board: squared paper, a target, and the measures of the gun.
  for(let i=4;i<360;i+=16) box((i-4)%64?'#ffd9940a':'#ffd99418',i,0,1,432);
  for(let i=0;i<432;i+=16) box(i%64?'#ffd9940a':'#ffd99418',0,i,360,1);
  for(const [r,color] of [[126,'#ffd99438'],[84,'#ffd99422']]) for(let i=0;i<r*3;i++) {
    const a=i/(r*3)*2*Math.PI;
    if(i%9<6) box(color,Math.round(180+r*Math.cos(a)),Math.round(288+r*Math.sin(a)),1,1);
  }
  for(let i=0;i<4;i++) { const [x,y]=[[180,150],[180,418],[42,288],[312,288]][i]; box('#ffd99466',x-(i>1?6:0),y-(i>1?0:6),i>1?13:1,i>1?1:13); }
  box('#ffd99440',30,414,300,1);
  for(let i=0;i<=20;i++) box('#ffd99455',30+i*15,i%5?411:407,1,i%5?4:8);
  for(let i=0;i<150;i++) box(rand(3)?'#ffd99414':'#ffd99430',rand(360),rand(430),1,1);
  // Light from the lamp above.
  c.save();
  c.globalCompositeOperation='lighter';
  const cone=c.createLinearGradient(0,0,0,432);
  cone.addColorStop(0,'#ffcb7a38'); cone.addColorStop(1,'#ffcb7a06');
  c.fillStyle=cone;
  for(const k of [1,.7]) { c.beginPath(); c.moveTo(180-60*k,0); c.lineTo(180+60*k,0); c.lineTo(180+190*k,432); c.lineTo(180-190*k,432); c.fill(); }
  c.restore();
  // The bench.
  box('#0a0709',0,426,360,8);
  for(let j=0;j<5;j++) {
    const y=434+j*42;
    box(['#4a2c1e','#402519','#371f16','#2e1a13','#26150f'][j],0,y,360,42);
    for(let i=0;i<46;i++) box(rand(2)?'#ffb26612':'#00000030',rand(360)-30,y+3+rand(37),20+rand(80),1);
    box('#170c0a',0,y+41,360,1);
  }
  box('#c98a52',0,434,360,1); box('#8a5836',0,435,360,2);
  // Left lying about: empty cases and a broken clay.
  for(const [x,y,w] of [[8,452,14],[17,462,14],[336,610,13],[14,612,14],[28,621,13]]) { box('#00000060',x+1,y+5,w,2); box('#935f1c',x,y,w,5); box('#e6ba52',x,y+1,w,2); box('#fff0c8',x+2,y+1,4,1); box('#5c3418',x,y,2,5); }
  for(const [x,y,s] of [[338,452,9],[329,461,6],[345,464,5]]) { box('#00000060',x+1,y+s-2,s+3,3); box('#8d3a2c',x,y,s+2,s-2); box('#f08a48',x,y,s,2); box('#d4632f',x,y+2,s-1,2); }
  // Dark corners.
  const edge=c.createRadialGradient(180,300,190,180,300,400);
  edge.addColorStop(0,'#00000000'); edge.addColorStop(1,'#000000b0');
  c.fillStyle=edge; c.fillRect(0,0,360,640);
  return art;
}

// Big letters: a dark edge, a lit upper half and a shine that passes now and then.
function word(c,str,x,y,k,[top,body,low],time) {
  for(const [i,j] of [[-3,0],[3,0],[0,-3],[-3,8],[3,8],[0,11],[-3,4],[3,4]]) text(c,str,x+i,y+j,k,ink);
  text(c,str,x,y+6,k,low);
  const band=(from,to,color)=>{ c.save(); c.beginPath(); c.rect(0,from,360,to-from); c.clip(); text(c,str,x,y,k,color); c.restore(); };
  band(y,y+2*k,top);
  band(y+2*k,y+5*k,body);
  if(calm.matches) return;
  const at=-80+(time%5)*320;
  if(at>360) return;
  c.save();
  c.beginPath();
  c.moveTo(at,y); c.lineTo(at+22,y); c.lineTo(at-6,y+5*k); c.lineTo(at-28,y+5*k);
  c.clip();
  text(c,str,x,y,k,'#ffffff');
  c.restore();
}

const clay=createClay(0);
const row=THINGS.map((_,i)=>createClay(i,undefined,i));
let last=0, came=0, struck=0; // came: when the title was last entered
// The ways to play, in the order of the button. Saves know them by their key.
export const MODES={
  normal:{label:'NORMAL',color:cream},
  risky:{label:'RISQUÉ',color:'#ff7662',help:'UNE SEULE VIE, CRÉDITS DOUBLÉS'},
  endless:{label:'INFINI',color:'#8fd3ff',help:'OBJET INCASSABLE : MONTE !'},
};
export function drawTitle(c,time,{gun,kit,name,best,peak,credits,persistent,met,mode,place}) {
  room??=paint();
  c.drawImage(room,0,0);
  for(const turning of [clay,...met.slice(-3).map(i=>row[i])]) advance(turning,Math.min(.05,Math.max(0,time-last)));
  if(!last || time-last>.5) { came=time; struck=0; }
  last=time;
  pistol(c,time,kit,gun);
  // Dust in the light.
  if(!calm.matches) for(let i=0;i<26;i++) {
    const x=60+(i*71+time*(3+i%4))%240, y=430-(i*53+time*(5+i%5))%430;
    c.globalAlpha=.16+.3*Math.abs(Math.sin(time*.8+i));
    c.fillStyle='#ffe2ad';
    c.fillRect(Math.round(x+6*Math.sin(time*.5+i)),Math.round(y),i%6?1:2,i%6?1:2);
  }
  c.globalAlpha=1;

  // PULL ! as the shooter calls it; the dot of the ! is a clay.
  const logo=drawLogo(c,time-came);
  if(logo) {
    if(logo.struck>struck && !calm.matches) Object.assign(clay,{since:0,push:[0,1],spin:clay.spin.map((v,i)=>v+[16,4,3][i])});
    struck=logo.struck;
    drawClay(c,clay,...logo.dot.map(Math.round),1.2);
  } else {
    const k=13, left=27, bar=left+measure('PULL',k)+30;
    word(c,'PULL',left,38,k,['#ffe08a',gold,'#a8601f'],time);
    word(c,'|',bar,38,k,[cream,'#f3dcb4','#a8764a'],time);
    drawClay(c,clay,bar+Math.round(k/2),107,1.25);
  }

  text(c,name,180,392,2,'#d9bd8a','center');
  text(c,'RECORD',42,446,2,'#c9a57c');
  text(c,String(best),42+measure('RECORD',2)+8,446,2,cream);
  if(mode!=='endless') {
    const high=peak || '0 KM';
    text(c,high,318,446,2,cream,'right');
    text(c,'ALTITUDE',318-measure(high,2)-8,446,2,'#c9a57c','right');
  }

  drawThings(c,met);
  armsRow(c,ARMS,credits);
  if(!persistent) text(c,'SAUVEGARDE IMPOSSIBLE',180,410,2,'#ff9273','center');
  else if(MODES[mode].help) {
    c.fillStyle=ink; c.fillRect(28,403,304,21);
    text(c,MODES[mode].help,180,410,2,MODES[mode].color,'center');
  }
  panel(c,MODE.x,MODE.y,MODE.w,MODE.h);
  text(c,'MODE',MODE.x+MODE.w/2,MODE.y+7,2,'#c9a57c','center');
  text(c,MODES[mode].label,MODE.x+MODE.w/2,MODE.y+28,3,MODES[mode].color,'center');
  panel(c,PLACE.x,PLACE.y,PLACE.w,PLACE.h);
  text(c,'NIVEAU',PLACE.x+PLACE.w/2,PLACE.y+7,2,'#c9a57c','center');
  text(c,place.label,PLACE.x+PLACE.w/2,PLACE.y+25,2,place.id==='north'?'#8fd3ff':cream,'center');
  const {x,y,w,h}=PLAY, glow=calm.matches?0:.5+.5*Math.sin(time*3);
  c.globalAlpha=.12+.16*glow;
  c.fillStyle='#ffcb57';
  c.fillRect(x-6,y-6,w+12,h+16);
  c.globalAlpha=1;
  c.fillStyle=ink; c.fillRect(x-3,y-3,w+6,h+10);
  button(c,x,y,w,h);
  c.fillStyle='#ffe9a8'; c.fillRect(x,y,w,3);
  c.fillStyle='#e8a93a'; c.fillRect(x,y+h-4,w,4);
  text(c,'JOUER',x+w/2,y+13,5,ink,'center');
}
// The last things the player has met. What comes next stays a secret until the score of one game brings it.
function drawThings(c,met) {
  const {x,y,w,h}=THING, last=met.slice(-2).map(i=>row[i]);
  panel(c,x,y,w,h);
  last.forEach((thing,i)=>drawClay(c,thing,x+28+44*i,y+h/2,.75));
  text(c,met.length+'/'+row.length,x+w-12,y+h/2-5,2,cream,'right');
}
// Anywhere but on the mode, the place and the two lower rows starts the game.
export const titleAction=(x,y)=>y>=ARMS-6?'arms':y>=THING.y-6?x>=PLACE.x-7?'place':'album':x>=MODE.x-7 && y>=MODE.y-8?'mode':'play';
