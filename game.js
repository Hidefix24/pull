import { backdrop, birds, windy } from './wall.js';
import { drawSky } from './sky.js';
import { drawTitle, titleAction, MODES } from './title.js';
import { drawAlbum, albumAction } from './album.js';
import { gust, leaves, birdShadow, drawBird, feathers, fuse, fireball, flames, groundBlast, hurtRim, rain, fog, stormSky, bolt, saucer, crate, plane, floating, hole, geese, aurora, shooting } from './events.js';
import { drawArmory, armoryAction, prices, names, loadKits, newView, applyPart, skins, pickFinish, buySkin, ammoAction, ammoKeys, buyAmmo, pickAmmo, loadGuns, buyGun, step, takeGun, sendBack, moveGuns, pull, turnTo } from './armory.js';
import { UNLOCK, nearest, losses, levelOf, loadXp, loadMet, need } from './levels.js';
import { weapon, muzzle, recoil } from './weapon.js';
import { text, measure, armsRow } from './type.js';
import { drawGameOver, overAction, REPLAY } from './gameover.js';
import { card, send } from './share.js';
import { drawPause, pauseAction } from './pause.js';
import { createBus, play } from './sound.js';
import { createMusic, shuffled, TUNES } from './music.js';
import { northern, snow, drift, blizzard, herd, sleigh, present } from './north.js';
import { createClay, strike, advance, drawClay, drawChips, shatter, advanceBurst, drawBurst } from './clay.js';
import { rampOf } from './things.js';
import { react, addExtras, advanceExtras, drawExtra, drawCream, drawDisco } from './reactions.js';
import { BOSSES, BOSS_GIFT, BOSS_LASTS, ENTER, AIM, shotSize } from './boss.js';
import { drawBoss, drawShot, burstShot, bossBar } from './bosses.js';
import * as S from './sim.js';

const { W, H, GROUND_Y } = S;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const painters = { country: backdrop, north: northern }, painted = {};
const scenery = () => painted[sim.place] ??= painters[sim.place](); // the landscape of this game
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let sim = S.createSim();
let started = false;
let paused = false;
let acc = 0;
let last = 0;
let shotAge = 1;
let shots = []; // the last ones, for the empty cases in the air
let prevScore = 0;
let prevLives = S.START_LIVES;
let aim = { x: W / 2, y: 40 };
let reload = 1;
let crash = { x: 0, age: 9 };
let clay = null; // how the clay in the air is turned
let burst = null; // a clay that has just blown up
let fizz = { x: 0, age: 9 }; // a bomb that came down unharmed
let hurt = { age: 9 }; // a life was lost
let pulse = 0; // of the last heart, in seconds since its beat
let beaten = false; // the record has been announced in this game
let lessons = 0; // slow things a new player has still to meet, kept in the save
let was = { credits: 0, peak: 0 }; // before this game
let sharing = null; // the picture on its way, from the touch until the finger is lifted
let sent = 9; // seconds since a picture was saved
const TOLD = 6;
let handed = 0; // times the weapon ran empty by itself, kept in the save. TOLD once the player reloads by hand or had enough time to read how.
let warned = 0; // how many bombs came with an explanation, kept in the save
let plumes = { x: 0, y: 0, age: 9 }; // a bird that was hit
let blast = { x: 0, y: 0, age: 9 }; // a grenade that went off
let lightning = { x: 0, y: 0, age: 9 }; // the lightning
let tally = { x: 0, y: 0, age: 9 }; // what the bird cost or the parcel brought, written where it was hit
let saved = { x: 0, age: 9 }; // a thing hit just before the ground
let pops = []; // what a boss threw and that burst, and the boss itself when it is beaten
let row = 9; // seconds since the row of hits went up a step
let extras = []; // what the things let out: gifts, only to look at
let cream = { age: 9 }; // on the edges of the picture
let disco = { age: 0, left: 0, glow: 0 }; // the sky of the mirror ball. glow follows left slowly, so that a new hit never makes it flash
let hold = 0; // the picture stands still for an instant on impact
let shopping=location.hash==='#armurerie';
let album=null; // while it is open, the thing picked in it, index in THINGS
let place=S.PLACES[0].id; // where the next game is played, id in S.PLACES
let mode='normal'; // chosen on the title, key in MODES
let far=0; // greatest height of the endless games, in px. It opens no weapon: up there is too easy to reach.
let dry=0; // things thrown since the last golden one, over all games
let view=newView();
let drag=null;
let trigger=null; // the finger held on the field: an automatic weapon keeps firing at it
let xp=loadXp(null,{},S.WEAPONS.length); // experience of each weapon
let praise=null; // a level, a weapon or a height just reached
let guns=loadGuns(null);
let peak=0; // greatest height of all games, in px
let met=[0]; // things ever met, indices in THINGS in order of discovery
let raised=false; // the level went up and is still to be told
let due=null; // the news of the thing in the air, waiting for the last message to be read
let free=location.hash==='#tout'; // the maker's own save: everything is open, also what is added later
let kits=loadKits(null,{},xp);
let credits=0;
let best=0;
let record=false;
let muted=false;
let singing=true; // the music plays
let buzzing=true; // the phone may vibrate
let shaking=!calm.matches; // the picture may jolt
const owned={};
let persistent=true;
const key='clay-bounce.progress';
try {
  const raw=localStorage.getItem(key), data=JSON.parse(raw);
  if(free && raw && !data?.free) localStorage.setItem(key+'.avant',raw); // the honest progress, to go back to
  free||=data?.free===true;
  if(Number.isSafeInteger(data?.credits) && data.credits>=0) credits=data.credits;
  muted=data?.muted===true;
  singing=data?.singing!==false;
  buzzing=data?.buzzing!==false;
  if(typeof data?.shaking==='boolean') shaking=data.shaking;
  if(Number.isSafeInteger(data?.best) && data.best>=0) best=data.best;
  for(const id of [...Object.keys(prices),...skins,...ammoKeys]) owned[id]=free || data?.owned?.[id]===true;
  xp=loadXp(data?.xp,owned,S.WEAPONS.length);
  if(free) xp=xp.map(n=>Math.max(n,need(Math.max(...Object.values(UNLOCK)))));
  // Opened, not put on: a silencer nobody asked for would hide the sound of the gun.
  kits=loadKits(free?S.WEAPONS.map((_,i)=>({sight:false,lamp:false,silencer:false,...data?.kits?.[i]})):data?.kits,owned,xp);
  guns=free?S.WEAPONS.map(()=>true):loadGuns(data?.guns);
  if(Number.isFinite(data?.peak) && data.peak>=0) peak=data.peak;
  met=loadMet(data,free);
  if(Number.isSafeInteger(data?.warned) && data.warned>=0) warned=data.warned;
  if(Number.isSafeInteger(data?.handed) && data.handed>=0) handed=data.handed;
  if(Number.isFinite(data?.far) && data.far>=0) far=data.far;
  mode=Object.hasOwn(MODES,data?.mode)?data.mode:data?.risky===true?'risky':'normal'; // `risky`: saves from before the endless games
  if(S.PLACES.some(p=>p.id===data?.place)) place=data.place;
  if(Number.isSafeInteger(data?.dry) && data.dry>=0) dry=Math.min(S.GOLD_WAIT,data.dry);
  // Whoever has a save has played.
  lessons=!data?S.LESSONS:Number.isSafeInteger(data.lessons) && data.lessons>0?Math.min(S.LESSONS,data.lessons):0;
  if(guns[data?.selected]) S.switchWeapon(sim,data.selected);
  if(free) save();
} catch { persistent=false; }

