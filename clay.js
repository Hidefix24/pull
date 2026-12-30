// The clay as a solid disc that tumbles. x to the right, y down, z towards the player; sizes in canvas pixels.
import { fill } from './weapon.js';
import { WEAPONS } from './sim.js';
import { paintThing, rampOf, scar, GOLD_RAMP } from './things.js';

const RADIUS=17, THICK=7;
const ramp=['#6e3038','#8d3a2c','#b84a2c','#d4632f','#f08a48','#ffb066','#ffd291'];
// The bomb is black with red marks, the armoured clay is steel.
const ramps={
  bomb:['#08070b','#17151d','#24212b','#322e3d','#433d50','#5a5268','#f0503c'],
  armor:['#1c2836','#33465a','#4f6880','#7791a8','#a5bccd','#d0e0ea','#ffffff']
};
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
const inks=ramp.map(rgb), special={bomb:ramps.bomb.map(rgb),armor:ramps.armor.map(rgb)}, golds=GOLD_RAMP.map(rgb), dark=rgb('#4a1f29'), white=[255,244,215];
const LIGHT=[-.48,-.72,.5];

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{ const l=Math.hypot(...a) || 1; return a.map(k=>k/l); };
const turn=(a,axis,angle)=>{
  const c=Math.cos(angle), s=Math.sin(angle), k=dot(axis,a)*(1-c), x=cross(axis,a);
  return a.map((v,i)=>v*c+x[i]*s+axis[i]*k);
};

// n: axis of the disc, u: a mark on it. spin: turning speed in rad/s around each axis of the picture.
// gold: all of it in gold. thing: another object in place of the disc, index in THINGS. The bomb and the armoured clay stay discs. stage: 1 once it was hit.
export function createClay(id,kind,thing=0,gold=false) {
  const n=unit([.18,-.9,.42]), u=unit(cross(n,[0,0,1]));
  return {id,kind,gold,thing:kind?0:thing,stage:0,marks:[],n,u,spin:n.map(k=>k*11),drift:[.5,0,.9],bites:[],cracks:[],since:9,push:[0,0],chips:[]};
}

// `hit`: where the bullet struck, from the centre in game pixels, and its direction.
export function strike(clay,{x,y,ux,uy,weapon=0,damage=.27}) {
  const heavy=WEAPONS[weapon].points>1; // the strong weapons
  const reach=Math.max(1,Math.hypot(x,y)/6), at=[x/reach/6,y/reach/6,0];
  // The bullet flies away from us and upwards: off-centre it levers the disc over, dead centre it flips it backwards.
  const lever=cross(at,[ux*.6,uy*.6,-1]);
  const axis=unit([lever[0]+uy*.45,lever[1]-ux*.45,lever[2]+(Math.random()-.5)*.5]);
  const speed=(heavy?25:19)+Math.random()*7;
  clay.stage=1; // first, so that the mark is on what is left of the thing
  if(clay.thing) scar(clay,2*x,2*y,damage);
  const spin=clay.spin.map((k,i)=>k*.25+axis[i]*speed);
  // Whirling flat like a wheel hardly shows: keep that part small, so that every hit turns the disc over.
  const flat=dot(spin,clay.n), most=.6*speed, whirl=Math.max(-most,Math.min(most,flat));
  const over=unit(spin.map((k,i)=>k-flat*clay.n[i]));
  clay.spin=over.map((k,i)=>k*speed+whirl*clay.n[i]);
  clay.drift=over.map(k=>k*4);
  clay.since=0;
  clay.heavy=heavy;
  clay.push=[ux,uy];
  // A piece is gone from the edge where the bullet struck, and a crack runs on from there.
  const v=cross(clay.n,clay.u), p=[at[0]+ux*.01,at[1]+uy*.01,0], a=Math.atan2(dot(p,v),dot(p,clay.u))+(Math.random()-.5)*.8;
  const bite={x:.98*Math.cos(a),y:.98*Math.sin(a),r:(clay.kind==='armor'?.6:1)*(heavy?1.12:1)*(.26+.9*damage),seed:Math.random()*6};
  clay.bites.push(bite);
  const way=a+Math.PI+(Math.random()-.5)*1.6;
  clay.cracks.push([0,.35,.7,1.05].map((k,i)=>{
    const d=way+(i%2?.35:-.35)*k, r=bite.r+k;
    return [bite.x+Math.cos(d)*r,bite.y+Math.sin(d)*r];
  }));
  for(let i=0;i<(heavy?30:16);i++) {
    const a=Math.random()*2*Math.PI, s=(heavy?1.5:1)*(30+Math.random()*150);
    clay.chips.push({x:at[0]*RADIUS,y:at[1]*RADIUS,vx:Math.cos(a)*s+ux*110,vy:Math.sin(a)*s+uy*110,age:0,
      life:.35+Math.random()*.35,size:i<4?4:i<10?3:2,color:colorsOf(clay)[2+i%5]});
  }
}

