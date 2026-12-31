import { AMMO, COOLING, WEAPONS, altitude, loaded } from './sim.js';
import { finishes, COLORS } from './weapon.js';
import { showGun } from './art.js';
import { BAYS, cell, drawWall, gunAt, pageOf, place } from './rack.js';
import { text as write, button, measure, padlock, panel } from './type.js';
import { MAX_LEVEL, UNLOCK, levelOf, need, progress, unlocked } from './levels.js';

export const prices={sight:5,lamp:10,silencer:15};
const accessories=Object.keys(prices);
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? {matches:false};
export const names={sight:'VISEUR',lamp:'LAMPE',silencer:'SILENCIEUX'};
const order=BAYS.flatMap(({weapons})=>weapons);
const tints=['OR','GLACIER','CUIVRE','ROSE','AMÉTHYSTE','GRAPHITE','LAVE','FOUDRE','GALAXIE','PRISME','MATRICE','VENIN'];

// A moving skin is bought once for all weapons.
export const skinId=i=>'skin'+finishes[i].skin;
export const skins=finishes.flatMap((p,i)=>p.skin?[skinId(i)]:[]);
const usable=(i,owned)=>!!finishes[i] && (!finishes[i].skin || !!owned[skinId(i)]);
export function pickFinish(i,view,kit,owned) {
  view.part=null;
  view.skin=usable(i,owned)?null:i;
  if(view.skin===null) kit.finish=i;
}
export function buySkin(view,kit,owned,credits) {
  const i=view.skin, {price}=finishes[i];
  if(owned[skinId(i)] || credits<price) return credits;
  owned[skinId(i)]=true;
  kit.finish=i;
  view.skin=null;
  return credits-price;
}

// Ammunition is bought for each weapon.
export const ammoKey=(gun,id)=>'ammo'+gun+id;
const special=Object.keys(AMMO).filter(id=>AMMO[id].price);
export const ammoKeys=WEAPONS.flatMap((_,gun)=>special.map(id=>ammoKey(gun,id)));
const loadable=(gun,id,owned)=>Object.hasOwn(AMMO,id ?? '') && (!AMMO[id].price || !!owned[ammoKey(gun,id)]);
// What is owned goes into the gun at once, the rest is only looked at.
export function pickAmmo(id,view,kit,owned) {
  view.ammo=id;
  if(loadable(view.gun,id,owned)) kit.ammo=id;
}
export function buyAmmo(view,kit,owned,guns,credits) {
  const {gun,ammo}=view, {price}=AMMO[ammo];
  if(!guns[gun] || loadable(gun,ammo,owned) || credits<price) return credits;
  owned[ammoKey(gun,ammo)]=true;
  kit.ammo=ammo;
  return credits-price;
}
// The window with the ammunition, below the table so that the change shows there.
const ROWS=Object.keys(AMMO);
export function ammoAction(x,y) {
  if(x<13 || x>=347 || y<182 || y>=536) return {close:true};
  if(y>=216 && y<466) return {pick:ROWS[Math.floor((y-216)/50)]};
  if(y>=474 && y<526) return x<234?{buy:true}:{close:true};
  return null;
}

export function loadKits(saved,owned,xp) {
  return WEAPONS.map((weapon,i)=>{
    const prior=saved?.[i];
    const kit={finish:Number.isInteger(prior?.finish) && usable(prior.finish,owned) ? prior.finish : i%COLORS};
    kit.ammo=loadable(i,prior?.ammo,owned)?prior.ammo:'normal';
    for(const id of accessories) kit[id]=!!owned[id] && unlocked(id,xp[i]) && prior?.[id]!==false;
    return kit;
  });
}

