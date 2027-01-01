// Deterministic game core. No DOM, no timers: step() is a pure function of state.
import { bossDue, startBoss, runBoss, hitBoss, bossScore, BOSS_R, SHOT_R, shotSize } from './boss.js';

export const W = 180;
export const H = 320;
export const GROUND_Y = 272;
export const MUZZLE = { x: W / 2, y: GROUND_Y - 4 };
export const LAND_Y = 229; // the clays come down in the field, behind the fence
export const GRAVITY = 300; // slow, as things look from afar
export const BOUNCE_VY = -280; // upward impulse on hit
export const FALL = 330; // fastest fall: from very high there is time to catch the clay again
export const OBJECT_R = 12; // wider than the drawing, to forgive a finger
export const REF_DISTANCE = 180;
export const START_LIVES = 3;
export const FIXED_DT = 1 / 60;
const SUBSTEP = 1 / 120;
const BULLET_R = 2;
const RESPAWN = 0.8; // seconds between a lost clay and the next
export const BONUS = 8; // extra points for the shot that blows a clay up, times `worth` of the object
// Events trouble the player, help or are only nice to see: one at a time, with a long calm in between. The bomb and the armoured clay take the place of the next clay.
// The places to play in. What is listed here only comes by there; everything else comes everywhere.
export const PLACES = [
  { id: 'country', label: 'CAMPAGNE', events: ['bird', 'rain', 'geese'] },
  { id: 'north', label: 'PÔLE NORD', events: ['sleigh', 'blizzard', 'herd'] },
];
export const EVENTS = ['wind', 'bird', 'bomb', 'armor', 'rain', 'fog', 'storm', 'saucer', 'crate', 'plane', 'float', 'hole', 'geese', 'aurora', 'stars', 'sleigh', 'blizzard', 'herd'];
export const eventsOf = (place) => EVENTS.filter((k) => PLACES.every((p) => p.id === place || !p.events.includes(k)));
// Weather stays below the stratosphere, the bird near the ground. The others come at any height.
const CLOUDS = 600;
const HIGHEST = { bird: 150, rain: CLOUDS, fog: CLOUDS, storm: CLOUDS, geese: CLOUDS, plane: 900, blizzard: CLOUDS, herd: 60 };
// Those of the thin air wait for the picture to climb this far, and then go first: one is not up there for long.
const LOWEST = { aurora: 500, stars: 500, float: 700, hole: 700 };
export const EVENT_SCORE = 8; // calm before this score
export const WARN = 1; // seconds of warning before the gust or the bird
export const WIND = 4; // seconds of gust
export const LASTS = { wind: WIND, rain: 6, fog: 5, storm: 4, saucer: 3, float: 5, hole: 4, geese: 7, aurora: 8, stars: 5, blizzard: 6, herd: 7 }; // seconds after the warning
export const BOLT = 1.2; // seconds of storm before the lightning, which throws the thing up
export const CRATE = 20; // credits in the parcel
const CRATE_R = 11;
export const PRESENT = 10; // credits for each present the sleigh drops
export const PRESENTS = 3;
const PRESENT_R = 10;
// Which way the blizzard blows, -1 to 1: it turns, unlike the gust.
export const blow = ({ age, dir }) => dir * Math.sin((age - WARN) * 1.7);
export const BANNER = 15; // credits for the banner behind the plane
export const TOWED = [26, 36, 46]; // px behind the plane where the banner can be hit
export const BIRD_LOSS = 5;
const BIRD_R = 9;
const RAIN = 1.25; // wet things fall faster
const FLOAT = 0.35; // share of the weight that is left
// Things come down faster as the points add up, up to 1.6 times. The climb stays the same, so do the heights.
// In an endless game it is the height that counts, without an end.
export const haste = (s) => s.endless ? 1 + s.cam / 6000 : 1 + 0.6 * Math.min(1, s.earned / 500);
// Once the picture has climbed, a thing sinks slower: there is no field left to catch it above, and a weapon must have time to be reloaded.
export const SKY = 110; // fastest fall up there, in px/s
const fastest = (s) => FALL + (SKY - FALL) * Math.min(1, s.cam / 150);
// A hit pays more in a row of hits, and when it saves the thing at the last moment. Both add up.
export const CLOSE = 0.18; // seconds left before the ground
const CLOSE_GAIN = 3;
export const comboOf = (n) => (n >= 12 ? 3 : n >= 5 ? 2 : 1);
// The row also sends things higher: a stronger push, and px added to how far they may climb. Added, not multiplied: it matters most in the first levels.
const comboPush = (n) => [1, 1.35, 1.7][comboOf(n) - 1];
const comboRoom = (n) => 200 * (comboOf(n) - 1);
// How low the bottom of a thing may come before it is lost: the field, or once the picture has climbed away from it, just out of the picture.
const lowest = (o, cam) => Math.min(LAND_Y, GROUND_Y - cam + 2 * o.r);
export const untilGround = (o, cam) => (o.vy > 0 ? (lowest(o, cam) - o.r - o.y) / o.vy : Infinity);
export const isClose = (o, cam) => o.kind !== 'bomb' && untilGround(o, cam) <= CLOSE;
export const GOLD = 30; // credits for blowing up a golden thing
const GOLD_ODDS = 1 / 20;
export const GOLD_WAIT = 30; // things in a row without gold, from one game to the next; the one after is golden for sure
export const goldWithin = (dry) => GOLD_WAIT + 1 - dry; // how many more throws at most, that one included
export const COOLING = 0.6; // heat lost per second; at 1 the barrel locks until it is cold again
const LAUNCH = 1.1; // seconds a new clay takes to fly from beside us to its full distance

