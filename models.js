// The guns, built like the real things. About 27 mm to a unit; every bore lies at y = 1.1.
// The pistol follows the "Hornet" of dotta-experiments. The others take their lines from well-known guns: AR-15, Colt Python,
// MP5, Remington 870, AWM, Milkor MGL, Desert Eagle, Thompson, AK, J-frame, sawn-off, SVD, M82 and RPG-7.
import { slab, across, box, disc, inset, ring, turned, coil, loft, move, normals } from './mesh.js';

export const BORE=1.1;
export const KINDS=['matte','metal','coat','honey','knurl','flat','wood','lens','glass'];
export const RAMPS=['paint','gun','rubber','steel','brass','red','lamp','bone','wood','sky'];
const both=f=>{ f(1); f(-1); };
const lean=(x,y0,y1,w,d)=>[[x,y0],[x+w,y0],[x+w+d,y1],[x+d,y1]];

class Model {
  constructor() { this.groups={}; this.part=0; }
  // apart: where the group goes when the gun is opened; late: 0 leaves first, 1 last.
  on(name,apart=[0,0,0],{late=0,rides='',kit='',inside=false}={}) {
    this.now=this.groups[name]??={apart,late,rides,kit,inside,pieces:[]};
    return this;
  }
  add(kind,ramp,tris,bias=0) {
    this.part=this.part%250+1;
    return this.more(kind,ramp,tris,bias);
  }
  // Same part as the piece before: no outline between them.
  more(kind,ramp,tris,bias=0) {
    this.now.pieces.push({tris,data:[KINDS.indexOf(kind),RAMPS.indexOf(ramp),bias,this.part]});
    return this;
  }
}

const font={A:'757 55',B:'656 56',C:'744 47',E:'746 47',L:'444 47',N:'755 55',M:'577 55',O:'755 57',S:'747 17',T:'722 22',U:'555 57',Y:'552 22',
  D:'655 56',G:'745 57',I:'722 27',K:'556 55',P:'757 44',R:'756 55'};
function letters(P,text,cx,cy,z,cell,s,ramp='paint',bias=.12) {
  P.part=P.part%250+1;
  [...text].forEach((ch,k)=>[...font[ch].replace(' ','')].forEach((row,j)=>{
    for(let i=0;i<3;i++) if(row & (4>>i)) {
      const x=cx+(k*4+i-(text.length*4-1)/2+.5)*cell*s, y=cy+(2-j)*cell, h=cell/2;
      P.more('flat',ramp,box(x-h,x+h,y-h,y+h,(z-.01)*s,(z+.004)*s,0),bias);
    }
  }));
}
function screw(P,x,y,r,z0,z1,s,ramp='steel') {
  P.add('metal',ramp,disc(x,y,r,z0*s,z1*s,{n:12,b:.014}),.06);
  P.more('flat','rubber',box(x-r*.7,x+r*.7,y-.016,y+.016,z1*s,(z1+.006)*s,0),.02);
}
const caseShape=[[-.46,0],[-.46,.13],[-.42,.135],[-.4,.105],[-.37,.13],[.16,.125]];
const tipShape=[[.14,.112],[.28,.1],[.38,.055],[.42,0]];
function round(P,x,y,z=0,k=1) {
  const s=list=>move(turned(list.map(([a,r])=>[a*k,r*k]),0,{n:14}),x,y,z);
  P.add('metal','brass',s(caseShape),.08);
  P.add('metal','paint',s(tipShape),-.05);
}

// --- attachments, shared by all guns ---
function silencer(P,x,apart) {
  P.on('can',apart,{kit:'silencer',late:.3});
  const t=(kind,ramp,list,bias,o)=>P.add(kind,ramp,move(turned(list,BORE,o),x),bias);
  t('knurl','paint',[[-.34,.2],[-.34,.37],[-.28,.42],[.06,.42],[.1,.36],[.1,.2]]);
  t('metal','gun',[[.1,.2],[.1,.4],[.18,.48],[3.5,.48],[3.62,.41],[3.7,.41],[3.8,.36],[3.8,.17]],.05,{n:10});
  for(const a of [2.5,2.76,3.02,3.28]) t('metal','rubber',[[a,.47],[a,.5],[a+.09,.5],[a+.09,.47]],0,{n:10});
  t('metal','paint',[[.52,.47],[.52,.505],[.66,.505],[.66,.47]],0,{n:10});
  t('flat','rubber',[[3.74,0],[3.74,.17]],0);
}
function lamp(P,x,y,apart) {
  P.on('light',apart,{kit:'lamp',late:.2});
  const t=(kind,ramp,list,bias,o)=>P.add(kind,ramp,move(turned(list,-.64,o),x,y),bias);
  t('matte','gun',[[1.56,0],[1.56,.22],[1.64,.31],[2.56,.31],[2.62,.26],[2.86,.26],[2.88,.27],[3.06,.44],[3.72,.48],[3.82,.46],[3.82,.38],[3.72,.36]],.05);
  t('knurl','rubber',[[1.76,.3],[1.78,.335],[2.36,.335],[2.38,.3]],.1);
  t('coat','paint',[[2.62,.25],[2.62,.3],[2.78,.3],[2.82,.25]]);
  t('lens','lamp',[[3.76,0],[3.75,.2],[3.7,.37]]);
  P.add('matte','gun',move(box(1.94,3.1,-.42,-.1,-.3,.3),x,y));
  both(s=>{
    P.add('metal','gun',move(slab([[1.94,-.44],[1.94,-.1],[2.04,-.03],[3,-.03],[3.1,-.1],[3.1,-.4]],.3*s,.44*s,{b:.035}),x,y),.1);
    screw(P,2.52+x,-.2+y,.1,.42,.5,s,'paint');
  });
}
function reflex(P,x,y,apart,rides) {
  P.on('sight',apart,{kit:'sight',rides,late:.1});
  const a=(kind,ramp,tris,bias)=>P.add(kind,ramp,move(tris,x,y),bias);
  a('metal','steel',slab([[-1.04,0],[-1.04,.11],[-.94,.18],[.84,.18],[.94,.11],[.94,0]],-.4,.4),-.14);
  a('matte','gun',slab([[-1,.15],[-1.08,.33],[-.96,.6],[-.22,.6],[.08,.4],[.86,.4],[.86,.15]],-.45,.45,{b:.07}),.02);
  const frame=[[-.56,.27],[.56,.27],[.56,1.3],[.4,1.46],[-.4,1.46],[-.56,1.3]];
  const pane=[[-.43,.45],[.43,.45],[.43,1.24],[.34,1.33],[-.34,1.33],[-.43,1.24]];
  a('matte','gun',across(frame,.14,.74,{b:.045,holes:[pane]}),.06);
  a('glass','sky',across(pane,.4,.42,{b:0}));
  a('flat','red',move(turned([[.36,0],[.36,.045],[.39,.045]],.86,{n:8}),0),.75);
  both(s=>{
    a('metal','gun',slab([[-.42,.29],[.9,.29],[1,1.05],[.76,1.41],[.34,1.41],[.2,.9],[-.16,.55]],.54*s,.62*s,{b:.025,holes:[[[.34,.6],[.68,.6],[.74,1.05],[.48,1.05]]]}),.1);
    screw(P,-.14+x,.41+y,.075,.6,.66,s,'paint');
    screw(P,.74+x,.41+y,.075,.6,.66,s,'paint');
  });
  a('knurl','steel',disc(-.66,.38,.18,.44,.58,{n:18}));
  a('coat','paint',slab([[-.82,.48],[-.74,.55],[-.4,.55],[-.4,.48]],-.47,.47,{b:.01}));
}

const front=y=>-.98+(y+1.05)*.309, back=y=>-2.8+(y+.25)*.298;
function pistol() {
  const P=new Model();
  P.on('slide',[-.3,2.5,0],{late:.3});
  P.add('coat','paint',slab([[-2.9,.62],[-2.9,1.36],[-2.76,1.5],[.06,1.5],[.06,1.2],[1.34,1.2],[1.34,1.5],[3.72,1.5],[3.9,1.32],[3.9,.62]],-.44,.44,{b:.1}),-.12);
  const cuts=[...[0,1,2,3,4].map(i=>lean(-2.68+i*.17,.88,1.24,.085,.02))];
  P.add('coat','paint',slab([[-2.84,.8],[-2.84,1.24],[-2.72,1.37],[.02,1.37],[.12,1.04],[1.28,1.04],[1.38,1.37],[3.66,1.37],[3.84,1.2],[3.84,.8]],.41,.48,{b:.022,holes:cuts}));
  P.add('coat','paint',slab([[-2.84,.8],[-2.84,1.24],[-2.72,1.37],[3.66,1.37],[3.84,1.2],[3.84,.8]],-.48,-.41,{b:.022,holes:cuts}));
  both(s=>{
    letters(P,'BLOK',-1.02,1.07,.48,.07,s);
    P.add('coat','paint',slab([[.3,.84],[.42,.95],[1.5,.95],[1.6,.86],[3,.86],[3,.84]],.475*s,.505*s,{b:.012}),.1);
    P.add('metal','gun',slab([[-2.7,.66],[-2.7,.75],[3.6,.75],[3.7,.66]],.43*s,.455*s,{b:0}),-.08);
  });
  for(let i=0;i<9;i++) P.add('matte','rubber',box(1.5+i*.19,1.59+i*.19,1.49,1.53,-.13,.13,.01),.06);
  P.add('metal','steel',slab([[-.3,1.09],[-.24,1.18],[.08,1.18],[.08,1.09]],.47,.52,{b:.012}));
  // What the player looks at: a dark sunken strip along the top, bright edges, and slanted cuts on both shoulders.
  P.add('matte','rubber',box(-2.2,-.02,1.49,1.52,-.2,.2,.01),.04);
  for(let i=0;i<5;i++) P.add('metal','gun',box(-2.06+i*.2,-1.96+i*.2,1.51,1.55,-.16,.16,.01),.08);
  P.add('metal','steel',slab([[-.92,1.5],[-.86,1.56],[-.16,1.56],[-.1,1.5]],-.13,.13,{b:.02}),.05);
  both(s=>{ for(let i=0;i<4;i++) P.add('flat','rubber',slab(lean(-2.62+i*.17,1.36,1.5,.085,.04),.3*s,.45*s,{b:0}),.05); });
  P.add('metal','gun',box(-2.96,-2.86,.68,1.32,-.3,.3));
  for(let i=0;i<4;i++) P.add('metal','rubber',box(-2.99,-2.95,.74+i*.14,.8+i*.14,-.24,.24,.01),.04);
  P.add('metal','gun',turned([[3.86,.36],[3.93,.36],[3.95,.33],[3.95,.26]],BORE),.05);
  P.add('matte','rubber',slab([[3.3,1.48],[3.36,1.76],[3.5,1.76],[3.66,1.48]],-.07,.07));
  P.add('flat','red',turned([[3.29,0],[3.31,.042],[3.36,.042]],1.67,{n:10}),.6);
  P.on('irons',[-.3,2.5,0],{late:.3,rides:'slide',kit:'!sight'});
  P.add('matte','rubber',slab([[-2.78,1.48],[-2.74,1.6],[-2.4,1.6],[-2.28,1.48]],-.32,.32));
  both(s=>{
    P.add('matte','rubber',slab([[-2.76,1.58],[-2.72,1.8],[-2.5,1.8],[-2.38,1.58]],.1*s,.32*s),.06);
    P.add('flat','red',turned([[-2.78,0],[-2.77,.045],[-2.7,.045]],1.7,{z:.21*s,n:10}),.6);
  });

  P.on('barrel',[.9,1.35,0],{late:.15});
  P.add('metal','steel',slab([[.1,.9],[.1,1.38],[.18,1.46],[1.22,1.46],[1.3,1.36],[1.3,.9]],-.37,.37,{b:.06}));
  P.add('metal','brass',slab([[.44,1.3],[.5,1.475],[.94,1.475],[1,1.3]],.05,.385,{b:.02}),.05);
  P.add('metal','steel',turned([[1.2,.25],[4.02,.25],[4.06,.21],[4.06,.13],[3.9,.12]],BORE));
  P.add('flat','rubber',turned([[4,0],[4,.125]],BORE));
  P.on('spring',[1.5,.6,0],{late:.05,inside:true});
  P.add('metal','steel',turned([[1.1,0],[1.1,.13],[1.2,.13],[1.22,.05],[3.78,.05],[3.8,0]],.76,{n:12}));
  P.add('metal','brass',coil([1.26,.76],[3.3,.76],.12,12,.03),.05);

  P.on('frame');
  P.add('matte','gun',slab([[3.72,.62],[-2.78,.62],[-3.2,.58,.04],[-3.38,.42,.08],[-2.86,.14,.2],[-2.8,-.25,.1],[back(-3),-3],[back(-3)+.06,-3.1],[front(-3.1)+.04,-3.1],[front(-2.2)+.03,-2.2,.1],[front(-1.6)-.06,-1.6,.1],[-.98,-1.02,.12],[1.16,-1.12,.16],[1.54,-.82,.16],[1.54,-.04],[3.6,-.04],[3.72,.08]],-.4,.4,{b:.09,holes:[[[-.7,-.1,.1],[-.84,-.46,.1],[-.76,-.84,.16],[1.02,-.93,.2],[1.32,-.7,.16],[1.32,-.1,.1]]]}));
  both(s=>{
    P.add('matte','gun',slab([[-2.46,.52],[-2.6,.24],[-2.3,.1],[-.86,.1],[-.66,.2],[1.42,.2],[1.62,.06],[3.42,.06],[3.5,.14],[3.5,.4],[1.56,.4],[1.4,.54]],.38*s,.445*s,{b:.025}),.07);
    P.add('coat','paint',slab([[-2.1,.44],[-2.2,.26],[-1.02,.26],[-.9,.44]],.44*s,.47*s,{b:.012}));
    P.add('metal','steel',slab([[-.72,.42],[-.66,.56],[.36,.56],[.42,.49],[.02,.46],[-.1,.4]],.43*s,.52*s,{b:.02}),-.05);
    P.add('knurl','paint',disc(-1.13,-.24,.13,.36*s,.5*s));
  });
  for(let i=0;i<5;i++) P.add('matte','gun',across([[-.34,-.2],[-.27,-.28],[.27,-.28],[.34,-.2],[.27,-.1],[-.27,-.1]],1.72+i*.38,1.94+i*.38,{b:.012}),.03);
  both(s=>P.add('coat','paint',slab([[-3.3,.45],[-3.18,.61],[-2.98,.63],[-2.98,.45]],.2*s,.34*s,{b:.02})));
  for(let i=0;i<4;i++) P.add('matte','rubber',box(-3.3+i*.1,-3.25+i*.1,.5+i*.035,.6+i*.02,-.16,.16,.01),.06);
  for(let i=0;i<7;i++) P.add('matte','rubber',box(back(-.75-i*.3)-.02,back(-.75-i*.3)+.1,-.83-i*.3,-.67-i*.3,-.25,.25),.04);
  P.add('matte','gun',slab([[front(-2.9)+.14,-2.9,.04],[back(-2.9)-.04,-2.9,.04],[back(-3.24)-.14,-3.26],[front(-3.24)+.26,-3.26]],-.5,.5,{b:.07}),.04);
  const palm=loft([[-.62,.02,-.3,.42],[-1,.05,-.8,.47],[-1.4,.09,-1.24,.5],[-1.85,.05,-1.7,.51],[-2.3,.08,-2.2,.5],[-2.78,.03,-2.74,.46]].map(([y,k,low,w],i)=>[[front(y)+k,y],[back(low)-[0,.05,.1,.1,.06,.02][i],low],w]),{e:.7});
  both(s=>{
    const e=s>0?'R':'L';
    P.on('plate'+e,[0,0,1.5*s],{late:.1});
    P.add('honey','rubber',palm.filter((p,i)=>[0,1,2].some(k=>palm[i-i%3+k][2]*s>1e-6)),.1);
    P.on('screws'+e,[0,0,2.6*s]);
    for(const [x,y] of [[-1.65,-.86],[-2.18,-2.5]]) screw(P,x,y,.075,.45,.53,s,'paint');
    for(const [x,y] of [[-.3,.31],[.52,.31],[2,.24],[3.2,.24]]) screw(P,x,y,.066,.42,.475,s);
  });
  P.on('trigger',[.25,-1.15,0],{late:.2});
  P.add('coat','paint',slab([[0,.05],[.34,.05],[.33,-.22,.1],[.55,-.62,.05],[.44,-.74,.05],[.2,-.48,.12],[.02,-.16]],-.13,.13));

  P.on('mag',[-.72,-2.35,0],{late:.4});
  P.add('metal','gun',slab([[front(-.8)-.06,-.8],[back(-.95)+.24,-.95],[back(-3.3)+.24,-3.3],[front(-3.3)-.06,-3.3]],-.3,.3,{b:.05}),.06);
  both(s=>{ for(let i=0;i<5;i++) P.add('flat','brass',disc(front(-1.3-i*.36)-.9,-1.3-i*.36,.08,.28*s,.31*s,{n:10,b:0}),.55); });
  round(P,front(-.72)-.5,-.72);
  P.add('coat','paint',slab([[front(-3.27)+.12,-3.27],[back(-3.27)+.02,-3.27],[back(-3.57)-.02,-3.51],[back(-3.57)+.06,-3.57],[front(-3.57)+.06,-3.57],[front(-3.57)+.14,-3.49]],-.42,.42,{b:.06}));
  P.on('rounds',[-2.4,0,0],{late:.4,inside:true});
  for(let i=0;i<5;i++) round(P,-1.6-i*.09,-.9-i*.36);

  reflex(P,-1.2,1.49,[-.3,3.5,0],'slide');
  lamp(P,0,0,[1.1,-1,0]);
  silencer(P,4.3,[1.7,1.35,0]);
  return Object.assign(P,{muzzle:4.06,canMuzzle:8.1,rear:-2.95,lamp:[3.8,-.64,0],port:[.7,1.35,.45]});
}