// The first three weapons belong to the player from the start.
export const loadGuns=saved=>WEAPONS.map((w,i)=>!w.price || saved?.[i]===true);
export const reached=(index,top)=>altitude(top)>=(WEAPONS[index].altitude ?? 0);
export function buyGun(index,guns,credits,top) {
  const {price}=WEAPONS[index];
  if(guns[index] || !reached(index,top) || credits<price) return credits;
  guns[index]=true;
  return credits-price;
}
// For one shot, all pellets on the clay: the share it breaks off on average in percent, and the push with the pistol at 100.
export const damage=({power,burn=0,pellets=1})=>Math.round(26*(power+burn)*pellets);
// Shots in a second that it can keep up: without getting too hot, and with the time to reload.
export const rate=({cooldown,heat,mag,reload})=>mag/((mag-1)/Math.min(1/cooldown,heat?COOLING/heat:Infinity)+reload);
export const push=({lift,pellets=1})=>Math.round(100*lift+7*(pellets-1));
// The table of a gun: name of the row, value, colour, what it means for the player who touches it. Each bar is measured against the best of all guns.
const comma=n=>n.toFixed(1).replace('.',',');
export const sheet=[
  ['DÉGÂTS',damage,'#ff9273',['CE QU’UN TIR CASSE EN MOYENNE.','À 50, IL FAUT ENVIRON DEUX TIRS','POUR CASSER LE DISQUE DE PLÂTRE.']],
  ['POUSSÉE',push,'#6ee7ff',['FORCE QUI RENVOIE L’OBJET.','PLUS ELLE EST HAUTE, PLUS IL','MONTE. LE BLOK 17 VAUT 100.']],
  ['VITESSE',w=>w.speed,'#ffcf68',['VITESSE DE LA BALLE.','PLUS ELLE EST RAPIDE, MOINS','TU DOIS VISER EN AVANCE.']],
  ['CADENCE',rate,'#93ebc0',['TIRS PAR SECONDE, RECHARGE','COMPRISE. PLUS ELLE EST HAUTE,','PLUS TU TIRES VITE.'],comma],
  ['POINTS',w=>w.points,'#d3a6ff',['POINTS GAGNÉS À CHAQUE TOUCHE.','TU REÇOIS AUTANT DE CRÉDITS','POUR ACHETER DES ARMES.']]
].map(([name,of,color,help,show=String])=>({name,of,color,help,show,most:Math.max(...WEAPONS.map(of))}));
export const step=(gun,by)=>order[(order.indexOf(gun)+by+order.length)%order.length];

// gun: the one that is shown, not always the one in the hand: it can be looked at before it is bought.
export function newView(gun=0) {
  return {gun,page:pageOf(gun),
    scroll:pageOf(gun), // what is seen of the wall, in pages: follows the finger, then settles on `page`
    held:false, // a finger is on the wall
    ammo:null, // the kind that is looked at while the window with the ammunition is open
    stat:null, // the row of the table that is being explained
    part:null,skin:null, // skin: one that is tried on before it is bought
    auto:!calm.matches, // it turns by itself until a finger takes it
    angle:-.38,pitch:.16,expanded:false,gap:0,
    open:false, // a gun is in front, otherwise the whole wall is seen
    panel:0, // how far its controls have come in
    age:0,
    out:WEAPONS.map(()=>0), // how far each gun has come off the wall
    left:[] // how each gun stood when it was sent back
  };
}

const last=BAYS.at(-1).page;
// A finger that has moved dx pixels to the right pulls the wall along, and only a little past its ends.
export function pull(from,dx) {
  const at=from-dx/360, end=Math.max(0,Math.min(last,at));
  return end+(at-end)*.25;
}
// The page to settle on once it lets go: a quarter of the width, or a short flick, is enough.
export const turnTo=(page,dx,seconds)=>Math.abs(dx)>90 || Math.abs(dx)>24 && seconds<.25?Math.max(0,Math.min(last,page-Math.sign(dx))):page;

const FLIGHT=.7;
// Take gun `next` off the wall. The one in front goes back to its place.
export function takeGun(view,now,next) {
  if(view.open && now===next) return;
  if(view.open) sendBack(view,now);
  view.gun=next;
  view.page=view.scroll=pageOf(next);
  Object.assign(view,{open:true,stat:null,ammo:null,part:null,skin:null,auto:!calm.matches,angle:-.38,pitch:.16,expanded:false,gap:0});
}
export function sendBack(view,now) {
  view.left[now]={angle:view.angle,pitch:view.pitch,gap:view.gap};
  view.open=false;
  view.stat=view.ammo=null;
  view.part=null;
  view.skin=null;
}
export function moveGuns(view,selected,dt,calm=false) {
  const move=(k,goal,time)=>calm?goal:k<goal?Math.min(goal,k+dt/time):Math.max(goal,k-dt/time);
  view.age+=dt;
  if(!view.held) {
    view.scroll+=(view.page-view.scroll)*(1-Math.exp(-14*dt));
    if(calm || Math.abs(view.page-view.scroll)<.002) view.scroll=view.page;
  }
  view.out=view.out.map((k,i)=>move(k,view.open && i===selected?1:0,FLIGHT));
  view.panel=move(view.panel,view.open?1:0,.35);
  view.gap+=(Number(view.expanded)-view.gap)*(1-Math.exp(-9*dt));
  if(view.auto) view.angle+=.8*dt;
}