// How many times larger than at full distance a clay looks (and is to hit) while it flies away from us.
export const closeness = (o) => (o.launch > 0 ? 1 / (1 - 0.75 * (o.launch / LAUNCH)) : 1);

// Kilometres shown for a height in px. They grow faster than the height, so that space is within reach of a very good series.
export const altitude = (px) => 100 * (Math.max(0, px) / 1600) ** 2;

// power: share of the usual damage. lift: share of the usual push upwards. points: for one hit.
// label: a wink at the real gun, never its true name. The word cut into the metal in models.js goes with it.
// speed follows the round: shells, then pistol rounds, shot, magnums, rifles, sniper rifles. Even the pistol crosses the field in 0.15 s.
// heat: what one shot adds. Handguns fire as fast as the finger taps, the automatics as long as it stays down, until they are too hot.
// The heavy ones have no heat but a long cooldown: the pump, the bolt, the shell.
// mag: shots before it must be reloaded, which takes `reload` seconds.
// altitude (km) opens the purchase, price (credits) pays for it. Saves know the weapons by their place here: only add at the end.
export const WEAPONS = [
  { id: 'pistol', label: 'BLOK 17', type: 'PISTOLET', speed: 1200, cooldown: 0.1, mag: 10, reload: 1.2, heat: 0.27, power: 1, lift: 1, points: 1, color: '#ffe66d' },
  { id: 'rifle', label: 'ARKO 15', type: 'FUSIL AUTO', speed: 1900, cooldown: 0.15, mag: 20, reload: 1.7, auto: true, heat: 0.22, power: 0.7, lift: 0.9, points: 1, color: '#6ee7ff' },
  { id: 'revolver', label: 'PITON 357', type: 'REVOLVER', speed: 1500, cooldown: 0.14, mag: 6, reload: 1.9, heat: 0.4, power: 1.5, lift: 1.4, points: 2, color: '#ff9273' },
  { id: 'smg', label: 'EMPI 5', type: 'MITRAILLETTE', speed: 1260, cooldown: 0.09, mag: 25, reload: 1.5, auto: true, heat: 0.14, power: 0.4, lift: 0.75, points: 1, altitude: 5, price: 30, color: '#b6f06a' },
  { id: 'shotgun', label: 'REMI 87', type: 'FUSIL À POMPE', speed: 1350, cooldown: 0.8, mag: 5, reload: 2, pellets: 6, power: 0.3, lift: 1.6, points: 2, altitude: 12, price: 60, color: '#ffc26e' },
  { id: 'sniper', label: 'ARTIK 338', type: 'SNIPER', speed: 2800, cooldown: 1.1, mag: 5, reload: 2, power: 1.9, lift: 2.1, points: 3, altitude: 30, price: 120, color: '#d3a6ff' },
  { id: 'launcher', label: 'MILKY 6', type: 'LANCE-GRENADES', speed: 600, cooldown: 1.3, mag: 6, reload: 2.4, blast: 14, power: 2.6, lift: 2.6, points: 4, altitude: 80, price: 250, color: '#ff7a5c' },
  { id: 'heavyPistol', label: 'DUNE EAGLE', type: 'PISTOLET LOURD', speed: 1400, cooldown: 0.1, mag: 7, reload: 1.4, heat: 0.34, power: 1.3, lift: 1.25, points: 2, altitude: 8, price: 50, color: '#ffd08a' },
  { id: 'drumGun', label: 'TOMASSON 28', type: 'SULFATEUSE', speed: 1100, cooldown: 0.1, mag: 40, reload: 2.4, auto: true, heat: 0.12, power: 0.5, lift: 0.8, points: 1, altitude: 18, price: 90, color: '#e0f06a' },
  { id: 'battleRifle', label: 'KRAK 47', type: 'FUSIL LOURD AUTO', speed: 2000, cooldown: 0.2, mag: 15, reload: 1.8, auto: true, heat: 0.3, power: 1.1, lift: 1.1, points: 2, altitude: 22, price: 110, color: '#8fd3ff' },
  { id: 'snub', label: 'SMITTY 38', type: 'REVOLVER COURT', speed: 1200, cooldown: 0.14, mag: 5, reload: 1.6, heat: 0.35, power: 1.2, lift: 1.15, points: 2, altitude: 4, price: 35, color: '#ffa3b1' },
  { id: 'doubleBarrel', label: 'LUPA 12', type: 'DOUBLE CANON', speed: 1300, cooldown: 0.4, mag: 2, reload: 1.9, pellets: 10, power: 0.24, lift: 1.9, points: 3, altitude: 26, price: 130, color: '#ffb05c' },
  { id: 'marksman', label: 'DRAGO 63', type: 'FUSIL PRÉCIS', speed: 2400, cooldown: 0.5, mag: 8, reload: 1.7, power: 1.4, lift: 1.6, points: 2, altitude: 20, price: 100, color: '#a9e8c8' },
  { id: 'heavySniper', label: 'BAROK 82', type: 'SNIPER LOURD', speed: 3300, cooldown: 1.4, mag: 4, reload: 2.3, power: 3, lift: 3, points: 5, altitude: 110, price: 320, color: '#e39bff' },
  { id: 'rocket', label: 'ERPÉGÉ 7', type: 'LANCE-ROQUETTES', speed: 720, cooldown: 1.6, mag: 1, reload: 2, blast: 24, power: 4, lift: 3.4, points: 6, altitude: 150, price: 400, color: '#ff5f4a' },
];

