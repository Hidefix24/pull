// The guns seen from the side: on the title and in the armory.
import { finishes, beam } from './weapon.js';
import { model } from './models.js';
import { arrange, corners, draw, project } from './render3d.js';

const DISTANCE=70;
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// Turned by yaw and pitch, always as large as the frame allows. Works for any angle, so the size does not jump while turning.
export function sideView(list,yaw,pitch,roll,frame) {
  const points=corners(list), lo=[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))), hi=[0,1,2].map(k=>Math.max(...points.map(p=>p[k])));
  const mid=lo.map((v,k)=>(v+hi[k])/2);
  const round=Math.max(...points.map(p=>Math.hypot(p[0]-mid[0],p[2]-mid[2]))), tall=(hi[1]-lo[1])/2;
  const cp=Math.cos(pitch), sp=Math.sin(pitch), ca=Math.cos(roll), sa=Math.sin(roll);
  const high=tall*cp+round*Math.abs(sp), near=1-(round+tall)/DISTANCE;
  const scale=near*Math.min(frame.w/2/(round*ca+high*Math.abs(sa)),frame.h/2/(high*ca+round*Math.abs(sa)));
  const cy=Math.cos(yaw), sy=Math.sin(yaw);
  const x=[cy,0,sy], y=[sy*sp,cp,-cy*sp], z=[-sy*cp,sp,cy*cp];
  const r=[x.map((v,i)=>v*ca-y[i]*sa),x.map((v,i)=>v*sa+y[i]*ca),z];
  const t=r.map((row,i)=>-(row[0]*mid[0]+row[1]*mid[1]+row[2]*mid[2])-(i===2?DISTANCE:0));
  return {r,t,cx:frame.x,cy:frame.y,f:scale*DISTANCE,mid:[0,0,-DISTANCE],radius:Math.hypot(round,tall)};
}

// The light that runs over the metal, `t` seconds after it set out. It starts slowly and shoots away; the faster it is, the longer its tail.
// at: the front of the light along the gun. spark: the size of the star at its tip, which bursts at the muzzle.
export function gleam(t,rear,end) {
  const from=rear-3, way=end+7-from, u=t/1.75, at=from+way*u*u;
  const since=(t-1.75*Math.sqrt((end-from)/way))/.5;
  const spark=since<0?(at>rear?4+1.6*Math.sin(at*5):0):since<.22?5+9*since/.22:since<1?14*((1-since)/.78)**1.6:0;
  return {at:u<1?at:-99,tail:.35+2*way*u/1.75*.16,power:Math.min(1,u*10),spark};
}

function show(ctx,time,index,kit,paint,list,view,gap,wall=1,cycle=time%6.5) {
  const gun=model(index), [end,bore]=gun.muzzleAt(kit), lean=bore*.55; // the light leans back, as in render3d.js
  if(kit.lamp && wall>=1) {
    // The beam starts where the lamp stands, also when the gun is taken apart.
    const light=list.find(({g})=>g===gun.groups.light).m;
    beam(ctx,view,gun.lamp.map((v,i)=>v+light[12+i]),9,44);
  }
  const {at,tail,power,spark}=gleam(cycle,gun.rear+lean,end+lean), size=Math.round(spark*Math.min(1,view.f/1000));
  const star=!calm?.matches && gap<.1 && size>1?[...project(view,[at<-9?end:Math.min(end,at-lean),bore,0]),size]:[0,0,0];
  draw(ctx,index,list,view,paint,{sweep:calm?.matches?[-99,1,0]:[at,tail,power],lamp:1,wall,star});
}

const titleFrame={x:180,y:272,w:322,h:236};
export function titleView(time,kit,index=0) {
  const phase=time*1.15+2.4;
  const gap=Math.max(0,Math.min(1,.5-.85*Math.cos(phase)));
  const list=arrange(model(index),kit,gap);
  return {gap,list,view:sideView(list,-.42+.3*Math.sin(phase*.5),.16,.1,titleFrame)};
}
export function pistol(ctx,time,kit,index=0) {
  const {gap,list,view}=titleView(time,kit,index);
  show(ctx,time,index,kit,finishes[kit.finish??0],list,view,gap,1,
    ((time*1.15+3.4)%(2*Math.PI))/1.15); // sets out as the gun closes
}

const previewFrame={x:180,y:253,w:330,h:156}; // between the table and the buttons
export function previewView(index,kit,gap,yaw,pitch) {
  const list=arrange(model(index),kit,gap);
  return {list,view:sideView(list,yaw,pitch,0,previewFrame)};
}
// A gun on its way from its place on the wall (k=0) to the front (k=1): it swells, rises a little and turns once around itself.
const mix=(a,b,k)=>a+(b-a)*k;
export function hang(index,kit,slot,k,{angle=0,pitch=0,gap=0}) {
  const e=k*k*(3-2*k), arc=Math.sin(Math.PI*k), near=angle-2*Math.PI*Math.round(angle/(2*Math.PI));
  const frame={x:mix(slot.x,previewFrame.x,e),y:mix(slot.y,previewFrame.y,e)-26*arc,w:mix(slot.w,previewFrame.w,e)*(1+.12*arc),h:mix(slot.h,previewFrame.h,e)*(1+.12*arc)};
  const list=arrange(model(index),kit,gap*e);
  return {list,view:sideView(list,e*(near-2*Math.PI),pitch*e,.12*arc,frame)};
}
export function showGun(ctx,time,index,kit,paint,slot,k,pose,{wall=.6+k}={}) {
  const {list,view}=hang(index,kit,slot,k,pose);
  ctx.save();
  show(ctx,time,index,kit,paint,list,view,(pose.gap ?? 0)*k,wall);
  ctx.restore();
}
