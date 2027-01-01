// The fights: who comes, when, and how one goes. No DOM, no timers, like sim.js.
import { W, GROUND_Y, segCircleT } from './sim.js';

// place: only there; the others come everywhere. Several can come each time, so nobody knows who will.
export const BOSSES = [
  { id: 'scarecrow', label: 'ÉPOUVANTAIL', place: 'country' },
  { id: 'santa', label: 'PÈRE NOËL GRINCHEUX', place: 'north' },
  { id: 'duck', label: 'ROI CANARD' },
  { id: 'mother', label: 'SOUCOUPE MÈRE' },
];
// Points that bring the first ones, then one every 600.
const FROM = [100, 300, 700, 1200];
export const bossScore = (round) => FROM[round] ?? FROM.at(-1) + 600 * (round - FROM.length + 1);
// How many hits of the first pistol it stands.
export const bossHealth = (round) => Math.min(44, 14 + 6 * round);
export const BOSS_LASTS = 45; // seconds before it leaves by itself
export const BOSS_GIFT = 40; // credits for beating it
export const BOSS_R = 20;
export const ENTER = 1.6; // seconds it takes to come down
export const LEAVE = 1.5; // seconds to watch it go
export const AIM = 0.4; // seconds its arm is up before it throws
export const MOST_SHOTS = 2;
// The slow weapons, those without heat, must also shoot down what it throws: they hit it harder, and break a hard throw at once.
const HEAVY = 1.9;
const SHOT_R = 10, REST = 56;
const shotGap = (round) => Math.max(2.1, 2.7 - 0.12 * round);
const shotTime = (round) => Math.max(2.8, 3.6 - 0.15 * round); // seconds to cross the picture
// They come towards us.
export const shotSize = (p) => 0.8 + 0.6 * Math.min(1, Math.max(0, p.y / GROUND_Y));

export const bossDue = (s) => s.events && s.score >= s.bossFrom;

export function startBoss(s) {
  const all = BOSSES.filter((b) => !b.place || b.place === s.place), other = all.filter((b) => b.id !== s.lastBoss);
  const { id } = other[Math.floor(s.rng() * other.length)];
  s.lastBoss = id;
  const health = bossHealth(s.bossRound);
  s.boss = { id, age: 0, x: W / 2, y: -40, dir: 1, health, most: health, phase: 0, push: { x: 0, y: 0 }, flash: 0, throwIn: ENTER + 0.8, shots: [], gone: undefined, beaten: false };
  s.news.push({ kind: 'boss', x: W / 2, id });
}

// Nothing it has thrown outlives the fight: what is still in the air bursts.
function leave(s, beaten) {
  const b = s.boss;
  Object.assign(b, { gone: 0, beaten });
  if (beaten) s.gifts += BOSS_GIFT;
  for (const p of b.shots.splice(0)) s.news.push({ kind: 'shotPop', x: p.x, y: p.y, id: b.id });
  s.news.push({ kind: beaten ? 'bossDown' : 'bossFled', x: b.x, y: b.y, id: b.id });
  s.bossRound += 1;
  // A score that has already passed the next ones does not bring them one on top of the other.
  for (let n = s.bossRound; (s.bossFrom = bossScore(n)) <= s.score; n++);
}

