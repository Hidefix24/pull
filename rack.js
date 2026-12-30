// The gun wall of the armory: one lit bay per category, up to four to a page, where every weapon hangs in its place, up to three to a bay. All in canvas pixels.
import { hang } from './art.js';
import { model } from './models.js';
import { project } from './render3d.js';
import { text, measure } from './type.js';

// weapons: their numbers in WEAPONS, the cheapest first.
export const BAYS=[
  {title:'PISTOLETS',weapons:[0,7]},{title:'MITRAILLETTES',weapons:[3,8]},{title:'FUSILS',weapons:[1,9]},{title:'REVOLVERS',weapons:[2,10]},
  {title:'POMPES',weapons:[4,11]},{title:'PRÉCISION',weapons:[12,5,13]},{title:'LANCEURS',weapons:[6,14]}
].map((bay,i)=>{
  // The second page has three bays; the one with two rows is taller, so that all rows are alike.
  const [y,h]=i<4?[52+i*130,128]:[[52,138],[192,238],[432,138]][i-4];
  return {...bay,page:i>>2,y,h};
});
const bayOf=index=>BAYS.find(bay=>bay.weapons.includes(index));
export const pageOf=index=>bayOf(index).page;
// The part of its bay that belongs to a gun: a half, and a third gun has the whole row below.
export function cell(index) {
  const {y,h:tall,weapons}=bayOf(index), i=weapons.indexOf(index), h=(tall-38)/(weapons.length>2?2:1);
  return i===2?{x:13,y:y+30+h,w:334,h}:{x:i?180:13,y:y+30,w:167,h};
}
// Below the gun there is room for a line of text.
export const place=index=>{ const {x,y,w,h}=cell(index); return {x:x+w/2,y:y+(h-14)/2,w:w-16,h:h-18}; };
export const gunAt=({weapons},x,y)=>weapons[2]!==undefined && y>=cell(weapons[2]).y?weapons[2]:weapons[x<180?0:1];

const sheet=()=>Object.assign(document.createElement('canvas'),{width:360,height:640});
const bare=[];
function wall(page) {
  const art=sheet(), c=art.getContext('2d');
  let seed=41;
  const rand=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor(n*seed/4294967296); };
  const box=(color,x,y,w,h)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
  // Walnut boards.
  for(let y=0;y<640;y+=20) {
    box(['#2b1a17','#2f1d18','#271815'][rand(3)],0,y,360,20);
    for(let i=0;i<26;i++) box(rand(2)?'#38231b':'#211412',rand(360),y+2+rand(16),12+rand(50),1);
    box('#150c0c',0,y+19,360,1);
    const joint=rand(360);
    box('#150c0c',joint,y,1,20);
  }
  for(const {title,y,h,weapons} of BAYS.filter(bay=>bay.page===page)) {
    // A frame, then a panel with holes for the hooks.
    box('#0c0809',6,y,348,h);
    box('#6b4128',8,y+1,344,h-3);
    box('#94613a',8,y+1,344,1);
    box('#3c2319',8,y+h-3,344,2);
    box('#1b1a20',13,y+6,334,h-13);
    for(let j=y+14;j<y+h-10;j+=10) for(let i=20;i<345;i+=10) { box('#0b0a0e',i,j,2,2); box('#2c2a33',i,j+2,2,1); }
    // The lamp strip under the top edge and its light on the panel.
    c.save();
    c.globalCompositeOperation='lighter';
    c.beginPath(); c.rect(13,y+6,334,h-13); c.clip();
    for(const x of [80,180,280]) {
      const light=c.createRadialGradient(x,y,6,x,y+10,h);
      light.addColorStop(0,'#ffc27a78'); light.addColorStop(.45,'#c9824430'); light.addColorStop(1,'#00000000');
      c.fillStyle=light; c.fillRect(0,y,360,h);
    }
    c.restore();
    box('#fff0c8',13,y+6,334,1);
    box('#ffc468',13,y+7,334,1);
    // Brass name plate.
    const w=measure(title,2)+16;
    box('#3a2208',18,y+13,w,17);
    box('#c48d2f',18,y+12,w,16);
    box('#f9e08c',18,y+12,w,1);
    text(c,title,26,y+15,2,'#2a1606');
    for(const {x,y,w,h} of weapons.map(cell)) {
      if(x>13) { box('#0c0a0e',x-1,y+4,2,h-8); box('#2f2c35',x+1,y+4,1,h-8); }
      if(w>167) { box('#0c0a0e',x+6,y-1,w-12,2); box('#2f2c35',x+6,y+1,w-12,1); }
    }
  }
  return art;
}

// Two brass hooks carry the gun, below the barrel and below the back.
function hooks(c,index,kit) {
  const {view}=hang(index,kit,place(index),0,{}), gun=model(index);
  for(const x of [gun.rear+(gun.muzzle-gun.rear)*.12,gun.rear+(gun.muzzle-gun.rear)*.78]) {
    const [a,b]=project(view,[x,.1,0]), i=Math.round(a), j=Math.round(b);
    c.fillStyle='#08070a'; c.fillRect(i-3,j-6,6,14);
    c.fillStyle='#935f1c'; c.fillRect(i-2,j-5,4,12);
    c.fillStyle='#e6ba52'; c.fillRect(i-2,j-5,1,12);
    c.fillStyle='#fff0c8'; c.fillRect(i-1,j-4,1,1);
  }
}

const caches=[];
// The wall with its guns. `gone`: the numbers of those that have left it. live: draw it anew, because the guns gleam.
export function drawWall(ctx,kits,gone,show,live,page) {
  bare[page]??=wall(page);
  const cache=caches[page]??={key:null,art:null}, key=JSON.stringify([kits,gone]);
  if(live || cache.key!==key) {
    cache.art??=sheet();
    const c=cache.art.getContext('2d');
    c.drawImage(bare[page],0,0);
    for(const index of BAYS.flatMap(bay=>bay.page===page?bay.weapons:[])) {
      hooks(c,index,kits[index]);
      if(!gone.includes(index)) { show(c,index); continue; }
      // Its dark outline marks the empty place.
      const shape=sheet(), s=shape.getContext('2d');
      show(s,index,0);
      s.globalCompositeOperation='source-in';
      s.fillStyle='#050407';
      s.fillRect(0,0,360,640);
      c.globalAlpha=.55;
      c.drawImage(shape,0,0);
      c.globalAlpha=1;
    }
    cache.key=live?null:key;
  }
  ctx.drawImage(cache.art,0,0);
}