// What the guns can be loaded with, each better at one thing and worse at another. The numbers multiply those of the weapon.
// burn: share of the usual damage that follows as fire, blast: px it may miss by. price: in credits, for one weapon. Saves know them by their id.
export const AMMO = {
  normal: { label: 'NORMALE', help: 'SANS AVANTAGE NI DÉFAUT.', price: 0, color: '#fff3d4' },
  pierce: { label: 'PERFORANTE', help: 'CASSE PLUS, RENVOIE MOINS HAUT.', price: 25, power: 1.4, lift: 0.75, color: '#7ff0ff' },
  bouncy: { label: 'REBOND', help: 'RENVOIE PLUS HAUT, CASSE MOINS.', price: 25, power: 0.7, lift: 1.35, color: '#7dff9a' },
  fire: { label: 'INCENDIAIRE', help: 'CASSE MOINS, PUIS BRÛLE L’OBJET.', price: 50, power: 0.7, burn: 0.6, color: '#ff7a3c' },
  blast: { label: 'EXPLOSIVE', help: 'TOUCHE AUTOUR, TIRE MOINS VITE.', price: 75, cooldown: 1.35, blast: 9, color: '#ff5f8a' },
};
const BURNING = 1.5; // seconds
// A weapon as it shoots with this ammunition.
export function loaded(wi, ammo = 'normal') {
  const w = WEAPONS[wi], { power = 1, lift = 1, cooldown = 1, burn = 0, blast = 0 } = AMMO[ammo];
  return { ...w, power: w.power * power, lift: w.lift * lift, cooldown: w.cooldown * cooldown, heat: w.heat && w.heat * cooldown, burn: w.power * burn, radius: (w.blast ?? BULLET_R) + blast };
}

// What is shot at. The score of the game brings the next level, from `from` points on: nobody chooses, one has to get there.
// The first ten open one level each, their place is its number. In the order of what they stand in real life: glass, thin steel, brick, cast iron, thick steel, solid iron, iron from space.
// tough: how many times the damage of the plaster clay it stands. reach: height in px it can climb to just before it blows up.
// worth: how many times the bonus for blowing it up. ring: pitch of its sound when hit, none for what does not ring.
export const LEVELS = [
  { id: 'clay', label: 'PLÂTRE', from: 0, tough: 3, worth: 1, reach: 290 },
  { id: 'bottle', label: 'BOUTEILLE À LA MER', from: 50, tough: 3.9, worth: 2, reach: 400, ring: 2.6 },
  { id: 'can', label: 'SARDINES', from: 120, tough: 5.1, worth: 3, reach: 600, ring: 1.3 },
  { id: 'brick', label: 'BRIQUE', from: 220, tough: 6.8, worth: 4, reach: 800 },
  { id: 'pot', label: 'MARMITE', from: 350, tough: 9, worth: 5, reach: 1000, ring: 0.8 },
  { id: 'extinguisher', label: 'EXTINCTEUR', from: 520, tough: 12, worth: 7, reach: 1250, ring: 1.1 },
  { id: 'fridge', label: 'FRIGO', from: 750, tough: 16.5, worth: 9, reach: 1500, ring: 0.9 },
  { id: 'safe', label: 'COFFRE-FORT', from: 1050, tough: 22.5, worth: 12, reach: 1800, ring: 0.7 },
  { id: 'anvil', label: 'ENCLUME', from: 1500, tough: 31.5, worth: 16, reach: 2200, ring: 0.6 },
  { id: 'meteorite', label: 'MÉTÉORITE', from: 2100, tough: 45, worth: 24, reach: 3000, ring: 0.45 },
].map((t, level) => ({ ...t, level }));
// The others of a level are worth the same as its first. Saves know all of them by their id: only add at the end.
export const THINGS = [...LEVELS, ...[
  { id: 'egg', label: 'ŒUF GÉANT', level: 0 },
  { id: 'pie', label: 'TARTE', level: 0 },
  { id: 'melon', label: 'PASTÈQUE CHIC', level: 1 },
  { id: 'duck', label: 'CANARD', level: 1 },
  { id: 'teeth', label: 'DENTIER', level: 2 },
  { id: 'disco', label: 'BOULE DISCO', level: 2, ring: 2.6 },
  { id: 'gnome', label: 'NAIN DE JARDIN', level: 3 },
  { id: 'toaster', label: 'GRILLE-PAIN', level: 3, ring: 1.6 },
  { id: 'toilet', label: 'TOILETTES', level: 4, ring: 1.8 },
  { id: 'cow', label: 'VACHE GONFLABLE', level: 4 },
  { id: 'pickle', label: 'CORNICHON EN ARMURE', level: 5, ring: 1.2 },
  { id: 'pinata', label: 'PIÑATA', level: 5 },
  { id: 'piano', label: 'PIANO À QUEUE', level: 6 },
  { id: 'washer', label: 'MACHINE À LAVER', level: 6, ring: 0.8 },
  { id: 'jukebox', label: 'JUKE-BOX', level: 7 },
  { id: 'slot', label: 'MACHINE À SOUS', level: 7, ring: 1.4 },
  { id: 'bell', label: 'CLOCHE', level: 8, ring: 0.4 },
  { id: 'chicken', label: 'POULET EN BRONZE', level: 8, ring: 0.9 },
  { id: 'satellite', label: 'SATELLITE', level: 9, ring: 1.5 },
  { id: 'saucer', label: 'SOUCOUPE VOLANTE', level: 9, ring: 1.9 },
  { id: 'bauble', label: 'BOULE DE NOËL', level: 0, ring: 2.8, place: 'north' },
  { id: 'snowman', label: 'BONHOMME DE NEIGE', level: 1, place: 'north' },
  { id: 'plush', label: 'PINGOUIN EN PELUCHE', level: 2, place: 'north' },
].map((t) => {
  const { from, tough, worth, reach } = LEVELS[t.level];
  return { ...t, from, tough, worth, reach };
})];
export const thingAt = (score) => LEVELS.findLastIndex((t) => score >= t.from);
// The more it is damaged, the higher a thing may climb: no weapon, however strong, sends it into space in a few shots.
// The plaster clay may climb all the way from its first hit: that leaves time for the next shot. It ends below the first weapon for sale.
const RISE = 60; // px a hit adds to a thing that still climbs, at its ceiling
const KICK = 130, THROW = 70; // px a falling thing is thrown up at its ceiling with a weapon of the usual push, and at the very least
const FIRST = LEVELS[0].reach; // a new level never starts lower than the plaster
export const ceiling = (thing, health) => THINGS[thing].level ? FIRST + (THINGS[thing].reach - FIRST) * Math.min(1, Math.max(0, 1 - health)) : THINGS[0].reach;

