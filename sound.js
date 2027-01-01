// Every sound of the game, made on the spot from noise and simple waves. Works on any AudioContext, also an offline one.

function noise(ac,seconds,shape=()=>1) {
  const buffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*seconds),ac.sampleRate), data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*shape(i/ac.sampleRate);
  return buffer;
}

// Where all sounds end up: straight, or through the echo of the open country.
export function createBus(ac) {
  const master=ac.createGain(), limit=ac.createDynamicsCompressor(), trim=ac.createGain(), echo=ac.createConvolver(), far=ac.createBiquadFilter();
  limit.threshold.value=-9; limit.ratio.value=14; limit.attack.value=.002; limit.release.value=.12; limit.knee.value=8;
  trim.gain.value=.8; // the limiter raises the level by itself: leave room when everything sounds at once
  // A short tail, then the hills answer three times: each return comes later, softer and more blurred.
  const hills=[[.36,1,34],[.78,.36,22],[1.3,.13,14]];
  echo.buffer=noise(ac,2.2,t=>.3*Math.exp(-t*9)+hills.reduce((sum,[at,loud,fade])=>sum+(t>at?loud*Math.exp(-(t-at)*fade):0),0));
  far.type='lowpass'; far.frequency.value=2300;
  echo.connect(far).connect(master);
  master.connect(limit).connect(trim).connect(ac.destination);
  return {ac,master,echo,hiss:noise(ac,1)};
}

// Semitones of a major pentatonic scale: each hit in a row climbs one step, up to two octaves.
const scale=[0,2,4,7,9];
export const note=streak=>{ const n=Math.min(Math.max(streak,1),11)-1; return 440*2**((scale[n%5]+12*Math.floor(n/5))/12); };