function rifle() {
  const P=new Model();
  // Picatinny rail from a to b.
  const rail=(a,b)=>{
    P.add('matte','gun',box(a,b,1.68,1.78,-.17,.17));
    for(let x=a+.04;x<b-.16;x+=.3) P.add('matte','gun',across([[-.24,1.8],[-.2,1.88],[.2,1.88],[.24,1.8],[.18,1.74],[-.18,1.74]],x,x+.17,{b:.012}),.06);
  };
  P.on('upper',[-.3,1.75,0],{late:.3});
  P.add('coat','paint',slab([[-2.65,.6],[-2.65,1.45,.1],[-2.4,1.7],[2.25,1.7],[2.25,.6]],-.42,.42,{b:.1}),-.04);
  const plate=[[-2.5,.74],[-2.5,1.3],[-2.3,1.5],[-.5,1.5],[-.38,1.4],[1.5,1.4],[1.62,1.5],[2.2,1.5],[2.2,.74]];
  const port=[[-.2,.92],[-.2,1.28],[1.2,1.28],[1.32,1.16],[1.32,.92]];
  P.add('coat','paint',slab(plate,.4,.48,{b:.025,holes:[port,...[0,1,2].map(i=>lean(-2.3+i*.17,.86,1.3,.08,.12))]}));
  P.add('coat','paint',slab(plate,-.48,-.4,{b:.025,holes:[0,1,2].map(i=>lean(-2.3+i*.17,.86,1.3,.08,.12))}));
  P.add('metal','gun',slab(port,.38,.425,{b:0}),-.12);
  P.add('metal','steel',slab([[-.1,.98],[-.1,1.22],[.8,1.22],[.8,.98]],.4,.455,{b:.015}));
  P.add('matte','gun',slab([[-.62,.92],[-.62,1.22],[-.3,1.12],[-.3,.92]],.46,.62,{b:.03}),.08);
  rail(-2.5,2.2);
  P.on('handle',[-1.3,1.75,0],{late:.4});
  P.add('metal','steel',box(-2.95,-2.5,1.4,1.52,-.12,.12));
  P.add('metal','gun',across([[-.62,1.36],[-.62,1.5],[-.5,1.56],[.5,1.56],[.62,1.5],[.62,1.36]],-3.08,-2.82),.08);
  both(s=>{ for(let i=0;i<3;i++) P.add('flat','rubber',box(-3.06,-2.84,1.55,1.57,(.3+i*.09)*s,(.34+i*.09)*s,0),.06); });

  P.on('guard',[1.6,2.1,0],{late:.15});
  P.add('metal','gun',across([[-.4,.78],[-.4,1.42],[-.26,1.6],[.26,1.6],[.4,1.42],[.4,.78],[.26,.6],[-.26,.6]],2.3,6.5,{b:.03}),-.06);
  const slots=[2.62,3.42,4.22,5.02].flatMap(x=>[lean(x,.86,1.02,.56,.06),lean(x+.09,1.16,1.32,.56,.06)]);
  both(s=>{
    P.add('coat','paint',slab([[2.32,.74],[2.32,1.44],[6.3,1.44],[6.52,1.24],[6.52,.94],[6.32,.74]],.38*s,.5*s,{b:.03,holes:[...slots,lean(5.84,.9,1.28,.1,.12),lean(6.04,.9,1.28,.1,.12)]}));
    screw(P,2.48,1.09,.07,.48,.54,s);
  });
  P.add('coat','paint',box(2.32,6.4,.5,.66,-.28,.28,.05),-.05);
  rail(2.3,6.4);

  P.on('barrel',[2.2,1.05,0],{late:.05});
  P.add('metal','steel',turned([[1.4,.3],[2.2,.3],[2.3,.22],[8.4,.2],[8.5,.17],[8.9,.17]],BORE));
  P.add('metal','gun',slab([[6.56,.84],[6.56,1.4],[6.98,2.5],[7.2,2.5],[7.42,1.4],[7.42,.84]],-.2,.2,{b:.05,holes:[[[6.84,1.5],[7.02,2.04],[7.14,2.04],[7.2,1.5]]]}),.06);
  P.add('metal','paint',turned([[8.64,.17],[8.64,.28],[8.74,.28],[8.74,.17]],BORE));
  P.on('brake',[3,1.05,0],{kit:'!silencer'});
  for(let i=0;i<4;i++) P.add('metal','gun',turned([[8.76+i*.24,.16],[8.76+i*.24,.32],[8.8+i*.24,.35],[8.87+i*.24,.35],[8.91+i*.24,.32],[8.91+i*.24,.16]],BORE),.08);
  P.add('metal','steel',turned([[8.74,.22],[9.66,.22],[9.7,.12]],BORE));
  P.add('flat','rubber',turned([[9.69,0],[9.69,.13]],BORE));
  P.on('bolt',[-1.7,.72,0],{late:.2,inside:true});
  P.add('metal','steel',turned([[-2.3,0],[-2.3,.22],[-.4,.22],[-.4,.3],[.6,.3],[.6,.24],[1,.24],[1,0]],1.02,{n:16}));
  P.add('metal','brass',coil([-2.1,1.02],[-.6,1.02],.27,9,.035),.05);

  P.on('lower');
  P.add('matte','gun',slab([[2.2,.6],[-2.7,.6],[-2.78,.2,.1],[-2.3,-.28,.12],[-1.35,-.32],[-1.2,-1.08,.15],[.42,-1.2,.1],[.6,-1.05],[2.12,-.95],[2.24,-.2]],-.4,.4,{b:.08,holes:[[[-1.02,-.36,.1],[-.94,-.86,.15],[.3,-.96,.15],[.42,-.36,.1]]]}));
  both(s=>{
    P.add('matte','gun',slab([[.68,-.86],[.62,.34],[.78,.46],[2.08,.46],[2.1,-.78]],.38*s,.46*s,{b:.03}),.07);
    for(let i=0;i<4;i++) P.add('matte','rubber',slab(lean(.9+i*.26,-.66,.2,.1,0),.45*s,.475*s,{b:0}),.05);
    P.add('coat','paint',slab([[-2.4,.46],[-2.5,.24],[-1.3,.24],[-1.16,.46]],.39*s,.43*s,{b:.012}));
    P.add('knurl','steel',disc(-1.8,.03,.12,.38*s,.5*s));
    P.add('metal','steel',slab([[-1.86,.1],[-1.4,.16],[-1.38,.05],[-1.8,-.03]],.46*s,.52*s,{b:.01}));
    P.add('knurl','paint',disc(.32,.02,.13,.38*s,.5*s));
  });
  both(s=>{
    P.on('screws'+(s>0?'R':'L'),[0,0,1.9*s]);
    for(const [x,y] of [[-.8,.26],[-.1,.26],[1.9,.52]]) screw(P,x,y,.075,.4,.48,s);
  });
  P.on('grip',[-.5,-1.1,0],{late:.2});
  P.add('honey','rubber',loft([[[-1.3,-.24],[-2.5,-.12],.35],[[-1.62,-.72],[-2.52,-.56],.33],[[-1.62,-1.14],[-2.64,-1.02],.38],[[-1.84,-1.6],[-2.82,-1.48],.37],[[-1.9,-2.2],[-3.02,-2.06],.38],[[-1.98,-2.64],[-3.14,-2.5],.35]]),.1);
  P.add('coat','paint',slab([[-1.92,-2.58],[-3.14,-2.44],[-3.18,-2.62,.05],[-1.98,-2.78,.05]],-.36,.36,{b:.05}));
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('coat','paint',slab([[-.5,-.2],[-.16,-.2],[-.18,-.44,.08],[.02,-.76,.05],[-.08,-.84,.05],[-.32,-.6,.1]],-.11,.11));

  // Curved magazine with a window on its rounds.
  P.on('mag',[.5,-1.9,0],{late:.35});
  const bow=(y,w)=>1.38+w+.055*(y+.4)**2;
  const ys=[-.4,-1,-1.6,-2.2,-2.8,-3.35];
  const strip=(a,b,list)=>[...list.map(y=>[bow(y,a),y]),...list.toReversed().map(y=>[bow(y,b),y])];
  P.add('matte','gun',slab(strip(-.58,.58,ys),-.3,.3,{b:.06,holes:[strip(-.16,.02,[-1.45,-2,-2.55,-2.95])]}),.03);
  both(s=>{ for(const w of [-.46,.2]) P.add('matte','gun',slab(strip(w,w+.17,[-1.15,-1.6,-2.2,-2.8,-3.1]),.28*s,.35*s,{b:.02}),.1); });
  for(let i=0;i<5;i++) round(P,bow(-1.55-i*.3,-.06),-1.55-i*.3,0,.85);
  P.add('coat','paint',slab([[bow(-3.32,-.66),-3.3],[bow(-3.32,.66),-3.3],[bow(-3.32,.72),-3.58],[bow(-3.32,-.6),-3.58]],-.38,.38,{b:.05}));
  P.on('rounds',[2.4,-1.2,0],{late:.4,inside:true});
  for(let i=0;i<4;i++) round(P,1.9+i*.06,-.8-i*.36);

  P.on('stock',[-1.3,0,0],{late:.1});
  P.add('metal','gun',turned([[-5.1,0],[-5.1,.26],[-2.9,.26],[-2.9,.36],[-2.68,.36],[-2.68,0]],.88),.06);
  P.add('matte','gun',slab([[-3.5,1.28,.08],[-6.2,1.36,.1],[-6.34,1.2],[-6.34,-1.25,.1],[-5.9,-1.25,.1],[-4.7,.2,.2],[-3.5,.42,.1]],-.36,.36,{b:.08,holes:[[[-4.95,.36,.1],[-5.95,-.72,.1],[-5.95,.36,.1]]]}),.04);
  both(s=>{
    P.add('coat','paint',slab([[-3.8,1.1],[-6.05,1.16],[-6.05,.7],[-3.8,.7]],.34*s,.42*s,{b:.02,holes:[0,1,2,3].map(i=>lean(-5.8+i*.22,.8,1.04,.09,.08))}));
    screw(P,-4.05,.9,.08,.41,.46,s);
  });
  P.add('matte','rubber',across([[-.3,1.24],[-.44,1.36],[-.26,1.56],[.26,1.56],[.44,1.36],[.3,1.24]],-5.9,-3.75,{b:.05}),.08);
  P.add('coat','paint',box(-5.75,-3.95,1.55,1.6,-.09,.09,.02),.05);
  both(s=>{ for(let i=0;i<6;i++) P.add('flat','rubber',box(-5.6+i*.3,-5.5+i*.3,1.5,1.575,.14*s,.25*s,0),.02); });
  for(let i=0;i<8;i++) P.add('matte','rubber',box(-6.56,-6.32,-1.2+i*.32,-.94+i*.32,-.34,.34,.05),.06);

  P.on('irons',[-.3,1.75,0],{late:.3,rides:'upper',kit:'!sight'});
  // The carrying handle, with the rear sight in its back end.
  P.add('matte','gun',slab([[-2.5,1.8],[-2.5,2.72,.1],[-2.2,2.9,.1],[-1.7,2.9],[-1.5,2.74],[1.3,2.6,.15],[1.9,1.8]],-.19,.19,{b:.06,holes:[[[-1.86,1.98],[-1.86,2.42,.1],[1.04,2.32,.1],[1.34,1.98]]]}),.1);
  P.add('knurl','steel',disc(-2.08,2.66,.13,-.28,.28,{b:.03}));
  P.on('front',P.groups.barrel.apart,{late:.05,rides:'barrel'});
  P.add('flat','red',box(7.05,7.13,2.48,2.72,-.035,.035,0),.55);

  // Scope with its two turrets.
  P.on('sight',[-.3,3,0],{late:.1,kit:'sight',rides:'upper'});
  const y=2.62, t=(kind,ramp,list,bias)=>P.add(kind,ramp,turned(list,y),bias);
  t('matte','gun',[[-2.5,.34],[-2.5,.42],[-2.42,.46],[-1.75,.46],[-1.45,.3],[.95,.3],[1.45,.52],[2.3,.56],[2.4,.52],[2.4,.44],[2.2,.43]],.06);
  t('knurl','rubber',[[-2.3,.45],[-2.28,.5],[-1.9,.5],[-1.88,.45]],.1);
  t('coat','paint',[[1.98,.54],[1.98,.585],[2.16,.585],[2.16,.54]]);
  t('lens','sky',[[-2.44,0],[-2.44,.2],[-2.46,.35]]);
  t('lens','sky',[[2.26,0],[2.24,.26],[2.2,.44]]);
  P.add('matte','gun',box(-.5,.2,y-.36,y+.36,-.36,.36,.06),.1);
  P.add('knurl','steel',slab(ring(-.15,0,.2,14),0,.26,{b:.03}).map(([a,b,c])=>[a,y+.34+c,-b]));
  P.add('knurl','steel',disc(-.15,y,.2,.34,.56,{b:.03}));
  for(const x of [-1.15,.55]) {
    P.add('metal','gun',across([[-.34,1.84],[-.38,2.2],[-.38,2.8],[-.2,3],[.2,3],[.38,2.8],[.38,2.2],[.34,1.84]],x,x+.32),.12);
    both(s=>screw(P,x+.16,2.05,.08,.35,.43,s,'paint'));
  }

  lamp(P,2.5,.55,[1.9,-.25,0]);
  silencer(P,8.9,[3.2,1.05,0]);
  return Object.assign(P,{muzzle:9.7,canMuzzle:12.7,rear:-2.95,lamp:[6.3,-.09,0],port:[.6,1.1,.5]});
}

