// PULL ! on the title: real letters of painted steel, bolted to a plate, and a cartridge for the !. Its dot is the clay.
import { model } from './models.js';
import { draw, project } from './render3d.js';
import { finishes } from './weapon.js';
import { gleam } from './art.js';

const CX=180, CY=72, SCALE=13.4, DISTANCE=70, MID=[10.45,2.85,0];
const EACH=.12, HOME=.45; // seconds between two letters, and for one to arrive
const ROUND=7, SPIN=1.15, HIT=1.9; // every so often all turn over in a wave, and the cartridge strikes the clay at HIT
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const clamp=x=>Math.max(0,Math.min(1,x));
const quint=u=>u*u*u*(u*(u*6-15)+10);
// The curves of dotta-experiments: off at once, a little too far, pushed home. And the give of a body that was struck.
const gap=u=>u>.74?.07*(1-((u-.74)/.26)**2.2):.07+.93*((.74-u)/.74)**2;
const give=(t,k=12)=>t>0?t*k*Math.exp(1-t*k):0;

// Turned by yaw and pitch round `c`, then shifted. Column-major.
function place(c,[x,y,z],yaw,pitch) {
  const a=Math.cos(yaw), b=Math.sin(yaw), d=Math.cos(pitch), e=Math.sin(pitch);
  const m=[a,0,-b,0, b*e,d,a*e,0, b*d,-e,a*d,0, 0,0,0,1];
  [x,y,z].forEach((v,i)=>{ m[12+i]=v+c[i]-m[i]*c[0]-m[4+i]*c[1]-m[8+i]*c[2]; });
  return m;
}

// Everything at `t` seconds after the title came up. struck: how often the clay has been hit so far.
export function logoView(t) {
  const {groups,centres}=model('logo'), names=Object.keys(centres), landed=names.map((_,i)=>.15+EACH*i+HOME);
  const since=t-ROUND/2, turn=since>0?since%ROUND:-1; // the first wave comes soon
  const hit=turn-HIT, first=t-landed.at(-1);
  const list=names.map((name,i)=>{
    const u=clamp((t-.15-EACH*i)/HOME), far=gap(u), last=i===names.length-1;
    const wave=quint(clamp((turn-.13*i)/SPIN)), kick=last?give(hit)+give(first):give(t-landed[i]);
    const shift=[(i-2)*2.5*far,5*far-(last?.55*kick:0),9*far-.5*kick*(last?0:1)];
    const yaw=.13*Math.sin((t-.25*i)*.75)+2*Math.PI*((last?0:wave)-(1-quint(u)));
    return {g:groups[name],m:place(centres[name],shift,yaw,.07*Math.sin((t-.25*i)*.6)),seen:u>0};
  }).filter(p=>p.seen);
  const yaw=.3*Math.cos(t*.4), pitch=.2+.06*Math.sin(t*.37)+.05*give(hit);
  const a=Math.cos(yaw), b=Math.sin(yaw), c=Math.cos(pitch), d=Math.sin(pitch);
  const r=[[a,0,b],[b*d,c,-a*d],[-b*c,d,a*c]];
  const pose={r,t:r.map((row,i)=>-row.reduce((n,v,k)=>n+v*MID[k],0)-(i===2?DISTANCE:0)),cx:CX,cy:CY,f:SCALE*DISTANCE,mid:[0,0,-DISTANCE],radius:13};
  return {list,pose,dot:project(pose,[...centres.bang.slice(0,1),.1,0]),
    struck:(first>0)+(since>HIT?1+Math.floor((since-HIT)/ROUND):0)};
}

// False where the graphics are missing: then the title writes the name in flat letters.
export function drawLogo(ctx,time) {
  const t=calm?.matches?2.2:time, view=logoView(t);
  const run=gleam(((t-.9)%ROUND+ROUND)%ROUND,0,20), size=calm?.matches || t<.9?0:Math.round(run.spark);
  const star=size>1?[...project(view.pose,[Math.max(0,Math.min(20.9,run.at<-9?20.9:run.at-3)),5.6,.8]),size]:[0,0,0];
  return draw(ctx,'logo',view.list,view.pose,finishes[0],{sweep:calm?.matches || t<.9?[-99,1,0]:[run.at,1.6*run.tail,run.power],wall:1,star}) && view;
}