// Seconds for a bullet to cross REF_DISTANCE px.
export const flightTime = (wi) => REF_DISTANCE / WEAPONS[wi].speed;

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSim(seed = 1, { spawning = true, events = true, thing = 0, risky = false, endless = false, dry = 0, lessons = 0, place = 'country', bossFrom = bossScore(0) } = {}) {
  return {
    rng: mulberry32(seed),
    place, // id in PLACES
    spawning,
    thing, // the level, index in LEVELS, only ever goes up
    lastThing: null, // index in THINGS of the one drawn last
    fresh: false, // the level rose and no thing of it was thrown yet
    t: 0,
    score: 0,
    risky,
    endless, // nothing breaks: one thing, sent as high as it goes
    lives: risky ? 1 : START_LIVES,
    pay: risky ? 2 : 1, // credits for one point, and times the gifts
    dropped: 0, // lives lost on the ground
    bombed: 0, // lives lost to a bomb
    struck: 0, // lives lost to what a boss threw
    boss: null, // the fight, see boss.js: nothing else comes while it lasts
    bossRound: 0, // fights so far
    bossFrom: endless ? Infinity : bossFrom, // points that bring the next one
    lastBoss: null,
    lessons: endless ? 0 : lessons, // things still to be thrown slowly, for someone who never played
    dry, // things thrown since the last golden one
    over: false,
    weapon: 0,
    ammo: 'normal', // key of AMMO
    cooldown: 0,
    heat: 0, // of the automatic weapon, 0 to 1
    hot: false, // locked by the heat
    left: {}, // rounds left in each weapon, by its index; full when not listed
    reloading: 0, // seconds before the weapon in the hand is full again
    spawnTimer: 0.5,
    objects: [],
    bullets: [],
    nextId: 1,
    booms: 0, // clays blown up so far
    boom: null, // where the last one was
    hits: 0, // on clays, bombs not counted
    events,
    event: null,
    lastEvent: null,
    past: [], // kinds that already came: each waits until all others had their turn
    eventTimer: null, // starts to run at EVENT_SCORE
    cam: 0, // how far the picture has climbed, in px. Clays live in the world, bullets and taps on the screen.
    top: 0, // greatest height a shot has sent a clay to, in px
    earned: 0, // all points won, whatever the bird took back
    misses: 0, // shots that hit nothing
    combo: 0, // hits in a row on things that were falling
    gifts: 0, // credits won beside the points
    news: [], // what happened, for the picture and the sound; the reader empties it
  };
}

// The first things a new player ever meets: they sink slowly, break soon and cost no life.
export const LESSONS = 3;
const SLOW = 0.4, SINK = 100, FRAIL = 0.4; // share of the weight, fastest fall in px/s, health
export function switchWeapon(s, wi) {
  if (!(wi >= 0 && wi < WEAPONS.length)) return;
  if (wi !== s.weapon) s.reloading = 0;
  s.weapon = wi;
}

export const rounds = (s) => s.left[s.weapon] ?? WEAPONS[s.weapon].mag;
// By hand at any time, by itself once empty.
export function reload(s) {
  if (s.over || s.reloading > 0 || rounds(s) >= WEAPONS[s.weapon].mag) return false;
  s.reloading = WEAPONS[s.weapon].reload;
  s.news.push({ kind: 'reload', x: W / 2, empty: !rounds(s) });
  return true;
}

const SPREAD = 4.5;
// What a finger can be put on, on the screen, nearest to us first.
const aimed = (s) => s.boss
  ? s.boss.gone === undefined ? [...s.boss.shots.map((o) => ({ o, y: o.y, r: SHOT_R * shotSize(o) })), { o: s.boss, y: s.boss.y, r: BOSS_R }] : []
  : s.objects.filter((o) => !(o.kind === 'bomb' && o.launch > 0)).map((o) => ({ o, y: o.y + s.cam, r: o.r * closeness(o) * (o.grown ?? 1) }));

export function shoot(s, x, y, origin = MUZZLE) {
  if (s.over || s.cooldown > 0) return null;
  const dx = x - origin.x;
  const dy = y - origin.y;
  const len = Math.hypot(dx, dy);
  if (!len) return null;
  const w = loaded(s.weapon, s.ammo);
  if (w.heat && s.hot) return null;
  if (s.reloading > 0 || !rounds(s)) {
    reload(s); // put down while it was empty
    return null;
  }
  // We stand in front of the field: a bullet flies away from us, over all that lies between, and strikes only where the finger was.
  const shot = s.nextId++, fly = len / w.speed;
  const pellets = Array.from({ length: w.pellets ?? 1 }, (_, i) => {
    const a = i * 2.4, r = SPREAD * Math.sqrt(i), to = { x: x + r * Math.cos(a), y: y + r * Math.sin(a) }; // the first one dead centre, the others around it
    return {
      id: i ? s.nextId++ : shot,
      shot,
      origin, // for the drawing
      x: origin.x,
      y: origin.y,
      to,
      fly, // seconds before it is there
      vx: (to.x - origin.x) / fly,
      vy: (to.y - origin.y) / fly,
      weapon: s.weapon,
      ammo: s.ammo,
      target: s.objects[0]?.id,
    };
  });
  s.bullets.push(...pellets);
  s.cooldown = w.cooldown;
  if (w.heat) {
    s.heat = Math.min(1, s.heat + w.heat);
    s.hot = s.heat >= 1;
  }
  s.left[s.weapon] = rounds(s) - 1;
  if (!rounds(s)) reload(s);
  return pellets[0];
}