const AXIS=.62; // centre of the cylinder
function revolver(short) {
  const P=new Model(), end=short?3.56:6;
  P.on('frame');
  // One piece of steel with a window for the cylinder; in front of it the crane slopes up to the barrel.
  P.add('metal','paint',slab([[2.1,1.6],[-1.05,1.62,.1],[-1.5,1.4,.15],[-1.66,.92,.1],[-1.8,.6,.12],[-2.12,.36,.1],[-2,.08,.12],[-1.72,-.3,.15],[-1.3,-.46,.1],[1.36,-.46,.2],[1.8,-.16,.25],[2.1,.2]],-.33,.33,{b:.1,holes:[[[-.88,-.22],[-.88,1.4,.06],[1.08,1.4,.06],[1.08,-.22]]]}),.02);
  P.add('metal','paint',turned([[-1.42,.2],[-1.3,.46],[-1.06,.7],[-.94,.75],[-.9,.72],[-.9,0]],AXIS,{n:32}),.02); // the recoil shields
  P.add('metal','paint',slab([[-1.36,-.34],[-1.2,-.98,.28],[-.7,-1.34,.28],[.3,-1.34,.4],[.98,-.94,.3],[1.14,-.34]],-.15,.15,{b:.04,holes:[[[-1.06,-.44],[-.92,-.86,.2],[-.56,-1.12,.2],[.2,-1.12,.3],[.72,-.8,.2],[.86,-.44]]]}));
  both(s=>{
    P.add('metal','steel',slab([[-1.62,.52],[-1.5,.72,.05],[-1.2,.66,.05],[-1.22,.42,.05],[-1.5,.36,.05]],.36*s,.56*s,{b:.03}));
    P.add('metal','rubber',slab([[1.2,-.08],[1.26,.12],[1.9,.34],[1.96,.26],[1.5,-.02]],.3*s,.345*s,{b:0}),.1);
  });
  P.add('metal','steel',box(-.93,-.86,-.1,1.36,-.3,.3,0),-.12);
  P.add('matte','rubber',box(-1,2,1.6,1.65,-.15,.15,.01),.05);
  for(let i=0;i<10;i++) P.add('matte','rubber',box(-.32+i*.22,-.22+i*.22,1.63,1.68,-.15,.15,.01),.08);
  P.on('irons',[0,.75,0],{kit:'!sight',late:.2});
  P.add('matte','rubber',slab([[-1.24,1.6],[-1.18,1.8],[-.36,1.7],[-.3,1.6]],-.24,.24));
  both(s=>{
    P.add('matte','rubber',box(-1.24,-.96,1.74,1.98,.08*s,.3*s),.06);
    P.add('flat','red',turned([[-1.255,0],[-1.255,.04]],1.87,{z:.19*s,n:8}),.6);
  });

  // A round barrel, below it the shroud of the ejector rod, between them a waist.
  P.on('barrel',[2,0,0],{late:.2});
  const nose=end-.16;
  P.add('metal','paint',turned(short?[[2.02,.36],[2.2,.36],[2.3,.29],[nose-.1,.28],[nose,.24],[nose,.16]]:[[2.02,.38],[2.3,.4],[nose-.14,.36],[nose,.3],[nose,.18]],BORE,{n:28}),.05);
  if(!short) P.more('metal','paint',box(2.04,nose-.12,.5,1.1,-.25,.25,.06),-.03);
  P.add('metal',short?'steel':'paint',turned(short?[[2.04,.1],[2.7,.1],[2.7,.15],[2.94,.15],[2.94,0]]:[[2.04,.26],[nose-.3,.26],[nose-.12,.2],[nose-.06,.08],[nose-.06,0]],.44,{n:22}),.02);
  P.add('metal','steel',turned([[nose-.02,short?.24:.3],[end-.04,short?.24:.3],[end,short?.2:.25],[end,.15],[end-.1,.14]],BORE));
  P.add('flat','rubber',turned([[end-.06,0],[end-.06,.14]],BORE));
  if(!short) both(s=>P.add('metal','rubber',slab([[2.4,.38,.04],[2.4,.52,.04],[nose-.6,.52,.04],[nose-.5,.38,.04]],.2*s,.265*s,{b:0}),.02));
  if(short) {
    P.add('metal','paint',slab([[2.1,1.3],[2.1,1.5],[2.6,1.48],[3.06,1.76],[3.2,1.76],[3.26,1.3]],-.09,.09,{b:.02}),.03);
    P.add('flat','red',slab([[2.68,1.55],[3.02,1.74],[3.06,1.64],[2.84,1.5]],-.1,.1,{b:0}),.45);
  } else {
    both(s=>letters(P,'PITON',3.75,1.12,.388,.066,s));
    P.add('metal','paint',slab([[2.04,1.4],[2.04,1.7],[5.7,1.7],[5.8,1.4]],-.15,.15,{b:.03,holes:[0,1,2,3].map(i=>[[2.4+i*.78,1.47,.04],[2.4+i*.78,1.6,.04],[2.96+i*.78,1.6,.04],[2.96+i*.78,1.47,.04]])}),.03);
    for(let i=0;i<14;i++) P.add('matte','rubber',box(2.14+i*.22,2.25+i*.22,1.69,1.73,-.12,.12,0),.08);
    P.add('matte','rubber',slab([[4.95,1.7],[5.48,2.02],[5.62,2.02],[5.68,1.7]],-.09,.09),.04);
    P.add('flat','red',slab([[5.06,1.76],[5.44,2],[5.48,1.9],[5.24,1.74]],-.1,.1,{b:0}),.45);
  }

  P.on('cylinder',[.1,2.5,0],{late:.1});
  const R=.78, holes=Array.from({length:6},(_,i)=>ring(.48*Math.sin(i*Math.PI/3),AXIS+.48*Math.cos(i*Math.PI/3),.15,10));
  const flutes=Array.from({length:48},(_,i)=>{
    const a=i/48*Math.PI*2, k=Math.max(0,Math.cos(6*a+Math.PI)-.25);
    return [(R-.17*k)*Math.sin(a),AXIS+(R-.17*k)*Math.cos(a)];
  });
  P.add('metal','steel',across(ring(0,AXIS,R,36),-.78,-.2,{b:.05}),-.08);
  P.add('metal','steel',across(flutes,-.2,1.02,{b:.04,holes}),-.08);
  P.add('metal','paint',turned([[-.62,R-.02],[-.62,R+.015],[-.5,R+.015],[-.5,R-.02]],AXIS,{n:36}));
  for(let i=0;i<6;i++) {
    const a=(i+.5)*Math.PI/3;
    P.add('flat','rubber',move(turned([[-.4,0],[-.4,.06]],0,{n:8}),0,AXIS+(R+.004)*Math.cos(a),(R+.004)*Math.sin(a)));
  }
  P.add('metal','steel',turned([[1.02,.14],[1.12,.12],[1.12,0]],AXIS,{n:12}));
  P.on('rounds',[-1.7,2.5,0],{late:.35,rides:'cylinder'});
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3, y=AXIS+.48*Math.cos(a), z=.48*Math.sin(a);
    P.add('metal','brass',move(turned([[-.85,0],[-.85,.19],[-.79,.19],[-.77,.14],[.3,.14]],y,{z,n:14}),0),.08);
    P.add('metal','paint',turned([[.3,.13],[.46,.1],[.56,0]],y,{z,n:12}));
    P.add('metal','steel',turned([[-.862,0],[-.862,.07]],y,{z,n:10}),.1);
  }

  P.on('grip',[-1,-1.1,0],{late:.1});
  P.add(short?'matte':'wood',short?'bone':'wood',loft(short?
    [[[-1.2,-.4],[-1.98,.2],.3],[[-1.36,-.8],[-2.1,-.3],.34],[[-1.52,-1.2],[-2.26,-.9],.38],[[-1.44,-1.6],[-2.44,-1.45],.4],[[-1.5,-2.05],[-2.56,-1.9],.4],[[-1.66,-2.34],[-2.5,-2.2],.32]]:
    [[[-1.2,-.4],[-1.98,.24],.3],[[-1.36,-.8],[-2.14,-.2],.34],[[-1.44,-1.25],[-2.34,-.95],.37],[[-1.42,-1.8],[-2.66,-1.6],.42],[[-1.5,-2.4],[-2.98,-2.15],.45],[[-1.6,-2.9],[-3.2,-2.62],.44],[[-1.72,-3.12],[-3.16,-2.86],.38]],{e:.86}),.04);
  both(s=>{
    P.add('metal','brass',disc(-1.8,-.62,.13,.3*s,.4*s,{n:18}));
    screw(P,short?-2:-2.16,short?-1.7:-2.1,.08,.36,.46,s);
  });
  both(s=>{
    P.on('screws'+(s>0?'R':'L'),[0,0,1.8*s]);
    for(const [x,y] of [[-1.14,-.14],[1.44,.02],[-1.3,1.3]]) screw(P,x,y,.07,.3,.37,s);
  });
  P.on('hammer',[-1,.75,0],{late:.3});
  P.add('metal','steel',slab([[-1.42,.76],[-1.46,1.42],[-1.6,1.62],[-2.02,1.86,.05],[-2.2,1.76,.05],[-1.94,1.5,.1],[-1.86,1.1],[-1.9,.76]],-.13,.13));
  P.add('metal','steel',slab([[-1.72,1.68],[-2.02,1.88,.04],[-2.22,1.77,.04],[-2.08,1.62],[-1.8,1.56]],-.22,.22,{b:.04}),.05);
  for(let i=0;i<3;i++) P.add('metal','rubber',box(-2.13+i*.12,-2.08+i*.12,1.8-i*.055,1.9-i*.055,-.19,.19,0),.05);
  P.on('trigger',[.1,-1.15,0],{late:.2});
  P.add('metal','steel',slab([[-.42,-.36],[-.06,-.36],[-.1,-.62,.1],[.1,-.94,.05],[0,-1,.05],[-.26,-.76,.1]],-.11,.11));

  reflex(P,.35,1.66,[2.7,1.3,0]);
  const light=short?.2:2;
  lamp(P,light,.3,[2.2,-1,0]);
  silencer(P,end,[2.9,0,0]);
  return Object.assign(P,{muzzle:end,rear:-1.7,lamp:[light+3.8,-.34,0],port:null});
}

// What the bought guns have in common. Picatinny rail from a to b on the height y.
function rail(P,a,b,y=1.68) {
  P.add('matte','gun',box(a,b,y,y+.1,-.17,.17));
  for(let x=a+.04;x<b-.16;x+=.3) P.add('matte','gun',across([[-.24,y+.12],[-.2,y+.2],[.2,y+.2],[.24,y+.12],[.18,y+.06],[-.18,y+.06]],x,x+.17,{b:.012}),.06);
}
function irons(P,y,back,front,rides) {
  P.on('irons',P.groups[rides].apart,{late:.3,rides,kit:'!sight'});
  P.add('matte','rubber',box(back,back+.5,y,y+.14,-.26,.26,.02));
  both(s=>{
    P.add('matte','rubber',box(back+.04,back+.4,y+.12,y+.42,.1*s,.27*s),.06);
    P.add('flat','red',turned([[back+.01,0],[back+.02,.045]],y+.3,{z:.185*s,n:8}),.6);
  });
  P.on('front',P.groups[rides].apart,{late:.3,rides});
  P.add('matte','rubber',slab([[front,y],[front+.12,y+.36],[front+.26,y+.36],[front+.44,y]],-.07,.07),.06);
  P.add('flat','red',box(front+.08,front+.14,y+.16,y+.33,-.04,.04,0),.55);
}
function grip(P,x,y,apart) {
  P.on('grip',apart,{late:.2});
  P.add('honey','rubber',move(loft([[[.52,.04],[-.6,.1],.34],[[.24,-.45],[-.66,-.34],.33],[[.16,-.92],[-.78,-.82],.38],[[-.04,-1.35],[-.96,-1.28],.37],[[-.1,-1.95],[-1.16,-1.85],.38],[[-.2,-2.36],[-1.3,-2.24],.35]]),x,y),.1);
  P.add('coat','paint',move(slab([[-.14,-2.3],[-1.3,-2.18],[-1.34,-2.36,.05],[-.2,-2.5,.05]],-.36,.36,{b:.05}),x,y));
  P.on('trigger',[apart[0]+.6,apart[1],0],{late:.15});
  P.add('coat','paint',move(slab([[1.36,.04],[1.7,.04],[1.68,-.2,.08],[1.88,-.52,.05],[1.78,-.6,.05],[1.54,-.36,.1]],-.11,.11),x,y));
}
// A shoulder stock of wood. The list goes from the receiver to the butt: [x of the top,its height,height of the belly,half width].
const butt=(P,list)=>P.add('wood','wood',loft(list.map(([x,top,low,w])=>[[x,top],[x+(top-low)*.06,low],w]),{e:.82}),.04);
// The bow that guards the trigger, below a frame whose underside lies on y.
const guard=(P,x,y)=>P.add('matte','gun',slab([[x+.5,y+.05],[x+.6,y-.72,.16],[x+2.2,y-.78,.16],[x+2.4,y+.05]],-.2,.2,{b:.05,holes:[[[x+.72,y-.1],[x+.78,y-.56,.1],[x+2.06,y-.62,.1],[x+2.2,y-.1]]]}),.04);