export function armoryAction(x,y,open=true,page=0) {
  if(x<0 || x>=360 || y<0 || y>=640) return null;
  const col=Math.floor(x/120);
  if(!open) {
    if(y<48) return x<54?{close:true}:null;
    if(y>=572) return x<232?{close:true}:null;
    const bay=BAYS.find(b=>b.page===page && y>=b.y && y<b.y+b.h);
    return bay?{weapon:gunAt(bay,x,y)}:null;
  }
  if(y<48) return x<54?{back:true}:null;
  if(y<90) return x<56?{step:-1}:x>=304?{step:1}:null;
  if(y>=94 && y<174) return {stat:Math.floor((y-94)/16)};
  if(y<334) return {drag:true};
  if(y<359) return x<240?{toggle:x<122?'auto':'expanded'}:{ammo:true};
  if(y<389) return null; // the name of the skin
  if(y<470) return {finish:Math.floor(x/60)+(y<429?0:COLORS)};
  if(y<537) return {part:accessories[col]};
  if(y>=576 && y<631) return x<238?{apply:true}:{back:true};
  return null;
}

export function applyPart(part,kit,owned,credits,xp) {
  if(!Object.hasOwn(prices,part) || !unlocked(part,xp)) return credits;
  if(!owned[part]) {
    if(credits<prices[part]) return credits;
    credits-=prices[part];
    owned[part]=true;
  }
  kit[part]=!kit[part];
  return credits;
}

const icons = {
  sight: [' w     w ',' bbbbbbb ',' b     b ',' b  a  b ',' bbbbbbb ','aaaaaaaaa',' db   bd '],
  lamp: ['     aa  ',' aaaaabwa','wbbbbbbwa','ddddddbwa','     aa  ','   dd    '],
  silencer: [' wwwwwwww','abbbdbbba','abbddbbba',' dddddddd'],
};

// Over the gun, right below the table. A touch anywhere closes it.
function drawHelp(c,{name,of,color,show,help},weapon) {
  c.save();
  c.resetTransform();
  c.fillStyle='rgba(9,7,10,.6)';
  c.fillRect(0,174,360,466);
  panel(c,13,182,334,134);
  c.fillStyle=color;
  c.fillRect(15,184,330,3);
  write(c,name,26,200,3,color);
  write(c,show(of(weapon)),334,200,3,color,'right');
  help.forEach((line,i)=>write(c,line,26,228+18*i,2,'#fff3d4'));
  write(c,'BARRE PLEINE · MEILLEURE ARME',180,294,2,'#c1bac0','center');
  c.restore();
}

function drawAmmo(c,view,kit,owned,mine,credits) {
  c.save();
  c.resetTransform();
  c.fillStyle='rgba(9,7,10,.6)';
  c.fillRect(0,174,360,466);
  panel(c,13,182,334,354);
  write(c,'MUNITIONS',26,192,3,'#ffcf68');
  ROWS.forEach((id,i)=>{
    const {label,help,price,color}=AMMO[id], y=216+50*i, on=kit.ammo===id, have=loadable(view.gun,id,owned);
    if(id===view.ammo) { c.fillStyle='#a4813e'; c.fillRect(18,y,324,48); c.fillStyle='#403019'; c.fillRect(20,y+2,320,44); }
    c.fillStyle=color;
    c.fillRect(26,y+12,5,24);
    write(c,label,40,y+10,2,color);
    write(c,on?'EN PLACE':have?'ACQUISE':price+' CR',334,y+10,2,on?'#93ebc0':have?'#c1bac0':'#ffcf68','right');
    write(c,help,40,y+28,2,'#fff3d4');
  });
  const {price}=AMMO[view.ammo], have=loadable(view.gun,view.ammo,owned), can=mine && !have && credits>=price;
  if(can) button(c,24,474,206,44);
  else { c.fillStyle='#373338'; c.fillRect(24,474,206,48); }
  write(c,have?'EN PLACE':!mine?'ACHÈTE L’ARME AVANT':can?'ACHETER '+price+' CR':'IL MANQUE '+(price-credits)+' CR',127,491,2,can?'#110f12':'#c1bac0','center');
  c.fillStyle='#433e3e'; c.fillRect(240,474,96,48);
  c.fillStyle='#171519'; c.fillRect(241,475,94,46);
  write(c,'FERMER',288,493,2,'#fff3d4','center');
  c.restore();
}