export function advance(clay,dt) {
  const speed=Math.hypot(...clay.spin), axis=unit(clay.spin);
  clay.n=unit(turn(clay.n,axis,speed*dt));
  const u=turn(clay.u,axis,speed*dt), off=dot(u,clay.n);
  clay.u=unit(u.map((k,i)=>k-off*clay.n[i]));
  // Air calms the tumbling down to a slow one, but the disc keeps whirling around its own axis.
  const calm=1-Math.exp(-1.5*dt);
  clay.spin=clay.spin.map((k,i)=>k+(clay.n[i]*7+clay.drift[i]-k)*calm);
  clay.since+=dt;
  clay.chips=clay.chips.filter(c=>(c.age+=dt)<c.life);
  for(const c of clay.chips) { c.vy+=420*dt; c.x+=c.vx*dt; c.y+=c.vy*dt; }
}

// Is there still clay at this place of the disc? Both in shares of the radius.
const whole=(bites,x,y)=>x*x+y*y<=1 && bites.every(b=>{
  const a=Math.atan2(y-b.y,x-b.x);
  return Math.hypot(x-b.x,y-b.y)>b.r*(1+.13*Math.sin(5*a+b.seed)+.08*Math.sin(11*a+2*b.seed));
});
const beside=([ax,ay],[bx,by],x,y)=>{
  const dx=bx-ax, dy=by-ay, k=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(x-ax-k*dx,y-ay-k*dy);
};

const tones=(kind,gold)=>special[kind] ?? (gold?golds:inks);
const colorsOf=clay=>clay.gold?GOLD_RAMP:ramps[clay.kind] ?? rampOf(clay.thing) ?? ramp;
// Colour of the disc at x,y from its centre, or null beside it and where a piece is gone.
export function shade({n,u,bites,cracks,kind,gold},x,y) {
  const inks=tones(kind,gold);
  const R=RADIUS, side=Math.hypot(n[0],n[1]), front=n[2]<0?-1:1;
  const mx=side>1e-6?n[0]/side:1, my=side>1e-6?n[1]/side:0;
  const a=x*mx+y*my, b=y*mx-x*my; // along and across the short axis of the ellipse
  if(Math.abs(b)>R) return null;
  // Two directions in the disc: t lies flat in the picture, w leans towards us.
  const t=[-my,mx,0], w=[-n[2]*mx,-n[2]*my,side], v=cross(n,u);
  const tu=dot(t,u), tv=dot(t,v), wu=dot(w,u), wv=dot(w,v);
  const place=q=>[(b*tu+q*wu)/R,(b*tv+q*wv)/R];
  const edge=front*side*THICK/2, far=Math.sqrt(R*R-b*b);
  if(Math.abs(n[2])>.04) {
    const q=(edge-a)/n[2], [px,py]=place(q);
    if(Math.abs(q)<=far && whole(bites,px,py)) {
      if(cracks.some(line=>line.some((p,i)=>i && beside(line[i-1],p,px,py)<.05))) return dark;
      const p=t.map((k,i)=>b*k+q*w[i]), r=Math.hypot(px,py), angle=Math.atan2(py,px);
      let level=2.2+2*dot(n,LIGHT)*front;
      if(front<0) level+=r>.84?.2:r>.74?-1.6:-1.1; // hollow underneath
      else if(r>.84) level+=1;
      else if(r>.72) level-=1.2;
      else {
        level+=.9*dot(p,LIGHT)/R; // domed
        if(r>.3 && ((angle+Math.PI)*3/(2*Math.PI))%1<.2) level+=1.3; // three marks, so that the whirling shows
      }
      return inks[Math.max(1,Math.min(6,Math.round(level)))];
    }
  }
  // The rim on our side, lighter towards the sun.
  const [rx,ry]=place(far*.99);
  if(Math.abs(a+n[2]*far)<=Math.abs(edge) && whole(bites,rx,ry)) {
    const out=unit([b*t[0]+far*w[0],b*t[1]+far*w[1],0]);
    return inks[Math.round(1.6+2.2*Math.max(0,dot(out,LIGHT)))];
  }
  // Through a gap: the first broken wall behind it.
  if(bites.length) for(let q=far;q>-far;q-=.8) if(Math.abs(a+n[2]*q)<=Math.abs(edge) && whole(bites,...place(q))) return inks[1];
  return null;
}