function smg() {
  const P=new Model();
  // A pressed housing with a round back, a rib along each side, and the cocking tube above the barrel.
  P.on('upper',[-.3,1.75,0],{late:.3});
  const hull=k=>[[-.34,.5],[-.44,.76],[-.44,1.14],[-.32,1.44],[-.14,1.6],[.14,1.6],[.32,1.44],[.44,1.14],[.44,.76],[.34,.5]].map(([z,y])=>[z*k,1.05+(y-1.05)*k]);
  P.add('coat','paint',across(hull(1),-2.5,2.1,{b:.05}),-.02);
  P.add('matte','gun',across(hull(1.07),-2.72,-2.42,{b:.05}),.05);
  P.add('coat','paint',across(hull(1.05),1.86,2.14,{b:.03}),.06);
  both(s=>{
    P.add('coat','paint',slab([[-2.3,1.2,.05],[-2.3,1.32,.05],[.14,1.32,.05],[.14,1.2,.05]],.36*s,.45*s,{b:.02}),.08);
    letters(P,'EMPI',-1.3,.95,.44,.085,s);
    for(const x of [-.6,.1]) P.add('metal','steel',disc(x,.66,.05,.42*s,.46*s,{n:10,b:0}),.05);
  });
  P.add('metal','steel',slab([[.36,.9],[.36,1.26],[1.5,1.26],[1.5,.9]],.4,.45,{b:.015}),-.1);
  P.add('metal','steel',box(.44,1.1,1.02,1.16,.44,.47,0),.1);
  P.on('mount',[-.3,1.75,0],{late:.3,rides:'upper',kit:'sight'});
  rail(P,-1.1,1.3,1.6);
  P.on('barrel',[2,1.05,0],{late:.05});
  P.add('metal','steel',turned([[1.4,.2],[4.86,.2],[4.9,.12]],BORE));
  P.add('flat','rubber',turned([[4.89,0],[4.89,.125]],BORE));
  P.add('metal','gun',turned([[1.9,.19],[4.3,.19],[4.36,.14],[4.36,0]],1.62,{n:18}),.05);
  P.add('metal','gun',slab([[3.98,.86],[3.98,1.72],[4.34,1.72],[4.34,.86]],-.24,.24,{b:.07}),.06);
  P.on('handle',[1.2,1.6,-1],{late:.4});
  P.add('metal','steel',box(3.3,3.5,1.62,1.76,-.62,-.1,.03),.05);
  P.add('coat','paint',disc(3.4,1.69,.15,-.84,-.56,{b:.05}));
  P.on('brake',[2.8,1.05,0],{kit:'!silencer'});
  P.add('metal','gun',turned([[4.36,.19],[4.36,.27],[4.96,.27],[5.06,.22],[5.06,.15]],BORE),.06);
  P.add('metal','paint',turned([[4.5,.26],[4.5,.3],[4.64,.3],[4.64,.26]],BORE));
  P.on('guard',[1.6,-.9,0],{late:.15});
  P.add('matte','gun',loft([[[2.12,1.5],[2.12,.36],.42],[[2.5,1.5],[2.5,.2],.47],[[3.2,1.46],[3.2,.24],.46],[[3.7,1.42],[3.7,.42],.42],[[3.98,1.38],[3.98,.6],.34]],{e:.66}),.05);
  both(s=>{ for(let i=0;i<4;i++) P.add('flat','rubber',slab([[2.42,.52+i*.2,.03],[2.42,.6+i*.2,.03],[3.62,.6+i*.2,.03],[3.62,.52+i*.2,.03]],.4*s,.475*s,{b:0}),.02); });

  P.on('lower');
  P.add('matte','gun',slab([[.98,.54],[-2.5,.54],[-2.66,.3,.1],[-2.4,-.02,.15],[.9,-.1],[.98,.1]],-.39,.39,{b:.09}));
  P.add('coat','paint',slab([[.94,.56],[1.02,-.36,.05],[1.98,-.46,.05],[2.1,.56]],-.41,.41,{b:.06}),-.02);
  guard(P,-1.5,-.02);
  both(s=>{
    P.add('metal','steel',disc(-1.2,.24,.13,.37*s,.45*s));
    P.add('metal','steel',slab([[-1.24,.18],[-1.2,.31],[-.74,.27],[-.74,.19]],.42*s,.49*s,{b:.02}),.08);
    [['steel',-.56,.36],['red',-.5,.22],['red',-.58,.09]].forEach(([ramp,x,y])=>P.add('flat',ramp,box(x,x+.12,y-.04,y+.04,.38*s,.4*s,0),.5));
    for(const x of [-2.2,.5]) screw(P,x,.26,.07,.38,.44,s);
  });
  grip(P,-1.6,.02,[-.5,-1.1,0]);
  // The banana magazine.
  P.on('mag',[.5,-1.9,0],{late:.35});
  const bow=(y,w)=>1.48+w+.07*(y+.3)**2, ys=[-.2,-.8,-1.4,-2,-2.6,-3.1];
  const strip=(a,b,list)=>[...list.map(y=>[bow(y,a),y-a*.1*(-.2-y)]),...list.toReversed().map(y=>[bow(y,b),y-b*.1*(-.2-y)])];
  P.add('metal','gun',slab(strip(-.4,.4,ys),-.25,.25,{b:.05}),.06);
  both(s=>{ for(const w of [-.26,.06]) P.add('metal','gun',slab(strip(w,w+.18,[-.6,-1.2,-1.8,-2.4,-2.9]),.23*s,.29*s,{b:.02}),.12); });
  P.add('coat','paint',slab([[bow(-3.1,-.44),-3.02],[bow(-3.1,.44),-3.16],[bow(-3.3,.46),-3.36],[bow(-3.3,-.46),-3.22]],-.31,.31,{b:.04}));
  P.on('stock',[-1.3,0,0],{late:.1});
  both(s=>P.add('metal','steel',slab([[-2.4,.86],[-4.7,.86,.1],[-4.86,.76],[-4.86,.64],[-2.4,.7]],.2*s,.34*s,{b:.03})));
  P.add('matte','gun',slab([[-4.6,1.16,.12],[-4.96,1.3,.1],[-5.08,1.1,.1],[-4.98,.2],[-5.1,-.8,.1],[-4.86,-.9,.1],[-4.66,-.2,.2]],-.34,.34,{b:.08}),.06);
  // A drum with notches at the back, a ring with a post in front.
  P.on('irons',P.groups.upper.apart,{late:.3,rides:'upper',kit:'!sight'});
  P.add('matte','gun',box(-2.3,-1.7,1.56,1.72,-.2,.2,.03),.05);
  P.add('knurl','steel',slab(ring(-2,0,.24,18),0,.24,{b:.03}).map(([x,y,z])=>[x,1.7+z,-y]),-.1);
  P.add('flat','red',turned([[-2.25,0],[-2.25,.045]],1.84,{n:8}),.6);
  P.on('front',P.groups.barrel.apart,{late:.05,rides:'barrel'});
  P.add('metal','gun',turned([[4.04,.24],[4.04,.31],[4.28,.31],[4.28,.24],[4.04,.24]],1.96,{n:20}),.08);
  P.add('flat','red',box(4.1,4.16,1.7,1.98,-.035,.035,0),.55);
  reflex(P,.1,1.79,[-.3,3.2,0],'upper');
  lamp(P,.7,.4,[1.4,-.6,0]);
  silencer(P,4.9,[2.7,1.05,0]);
  return Object.assign(P,{muzzle:5.06,canMuzzle:8.7,rear:-2.5,lamp:[4.5,-.24,0],port:[.9,1.1,.5]});
}

function shotgun() {
  const P=new Model();
  // A receiver milled from one block: flat sides, round back.
  P.on('upper',[-.3,1.3,0],{late:.3});
  P.add('metal','paint',slab([[2.1,1.56],[-1.5,1.56,.3],[-2.2,1.3,.3],[-2.5,.8,.2],[-2.46,.06],[2.1,.06]],-.42,.42,{b:.15}),.03);
  P.add('metal','steel',slab([[-.5,.86,.05],[-.5,1.28,.05],[1.36,1.28,.05],[1.36,.86,.05]],.38,.435,{b:.01}),-.14);
  P.add('metal','steel',slab([[-.36,.96],[-.36,1.18],[.7,1.18],[.7,.96]],.42,.455,{b:.01}),.04);
  both(s=>{
    P.add('metal','paint',slab([[-2.1,.36],[-2.1,.42],[1.9,.42],[1.9,.36]],.41*s,.44*s,{b:0}),-.16);
    for(const x of [-1.6,-.5]) P.add('metal','steel',disc(x,.22,.07,.4*s,.45*s,{n:12}),.05);
  });
  letters(P,'REMI',-1.28,.94,.42,.085,1); // on the left the shells are in the way
  for(let i=0;i<9;i++) P.add('matte','rubber',box(-1.2+i*.36,-1.02+i*.36,1.55,1.6,-.13,.13,.01),.07);
  P.on('barrel',[2.2,1.3,0],{late:.05});
  P.add('metal','steel',turned([[2,.42],[2.3,.42],[2.44,.32],[7.76,.29],[7.8,.25],[7.8,.2]],BORE,{n:26}));
  P.add('flat','rubber',turned([[7.78,0],[7.78,.21]],BORE));
  // The ventilated rib with its bead.
  P.add('metal','gun',slab([[2.1,1.34],[2.1,1.56],[7.7,1.56],[7.7,1.34]],-.1,.1,{b:.015,holes:Array.from({length:7},(_,i)=>[[2.5+i*.74,1.41],[2.5+i*.74,1.5],[3.06+i*.74,1.5],[3.06+i*.74,1.41]])}),.05);
  P.add('metal','steel',turned([[2,.27],[6.5,.27],[6.5,0]],.44));
  P.add('knurl','paint',turned([[6.4,.27],[6.4,.33],[6.74,.33],[6.84,.26],[6.9,.12],[6.9,0]],.44));
  P.add('metal','gun',across([[-.3,.4],[-.36,1.1],[-.24,1.4],[.24,1.4],[.36,1.1],[.3,.4],[.14,.14],[-.14,.14]],6.08,6.32,{b:.04}),.08);
  P.on('brake',[3,1.3,0],{kit:'!silencer'});
  P.add('metal','paint',turned([[7.44,.28],[7.44,.35],[7.76,.35],[7.86,.31],[7.86,.21]],BORE),.03);
  P.on('slide',[1.2,-1.3,0],{late:.2}); // the pump
  P.add('metal','steel',box(1.9,3.1,.36,.52,-.36,.36,.02));
  P.add('wood','wood',loft([[[2.86,.9],[2.86,0],.38],[[3.05,.9],[3.05,-.26],.5],[[4,.9],[4,-.3],.52],[[5.1,.9],[5.1,-.26],.5],[[5.34,.9],[5.34,0],.4]],{e:.8}),.05);
  for(let i=0;i<8;i++) P.add('flat','wood',loft([[[3.2+i*.24,.9],[3.2+i*.24,-.31],.535],[[3.27+i*.24,.9],[3.27+i*.24,-.31],.535]],{e:.8,steps:1}),.04);
  P.on('lower');
  P.add('matte','gun',slab([[1.4,.12],[-2.4,.12],[-2.3,-.16,.1],[1.2,-.2,.1]],-.34,.34,{b:.06}));
  guard(P,-1.7,-.12);
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('metal','brass',move(slab([[1.36,.04],[1.7,.04],[1.68,-.2,.08],[1.88,-.52,.05],[1.78,-.6,.05],[1.54,-.36,.1]],-.11,.11),-1.8,-.12));
  P.on('stock',[-1.5,-.2,0],{late:.1});
  butt(P,[[-2.3,1.12,.04,.36],[-2.75,.84,-.22,.3],[-3.2,.66,-.66,.28],[-3.6,.66,-.78,.29],[-4.1,.66,-.62,.32],[-5,.6,-.86,.36],[-6.1,.5,-1.3,.37]]);
  P.add('matte','rubber',loft([[[-6.06,.54],[-5.95,-1.34],.39],[[-6.4,.5],[-6.32,-1.38],.37]],{e:.75,steps:1}),.08);
  both(s=>{ for(let i=0;i<4;i++) P.add('flat','wood',slab(lean(-3.7+i*.13,-.4,.14,.05,.14),.26*s,.325*s,{b:0}),.02); });
  // Spare shells on the left cheek.
  P.on('rounds',[0,0,-1.6],{late:.1});
  for(let i=0;i<4;i++) {
    const t=(ramp,a,b,r)=>P.add('metal',ramp,turned([[a,0],[a,r],[b,r],[b,0]],0,{n:12}).map(([x,y,z])=>[-1.4+i*.44+y,x,-.6+z]),.05);
    t('brass',.3,.52,.17); t('red',.52,1.22,.155);
  }
  irons(P,1.5,-1.9,7.2,'upper');
  Object.assign(P.groups.front,{rides:'barrel',apart:P.groups.barrel.apart,late:.05});
  reflex(P,-.4,1.58,[-.3,3,0],'upper');
  lamp(P,2.6,.3,[2.4,-1.2,0]);
  silencer(P,7.5,[3.4,1.3,0]);
  return Object.assign(P,{muzzle:7.86,canMuzzle:11.3,rear:-2.5,lamp:[6.4,-.34,0],port:[.35,1.1,.5]});
}

function glass(P,name,o,a,b,bell) {
  const y=2.5;
  P.on(name,[-.3,3,0],o);
  const t=(kind,ramp,list,bias)=>P.add(kind,ramp,turned(list,y),bias);
  t('matte','gun',[[a,.32],[a,.42],[a+.08,.46],[a+.7,.46],[a+1,.28],[b-1.3,.28],[b-.8,bell],[b,bell+.04],[b,bell-.06]],.06);
  t('knurl','rubber',[[a+.18,.45],[a+.2,.5],[a+.56,.5],[a+.58,.45]],.1);
  t('lens','sky',[[a+.06,0],[a+.06,.2],[a+.02,.33]]);
  t('lens','sky',[[b-.12,0],[b-.14,.26],[b-.18,bell-.06]]);
  P.add('matte','gun',box(-.3,.4,y-.34,y+.34,-.34,.34,.06),.1);
  P.add('knurl','steel',disc(.05,y,.2,.32,.54,{b:.03}));
  for(const x of [-.9,.75]) P.add('metal','gun',across([[-.32,1.76],[-.36,2.1],[-.36,2.68],[-.2,2.86],[.2,2.86],[.36,2.68],[.36,2.1],[.32,1.76]],x,x+.3),.12);
  return t;
}

