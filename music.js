// The music, played by the game itself from simple waves. In A major, like the notes of the hits, so that every shot fits in.
const A=[0,4,7], E=[-5,-1,2], F=[-3,0,4], D=[-7,-3,0]; // chords, in semitones from A
const _=null;
// chords: one for each bar. lead: eight eighths for each bar, semitones from A 440. bass: which eighths sound, 1 the root and 5 the fifth.
// bell: played on bells. place: only heard there.
export const TUNES=[
  {id:'champs',label:'Grands champs',bpm:98,chords:[A,E,F,D,A,E,F,D],bass:[1,_,_,1,_,_,5,_],lead:[
    [4,_,4,7,_,9,7,_],[7,_,4,2,_,_,2,4],[4,_,0,-3,_,0,4,_],[2,_,_,0,2,_,4,_],
    [7,_,7,9,_,12,9,_],[7,_,4,2,_,4,7,_],[9,_,7,4,_,2,0,_],[2,_,4,_,2,_,_,_]]},
  {id:'soir',label:'Route du soir',bpm:106,chords:[F,D,A,E,F,D,A,E],bass:[1,_,1,_,_,1,_,5],lead:[
    [0,_,_,4,_,2,0,_],[-3,_,0,_,2,_,_,_],[4,_,_,7,_,4,2,_],[2,_,4,2,_,_,_,_],
    [9,_,_,7,_,4,7,_],[9,_,7,_,4,_,_,_],[4,7,4,2,_,0,_,_],[2,_,_,_,2,_,0,2]]},
  {id:'bal',label:'Bal du village',bpm:116,chords:[A,A,D,E,A,A,D,E],bass:[1,_,5,_,1,_,5,_],lead:[
    [0,4,7,4,9,7,4,_],[0,4,7,4,2,_,_,_],[9,12,9,7,9,_,7,_],[7,_,4,2,_,2,4,_],
    [0,4,7,4,9,7,12,_],[12,9,7,4,7,_,_,_],[9,_,9,7,4,_,2,_],[2,4,2,_,0,_,_,_]]},
  {id:'neige',label:'Première neige',bpm:92,bell:true,place:'north',chords:[A,F,D,E,A,F,D,E],bass:[1,_,_,_,5,_,_,_],lead:[
    [12,_,_,7,_,_,4,_],[9,_,_,4,_,_,0,_],[9,_,7,4,_,2,_,_],[2,_,4,7,_,_,_,_],
    [12,_,_,14,_,12,7,_],[9,_,12,9,_,4,_,_],[7,_,4,2,_,0,_,_],[2,_,_,4,2,_,_,_]]},
  {id:'traineau',label:'En traîneau',bpm:120,bell:true,place:'north',chords:[A,D,A,E,A,D,E,A],bass:[1,_,5,_,1,_,5,_],lead:[
    [7,_,4,7,_,4,7,9],[9,_,7,9,_,_,12,_],[7,9,7,4,_,2,0,_],[2,_,2,4,2,_,_,_],
    [7,_,4,7,_,9,12,_],[14,_,12,9,_,7,9,_],[7,4,2,4,7,_,2,_],[0,_,4,_,0,_,_,_]]},
  {id:'polaire',label:'Nuit polaire',bpm:100,bell:true,place:'north',chords:[F,A,D,E,F,A,D,E],bass:[1,_,_,1,_,1,_,_],lead:[
    [_,_,4,_,9,_,7,_],[4,_,_,_,2,_,0,_],[_,_,0,_,4,_,2,_],[-3,_,_,_,2,_,_,_],
    [_,_,4,9,_,12,_,9],[7,_,_,4,_,_,2,_],[4,_,2,0,_,-3,0,_],[2,_,_,_,_,_,_,_]]}
];
export const LEVELS=4; // 0 at home, 1 in the game, 2 and 3 as the hits in a row add up
export const pace=(tune,level)=>tune.bpm*(level===3?1.1:level===2?1.04:1);

// What sounds on a sixteenth: [voice, semitones, seconds, volume].
export function notesAt(tune,step,level) {
  const out=[], beat=60/pace(tune,level), at=step%16, bar=Math.floor(step/16)%8, chord=tune.chords[bar], eighth=at/2;
  if(!at) for(const n of chord) out.push(['pad',n-12,beat*4,level?.035:.045]);
  if(at%2===0) {
    if(level || at%4===0) out.push(['pluck',chord[[0,1,2,1][eighth%4]]+(eighth>3 && eighth%2?12:0),.35,level?.07:.09]);
    const n=tune.lead[bar][eighth];
    if(n!==_ && (level || Math.floor(step/128)%2===0)) {
      out.push([tune.bell?'bell':'lead',n,tune.bell?.9:level?.42:.8,[.1,.16,.18,.19][level]]);
      if(level===3) out.push(['lead',n+12,.25,.06]);
    }
    const b=level && tune.bass[eighth];
    if(b) out.push(['bass',chord[0]-12+(b===5?7:0)-(chord[0]===0?12:0),beat*.45,.24]);
  }
  if(tune.bell && level && at%4===0) out.push(['jingle',0,.07,at%8?.05:.08]);
  if(level===1 && at%8===4) out.push(['hat',0,.04,.05]);
  if(level>1) {
    if(at%8===0 || level===3 && at===10) out.push(['kick',0,.16,.34]);
    if(at%8===4) out.push(['snare',0,.13,level===3?.17:.12]);
    if(level===3 || at%4===2) out.push(['hat',0,at%4===2?.06:.03,at%4===2?.07:.035]);
  }
  return out;
}