export function runBoss(s, h) {
  const b = s.boss;
  b.age += h;
  b.flash = Math.max(0, b.flash - h);
  if (b.gone !== undefined) {
    b.gone += h;
    b.x += b.dir * 50 * h;
    b.y -= (20 + 130 * b.gone) * h;
    if (b.gone >= LEAVE) {
      s.boss = null;
      s.spawnTimer = 0.5;
      s.eventTimer = Math.max(s.eventTimer ?? 0, 6); // calm after the storm
    }
    return;
  }
  // From side to side, never quite the same way; a hit knocks it back.
  const inside = Math.min(1, b.age / ENTER), before = b.x;
  if (inside >= 1) b.phase += Math.min(1.5, 0.8 + 0.12 * s.bossRound) * h;
  for (const k of ['x', 'y']) b.push[k] *= Math.exp(-5 * h);
  b.x = W / 2 + 48 * Math.sin(b.phase) + 12 * Math.sin(2.7 * b.phase) + b.push.x;
  b.y = -40 + (REST + 40) * (1 - (1 - inside) ** 3) + 7 * Math.sin(1.9 * b.phase) + b.push.y;
  if (Math.abs(b.x - before) > 0.02 && !b.flash) b.dir = Math.sign(b.x - before);

  if (b.throwIn > AIM || b.shots.length < MOST_SHOTS) b.throwIn -= h; // its arm only goes up when there is room for one more
  if (b.throwIn <= 0) {
    // To one side of the gun, so that it hides nothing.
    const left = s.rng() < 0.5, to = (left ? 22 : W - 62) + 40 * s.rng(), y = b.y + 8, vy = -50, T = shotTime(s.bossRound);
    const hits = s.bossRound && s.rng() < Math.min(0.6, 0.25 * s.bossRound) ? 2 : 1;
    b.shots.push({ n: s.nextId++, x: b.x, y, vx: (to - b.x) / T, vy, pull: (2 * (GROUND_Y - y - vy * T)) / T ** 2, left: hits, hard: hits > 1, age: 0 });
    b.throwIn = shotGap(s.bossRound);
    s.news.push({ kind: 'bossThrow', x: b.x, id: b.id });
  }
  for (const p of [...b.shots]) {
    p.age += h;
    p.vy += p.pull * h;
    p.x = Math.max(SHOT_R, Math.min(W - SHOT_R, p.x + p.vx * h));
    p.y += p.vy * h;
    if (p.y < GROUND_Y + SHOT_R) continue;
    b.shots.splice(b.shots.indexOf(p), 1);
    s.lives -= 1;
    s.struck += 1;
    s.combo = 0;
    s.news.push({ kind: 'shotLost', x: p.x, y: GROUND_Y, id: b.id });
    if (s.lives <= 0) { s.over = true; return; }
  }
  if (b.age >= ENTER + BOSS_LASTS) leave(s, false);
}

// A bullet on its way from a to b, with the weapon as loaded. True when it is spent.
export function hitBoss(s, bullet, bx, by, w) {
  const b = s.boss;
  if (b.gone !== undefined) return false;
  const { x: ax, y: ay } = bullet, at = (o, r) => segCircleT(ax, ay, bx, by, o.x, o.y, r + w.radius);
  let first = at(b, BOSS_R), target = first < 0 ? null : b;
  for (const p of b.shots) {
    const t = at(p, SHOT_R * shotSize(p));
    if (t >= 0 && (!target || t <= first)) { first = t; target = p; }
  }
  if (!target) return false;
  const x = ax + (bx - ax) * first, y = ay + (by - ay) * first;
  if (w.blast) s.news.push({ kind: 'blast', x, y });
  else if (w.radius > 2 && target.shot !== bullet.shot) s.news.push({ kind: 'blast', x, y, small: true });
  if (target === b) {
    b.health -= (w.power + w.burn) * (w.heat ? 1 : HEAVY);
    if (b.shot !== bullet.shot) { // the other pellets of a shot only add their damage
      b.flash = 0.12;
      b.push = { x: Math.max(-14, Math.min(14, b.push.x + (bullet.vx / w.speed) * 20)), y: -5 };
      s.news.push({ kind: 'bossHit', x, y, id: b.id });
    }
    b.shot = bullet.shot;
    if (b.health <= 1e-9) leave(s, true);
    return true;
  }
  if (target.shot === bullet.shot) return true;
  target.shot = bullet.shot;
  target.left -= w.heat && w.power < 1.3 ? 1 : 2;
  if (target.left > 0) {
    target.vy = Math.min(target.vy, -40);
    s.news.push({ kind: 'shotHit', x: target.x, y: target.y, id: b.id });
    return true;
  }
  b.shots.splice(b.shots.indexOf(target), 1);
  s.score += w.points;
  s.earned += w.points;
  s.news.push({ kind: 'shotDown', x: target.x, y: target.y, id: b.id, points: w.points, weapon: bullet.weapon });
  return true;
}
