export function backdrop() {
  const sheet = () => Object.assign(document.createElement('canvas'), { width: 360, height: 640 });
  // The near trees have a layer of their own, so that the wind can bend them.
  const layers = [sheet(), sheet(), sheet()];
  let c = layers[0].getContext('2d');
  let seed = 937;
  function rand(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(n * seed / 4294967296);
  }
  function paint(color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function oval(color, x, y, w, h) {
    for (let j = -h; j <= h; j++) {
      const r = Math.round(w * Math.sqrt(1 - (j / (h+.2))**2));
      paint(color,x-r,y+j,2*r+1);
    }
  }

  const sky = c.createLinearGradient(0,0,0,340);
  ['#243853','#405e7a','#6a889e','#a6a4af','#efb99e','#ffda9d']
    .forEach((color,i) => sky.addColorStop(i/5,color));
  paint(sky,0,0,360,540);
  const sun = c.createRadialGradient(75,288,9,75,288,121);
  sun.addColorStop(0,'#ffecabdf');
  sun.addColorStop(.33,'#ffd18773');
  sun.addColorStop(1,'#ffbf7600');
  paint(sun,0,160,240,240);
  oval('#fff4c8',75,288,12,12);

  function cloud(x,y,r) {
    const puffs = Array.from({length:10}, () => {
      const dx = rand(2*r)-r;
      const h = Math.round((r-Math.abs(dx))*.19) + 2;
      return [x+dx,y-h,rand(12)+h,h];
    });
    for (const [dy,color] of [[-2,'#ffdfb6'],[0,'#ebb59f'],[4,'#a8919c']]) {
      for (const [a,b,w,h] of puffs) oval(color,a,b+dy,w,h);
    }
    for (let i=0; i<10; i++) paint('#f4c2aa',x+rand(3*r)-r*1.6,y+rand(8),rand(r),1);
  }
  c.globalAlpha = .47;
  cloud(333,113,41);
  cloud(16,163,36);
  c.globalAlpha = .75;
  cloud(276,224,45);
  cloud(4,253,47);
  cloud(165,268,22);
  for (let i=0; i<36; i++) paint('#ffe3b4',rand(360),272+rand(40),rand(34)+1);
  c.globalAlpha = 1;

  // Layer distant ridges, hedges and arcs of cultivated fields from back to front.
  function ridge(color, height, rough = 1) {
    for (let x=0; x<360; x++) {
      const top = Math.floor(height(x))-rand(rough);
      paint(color,x,top,1,540-top);
    }
  }
  ridge('#bb8e8b',x=>319+8*Math.sin(x/54)+4*Math.cos(x/17),3);
  ridge('#947986',x=>333+9*Math.sin(x/37)-5*Math.cos(x/53),2);
  ridge('#6b6876',x=>344-8*Math.cos(x/43)+3*Math.sin(x/11),4);
  ridge('#586261',x=>358+10*Math.sin(x/51),6);
  ridge('#b3a061',x=>360+10*Math.sin(x/51));
  ridge('#8c8651',x=>369+12*Math.sin(x/54));
  ridge('#e0b364',x=>373+10*Math.sin(x/54));
  ridge('#927044',x=>389-8*Math.sin(x/63));

  function tree(x,y,h,w) {
    paint('#353239',x-1,y-h,3,h);
    for(let i=0;i<35;i++) {
      const a=rand(2*w+1)-w;
      const b=rand(Math.floor(h*.55));
      const tone = a+b*.3+rand(5);
      const color = tone<1?'#929052':tone<w*.6?'#5c6948':tone<w?'#3b5040':'#303c39';
      oval(color,x+a,y-h+b,2+rand(3),3+rand(3));
    }
  }
  for(const x of [214,230,315,324,340,355]) tree(x,375,20+rand(23),5);
  // Farm on the eastern ridge. Its sunlit gable faces the valley.
  paint('#a4755c',249,355,43,17);
  paint('#ffe0a6',249,355,15,17);
  paint('#785162',281,342,4,10);
  for(let i=0;i<11;i++) {
    paint('#ffe0a6',256-i,345+i,2*i+1);
    paint('#693f41',256+i,345+i,29);
    paint('#a35444',256+i,345+i,28);
    paint('#f9ad67',255-i,345+i,2);
  }
  paint('#493a40',253,362,6,10);
  paint('#493a40',255,352,3,3);
  for(const x of [269,278,287]) paint('#433f44',x,359,3,6);
  for(const x of [239,302,307]) tree(x,376,25+rand(12),2);
  ridge('#40493a',x=>378+4*Math.sin(x/29),6);
  ridge('#858740',x=>380+4*Math.sin(x/29));
  ridge('#e9b55b',x=>386+6*Math.sin(x/43));
  ridge('#b38449',x=>396+4*Math.sin(x/43),2);
  ridge('#74793d',x=>404-10*Math.sin(x/60));
  for (let i=0;i<320;i++) paint('#edba654d',rand(360),406+rand(55),2+rand(13));
  c = layers[1].getContext('2d');
  for (const x of [0,24,39,62,81,91,340,355]) tree(x,434,37+rand(39),7+rand(7));
  c = layers[2].getContext('2d');
  ridge('#424d35',x=>433+8*Math.sin(x/30),10);
  ridge('#72703a',x=>442+6*Math.sin(x/43),3);
  ridge('#4c502e',x=>465+6*Math.sin(x/40),5);
  for (let i=0;i<760;i++) paint('#ffc76754',rand(360),445+rand(40),rand(7)+1);
  for (const y of [471,493]) {
    paint('#382e2b',0,y,360,7);
    paint('#976345',0,y,360,2);
    paint('#d39857',0,y,360,1);
  }
  for(let x=14;x<360;x+=55) {
    paint('#2b2626',x,461,9,56);
    paint('#815239',x,461,2,53);
    paint('#dc9854',x,460,9,2);
    for(const y of [473,495]) paint('#bd875c',x+4,y,2,2);
  }
  ridge('#31392d',x=>511+4*Math.sin(x/36),8);
  ridge('#1e2625',x=>525+5*Math.sin(x/35),6);
  for(let i=0;i<560;i++) {
    const x=rand(360), y=502+rand(37);
    paint(y<516?'#84703c':'#495134',x,y-rand(6),1,rand(8));
    if(i%11===0) paint('#efb358',x,y-6,2,2);
  }
  const scene = sheet();
  for (const layer of layers) scene.getContext('2d').drawImage(layer, 0, 0);
  scene.layers = layers;
  return scene;
}

// The landscape with its near trees leaning. force: -1 to 1.
export function windy(ctx, scene, force, time) {
  const [back, trees, front] = scene.layers;
  ctx.drawImage(back, 0, 0);
  for (let y = 340; y < 445; y += 3) {
    const high = Math.max(0, (434 - y) / 80);
    const lean = Math.round(force * high ** 1.4 * (20 + 5 * Math.sin(time * 9 + y / 25)));
    ctx.drawImage(trees, 0, y, 360, 3, lean, y, 360, 3);
  }
  ctx.drawImage(front, 0, 0);
}

export function birds(ctx, time) {
  const t = time % 12;
  if (t>5) return;
  ctx.save();
  ctx.fillStyle = '#30364a';
  ctx.globalAlpha = .8 * Math.min(1,t,5-t);
  const left = Math.floor(time/12)%2;
  for(let i=0;i<4;i++) {
    const x = Math.round(108-i*9-t*13);
    const y = Math.round(311+i*6-t*11+3*Math.sin(2*t+i));
    const flap = Math.round(1.5*Math.cos(9*t+i));
    const cx = left?x:360-x;
    ctx.fillRect(cx,y,1,1);
    for(const side of [-1,1]) {
      ctx.fillRect(cx+side,y+Math.round(flap/2),1,1);
      ctx.fillRect(cx+2*side,y+flap,1,1);
    }
  }
  ctx.restore();
}
