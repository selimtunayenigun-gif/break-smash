// Music in layers and the sound of the car. The song opens up with the flow of the driving.
import {S,save} from './save.js';
import {clamp,lerp,sstep} from './road.js';
import {FX} from './efekt.js';
import {Car,KIND} from './motor.js';
/* kind and length of the loop; layers: rhythm, bass, chords, melody, everything */
export const SONGS={viraj:{n:'Son Viraj',k:'rock',len:61.600000,bars:40},yaz:{n:'Yaz Işığı',k:'pop',len:65.071111,bars:32},kopru:{n:'Taş Köprü',k:'rock',len:65.071111,bars:32},neon:{n:'Gece Neon',k:'pop',len:60.952381,bars:32},bogaz:{n:'Boğaz Hattı',k:'funk',len:66.2,bars:32}};
const PRE=.25,LV=[[-1,-.5],[.07,.20],[.24,.42],[.45,.64],[.72,.88]],LOW=[.85,.75,.62,.42,0],MENU=[.62,.80,.90,.80,.25];
let ac=null,mg,sg,lp,out,buf={},node=null,snd=null,song=null,mode='menu',duck=1,fv=0,dip=0,raw={};
const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
function get(id){for(let k=1;k<=5;k++)raw[id+k]??=fetch(`./a/m/${id}_${k}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null)}
/* the songs of the chosen kind go round; a new one for every race */
const list=()=>{const l=Object.keys(SONGS).filter(id=>S.mus==='mix'||SONGS[id].k===S.mus);return l.length?l:Object.keys(SONGS)};
const after=id=>{const l=list();return l[(l.indexOf(id)+1)%l.length]};
export const now=()=>SONGS[want]?.n||'';
export function next(){if(ac)play(after(want))}
export function kind(){if(ac&&!list().includes(want))next()}
export function startAudio(){   // inside the first tap
  if(ac){ac.resume?.();return}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  try{ac=new A({latencyHint:'interactive'});out=ac.createDynamicsCompressor();out.threshold.value=-9;out.knee.value=8;out.ratio.value=6;out.attack.value=.004;out.release.value=.16;out.connect(ac.destination);
    mg=ac.createGain();sg=ac.createGain();lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.Q.value=.6;lp.connect(mg);mg.gain.value=0;mg.connect(out);sg.connect(out);volume();ac.resume?.();motor();const l=list();play(l[S.sng%l.length|0]);S.sng=(S.sng|0)+1;save()}catch(e){ac=null;return}
  const L=Object.keys(FX);const go=()=>{const n=L.shift();if(!n)return;const o=FX[n](32000),b=ac.createBuffer(1,o.length,32000);b.copyToChannel(o,0);buf[n]=b;setTimeout(go,12)};go();
}
document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume()});
for(const e of ['touchend','pointerup','keydown'])addEventListener(e,()=>{if(ac&&ac.state!=='running')ac.resume?.()},{passive:true});
export function volume(){if(!ac)return;const t=ac.currentTime;mg.gain.setTargetAtTime(S.vol.m*S.vol.m*1.25*duck,t,.10);sg.gain.setTargetAtTime(S.vol.s*S.vol.s*1.15,t,.05)}
export function setDuck(v){duck=v;volume();tone()}
/* ---- the song ---- */
async function decode(a){const f=c=>new Promise((y,n)=>{const p=c.decodeAudioData(a.slice(0),y,n);p?.then?.(y,n)});try{return await f(new Off(1,8,32000))}catch{return f(ac)}}
let want=null;
const drop=o=>{const t=ac.currentTime;for(const g of o.g)g.gain.setTargetAtTime(0,t,.09);setTimeout(()=>{for(const q of o.s){try{q.stop()}catch{}q.disconnect();q.buffer=null}for(const g of o.g)g.disconnect()},520)};
/* the files first, then the old song leaves, then the new one is unpacked: never two songs in memory */
export async function play(id){
  if(want===id||!SONGS[id])return;want=id;get(id);const q=SONGS[id],R=[];for(let k=1;k<=5;k++)R.push(await raw[id+k]);for(let k=1;k<=5;k++)raw[id+k]=null;
  if(want!==id)return;if(R.includes(null)||R.includes(undefined)){want=song?.id||null;return}
  if(song){drop(song);song=null;await new Promise(y=>setTimeout(y,560));if(want!==id)return}
  const B=[];try{for(let k=0;k<5;k++){B.push(await decode(R[k]));R[k]=null;if(want!==id)return}}catch{if(want===id)want=null;return}
  const me={id,g:[],s:[]},t=ac.currentTime+.12,s0=PRE+.03;song=me;me.t0=t;B.forEach(b=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=s0;s.loopEnd=s0+q.len;g.gain.value=0;s.connect(g).connect(lp);s.start(t,s0);me.s.push(s);me.g.push(g)});me.on=true;tone(true);
  setTimeout(()=>{if(want===id)get(after(id))},9000)}
/* where in the bar the song is: 0..4 beats; -1 when nothing plays */
export function beat(){if(!song?.on||!ac)return -1;const q=SONGS[song.id],t=ac.currentTime-song.t0-(ac.outputLatency||0);return t<0?-1:(t/q.len*q.bars*4)%4}
function tone(now){
  if(!song?.on)return;const t=ac.currentTime,drv=mode==='drive',v=drv?fv:0;
  for(let k=0;k<5;k++){const g=drv?LOW[k]+(1-LOW[k])*(k?sstep(LV[k][0],LV[k][1],v):v):MENU[k];song.g[k].gain.setTargetAtTime(g,t,now?.6:(g>.5?.22:.35))}
  const f=(drv?lerp(7000,18000,sstep(.05,.5,v)):6500)*(1-dip*.93)*(duck<1?.22:1);lp.frequency.setTargetAtTime(clamp(f,180,17000),t,dip>.5?.03:.14)}
let ft=0;
/* v 0..1 from the driving, called every frame; new layers come in on the beat */
export function flow(v,reset){if(!ac)return;if(reset){fv=0;dip=0;tone(true);return}if(v<fv-.10)dip=Math.min(1,(fv-v)*2.6+.2);const b=beat(),up=v>fv;if(!up||b<0||(b%2)<.10||Math.abs(v-fv)>.5)fv=v;dip=Math.max(0,dip-.016*.9);if((ft=(ft+1)%4)===0||dip>.9)tone()}
export function scene(m){mode=m;if(m!=='drive'){fv=0;dip=0}if(!ac)return;tone(true)}
export function sfx(n,v=1,rate=1){if(!ac||!buf[n]||S.vol.s<=0)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=rate*(n==='hit'||n==='smash'||n==='land'?.92+Math.random()*.18:1);g.gain.value=v*.62;s.connect(g).connect(sg);s.start()}
/* ---- the car ---- */
async function motor(){
  try{if(!ac.audioWorklet)throw 0;await ac.audioWorklet.addModule(new URL('./motor.js',import.meta.url).href);node=new AudioWorkletNode(ac,'araba',{numberOfInputs:0,outputChannelCount:[2]});snd=m=>node.port.postMessage(m)}
  catch{const c=new Car(ac.sampleRate);node=ac.createScriptProcessor(1024,0,2);node.onaudioprocess=e=>{const o=e.outputBuffer;c.render(o.getChannelData(0),o.getChannelData(1),o.length)};snd=m=>c.msg(m)}
  node.connect(sg);if(last)snd({id:last})}
let last=null;const ED=[0,.28,.44,.60,.76,.92,1.6];
export function engine(c,g){
  if(!snd)return;if(!c){snd({on:0,r:[]});return}if(last!==c.id){last=c.id;snd({id:c.id})}
  for(const e of c.snd||[])snd(e);if(c.snd)c.snd.length=0;const T=c.T,cam=g.cam,r=[];
  /* the two loudest rivals, with their place and the pitch of their passing */
  for(const o of g.cars){if(o===c||o.dead>0||!KIND[o.id])continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d>62)continue;const V=o.S.v,x=clamp(o.spd/V,0,1.3);let k=1;while(k<6&&x>ED[k])k++;const rev=o.hold>0?.2+.35*Math.abs(Math.sin(g.t*3+o.x)):k===1?lerp(.16,.95,x/ED[1]):lerp(.62,.96,(x-ED[k-1])/(ED[k]-ED[k-1])),vr=((o.vx-c.vx)*dx+(o.vz-c.vz)*dz)/Math.max(3,d),pan=clamp((dx*Math.cos(g.cy)-dz*Math.sin(g.cy))/Math.max(6,d)*-1,-1,1)*.8;r.push([o.id,rev*(1-clamp(vr/150,-.25,.25)),o.gas?.9:.1,.62/(1+(d/9)*(d/9)),pan,8000])}
  r.sort((a,b)=>b[3]-a[3]);r.length=Math.min(2,r.length);const dead=c.dead>0;
  snd({on:dead?0:1,rpm:c.air?Math.min(1.02,c.rpm+.10*c.thr):c.rpm,red:T.red,thr:c.thr,cut:c.shT>0?1:0,spool:c.spool,sq:c.air?0:Math.max(c.sq,c.drift?.72:0),spin:c.spin,v:c.spd,off:!c.air&&(c.kind===2||c.kind===3)?1:0,wet:g.wetK||0,rough:Math.min(1,c.rough*1.4),nit:c.nit||c.boost>0?1:0,air:c.air?1:0,in:g.camMode===1?.7:0,r})}
export const ready=()=>!!ac;export const state=()=>({ac:ac?.state,node:!!snd,worklet:!!node?.port,song:song?.on||false,id:song?.id,want,g:song?.g?.map(x=>+x.gain.value.toFixed(2)),fx:Object.keys(buf).length,fv});
