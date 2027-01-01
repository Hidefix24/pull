import { LEVELS, THINGS, WEAPONS, altitude, thingAt } from './sim.js';

// Each weapon gains experience of its own: one point for every point scored with it.
export const MAX_LEVEL=10;
export const UNLOCK={sight:2,lamp:3,silencer:5}; // the level a weapon needs to carry the accessory

// Experience at which a level begins: 0, 20, 60, 120, 200...
export const need=level=>10*level*(level-1);
export function levelOf(xp) {
  let level=1;
  while(level<MAX_LEVEL && xp>=need(level+1)) level++;
  return level;
}
export const unlocked=(id,xp)=>levelOf(xp)>=UNLOCK[id];

// A save from before the levels: every weapon starts high enough for what the player already owns.
export function loadXp(saved,owned,count) {
  const start=need(Math.max(1,...Object.keys(UNLOCK).filter(id=>owned[id]).map(id=>UNLOCK[id])));
  return Array.from({length:count},(_,i)=>!Array.isArray(saved)?start:Number.isSafeInteger(saved[i]) && saved[i]>=0?saved[i]:0);
}
// Things met, as indices in THINGS in order of discovery, the plaster always first. Older saves only kept the farthest one, as `found`.
export function loadMet(data,free) {
  if(free) return THINGS.map((_,i)=>i);
  const at=id=>THINGS.findIndex(t=>t.id===id), found=data?.found;
  // A number is from when there were only four things: what lies beyond the can is new again.
  const list=Array.isArray(data?.met)?data.met.map(at):Array.from({length:(typeof found==='number'?Math.min(2,found):at(found))+1},(_,i)=>i);
  return [...new Set([0,...list.filter(i=>i>0)])];
}
// What the end of a game was short of: the next level or, on the last one, the record. `best`: the record to beat, 0 when it just fell.
// share and mark: how far the game and the record went, 0 to 1. The score may stand beyond a level that was not thrown yet.
export function goal(score,level,best) {
  const next=LEVELS[Math.max(level,thingAt(score))+1], to=next?next.from:best;
  if(!next && best<=score) return {note:'DERNIER NIVEAU ATTEINT'};
  const left=to-score, what=!next?'RECORD':THINGS.filter(t=>t.level===next.level).length>1?'NOUVEAUX OBJETS':'NOUVEL OBJET';
  return {to,share:score/to,mark:next && best && best<to?best/to:null,note:`ENCORE ${left} POINT${left>1?'S':''} : ${what}`};
}
// The next weapon: what it still lacks, height or credits. was: credits and peak before the game. One that could be bought by then is no news.
export function gunGoal(guns,credits,peak,was) {
  const km=altitude(peak), goals=WEAPONS.flatMap(({label,altitude:high,price},i)=>{
    if(guns[i] || !price || was.credits>=price && altitude(was.peak)>=high) return [];
    const up=Math.min(1,km/high), paid=Math.min(1,credits/price), share=Math.min(up,paid), left=price-credits;
    if(share===1) return {share,count:price+' CR',note:label+' : À ACHETER !'};
    return up<paid?{share,count:Math.floor(km)+' / '+high+' KM',note:`MONTE À ${high} KM : ${label}`}
      :{share,count:credits+' / '+price+' CR',note:`ENCORE ${left} CRÉDIT${left>1?'S':''} : ${label}`};
  });
  return goals.sort((a,b)=>b.share-a.share)[0];
}
// One goal only, the one that is closest.
export function nearest(score,level,best,guns,credits,peak,was) {
  const things=goal(score,level,best), gun=gunGoal(guns,credits,peak,was);
  return gun && !(things.share>=gun.share)?gun:{...things,count:things.to && score+' / '+things.to};
}
// What took the lives of a game.
export function losses({dropped,bombed,struck}) {
  const count=(n,one,many)=>n?n+' '+(n>1?many:one):'';
  if(dropped && bombed && struck) return '1 OBJET · 1 BOMBE · 1 BOSS'; // one of each: in full it would not fit
  return [count(dropped,'OBJET TOMBÉ','OBJETS TOMBÉS'),count(bombed,'BOMBE TOUCHÉE','BOMBES TOUCHÉES'),count(struck,'COUP DE BOSS','COUPS DE BOSS')].filter(Boolean).join(' · ');
}
// How far to the next level, 0 to 1.
export function progress(xp) {
  const level=levelOf(xp);
  return level===MAX_LEVEL?1:(xp-need(level))/(need(level+1)-need(level));
}
