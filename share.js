// The picture of a game to send to friends. It leaves the phone only through its own share menu, by a touch of the player.
import { text } from './type.js';
import { pistol } from './art.js';

export const LINK='https://hidefix24.github.io/pull/';
export const message=score=>`J’ai fait ${score} point${score>1?'s':''} à PULL ! Fais mieux :`;
const W=360, H=520, ink='#1a1119', cream='#fff4d7', gold='#ffcb57';

export function drawCard(c,{score,high,name,gun,kit,backdrop}) {
  c.drawImage(backdrop,0,0,360,540,0,0,W,540);
  const dusk=c.createLinearGradient(0,0,0,H);
  dusk.addColorStop(0,'#1a1426e8'); dusk.addColorStop(.6,'#2a1a30a0'); dusk.addColorStop(1,'#1a1119e8');
  c.fillStyle=dusk; c.fillRect(0,0,W,H);
  const word=(str,y,k,color)=>{ text(c,str,W/2,y+Math.ceil(k*.7),k,ink,'center'); text(c,str,W/2,y,k,color,'center'); };
  word('PULL !',24,8,gold);
  word(String(score),86,score<10000?14:11,cream);
  word(score>1?'POINTS':'POINT',168,3,cream);
  c.save(); c.translate(0,20); pistol(c,0,{...kit,lamp:false},gun); c.restore();
  word(name+' · '+high,418,2,gold);
  word('FAIS MIEUX !',444,5,cream);
  word('HIDEFIX24.GITHUB.IO/PULL',490,2,'#93ebc0');
}
// Drawn small, then enlarged so that the pixels stay sharp.
export function card(data) {
  const small=Object.assign(document.createElement('canvas'),{width:W,height:H}), big=Object.assign(document.createElement('canvas'),{width:3*W,height:3*H});
  drawCard(small.getContext('2d'),data);
  const c=big.getContext('2d');
  c.imageSmoothingEnabled=false;
  c.drawImage(small,0,0,3*W,3*H);
  return new Promise(done=>big.toBlob(done,'image/png'));
}
// 'shared', 'saved' as a file where nothing can be shared, or 'closed' by the player.
export async function send(blob,score) {
  const file=new File([blob],'pull.png',{type:'image/png'}), data={files:[file],text:message(score)+' '+LINK};
  if(navigator.canShare?.(data)) try { await navigator.share(data); return 'shared'; }
  catch(e) { if(e.name==='AbortError') return 'closed'; }
  const url=URL.createObjectURL(blob);
  Object.assign(document.createElement('a'),{href:url,download:'pull.png'}).click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  return 'saved';
}