function save() {
  try { localStorage.setItem(key,JSON.stringify({free,credits,best,muted,singing,buzzing,shaking,owned,kits,xp,guns,peak,far,warned,handed,lessons,mode,place,dry,met:met.map(i=>S.THINGS[i].id),selected:sim.weapon})); }
  catch { persistent=false; }
}

new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  const ratio = devicePixelRatio;
  const scale = Math.min(width / W, height / H);
  const size = Math.floor(scale * ratio) / ratio || scale;
  canvas.style.width = W * size + 'px';
  canvas.style.height = H * size + 'px';
}).observe(document.body);

// --- audio: created on the first gesture, as browsers require ---
let bus = null;
let music = null;
const packs = Object.fromEntries(S.PLACES.map(({ id }) => [id, shuffled(TUNES.filter((t) => (t.place ?? 'country') === id))]));
const nextTune = () => packs[place]();
let streak = 0;
function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!bus && AC) {
    bus = createBus(new AC());
    bus.master.gain.value = muted ? 0 : 1;
    music = createMusic(bus);
    music.tune = nextTune();
  }
  if (bus && bus.ac.state !== 'running') bus.ac.resume();
}
// Calm outside a game, then fuller with every step of the combo. Called for each picture, so a hidden page falls silent by itself.
function sing() {
  if(!music) return;
  const on=singing && !muted && !paused;
  if(on!==music.on) { if(on) music.play(); else music.stop(); }
  music.level=started && !sim.over && !shopping?sim.boss?3:S.comboOf(sim.combo):0;
  music.tick();
}
function sound(name, options) {
  if (bus && !muted) play(bus, name, options);
}
function mute() {
  muted = !muted;
  if (bus) bus.master.gain.setTargetAtTime(muted ? 0 : 1, bus.ac.currentTime, .01);
  save();
  sound('tap');
}
function buzz(pattern) {
  if(buzzing) navigator.vibrate?.(pattern);
}
const pan = (x) => (x / W) * 1.2 - .6;