function sniper() {
  const P=new Model();
  P.on('upper',[-.3,1.6,0],{late:.3});
  P.add('metal','gun',across([[-.36,.7],[-.4,1.1],[-.3,1.42],[-.14,1.54],[.14,1.54],[.3,1.42],[.4,1.1],[.36,.7]],-2.5,2.5,{b:.05}),.08);
  P.add('metal','steel',slab([[-.4,.98],[-.4,1.32],[1.3,1.32],[1.3,.98]],.34,.405,{b:.01}),-.04);
  rail(P,-2.2,2.3,1.52);
  P.on('handle',[-1.6,1.6,0],{late:.4}); // the bolt
  P.add('metal','steel',turned([[-3.1,0],[-3.1,.2],[-2.9,.27],[-1.9,.27],[-1.9,0]],BORE));
  P.add('metal','steel',slab([[-2.4,1.02],[-2.36,1.2],[-2.1,1.1],[-2.16,.9]],.2,1),.05);
  P.add('knurl','paint',move(turned([[-.24,0],[-.24,.13],[-.1,.22],[.1,.22],[.24,.13],[.24,0]],1.02,{z:1.1,n:16}),-2.24));
  P.on('barrel',[2.2,1.2,0],{late:.05});
  P.add('metal','steel',turned([[2.4,.38],[3,.38],[3.6,.3],[9,.24],[9,0]],BORE));
  for(let i=0;i<6;i++) { const a=(i+.5)*Math.PI/3; P.add('metal','rubber',box(4.9,8.4,BORE+.265*Math.cos(a)-.03,BORE+.265*Math.cos(a)+.03,.265*Math.sin(a)-.03,.265*Math.sin(a)+.03,0),.02); }
  P.on('brake',[3,1.2,0],{kit:'!silencer'});
  P.add('metal','gun',slab([[8.9,.86],[8.9,1.34],[9.08,1.48],[9.8,1.48],[9.9,1.38],[9.9,.82],[9.8,.72],[9.08,.72]],-.34,.34,{b:.06,holes:[0,1].map(i=>lean(9.18+i*.34,.92,1.28,.16,0))}),.06);
  P.add('metal','paint',turned([[8.72,.22],[8.72,.33],[8.92,.33],[8.92,.22]],BORE));
  P.add('flat','rubber',turned([[9.91,0],[9.91,.16]],BORE));
  // The whole stock is one shell with a hole for the thumb, held by bolts.
  P.on('lower');
  P.add('coat','paint',slab([[4.9,.84,.06],[-2.5,.84,.06],[-2.8,.56,.2],[-3.5,.6,.3],[-3.85,1.02,.2],[-6.2,1.06,.1],[-6.3,.9],[-6.3,-1.34,.12],[-5.8,-1.34,.3],[-4.7,-.86,.6],[-3.95,-1,.3],[-3.62,-2.2,.3],[-2.46,-2.4,.3],[-2.2,-1.2,.5],[-1.7,-.2,.35],[2.3,-.2,.15],[2.8,.04,.3],[4.6,.2,.15],[4.9,.44,.1]],-.4,.4,{b:.09,holes:[[[-2.74,.24,.2],[-3.5,.28,.25],[-4.02,-.06,.25],[-3.8,-.56,.25],[-2.72,-.66,.35]]]}),-.02);
  both(s=>{
    for(const [x,y] of [[-5.9,.74],[-5.9,-.9],[-4.1,.7],[-2.9,-1.9],[-2.1,.04],[2.6,.4],[4.5,.52]]) screw(P,x,y,.085,.36,.43,s);
    P.add('coat','paint',slab([[2.9,.3,.05],[2.9,.44,.05],[4.2,.5,.05],[4.2,.38,.05]],.38*s,.42*s,{b:0}),-.24);
    P.add('coat','paint',slab([[2.9,.54,.05],[2.9,.68,.05],[4.2,.7,.05],[4.2,.6,.05]],.38*s,.42*s,{b:0}),-.24);
    for(let i=0;i<5;i++) P.add('flat','rubber',slab(lean(-3.36+i*.16,-1.7+i*.02,-1.16,.06,.18),.37*s,.41*s,{b:0}),.02);
    letters(P,'ARTIK',-.5,.34,.4,.079,s);
  });
  guard(P,-1.6,-.14);
  P.add('metal','gun',slab([[.94,-.1],[.96,-1.02],[2.06,-1.02],[2.1,-.1]],-.3,.3,{b:.05}),.06);
  P.add('coat','paint',box(.9,2.12,-1.18,-.98,-.34,.34,.04));
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('metal','steel',move(slab([[1.36,.04],[1.7,.04],[1.68,-.2,.08],[1.88,-.52,.05],[1.78,-.6,.05],[1.54,-.36,.1]],-.11,.11),-1.7,-.14));
  P.on('stock',[-1.4,0,0],{late:.1});
  P.add('matte','gun',box(-6.44,-6.28,-1.34,1.02,-.37,.37,.03));
  P.add('matte','rubber',box(-6.7,-6.42,-1.38,1.08,-.39,.39,.07),.08);
  P.on('cheek',[-1,1.2,0],{late:.2});
  P.add('matte','gun',slab([[-3.9,1],[-3.98,1.3,.14],[-5.6,1.34,.14],[-5.7,1.02]],-.3,.3,{b:.1}),.04);
  P.on('bipod',[1.4,-1.5,0],{late:.2});
  P.add('metal','gun',box(4.3,4.76,-.02,.26,-.3,.3,.05),.05);
  both(s=>{
    P.add('metal','steel',slab([[4.5,.04],[4.5,.2],[6.9,.42],[6.9,.28]],.2*s,.34*s,{b:.03}));
    P.add('matte','rubber',box(6.8,7.12,.22,.48,.16*s,.38*s),.06);
  });
  // Every sniper rifle has glass: a short one at first, the long one is the accessory.
  glass(P,'scope',{late:.1,kit:'!sight',rides:'upper'},-2.3,3,.58);
  const t=glass(P,'sight',{late:.1,kit:'sight',rides:'upper'},-2.4,3.8,.62);
  t('coat','paint',[[3.3,.64],[3.3,.69],[3.56,.69],[3.56,.64]]);
  t('coat','paint',[[-1.2,.27],[-1.2,.31],[-1.04,.31],[-1.04,.27]]);
  lamp(P,1.2,.22,[1.9,-.6,0]);
  silencer(P,9,[3.2,1.2,0]);
  return Object.assign(P,{muzzle:9.9,canMuzzle:12.8,rear:-2.9,lamp:[5,-.42,0],port:[.4,1.15,.5]});
}

// A drum of six grenades that turns like the cylinder of the revolver.
function launcher() {
  const P=new Model();
  const C=.36, R=1.3, orbit=.74; // the upper chamber lies on the bore
  P.on('frame');
  P.add('metal','gun',slab([[1.7,1.7],[1.7,1.94],[-2.6,1.94,.1],[-3,1.64,.2],[-4.4,.5,.2],[-4.7,.1,.1],[-4.2,-.16],[-1.6,-.16],[-1.24,.1],[-1.24,1.72]],-.36,.36,{b:.08}),.06);
  P.add('metal','gun',across(ring(0,C,R-.36,32),-1.6,-1.24,{b:.08}),.05);
  P.add('metal','gun',across(ring(0,C,R-.36,32),1.3,1.64,{b:.08}),.05);
  both(s=>P.add('coat','paint',slab([[-2.7,1.5],[-1.8,1.5],[-1.8,.1],[-4.1,.1],[-4.06,.46]],.34*s,.41*s,{b:.025})));
  rail(P,-2.2,.2,1.92);
  both(s=>{ for(const [x,y] of [[-2,.34],[-3.7,.3],[-2.1,1.3]]) screw(P,x,y,.08,.4,.46,s); });
  guard(P,-4,-.1);
  P.on('cylinder',[0,3,0],{late:.15});
  const holes=Array.from({length:6},(_,i)=>ring(orbit*Math.sin(i*Math.PI/3),C+orbit*Math.cos(i*Math.PI/3),.28,14));
  P.add('metal','steel',across(ring(0,C,R,40),-1.2,-.76,{b:.05}),-.02);
  P.add('metal','steel',across(Array.from({length:60},(_,i)=>{ const a=i/60*Math.PI*2, r=R-.17*Math.max(0,Math.cos(6*a+Math.PI)-.2); return [r*Math.sin(a),C+r*Math.cos(a)]; }),-.76,1.26,{b:.04,holes}),-.06);
  P.add('metal','paint',turned([[-1.08,R-.01],[-1.08,R+.03],[-.86,R+.03],[-.86,R-.01]],C,{n:40}));
  P.add('metal','paint',turned([[.92,R-.04],[.92,R+.02],[1.1,R+.02],[1.1,R-.04]],C,{n:40}));
  P.on('rounds',[2.4,3,0],{late:.35,rides:'cylinder'});
  for(let i=0;i<6;i++) { const a=i*Math.PI/3, y=C+orbit*Math.cos(a), z=orbit*Math.sin(a);
    P.add('metal','brass',turned([[-.6,0],[-.6,.27],[.6,.27],[.6,0]],y,{z,n:12}));
    P.add('metal','paint',turned([[.6,.26],[.9,.23],[1.14,.12],[1.2,0]],y,{z,n:12}),.05); }
  P.on('barrel',[2,1.2,0],{late:.1});
  P.add('metal','steel',turned([[1.5,.62],[1.9,.62],[2,.52],[5.3,.52],[5.3,.38]],BORE,{n:28}));
  for(const x of [2.2,2.6,3]) P.add('metal','gun',turned([[x,.51],[x,.59],[x+.2,.59],[x+.2,.51]],BORE,{n:28}),.05);
  P.add('flat','rubber',turned([[5.28,0],[5.28,.39]],BORE));
  P.add('matte','gun',slab([[1.6,.1],[1.6,.7],[4.2,.7],[4.2,.42],[2.3,.1]],-.3,.3,{b:.08}));
  P.on('brake',[2.8,1.2,0],{kit:'!silencer'});
  P.add('metal','paint',turned([[4.7,.51],[4.7,.62],[4.8,.66],[5.4,.66],[5.5,.6],[5.5,.42]],BORE,{n:28}),.03);
  P.add('flat','rubber',turned([[5.46,0],[5.46,.43]],BORE));
  P.on('foregrip',[1.2,-1.4,0],{late:.2});
  P.add('honey','rubber',loft([[[4.16,.5],[3.2,.5],.32],[[4.02,0],[3.3,0],.3],[[4.12,-.5],[3.26,-.5],.36],[[4.1,-1.1],[3.26,-1.1],.36],[[4.04,-1.5],[3.3,-1.5],.32]]),.1);
  P.add('coat','paint',box(3.3,4.08,-1.66,-1.46,-.32,.32,.04));
  grip(P,-4.1,-.06,[-.6,-1.1,0]);
  P.on('stock',[-1.4,0,0],{late:.1});
  both(s=>P.add('metal','gun',slab([[-2.7,1.72],[-2.8,1.94],[-6.7,2.3],[-6.7,2.08]],.1*s,.26*s,{b:.03}),.08));
  P.add('matte','rubber',slab([[-6.5,2.44,.1],[-7,2.6,.1],[-7.16,2.4,.1],[-6.96,1.5],[-7.2,.3,.1],[-7,.16,.1],[-6.7,.3],[-6.5,1.5]],-.34,.34,{b:.08}),.08);
  P.add('coat','paint',box(-3.3,-2.6,1.7,2.02,-.32,.32,.05));
  irons(P,2.1,-2,-.4,'frame');
  reflex(P,-1,2.1,[0,1.4,0]);
  lamp(P,1.6,.02,[1.4,-.8,0]);
  silencer(P,5.3,[2.8,1.2,0]);
  return Object.assign(P,{muzzle:5.5,canMuzzle:9.1,rear:-3,lamp:[5.4,-.62,0],port:null});
}

// --- the second gun of each category
function heavyPistol() {
  const P=new Model();
  P.on('slide',[-.6,2.3,0],{late:.3});
  P.add('coat','paint',slab([[-2.95,.56],[-2.95,1.3],[-2.66,1.82],[.5,1.82],[.74,1.5],[.74,.96],[4.6,.96],[4.84,.72],[4.84,.56]],-.46,.46,{b:.12}),-.06);
  both(s=>{
    P.add('coat','paint',slab([[-2.8,.74],[-2.8,1.26],[-2.6,1.62],[.4,1.62],[.56,1.44],[.56,.86],[4.4,.86],[4.4,.74]],.44*s,.51*s,{b:.022,holes:[0,1,2,3,4].map(i=>lean(-2.66+i*.2,.84,1.52,.1,.1))}),.04);
    letters(P,'DUNE',-.5,1.2,.51,.075,s);
    P.add('metal','gun',box(-2.7,4.5,.6,.68,.45*s,.475*s,0),-.08);
  });
  for(let i=0;i<4;i++) P.add('metal','rubber',box(-2.99,-2.93,.72+i*.15,.79+i*.15,-.28,.28,.01),.04);
  for(let i=0;i<8;i++) P.add('matte','rubber',box(-2+i*.28,-1.86+i*.28,1.81,1.85,-.18,.18,.01),.06);
  // The barrel is a heavy block with a flat on each side and ribs on top.
  P.on('barrel',[1.3,1.7,0],{late:.15});
  P.add('coat','paint',across([[-.44,.5],[-.5,.9],[-.5,1.2],[-.2,1.84],[.2,1.84],[.5,1.2],[.5,.9],[.44,.5]],.76,4.9,{b:.08}).map(([x,y,z])=>[x>3?x-Math.max(0,y-1.3)*.35:x,y,z]),-.1);
  both(s=>P.add('metal','rubber',box(.9,4.7,1,1.04,.48*s,.51*s,0),.04));
  for(let i=0;i<12;i++) P.add('matte','rubber',box(1+i*.28,1.15+i*.28,1.82,1.89,-.2,.2,.01),.07);
  P.add('metal','steel',turned([[4.88,.3],[4.93,.3],[4.95,.26],[4.95,.18]],BORE));
  P.add('flat','rubber',turned([[4.94,0],[4.94,.19]],BORE));

  P.on('frame');
  P.add('metal','gun',slab([[4.2,.56],[-2.75,.56],[-3.2,.5,.05],[-3.42,.32,.06],[-2.88,.05,.2],[-2.9,-.4,.1],[-3.8,-3],[-1.6,-3.14],[-1.1,-1.1,.12],[1.2,-1.22,.16],[1.6,-.86,.16],[1.6,.02],[3.7,.1],[4.2,.36]],-.42,.42,{b:.09,holes:[[[-.85,-.15,.1],[-1,-.5,.1],[-.9,-.9,.16],[1.05,-1,.2],[1.35,-.72,.16],[1.35,-.18,.1]]]}),.06);
  both(s=>{
    P.add('coat','paint',slab([[-2.3,.44],[-2.4,.2],[-1.1,.2],[-.96,.44]],.4*s,.46*s,{b:.012}));
    P.add('metal','steel',slab([[-.8,.38],[-.72,.54],[.5,.54],[.56,.44],[.06,.4]],.41*s,.52*s,{b:.02}));
    for(const x of [1.8,3.7]) screw(P,x,.24,.08,.41,.47,s);
  });
  for(let i=0;i<6;i++) P.add('matte','gun',box(1.8+i*.3,1.96+i*.3,-.04,.06,-.3,.3,.02),.03);
  both(s=>{
    const e=s>0?'R':'L';
    P.on('plate'+e,[0,0,1.5*s],{late:.1});
    P.add('wood','wood',slab([[-1.32,-.5,.12],[-1.42,-1.1,.15],[-1.5,-1.5,.15],[-1.56,-2.1,.2],[-1.74,-2.94,.12],[-3.68,-2.8,.12],[-3.2,-1.7,.3],[-2.94,-.9,.25],[-2.7,-.34,.12]],.34*s,.56*s,{b:.13}));
    for(let i=0;i<5;i++) P.add('flat','wood',slab(lean(-2.86+i*.2,-2.5,-1.8,.06,.22),.54*s,.572*s,{b:0}),.02);
    P.add('metal','brass',disc(-2.2,-1.3,.17,.53*s,.6*s,{n:18}));
    P.on('screws'+e,[0,0,2.5*s]);
    for(const [x,y] of [[-1.95,-.72],[-2.62,-2.5]]) screw(P,x,y,.075,.53,.58,s,'paint');
  });
  P.on('trigger',[.25,-1.15,0],{late:.2});
  P.add('metal','brass',slab([[-.1,0],[.24,0],[.22,-.28,.1],[.44,-.68,.05],[.33,-.8,.05],[.08,-.54,.12],[-.08,-.2]],-.13,.13));
  P.on('cock',[-1,.6,0],{late:.3});
  P.add('metal','steel',slab([[-2.9,.6],[-2.94,1.1],[-3.2,1.44,.05],[-3.42,1.36,.05],[-3.2,1.02],[-3.16,.6]],-.14,.14));
  P.on('mag',[-.72,-2.35,0],{late:.4});
  P.add('metal','gun',slab([[-1.55,-.9],[-2.7,-.9],[-3.32,-3.05],[-2.05,-3.12]],-.31,.31,{b:.05}),.06);
  P.add('coat','paint',slab([[-1.6,-3.1],[-3.8,-2.96],[-3.88,-3.24,.05],[-1.62,-3.4,.05]],-.45,.45,{b:.06}));
  P.on('rounds',[-2.6,0,0],{late:.4,inside:true});
  for(let i=0;i<4;i++) round(P,-1.7-i*.12,-.95-i*.42,0,1.2);

  irons(P,1.8,-2.8,3.9,'slide');
  Object.assign(P.groups.front,{rides:'barrel',apart:P.groups.barrel.apart});
  reflex(P,2.2,1.86,[1.3,2.6,0],'barrel');
  lamp(P,.2,-.08,[1.1,-1,0]);
  silencer(P,5,[2.3,1.7,0]);
  return Object.assign(P,{muzzle:4.95,canMuzzle:8.8,rear:-2.95,lamp:[4,-.72,0],port:[.4,1.4,.45]});
}