// Every weapon speaks with the voice of one of the first seven, lower or higher.
const voices=[[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[0,.74],[3,.8],[1,.78],[2,1.2],[4,.78],[5,1.25],[5,.74],[6,.72]];

export function play(bus,name,{weapon:index=0,silencer=false,streak=1,pan=0,record=false,cooldown=0,metal=0,small=false}={}) {
  const [weapon,pitch]=voices[index];
  const {ac}=bus, now=ac.currentTime+.005, vary=(1+(Math.random()-.5)*.12)*pitch;
  const out=ac.createGain(), send=ac.createGain(), side=ac.createStereoPanner();
  side.pan.value=Math.max(-.7,Math.min(.7,pan));
  if(name==='shoot' && [2,4,5].includes(weapon) && !silencer) {
    // Overdriven like a real blast on tape: dense and rough, also on a phone speaker without any bass.
    const hot=ac.createWaveShaper();
    hot.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*3.2));
    out.gain.value=.5;
    const after=ac.createGain();
    after.gain.value=.6;
    out.connect(hot).connect(after).connect(side);
  } else out.connect(side);
  if(small) out.gain.value=.3; // an explosive round, not a grenade
  side.connect(bus.master);
  side.connect(send).connect(bus.echo);
  send.gain.value=['tap','swap','equip','start','over','level','sparkle'].includes(name)?.05:.3; // buttons are close to the ear, the rest rings over the fields

  const level=(at,seconds,volume,attack=.001)=>{
    const g=ac.createGain();
    g.gain.setValueAtTime(.0001,at);
    g.gain.exponentialRampToValueAtTime(volume,at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    g.connect(out);
    return g;
  };
  const tone=(at,from,to,seconds,volume,type='sine')=>{
    const o=ac.createOscillator();
    o.type=type;
    o.frequency.setValueAtTime(from*vary,now+at);
    o.frequency.exponentialRampToValueAtTime(to*vary,now+at+seconds);
    o.connect(level(now+at,seconds,volume));
    o.start(now+at); o.stop(now+at+seconds+.02);
  };
  const air=(at,type,from,to,seconds,volume,q=.7,attack)=>{
    const s=ac.createBufferSource(), f=ac.createBiquadFilter();
    s.buffer=bus.hiss;
    s.loop=true;
    f.type=type; f.Q.value=q;
    f.frequency.setValueAtTime(from*vary,now+at);
    f.frequency.exponentialRampToValueAtTime(to*vary,now+at+seconds);
    s.connect(f).connect(level(now+at,seconds,volume,attack));
    s.start(now+at,Math.random()*.2); s.stop(now+at+seconds+.02);
  };
  const tick=(at,f,volume)=>{ air(at,'bandpass',f,f*.8,.05,volume*2.6,2); tone(at,f*.5,f*.42,.045,volume*.7,'triangle'); };
  const shatter=(pieces,span,volume)=>{
    for(let i=0;i<pieces;i++) {
      const at=span*(i/pieces)**1.6, f=1300+Math.random()*2600;
      air(at,'bandpass',f,f*.8,.05,volume*(1-.6*i/pieces),5);
      tone(at,f*.6,f*.55,.06,volume*.22*(1-.6*i/pieces),'triangle');
    }
  };

  if(name==='shoot') {
    if(silencer) {
      send.gain.value=.12;
      air(0,'bandpass',1500,450,.16,1.3,.8,.004);
      tone(0,130,60,.07,.3);
      tick(.05,2600,.12);
    } else if(weapon===0) {
      send.gain.value=.35;
      air(0,'highpass',2400,3200,.035,.9);
      air(0,'lowpass',4600,260,.2,1.1);
      air(0,'bandpass',1500,500,.17,2.1,.6); // the part a phone speaker can play
      tone(0,185,42,.18,1);
      tone(0,360,90,.09,.5,'triangle'); // the punch, also on a phone
    } else if(weapon===3) {
      send.gain.value=.25;
      air(0,'highpass',3600,4600,.03,.5);
      air(0,'bandpass',1900,900,.09,1.4,.7);
      tone(0,210,80,.08,.45);
    } else if(weapon===4) {
      send.gain.value=.6;
      air(0,'lowpass',5200,140,.5,2);
      air(0,'bandpass',1100,260,.36,2.6,.5);
      tone(0,125,34,.4,1.4);
    } else if(weapon===5) {
      send.gain.value=.8;
      air(0,'highpass',3800,5200,.05,1.6);
      air(0,'lowpass',6500,120,.7,1.5);
      air(0,'bandpass',1700,240,.55,2.4,.6);
      tone(0,150,30,.5,1.3);
    } else if(weapon===6) {
      send.gain.value=.4;
      air(0,'bandpass',520,240,.16,2.2,1.2);
      tone(0,260,70,.18,1.1);
      air(.05,'highpass',2600,1400,.3,.25);
    } else if(weapon===1) {
      send.gain.value=.35;
      air(0,'highpass',3200,4200,.06,.75);
      air(0,'lowpass',7000,300,.26,.8);
      air(0,'bandpass',2200,700,.2,1.6,.6);
      tone(0,140,40,.2,.6);
    } else {
      send.gain.value=.65;
      air(0,'highpass',2600,3400,.03,1.2);
      air(0,'lowpass',3600,110,.6,1.7);
      air(0,'bandpass',900,230,.5,2.6,.6);
      tone(0,170,33,.5,1.5);
      tone(0,340,75,.16,.9,'triangle'); // the thump that small speakers can still play
    }
    if(index===14) air(.04,'bandpass',700,1900,.7,1.3,.9,.08); // the rocket flies off
    // The empty case lands beside us. Revolvers and the double barrel keep their own.
    if(weapon!==2 && weapon!==6 && index!==11) for(const [at,f,v] of [[.52,3300,.1],[.61,3900,.06],[.67,4300,.035]]) tone(at+({4:.4,5:.5,13:.6}[index] ?? 0),f,f*.98,.09,v);
    // Ready again: the action closes, or the cylinder locks.
    if(cooldown>.5) { tick(cooldown-.17,1500,.2); tick(cooldown-.07,2300,.26); }
    // The pump: back and forth.
    if(index===4) { air(.3,'bandpass',900,1500,.09,1.2,1.5); air(.44,'bandpass',1600,800,.09,1.4,1.5); }
  } else if(name==='blast') {
    send.gain.value=.7;
    air(0,'lowpass',2600,80,.8,2);
    air(0,'bandpass',700,180,.5,2,.6);
    tone(0,120,28,.6,1.2);
  } else if(name==='hot') {
    tick(0,1500,.5);
    air(.02,'highpass',5200,2600,1,.5,.7,.03);
  } else if(name==='bounce') {
    const f=note(streak)/vary;
    air(0,'bandpass',2100,1500,.05,1,1.5);
    tone(0,f,f*.985,.38,.34,'triangle');
    tone(0,f*2.76,f*2.7,.12,.28);
    // The ring of steel, or of glass when high.
    if(metal) for(const [k,v] of [[1.51,.2],[3.9,.16]]) tone(0,820*k*metal,810*k*metal,.3,v,'triangle');
  } else if(name==='burst') {
    // A blast, crumbling clay, then three rising notes for the bonus.
    send.gain.value=.7;
    air(0,'lowpass',3000,120,.5,1.5);
    air(0,'bandpass',800,300,.3,1.8,.6);
    tone(0,150,36,.4,.9);
    shatter(16,.5,1.5);
    if(metal) for(let i=0;i<9;i++) tone(.02+i*.035,(900+Math.random()*900)*metal,800*metal,.16,.14,'triangle');
    [784,988,1319].forEach((f,i)=>tone(.16+i*.08,f/vary,f/vary,i===2?.45:.14,.3,'triangle'));
  } else if(name==='wind') {
    air(0,'bandpass',260,520,1.2,.5,.9,.7);
    air(.8,'bandpass',420,760,2.4,1.1,.8,.6);
    air(2.6,'bandpass',800,300,2.4,.9,.8,.7);
  } else if(name==='bird') {
    for(const at of [0,.24]) { tone(at,1500,820,.17,.3,'sawtooth'); air(at,'bandpass',2100,1300,.15,.5,2); }
  } else if(name==='birdHit') {
    tone(0,1900,520,.26,.4,'sawtooth');
    for(let i=0;i<5;i++) air(.08+i*.07,'bandpass',900,500,.06,.7,1);
    tone(.1,330,165,.4,.3,'square');
  } else if(name==='bomb') {
    tick(0,700,.4);
    air(0,'highpass',4200,6500,2.2,.55,.8,.08);
    for(let i=0;i<14;i++) tone(.1+i*.15,2600+Math.random()*1500,1800,.02,.12,'square');
  } else if(name==='bombHit') {
    send.gain.value=.65;
    air(0,'lowpass',2400,70,1,2,.7);
    air(0,'bandpass',600,160,.7,2.2,.6);
    tone(0,130,28,.8,1.3);
    tone(.12,300,90,.6,.3,'sawtooth');
  } else if(name==='armor') {
    tick(0,900,.3);
    for(const [f,v] of [[523,.3],[1370,.2],[2210,.12]]) tone(.03,f,f*.99,.7,v,'triangle');
  } else if(name==='launch') {
    tick(0,900,.3);
    air(.02,'bandpass',420,1500,.7,.8,1.1,.18);
  } else if(name==='chick') {
    for(const [at,f] of [[.05,2300],[.17,2700],[.27,2500]]) tone(at,f,f*1.35,.08,.15);
  } else if(name==='splat') {
    // Wet and dull, then two drops.
    air(0,'lowpass',1500,260,.16,.8,1.5,.012);
    tone(0,300,80,.11,.25);
    for(const [at,f] of [[.17,420],[.27,560]]) tone(at,f,f*1.7,.05,.12);
  } else if(name==='quack') {
    // Two nasal calls, the second one lower.
    for(const [at,f] of [[0,560],[.17,470]]) { tone(at,f,f*.68,.14,.24,'sawtooth'); air(at,'bandpass',1250,900,.13,.35,4); }
  } else if(name==='clack') {
    for(const at of [0,.1,.2]) tick(at,at===.1?1250:1600,.14);
  } else if(name==='sparkle') {
    // Soft and dry, as several hits in a row add up.
    [1047,1319,1568,2093].forEach((f,i)=>tone(.04+i*.06,f/vary,f/vary,.22,.07));
  } else if(name==='moo') {
    tone(0,150,190,.16,.24,'sawtooth'); tone(.15,190,120,.4,.24,'sawtooth'); air(.02,'bandpass',500,320,.45,.3,3);
  } else if(name==='grumble') {
    for(const [at,f] of [[0,130],[.12,110],[.24,95]]) tone(at,f,f*.8,.11,.2,'sawtooth');
  } else if(name==='bell') {
    for(const [k,v] of [[1,.22],[2.4,.12],[3.9,.07]]) tone(0,294*k,292*k,1.1/k**.5,v);
  } else if(name==='piano') {
    // Two notes that do not get along.
    const f=[262,294,349,392,466][Math.floor(Math.random()*5)];
    for(const k of [1,1.06,2]) tone(0,f*k,f*k,.5,k===2?.07:.15,'triangle');
  } else if(name==='coins') {
    for(let i=0;i<5;i++) tone(i*.055,1900+Math.random()*900,1900,.09,.08,'triangle');
  } else if(name==='goldCoins' || name==='goldShower') {
    // Each coin rings with the uneven overtones of a small disc of metal, then the next one lands.
    const n=name==='goldCoins'?4:11;
    for(let i=0;i<n;i++) {
      const at=.03+i*.075+Math.random()*.03, f=2050*(1+.35*Math.random()), v=(n===4?.1:.055)*(1-.5*i/n);
      for(const [k,part,long] of [[1,1,.34],[1.47,.7,.26],[2.09,.4,.16]]) tone(at,f*k,f*k*.997,long,v*part);
      tick(at,4200,v*.5);
    }
  } else if(name==='hiss') {
    air(0,'highpass',3000,5200,.4,.5,.7,.02);
  } else if(name==='beep') {
    for(const at of [0,.1,.2]) tone(at,1240,1240,.06,.12,'square');
  } else if(name==='rain') {
    air(0,'highpass',2600,3400,2.6,.28,.6,.5); air(2.2,'highpass',3200,2600,4.2,.28,.6,.4);
  } else if(name==='fog') {
    // A foghorn, far away.
    tone(0,98,96,1.1,.3,'triangle'); tone(0,147,145,1.1,.14,'triangle');
  } else if(name==='storm') {
    air(0,'lowpass',240,90,1.6,1.2,.8,.2);
  } else if(name==='bolt') {
    send.gain.value=.7;
    air(0,'highpass',2400,700,.12,1);
    air(.03,'lowpass',1500,70,1.2,1.7);
  } else if(name==='saucer') {
    for(let i=0;i<9;i++) tone(i*.4,i%2?620:480,i%2?480:620,.4,.1);
  } else if(name==='crate') {
    [880,1175].forEach((f,i)=>tone(i*.13,f,f,.16,.13,'triangle'));
  } else if(name==='reload') {
    // The magazine drops out.
    tick(0,1500,.3); air(.03,'bandpass',1700,900,.09,.5,1.5); tick(.13,800,.22);
  } else if(name==='loaded') {
    // It clicks in, then the slide runs home.
    tick(0,1100,.34); tick(.09,2300,.4);
  } else if(name==='plane') {
    for(let i=0;i<24;i++) tone(i*.09,112,98,.1,.13*Math.sin(Math.PI*(i+1)/25),'sawtooth');
  } else if(name==='float') {
    [392,523,659,880].forEach((f,i)=>tone(i*.22,f,f*1.02,1.1,.09));
  } else if(name==='hole') {
    tone(0,190,38,2.4,.45); air(0,'bandpass',900,140,2.4,.6,1.2,.5);
  } else if(name==='geese') {
    for(const [at,f] of [[0,430],[.22,390],[.62,450],[.8,400],[1.3,420]]) { tone(at,f,f*.8,.12,.09,'sawtooth'); air(at,'bandpass',1000,800,.11,.14,4); }
  } else if(name==='aurora') {
    [523,784,1175].forEach((f,i)=>tone(i*.35,f,f*1.005,2,.06));
  } else if(name==='stars') {
    for(let i=0;i<7;i++) tone(i*.28,2600-i*120,1500,.3,.05);
  } else if(name==='sleigh') {
    // Bells in a trot, then three merry notes.
    for(let i=0;i<16;i++) { air(i*.19,'highpass',5200,6400,.07,.2*(i%2?.6:1),3); tone(i*.19,2637,2600,.1,.035); }
    [392,330,262].forEach((f,i)=>tone(.5+i*.34,f/2,f/2.1,.24,.22,'triangle'));
  } else if(name==='blizzard') {
    air(0,'bandpass',500,1500,3,.5,1.4,1); air(.6,'bandpass',1800,600,3.4,.34,2.5,1);
  } else if(name==='herd') {
    for(let i=0;i<22;i++) tick(i*.15+(i%3)*.03,420+i%4*90,.13);
  } else if(name==='boss') {
    // A heavy brass call, lower each time, over a roll of drums.
    send.gain.value=.5;
    for(const [at,f,long] of [[0,196,.3],[.34,185,.3],[.68,147,1.1]]) { tone(at,f,f*.98,long,.3,'sawtooth'); tone(at,f/2,f*.49,long,.35,'triangle'); }
    for(let i=0;i<10;i++) tone(i*.13,95,60,.12,.2+.03*i);
  } else if(name==='bossThrow') {
    air(0,'bandpass',500,1900,.24,.7,1.4,.1); tone(.02,260,520,.16,.12,'triangle');
  } else if(name==='bossHit') {
    air(0,'bandpass',1300,700,.06,1,1.4); tone(0,230,95,.16,.5,'triangle'); tone(0,620,480,.07,.16,'square');
  } else if(name==='shotHit') {
    tick(0,1900,.35); tone(0,880,860,.2,.16,'triangle');
  } else if(name==='shotDown' || name==='shotPop') {
    air(0,'bandpass',1700,420,.16,.9,1); tone(0,300,90,.13,.4); tone(.05,988,1319,.14,.16,'triangle');
  } else if(name==='shotLost') {
    send.gain.value=.5;
    air(0,'lowpass',2200,90,.5,1.6); tone(0,140,40,.4,1); tone(.06,280,110,.35,.25,'sawtooth');
  } else if(name==='bossDown') {
    send.gain.value=.5;
    air(0,'lowpass',2600,90,.7,1.4); tone(0,620,120,.7,.25,'sawtooth');
    [523,659,784,1047,1319].forEach((f,i)=>tone(.25+i*.1,f,f,i===4?.7:.16,.24,'triangle'));
  } else if(name==='bossFled') {
    // It laughs at us.
    for(let i=0;i<5;i++) tone(i*.15,330-i*22,250-i*20,.11,.26,'sawtooth');
  } else if(name==='crateHit' || name==='planeHit' || name==='presentHit') {
    [1047,1319,1568,2093].forEach((f,i)=>tone(i*.06,f,f,.24,.14,'triangle'));
  } else if(name==='close') {
    // Saved at the last moment: a quick breath upwards, then a clear bell.
    air(0,'bandpass',500,2600,.12,.3,1.5);
    tone(.07,1175/vary,1175/vary,.4,.17); tone(.07,1760/vary,1760/vary,.3,.1);
  } else if(name==='combo') {
    [587,784,1175].forEach((f,i)=>tone(i*.07,f/vary,f/vary,.2,.15,'triangle'));
  } else if(name==='comboLost') {
    [392,294].forEach((f,i)=>tone(i*.11,f/vary,f*.94/vary,.18,.16,'triangle'));
  } else if(name==='gold') {
    [1319,1760,2217,2637].forEach((f,i)=>tone(i*.05,f/vary,f/vary,.35,.1));
  } else if(name==='miss') {
    send.gain.value=.35;
    shatter(9,.24,1.3);
    tone(0,150,62,.14,.4);
  } else if(name==='bombSafe') {
    // Far away: dull, and the hills answer longer than the bang lasts.
    send.gain.value=.9;
    air(0,'lowpass',900,60,.7,1.1);
    tone(0,95,30,.5,.8);
    tone(0,210,60,.14,.3,'triangle');
  } else if(name==='beat') {
    send.gain.value=.05;
    for(const at of [0,.2]) { tone(at,at?92:110,55,.13,.35); tone(at,at?190:220,110,.07,.08,'triangle'); }
  } else if(name==='over') {
    // In step with the picture: two words drop, the big clay breaks, the tune falls or rises.
    send.gain.value=.35;
    tone(.42,120,55,.16,.5); tone(.52,105,48,.18,.5);
    const crack=now+.78;
    for(let i=0;i<14;i++) {
      const at=crack-now+.4*(i/14)**1.6, f=900+Math.random()*2600;
      air(at,'bandpass',f,f*.8,.1,1.6*(1-.6*i/14),3);
    }
    tone(.78,130,40,.3,.6);
    (record?[523,659,784,1047]:[392,330,262]).forEach((f,i)=>tone(1.02+i*(record?.1:.17),f/vary,f/vary,record&&i===3?.5:.26,.2,'triangle'));
  } else if(name==='start') {
    tick(0,1300,.4); tick(.09,2100,.45);
    tone(.16,440/vary,440/vary,.16,.28,'triangle'); tone(.26,660/vary,660/vary,.3,.28,'triangle');
  } else if(name==='equip') {
    tick(0,1100,.5); tick(.1,1900,.5);
    tone(.18,1320/vary,1320/vary,.45,.3); tone(.18,1980/vary,1980/vary,.3,.12);
  } else if(name==='level') {
    [523,659,784,1047].forEach((f,i)=>tone(i*.09,f/vary,f/vary,i===3?.6:.14,.28,'triangle'));
    tone(.27,2093/vary,2093/vary,.5,.1);
  } else if(name==='swap') {
    tick(0,1400,.35); tick(.07,2200,.4);
  } else if(name==='tap') tick(0,1900,.3);
}