// --- input ---
// A game that is left before its end still counts for the records.
function keep() {
  if(!started) return;
  best=Math.max(best,sim.score);
  peak=Math.max(peak,sim.top);
  save();
}
function pause() {
  paused=true;
  trigger=null;
  sound('tap');
}
const settings=()=>[['sound','SON',!muted],['music','MUSIQUE',singing],...(navigator.vibrate?[['buzz','VIBRATIONS',buzzing]]:[]),['shake','SECOUSSES',shaking]];
function pauseTap(id) {
  if(id==='restart') return start();
  if(id==='home') return home();
  if(id==='sound') return mute();
  if(!id) return;
  if(id==='resume') paused=false;
  if(id==='buzz') { buzzing=!buzzing; buzz(55); }
  if(id==='shake') shaking=!shaking;
  if(id==='music') singing=!singing;
  save();
  sound('tap');
}
function clearExtras() {
  extras=[];
  cream={age:9};
  disco={age:0,left:0,glow:0};
}
function start() {
  keep();
  clearExtras();
  paused=false;
  const selected = sim.weapon;
  sim = S.createSim((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, { risky: mode === 'risky', endless: mode === 'endless', dry, lessons, place, ...(location.hash==='#boss' && { bossFrom: 0 }) }); // #boss: to try the fights, one comes at once
  was = { credits, peak, far };
  sent = 9;
  S.switchWeapon(sim, selected);
  started = true;
  aim = {x:90,y:40};
  shotAge = 1;
  shots = [];
  pops = [];
  acc = 0;
  prevScore = 0;
  prevLives = sim.lives;
  crash.age = fizz.age = plumes.age = blast.age = lightning.age = tally.age = hurt.age = saved.age = row = 9;
  pulse = sim.risky ? 0.5 : 0; // the only heart of a risky game does not beat all along
  beaten = false;
  record = false;
  streak = 0;
  praise = sim.risky ? { title: 'MODE RISQUÉ', note: 'CRÉDITS ×2', color: '#ff7662', age: 0 } : sim.endless ? { title: 'MODE INFINI', note: 'MONTE !', color: MODES.endless.color, age: 0 } : null;
  raised = false;
  due = null;
  clay = null;
  burst = null;
  hold = 0;
  sound('start');
  if(music) { music.tune=nextTune(); music.step=0; }
}
function home() {
  keep();
  clearExtras();
  paused=false;
  const selected=sim.weapon;
  sim=S.createSim();
  S.switchWeapon(sim,selected);
  started=false;
  sound('swap');
}
function toVirtual(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
function select(index) {
  S.switchWeapon(sim,index);
  save();
  shotAge=1;
  sound('swap');
}

// The wall is pulled sideways. Only a finger that stayed in place has touched a gun.
function holdWall(p,e) {
  if(drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,p,from:view.scroll,moved:false,since:performance.now()};
}
function letGo(e) {
  if(drag?.id!==e.pointerId || !drag.p) return;
  const {p,moved,since}=drag, dx=2*(toVirtual(e).x-p.x);
  drag=null;
  view.held=false;
  if(!shopping || view.open) return;
  if(!moved) return armoryTap(p,e);
  const page=turnTo(view.page,dx,(performance.now()-since)/1000);
  if(page!==view.page) sound('swap');
  view.page=page;
}
canvas.addEventListener('pointerup',letGo);

function armoryTap(p,e) {
  if(view.ammo!==null) {
    const action=ammoAction(p.x*2,p.y*2), kit=kits[view.gun], before=credits;
    if(action?.close) view.ammo=null;
    else if(action?.pick) pickAmmo(action.pick,view,kit,owned);
    else if(action?.buy) credits=buyAmmo(view,kit,owned,guns,credits);
    save();
    return sound(credits<before?'equip':'tap');
  }
  const action=armoryAction(p.x*2,p.y*2,view.open,view.page);
  if(view.stat!==null || action?.stat!==undefined) { // an open explanation takes every touch: nothing is bought by accident
    view.stat=action?.stat===view.stat?null:action?.stat ?? null;
    return sound('tap');
  }
  if(!action) return;
  if(action.step) action.weapon=step(view.gun,action.step);
  if(action.drag) {
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:p.x,y:p.y,angle:view.angle,pitch:view.pitch};
    view.auto=false;
    return;
  }
  if(action.weapon!==undefined) {
    takeGun(view,view.gun,action.weapon);
    if(guns[action.weapon]) select(action.weapon);
    else sound('swap');
    return;
  }
  if(action.back) {
    sendBack(view,view.gun);
    sound('swap');
    return;
  }
  const kit=kits[view.gun];
  if(action.ammo) {
    view.ammo=kit.ammo;
  } else if(action.toggle) {
    view[action.toggle]=!view[action.toggle];
  } else if(action.finish!==undefined) {
    pickFinish(action.finish,view,kit,owned);
    save();
  } else if(action.part) {
    view.part=view.part===action.part?null:action.part;
    view.skin=null;
  } else if(action.apply && !guns[view.gun]) {
    const left=buyGun(view.gun,guns,credits,peak);
    if(!guns[view.gun]) return;
    credits=left;
    view.part=null;
    select(view.gun);
    sound('equip');
    return;
  } else if(action.apply && view.skin!==null) {
    const left=buySkin(view,kit,owned,credits);
    if(view.skin!==null) return;
    credits=left;
    save();
    sound('equip');
    return;
  } else if(action.apply && view.part) {
    if(levelOf(xp[view.gun])<UNLOCK[view.part] || !owned[view.part] && credits<prices[view.part]) return;
    credits=applyPart(view.part,kit,owned,credits,xp[view.gun]);
    view.part=null;
    save();
    sound('equip');
    return;
  } else if(action.close || action.apply) {
    shopping=false;
  }
  sound('tap');
}

canvas.addEventListener('pointermove',e=>{
  if(trigger?.id===e.pointerId) trigger.p=toVirtual(e);
  if(!shopping || drag?.id!==e.pointerId) return;
  const p=toVirtual(e);
  if(drag.p) {
    if(view.open) return;
    drag.moved||=Math.hypot(p.x-drag.p.x,p.y-drag.p.y)>5;
    view.held=drag.moved;
    if(drag.moved) view.scroll=pull(drag.from,2*(p.x-drag.p.x));
    return;
  }
  view.angle=drag.angle+(p.x-drag.x)*.026;
  view.pitch=Math.max(-.6,Math.min(.9,drag.pitch+(p.y-drag.y)*.014));
});
canvas.addEventListener('lostpointercapture',e=>{
  if(drag?.id===e.pointerId) { drag=null; view.held=false; }
  if(trigger?.id===e.pointerId) trigger=null;
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio();
  const p = toVirtual(e);
  if(shopping) return !view.open && p.y>=24 && p.y<286?holdWall(p,e):armoryTap(p,e);
  if(album!==null) {
    const action=albumAction(p.x*2,p.y*2);
    if(!action) return;
    album=action.close?null:action.pick;
    return sound(action.close?'swap':'tap');
  }
  if(paused) return pauseTap(pauseAction(p.x*2,p.y*2,settings()));
  const playing=started && !sim.over;
  if(playing && p.x>=PAUSE.x && p.y>=PAUSE.y) return pause();
  if(!playing && p.x>=154 && p.y<26) return mute();
  if(started?p.y>=GROUND_Y:titleAction(p.x*2,p.y*2)==='arms') {
    if(playing) {
      if(S.reload(sim) && handed<TOLD) { handed=TOLD; save(); }
      return;
    } // the armory is reached from the title and after the game
    shopping=true;
    view=newView(sim.weapon);
    sound('swap');
    return;
  }
  if(!started) {
    const action=titleAction(p.x*2,p.y*2);
    if(action==='play') return start();
    if(action==='album') album=met.at(-1);
    if(action==='mode') { const all=Object.keys(MODES); mode=all[(all.indexOf(mode)+1)%all.length]; save(); }
    if(action==='place') {
      place=S.PLACES[(S.PLACES.findIndex(p=>p.id===place)+1)%S.PLACES.length].id;
      save();
      if(music) { music.tune=nextTune(); music.step=0; }
    }
    return sound('tap');
  }
  if(sim.over) {
    if(crash.age<=REPLAY) return;
    const action=overAction(p.x*2,p.y*2);
    if(action==='home') home();
    else if(action==='again') start();
    else {
      sound('tap');
      sharing={id:e.pointerId,blob:card({score:sim.score,high:km(sim.top),name:S.WEAPONS[sim.weapon].label,gun:sim.weapon,kit:kits[sim.weapon],backdrop:scenery()})};
    }
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  trigger={id:e.pointerId,p};
  fire(p);
});
function fire({x,y}) {
  if(sim.over || sim.cooldown>0) return;
  const p={x:Math.max(0,Math.min(W,x)),y:Math.max(0,Math.min(GROUND_Y-1,y))}; // a held finger may slide off the field
  const origin=muzzle(sim.weapon,p,kits[sim.weapon]);
  sim.ammo=kits[sim.weapon].ammo;
  const bullet=S.shoot(sim,p.x,p.y,origin);
  if(bullet) {
    aim=p;
    reload=sim.cooldown;
    shotAge=0;
    shots.push({id:bullet.id,weapon:sim.weapon,aim:p,age:0});
    if(!S.WEAPONS[sim.weapon].auto) buzz(kits[sim.weapon].silencer?20:recoil[sim.weapon].shake>8?55:30);
    sound('shoot',{weapon:sim.weapon,silencer:kits[sim.weapon].silencer,cooldown:sim.cooldown});
    if(sim.hot && S.WEAPONS[sim.weapon].heat) sound('hot');
  }
}
// A call or another app: the game waits.
addEventListener('visibilitychange',()=>{
  if(document.hidden && started && !sim.over && !shopping) { paused=true; trigger=null; }
});
addEventListener('hashchange',()=>{ if(location.hash==='#tout') location.reload(); });
addEventListener('pointerup', audio); // iPhones only allow sound from here
// Browsers open the share menu for a lifted finger, not for one that touches.
addEventListener('pointerup',async e=>{
  if(sharing?.id!==e.pointerId) return;
  const {blob}=sharing;
  sharing=null;
  if(await send(await blob,sim.score)==='saved') sent=0;
});
addEventListener('pointercancel',()=>{ sharing=null; });
addEventListener('keydown', (e) => {
  if(e.repeat) return;
  if(e.key==='Escape') {
    if(album!==null) album=null;
    else if(shopping && (view.stat ?? view.ammo)!==null) view.stat=view.ammo=null;
    else if(shopping && view.open) sendBack(view,view.gun);
    else if(shopping) shopping=false;
    else if(paused) pauseTap('resume');
    else if(started && !sim.over) pause();
    return;
  }
  audio();
  if(album!==null) return;
  if(paused && ['p','P',' ','Enter'].includes(e.key)) return pauseTap('resume');
  if(['p','P'].includes(e.key)) { if(started && !sim.over && !shopping) pause(); return; }
  if(['m','M'].includes(e.key)) return mute();
  if(guns[+e.key-1]) {
    select(+e.key-1);
    shopping=false;
  } else if(!shopping && ['r','R',' ','Enter'].includes(e.key)) start();
});

const ink = '#100f12', white = '#fff4d7', gold = '#ffcb57';
function rect(c,x,y,w,h) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

// How far the landscape has slid down while the picture climbs, in canvas pixels.
const slide=()=>Math.round(2*sim.cam);
// Draw in canvas pixels, inside the window over the gauges.
function inWindow(draw) {
  ctx.save();
  ctx.resetTransform();
  ctx.beginPath();
  ctx.rect(0,0,360,540);
  ctx.clip();
  draw();
  ctx.restore();
}
// Draw things of the world: they slide with it.
const inWorld=draw=>inWindow(()=>{ ctx.translate(0,slide()); draw(); });
function km(px) {
  const n=S.altitude(px);
  return (n<10?n.toFixed(1).replace('.',','):Math.round(n))+' KM';
}
const label=(str,x,y,c=white,k=1,align='left')=>text(ctx,str,x,y,k,c,align);
function drawBackground() {
  ctx.resetTransform();
  const cold=sim.place==='north', event=sim.event, force=event?.kind==='wind'?gust(event,{warn:S.WARN,wind:S.WIND}):0;
  if(slide()) drawSky(ctx,slide(),last/1000);
  if(slide()<540) {
    ctx.translate(0,slide());
    if(force) windy(ctx,scenery(),force,last/1000);
    else ctx.drawImage(scenery(),0,0);
    if(!cold) birds(ctx,last/1000);
    if(event?.kind==='herd') herd(ctx,event,still());
    ctx.resetTransform();
  }
  if(cold && slide()<1200) snow(ctx,still()?0:last/1000,slide()); // none above the clouds
  if(force) (cold?drift:leaves)(ctx,event,force);
  ctx.scale(2,2);
  rect('#705435',0,270,W,2);
  for(let i=0;i<30;i++) rect(gold,i*6,270,3,1);
}

// Everything about the clay is drawn as far off as the field it falls into: small, hazy, with its shadow on the grass.
const FIELD=2*(S.LAND_Y-S.OBJECT_R)+8;
// Up there what is lost leaves by the bottom of the picture: the last moment shows there.
const line=()=>Math.min(FIELD,2*(S.GROUND_Y-sim.cam)-6);
function drawTarget(o) {
  const x=Math.round(2*o.x), y=Math.round(2*o.y), size=S.closeness(o)*(o.grown ?? 1);
  inWorld(()=>{
  const near=Math.max(0,1-(FIELD-y)/400), wide=Math.round(7+10*near);
  ctx.globalAlpha=(.2+.4*near)/S.closeness(o)**3;
  // The shadow turns to gold as the last moment comes: from then on a hit pays more.
  const soon=o.kind!=='bomb' && S.untilGround(o,sim.cam)<.5, now=S.isClose(o,sim.cam), at=line(), shadow=now?'#ffe98a':soon?'#b98a2c':'#1d2419';
  if(soon) ctx.globalAlpha=now?1:.7;
  if(soon || at===FIELD) {
    rect(shadow,x-wide,at,2*wide,2);
    rect(shadow,x-wide+2,at-1,2*wide-4,4);
  }
  ctx.globalAlpha=1;
  if(clay) {
    drawClay(ctx,clay,x,y,size);
    drawChips(ctx,clay,x,y);
    if(o.gold || sim.endless) glints(x,y,size);
    if(o.burn) flames(ctx,x,y,size,last/1000);
    if(o.kind==='bomb') fuse(ctx,clay,x,y,S.closeness(o),last/1000);
  }
  });
  if(o.flash>0) label('+'+o.hit.points,o.x-4,o.y+sim.cam-17*(o.grown ?? 1),o.hit.points>S.WEAPONS[o.hit.weapon].points?gold:white);
}
const still=()=>calm.matches || !shaking;
// For a new player: where to tap, ahead of the thing, and the way it will go.
function drawLead(o) {
  if(o.launch>0 || o.vy<-90) return;
  const p=S.leadOf(sim,o), x=Math.round(p.x), y=Math.round(p.y), r=still()?8:Math.round(8+1.5*Math.sin(last/110));
  const fromY=o.y+sim.cam;
  for(let i=1;i<4;i++) rect(white,o.x+(x-o.x)*i/4,fromY+(y-fromY)*i/4,1,1);
  for(const [color,d] of [[ink,1],[gold,0]]) for(const i of [-1,1]) for(const j of [-1,1]) {
    rect(color,x+i*r-(i>0?4:0),y+j*r+d,5,1);
    rect(color,x+i*r+d,y+j*r-(j>0?4:0),1,5);
  }
  rect(gold,x-1,y-1,2,2);
  outlined('VISER ICI',Math.max(26,Math.min(W-26,x)),y<fromY?y-r-9:y+r+5,1,gold); // on the far side from the thing, so as not to hide it
}
// Three small stars on a golden thing, each in its turn.
function glints(x,y,size) {
  for(let i=0;i<3;i++) {
    const t=still()?.5:(last/1400+i/3)%1, r=2*Math.round(3*Math.sin(Math.PI*t)), a=2.1*i+.6;
    const cx=Math.round(x+22*size*Math.cos(a)), cy=Math.round(y+20*size*Math.sin(a));
    rect('#fffbe0',cx-r,cy-1,2*r,2);
    rect('#fffbe0',cx-1,cy-r,2,2*r);
  }
}
// Saved at the last moment: a bolt out of the field where the thing was, and what it is called.
function drawSaved() {
  const {x,age,at:low}=saved;
  if(age>1) return;
  const at=Math.round(2*x), wide=still()?70:Math.round(30+90*Math.min(1,age/.15));
  if(age<.35) {
    ctx.globalAlpha=1-age/.35;
    rect('#ffe98a',at-wide,low,2*wide,2);
    rect('#fffbe0',at-wide/2,low-1,wide,4);
    [[0,4],[-8,10],[-2,10],[-10,18],[-4,18],[-14,30]].forEach(([i,j],k)=>{ for(const s of [-1,1]) rect(k%2?'#fffbe0':'#ffcb57',at+s*(wide*.6+i)-2,low-j-8,4,10); });
    ctx.globalAlpha=1;
  }
  const str='IN EXTREMIS !';
  for(const [i,j] of [[-2,0],[2,0],[0,-2],[0,4],[0,0]]) text(ctx,str,Math.max(110,Math.min(250,at))+i,318+j,3,i||j?ink:gold,'center'); // above the gun
}
// The row of hits: what it multiplies by, and how many hits it holds.
function drawRow() {
  const by=S.comboOf(sim.combo);
  if(by<2) return;
  label('×'+by,146,row<.25?296:297,row<.25?white:gold,1,'right');
  label(String(Math.floor(sim.combo)),146,306,'#9a8f8c',1,'right');
}
function tellRow(before) {
  const now=S.comboOf(sim.combo), was=S.comboOf(before);
  if(now===was) return;
  if(now>was) row=0;
  if(!(praise?.age<1.2)) praise=now>was?{title:'COMBO ×'+now,note:'GAINS ET HAUTEUR',color:gold,age:0}:{title:'COMBO PERDU',color:'#ff6269',age:0};
  sound(now>was?'combo':'comboLost');
}
// A lost clay breaks in the field.
const debris=i=>{ const ramp=rampOf(i); return ramp?[ramp[2],ramp[5]]:['#6e3038','#f08a48']; };
function drawCrash({x:middle,age:t,at=FIELD},colors) {
  if(t>.6) return;
  inWorld(()=>{
  for(let i=0;i<9;i++) {
    const a=i*2.4, x=2*middle+Math.cos(a)*(5+44*t), y=at-Math.abs(Math.sin(a))*70*t+130*t*t;
    if(i%3===0) { const r=Math.round(7*Math.sin(Math.PI*t/.6)); rect('#c9b08a',x-r,at-r-12*t,2*r,r); }
    if(y<=at+2) rect(colors[i%2],x,y,2,2);
  }
  });
}
// The bird flies as far off as the clays, behind the gun.
// Behind the thing: what darkens the sky or lifts it. In front: what falls between it and us.
const timing=kind=>({warn:S.WARN,lasts:S.LASTS[kind]});
function drawWeather(front) {
  const e=sim.event;
  if(sim.over) return;
  inWindow(()=>{
    if(!front && e?.kind==='storm') stormSky(ctx,e,timing(e.kind));
    if(!front && e?.kind==='aurora') aurora(ctx,e,timing(e.kind),still());
    if(!front && e?.kind==='stars') shooting(ctx,e);
    if(!front && e?.kind==='geese') geese(ctx,e);
    if(!front && e?.kind==='hole') hole(ctx,e,timing(e.kind),still());
    if(!front && e?.kind==='float') floating(ctx,e,timing(e.kind),still());
    if(front && e?.kind==='plane') plane(ctx,e,S.TOWED);
    if(!front && e?.kind==='saucer') saucer(ctx,e,timing(e.kind),still());
    if(front && e?.kind==='rain') rain(ctx,e,timing(e.kind),still());
    if(front && e?.kind==='fog') fog(ctx,e,timing(e.kind),still());
    if(front && e?.kind==='crate') crate(ctx,e);
    if(front && e?.kind==='blizzard') blizzard(ctx,e,timing(e.kind),S.blow(e),still());
    if(!front && e?.kind==='sleigh') sleigh(ctx,e,still());
    if(front && e?.kind==='sleigh') for(const p of e.presents) present(ctx,p,still()?0:e.age);
    if(!front) bolt(ctx,{x:2*lightning.x,y:2*(lightning.y+sim.cam),age:lightning.age});
  });
}
// The boss and what it throws, on the picture and not in the world. What it throws comes towards us, so it is drawn last.
function drawFight() {
  const b=sim.boss;
  inWindow(()=>{
    if(b) {
      drawBoss(ctx,b,AIM,still());
      for(const p of b.shots) drawShot(ctx,b.id,p,shotSize(p),still());
      if(b.gone===undefined) bossBar(ctx,BOSSES.find(k=>k.id===b.id).label,b.health/b.most*Math.min(1,b.age/ENTER),1-Math.max(0,b.age-ENTER)/BOSS_LASTS);
    }
    for(const p of pops) burstShot(ctx,p);
  });
}
function drawTally() {
  const {x,y,age,title,str,color}=tally;
  if(age>1.4) return;
  const at=Math.max(45,Math.min(W-45,x)), high=Math.round(Math.max(26,Math.min(200,y+sim.cam))-14*(1-Math.exp(-5*age)));
  outlined(title,at,high-9,1,white);
  outlined(str,at,high,age<.1?4:3,color);
}
function drawAnimals() {
  const bird=sim.event?.kind==='bird'?sim.event:null;
  if(!bird && plumes.age>1.3) return;
  inWorld(()=>{
  if(bird) {
    birdShadow(ctx,bird,S.WARN);
    if(bird.age>=S.WARN) drawBird(ctx,bird);
  }
  feathers(ctx,plumes);
  });
}
function outlined(str,x,y,k,color) {
  for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1],[1,1],[0,0]]) label(str,x+i,y+j,i||j?ink:color,k,'center');
}
// The reward jumps out of the blast, inside the picture. The thing is gone by then, so nothing is hidden.
function drawBonus() {
  if(burst.age<.09 || burst.age>1.2) return;
  const x=Math.max(36,Math.min(W-36,burst.x/2)), y=Math.max(12,burst.y/2+sim.cam)+38-12*(1-Math.exp(-5*burst.age));
  const k=burst.age<.16?4:3;
  if(burst.age>.95 && burst.age%.1<.05) return;
  outlined(burst.bomb?'BOUM !':'EXPLOSION !',x,Math.round(y)-9,1,white);
  outlined(burst.bomb?'-1 VIE':'+'+burst.won,x,Math.round(y),burst.bomb?k-1:k,burst.bomb?'#ff6269':gold);
  if(burst.gold) outlined('+'+S.GOLD*sim.pay+' CR',x,Math.round(y)+18,1,gold);
}
// Beside the last tap, on the side with more room, so that the finger does not hide it, and above the gun.
function drawEmpty() {
  if(!sim.reloading || S.rounds(sim)) return;
  const title='CHARGEUR VIDE', w=measure(title,1)+10, h=19, gap=18+(still()?0:Math.round(6*Math.exp(-18*shotAge)));
  const x=Math.max(4,Math.round(aim.x<W/2?aim.x+gap:aim.x-gap-w)), y=Math.round(Math.max(4,Math.min(GROUND_Y-80,aim.y-h/2)));
  rect(ink,x-1,y-1,w+2,h+2); rect('#ff6269',x,y,w,h); rect('#2a1a24',x+1,y+1,w-2,h-2);
  label(title,x+w/2,y+5,white,1,'center');
  rect('#4b3a4a',x+5,y+13,w-10,2);
  rect(gold,x+5,y+13,Math.round((w-10)*(1-sim.reloading/S.WEAPONS[sim.weapon].reload)),2);
}
// Until it has been done once: the bar of rounds can be touched. Beside the gun, over the bar.
function drawHandy() {
  const [o]=sim.objects;
  if(o && !(o.launch>0) && o.y+sim.cam>185) return; // never over the target
  if(handed>=TOLD || sim.boss || sim.reloading || S.rounds(sim)>.6*S.WEAPONS[sim.weapon].mag) return;
  const lines=['TOUCHE LA BARRE','POUR RECHARGER'], w=Math.max(...lines.map(s=>measure(s,1)))+10, x=W-w-3, y=236, mid=x+w/2, hop=still()?0:Math.round(1.5*Math.sin(last/130));
  rect(ink,x-1,y-1,w+2,24); rect(gold,x,y,w,22); rect('#2a1a24',x+1,y+1,w-2,20);
  lines.forEach((s,i)=>label(s,mid,y+4+9*i,i?gold:white,1,'center'));
  for(let i=0;i<5;i++) rect(gold,mid-4+i,y+24+i+hop,9-2*i,1);
}
// The picture jolts with the shot, and again when the revolver hits. What it uncovers keeps its old pixels.
function jolt() {
  if(!shaking || sim.over) return;
  const shot=recoil[sim.weapon].shake*(kits[sim.weapon].silencer?.4:1)*Math.exp(-13*shotAge);
  const hit=clay?.heavy?6*Math.exp(-15*clay.since):0;
  const boom=burst?(burst.bomb?15:8)*Math.exp(-9*burst.age):0;
  const far=3*Math.exp(-7*fizz.age);
  const x=Math.round(boom*Math.sin(70*(burst?.age ?? 0)+1)+shot*.6*Math.sin(95*shotAge)+hit*Math.sin(80*clay?.since || 0)+far*Math.sin(60*fizz.age)), y=Math.round(shot*Math.cos(62*shotAge)-hit+boom*Math.cos(55*(burst?.age ?? 0)));
  if(!x && !y) return;
  ctx.save();
  ctx.resetTransform();
  ctx.beginPath();
  ctx.rect(0,0,360,540);
  ctx.clip();
  ctx.drawImage(canvas,0,0,360,540,x,y,360,540);
  ctx.restore();
}
// Under the field: nothing may cover the target (asked by the player), so the lives are down here too.
function drawLives() {
  const heart = [54,127,127,62,28,8];
  for(let n=0;n<(sim.risky?1:3);n++) for(let j=0;j<6;j++) for(let i=0;i<7;i++)
    if(heart[j] & (1<<i)) rect(n<sim.lives && !(n===0 && sim.lives===1)?'#ff6269':'#534749',10+15*n+2*i,297+2*j,2,2);
  const draw=(x,y,color,part=()=>true)=>{ for(let j=0;j<6;j++) for(let i=0;i<7;i++) if(heart[j] & (1<<i) && part(i,j)) { ctx.fillStyle=color; ctx.fillRect(x+2*i,y+2*j,2,2); } };
  // The last one beats, twice in a row like a real heart.
  if(sim.lives===1) {
    const big=!calm.matches && (pulse<.1 || pulse>.2 && pulse<.3)?1.25:1;
    ctx.save();
    ctx.translate(17,303);
    ctx.scale(big,big);
    draw(-7,-6,big>1?'#ff8f94':'#ff6269');
    ctx.restore();
  }
  // The one just lost flashes, breaks along a jagged line, and its halves fall.
  if(hurt.age<.9) {
    const x=10+15*sim.lives, t=Math.max(0,hurt.age-.15), away=calm.matches?1:Math.round(9*t), fall=calm.matches?0:Math.round(60*t*t-9*t);
    const left=(i,j)=>i<3+j%2;
    if(hurt.age<.15) draw(x,297,white);
    else if(hurt.age<.65 || hurt.age%.1<.05) { draw(x-away,297+fall,'#ff6269',left); draw(x+away,297+fall,'#c93f4b',(i,j)=>!left(i,j)); }
  }
}