function drumGun() {
  const P=new Model();
  P.on('upper',[-.3,1.6,0],{late:.3});
  P.add('metal','gun',slab([[-2.6,.5],[-2.6,1.3,.15],[-2.2,1.62],[3.1,1.62],[3.1,.5]],-.42,.42,{b:.12}),.05);
  const port=[[.5,.9],[.5,1.3],[1.7,1.3],[1.7,.9]], plate=[[-2.4,.7],[-2.4,1.24],[-2.12,1.46],[3,1.46],[3,.7]];
  P.add('coat','paint',slab(plate,.4,.48,{b:.025,holes:[port]}));
  P.add('coat','paint',slab(plate,-.48,-.4,{b:.025}));
  P.add('metal','steel',slab(port,.38,.43,{b:0}),-.05);
  both(s=>{
    letters(P,'TOMAS',-.92,1.09,.48,.075,s);
    for(const x of [2.1,2.8]) screw(P,x,1.1,.08,.47,.53,s);
  });
  for(let i=0;i<12;i++) P.add('matte','rubber',box(-1.9+i*.4,-1.7+i*.4,1.61,1.66,-.2,.2,.01),.07);
  P.on('handle',[-1.2,1.8,0],{late:.4});
  P.add('metal','steel',box(-.5,-.3,1.6,1.82,-.08,.08),.05);
  P.add('knurl','brass',slab(ring(-.4,0,.18,14),0,.16,{b:.03}).map(([x,y,z])=>[x,1.8+z,-y]),.05);
  // Cooling rings, close at the back and wider apart towards the muzzle.
  P.on('barrel',[2,1.1,0],{late:.05});
  P.add('metal','steel',turned([[2,.24],[7.7,.19],[7.74,.12]],BORE));
  for(let i=0;i<14;i++) P.add('metal','gun',turned([[3.14+i*.22,.2],[3.14+i*.22,.36-i*.008],[3.25+i*.22,.36-i*.008],[3.25+i*.22,.2]],BORE),.05);
  P.add('flat','rubber',turned([[7.73,0],[7.73,.13]],BORE));
  P.on('brake',[2.8,1.1,0],{kit:'!silencer'});
  P.add('metal','paint',turned([[7.2,.19],[7.2,.3],[7.96,.3],[8.02,.26],[8.02,.16]],BORE),.04);
  for(let i=0;i<3;i++) P.add('flat','rubber',box(7.32+i*.2,7.42+i*.2,1.36,1.42,-.14,.14,0),.02);
  P.on('foregrip',[1.6,-1.1,0],{late:.2});
  P.add('metal','gun',slab([[3,.52],[3,.86],[5.2,.86],[5.2,.66],[3.3,.44]],-.2,.2,{b:.05}));
  P.add('wood','wood',loft([[[5,.7],[4.06,.7],.27],[[4.8,.36],[4.12,.36],.3],[[5,.08],[4.1,.08],.32],[[4.76,-.2],[4.04,-.2],.31],[[4.94,-.48],[3.96,-.48],.33],[[4.66,-.76],[3.88,-.76],.32],[[4.8,-1.04],[3.8,-1.04],.33],[[4.5,-1.36],[3.84,-1.36],.26]],{e:.9}),.04);
  P.on('lower');
  P.add('metal','gun',slab([[3.1,.54],[-2.5,.54],[-2.6,.1,.1],[-2.2,-.12,.1],[2.9,-.12],[3.1,.1]],-.39,.39,{b:.07}));
  guard(P,-1.6,-.1);
  both(s=>{
    P.add('knurl','brass',disc(-.5,.22,.13,.37*s,.49*s));
    for(const x of [-1.8,1.2,2.8]) screw(P,x,.22,.07,.38,.45,s);
  });
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('coat','paint',slab([[-.34,-.06],[0,-.06],[-.02,-.3,.08],[.18,-.62,.05],[.08,-.7,.05],[-.16,-.46,.1]],-.11,.11));
  P.on('grip',[-.5,-1.2,0],{late:.2});
  P.add('wood','wood',loft([[[-1.16,-.06],[-2.36,.02],.3],[[-1.42,-.5],[-2.36,-.36],.3],[[-1.36,-.84],[-2.44,-.74],.34],[[-1.54,-1.18],[-2.56,-1.08],.34],[[-1.52,-1.56],[-2.7,-1.44],.36],[[-1.68,-1.94],[-2.86,-1.84],.36],[[-1.78,-2.4],[-2.96,-2.28],.33]],{e:.9}),.04);
  // The drum.
  P.on('mag',[.4,-1.9,0],{late:.35});
  P.add('metal','gun',box(1.5,2.5,-.3,.1,-.26,.26,.03));
  P.add('metal','gun',disc(2.1,-1.36,1.5,-.46,.46,{b:.08,n:40}),.04);
  both(s=>{
    P.add('coat','paint',disc(2.1,-1.36,1.3,.45*s,.52*s,{b:.03,n:36}));
    for(let i=0;i<8;i++) { const a=(i+.5)*Math.PI/4; P.add('metal','gun',disc(2.1+.92*Math.cos(a),-1.36+.92*Math.sin(a),.17,.5*s,.545*s,{n:12,b:.01}),.03); }
    P.add('knurl','brass',disc(2.1,-1.36,.4,.5*s,.62*s,{n:20,b:.03}));
    P.add('flat','rubber',box(1.84,2.36,-1.4,-1.32,.61*s,.63*s,0));
  });
  P.on('stock',[-1.4,0,0],{late:.1});
  butt(P,[[-2.5,1,.0,.33],[-3,.76,-.14,.29],[-3.6,.5,-.44,.31],[-4.6,.16,-1.04,.35],[-5.7,-.16,-1.76,.37]]);
  P.add('metal','brass',loft([[[-5.66,-.12],[-5.56,-1.8],.39],[[-5.88,-.14],[-5.78,-1.82],.37]],{steps:1}),.04);
  both(s=>P.add('metal','paint',disc(-4.9,-.6,.17,.33*s,.4*s,{n:18})));
  irons(P,1.62,-2.2,2.5,'upper');
  P.on('front');
  P.add('metal','gun',slab([[7.4,1.36],[7.5,1.84],[7.7,1.84],[7.8,1.36]],-.07,.07),.06);
  Object.assign(P.now,{rides:'barrel',apart:P.groups.barrel.apart,late:.05});
  reflex(P,.2,1.64,[-.3,3,0],'upper');
  lamp(P,1.3,1.02,[1.6,.4,-1.4]);
  // Its lamp sits on the left side: below there is no room beside the grip.
  P.groups.light.pieces.forEach(p=>{ p.tris=p.tris.map(([x,y,z])=>[x,y+.72,z-.8]); });
  silencer(P,7.7,[2.7,1.1,0]);
  return Object.assign(P,{muzzle:8.02,canMuzzle:11.5,rear:-2.6,lamp:[5.1,1.1,-.8],port:[1.1,1.1,.5]});
}

function battleRifle() {
  const P=new Model();
  P.on('upper',[-.3,1.75,0],{late:.3});
  // The pressed cover with its ribs.
  P.add('coat','paint',across([[-.4,.9],[-.42,1.3],[-.26,1.62],[.26,1.62],[.42,1.3],[.4,.9]],-2.7,1.3,{b:.05}),-.02);
  for(const x of [-2.4,1]) P.add('coat','paint',across([[-.42,1],[-.455,1.3],[-.28,1.66],[.28,1.66],[.455,1.3],[.42,1]],x,x+.16,{b:.02}),.06);
  P.on('handle',[-1.2,1.2,1],{late:.4});
  P.add('metal','steel',box(-.5,1.2,.86,1.04,.38,.47,.02),.04);
  P.add('metal','steel',slab([[.7,.86],[.7,1.04],[1,1.1],[1.1,.96],[1,.82]],.42,.86,{b:.05}),.06);
  P.on('barrel',[2.2,.95,0],{late:.05});
  P.add('metal','steel',turned([[1.4,.3],[2.4,.3],[2.6,.2],[8.5,.2],[8.5,.12]],BORE));
  P.add('flat','rubber',turned([[8.52,0],[8.52,.13]],BORE));
  P.add('metal','gun',slab([[5.4,.84],[5.4,1.36],[5.1,1.76],[5.3,1.9],[5.9,1.4],[5.9,.84]],-.25,.25,{b:.05}),.05);
  P.add('metal','gun',slab([[7.3,.84],[7.3,1.36],[7.44,1.9],[7.36,2.3],[7.86,2.3],[7.76,1.9],[7.96,1.36],[7.96,.84]],-.2,.2,{b:.05}),.06);
  P.add('flat','red',box(7.56,7.64,2.28,2.44,-.035,.035,0),.55);
  P.add('metal','steel',turned([[2.4,.07],[7.5,.07],[7.54,0]],.66,{n:10}));
  P.on('brake',[3,.95,0],{kit:'!silencer'});
  P.add('metal','paint',turned([[8.2,.2],[8.2,.29],[8.3,.31],[8.8,.31],[8.96,.26],[8.96,.16]],BORE),.04);
  both(s=>{ for(let i=0;i<2;i++) P.add('flat','rubber',box(8.38+i*.2,8.48+i*.2,1,1.2,.28*s,.32*s,0),.02); });
  P.on('guard',[1.6,2,0],{late:.15});
  P.add('metal','gun',turned([[1.2,.24],[5.3,.24],[5.36,.18],[5.36,0]],1.66,{n:16}));
  P.add('wood','wood',across([[-.3,1.5],[-.34,1.74],[-.16,1.96],[.16,1.96],[.34,1.74],[.3,1.5]],2,4.4,{b:.07}),.05);
  P.add('metal','paint',turned([[4.46,.25],[4.46,.31],[4.66,.31],[4.66,.25]],1.66,{n:16}));
  P.on('under',[1.2,-1.2,0],{late:.2});
  P.add('wood','wood',loft([[[2.1,1.36],[2.1,.34],.4],[[2.5,1.38],[2.5,.16],.47],[[3.3,1.38],[3.3,.12],.49],[[4.1,1.38],[4.1,.24],.46],[[4.7,1.36],[4.7,.42],.38]],{e:.74}),.04);
  both(s=>{ for(let i=0;i<3;i++) P.add('flat','rubber',slab([[2.6+i*.62,.92],[2.6+i*.62,1.06],[3.02+i*.62,1.06],[3.02+i*.62,.92]],.42*s,.485*s,{b:0}),.02); });
  P.add('metal','gun',box(4.66,4.9,.36,1.4,-.4,.4,.05),.05);

  P.on('lower');
  P.add('metal','gun',slab([[2.2,1.2],[2.2,-.1,.1],[-2.4,-.14],[-2.8,.1,.1],[-2.8,1],[1.3,1],[1.4,1.2]],-.41,.41,{b:.07}),.05);
  guard(P,-1.7,-.1);
  both(s=>{
    P.add('coat','paint',slab([[-2.6,.14],[-2.6,.7],[-1.1,.7],[-.96,.14]],.4*s,.45*s,{b:.015}));
    letters(P,'KRAK',-1.8,.42,.45,.062,s,'bone',.5);
    P.add('metal','steel',slab([[-.7,.62],[-.6,.78],[.9,.7],[.9,.56],[-.5,.46]],.4*s,.47*s,{b:.02}));
    for(const [x,y] of [[-.4,.16],[.5,.2],[1.9,.2],[1.9,.9]]) screw(P,x,y,.075,.4,.47,s);
  });
  P.on('grip',[-.5,-1.1,0],{late:.2});
  P.add('wood','wood',loft([[[-1.26,-.08],[-2.36,-.02],.31],[[-1.5,-.5],[-2.38,-.4],.31],[[-1.62,-1.1],[-2.56,-.96],.35],[[-1.76,-1.7],[-2.8,-1.54],.36],[[-1.88,-2.3],[-3,-2.1],.33]],{e:.84}),.04);
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('coat','paint',slab([[-.44,-.08],[-.1,-.08],[-.12,-.32,.08],[.08,-.64,.05],[-.02,-.72,.05],[-.26,-.48,.1]],-.11,.11));
  // The long curved magazine.
  P.on('mag',[.6,-1.9,0],{late:.35});
  const bow=(y,w)=>1.36+w+.125*(y-.1)**2;
  const strip=(a,b,list)=>[...list.map(y=>[bow(y,a),y-a*.2*(.1-y)*.25]),...list.toReversed().map(y=>[bow(y,b),y-b*.2*(.1-y)*.25])];
  P.add('metal','gun',slab(strip(-.56,.56,[.1,-.5,-1,-1.5,-2,-2.5,-2.9]),-.29,.29,{b:.06}),.05);
  both(s=>{ for(const w of [-.4,-.06,.28]) P.add('metal','gun',slab(strip(w,w+.13,[-.5,-1,-1.5,-2,-2.5,-2.7]),.27*s,.34*s,{b:.02}),.1); });
  P.add('coat','paint',slab([[bow(-2.86,-.64),-2.72],[bow(-2.86,.64),-3.1],[bow(-3.06,.62),-3.36],[bow(-3.06,-.72),-2.98]],-.36,.36,{b:.05}));
  P.on('rounds',[2.6,-1.2,0],{late:.4,inside:true});
  for(let i=0;i<4;i++) round(P,1.6+i*.12,-.6-i*.4,0,1.1);
  P.on('stock',[-1.4,0,0],{late:.1});
  butt(P,[[-2.7,.98,.06,.34],[-3.2,.86,-.08,.29],[-4,.74,-.36,.32],[-5,.62,-.76,.35],[-6.1,.5,-1.24,.36]]);
  P.add('metal','gun',loft([[[-6.06,.54],[-5.95,-1.28],.38],[[-6.26,.52],[-6.16,-1.3],.36]],{steps:1}),.05);
  both(s=>P.add('metal','paint',disc(-5.3,-.1,.17,.33*s,.4*s,{n:18})));
  P.on('irons',P.groups.upper.apart,{late:.3,rides:'upper',kit:'!sight'});
  P.add('matte','rubber',slab([[1,1.6],[1,1.9],[1.2,2.06],[2,1.84],[2,1.6]],-.22,.22,{b:.05}),.06);
  reflex(P,-1,1.64,[-.3,3.2,0],'upper');
  lamp(P,2.2,.26,[1.9,-1,0]);
  silencer(P,8.4,[3.2,.95,0]);
  return Object.assign(P,{muzzle:8.96,canMuzzle:12.2,rear:-2.8,lamp:[6,-.38,0],port:[.8,1.1,.5]});
}