const sprites={};
export function drawClay(c,clay,x,y,scale) {
  const SIZE=clay.thing?88:54, mid=SIZE/2-.5; // room for one and a half times the size
  const sprite=sprites[SIZE]??=Object.assign(document.createElement('canvas'),{width:SIZE,height:SIZE});
  const pen=sprite.getContext('2d',{willReadFrequently:true}), image=pen.createImageData(SIZE,SIZE);
  // Knocked away from us for a moment.
  const knock=Math.exp(-clay.since*16), size=scale*(1-.2*knock), cell=Math.max(1,Math.round(size));
  const cells=clay.thing?paintThing(clay,SIZE,size/cell):Array.from({length:SIZE*SIZE},(_,k)=>shade(clay,(k%SIZE-mid)*cell/size,(Math.floor(k/SIZE)-mid)*cell/size));
  const line=rgb(colorsOf(clay)[0]);
  cells.forEach((color,k)=>{
    // Outline, also round the gaps. The disc never reaches the border of the sprite.
    color??=[1,-1,SIZE,-SIZE].some(d=>cells[k+d])?line:null;
    if(color) image.data.set([...(clay.since<.045?white:color),255],4*k);
  });
  pen.putImageData(image,0,0);
  const cx=Math.round(x+clay.push[0]*9*knock), cy=Math.round(y+clay.push[1]*9*knock);
  c.imageSmoothingEnabled=false;
  c.drawImage(sprite,cx-SIZE/2*cell,cy-SIZE/2*cell,SIZE*cell,SIZE*cell);
}

// The clay blows up: shards that tumble, crumbs and dust. x, y in canvas pixels.
export function shatter(clay,x,y,scale=1) {
  const v=cross(clay.n,clay.u), [px,py]=clay.push;
  const shards=Array.from({length:18},(_,i)=>{
    const a=i*2.4, r=RADIUS*scale*Math.sqrt((i+.5)/18), at=[0,1].map(k=>r*(Math.cos(a)*clay.u[k]+Math.sin(a)*v[k]));
    const way=Math.random()*2*Math.PI, s=70+Math.random()*230;
    return {x:at[0],y:at[1],vx:Math.cos(way)*s+at[0]*6+px*60,vy:Math.sin(way)*s+at[1]*6+py*60-40,
      size:(4+Math.random()*6)*scale,angle:way,turn:(Math.random()-.5)*24,flip:Math.random()*6,life:.7+Math.random()*.5,color:3+i%4};
  });
  const crumbs=Array.from({length:46},(_,i)=>{
    const a=Math.random()*2*Math.PI, s=60+Math.random()*320;
    return {x:0,y:0,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,size:i%3?2:3,life:.35+Math.random()*.5,color:2+i%5};
  });
  return {x,y,age:0,shards,crumbs,ramp:colorsOf(clay)};
}
export function advanceBurst(burst,dt) {
  burst.age+=dt;
  for(const p of [...burst.shards,...burst.crumbs]) { p.vx*=1-1.2*dt; p.vy+=430*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; }
}
export function drawBurst(c,{x,y,age,shards,crumbs,ramp}) {
  const blob=(px,py,r,color)=>{
    c.fillStyle=color;
    for(let j=-Math.floor(r);j<=r;j++) { const half=Math.round(Math.sqrt(r*r-j*j)); c.fillRect(Math.round(px)-half,Math.round(py)+j,2*half,1); }
  };
  if(age<.6) for(let i=0;i<9;i++) {
    const a=i*2.4, k=1-(1-age/.6)**3, r=(9+i%3*4)*(1-age/.6);
    blob(x+Math.cos(a)*(8+34*k),y+Math.sin(a)*(8+26*k)-10*k,r,i%2?'#c9b08a':'#e6d3ae');
  }
  if(age<.05) blob(x,y,34,'#fff4d7');
  if(age<.22) for(let i=0;i<48;i++) {
    const a=i*Math.PI/24, r=26+64*(1-(1-age/.22)**3);
    if(i%6<5-20*age) { c.fillStyle=age<.1?'#fff4d7':'#ffcb57'; c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),3,3); }
  }
  for(const p of crumbs) if(age<p.life) { c.fillStyle=age<.07?'#fff4d7':ramp[p.color]; c.fillRect(Math.round(x+p.x),Math.round(y+p.y),p.size,p.size); }
  for(const p of shards) {
    if(age>p.life) continue;
    const size=p.size*Math.min(1,3*(1-age/p.life)), a=p.angle+p.turn*age, flat=Math.cos(p.flip+p.turn*age);
    const corner=(d,k)=>{ const q=Math.cos(d)*k*size, e=Math.sin(d)*k*size*flat; return [x+p.x+q*Math.cos(a)-e*Math.sin(a),y+p.y+q*Math.sin(a)+e*Math.cos(a)]; };
    const shape=[corner(.2,1),corner(1.9,.8),corner(3.4,1),corner(4.9,.65)];
    fill(c,shape.map(([i,j])=>[i+1,j+2]),ramp[0]);
    fill(c,shape,age<.07?'#fff4d7':ramp[flat<0?1:p.color]);
  }
}

export function drawChips(c,clay,x,y) {
  for(const p of clay.chips) {
    const size=p.age>p.life*.65?Math.max(1,p.size-1):p.size;
    c.fillStyle=p.age<.05?'#fff4d7':p.color;
    c.fillRect(Math.round(x+p.x),Math.round(y+p.y),size,size);
  }
}