// A thing of the level, now and then one of the level before, never the same twice in a row.
export function drawThing(s, fresh) {
  const level = fresh || !s.thing || s.rng() < 0.8 ? s.thing : s.thing - 1;
  const of = (l) => THINGS.flatMap((t, i) => (t.level === l && i !== s.lastThing && (!t.place || t.place === s.place) ? [i] : []));
  let pool = of(level);
  if (!pool.length) pool = of(level === s.thing ? s.thing - 1 : s.thing);
  return (s.lastThing = pool[Math.floor(s.rng() * pool.length)] ?? s.lastThing);
}

// Thrown from behind us, left of the gun: enters at the bottom and climbs away.
function spawnObject(s) {
  const r = s.rng;
  const x = 20 + r() * 60;
  const y = GROUND_Y + 14;
  const vy = -Math.sqrt(2 * GRAVITY * (y - 30 - r() * 20));
  const special = s.event?.waiting ? s.event.kind : undefined;
  const slow = s.lessons > 0;
  const thing = Math.max(s.thing, thingAt(s.score)); // points lost to the bird do not take it away again
  if (thing > s.thing) {
    s.news.push({ kind: 'thing', x });
    s.fresh = true; // a bomb or an armoured clay leaves it to the next throw
  }
  s.thing = thing;
  const opening = s.lastThing === null;
  if (special) {
    s.event.waiting = false;
    s.news.push({ kind: special, x });
  }
  s.objects.push({
    id: s.nextId++,
    x,
    y,
    vx: ((24 + r() * (W - 48) - x) * GRAVITY) / -vy, // where it is at the top of its flight
    vy,
    r: OBJECT_R,
    launch: LAUNCH,
    kind: special,
    thing: special ? 0 : drawThing(s, s.fresh),
    gold: !special && !s.endless && ((s.rng() < GOLD_ODDS && !opening) || s.dry >= GOLD_WAIT),
    flash: 0,
  });
  if (slow) {
    s.lessons -= 1;
    Object.assign(s.objects.at(-1), { slow, health: FRAIL });
  }
  if (special) return;
  s.fresh = false;
  s.dry = s.objects.at(-1).gold ? 0 : s.dry + 1;
}

// Seconds of calm after an event.
export const eventGap = (luck) => 15 + 10 * luck;

// Like cards from a pack: what already came waits for the rest of what can come at this height.
function drawEvent(s) {
  const can = eventsOf(s.place).filter((k) => !(s.endless && ['bomb', 'armor'].includes(k)) && s.cam <= (HIGHEST[k] ?? Infinity) && s.cam >= (LOWEST[k] ?? 0));
  let pool = can.filter((k) => !s.past.includes(k));
  if (!pool.length) {
    s.past = s.past.filter((k) => !can.includes(k));
    pool = can.filter((k) => k !== s.lastEvent);
  }
  const high = pool.filter((k) => LOWEST[k]);
  if (high.length) pool = high;
  const kind = pool[Math.floor(s.rng() * pool.length)];
  s.past.push(kind);
  return (s.lastEvent = kind);
}