function doubleBarrel() {
  const P=new Model(), side=.34;
  P.on('barrel',[2,1.3,0],{late:.05});
  both(s=>{
    P.add('metal','steel',turned([[1.2,.36],[1.9,.36],[2.3,.34],[6,.33],[6.04,.3],[6.04,.23]],BORE,{z:side*s}),.03);
    P.add('flat','rubber',turned([[6.02,0],[6.02,.24]],BORE,{z:side*s}));
    P.add('metal','brass',turned([[1.2,0],[1.2,.2],[1.26,.2]],BORE,{z:side*s}));
  });
  P.add('metal','gun',box(1.3,6,1.24,1.42,-.09,.09,.02),.05);
  for(let i=0;i<14;i++) P.add('matte','rubber',box(1.6+i*.3,1.74+i*.3,1.41,1.44,-.07,.07,0),.08);
  P.add('metal','gun',box(1.2,1.9,.6,1,-.36,.36,.05));
  P.on('brake',[2.8,1.3,0],{kit:'!silencer'});
  P.add('metal','paint',across([[-.6,.74],[-.71,1.1],[-.6,1.46],[.6,1.46],[.71,1.1],[.6,.74]],5.5,5.76,{b:.02,holes:[-1,1].map(s=>ring(side*s,BORE,.26,14))}));
  P.on('joint',[2.8,1.3,0],{kit:'silencer'});
  P.add('metal','paint',turned([[5.6,.3],[5.8,.56],[6.1,.56],[6.2,.44]],BORE),.03);
  P.on('under',[1.4,-1.1,0],{late:.2});
  P.add('wood','wood',across([[-.6,1],[-.62,.72],[-.34,.36],[.34,.36],[.62,.72],[.6,1]],1.76,5,{b:.1}),.04);
  P.add('metal','brass',box(4.96,5.12,.42,.98,-.46,.46,.05),.04);
  both(s=>{ for(let i=0;i<6;i++) P.add('flat','wood',slab(lean(2.4+i*.3,.56,.86,.06,.12),.5*s,.63*s,{b:0}),-.04); });

  P.on('frame');
  P.add('metal','gun',slab([[1.24,1.46],[-.7,1.46,.1],[-1.5,1.2,.2],[-1.8,.9],[-1.7,.2,.1],[-1.1,.1,.1],[1.24,.14],[1.76,.34,.1],[1.76,.62],[1.24,.62]],-.55,.55,{b:.14}),.05);
  both(s=>{
    P.add('coat','paint',slab([[-1.34,.28],[-1.34,.94],[-.8,1.2],[1,1.2],[1,.28]],.53*s,.59*s,{b:.03}));
    letters(P,'LUPA',-.1,.8,.59,.075,s);
    P.add('metal','brass',box(-1.3,.95,.32,.38,.57*s,.605*s,0));
    screw(P,1.4,.44,.12,.5,.6,s,'brass');
  });
  guard(P,-1.7,.16);
  P.on('trigger',[.1,-1,0],{late:.15});
  for(const x of [0,.42]) P.add('metal','brass',slab([[-.6+x,.2],[-.34+x,.2],[-.36+x,-.04,.06],[-.22+x,-.32,.04],[-.3+x,-.39,.04],[-.5+x,-.18,.08]],-.12,.12),.04);
  // Two hammers and the lever that opens the barrels.
  P.on('cocks',[-.8,1.1,0],{late:.3});
  both(s=>P.add('metal','steel',slab([[-.9,1],[-.86,1.5],[-1.1,1.94,.05],[-1.56,2.06,.05],[-1.4,1.7,.05],[-1.3,1]],.2*s,.4*s,{b:.03}),.05));
  P.add('metal','paint',slab([[-1.5,1.24],[-.6,1.42],[-.6,1.54],[-1.5,1.4]],-.1,.1,{b:.03}),.04);
  P.on('rounds',[.2,2.2,0],{late:.35,inside:true});
  both(s=>{
    P.add('metal','brass',turned([[1,0],[1,.22],[1.2,.22],[1.2,0]],BORE,{z:side*s,n:14}),.05);
    P.add('metal','red',turned([[1.2,.2],[2,.2],[2,0]],BORE,{z:side*s,n:14}),.05);
  });
  P.on('stock',[-1.5,-.3,0],{late:.1});
  P.add('wood','wood',loft([[[-1.5,.14],[-1.6,1.24],.46],[[-2.2,.1],[-2.3,1.04],.38],[[-2.9,-.18],[-3.2,.7],.36],[[-3.4,-.76],[-4.1,.02],.39],[[-3.76,-1.4],[-4.74,-.76],.43],[[-4.1,-1.96],[-5.16,-1.44],.42]],{e:.86}),.04);
  P.add('metal','brass',loft([[[-4.06,-1.9],[-5.16,-1.36],.44],[[-4.16,-2.08],[-5.26,-1.54],.42]],{steps:1}),.04);
  both(s=>P.add('metal','paint',disc(-3.86,-.5,.17,.38*s,.45*s,{n:18})));
  P.on('front',P.groups.barrel.apart,{late:.05,rides:'barrel'});
  P.add('metal','brass',disc(5.62,1.52,.09,-.09,.09,{n:12}),.1);
  reflex(P,.1,1.46,[0,1.6,0],'frame');
  lamp(P,1.9,.4,[2.2,-1.4,0]);
  silencer(P,6.1,[3.2,1.3,0]);
  return Object.assign(P,{muzzle:6.04,canMuzzle:9.9,rear:-2.3,lamp:[5.7,-.24,0],port:null,hinge:['barrel','brake','joint','under','rounds','front','light','can']}); // hinge: what tips down to load it
}

function marksman() {
  const P=new Model();
  P.on('upper',[-.3,1.6,0],{late:.3});
  P.add('coat','paint',slab([[-2.7,.7],[-2.7,1.3,.15],[-2.4,1.6],[2,1.6],[2.2,1.4],[2.2,.7]],-.39,.39,{b:.12}),-.02);
  const port=[[-.1,.94],[-.1,1.28],[1.2,1.28],[1.2,.94]];
  P.add('metal','steel',slab(port,.36,.405,{b:.01}),-.02);
  both(s=>{ for(let i=0;i<4;i++) P.add('flat','rubber',slab(lean(-2.4+i*.18,.9,1.3,.08,.1),.37*s,.4*s,{b:0}),.03); });
  rail(P,-2.3,2,1.6);
  P.on('handle',[-1.2,1.2,1],{late:.4});
  P.add('metal','steel',slab([[.9,1],[.9,1.18],[1.2,1.22],[1.28,1.08],[1.2,.96]],.38,.84,{b:.05}),.06);
  P.on('barrel',[2.2,1.05,0],{late:.05});
  P.add('metal','steel',turned([[1.6,.3],[2.6,.3],[3,.2],[10.6,.17],[10.6,.1]],BORE));
  P.add('flat','rubber',turned([[10.62,0],[10.62,.12]],BORE));
  P.add('metal','steel',turned([[5.4,.1],[6.9,.1],[6.94,0]],1.5,{n:12}));
  P.add('metal','gun',slab([[6.6,.88],[6.6,1.4],[6.7,1.62],[6.94,1.62],[7.06,1.4],[7.06,.88]],-.21,.21,{b:.05}),.05);
  P.add('metal','gun',slab([[9.3,.9],[9.3,1.34],[9.46,2],[9.76,2],[9.9,1.34],[9.9,.9]],-.18,.18,{b:.05}),.06);
  P.on('brake',[3,1.05,0],{kit:'!silencer'});
  P.add('metal','gun',turned([[10.1,.17],[10.1,.24],[10.2,.26],[11.2,.26],[11.4,.2],[11.4,.13]],BORE),.06);
  both(s=>{ for(let i=0;i<3;i++) P.add('flat','rubber',box(10.34+i*.28,10.52+i*.28,1.05,1.15,.23*s,.27*s,0),.02); });
  P.add('metal','paint',turned([[9.98,.17],[9.98,.25],[10.12,.25],[10.12,.17]],BORE));
  // Wooden hand guard with long slots.
  P.on('guard',[1.4,-.9,0],{late:.15});
  P.add('metal','gun',box(2.3,5.8,.72,1.36,-.34,.34,.05));
  both(s=>P.add('wood','wood',slab([[2.24,.4,.05],[2.24,1.5,.05],[5.7,1.42,.05],[5.9,1.2,.1],[5.9,.74,.1],[5.5,.52,.1]],.24*s,.46*s,{b:.07,holes:[0,1,2,3].map(i=>[[2.6+i*.8,1.02,.04],[2.6+i*.8,1.2,.04],[3.16+i*.8,1.2,.04],[3.16+i*.8,1.02,.04]])}),.04));
  P.add('metal','paint',box(5.84,6.04,.66,1.42,-.4,.4,.05));
  P.on('lower');
  P.add('metal','gun',slab([[2.24,.76],[2.24,.02,.1],[-2.4,-.1],[-2.7,.1,.1],[-2.7,.76]],-.38,.38,{b:.07}),.05);
  guard(P,-1.7,-.06);
  both(s=>{
    letters(P,'DRAGO',-1.3,.36,.38,.085,s,'steel',.4);
    for(const x of [.1,1.96]) screw(P,x,.36,.08,.37,.44,s);
  });
  P.on('trigger',[.1,-1.1,0],{late:.15});
  P.add('coat','paint',slab([[-.44,-.04],[-.1,-.04],[-.12,-.28,.08],[.08,-.6,.05],[-.02,-.68,.05],[-.26,-.44,.1]],-.11,.11));
  P.on('mag',[.5,-1.8,0],{late:.35});
  P.add('metal','gun',slab([[.8,.1],[.86,-.8],[1.1,-1.44,.05],[2.24,-1.76,.05],[2.06,-.9],[2.02,.1]],-.28,.28,{b:.05}),.05);
  both(s=>{ for(let i=0;i<3;i++) P.add('metal','gun',slab(lean(1.08+i*.28,-1.3,-.2,.1,-.04),.26*s,.31*s,{b:.01}),.1); });
  P.add('coat','paint',slab([[1.02,-1.4],[2.32,-1.76],[2.36,-1.96],[1.06,-1.62]],-.34,.34,{b:.04}));
  P.on('rounds',[2.4,-1.4,0],{late:.4,inside:true});
  for(let i=0;i<4;i++) round(P,1.5,-.3-i*.4,0,1.25);
  // One piece of wood is stock and grip, with a large opening for the thumb.
  P.on('stock',[-1.4,-.2,0],{late:.1});
  P.add('wood','wood',slab([[-2.5,.7,.1],[-3.2,.94,.3],[-6.3,.9,.1],[-6.3,-1.4,.1],[-5.5,-1.4,.3],[-3.3,-1.9,.3],[-2.6,-2.2,.2],[-1.9,-2,.15],[-1.5,-.1,.1],[-2.5,-.04]],-.36,.36,{b:.12,holes:[[[-3.2,.3,.2],[-2.7,-1.2,.2],[-5.2,-.7,.2],[-5.6,.3,.2]]]}),.04);
  P.add('matte','rubber',box(-6.56,-6.28,-1.44,.94,-.38,.38,.05),.08);
  P.add('matte','rubber',slab([[-3.7,.88],[-3.8,1.24,.12],[-5.6,1.26,.12],[-5.7,.86]],-.28,.28,{b:.08}),.06);
  glass(P,'scope',{late:.1,kit:'!sight',rides:'upper'},-2.1,2.4,.42);
  const t=glass(P,'sight',{late:.1,kit:'sight',rides:'upper'},-2.3,3.4,.58);
  t('coat','paint',[[2.9,.6],[2.9,.65],[3.16,.65],[3.16,.6]]);
  lamp(P,2.5,.68,[1.9,-1.2,0]);
  silencer(P,10.4,[3.2,1.05,0]);
  return Object.assign(P,{muzzle:11.4,canMuzzle:14.2,rear:-2.7,lamp:[6.3,.04,0],port:[.5,1.1,.5]});
}