// Loudspeaker: two waves when the sound is on, a cross when it is off.
const speaker=['   w   w ','  ww w  w','wwww  w w','wwww  w w','wwww  w w','  ww w  w','   w   w '];
const silent=['   w     ','  ww     ','wwww w  w','wwww  ww ','wwww  ww ','  ww w  w','   w     '];
function drawSpeaker() {
  rect(ink,159,5,16,15);
  (muted?silent:speaker).forEach((row,j)=>[...row].forEach((ch,i)=>{ if(ch==='w') rect(muted?'#9a8f8c':gold,163+i,9+j,1,1); }));
}

// In the corner under the field; the loudspeaker is in its menu.
const PAUSE={x:140,y:288};
function drawPauseButton() {
  for(const x of [159,166]) rect(gold,x,297,4,12);
}

// While playing: how the weapon is doing.
function drawGauges() {
  const w=S.WEAPONS[sim.weapon], hot=w.heat && sim.hot;
  rect(ink,0,272,W,48);
  rect('#48444a',10,281,160,5);
  if(w.heat) rect(hot || sim.heat>.75?'#ff6269':sim.heat>.45?gold:w.color,10,281,Math.round(160*sim.heat),5);
  else rect(w.color,10,281,Math.round(160*(1-sim.cooldown/reload)),5);
  // One block for each round; they come back one by one while it reloads.
  const share=160/w.mag, full=sim.reloading>0?Math.floor(w.mag*(1-sim.reloading/w.reload)):S.rounds(sim), few=full<=w.mag/4;
  for(let i=0;i<w.mag;i++) {
    const x=10+Math.round(i*share);
    rect(i>=full?'#48444a':sim.reloading>0?'#9a8f8c':few?'#ff6269':white,x,275,10+Math.round((i+1)*share)-x-1,4);
  }
  if(sim.reloading>0) label('RECHARGE',90,289,white,1,'center');
  else if(hot) label('SURCHAUFFE',90,289,'#ff6269',1,'center');
}
// The news of the moment, otherwise the score, quietly.
function drawPraise() {
  if(!praise || praise.age>2.4) return label(sim.endless?km(sim.top):String(sim.score),105,298,'#9a8f8c',2,'center');
  if(praise.age>2 && praise.age%.1<.05) return;
  label(praise.title,105,297,praise.color ?? '#93ebc0',1,'center');
  if(praise.note) label(praise.note,105,306,white,1,'center');
}
function learn(index,points) {
  const before=levelOf(xp[index]);
  xp[index]+=points;
  const level=levelOf(xp[index]);
  if(level===before) return false;
  const part=Object.keys(UNLOCK).find(id=>UNLOCK[id]>before && UNLOCK[id]<=level);
  praise={title:'NIVEAU '+level,age:0,note:part && names[part]+' DISPO'};
  sound('level');
  return true;
}
// Told once the last message had time to be read, and only while the thing is in the air.
function announce({id,thing,gold:golden}) {
  const first=!met.includes(thing);
  if(first || raised) due={id,title:S.THINGS[thing].label,note:first?'NOUVEL OBJET !':'PLUS DUR À CASSER'};
  if(golden) due={id,title:S.THINGS[thing].label+' EN OR',note:'+'+S.GOLD*sim.pay+' CRÉDITS',sound:'gold'};
  if(first) met.push(thing);
  dry=sim.dry;
  if(!sim.endless) lessons=sim.lessons;
  save();
  raised=false;
}
function tellDue() {
  if(sim.objects[0]?.id!==due?.id) due=null;
  if(!due || praise?.age<1.2) return;
  praise={title:due.title,note:due.note,color:gold,age:0};
  sound(due.sound ?? 'level');
  due=null;
}
// A hit or an explosion, seen and heard. Never felt by the simulation.
function answer(thing,{x,y},how) {
  const {sound:name,extras:more,cream:creamy,disco:dancing}=react(S.THINGS[thing].id,{x:2*x,y:2*y,...how});
  extras=addExtras(extras,more);
  if(creamy) cream={age:cream.age<2?Math.min(cream.age,.12):0}; // what still sticks does not blink
  if(dancing) disco.left=3;
  if(name) sound(name,{pan:pan(x)});
  if(how.gold) sound(how.gone?'goldShower':'goldCoins',{pan:pan(x)});
}
// New heights: the edge of the next layer, or a weapon that can be bought from now on.
const LAYERS=[[15,'STRATOSPHÈRE'],[100,'ESPACE'],[300,'ORBITE']];
function climb(from,to) {
  const [low,high]=[from,to].map(S.altitude), before=S.altitude(Math.max(from,peak));
  const layer=LAYERS.find(([at])=>low<at && at<=high);
  const i=sim.endless?-1:S.WEAPONS.findIndex((w,i)=>!guns[i] && before<w.altitude && w.altitude<=high);
  if(i>=0) praise={title:S.WEAPONS[i].label,note:'ARME À ACHETER',color:S.WEAPONS[i].color,age:0};
  else if(layer) praise={title:layer[1],note:layer[0]+' KM',color:'#8fd3ff',age:0};
  else return;
  sound('level');
}

