// The album: everything the player has met, in colour. What is still to come stays a shadow.
import { text, measure, panel } from './type.js';
import { THINGS, PLACES, goldWithin } from './sim.js';
import { createClay, advance, drawClay } from './clay.js';

const cream='#fff4d7', gold='#ffcb57', mint='#93ebc0', SHADOW='#0d080b';
const GRID={x:20,y:66,cols:5,w:64,h:58}, BACK={x:40,y:588,w:280,h:42};
const calm=matchMedia('(prefers-reduced-motion: reduce)');

// In the order the levels bring them; the first of a level before the ones added later.
export const pages=THINGS.map((_,i)=>i).sort((a,b)=>THINGS[a].level-THINGS[b].level || a-b);
const cell=k=>({x:GRID.x+k%GRID.cols*GRID.w,y:GRID.y+Math.floor(k/GRID.cols)*GRID.h});

export function albumAction(x,y) {
  if(y>=BACK.y-6) return {close:true};
  const i=Math.floor((x-GRID.x)/GRID.w), j=Math.floor((y-GRID.y)/GRID.h);
  const thing=i>=0 && i<GRID.cols && j>=0?pages[i+GRID.cols*j]:undefined;
  return thing===undefined?undefined:{pick:thing};
}
// What is written under the grid. A shadow keeps its name to itself, but says when it may come.
export function caption(thing,met) {
  const {label,from,place}=THINGS[thing], when=from?`À PARTIR DE ${from} POINTS`:'DÈS LE DÉBUT';
  return {title:met.includes(thing)?label:'???',note:place?PLACES.find(p=>p.id===place).label+' · '+when:when};
}

const still=[];
function picture(thing,known) {
  const at=2*thing+(known?1:0);
  if(still[at]) return still[at];
  const art=Object.assign(document.createElement('canvas'),{width:88,height:88}), c=art.getContext('2d');
  drawClay(c,createClay(thing,undefined,thing),44,44,.75);
  if(!known) {
    c.globalCompositeOperation='source-in';
    c.fillStyle=SHADOW;
    c.fillRect(0,0,88,88);
  }
  return still[at]=art;
}

let turning=null; // the one that was picked, if it is known
export function drawAlbum(c,{met,picked,dry},dt) {
  c.fillStyle='#1d1518'; c.fillRect(0,0,360,640);
  text(c,'ALBUM',20,24,5,gold);
  text(c,met.length+' SUR '+THINGS.length,340,34,2,cream,'right');
  pages.forEach((thing,k)=>{
    const {x,y}=cell(k), known=met.includes(thing), on=thing===picked;
    c.fillStyle=on?gold:known?'#8a6d4a':'#4b3a3a'; c.fillRect(x+2,y+2,GRID.w-4,GRID.h-4);
    c.fillStyle=known?'#4d392c':'#5b4a48'; c.fillRect(x+4,y+4,GRID.w-8,GRID.h-8);
    const mx=x+GRID.w/2, my=y+GRID.h/2;
    if(!on || !known || calm.matches) return c.drawImage(picture(thing,known),mx-44,my-44);
    if(turning?.thing!==thing) turning=createClay(thing,undefined,thing);
    advance(turning,dt);
    drawClay(c,turning,mx,my,.75);
  });
  const {title,note}=caption(picked,met);
  text(c,title,180,494,measure(title,3)<=320?3:2,cream,'center');
  text(c,note,180,523,2,mint,'center');
  const left=goldWithin(dry);
  text(c,left>1?`OR GARANTI DANS ${left} OBJETS`:'LE PROCHAIN OBJET EST EN OR',180,556,2,gold,'center');
  panel(c,BACK.x,BACK.y,BACK.w,BACK.h);
  text(c,'ACCUEIL',180,BACK.y+14,3,cream,'center');
}