function heavySniper() {
  const P=new Model();
  P.on('upper',[-.3,1.7,0],{late:.3});
  P.add('coat','paint',slab([[-5.4,.62],[-5.4,1.4,.1],[-5.2,1.62],[5.5,1.62],[5.8,1.36],[5.8,.62]],-.46,.46,{b:.1}),-.04);
  both(s=>{
    P.add('metal','gun',slab([[1.7,.7],[1.7,1.44],[5.5,1.44],[5.66,1.3],[5.66,.7]],.44*s,.52*s,{b:.025,holes:[0,1,2,3,4].map(i=>[[2+i*.72,.96,.06],[2+i*.72,1.2,.06],[2.46+i*.72,1.2,.06],[2.46+i*.72,.96,.06]])}),.05);
    letters(P,'BAROK',-1.8,1.04,.46,.092,s);
    for(const x of [-3.2,1.44]) screw(P,x,.66,.08,.45,.52,s);
  });
  P.add('metal','steel',slab([[-.4,.86],[-.4,1.34],[1.2,1.34],[1.2,.86]],.43,.475,{b:.01}),-.04);
  rail(P,-3,5.2,1.6);
  P.on('handle',[-1.6,1.4,1],{late:.4});
  P.add('metal','steel',box(-.34,-.1,1,1.18,.4,.98,.04),.05);
  P.add('knurl','paint',disc(-.22,1.09,.19,.9,1.2,{n:16}));
  P.on('barrel',[2.2,1.2,0],{late:.05});
  P.add('metal','steel',turned([[5.4,.4],[6,.4],[6.2,.3],[11,.24],[11,.1]],BORE));
  for(let i=0;i<8;i++) { const a=(i+.5)*Math.PI/4; P.add('metal','rubber',box(6.4,10.2,BORE+.265*Math.cos(a)-.03,BORE+.265*Math.cos(a)+.03,.265*Math.sin(a)-.03,.265*Math.sin(a)+.03,0),.02); }
  P.add('metal','paint',turned([[5.86,.38],[5.86,.44],[6.02,.44],[6.02,.38]],BORE));
  P.add('flat','rubber',turned([[11.02,0],[11.02,.14]],BORE));
  // The big arrowhead brake: two chambers swept back.
  P.on('brake',[3,1.2,0],{kit:'!silencer'});
  P.add('metal','gun',turned([[10.6,.25],[10.6,.36],[10.8,.36],[10.8,.3],[12.3,.3],[12.3,.17]],BORE),.05);
  // Seen from the side an arrowhead, seen from above two wings.
  for(const x of [10.8,11.5]) P.add('metal','gun',slab([[x,.42],[x-.1,.5],[x+.3,1.1],[x-.1,1.7],[x,1.78],[x+.4,1.66],[x+.78,1.3],[x+.78,.9],[x+.4,.54]],-.5,.5,{b:.07}),.07);
  P.add('flat','rubber',turned([[12.31,0],[12.31,.18]],BORE));

  P.on('lower');
  P.add('matte','gun',slab([[4.2,.66],[-3.7,.66],[-3.9,.2,.1],[-3.2,-.2,.1],[2.7,-.2],[3.3,.24]],-.42,.42,{b:.09}));
  guard(P,-1.8,-.18);
  both(s=>{
    P.add('coat','paint',slab([[-2.8,.4],[-2.9,.04],[-1.2,.04],[-1.06,.4]],.41*s,.45*s,{b:.012}));
    P.add('knurl','steel',disc(-.6,.18,.13,.4*s,.51*s));
    for(const x of [.6,2.6]) screw(P,x,.16,.08,.41,.48,s);
  });
  grip(P,-1.9,-.14,[-.5,-1.1,0]);
  P.on('mag',[.5,-1.9,0],{late:.35});
  P.add('metal','gun',slab([[.7,0],[.76,-1.7],[2.3,-1.7],[2.3,0]],-.34,.34,{b:.05}),.05);
  both(s=>{ for(let i=0;i<3;i++) P.add('metal','gun',box(.94+i*.44,1.16+i*.44,-1.5,-.3,.32*s,.38*s,.02),.09); });
  P.add('coat','paint',box(.66,2.36,-1.9,-1.66,-.4,.4,.04));
  P.on('rounds',[3,-1.2,0],{late:.4,inside:true});
  for(let i=0;i<3;i++) round(P,1.4,-.2-i*.56,0,1.8);
  P.on('stock',[-1.4,0,0],{late:.1});
  P.add('matte','gun',slab([[-4.6,.8],[-6.5,.8],[-6.5,-1.3,.1],[-6,-1.3,.1],[-4.9,-.9,.2],[-4.6,-.4,.1]],-.32,.32,{b:.07,holes:[[[-4.96,.46],[-5.06,-.5,.1],[-6.1,-.9,.1],[-6.1,.46]]]}),.04);
  P.add('metal','gun',box(-6.5,-5.3,.7,1.5,-.4,.4,.08),.05);
  P.add('coat','paint',box(-5.2,-3.7,1.58,1.76,-.26,.26,.06));
  P.add('matte','rubber',box(-6.86,-6.48,-1.4,1.56,-.4,.4,.08),.08);
  // The legs stand open.
  P.on('bipod',[1.4,-1.5,0],{late:.2});
  P.add('metal','gun',box(4.7,5.4,.2,.68,-.4,.4,.05),.05);
  both(s=>{
    const lift=t=>t.map(([x,y,z])=>[x,y,z+s*(.4-y)*.3]);
    P.add('metal','steel',lift(slab([[4.86,.4],[5.22,.4],[5.7,-1.5],[5.42,-1.5]],.16*s,.36*s,{b:.03})),.04);
    P.add('matte','gun',lift(slab([[5.46,-1.2],[5.68,-1.2],[5.98,-2.5],[5.78,-2.5]],.18*s,.34*s,{b:.03})),.06);
    P.add('matte','rubber',lift(box(5.6,6.24,-2.7,-2.44,.1*s,.42*s,.05)),.08);
  });
  glass(P,'scope',{late:.1,kit:'!sight',rides:'upper'},-2.1,2.4,.5);
  const t=glass(P,'sight',{late:.1,kit:'sight',rides:'upper'},-2.7,4.2,.66);
  t('coat','paint',[[3.7,.68],[3.7,.73],[3.96,.73],[3.96,.68]]);
  lamp(P,1.6,.34,[1.9,-1.1,0]);
  silencer(P,10.9,[3.2,1.2,0]);
  return Object.assign(P,{muzzle:12.3,canMuzzle:14.7,rear:-3.4,lamp:[5.4,-.3,0],port:[.4,1.15,.5]});
}

function rocketLauncher() {
  const P=new Model(), t=(kind,ramp,list,bias,o={n:32})=>P.add(kind,ramp,turned(list,BORE,o),bias);
  P.on('frame');
  // The tube, open at the back with a flared nozzle.
  t('coat','paint',[[-4.6,.34],[-4.6,.4],[4.2,.4],[4.2,.34]],-.02);
  t('metal','gun',[[-6.3,.7],[-6.3,.98],[-6.16,1],[-6.04,.9],[-4.6,.5],[-4.3,.48],[-4.3,.39]],.06);
  t('flat','rubber',[[-6.1,0],[-6.1,.74]]);
  t('metal','gun',[[-6.3,.7],[-6.1,.6]]);
  for(const x of [2.4,3.96]) t('metal','gun',[[x,.39],[x,.48],[x+.24,.48],[x+.24,.39]],.05);
  // Wooden heat guard round the middle.
  t('wood','wood',[[-4.2,.39],[-4.1,.5],[-3.4,.68],[-1.9,.68],[-1,.52],[-.9,.39]],.04);
  for(const x of [-3.3,-2.1]) t('metal','brass',[[x,.67],[x,.71],[x+.12,.71],[x+.12,.67]],.04);
  both(s=>{
    letters(P,'ERPEGE',1.29,1.1,.4,.058,s);
  });
  P.add('metal','gun',slab([[-1.2,.7],[-1.1,.1,.1],[1.7,.1,.1],[1.9,.7]],-.3,.3,{b:.07}),.04);
  rail(P,-.6,1.4,1.46);
  guard(P,-1.3,.14);
  both(s=>{ for(const x of [-.7,1.3]) screw(P,x,.34,.08,.29,.36,s); });
  grip(P,-1.4,.16,[-.6,-1.2,0]);
  P.on('foregrip',[.8,-1.4,0],{late:.2});
  P.add('metal','gun',box(2.34,2.7,.3,.66,-.24,.24,.04));
  P.add('wood','wood',loft([[[2.96,.38],[2.14,.38],.28],[[2.86,0],[2.22,0],.28],[[2.98,-.45],[2.16,-.45],.34],[[2.94,-1],[2.12,-1],.35],[[2.8,-1.44],[2.24,-1.44],.27]],{e:.9}),.04);
  // The rocket: fins inside the tube, the fat head in front of it.
  P.on('brake',[3.6,0,0],{kit:'!silencer'});
  t('metal','steel',[[2.6,0],[2.6,.24],[4.9,.24],[5.1,.32]],.03);
  t('metal','paint',[[5,.3],[5.3,.44],[6.1,.96],[6.3,1.02],[6.7,1.02],[6.9,.96],[8.9,.3]],.02);
  t('metal','brass',[[6.36,1.01],[6.36,1.06],[6.62,1.06],[6.62,1.01]],.04);
  t('metal','red',[[7.5,.74],[7.52,.8],[7.76,.72],[7.74,.66]],.06);
  t('metal','steel',[[8.84,.32],[9,.3],[9.1,.18],[9.5,.14],[9.54,0]],.05);
  for(let i=0;i<4;i++) { const a=(i+.5)*Math.PI/2, y=.26*Math.cos(a), z=.26*Math.sin(a); P.add('metal','steel',box(2.7,3.5,BORE+y-.05,BORE+y+.05,z-.05,z+.05,.01)); }
  P.on('irons',[0,1.2,0],{late:.3,kit:'!sight'});
  P.add('matte','rubber',box(-.5,-.1,1.7,1.9,-.24,.24,.02));
  P.add('matte','rubber',across([[-.24,1.86],[-.24,2.2],[-.12,2.32],[.12,2.32],[.24,2.2],[.24,1.86]],-.4,-.22,{b:.02,holes:[ring(0,2.1,.1,10)]}),.08);
  P.on('front',[0,1.2,0],{late:.3});
  P.add('matte','rubber',slab([[3.94,1.62],[4,2.14],[4.14,2.14],[4.22,1.62]],-.08,.08),.06);
  P.add('flat','red',box(3.98,4.05,1.9,2.1,-.04,.04,0),.55);
  reflex(P,.4,1.74,[0,1.6,0]);
  lamp(P,1.5,.5,[1.4,-1.2,0]);
  silencer(P,5.9,[2.8,0,0]);
  t('metal','gun',[[4.1,.38],[4.3,.44],[5.5,.36],[5.6,.2]],.05);
  return Object.assign(P,{muzzle:9.54,canMuzzle:9.7,rear:-3.6,lamp:[5.3,-.14,0],port:null,loads:'brake'}); // the rocket goes in by the front
}

// The name on the title. Each letter is a group of its own; centres: the point it turns round.
const signs={
  P:[[[0,0],[1.4,0],[1.4,1.8],[3.4,1.8],[4.2,2.6],[4.2,4.8],[3.4,5.6],[0,5.6]],[[1.4,3.1],[2.55,3.1],[2.85,3.4],[2.85,4],[2.55,4.3],[1.4,4.3]]],
  U:[[[.8,0],[3.4,0],[4.2,.8],[4.2,5.6],[2.8,5.6],[2.8,1.6],[2.5,1.3],[1.7,1.3],[1.4,1.6],[1.4,5.6],[0,5.6],[0,.8]]],
  L:[[[0,0],[3.7,0],[3.7,1.35],[1.4,1.35],[1.4,5.6],[0,5.6]]],
};
function logo() {
  const P=new Model(), centres={};
  [['P',0,4.2,[[.7,.7],[.7,4.9]]],['U',4.95,4.2,[[.7,4.9],[3.5,4.9]]],['L',9.9,3.7,[[.7,4.9],[.7,.68]]],['L',14.35,3.7,[[.7,4.9],[.7,.68]]]].forEach(([sign,x,w,bolts],i)=>{
    const [outer,hole]=signs[sign].map(r=>r.map(([a,b])=>[a+x,b])), holes=hole?[hole]:[];
    P.on('letter'+i);
    centres['letter'+i]=[x+w/2,2.8,0];
    // A dark plate that looks out all round, the painted letter through it, a thinner bright face on either side.
    P.add('metal','gun',slab(inset(outer,-.2),-.42,.42,{b:.1,holes:holes.map(h=>inset(h.slice().reverse(),-.2))}));
    P.add('coat','paint',slab(outer,-.8,.8,{b:.17,holes}),.04);
    both(s=>{
      for(const [a,b] of bolts) screw(P,x+a,b,.34,.78,.9,s);
      if(sign==='L') for(let k=0;k<4;k++) P.add('flat','rubber',slab(lean(x+1.75+k*.42,.3,1.05,.17,.2),.78*s,.815*s,{b:0}),.02);
      if(sign==='P') P.add('flat','rubber',slab([[x+1.5,2.2],[x+3.3,2.2],[x+3.75,2.65],[x+3.55,2.65],[x+3.2,2.36],[x+1.5,2.36]],.78*s,.815*s,{b:0}),.02);
      if(sign==='U') P.add('flat','rubber',slab([[x+1.2,.45],[x+3,.45],[x+3,.62],[x+1.2,.62]],.78*s,.815*s,{b:0}),.02);
    });
  });
  // The cartridge hangs head down.
  const down=list=>turned(list,0,{n:22}).map(([x,y,z])=>[20.05+y,5.75-x,z]);
  P.on('bang');
  centres.bang=[20.05,3.9,0];
  P.add('metal','brass',down([[0,0],[0,.95],[.24,1],[.36,.76],[.58,.76],[.7,.97],[2.2,.9],[2.45,.78]]),.05);
  P.add('metal','steel',down([[2.4,.74],[2.9,.7],[3.4,.52],[3.75,.26],[3.88,0]]),.02);
  return Object.assign(P,{port:null,centres});
}

// An empty case for the ejection. Length and width by weapon, against a pistol case; the pump gun throws out a red shell.
const CASES={1:[1.6,1],5:[2,1.3],9:[1.5,1.2],12:[1.9,1.2],13:[2.6,1.8]}, PUMP=4;
function finish(P,index) {
  P.on('spent',[0,0,0],{late:0});
  P.now.kit='spent';
  if(P.port && index===PUMP) {
    P.add('metal','brass',turned([[-.55,0],[-.55,.2],[-.48,.2],[-.46,.17],[-.2,.17]],0,{n:14}),.1);
    P.add('coat','red',turned([[-.2,.16],[.55,.16],[.55,.12],[.1,.11]],0,{n:14}),.1);
  } else if(P.port) {
    const [long,wide]=CASES[index] ?? [1,1];
    P.add('metal','brass',turned([...caseShape,[.2,.1],[-.2,.09]].map(([x,r])=>[x*long,r*wide]),0,{n:12}),.1);
  }
  const count=Object.values(P.groups).reduce((n,g)=>n+g.pieces.reduce((m,p)=>m+p.tris.length,0),0);
  const vertices=new Float32Array(count*10);
  let at=0;
  for(const g of Object.values(P.groups)) {
    g.first=at/10;
    g.min=[Infinity,Infinity,Infinity];
    g.max=[-Infinity,-Infinity,-Infinity];
    for(const {tris,data} of g.pieces) {
      const n=normals(tris);
      tris.forEach((p,i)=>{
        vertices.set(p,at);
        vertices.set(n[i],at+3);
        vertices.set(data,at+6);
        at+=10;
        for(let k=0;k<3;k++) { g.min[k]=Math.min(g.min[k],p[k]); g.max[k]=Math.max(g.max[k],p[k]); }
      });
    }
    g.count=at/10-g.first;
    delete g.pieces;
  }
  P.vertices=vertices;
  P.muzzleAt=kit=>[kit.silencer?(P.canMuzzle??P.muzzle+3.8):P.muzzle,BORE,0];
  return P;
}

const makers=[pistol,rifle,()=>revolver(),smg,shotgun,sniper,launcher,
  heavyPistol,drumGun,battleRifle,()=>revolver(true),doubleBarrel,marksman,heavySniper,rocketLauncher], made={};
makers.logo=logo;
export const model=index=>made[index]??=finish(makers[index](),index);