const hz=n=>440*2**(n/12);
export function createMusic(bus,volume=.4) {
  const {ac}=bus, out=ac.createGain(), soft=ac.createBiquadFilter();
  out.gain.value=0;
  soft.type='lowpass'; soft.frequency.value=5200; // room above for the shots
  soft.connect(out).connect(bus.master);
  const envelope=(at,seconds,loud,attack)=>{
    const g=ac.createGain();
    g.gain.setValueAtTime(.0001,at);
    g.gain.exponentialRampToValueAtTime(loud,at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    g.connect(soft);
    return g;
  };
  const wave=(type,f,at,seconds,to,bend)=>{
    const o=ac.createOscillator();
    o.type=type;
    o.frequency.setValueAtTime(f,at);
    if(bend) o.frequency.exponentialRampToValueAtTime(bend,at+seconds);
    o.connect(to); o.start(at); o.stop(at+seconds+.02);
  };
  const hiss=(type,f,at,seconds,loud)=>{
    const s=ac.createBufferSource(), q=ac.createBiquadFilter();
    s.buffer=bus.hiss; s.loop=true;
    q.type=type; q.frequency.value=f;
    s.connect(q).connect(envelope(at,seconds,loud,.002));
    s.start(at,Math.random()*.5); s.stop(at+seconds+.02);
  };
  const voices={
    pad(f,at,s,v) { const g=envelope(at,s*1.15,v,s*.3); wave('triangle',f,at,s*1.15,g); wave('triangle',f*1.006,at,s*1.15,g); },
    pluck(f,at,s,v) { wave('triangle',f,at,s,envelope(at,s,v,.004)); },
    lead(f,at,s,v) { wave('triangle',f,at,s,envelope(at,s,v,.006)); wave('square',f,at,s*.5,envelope(at,s*.5,v*.16,.004)); },
    bass(f,at,s,v) { wave('triangle',f,at,s,envelope(at,s,v,.006)); wave('square',f,at,s*.6,envelope(at,s*.6,v*.18,.005)); }, // the square is what a phone can play of it
    kick(f,at,s,v) { wave('sine',150,at,s,envelope(at,s,v,.002),46); },
    snare(f,at,s,v) { hiss('bandpass',1900,at,s,v); wave('triangle',210,at,s*.6,envelope(at,s*.6,v*.5,.002),150); },
    bell(f,at,s,v) { wave('sine',f,at,s,envelope(at,s,v,.003)); wave('sine',f*2,at,s*.6,envelope(at,s*.6,v*.4,.002)); wave('sine',f*5,at,s*.14,envelope(at,s*.14,v*.16,.002)); },
    jingle(f,at,s,v) { hiss('bandpass',7600,at,s,v*1.6); hiss('highpass',9000,at+.03,s*.7,v*.7); },
    hat(f,at,s,v) { hiss('highpass',6500,at,s,v); }
  };
  const music={tune:TUNES[0],level:0,volume,step:0,next:0,on:false,
    // Called often: writes down the notes of the next moment.
    tick(ahead=.25) {
      if(!music.on) return;
      if(music.next<ac.currentTime) music.next=ac.currentTime+.05; // the phone slept
      while(music.next<ac.currentTime+ahead) {
        for(const [voice,n,seconds,loud] of notesAt(music.tune,music.step,music.level)) voices[voice](hz(n),music.next,seconds,loud);
        music.next+=15/pace(music.tune,music.level);
        music.step++;
      }
    },
    play() { music.on=true; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(music.volume,ac.currentTime,.15); },
    stop() { music.on=false; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0,ac.currentTime,.06); }
  };
  return music;
}
// Each tune once, in any order, then again: never the same twice running.
export function shuffled(tunes,random=Math.random) {
  let pack=[], last;
  return ()=>{
    if(!pack.length) pack=[...tunes];
    const pool=pack.filter(t=>t!==last);
    last=pool[Math.floor(random()*pool.length)];
    pack=pack.filter(t=>t!==last);
    return last;
  };
}