export function drawArmory(ctx,{hand,credits,owned,guns,kits,xps,top},view,time) {
  const selected=view.gun, mine=guns[selected], weapon=WEAPONS[selected];
  const kit=kits[selected], xp=xps[selected], level=levelOf(xp);
  const gold='#ffcf68',white='#fff3d4',grey='#c1bac0',ink='#110f12';
  function box(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  // Centred on y.
  function text(str,x,y,k,color=white,align='center') {
    write(ctx,str,x,Math.round(y-2.5*k),k,color,align);
  }
  function tile(x,y,w,h,active) {
    box(x,y,w,h,active?'#a4813e':'#433e3e');
    box(x+1,y+1,w-2,h-2,active?'#403019':'#171519');
  }
  const terms=i=>reached(i,top)?WEAPONS[i].price+' CR':'ATTEINS '+WEAPONS[i].altitude+' KM';
  function icon(id,x,y,accent) {
    const k=2;
    const colors={a:accent,b:'#898897',w:white,d:'#52505e'};
    const sprite=icons[id];
    const left=x-Math.round(sprite[0].length*k/2),top=y-Math.round(sprite.length*k/2);
    sprite.forEach((line,j)=>{
      for(let i=0;i<line.length;i++){
        const color=colors[line[i]];
        if(color) box(left+i*k,top+j*k,k,k,color);
      }
    });
  }
  ctx.save();
  ctx.resetTransform();
  const part=view.part;
  const equipped=part && kit[part];
  const skin=view.skin===null?null:finishes[view.skin], look=view.skin ?? kit.finish;
  const shown=part?{...kit,[part]:!equipped}:kit;

  // The wall. The guns that hang there gleam in turn as long as nothing is in front.
  const away=view.out.flatMap((k,i)=>k>0?[i]:[]);
  // While the wall is pulled they hang still: that keeps it smooth.
  const aside=page=>Math.round((page-view.scroll)*360), still=view.panel===0 && Number.isInteger(view.scroll);
  if(!still) box(0,48,360,522,'#0b0809');
  for(let page=0;page<=last;page++) if(Math.abs(aside(page))<360) {
  ctx.save();
  ctx.translate(aside(page),0);
  drawWall(ctx,kits,away,(c,i,wall)=>showGun(c,view.panel===0?(time+i*1.7)%6.5:5,i,kits[i],finishes[kits[i].finish],place(i),0,{},wall===undefined?{}:{wall}),still,page);
  BAYS.filter(bay=>bay.page===page).forEach(({weapons,y,h},n)=>{
    for(const i of weapons) {
      const {x,y,w,h}=cell(i), line=y+h-9;
      if(!guns[i]) {
        const color=reached(i,top)?gold:grey;
        if(!away.includes(i)) box(x,y,w,h,'rgba(8,6,10,.5)');
        padlock(ctx,x+w-15,line-3,color,ink);
        text(terms(i),x+8,line,2,color,'left');
        continue;
      }
      text('NIV '+levelOf(xps[i]),x+8,line,2,white,'left');
      if(i===hand) text('EN MAIN',x+w-8,line,2,'#93ebc0','right');
      box(x+8,line+7,60,2,'#48444a');
      box(x+8,line+7,Math.round(60*progress(xps[i])),2,'#93ebc0');
    }
    // The lamps come on one bay after the other.
    const dark=1-Math.max(0,Math.min(1,(view.age-.1-n*.13)/.12));
    if(dark>0) box(0,y-2,360,h+4,`rgba(8,6,8,${.85*dark})`);
  });
  ctx.restore();
  }
  const front=Math.max(...view.out);
  if(front>0) box(0,0,360,640,`rgba(9,7,10,${.93*front})`);
  // Those on their way back first, the chosen one over them.
  for(const i of away.sort((a,b)=>(a===selected)-(b===selected))) {
    const chosen=i===selected && view.open;
    ctx.save();
    ctx.translate(Math.round(aside(pageOf(i))*(1-view.out[i])),0); // home to its own page
    showGun(ctx,time,i,chosen?shown:kits[i],finishes[chosen?look:kits[i].finish],place(i),view.out[i],chosen?view:view.left[i]);
    ctx.restore();
  }

  box(0,0,360,48,ink);
  for(let i=0;i<6;i++) {
    box(15+i*2,23-i*2,4,3,gold);
    box(15+i*2,23+i*2,4,3,gold);
  }
  if(view.open && mine) {
    text('NIV '+level,48,17,2,white,'left');
    text(level===MAX_LEVEL?'MAX':xp-need(level)+' SUR '+(need(level+1)-need(level))+' XP',228,17,2,'#93ebc0','right');
    box(48,28,180,6,'#48444a');
    box(48,28,Math.round(180*progress(xp)),6,'#93ebc0');
  } else text('ARMURERIE',48,25,3,white,'left');
  text(credits+' CR',350,25,credits<10000?3:2,gold,'right'); // five digits would run into the experience
  const slide=1-view.panel*view.panel*(3-2*view.panel);
  if(slide>0) {
    // Below the wall: the way back to the game.
    ctx.save();
    ctx.translate(0,Math.round(72*(1-slide)));
    box(0,570,360,70,ink);
    button(ctx,10,578,218,44);
    text('RETOUR',119,600,3,ink);
    // Where we are on the wall, and to which side it goes on.
    text('GLISSE',294,592,2,grey);
    for(let page=0;page<=last;page++) box(294-9*last-4+18*page,606,8,8,page===Math.round(view.scroll)?gold:'#5b545c');
    for(const [x,way,more] of [[258,1,view.page>0],[330,-1,view.page<last]]) if(more) for(let j=-4;j<=4;j++) box(x+way*Math.abs(j)-2,609+j,3,1,gold);
    ctx.restore();
  }
  if(view.panel===0) { ctx.restore(); return; }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,48,360,592);
  ctx.clip();
  ctx.translate(0,-Math.round(126*slide));
  for(const [x,way] of [[10,1],[306,-1]]) {
    tile(x,50,44,38,false);
    for(let j=-6;j<=6;j++) box(x+22+way*(Math.abs(j)-3)-2,68+2*j,5,2,gold);
  }
  tile(60,50,240,38,true);
  // The name in large letters, its accents need room above; below it what kind of gun it is.
  text(weapon.label,180,64,/[ÉÈÀÂ]/.test(weapon.label)?2:3,gold);
  text(weapon.type,180,80,2,white);
  tile(10,91,340,82,false);
  sheet.forEach(({name,of,color,show,most},i)=>{
    const y=102+16*i, value=of(loaded(selected,view.ammo ?? kit.ammo));
    if(i) box(16,y-9,328,1,'#2b272b');
    if(i===view.stat) box(12,y-8,336,15,'#403019');
    text(name,18,y,2,white,'left');
    box(118,y-3,170,7,'#2f2b30');
    box(118,y-3,Math.max(4,Math.min(170,Math.round(170*value/most))),7,color);
    text(show(value),342,y,2,color,'right');
  });

  ctx.restore();
  ctx.translate(0,Math.round(308*slide));
  box(0,332,360,308,ink);
  ['ROTATION','ÉCLATÉ','MUNITIONS'].forEach((label,i)=>{
    const active=[view.auto,view.expanded,false][i];
    const x=10+115*i;
    tile(x,335,110,23,active);
    if(i===2) { text(label,x+55,347,2,kit.ammo==='normal'?gold:AMMO[kit.ammo].color); return; }
    const color=active?gold:grey;
    // Icon and word together sit in the middle.
    const from=Math.round((110-24-measure(label,2))/2);
    ctx.save();
    ctx.translate(from-6,-37);
    if(i===0) {
      for(let j=0;j<12;j++) box(x+13+Math.round(7*Math.cos(j*.46)),382+Math.round(7*Math.sin(j*.46)),3,3,color);
      box(x+12,374,8,2,color);box(x+18,370,2,6,color);
    } else {
      for(let j=0;j<3;j++) box(x+7+2*j,387-j*6,15,3,color);
    }
    text(label,x+30,384,2,color,'left');
    ctx.restore();
  });
  // The skin on the gun, by its name, right above the colours to choose from.
  const p=finishes[look], tried=view.skin!==null;
  tile(10,361,340,27,true);
  box(16,366,17,17,p[3]); box(16,366,17,11,p[4]); box(16,366,17,3,p[5]);
  text('SKIN',41,377,2,grey,'left');
  text(tints[look],84,377,3,white,'left');
  text(tried?p.price+' CR':'ÉQUIPÉ',342,377,2,tried?gold:'#93ebc0','right');
  finishes.forEach((p,i)=>{
    const x=60*(i%COLORS)+10, y=i<COLORS?391:432;
    if(i===look) box(x-2,y-1,44,36,white);
    tile(x,y,40,34,i===look);
    if(!p.skin) {
      box(x+8,y+6,24,22,p[3]);
      box(x+8,y+6,24,14,p[4]);
      box(x+8,y+6,24,3,p[5]);
      return;
    }
    // Its colours pass by: this one moves.
    const row=[p[2],...p.more.flatMap(r=>[r[3],r[4]])], at=calm.matches?0:Math.floor(time*5);
    for(let j=0;j<11;j++) for(let k=0;k<12;k++) box(x+8+2*k,y+6+2*j,2,2,row[Math.floor((k+j+at)/3)%row.length]);
    if(owned[skinId(i)]) return;
    const color=credits<p.price?grey:gold;
    box(x+25,y+18,14,15,ink); box(x+29,y+20,6,2,color); box(x+28,y+21,2,4,color); box(x+34,y+21,2,4,color); box(x+27,y+25,10,6,color);
  });
  accessories.forEach((id,i)=>{
    const x=i*116+10;
    tile(x,473,108,60,id===part);
    const color=kit[id]?'#93ebc0':id===part?gold:grey;
    icon(id,x+54,485,color);
    text(names[id],x+54,503,2,white);
    text(!unlocked(id,xp)?'NIVEAU '+UNLOCK[id]:!owned[id]?prices[id]+' CR':kit[id]?'ÉQUIPÉ':'ACQUIS',x+54,520,2,color);
  });

  const cost=!mine?weapon.price:skin?skin.price:prices[part];
  const far=!mine && !reached(selected,top);
  const low=part && !unlocked(part,xp);
  const locked=mine?low || skin && credits<cost || part && !owned[part] && credits<cost:far || credits<cost;
  const info=far?'ATTEINS '+weapon.altitude+' KM POUR ACHETER':
    !mine?locked?'IL MANQUE '+(cost-credits)+' CR':'NOUVELLE ARME · GLISSE POUR TOURNER':
    skin?locked?'IL MANQUE '+(cost-credits)+' CR':'APERÇU · POUR TOUTES TES ARMES':
    !part?'GLISSE L’ARME · TOUCHE UNE STAT':
    low?'APERÇU · NIVEAU '+UNLOCK[part]+' REQUIS':
    locked?'APERÇU · IL MANQUE '+(cost-credits)+' CR':
    'APERÇU '+(equipped?'SANS ':'AVEC ')+names[part];
  text(info,180,556,2,grey);
  tile(242,578,108,52,false);
  text('RANGER',296,604,2);
  if(locked) box(10,578,224,52,'#373338');
  else button(ctx,10,578,224,48);
  const action=!mine?far?'VERROUILLÉ':'ACHETER '+cost+' CR':skin?'ACHETER '+cost+' CR':!part?'UTILISER':low?'VERROUILLÉ':owned[part]?equipped?'RETIRER':'ÉQUIPER':'ACHETER '+cost+' CR';
  text(action,122,602,3,locked?grey:ink);
  ctx.restore();
  if(view.stat!==null) drawHelp(ctx,sheet[view.stat],loaded(selected,kit.ammo));
  if(view.ammo!==null) drawAmmo(ctx,view,kit,owned,mine,credits);
}
