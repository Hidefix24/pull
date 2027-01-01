// The end of a game: dusk falls on the field and the last clay hangs broken in the sky, with the score on it.
import { text, measure, button, panel } from './type.js';

const R=74, CX=180, CY=248;
const ink='#1a1119', cream='#fff4d7', gold='#ffcb57', coral='#ff7662';
const ease=(t,from,span)=>1-(1-Math.max(0,Math.min(1,(t-from)/span)))**4;
const calm=matchMedia('(prefers-reduced-motion: reduce)');
export const HOME={x:40,y:474,w:134,h:42}, SHARE={x:186,y:474,w:134,h:42}; // back to the title, and the picture for friends
export const overAction=(x,y)=>y<HOME.y-6?'again':x<180?'home':'share';
export const REPLAY=.9; // seconds before a tap starts a new game, so the last shots do not skip the score

// Directions of the cracks, in turns, and where each piece between two of them drifts to.
const cracks=[.06,.21,.43,.6,.83];
const drift=cracks.map((a,i)=>{
  const mid=(a+(cracks[i+1] ?? cracks[0]+1))/2*2*Math.PI;
  return [Math.cos(mid)*[9,6,10,7,8][i],Math.sin(mid)*[9,6,10,7,8][i]];
});

let shards=null;
function build() {
  shards=cracks.map(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=2*R+2;
    return canvas;
  });
  const pens=shards.map(s=>s.getContext('2d'));
  // Two-pixel blocks: as large as the pixels of the letters.
  for(let y=-R;y<R;y+=2) for(let x=-R;x<R;x+=2) {
    const px=x+1, py=y+1, r=Math.hypot(px,py);
    if(r>R) continue;
    const jag=(Math.floor(r/9)%2?1:-1)*.012*(30/(r+12));
    const turn=(Math.atan2(py,px)/(2*Math.PI)+1+jag)%1;
    const piece=(cracks.findLastIndex(a=>turn>=a)+cracks.length)%cracks.length;
    const light=(-px-py)/(r+1); // lit from the upper left, like the clay in flight
    let color;
    if(r>R-3) color='#6e3038';
    else if(r>R-9) color=light>.5?'#ffd291':light>-.6?'#f08a48':'#c4542f';
    else if(r>R-17) color=light>.3?'#c4542f':'#a8452b';
    else if(r>R-20) color=light>.3?'#8d3a2c':'#f08a48';
    else color=light>.9 && r>R-26?'#d9673a':'#b84a2c';
    pens[piece].fillStyle=color;
    pens[piece].fillRect(x+R,y+R,2,2);
  }
}

function word(c,str,y,color,p) {
  if(!p) return;
  const at=Math.round(y-26*(1-p));
  text(c,str,CX,at+6,8,ink,'center');
  text(c,str,CX,at,8,color,'center');
}

export function drawGameOver(c,age,{title='SCORE',score,won,best,record,high,next,why,sent}) {
  const t=calm.matches?9:age;
  if(!shards) build();
  c.save();
  c.resetTransform();
  c.beginPath();
  c.rect(0,0,360,540);
  c.clip();
  // Darkest behind the letters, thin over the sunset.
  const dusk=c.createLinearGradient(0,0,0,540);
  dusk.addColorStop(0,'#1a1426f0');
  dusk.addColorStop(.62,'#2a1a30d8');
  dusk.addColorStop(1,'#1a1119d0');
  c.globalAlpha=ease(t,.25,.9);
  c.fillStyle=dusk;
  c.fillRect(0,0,360,540);
  c.globalAlpha=1;
  word(c,'GAME',50,cream,ease(t,.4,.4));
  word(c,'OVER',102,coral,ease(t,.5,.4));

  const rise=ease(t,.5,.5), burst=ease(t,.78,.5);
  if(rise) {
    const y=CY+Math.round(120*(1-rise));
    c.globalAlpha=rise;
    shards.forEach((s,i)=>c.drawImage(s,CX-R+Math.round(drift[i][0]*burst),y-R+Math.round(drift[i][1]*burst)));
    c.globalAlpha=1;
    if(burst>0 && burst<1) for(let i=0;i<14;i++) {
      const a=i*2.4, d=20+(60+i%4*16)*burst;
      c.fillStyle=i%3?'#f08a48':'#ffd291';
      const s=burst<.8?4:2;
      c.fillRect(Math.round(CX+Math.cos(a)*d),Math.round(y+Math.sin(a)*d),s,s);
    }
    text(c,title,CX,y-34,2,ink,'center');
    text(c,title,CX,y-36,2,cream,'center');
    const digits=String(score), k=digits.length<4?8:6;
    text(c,digits,CX,y-10,k,ink,'center');
    text(c,digits,CX,y-15,k,cream,'center');
  }
  if(t>REPLAY) {
    text(c,why,CX,154,2,cream,'center');
    text(c,record?'NOUVEAU RECORD !':'RECORD '+best,CX,332,3,record?gold:cream,'center');
    text(c,[won && '+'+won+' CR',high].filter(Boolean).join(' · '),CX,353,2,gold,'center');
    if(next.count) {
      // How close it was. The notch is the record.
      const mint='#93ebc0', wide=280-measure(next.count,2)-10;
      c.fillStyle='#4b3a4a'; c.fillRect(40,371,wide,8);
      c.fillStyle=mint; c.fillRect(40,371,Math.floor(wide*next.share/2)*2,8);
      if(next.mark) { c.fillStyle=gold; c.fillRect(40+Math.floor((wide-2)*next.mark/2)*2,367,2,16); }
      text(c,next.count,320,370,2,cream,'right');
    }
    text(c,next.note,CX,next.count?389:378,2,'#93ebc0','center');
    button(c,40,408,280,50);
    text(c,'REJOUER',CX,423,4,ink,'center');
    panel(c,HOME.x,HOME.y,HOME.w,HOME.h);
    text(c,'ACCUEIL',HOME.x+HOME.w/2,HOME.y+14,3,cream,'center');
    panel(c,SHARE.x,SHARE.y,SHARE.w,SHARE.h);
    text(c,sent?'IMAGE PRÊTE':'PARTAGER',SHARE.x+SHARE.w/2,SHARE.y+(sent?16:14),sent?2:3,sent?'#93ebc0':gold,'center');
  }
  c.restore();
}