// After the game: the weapon it was played with, and the way to the armory.
function drawBar() {
  const {label:name,color}=S.WEAPONS[sim.weapon];
  rect(ink,0,272,W,48);
  label(name,20,278,color);
  label('NIV '+levelOf(xp[sim.weapon]),160,278,white,1,'right');
  ctx.save();
  ctx.resetTransform();
  armsRow(ctx,580,credits);
  ctx.restore();
}

function render(dt) {
  ctx.resetTransform();
  if(shopping) {
    drawArmory(ctx,{hand:sim.weapon,credits,owned,guns,kits,xps:xp,top:peak},view,last/1000);
    return;
  }
  if(album!==null) return drawAlbum(ctx,{met,picked:album,dry},dt);
  if(started) {
    drawBackground();
    inWindow(()=>{
      if(disco.glow) drawDisco(ctx,disco.age,calm.matches || !shaking,disco.glow);
      drawCream(ctx,cream.age);
    });
    if(sim.over) drawBar();
    else drawGauges();
    drawCrash(crash.air?{age:9}:crash,debris(crash.thing));
    if(fizz.age<1.4) inWorld(()=>groundBlast(ctx,{x:2*fizz.x,y:FIELD,age:fizz.age}));
    if(saved.age<1) inWorld(drawSaved);
    if(extras.length) inWorld(()=>extras.forEach(e=>drawExtra(ctx,e)));
    drawWeather(false);
    if(!sim.over) drawEmpty(); // behind the things
    for(const o of sim.objects) drawTarget(o);
    drawAnimals();
    if(!sim.over) drawFight();
    drawWeather(true);
    if(burst) inWorld(()=>drawBurst(ctx,burst));
    inWorld(()=>fireball(ctx,{...blast,x:2*blast.x,y:2*blast.y}));
    weapon(ctx,sim.weapon,last/1000,shotAge,sim.over?{...aim,drop:900*Math.max(0,crash.age-.15)**2}:{...aim,reload:sim.reloading && 1-sim.reloading/S.WEAPONS[sim.weapon].reload},kits[sim.weapon],sim.over?[]:sim.bullets,S.WEAPONS[sim.weapon].heat && sim.hot,shots);
    if(!sim.over && sim.objects[0]?.slow) drawLead(sim.objects[0]); // over the gun, which would hide the words
    if(shotAge<.22 && !sim.over) {
      const radius=4+Math.round(shotAge*12);
      ctx.globalAlpha=1-shotAge/.22;
      for(const sign of [-1,1]) {
        rect(white,aim.x+radius*sign,aim.y-1,1,3);
        rect(white,aim.x-1,aim.y+radius*sign,3,1);
      }
      ctx.globalAlpha=1;
    }
    if(!sim.over) drawHandy();
    jolt();
    if(!sim.over) { hurtRim(ctx,hurt.age); drawLives(); drawPraise(); if(!praise || praise.age>2.4) drawRow(); if(burst) drawBonus(); drawTally(); }
    if(sim.over) drawGameOver(ctx,crash.age,{score:sim.score,won:(sim.score+sim.gifts)*sim.pay,why:losses(sim),best,record,high:km(sim.top),next:nearest(sim.score,sim.thing,record?0:best,guns,credits,peak,was),sent:sent<3,
      ...sim.endless && {title:'ALTITUDE',score:km(sim.top).replace(' KM',''),best:km(far),high:sim.score+' PTS',next:{note:record?'JAMAIS ALLÉ AUSSI HAUT':`ENCORE ${Math.ceil(S.altitude(far)-S.altitude(sim.top)) || 1} KM POUR LE RECORD`}}});
    if(sim.over) drawSpeaker();
    else if(paused) drawPause(ctx,settings());
    else drawPauseButton();
    return;
  }
  drawTitle(ctx,last/1000,{gun:sim.weapon,kit:kits[sim.weapon],name:S.WEAPONS[sim.weapon].label,best:mode==='endless'?km(far) || '0 KM':best,peak:km(peak),credits,persistent,met,mode,place:S.PLACES.find(p=>p.id===place)});
  ctx.scale(2,2);
  drawSpeaker();
}

