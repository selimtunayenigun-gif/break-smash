// What the player owns and has done; kept on this device
import {CARS,DEF,FIRST,SLOTS} from './cars.js';
const KEY='dm0.save.1';
const fresh=()=>({v:1,cash:600,won:0,gen:0,at:0,med:{},cb:{},lost:{},car:'sivri',own:{sivri:{cfg:FIRST(),has:{sp1:1}}},ch:0,seen:0,star:{},coin:{},cam:{},best:{},jobs:0,wrecks:0,drift:0,vol:{m:.75,s:.85},mus:'mix',sng:0,k:1,q:'oto',radio:{},look:0,mini:1,opened:['sivri']});
export const S=fresh();
let ok=true;
const take=d=>{if(!d||d.v!==1)return false;Object.assign(S,fresh(),JSON.parse(JSON.stringify(d)));S.vol={...fresh().vol,...d.vol};for(const id in S.own){if(!CARS[id]||CARS[id].npc){delete S.own[id];continue}S.own[id].cfg={...DEF(),...S.own[id].cfg};S.own[id].has??={}}if(!S.own.sivri)S.own.sivri={cfg:FIRST(),has:{sp1:1}};if(!S.own[S.car])S.car=Object.keys(S.own)[0];return true};
try{take(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{ok=false}
let t=0;
export function save(now){clearTimeout(t);S.at=Date.now();push();const f=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{ok=false}};if(now)f();else t=setTimeout(f,250)}
export const canSave=()=>ok;
export function wipe(){const v=S.vol,mus=S.mus,g=(S.gen||0)+1;for(const k in S)delete S[k];Object.assign(S,fresh(),{vol:v,mus,gen:g});save(true)}
/* every coin comes in here: won only grows, so it tells which of two saves is further */
export function earn(n){S.cash+=n;S.won=(S.won||0)+n}
/* the same save on the player's own account, private to them; without it the device copy is enough */
let doc=null,busy=false,dirty=false,pt=0;
const newer=(a,b)=>(a.gen||0)-(b.gen||0)||(a.won||0)-(b.won||0)||(a.ch||0)-(b.ch||0)||(a.at||0)-(b.at||0);
export const onAccount=()=>!!doc;
function push(){if(!doc)return;dirty=true;clearTimeout(pt);pt=setTimeout(send,1500)}
async function send(){if(!doc||busy||!dirty)return;busy=true;dirty=false;try{await doc.set(JSON.parse(JSON.stringify(S)))}catch{dirty=true;clearTimeout(pt);pt=setTimeout(send,20000)}busy=false;if(dirty)push()}
export async function account(changed){
  if(!window.claude?.use)return;try{
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const d=db.collection('data/users/'+id).doc('kayit');
    let s=await d.get();for(let i=0;s.metadata?.fromCache&&i<4;i++){await new Promise(r=>setTimeout(r,1500));s=await d.get()}if(s.metadata?.fromCache)return;
    doc=d;const far=s.exists?s.data():null;if(far&&far.v===1&&newer(far,S)>0){take(far);try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}changed?.()}else if(!far||newer(S,far)>0)push();
  }catch{}
}
/* the car to save up for: the cheapest one on sale, else the next one a race opens */
export function nextCar(){const l=Object.keys(CARS).filter(id=>!CARS[id].npc&&CARS[id].price&&!S.own[id]).sort((a,b)=>CARS[a].price-CARS[b].price);return l.find(open)||l[0]||null}
addEventListener('pagehide',()=>{save(true);send()});document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});
export const money=n=>Math.round(n).toLocaleString('tr-TR');
export const mine=()=>S.own[S.car];
/* which cars the gallery shows: finished chapters open them */
export const open=id=>S.ch>=(CARS[id].ch||0)||!!S.own[id];
export function buyCar(id){const c=CARS[id];if(S.own[id]||!open(id)||S.cash<c.price)return false;S.cash-=c.price;S.own[id]={cfg:DEF(),has:{}};S.car=id;save();return true}
export function giveCar(id){if(!S.own[id])S.own[id]={cfg:DEF(),has:{}};save()}
const kf=id=>Math.max(1,Math.pow(CARS[id].price/9000+.4,.38));   // parts of better cars cost more
export const partPrice=(id,slot,i)=>Math.round(SLOTS[slot][2][i]*kf(id)/50)*50;
export const PERF={eng:['Motor','Son hız ve çekiş',1400],tyr:['Lastik','Yol tutuş',1100],nit:['Nitro tüpü','Daha uzun nitro',1000],arm:['Gövde','Daha zor patlarsın',900]};
export const perfPrice=(id,k,l)=>Math.round(PERF[k][2]*(1+l*.9)*kf(id)/50)*50;
export function buyPart(id,slot,i){const o=S.own[id];if(i===0||o.has[slot+i]){o.cfg[slot]=i;save();return true}const p=partPrice(id,slot,i);if(S.cash<p)return false;S.cash-=p;o.has[slot+i]=1;o.cfg[slot]=i;save();return true}
export function buyPerf(id,k){const o=S.own[id],l=o.cfg[k]||0;if(l>=5)return false;const p=perfPrice(id,k,l);if(S.cash<p)return false;S.cash-=p;o.cfg[k]=l+1;save();return true}
/* one number for how strong a car is, used to pick fair rivals */
export const power=(id,cfg)=>{const c=CARS[id];return c.v*(1+.035*(cfg?.eng||0))+c.a*.5*(1+.075*(cfg?.eng||0))+c.g*8*(1+.045*(cfg?.tyr||0))};
