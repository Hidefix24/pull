// The menu over a game that stands still: go on, the settings, start again or leave. All in canvas pixels.
import { text, button, panel } from './type.js';

const ink='#1a1119', cream='#fff4d7', gold='#ffcb57';

// settings: [id, label, on] for each one this device has.
export function pauseItems(settings) {
  const row={x:40,w:280,h:44}, below=274+52*settings.length;
  return [
    {...row,id:'resume',label:'REPRENDRE',y:150,h:54},
    ...settings.map(([id,label,on],i)=>({...row,id,label,on,y:254+52*i})),
    {...row,id:'restart',label:'RECOMMENCER',y:below},
    {...row,id:'home',label:'ACCUEIL',y:below+56}
  ];
}
export const pauseAction=(x,y,settings)=>pauseItems(settings).find(b=>x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h)?.id;

export function drawPause(c,settings) {
  c.save();
  c.resetTransform();
  c.fillStyle='#1a1119d8';
  c.fillRect(0,0,360,640);
  text(c,'PAUSE',180,76,8,ink,'center');
  text(c,'PAUSE',180,70,8,cream,'center');
  text(c,'PARAMÈTRES',180,232,2,gold,'center');
  for(const {id,label,on,x,y,w,h} of pauseItems(settings)) {
    if(id==='resume') {
      button(c,x,y,w,h);
      text(c,label,180,y+17,4,ink,'center');
      continue;
    }
    panel(c,x,y,w,h);
    if(on===undefined) { text(c,label,180,y+15,3,cream,'center'); continue; }
    text(c,label,x+16,y+15,3,cream);
    text(c,on?'OUI':'NON',x+w-16,y+15,3,on?'#93ebc0':'#9a8f8c','right');
  }
  c.restore();
}