function frame(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1);
  last = now;
  sing();
  if(shopping || paused) {
    if(shopping) moveGuns(view,view.gun,dt,calm.matches);
    render(dt);
    requestAnimationFrame(frame);
    return;
  }
  if (started && !sim.over) {
    const still = Math.min(hold, dt);
    hold -= still;
    acc += dt - still;
    if (clay) advance(clay, dt - still);
    if (burst) advanceBurst(burst, dt - still);
    while (acc >= S.FIXED_DT) {
      if (trigger && S.WEAPONS[sim.weapon].auto) fire(trigger.p);
      const { x, id, grown } = sim.objects[0] ?? {}, { lives, hits, booms, earned, misses, top, combo, gifts } = sim;
      S.step(sim, S.FIXED_DT);
      for (const { kind, x, y, small, lost, empty, id, points, weapon } of sim.news.splice(0)) {
        if (kind === 'thing') {
          raised = true;
          continue;
        }
        if (kind === 'bomb' && warned < 3) {
          warned++;
          praise = { title: 'NE TIRE PAS !', note: 'LAISSE-LA TOMBER', color: '#ff6269', age: 0 };
          save();
        }
        if (kind === 'lessonLost') {
          crash = { x, age: 0, at: line(), thing: clay?.thing };
          sound('miss', { pan: pan(x) });
        }
        if (kind === 'reload' && empty && handed < TOLD) {
          handed++;
          save();
        }
        if (kind === 'planeHit') tally = { x, y, age: 0, title: 'BANDEROLE !', str: '+' + S.BANNER * sim.pay + ' CR', color: gold };
        if (kind === 'birdHit') {
          plumes = { x, y, age: 0 };
          tally = { x, y, age: 0, title: 'PAUVRE OISEAU !', str: lost ? '-' + lost : 'RATÉ', color: '#ff6269' };
          buzz([60, 30, 60]);
        }
        if (kind === 'presentHit') tally = { x, y, age: 0, title: 'CADEAU !', str: '+' + S.PRESENT * sim.pay + ' CR', color: gold };
        if (kind === 'crateHit') tally = { x, y, age: 0, title: 'COLIS !', str: '+' + S.CRATE * sim.pay + ' CR', color: gold };
        if (kind === 'boss') praise = { title: 'BOSS !', note: 'CASSE SES TIRS', color: '#ff7662', age: 0 };
        if (kind === 'bossHit') buzz(15);
        if (kind === 'shotDown') {
          learn(weapon, points);
          tally = { x, y, age: 0.9, title: '', str: '+' + points, color: white };
          buzz(20);
        }
        if (['shotDown', 'shotPop', 'bossDown'].includes(kind)) pops.push({ id, x, y, age: 0, big: kind === 'bossDown' });
        if (kind === 'bossDown') {
          tally = { x: W / 2, y: 90, age: 0, title: 'BOSS BATTU !', str: '+' + BOSS_GIFT * sim.pay + ' CR', color: gold };
          hold = 0.14;
          buzz([60, 30, 60, 30, 140]);
          sound('goldShower', { pan: pan(x) });
        }
        if (kind === 'bossFled') praise = { title: 'IL S’ENFUIT', color: '#9a8f8c', age: 0 };
        if (kind === 'shotLost') {
          crash = { x, age: 0, air: true };
          pops.push({ id, x, y: y - 8, age: 0 });
          buzz(180);
        }
        if (kind === 'bolt') lightning = { x, y, age: 0 };
        if (kind === 'blast') blast = { x, y, small, age: 0 };
        if (kind === 'bombSafe') {
          fizz = { x, age: 0 };
          buzz(25);
        }
        if (kind === 'bombHit') {
          crash = { x, age: 0, air: true };
          burst = Object.assign(shatter(clay, 2 * x, 2 * y, 1.3), { bomb: true });
          clay = null;
          hold = 0.14;
          buzz([120, 40, 160]);
        }
        sound(kind, { pan: pan(x), small });
      }
      // Kept with the crash: the next one may be thrown while its debris still flies. Under the armour, the level's colours.
      if (sim.lives < lives && !(crash.air && crash.age === 0)) crash = { x, age: 0, at: line(), thing: clay?.kind ? sim.thing : clay?.thing };
      climb(top, sim.top);
      if (sim.hits > hits || sim.booms > booms) { // the last pellets may blow it up without counting as a hit
        if (sim.hits > hits) streak++;
        const { boom } = sim, gone = sim.booms > booms;
        if (sim.hits > hits && (gone ? boom : sim.objects[0]).hit.close) {
          saved = { x: (gone ? boom : sim.objects[0]).x, age: 0, at: line() };
          sound('close', { pan: pan(saved.x) });
        }
        const up = learn((gone ? boom : sim.objects[0]).hit.weapon, sim.earned - earned);
        const ring = clay?.kind === 'armor' ? 1 : S.THINGS[clay?.thing ?? 0].ring; // clay: still known when the hit destroyed it
        const known = clay && clay.id === id, first = !clay?.stage; // an object hit as it is thrown has no picture yet
        if (clay) strike(clay, gone ? boom.hit : sim.objects[0].hit);
        if (clay && sim.endless) clay.bites = [], clay.cracks = [], clay.marks = []; // it turns, but nothing marks it
        // One pattern for all of it, as a new one cuts the last one off.
        buzz([...(gone ? [40, 30, 90] : up ? [] : [15]), ...(up ? gone ? [120, 25, 60, 25] : [25, 60, 25] : [])]);
        hold = gone ? 0.11 : clay?.heavy ? 0.085 : 0.04;
        sound('bounce', { streak, metal: ring, pan: pan(x ?? (gone ? boom : sim.objects[0]).x) }); // no x yet when a clay is hit as it appears
        if (gone) {
          burst = Object.assign(shatter(known ? clay : createClay(0), 2 * boom.x, 2 * boom.y, grown), { won: sim.earned - earned, gold: boom.gold });
          sound('burst', { metal: ring, pan: pan(boom.x) });
        }
        if (known && !clay.kind) answer(clay.thing, gone ? boom : sim.objects[0], { gone, first, gold: clay.gold });
        if (gone) clay = null;
      } else if (sim.misses > misses || sim.lives < lives) streak = 0;
      const next = sim.objects[0];
      if (next && next.id !== clay?.id) {
        clay = createClay(next.id, next.kind, next.thing, next.gold);
        if (!next.kind) announce(next);
        streak = 0; // the notes climb again from the bottom for each clay
        sound('launch', { pan: pan(next.x) });
      }
      if (sim.gifts > gifts) credits += (sim.gifts - gifts) * sim.pay, save();
      tellRow(combo);
      acc -= S.FIXED_DT;
    }
    tellDue();
    if (!beaten && (sim.endless ? far > 0 && sim.top > far : best > 0 && sim.score > best) && !(praise?.age <= 2.4)) {
      beaten = true;
      praise = { title: 'RECORD BATTU !', color: gold, age: 0 };
      sound('level');
    }
    if (sim.score > prevScore) {
      credits+=(sim.score-prevScore)*sim.pay;
      save();
    }
    if (sim.endless && sim.top > far && !sim.objects.length) {
      far = sim.top;
      save();
    }
    if (!sim.endless && sim.top > peak && !sim.objects.length) {
      peak = sim.top;
      save();
    }
    prevScore = sim.score; // a bird takes points away, never credits
    if (sim.lives < prevLives) {
      prevLives = sim.lives;
      hurt = { age: 0 };
      pulse = 0.3; // the first beat comes once the broken one has fallen
      if (sim.endless) record = sim.over && far > was.far;
      else if (sim.over && sim.score > best) {
        best = sim.score;
        record = true;
        save();
      }
      if (!crash.air) {
        sound('miss', { pan: pan(crash.x) });
        buzz(180);
      }
      if (sim.over) sound('over', { record });
    }
  } else {
    acc = 0;
    if (burst) advanceBurst(burst, dt);
  }
  shotAge += dt;
  for (const past of [...shots, ...pops]) past.age += dt;
  pops = pops.filter((p) => p.age < 1);
  shots = shots.filter((shot) => shot.age < 2);
  if (started && !sim.over && sim.lives === 1 && !sim.risky) {
    pulse += dt;
    if (pulse >= 1) {
      pulse %= 1;
      sound('beat');
    }
  }
  extras = advanceExtras(extras, dt);
  disco.age += dt;
  disco.left = Math.max(0, disco.left - dt);
  disco.glow = Math.max(0, Math.min(1, disco.glow + (disco.left ? 3 : -3) * dt));
  row += dt;
  sent += dt;
  for (const past of [saved, lightning, tally, crash, fizz, plumes, blast, hurt, praise, cream]) if (past) past.age += dt;
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame((t) => {
  last = t;
  frame(t);
});

if ('serviceWorker' in navigator) {
  // The page came from the old cache while a new version was downloading: show the new one, but never in the middle of a game.
  const cached = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (cached && !started) location.reload();
  });
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      // An installed game often stays open for days: look for a new version each time it comes back.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(console.error);
  });
}



