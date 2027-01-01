// The one typeface of the game. Five rows per glyph, one base-32 digit per row; four columns unless listed in `widths`.
const glyphs={
  A:'69f99',B:'e9e9e',C:'78887',D:'e999e',E:'f8e8f',F:'f8e88',G:'78b97',H:'99f99',I:'72227',J:'71196',K:'9aca9',L:'8888f',
  M:'hrlhh',N:'9db99',O:'69996',P:'e9e88',Q:'699b7',R:'e9ea9',S:'7861e',T:'72222',U:'99996',V:'hhha4',W:'hhlla',X:'99699',Y:'55222',Z:'f124f',
  0:'69996',1:'4c44e',2:'e168f',3:'e161e',4:'99f11',5:'f8e1e',6:'68e96',7:'f1244',8:'69696',9:'69716',
  ' ':'00000','.':'00001',',':'00012','!':'11101','·':'00100','+':'02720','-':'00700','?':'71202','|':'11100','’':'11000','×':'05250','/':'11244',':':'01010',Œ:'fknkf'
};
const widths={M:5,V:5,W:5,I:3,T:3,Y:3,' ':3,'.':1,',':2,'!':1,'·':1,'+':3,'-':3,'?':3,'|':1,'’':1,'×':3,'/':3,':':1,Œ:5};
// Letter, then the extra pixels as [column,row].
const marks={Ñ:['N',[0,-2],[1,-3],[2,-2],[3,-3]],É:['E',[2,-3],[1,-2]],Ç:['C',[2,5],[1,6]],È:['E',[1,-3],[2,-2]],Ê:['E',[1,-3],[2,-3],[0,-2],[3,-2]],À:['A',[1,-3],[2,-2]],Â:['A',[1,-3],[2,-3],[0,-2],[3,-2]],Ë:['E',[0,-2],[3,-2]],Ô:['O',[1,-3],[2,-3],[0,-2],[3,-2]],Û:['U',[1,-3],[2,-3],[0,-2],[3,-2]]};
const width=ch=>widths[ch] ?? 4;

export function measure(str,k) {
  return ([...str].reduce((n,ch)=>n+width(ch)+1,0)-1)*k;
}

export function text(c,str,x,y,k,color,align='left') {
  if(align!=='left') x-=Math.round(measure(str,k)/(align==='center'?2:1));
  c.fillStyle=color;
  for(const ch of str) {
    const [base,...extra]=marks[ch] ?? [ch], w=width(base);
    [...glyphs[base]].forEach((row,j)=>{
      for(let i=0;i<w;i++) if(parseInt(row,32)>>(w-1-i)&1) c.fillRect(x+i*k,y+j*k,k,k);
    });
    for(const [i,j] of extra) c.fillRect(x+i*k,y+j*k,k,k);
    x+=(w+1)*k;
  }
}

// Main button: a gold block on a darker edge.
export function button(c,x,y,w,h) {
  c.fillStyle='#754717'; c.fillRect(x,y+4,w,h);
  c.fillStyle='#ffcb57'; c.fillRect(x,y,w,h);
}

// Everything beside the main button: dark, with a brass edge.
export function panel(c,x,y,w,h) {
  c.fillStyle='#1a1119'; c.fillRect(x-3,y-3,w+6,h+6);
  c.fillStyle='#a4813e'; c.fillRect(x,y,w,h);
  c.fillStyle='#2a1d1c'; c.fillRect(x+2,y+2,w-4,h-4);
}
// The way to the armory, the same on the title and after a game.
export function armsRow(c,y,credits) {
  panel(c,40,y,280,42);
  text(c,'ARMES',56,y+14,3,'#ffcb57');
  text(c,credits+' CR',304,y+16,2,'#fff4d7','right');
}
export function padlock(c,x,y,color,hole) {
  c.fillStyle=color;
  for(const r of [[-5,-9,10,2],[-7,-7,3,7],[4,-7,3,7],[-9,0,18,13]]) c.fillRect(x+r[0],y+r[1],r[2],r[3]);
  c.fillStyle=hole; c.fillRect(x-1,y+4,3,5);
}