function runEvents(s, h) {
  if (s.lessons > 0 || s.objects[0]?.slow) return;
  if (s.eventTimer === null) {
    if (s.score < EVENT_SCORE) return;
    s.eventTimer = 1;
  }
  const e = s.event;
  if (!e) {
    if (bossDue(s)) return; // it waits for the sky to be free
    s.eventTimer -= h;
    if (s.eventTimer > 0) return;
    const kind = drawEvent(s);
    s.eventTimer = eventGap(s.rng()); // runs once this one is over
    s.event = { kind, age: 0 };
    if (kind === 'bomb' || kind === 'armor') {
      s.event.waiting = true; // announced by its launch
      return;
    }
    s.event.dir = s.rng() < 0.5 ? -1 : 1;
    if (kind === 'bird') {
      s.event.x = s.event.dir > 0 ? -14 : W + 14;
      s.event.y = 65 + s.rng() * 75;
    } else if (kind === 'saucer') s.event.x = 50 + s.rng() * 80;
    else if (kind === 'hole') s.event.x = s.event.dir > 0 ? W - 24 : 24;
    else if (kind === 'crate' || kind === 'plane') {
      // On the picture, not in the world: it can be reached wherever the thing is.
      s.event.x = s.event.dir > 0 ? -14 : W + 14;
      s.event.y = 60 + s.rng() * 70;
    } else if (kind === 'sleigh') Object.assign(s.event, { x: s.event.dir > 0 ? -60 : W + 60, y: 30 + s.rng() * 16, presents: [], left: PRESENTS });
    s.news.push({ kind, x: s.event.dir > 0 ? 0 : W });
    return;
  }
  e.age += h;
  const [o] = s.objects, free = o && o.kind !== 'bomb' && !(o.launch > 0);
  if (e.age >= WARN + LASTS[e.kind]) s.event = null;
  else if (e.kind === 'wind') {
    if (e.age >= WARN) for (const o of s.objects) o.vx += (e.dir * 115 - o.vx) * 2.2 * h;
  } else if (e.kind === 'storm') {
    if (e.age >= WARN + BOLT && !e.struck && free) {
      e.struck = true;
      o.vy = Math.min(o.vy, -430);
      s.news.push({ kind: 'bolt', x: o.x, y: o.y });
    }
  } else if (e.kind === 'saucer') {
    if (e.age >= WARN && free) {
      o.vy += (Math.min(o.vy, -170) - o.vy) * 6 * h - GRAVITY * h; // its beam carries the weight too
      o.vx += ((e.x - o.x) * 3 - o.vx) * 4 * h;
    }
  } else if (e.kind === 'float') {
    if (e.age >= WARN && free && o.vy > 90) o.vy += (90 - o.vy) * 3 * h; // what fell fast is caught softly
  } else if (e.kind === 'hole') {
    if (e.age >= WARN && free) o.vx = Math.max(-130, Math.min(130, o.vx + Math.sign(e.x - o.x) * 240 * h));
  } else if (e.kind === 'plane') {
    e.x += e.dir * 36 * h;
    if (e.x < -70 || e.x > W + 70) s.event = null;
  } else if (e.kind === 'blizzard') {
    if (e.age >= WARN) for (const o of s.objects) o.vx += (blow(e) * 100 - o.vx) * 1.8 * h;
  } else if (e.kind === 'sleigh') {
    e.x += e.dir * 42 * h;
    const gone = (e.dir > 0 ? e.x : W - e.x) / W; // how much of the way is behind it
    if (e.left && gone > (PRESENTS - e.left + 1) / (PRESENTS + 1)) e.presents.push({ x: e.x, y: e.y + 16, n: --e.left });
    for (const p of e.presents) p.y += 38 * h;
    e.presents = e.presents.filter((p) => p.y < GROUND_Y + 20);
    if (gone > 1.35 && !e.presents.length) s.event = null;
  } else if (e.kind === 'crate') {
    e.x += e.dir * 34 * h;
    if (e.x < -20 || e.x > W + 20) s.event = null;
  } else if (e.kind === 'bird') {
    if (e.age < WARN) return;
    const fled = e.gone !== undefined;
    if (fled) e.gone += h;
    e.x += e.dir * (fled ? 130 : 58) * h;
    if (fled) e.y -= 110 * h;
    if (e.x < -20 || e.x > W + 20 || e.y < -20) s.event = null;
  } else if (!LASTS[e.kind] && !e.waiting && !s.objects.some((o) => o.kind)) s.event = null;
}

