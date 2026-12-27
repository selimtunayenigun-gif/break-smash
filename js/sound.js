// All sounds are made here. The songs are our own too (tools/music.py), they are fetched one at a time when needed
const voices=[];let C=null,out,eng=null,noiseB,on=true;
const mk=()=>{const n=C.sampleRate*2,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b};
/* ---------- background radio: quiet, and quieter still for a moment when something crashes ---------- */
export const SONGS=[['hurdalik','Hurdalık','rock'],['sokak','Sokak Lambası','rap'],['camkirigi','Cam Kırığı','pop'],['lastik','Lastik Yakan','rap'],['tamgaz','Tam Gaz','rock'],['sanayi','Sanayi','rap'],['yazyolu','Yaz Yolu','pop']];
const LV=[0,.27,.45];
export const Music={
  el:null,g:null,lv:1,kind:'all',now:null,bag:[],held:false,on:null,ctx:null,low:1,
  wire(c){this.ctx=c;if(this.lv)this.play()},
  gain(v,k=.4){if(this.g)this.g.gain.setTargetAtTime(v,this.ctx.currentTime,k);else if(this.el)this.el.volume=Math.min(1,v)},
  level(){return LV[this.lv]*this.low},
  set(lv,kind){const other=kind!==this.kind;this.lv=lv;this.kind=kind;if(!this.ctx)return;if(!lv){this.el?.pause();return}this.gain(this.level());if(other&&kind!=='all'&&this.now?.[2]!==kind)this.next();else this.play()},
  /* every song once before one comes again */
  next(){const l=SONGS.filter(s=>this.kind==='all'||s[2]===this.kind);this.bag=this.bag.filter(s=>l.includes(s));if(!this.bag.length){this.bag=l.slice().sort(()=>Math.random()-.5);if(this.bag.length>1&&this.bag[0]===this.now)this.bag.push(this.bag.shift())}this.now=this.bag.shift();
    if(!this.el){const e=this.el=new Audio();e.preload='auto';e.addEventListener('ended',()=>this.next());e.addEventListener('error',()=>{if((this.bad=(this.bad||0)+1)<3)setTimeout(()=>this.lv&&this.next(),4000)});e.addEventListener('playing',()=>{this.bad=0;if(this.shown!==this.now){this.shown=this.now;this.on?.(this.now[1])}});try{const s=this.ctx.createMediaElementSource(e);this.g=this.ctx.createGain();this.g.gain.value=0;s.connect(this.g);this.g.connect(this.ctx.destination)}catch{this.g=null}}
    this.el.src=new URL(`../a/m/${this.now[0]}.mp3`,import.meta.url).href;this.gain(this.level());this.go()},
  go(){if(this.held||!this.lv)return;this.el.play()?.catch(()=>{})},
  play(){if(!this.lv||this.held)return;if(!this.el)this.next();else if(this.el.paused)this.go()},
  hold(v){this.held=v;if(v)this.el?.pause();else if(this.ctx)this.play()},
  /* softer in the menu */
  room(v){this.low=v;this.gain(this.level(),.8)},
  duck(p){if(!this.g||p<.25||!this.lv)return;const t=this.ctx.currentTime,v=this.level();this.g.gain.cancelScheduledValues(t);this.g.gain.setTargetAtTime(v*(1-.7*p),t,.02);this.g.gain.setTargetAtTime(v,t+.35,.5)}
};
/* sounds with a place: left or right of the car, softer and duller far away */
let dst=null,cp;const ear={x:0,z:0,s:0,c:1},place=(x,z)=>{const dx=x-ear.x,dz=z-ear.z,d=Math.hypot(dx,dz);return {p:Math.max(-.92,Math.min(.92,(dz*ear.s-dx*ear.c)/(d+3))),g:1/(1+Math.pow(d/17,1.6)),f:700+17000*Math.exp(-d/32),d}};
const spot=()=>{const f=C.createBiquadFilter(),g=C.createGain(),p=C.createStereoPanner?.();f.type='lowpass';f.Q.value=.3;f.connect(g);if(p){g.connect(p);p.connect(out)}else g.connect(out);return {f,g,p}};
const BIRD=['toprak','su','camur','otoban'],GRIT={toprak:[1500,.8,.20,.5,34,0],camur:[340,1.6,.34,.7,5,0],su:[900,.7,.16,.5,12,0],kar:[3300,.6,.15,.35,0,0],col:[2500,.5,.17,.3,8,0],otoban:[720,1.8,.07,.05,0,18]};
export const Sound={
  hear(x,z,yaw){ear.x=x;ear.z=z;ear.s=Math.sin(yaw);ear.c=Math.cos(yaw)},
  at(x,z,f){if(!C||!on)return;const q=place(x,z);if(q.g<.03)return;const n=spot();n.f.frequency.value=q.f;n.g.gain.value=q.g;if(n.p)n.p.pan.value=q.p;dst=n.f;try{f()}finally{dst=null}},
  /* the engines of the cars around: a voice each for the nearest ones, higher while they come, lower when they are past */
  others(l){if(!eng)return;const t=C.currentTime;for(let i=0;i<2;i++){const v=voices[i]??=(()=>{const o=C.createOscillator(),n=C.createBufferSource(),h=C.createBiquadFilter(),k=C.createGain(),m=C.createGain(),q=spot();o.type='sawtooth';n.buffer=noiseB;n.loop=true;h.type='bandpass';h.frequency.value=420;h.Q.value=.6;k.gain.value=.5;m.gain.value=0;o.connect(m);n.connect(h);h.connect(k);k.connect(m);m.connect(q.f);o.start();n.start();return {o,h,m,q}})(),c=l[i];if(!c){v.m.gain.setTargetAtTime(0,t,.1);continue}
      const q=place(c.x,c.z),d=Math.max(.7,Math.min(1.5,1+c.near/70));v.m.gain.setTargetAtTime(.20*q.g*Math.min(1,.35+c.v/22),t,.06);v.o.frequency.setTargetAtTime((c.big?34:52)*(1+c.v/28)*d,t,.05);v.h.frequency.setTargetAtTime(380*d+c.v*12,t,.05);v.q.f.frequency.setTargetAtTime(Math.min(q.f,2600),t,.06);v.q.p?.pan.setTargetAtTime(q.p,t,.05)}},
  /* walls all around: what is heard comes back a moment later */
  echo(k){if(!C)return;if(!Sound.ec){if(k<.02)return;const d=C.createDelay(.3),f=C.createGain(),w=C.createGain(),l=C.createBiquadFilter();d.delayTime.value=.085;f.gain.value=.48;w.gain.value=0;l.type='lowpass';l.frequency.value=1800;out.connect(l);l.connect(w);w.connect(d);d.connect(f);f.connect(d);d.connect(cp);Sound.ec=w}Sound.ec.gain.setTargetAtTime(k*.5,C.currentTime,.08)},
  whoosh(k){this.noise('bandpass',900,240,.32,.42*k,.7)},
  worm(up){this.tone('sawtooth',up>0?46:74,up>0?88:30,1.5,.30);this.tone('square',31,24,2.1,.22);this.noise('lowpass',up>0?260:520,70,2.2,.9);this.noise('bandpass',up>0?300:620,up>0?760:170,1.3,.42,2.2)},
  get on(){return on},set(v){on=v;if(out)out.gain.setTargetAtTime(v?.8:0,C.currentTime,.05)},
  init(){if(C){if(C.state==='suspended')C.resume().catch(()=>{});return}try{C=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
    cp=C.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;out=C.createGain();out.gain.value=on?.8:0;out.connect(cp);cp.connect(C.destination);Music.wire(C);noiseB=mk();
    const g=C.createGain(),f=C.createBiquadFilter(),sh=C.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;c[i]=Math.tanh(x*2.6)}sh.curve=c;g.gain.value=0;f.type='lowpass';f.frequency.value=500;const o=['sawtooth','square','sawtooth'].map((t,i)=>{const a=C.createOscillator(),k=C.createGain();a.type=t;a.detune.value=[0,-9,11][i];k.gain.value=[.34,.2,.24][i];a.connect(k);k.connect(sh);a.start();return a});sh.connect(f);f.connect(g);g.connect(out);
    const loop=(type,fr,q)=>{const s=C.createBufferSource(),h=C.createBiquadFilter(),k=C.createGain();s.buffer=noiseB;s.loop=true;h.type=type;h.frequency.value=fr;h.Q.value=q;k.gain.value=0;s.connect(h);h.connect(k);k.connect(out);s.start();return {h,k}};
    eng={o,g,f,wind:loop('bandpass',500,.4),road:loop('lowpass',240,.6),skid:loop('bandpass',900,1.4),rain:loop('highpass',3200,.3),water:loop('bandpass',700,.5),scrape:loop('bandpass',2300,3),fire:loop('lowpass',380,.8),grit:loop('bandpass',1500,.8),sea:loop('lowpass',520,.4)}},
  suspend(){Music.hold(true);C?.suspend?.().catch(()=>{})},resume(){C?.resume?.().catch(()=>{});Music.hold(false)},
  /* every frame */
  drive(o){if(!eng||!isFinite(o.rpm+o.v))return;const t=C.currentTime,s=(p,v,k=.06)=>p.setTargetAtTime(v,t,k);const r=o.rpm;const hz=26+r*88;const mis=o.sick>.4&&Math.random()<o.sick*.25?.6:1;s(eng.o[0].frequency,hz*mis,.03);s(eng.o[1].frequency,hz*.5*mis,.03);s(eng.o[2].frequency,hz*1.503*mis,.03);s(eng.f.frequency,260+r*1500+o.gas*900);s(eng.g.gain,o.live?(.10+.11*o.gas+.05*r)*mis:0,.05);
    s(eng.wind.k.gain,Math.min(.16,o.v*o.v*.00010));s(eng.road.k.gain,o.ground?Math.min(.4,o.v*.010)*o.rough:0);s(eng.skid.k.gain,o.skid*.16);s(eng.skid.h.frequency,o.hard?1050:420);s(eng.rain.k.gain,o.rain*.055);s(eng.water.k.gain,o.water*.4);s(eng.scrape.k.gain,o.scrape*.22);s(eng.fire.k.gain,o.fire*.3);this.under(o,s,t);this.around(o,s,t)},
  /* what the tyres roll on. Each ground: tone, how narrow, how loud, how unsteady, loose stones that knock against the floor */
  under(o,s,t){const G=GRIT[o.kind]||GRIT.toprak,v=o.ground&&!o.over?Math.min(1,o.v/26):0,w=1+G[3]*(Math.random()-.5);s(eng.grit.h.frequency,G[0]*(.75+.5*v)*w,.04);s(eng.grit.h.Q,G[1],.2);s(eng.grit.k.gain,v*(.35+.65*v)*G[2]*w,.03);
    if(v>.15&&Math.random()<G[4]*v*o.dt){const f=1500+Math.random()*3600;this.noise('bandpass',f,f*.7,.03+Math.random()*.04,.05+.13*v*Math.random(),3)}
    /* the joints of the motorway: tock, tock */if(G[5]&&v>.1){const j=Math.floor(o.z/G[5]);if(j!==this.jn){this.jn=j;this.noise('lowpass',240,90,.06,.10+.14*v,1.2);this.noise('lowpass',200,80,.06,.08+.10*v,1.2,Math.min(.3,2.7/o.v))}}},
  /* the land itself: waves, birds by day, crickets by night, wind over the snow */
  around(o,s,t){const q=o.calm;s(eng.sea.k.gain,o.sea?q*(.10+.07*Math.sin(t*.55)+.04*Math.sin(t*.93+1)):o.kind==='kar'?q*(.05+.04*Math.sin(t*.4)*Math.sin(t*1.1)):0,.3);s(eng.sea.h.frequency,o.sea?430+190*Math.sin(t*.55-.5):330+110*Math.sin(t*.7),.3);
    if(q<.05||(this.bt=(this.bt||2)-o.dt)>0)return;const a=Math.random()*6.283,x=ear.x+Math.cos(a)*14,z=ear.z+Math.sin(a)*14;
    if(o.night>.5){if(o.kind==='kar'||o.kind==='col'&&Math.random()<.5){this.bt=2;return}const f=3900+Math.random()*700;this.at(x,z,()=>{for(let i=0;i<3+Math.random()*4;i++)for(let j=0;j<3;j++)this.tone('sine',f,f*.99,.028,.030*q,i*.21+j*.034)});this.bt=.7+Math.random()*2}
    else if(!BIRD.includes(o.kind)||o.rain>.3)this.bt=2;else{const f=2300+Math.random()*2100,n=2+(Math.random()*5|0),u=Math.random()<.5?1.28:.78,d=.07+Math.random()*.09;this.at(x,z,()=>{for(let i=0;i<n;i++)this.tone('sine',f*(1+.06*(i%2)),f*u,d*.85,.045*q,i*d*1.35)});this.bt=1+Math.random()*4}},
  quiet(){for(const v of voices)v?.m.gain.setTargetAtTime(0,C.currentTime,.1);if(eng)for(const k of [eng.g,...['wind','road','skid','rain','water','scrape','fire','grit','sea'].map(x=>eng[x].k)])k.gain.setTargetAtTime(0,C.currentTime,.1)},
  noise(type,f0,f1,T,g,q=.7,delay=0){if(!C||!on)return;const t=C.currentTime+delay,s=C.createBufferSource(),h=C.createBiquadFilter(),k=C.createGain();s.buffer=noiseB;h.type=type;h.Q.value=q;h.frequency.setValueAtTime(f0,t);h.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+T);k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(.0008,t+T);s.connect(h);h.connect(k);k.connect(dst||out);s.start(t,Math.random()*1.5);s.stop(t+T+.02)},
  tone(type,f0,f1,T,g,delay=0){if(!C||!on)return;const t=C.currentTime+delay,s=C.createOscillator(),k=C.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+T);k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(.0008,t+T);s.connect(k);k.connect(dst||out);s.start(t);s.stop(t+T+.02)},
  crash(p){p=Math.min(1,p);Music.duck(p);this.tone('sine',110+40*p,32,.35+.25*p,.75*p+.15);this.noise('lowpass',2600*p+500,140,.4+.45*p,.75*p+.12);this.noise('bandpass',1700,600,.22,.5*p,1.5);for(let i=0;i<2+p*5;i++){const f=380+Math.random()*2400;this.tone(i%2?'triangle':'square',f,f*.93,.12+Math.random()*.35,.045*p+.012,Math.random()*.16)}},
  glass(k=1){this.noise('highpass',3800,6500,.35,.3*k);for(let i=0;i<9;i++)this.tone('sine',2600+Math.random()*5200,2400+Math.random()*4000,.08+Math.random()*.2,.035*k,Math.random()*.4)},
  clank(k=1){for(let i=0;i<4;i++){const f=240+Math.random()*900;this.tone('square',f,f*.9,.10+Math.random()*.12,.05*k,i*.05+Math.random()*.05)}this.noise('bandpass',1500,500,.12,.2*k,2)},
  boom(){this.tone('sine',90,22,1.2,1);this.noise('lowpass',1800,60,1.5,1)},thunder(){this.noise('lowpass',420,45,3.2,.5,.6,.35);this.noise('lowpass',900,90,.5,.35,.6,.3)},splash(k){this.noise('bandpass',1100,300,.55,.4*k,.5)},
  fix(){[0,.09,.18].forEach((d,i)=>{this.tone('square',900+i*260,860+i*250,.07,.10,d);this.noise('bandpass',2600,1800,.06,.18,3,d)});[523,784,1046].forEach((f,i)=>this.tone('triangle',f,f,.22,.12,.28+i*.07))},siren(){for(let i=0;i<3;i++){this.tone('square',620,940,.28,.035,i*.56);this.tone('square',940,620,.28,.035,i*.56+.28)}},coin(){this.tone('triangle',880,880,.08,.12);this.tone('triangle',1320,1320,.2,.12,.07)},click(){this.tone('square',300,180,.05,.06)},nitro(){this.noise('bandpass',500,2400,.8,.35,.8)},win(){[523,659,784,1046].forEach((f,i)=>this.tone('triangle',f,f,.3,.16,i*.11))},lose(){[330,262,196].forEach((f,i)=>this.tone('sawtooth',f,f*.97,.35,.07,i*.18))},beep(h){this.tone('square',h?880:440,h?880:440,h?.4:.14,.1)}
};