// Earliest point on segment A->B inside circle C, or -1 if none. Returns t in [0,1].
export function segCircleT(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((cx - ax) * dx + (cy - ay) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + dx * t - cx;
  const py = ay + dy * t - cy;
  return px * px + py * py <= r * r ? t : -1;
}

// A hit thing flies aside at up to SIDE px/s, on a path that bends by up to CURVE px/s².
const SIDE = 120, CURVE = 160;
// Each hit breaks off a random share: with the pistol a clay blows up after three hits at the earliest, mostly four.
function bounce(s, o, b, x, y) {
  const sp = Math.hypot(b.vx, b.vy) || 1;
  if (o.kind === 'bomb') {
    s.objects.splice(s.objects.indexOf(o), 1);
    s.spawnTimer = RESPAWN;
    s.lives -= 1;
    s.bombed += 1;
    s.combo = 0;
    if (s.lives <= 0) s.over = true;
    s.news.push({ kind: 'bombHit', x: o.x, y: o.y });
    return;
  }
  const armor = o.kind === 'armor';
  const thing = armor ? 0 : o.thing ?? s.thing; // under its steel the armoured one is a clay, whatever else flies in this game
  const w = loaded(b.weapon, b.ammo);
  const damage = s.endless ? 0 : (0.1 + 0.32 * s.rng()) * w.power * (armor ? 0.5 : 1) / THINGS[thing].tough;
  const more = o.shot === b.shot; // another pellet of the same shot: more damage and push, no more points
  // Hits on a thing that still climbs pay, but do not count: spraying brings no faster combo than aiming.
  const close = more ? o.hit.close : isClose(o, s.cam);
  if (!more) {
    if (o.vy > 0) s.combo += w.pellets ? 0.5 : 1; // a shotgun hardly ever misses
    const combo = comboOf(s.combo);
    o.gain = close ? CLOSE_GAIN + (combo > 1 ? combo : 0) : combo;
  }
  const points = more ? 0 : w.points * o.gain;
  if (w.burn && !s.endless) {
    // Every pellet adds to the fire of its shot; the next shot lights a new one.
    const rate = 0.26 * w.burn * (armor ? 0.5 : 1) / THINGS[thing].tough / BURNING;
    o.burn = { left: BURNING, rate: rate + (more && o.burn ? o.burn.rate : 0) };
  }
  o.shot = b.shot;
  if (!more) s.hits += 1;
  o.health = (o.health ?? 1) - damage;
  const size = o.grown ?? 1; // as drawn when the bullet struck
  if (THINGS[thing].id === 'duck') o.grown = 1 + Math.min(1, Math.max(0, 1 - o.health)); // drawn and hit larger; o.r stays, for the ground and the walls
  o.hit = { damage, x: (x - o.x) / size, y: (y - s.cam - o.y) / size, ux: b.vx / sp, uy: b.vy / sp, weapon: b.weapon, close, points: points || o.hit.points }; // for the drawing
  // Never twice the same bounce: 72 to 122 % of the usual upward speed, and a kick to either side.
  // A clay that still climbs keeps its speed and gets a little more.
  const push = BOUNCE_VY * w.lift * comboPush(s.combo) * (0.72 + 0.5 * s.rng());
  const before = o.vy;
  o.vy = more ? o.vy - 20 : Math.min(push, o.vy + 0.3 * push);
  // No ceiling at all in an endless game: each throw is worth the last one.
  // A falling thing always gets a real throw, even above its ceiling: the ceiling only holds back what still climbs.
  const left = s.endless ? 0 : ceiling(thing, o.health) + comboRoom(s.combo) - (LAND_Y - o.r - o.y);
  const strong = 0.4 + 0.6 * (w.lift + 0.03 * ((w.pellets ?? 1) - 1));
  // The plaster clay: the first weapons stay below its reach, as the height opens the next ones. Those that were bought go beyond.
  const force = THINGS[thing].level ? strong : Math.max(1, strong - 0.25);
  // Far above the ceiling the throw shrinks, but never below what the eye sees at once.
  const luck = more ? 1 : 0.65 + 0.7 * s.rng(); // so that the height of a throw cannot be foreseen either
  const least = before > 0 && !more ? THROW + luck * (KICK * comboPush(s.combo) ** 2 * force - THROW) / (1 + (Math.max(0, -left) / 250) ** 2) : 20;
  // Nor is a hit on the way up ever lost: it adds to the height the thing was bound for, less and less above the ceiling.
  const bound = before < 0 ? before * before / (2 * GRAVITY) : 0;
  const extra = before < 0 && !more ? bound + RISE * luck * force * (w.auto ? 0.5 : 1) / (1 + (Math.max(0, bound - left) / 120) ** 2) : 0;
  o.vy = Math.max(o.vy, Math.min(before, -Math.sqrt(2 * GRAVITY * Math.max(least, extra, left * force)))); // a hit never slows a climb
  o.vx = Math.max(-SIDE, Math.min(SIDE, o.vx * 0.4 + (b.vx / sp) * 60 + (s.rng() - 0.5) * 200));
  o.curve = o.slow ? 0 : (s.rng() - 0.5) * 2 * CURVE; // the lessons fly straight, for their mark
  o.flash = 0.15;
  s.score += points;
  s.earned += points;
  if (o.health <= 0) blowUp(s, o, o.gain);
}

function blowUp(s, o, gain) {
  const armor = o.kind === 'armor';
  s.objects.splice(s.objects.indexOf(o), 1);
  s.spawnTimer = RESPAWN;
  const bonus = (armor ? 2 : 1) * BONUS * THINGS[armor ? 0 : o.thing ?? s.thing].worth * gain;
  if (o.gold) s.gifts += GOLD;
  s.score += bonus;
  s.earned += bonus;
  s.booms += 1;
  s.boom = { x: o.x, y: o.y, hit: o.hit, bonus, gold: o.gold };
}

// The picture climbs with the thing and stays up there (asked by the player): what is won is won, and what falls out of it is lost.
const HIGH = 60;
function follow(s, h) {
  const [o] = s.objects;
  if (!o) {
    // Look at the blast for a moment, then back down for the next clay.
    if (s.spawnTimer <= RESPAWN - 0.45 || !s.spawning) s.cam = Math.max(0, s.cam - Math.max(5 * s.cam, 200) * h);
    return;
  }
  if (o.launch > 0) return;
  const goal = Math.max(s.cam, HIGH - o.y);
  s.cam += (goal - s.cam) * (1 - Math.exp(-10 * h));
  s.cam = Math.max(s.cam, 32 - o.y); // never out of the picture by the top
}

function substep(s, h) {
  s.t += h;
  s.cooldown = s.cooldown <= h + 1e-9 ? 0 : s.cooldown - h;

  s.heat = Math.max(0, s.heat - COOLING * h);
  if (!s.heat) s.hot = false;
  if (s.reloading > 0 && (s.reloading = Math.max(0, s.reloading - h)) < 1e-9) {
    s.reloading = 0;
    delete s.left[s.weapon];
    s.news.push({ kind: 'loaded', x: W / 2 });
  }

  if (s.boss) {
    runBoss(s, h);
    if (s.over) return;
  } else if (s.events) runEvents(s, h);

  // One clay at a time.
  if (s.spawning && !s.objects.length && !s.boss) {
    s.spawnTimer -= h;
    if (s.spawnTimer <= 1e-9 && !s.cam) (bossDue(s) && !s.event ? startBoss : spawnObject)(s);
  }

  for (let i = s.objects.length - 1; i >= 0; i--) {
    const o = s.objects[i];
    const e = s.event?.age >= WARN ? s.event.kind : null, k = o.vy > 0 ? haste(s) : 1;
    const slow = o.slow && o.vy > 0;
    o.vy = Math.min(slow ? SINK : Math.max(fastest(s) * k, o.vy - 600 * h), o.vy + GRAVITY * k * (slow ? SLOW : 1) * (e === 'rain' ? RAIN : e === 'float' ? FLOAT : 1) * h);
    if (o.curve) o.vx = Math.max(-SIDE, Math.min(SIDE, o.vx + o.curve * h));
    o.x += o.vx * h;
    o.y += o.vy * h;
    if (o.x < o.r || o.x > W - o.r) o.curve = -(o.curve ?? 0); // it leaves the wall for good
    if (o.x < o.r) {
      o.x = o.r;
      o.vx = Math.abs(o.vx);
    } else if (o.x > W - o.r) {
      o.x = W - o.r;
      o.vx = -Math.abs(o.vx);
    }
    if (o.hit) s.top = Math.max(s.top, LAND_Y - o.r - o.y);
    if (o.launch > 0) o.launch = Math.max(0, o.launch - h);
    if (o.flash > 0) o.flash = Math.max(0, o.flash - h);
    if (o.burn) {
      o.health -= o.burn.rate * h;
      o.burn.left -= h;
      if (o.burn.left <= 0) o.burn = null;
      if (o.health <= 0) {
        blowUp(s, o, comboOf(s.combo));
        continue;
      }
    }
    if (o.y + o.r >= lowest(o, s.cam) && o.vy > 0) {
      s.objects.splice(i, 1);
      s.spawnTimer = RESPAWN;
      if (o.kind === 'bomb') {
        s.news.push({ kind: 'bombSafe', x: o.x });
        continue;
      }
      if (o.slow) {
        s.combo = 0;
        s.news.push({ kind: 'lessonLost', x: o.x });
        continue;
      }
      s.lives -= 1;
      s.dropped += 1;
      s.combo = 0;
      if (s.lives <= 0) s.over = true;
      if (s.over) return;
    }
  }

  follow(s, h);

  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i];
    // What the finger was put on is hit, however it moves meanwhile: the bullet goes with it.
    const all = aimed(s), on = all.find(({ o }) => o === b.on?.o);
    if (on) b.to = { x: on.o.x + b.on.x, y: on.y + b.on.y };
    else {
      const t = all.find(({ o, y, r }) => Math.hypot(b.to.x - o.x, b.to.y - y) <= r + loaded(b.weapon, b.ammo).radius);
      b.on = t && { o: t.o, x: b.to.x - t.o.x, y: b.to.y - t.y };
    }
    b.fly -= h;
    if (b.fly > 1e-9) {
      b.x += ((b.to.x - b.x) * h) / (b.fly + h);
      b.y += ((b.to.y - b.y) * h) / (b.fly + h);
      continue;
    }
    const ax = (b.x = b.to.x), ay = (b.y = b.to.y), bx = ax, by = ay;
    if (s.boss && hitBoss(s, b, bx, by, loaded(b.weapon, b.ammo))) {
      s.bullets.splice(i, 1);
      continue;
    }
    let hit = -1;
    let hitT = 2;
    for (let j = 0; j < s.objects.length; j++) {
      const o = s.objects[j];
      if (o.kind === 'bomb' && o.launch > 0) continue; // time to see what it is
      const t = segCircleT(ax, ay, bx, by, o.x, o.y + s.cam, o.r * closeness(o) * (o.grown ?? 1) + loaded(b.weapon, b.ammo).radius);
      if (t >= 0 && t < hitT) {
        hitT = t;
        hit = j;
      }
    }
    const e = s.event;
    if (e?.kind === 'bird' && e.age >= WARN && e.gone === undefined) {
      const t = segCircleT(ax, ay, bx, by, e.x, e.y + s.cam, BIRD_R + BULLET_R);
      if (t >= 0 && t < hitT) {
        e.gone = 0;
        const lost = Math.min(s.score, BIRD_LOSS);
        s.score -= lost;
        s.news.push({ kind: 'birdHit', x: e.x, y: e.y, lost });
        s.bullets.splice(i, 1);
        s.misses += 1;
        s.combo = 0;
        continue;
      }
    }
    if (e?.kind === 'crate') {
      const t = segCircleT(ax, ay, bx, by, e.x, e.y, CRATE_R + BULLET_R);
      if (t >= 0 && t < hitT) {
        s.gifts += CRATE;
        s.spared = b.shot; // its other pellets are no miss
        s.event = null;
        s.news.push({ kind: 'crateHit', x: e.x, y: e.y - s.cam });
        s.bullets.splice(i, 1);
        continue;
      }
    }
    if (e?.kind === 'sleigh') {
      const at = e.presents.map((p) => segCircleT(ax, ay, bx, by, p.x, p.y, PRESENT_R + BULLET_R)), i0 = at.findIndex((t) => t >= 0 && t < hitT);
      if (i0 >= 0) {
        const [p] = e.presents.splice(i0, 1);
        s.gifts += PRESENT;
        s.spared = b.shot;
        s.news.push({ kind: 'presentHit', x: p.x, y: p.y - s.cam });
        s.bullets.splice(i, 1);
        continue;
      }
    }
    if (e?.kind === 'plane' && !e.paid) {
      const at = TOWED.map((d) => segCircleT(ax, ay, bx, by, e.x - e.dir * d, e.y, 7 + BULLET_R)).filter((t) => t >= 0);
      if (at.length && Math.min(...at) < hitT) {
        e.paid = true;
        s.gifts += BANNER;
        s.spared = b.shot;
        s.news.push({ kind: 'planeHit', x: e.x - e.dir * TOWED[1], y: e.y - s.cam });
        s.bullets.splice(i, 1);
        continue;
      }
    }
    if (hit >= 0) {
      const x = ax + (bx - ax) * hitT;
      const y = ay + (by - ay) * hitT;
      const shell = WEAPONS[b.weapon].blast;
      if (shell || AMMO[b.ammo].blast && s.objects[hit].shot !== b.shot) s.news.push({ kind: 'blast', x, y: y - s.cam, small: !shell });
      bounce(s, s.objects[hit], b, x, y);
      s.bullets.splice(i, 1);
      if (s.over) return;
      continue;
    }
    s.bullets.splice(i, 1);
    if (!WEAPONS[b.weapon].pellets) s.misses += 1;
    // A shot is lost once its last pellet is out, and only if what it was meant for is still there.
    const [o] = s.objects;
    if (o && o.id === b.target && o.kind !== 'bomb' && o.shot !== b.shot && s.spared !== b.shot && !s.bullets.some((k) => k.shot === b.shot)) s.combo = 0;
  }
}

export function step(s, dt) {
  if (s.over || !(dt > 0)) return;
  let remaining = dt;
  while (remaining > 1e-9 && !s.over) {
    const h = Math.min(remaining, SUBSTEP);
    remaining -= h;
    substep(s, h);
  }
}
