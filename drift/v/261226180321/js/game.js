// One drive: cars, rivals, traffic, powers, camera
import {T,U,aimSun,CL} from './gfx.js';
import {clamp,lerp,sstep,rng} from './road.js';
import {Car,clash,stats} from './phys.js';
import {fit} from './ride.js';
import {CarModel,loadCar,CARS,DEF} from './cars.js';
import {Fx,Rain} from './fx.js';
import {gyro,opt} from './input.js';
export const POW={zaman:{n:'Zaman',t:1.5,c:'#8f6bd8'},nitro:{n:'Nitro',t:0,c:'#2f8fe0'},sok:{n:'Şok',t:0,c:'#efb52c'},rampa:{n:'Rampa',t:0,c:'#e8762b'},buyu:{n:'Büyü',t:4,c:'#3b9d5a'},kucul:{n:'Küçül',t:4.5,c:'#d8487a'}};
export const PK=Object.keys(POW);
/* paint of the everyday cars */
const TCOL=['#c9483a','#2f6f8f','#e8e2d2','#5f7f4a','#d9a13a','#7a3f5c','#2b3350','#d9764a','#8fb0c2','#4a4d52','#b9bcbb','#3f8a80'].map(h=>{const c=new T.Color(h);return [c.r,c.g,c.b]});
const FA=[0,0,0],FB=[0,0,0];
const SLOW=.80;   // how fast the others run while time is slow
const H=1/120,tmp=new T.Vector3(),hit={},gq={};
export class Game{
  constructor(env,world){this.env=env;this.w=world;const L=this.land=world.land;this.scene=world.scene;this.fx=new Fx(this.scene);this.cars=[];this.t=0;this.acc=0;this.ts=1;this.slowmo=0;this.pow=0;this.on={};this.slots=[];this.floats=[];
    this.main=L.byId.main;this.W={land:L,water:world.city.water,jumps:(world.city.jumps||[]).map(j=>{const r=L.byId[j.road],i=r.near(...j.from),k=r.near(...j.to);return {...j,road:r,i0:i,s1:k*r.ds,s0:i*r.ds,x0:r.x[i],z0:r.z[i],y0:r.y[i],tx0:r.tx[i],tz0:r.tz[i],rx0:r.rx[i],rz0:r.rz[i],hw0:r.hw[i]}})};
    this.traffic=[];this.flying=[];this.items=[];this.coins=[];this.ramps=[];this.stunts=[];this.fly=null;this.cam=env.cam;this.cp=new T.Vector3();this.cl=new T.Vector3();this.fov=44;this.shake=0;this.cinema=0;this.roll=0;this.r=rng(99);this.earned=0;this.route=this.main;this.camMode=0;this.frame=0;
    this.wetK=U.wet.value;this.W.wet=1-.17*this.wetK;if(this.wetK>.5)this.rain=new Rain(this.scene)}
  emit(k,...a){this.on[k]?.(...a)}
  async addCar(id,cfg,o={}){const m=await loadCar(id),c=new Car(id,cfg||DEF(),m.meta);c.model=new CarModel(id,m,c.cfg);c.model.driver(!!o.player);c.name=o.name||CARS[id].n;c.ai=o.ai||null;c.who=o.who;this.scene.add(c.model.root);this.cars.push(c);if(o.player){this.me=c;c.sim=true;c.aid=opt.aid??1;fit(c)}c.sm=[null,null];return c}
  drop(c){const i=this.cars.indexOf(c);if(i>=0)this.cars.splice(i,1);this.scene.remove(c.model.root);c.model.dispose()}
  /* ---- powers ---- */
  give(k){if(this.slots.length>=1)this.slots.shift();this.slots.push(k);this.emit('slots')}
  use(i=0){const k=this.slots[i];if(!k||this.me.dead>0||this.locked)return false;this.slots.splice(i,1);this.emit('slots');this.cast(k,this.me);return true}
  cast(k,c){
    const f=this.fx,me=c===this.me;this.emit('cast',k,c);if(me)this.powUsed=(this.powUsed||0)+1;
    if(k==='zaman'){if(me){this.slowmo=POW.zaman.t}else this.me.slowT=1}
    if(k==='nitro'){c.nitro=Math.min(100,c.nitro+22);c.boost=.9;this.shake+=me?.25:0}
    if(k==='sok'){f.ring(c.x,c.y+.6,c.z,11,'#ffe08a',.5);f.ring(c.x,c.y+.6,c.z,7,'#ffffff',.4);if(me){this.shake+=.4;f.flash=.15}for(const o of this.cars){if(o===c||o.dead>0)continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d<11&&d>.1&&o.shieldT<=0&&o.growT<=0){const q=(1-d/14);o.slowT=.7;o.vx=o.vx*.90+dx/d*3.5*q;o.vz=o.vz*.90+dz/d*3.5*q;o.hitT=Math.max(o.hitT||0,.3);o.byT=this.t;o.by=c;if(o===this.me)this.shake+=.8}}
      for(const v of this.traffic)if(!v.fly&&Math.hypot(v.x-c.x,v.z-c.z)<13)this.toss(v,c,9);for(const b of this.w.breaks)if(b.alive&&Math.hypot(b.x-c.x,b.z-c.z)<11)this.smash(b,(b.x-c.x)*1.3,(b.z-c.z)*1.3)}
    if(k==='rampa'){/* never under a car that is there already: then a little further on */const s=Math.sin(c.yaw),q=Math.cos(c.yaw),busy=d=>[...this.cars,...this.traffic].some(o=>{if(o===c)return false;const x=o.x-c.x-s*d,z=o.z-c.z-q*d;return Math.abs(x*s+z*q)<6.2&&Math.abs(x*q-z*s)<3.9});let d=20+c.spd*.42;for(let i=0;i<5&&busy(d);i++)d+=6;const x=c.x+s*d,z=c.z+q*d,y=this.land.ground(x,z,c.y+3,gq),e={x,z,y,s,c:q,L:7,W:5.2,h:.02};this.land.extra.push(e);const o=this.w.put('s_rampa',x,y,z,c.yaw,.01);this.ramps.push({e,o,t:0,y});f.ring(x,y+.3,z,6,'#ffb066',.5)}
    if(k==='buyu'){c.growT=POW.buyu.t;c.shrinkT=0;f.ring(c.x,c.y+.5,c.z,8,'#9dffb0',.5)}
    if(k==='kucul'){c.shrinkT=POW.kucul.t;c.growT=0;f.ring(c.x,c.y+.5,c.z,5,'#ff9ac0',.4)}
  }
  smash(b,vx,vz){b.alive=false;const o=b.o;this.flying.push({o,b,vx,vy:4+Math.random()*4,vz,wx:(Math.random()-.5)*9,wz:(Math.random()-.5)*9,t:0,x0:o.x,y0:o.y,z0:o.z,ry:o.ry});for(let i=0;i<5;i++)this.fx.chip(o.x,o.y+.6,o.z,[.2,.05,.15],'#b98d5c',vx*.3+(Math.random()-.5)*5,3+Math.random()*4,vz*.3+(Math.random()-.5)*5,1.4)}
  toss(v,c,p){v.fly=6;v.vx=(v.x-c.x)*.4+c.vx*.75;v.vz=(v.z-c.z)*.4+c.vz*.75;v.vy=4+p*.22;v.wx=(Math.random()-.5)*6;v.wz=(Math.random()-.5)*8;this.fx.sparks(v.x,v.y+.8,v.z,8,c.vx,c.vz);this.emit('toss',v,c)}
  /* ---- traffic ---- */
  addTraffic(n,roads=this.land.roads){const T_=[...(this.w.city.traffic||[['v_dolmus',1],['v_otobus',.6]]),['v_taksi',1.6],['v_sedan',1.4],['v_hatch',1.4],['v_steysin',1.2],['v_kamyon',.8],['v_karpuz',.8],['v_tri',.8],['v_van',.7]];for(let i=0;i<n;i++){let k=this.r()*T_.reduce((a,b)=>a+b[1],0),t=T_[0][0];for(const q of T_)if((k-=q[1])<=0){t=q[0];break}
      const q=roads[this.r()*roads.length|0],o=this.w.put(t,0,0,0,0,1,TCOL[this.r()*TCOL.length|0]),b=o.k.p.b,v={o,q,s:this.r()*q.len,d:this.r()<.5?1:-1,v:8+this.r()*5,sp:8,hw:(b[3]-b[0])/2,hl:(b[5]-b[2])/2,x:0,y:0,z:0,yaw:0,fly:0,off:null};this.traffic.push(v);this.moveTraffic(v,0,true)}}
  moveTraffic(v,dt,snap){
    if(v.park&&v.fly<=0)return;
    if(v.fly>0){v.fly-=dt;v.vy-=22*dt;v.x+=v.vx*dt;v.y+=v.vy*dt;v.z+=v.vz*dt;const g=this.land.ground(v.x,v.z,v.y+1,gq);if(v.y<g){v.y=g;v.vy=Math.abs(v.vy)>3?-v.vy*.35:0;v.vx*=.8;v.vz*=.8;v.wx*=.7;v.wz*=.7}v.o.rx+=v.wx*dt;v.o.rz+=v.wz*dt;if(v.fly<=0&&v.park){const P=v.park;if((P.x-this.me.x)**2+(P.z-this.me.z)**2<4900){v.fly=.5;v.o.x=v.x;v.o.y=v.y;v.o.z=v.z;this.w.p(v.o.k.name).set(v.o);return}Object.assign(v.o,{x:P.x,y:P.y,z:P.z,ry:P.ry,rx:0,rz:0});v.x=P.x;v.y=P.y;v.z=P.z;v.fly=0;this.w.p(v.o.k.name).set(v.o);return}if(v.fly<=0){v.o.rx=v.o.rz=0;v.fly=0;for(let i=0;i<20;i++){v.s=this.r()*v.q.len;const p=v.q.at(v.s);if(!p.o.gap&&Math.hypot(p.x-this.me.x,p.z-this.me.z)>90)break}snap=true}else{v.o.x=v.x;v.o.y=v.y;v.o.z=v.z;this.w.p(v.o.k.name).set(v.o);return}}
    let want=v.v;const sx=Math.sin(v.yaw),sz=Math.cos(v.yaw);for(const c of this.cars){const dx=c.x-v.x,dz=c.z-v.z,f=dx*sx+dz*sz,l=dx*sz-dz*sx;if(f>0&&f<13+v.hl&&Math.abs(l)<2.4&&Math.abs(c.y-v.y)<3)want=0}for(const u of this.traffic)if(u!==v&&!u.fly&&u.q===v.q&&u.d===v.d){const g=(u.s-v.s)*v.d;if(g>0&&g<v.hl+u.hl+4)want=Math.min(want,u.sp*.8)}
    v.sp+=clamp(want-v.sp,-14*dt,4*dt);v.s+=v.sp*v.d*dt;const q=v.q;let p=q.at(v.s+v.d*0);
    if((!q.loop&&(v.s<=1||v.s>=q.len-1))||p.o.gap){let best=null;if(!p.o.gap)for(const r of this.land.roads){if(r===q)continue;const i=r.near(p.x,p.z);if(Math.hypot(r.x[i]-p.x,r.z[i]-p.z)<r.hw[i]+4&&!r.o[i].gap){best=[r,i];break}}if(best){v.q=best[0];v.s=clamp(best[1]*best[0].ds,2,best[0].len-2);v.d=v.s<best[0].len*.15?1:v.s>best[0].len*.85&&!best[0].loop?-1:this.r()<.5?1:-1}else{v.d=-v.d;v.s+=v.d*3}p=v.q.at(v.s)}
    const lane=Math.min(p.hw*.5,3.2),x=p.x+p.rx*lane*v.d,z=p.z+p.rz*lane*v.d,k=snap?1:1-Math.exp(-dt*5);v.x=snap?x:lerp(v.x,x,k);v.z=snap?z:lerp(v.z,z,k);const y=p.o.e?p.y-lane*v.d*p.bank:this.land.h(v.x,v.z);v.y=y;const w=Math.atan2(p.tx*v.d,p.tz*v.d);let e=w-v.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));v.yaw+=snap?e:e*Math.min(1,dt*4);v.o.x=v.x;v.o.y=y+.02;v.o.z=v.z;v.o.ry=v.yaw;v.o.rx=-Math.atan(p.slope*v.d);this.w.p(v.o.k.name).set(v.o)}
  /* three minibuses parked across one lane and a ramp in front of them. Around them it is narrow, over them it is fast */
  stunt(R,s,side){const w=this.w,L=this.land,p=R.at(s),x=p.x+p.rx*p.hw*.46*side,z=p.z+p.rz*p.hw*.46*side,y=L.h(x,z),a=Math.atan2(p.tx,p.tz),e={x,z,y,s:Math.sin(a),c:Math.cos(a),L:7,W:5.2,h:2.25};L.extra.push(e);w.put('s_rampa',x,y,z,a,1);
    for(let i=0;i<3;i++){const q=R.at(s+10.5+i*3.4),lat=q.hw*.46*side,vx=q.x+q.rx*lat,vz=q.z+q.rz*lat,ry=Math.atan2(q.tx,q.tz)+Math.PI/2*(i%2?1:-1),o=w.put('v_dolmus',vx,null,vz,ry),b=o.k.p.b;this.traffic.push({o,q:R,s:0,d:1,v:0,sp:0,hw:(b[3]-b[0])/2,hl:(b[5]-b[2])/2,x:vx,y:o.y,z:vz,yaw:ry,fly:0,park:{x:vx,y:o.y,z:vz,ry}})}
    this.stunts.push({x,z,s,R,side})}
  /* the straightest places of a line, far from each other, the start and the bridge */
  stuntSpots(R,n,s0){const C=[],a={},b={};for(let s=40;s<R.len-60;s+=6){R.at(s,a);let ok=!a.o.e&&!a.o.gap&&a.hw>=4.9,w=0,up=0;const y0=this.land.h(a.x,a.z);for(let k=-30;k<=54&&ok;k+=6){R.at((s+k+R.len)%R.len,b);if(b.o.e||b.o.gap||b.hw<4.8)ok=false;const dx=b.x-a.x,dz=b.z-a.z,l=Math.abs(dx*a.tz-dz*a.tx);w=Math.max(w,l*(k<0?.35:1)*(k>42?.6:1));if(k>0)up=Math.max(up,this.land.h(b.x,b.z)-y0)}
    if(!ok||w>4.4||up>3)continue;const D=Math.abs(((s-s0+R.len*1.5)%R.len)-R.len/2);if(D<80)continue;if(this.W.jumps.some(j=>j.road.id===R.id&&s>j.s0-120&&s<j.s1+90))continue;C.push([w+up*.5-Math.min(2,(a.hw-5)*.6),s])}C.sort((p,q)=>p[0]-q[0]);const out=[];for(const [,s] of C){if(out.length>=n)break;if(out.every(o=>Math.abs(o-s)>220))out.push(s)}return out}
  /* ---- pickups ---- */
  layItems(step=170,kinds=PK){const R=this.route;let n=0;for(let s=90;s<R.len-40;s+=step){const p=R.at(s);if(this.W.jumps.some(j=>j.road===R&&s>j.s0-50&&s<j.s1+30))continue;const k0=(this.r()*kinds.length)|0;for(let q=-1;q<=1;q++){const k=kinds[(k0+q+1+n)%kinds.length],l=q*p.hw*.55,x=p.x+p.rx*l,z=p.z+p.rz*l,y=p.o.e?p.y-l*p.bank:this.land.h(x,z);this.items.push({k,x,y,z,o:this.w.put('i_'+k,x,y+.35,z,0,1),off:0})}n++}}
  layCoins(list){for(const [x,z,y] of list)this.coins.push({x,z,y:y??this.land.h(x,z),o:this.w.put('c_para',x,(y??this.land.h(x,z))+.2,z,0,1),off:0})}
  coinLines(step=120,off=60){const R=this.route,l=[];for(let s=off;s<R.len;s+=step){const la=(this.r()*2-1)*.55;for(let i=0;i<5;i++){const p=R.at(s+i*4.5);if(p.o.gap)continue;const q=la*p.hw;l.push([p.x+p.rx*q,p.z+p.rz*q,p.o.e?p.y-q*p.bank:null])}}this.layCoins(l)}
  /* ---- rivals ---- */
  think(c,dt){
    const a=c.ai,R=this.route,s=c.ri*R.ds,la=11+c.spd*.52,p=R.at(s+la,gq2),me=this.me;a.t=(a.t||0)-dt;if(a.t<=0){a.t=1.2+Math.random()*2.4;a.lane=clamp((a.lane||0)+(Math.random()-.5)*.9,-.62,.62)}
    let ln=a.lane||0;const cv=R.at(s+la*.8,gq3).cur;ln=clamp(ln+cv*9,-.68,.68);
    for(const o of this.cars){if(o===c||o.dead>0)continue;const dx=o.x-c.x,dz=o.z-c.z,f=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw),l=-dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw);if(f>0&&f<15&&Math.abs(l)<2.6&&o.spd<c.spd+1&&!(a.angry&&o===me))ln+=l>0?-.35:.35;if(a.angry&&o===me&&f>-4&&f<14&&Math.abs(l)<7)ln=clamp(ln+l*.12,-.8,.8)}
    for(const v of this.traffic){const dx=v.x-c.x,dz=v.z-c.z,f=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw),l=-dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw);if(f>0&&f<32&&Math.abs(l)<3)ln+=l>0?-.5:.5}
    for(const q of this.stunts)if(q.R===R){let d=q.s-s;if(d<-R.len/2)d+=R.len;if(d>-26&&d<62)ln=-q.side*.56}
    ln=clamp(ln,-.72,.72);const x=p.x+p.rx*ln*p.hw,z=p.z+p.rz*ln*p.hw;let e=Math.atan2(x-c.x,z-c.z)-c.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));c.steer=clamp(-e*2.5,-1,1);
    let vm=99;for(let k=6;k<20+c.spd*1.25;k+=7){const q=R.at(s+k,gq3),kk=Math.abs(q.cur);if(kk>.004)vm=Math.min(vm,Math.sqrt(27*c.S.g*.93*this.W.wet/kk+k*15))}/* rivals settle a little behind the player, later in the race more so: there is always somebody left to catch */
    const lead=me.prog-c.prog-(this.bias||0)*(.3+clamp(me.prog/(this.goal||2e3),0,1))*(a.fade??1),E=lead<0?this.ease??1:.6;vm*=a.skill*Math.max(.86,1+clamp(lead/260,-.13,.05)*(this.rubber??1)*E);
    const near=this.W.jumps.some(j=>j.road===R&&j.s0-s<70&&j.s0-s>-5);if(near)vm=99;c.gas=c.spd<vm?1:0;c.brake=c.spd>vm+3.5?1:0;if(c.brake)c.steer=clamp(c.steer,-.27,.27);
    const gap=lead;c.mul=(a.mul||1)*Math.max(.84,1+clamp(gap/260,-.15,.10)*(this.rubber??1)*E);a.nt=(a.nt||3)-dt;if(a.nt<=0&&c.nitro>35&&Math.abs(c.steer)<.25&&vm>c.spd+6){a.non=1.6;a.nt=5+Math.random()*7}a.non=Math.max(0,(a.non||0)-dt);c.nOn=a.non>0;c.nitro=Math.min(100,c.nitro+dt*3.2);
    if(a.pow&&this.started){a.pt=(a.pt??16+Math.random()*18)-dt;if(a.pt<=0){a.pt=24+Math.random()*22;const d=Math.hypot(me.x-c.x,me.z-c.z);const k=d<10?'sok':['nitro','kucul','buyu','nitro'][Math.random()*4|0];if(k!=='sok'||me.dead<=0)this.cast(k,c)}}
    // stuck: step back on the road
    if(c.spd<3&&this.started&&c.hold<=0&&!c.air){a.st=(a.st||0)+dt;const seen=(me.x-c.x)**2+(me.z-c.z)**2<4900;if(a.st>(seen?5:2.2)){a.st=0;this.respawn(c)}
      else if(a.st>.8){const dx=x-c.x,dz=z-c.z,l=Math.hypot(dx,dz)||1;let q=Math.atan2(dx,dz)-c.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));c.yaw+=clamp(q*4,-2.4,2.4)*dt;if(Math.abs(q)<1.1){c.vx+=dx/l*22*dt;c.vz+=dz/l*22*dt}else{c.vx-=Math.sin(c.yaw)*9*dt;c.vz-=Math.cos(c.yaw)*9*dt}}}else a.st=Math.max(0,(a.st||0)-dt*2);
  }
  respawn(c,s=null){if(this.mode==='roam'&&c===this.me){const [R,q]=this.safe||[this.main,0],p=R.at(q);c.place(this.land,R,q,p.hw*.4);c.ghost=1.6;c.eas=.7;this.shake=0;this.snap=true;this.emit('respawn');return}const R=this.route;let q=s??c.ri*R.ds;for(const j of this.W.jumps)if(j.road===R&&q>j.s0-14&&q<j.s1+4)q=j.s1+8;const wp=c.wp,ri=c.ri,N=R.count;c.place(this.land,R,q,clamp((Math.random()-.5)*4,-3,3));let k=c.ri-ri;if(R.loop){if(k>N/2)k-=N;if(k<-N/2)k+=N}c.wp=wp+k;const f=14;c.vx=Math.sin(c.yaw)*f;c.vz=Math.cos(c.yaw)*f;c.ghost=2.2;c.model.lod(-1);if(c===this.me){c.eas=.7;this.shake=0;this.roll=0;this.snap=true;this.emit('respawn')}}
  progress(c){const R=this.route,N=R.count,o=c.ri,i=R.near(c.x,c.z,o,14),d=Math.hypot(R.x[i]-c.x,R.z[i]-c.z);if(d<60){let k=i-o;if(R.loop){if(k>N/2)k-=N;if(k<-N/2)k+=N}c.wp+=k;c.ri=i;c.farT=0}else c.farT=(c.farT||0)+H;c.prog=c.wp*R.ds;c.lap=Math.floor((c.prog+.01)/R.len);c.lat=(c.x-R.x[c.ri])*R.rx[c.ri]+(c.z-R.z[c.ri])*R.rz[c.ri];c.away=d}
  /* gas with the nose on a wall: swing along the wall, towards where the road goes */
  free(c,dt){
    if(c.wallT>0)c.wallT-=dt;if(!(c.wallT>0)||c.ai||c.dead>0||c.air||!c.gas||c.brake||c.spd>11)return;const R=this.route,sx=Math.sin(c.yaw),sz=Math.cos(c.yaw),fx=R?R.tx[c.ri]:sx,fz=R?R.tz[c.ri]:sz;
    if(sx*c.wnx+sz*c.wnz>.25)return;let tx=-c.wnz,tz=c.wnx;if(tx*fx+tz*fz<0){tx=-tx;tz=-tz}const ax=tx+c.wnx*.45,az=tz+c.wnz*.45,e=Math.atan2(ax,az)-c.yaw,q=Math.atan2(Math.sin(e),Math.cos(e)),l=Math.hypot(ax,az);
    c.yaw+=clamp(q*5,-2.8,2.8)*dt;c.vx+=ax/l*13*dt;c.vz+=az/l*13*dt;c.wallT=Math.max(c.wallT,Math.abs(q)>.12?.12:0)}
  /* close behind another car the air is calmer: a little faster, and the nitro fills */
  draft(c,dt){
    let w=0;if(this.started&&c.spd>17&&!c.air&&c.dead<=0){const s=Math.sin(c.yaw),q=Math.cos(c.yaw);for(const o of [...this.cars,...this.traffic]){if(o===c||o.dead>0||o.fly>0||o.park||o.spd<14)continue;const dx=o.x-c.x,dz=o.z-c.z,f=dx*s+dz*q;if(f<3||f>26||Math.abs(dx*q-dz*s)>1.9||s*Math.sin(o.yaw)+q*Math.cos(o.yaw)<.9)continue;w=Math.max(w,1-clamp((f-9)/17,0,1))}}
    c.dr=lerp(c.dr||0,w,1-Math.exp(-dt*(w>(c.dr||0)?1.8:4.5)));if(c.dr>.15&&!c.nit)c.nitro=Math.min(100,c.nitro+dt*11*c.dr)}
  /* ---- one physics tick ---- */
  tick(dt,drive){
    this.t+=dt;const me=this.me,slow=this.slowmo>0;if(slow)this.slowmo-=dt;
    this.draft(me,dt);
    if(!me.ai){/* back on the road after a wreck: the wheel comes in gently, whatever the hands did meanwhile */const lim=me.eas>0?1-.75*Math.min(1,(me.eas-=dt)/.6):1;me.steer=clamp(drive.steer,-lim,lim);me.gas=drive.gas;me.brake=drive.brake;me.nOn=drive.nitro;me.pin=drive.pitch}
    for(const c of this.cars){const d=slow&&c!==me?dt*SLOW:dt;if(c.ai&&c.dead<=0)this.think(c,d);const px=c.x,pz=c.z;c.step(d,this.W);if(c===me)this.free(c,d);if(c.dead<=0)this.progress(c);this.events(c);
      if(c.dead>0&&c.dead-d<=0){c.dead=0;this.respawn(c)}
      if(this.mode==='race'&&!c.fin&&((c.farT||0)>2.5||c.away>42&&!c.air)){c.farT=0;this.respawn(c)}
      if(c.hp<=0&&c.dead<=0){const by=c.byT&&this.t-c.byT<3?c.by:null;this.wreck(c,by)}else if(c.hp<100)c.hp=Math.min(100,c.hp+d*(c===me?2.2:4))}
    for(let i=0;i<this.cars.length;i++)for(let j=i+1;j<this.cars.length;j++){const a=this.cars[i],b=this.cars[j],v=clash(a,b,hit);if(v>2){a.by=b;b.by=a;a.byT=b.byT=this.t;if(a===me||b===me||v>7){this.fx.sparks(hit.x,hit.y,hit.z,Math.min(12,v|0),a.vx,a.vz)}if(a===me||b===me){this.shake+=Math.min(.6,v*.035);this.emit('hit',v)}}
        if(v>0)for(const [p,q] of [[a,b],[b,a]])if(p.size>1.4&&q.size<1.3&&v>3&&q.dead<=0&&q.shieldT<=0){q.by=p;q.byT=this.t;q.hp-=26}}
    for(const v of this.traffic){this.moveTraffic(v,slow?dt*SLOW:dt);if(v.fly>0)continue;for(const c of this.cars){if(c.dead>0||c.ghost>0||Math.abs(c.y-v.y)>2)continue;const dx=c.x-v.x,dz=c.z-v.z;if(dx*dx+dz*dz>60)continue;const s=Math.sin(v.yaw),k=Math.cos(v.yaw),f=dx*s+dz*k,l=dx*k-dz*s,r=c.W*.5*c.size;if(Math.abs(f)<v.hl+r+.6&&Math.abs(l)<v.hw+r){const rv=Math.hypot(c.vx-s*v.sp,c.vz-k*v.sp);if(rv<4&&c.size<1.4){const w=l>0?1:-1;c.x+=k*w*.05;c.z-=s*w*.05;continue}this.toss(v,c,rv);if(c.size<1.4&&c.shieldT<=0){const m=v.hl>3.6?.42:.62;c.vx*=m;c.vz*=m;c.hitT=Math.max(c.hitT||0,.35);c.hp-=Math.max(0,rv-16)*(v.hl>3.6?2.0:1.0)/c.S.h}if(c===me){this.shake+=.5;this.emit('hit',rv)}break}}}
    // street furniture flies off
    if((this.frame++&1)===0)for(const c of this.cars){if(c.spd<4||c.dead>0)continue;for(const b of this.w.breaks){if(!b.alive)continue;const dx=b.x-c.x,dz=b.z-c.z,R=b.r*.55+c.W*.55*c.size+.35;if(dx*dx+dz*dz<R*R&&Math.abs(b.o.y-c.y)<2){this.smash(b,c.vx*1.05+dx*2,c.vz*1.05+dz*2);if(b.big&&c.size<1.4){c.vx*=.90;c.vz*=.90}if(c===me){this.shake+=.12;this.emit('smash',b)}}}
      for(const w of this.w.walk){const dx=w.o.x-c.x,dz=w.o.z-c.z;if(dx*dx+dz*dz<30&&w.jump<=0){w.jump=.9;const l=Math.hypot(dx,dz)||1;w.o.x+=dx/l*1.2;w.o.z+=dz/l*1.2;if(w.q){w.off=Math.min(w.off+.8,w.q.hw[0]+4.5)}}}}   // people hop aside, always
    for(const f of [...this.flying]){f.t+=dt;const o=f.o;f.vy-=20*dt;o.x+=f.vx*dt;o.y+=f.vy*dt;o.z+=f.vz*dt;o.rx+=f.wx*dt;o.rz+=f.wz*dt;const g=this.land.h(o.x,o.z);if(o.y<g){o.y=g;f.vy=Math.abs(f.vy)>2?-f.vy*.4:0;f.vx*=.7;f.vz*=.7;f.wx*=.6;f.wz*=.6}if(f.t>9&&Math.hypot(f.x0-me.x,f.z0-me.z)>60){Object.assign(o,{x:f.x0,y:f.y0,z:f.z0,ry:f.ry,rx:0,rz:0});f.b.alive=true;this.flying.splice(this.flying.indexOf(f),1)}this.w.p(o.k.name).set(o)}
    for(const it of this.items){if(it.off>0){it.off-=dt;if(it.off<=0){it.o.on=true}continue}for(const c of this.cars){if(c.dead>0||c.ai&&!c.ai.pow)continue;const dx=it.x-c.x,dz=it.z-c.z,R=1.7+c.W*.4*c.size;if(dx*dx+dz*dz<R*R&&Math.abs(it.y-c.y)<2.4){it.off=11;it.o.on=false;this.fx.ring(it.x,it.y+.7,it.z,2.6,POW[it.k].c,.35);if(c===me){this.give(it.k);this.emit('pick',it.k)}break}}}
    for(const it of this.coins){if(it.off>0){if((it.off-=dt)<=0)it.o.on=true;continue}const dx=it.x-me.x,dz=it.z-me.z,R=1.6+me.W*.4*me.size;if(dx*dx+dz*dz<R*R&&Math.abs(it.y-me.y)<2.6){it.off=it.once?1e9:45;it.o.on=false;this.earned+=10;this.emit('coin',it)}}
    for(const r of [...this.ramps]){r.t+=dt;const k=r.t<.25?r.t/.25:r.t>7?Math.max(.01,1-(r.t-7)*4):1;r.o.sc=k;r.e.h=1.8*k;this.w.p('s_rampa').set(r.o);if(r.t>7.25){this.ramps.splice(this.ramps.indexOf(r),1);this.land.extra.splice(this.land.extra.indexOf(r.e),1);r.o.on=false}}
    this.rule?.(dt);
  }
  wreck(c,by){if(!c.wreck(by)){c.hp=30;return}this.fx.boom(c.x,c.y+.5,c.z,c===this.me?1.15:1,'#'+c.model.u.uPaint.value.getHexString());const d=Math.hypot(c.x-this.me.x,c.z-this.me.z);this.shake+=clamp(1.2-d/40,0,1);this.emit('boom',c,by,d);if(by===this.me&&c!==this.me){this.me.nitro=Math.min(100,this.me.nitro+35);this.takedowns=(this.takedowns||0)+1;this.freeze=.5}}
  events(c){
    const me=c===this.me,f=this.fx;for(const e of c.ev){
      if(me&&(e==='up'||e==='down'||e==='bov'))(c.snd??=[]).push({ev:e});
      if(e==='bump'){if(me){this.shake+=Math.min(.5,c.hitV*.03);this.emit('hit',c.hitV)}f.sparks(c.hx,c.y+.5,c.hz,Math.min(9,c.hitV|0),c.vx,c.vz)}
      if(e==='land'){const v=c.landV;if(v>5)for(let i=0;i<8;i++){const a=i*.785;f.puff(c.x+Math.cos(a)*1.2,c.y+.25,c.z+Math.sin(a)*1.2,.34*c.size,'#d8cfc0',.6,Math.cos(a)*4,.8,Math.sin(a)*4)}if(me){this.shake+=Math.min(.6,v*.03);this.cinema=0;this.emit('land',v,c.flips,c.airT);c.flips=0}}
      if(e==='jump'&&me){this.cinema=1;this.emit('jump',c.jump.big)}
      if(e==='trick'&&me)this.emit('trick',c.flips);
      if(e==='splash'){for(let i=0;i<18;i++){const a=Math.random()*6.28;f.puff(c.x,this.W.water+.2,c.z,.5+Math.random()*.5,'#e6f4f2',.9,Math.cos(a)*5,5+Math.random()*5,Math.sin(a)*5)}f.ring(c.x,this.W.water+.1,c.z,9,'#cfeeee',.8);if(me)this.emit('splash');if(this.mode==='race'||c!==this.me)this.respawn(c);else this.emit('rescue')}
      if(e==='drift'&&me)this.emit('drift',true);if(e==='driftEnd'&&me)this.emit('drift',false,c.driftT)}
  }
  /* ---- every picture ---- */
  update(rdt,drive){
    rdt=Math.min(rdt,.05);const me=this.me;let ts=1;if(this.freeze>0){this.freeze-=rdt;ts=.28}if(this.done>0){this.done=Math.max(.01,this.done-rdt);ts=this.done>.02?.42:1}else if(this.cinema>0&&me.jump){const j=me.jump,k=j.t/j.T;ts=k>.18&&k<.62?.55:1}this.ts=lerp(this.ts,this.paused?0:ts,1-Math.exp(-rdt*10));this.acc+=rdt*this.ts;let n=0;while(this.acc>=H&&n++<10){this.acc-=H;this.tick(H,drive)}if(n>=10)this.acc=0;
    const dt=rdt*this.ts;U.time.value+=dt;
    for(const it of this.items)if(it.o.on){it.o.ry+=dt*1.6;it.o.y=it.y+.42+Math.sin(this.t*2.4+it.x)*.12;this.w.p(it.o.k.name).set(it.o)}for(const it of this.coins)if(it.o.on&&Math.abs(it.x-me.x)+Math.abs(it.z-me.z)<150){it.o.ry+=dt*2.6;this.w.p('c_para').set(it.o)}
    /* the physics runs in fixed steps; the picture is drawn where the cars are right now, between two steps. Without this everything trembles whenever a frame is a little longer */
    const ra=this.paused?0:this.acc;for(const c of this.cars){const k=this.slowmo>0&&c!==me?ra*SLOW:ra;c._p=[c.x,c.y,c.z,c.yaw];if(c.dead>0||c.hold>0)continue;c.x+=c.vx*k;c.z+=c.vz*k;c.y+=(c.air?c.vy:c.vyS||0)*k;c.yaw-=(c.yr||0)*k*(c.air?0:1)}
    for(const c of this.cars)this.show(c,dt);
    this.fx.update(dt,(x,z,y)=>this.land.ground(x,z,y+.5,gq));this.camera(rdt,dt);
    this.w.update(this.slowmo>0?dt*SLOW:dt,this.t,this.cam,me.x,me.z);this.shine();this.rain?.update(this.slowmo>0?dt*.3:dt,this.cam);for(const c of this.cars)[c.x,c.y,c.z,c.yaw]=c._p;
  }
  /* the nearest cars and lamps light the road */
  shine(){
    const cx=this.cam.position.x,cz=this.cam.position.z,L=this.cars.filter(c=>c.dead<=0).map(c=>[c===this.me?-1:Math.hypot(c.x-cx,c.z-cz),c]).sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<6;i++){const q=L[i],P=CL.clP.value[i],D=CL.clD.value[i];if(!q||q[0]>110){P.set(0,-999,0,0);D.set(0,1,0);continue}const c=q[1];P.set(c.x,c.y+.05,c.z,1);D.set(Math.sin(c.yaw),Math.cos(c.yaw),c.brake?1:0)}
    if((this.lampT=(this.lampT||0)+1)%12===1){const fx=this.me.x+Math.sin(this.me.yaw)*22,fz=this.me.z+Math.cos(this.me.yaw)*22,N=(this.w.lamps||[]).map(l=>[Math.hypot(l[0]-fx,l[2]-fz),l]).sort((a,b)=>a[0]-b[0]);for(let i=0;i<5;i++){const l=N[i]?.[1];CL.clL.value[i].set(...(l||[0,-999,0]))}}
  }
  show(c,dt){
    const m=c.model,R=m.root,s=c.size,u=m.u;R.position.set(c.x,c.y+.01,c.z);R.rotation.set(0,0,0);R.scale.setScalar(s);
    R.quaternion.setFromEuler(EU.set(c.pitch,c.yaw,c.roll,'YXZ'));const H2=.55;if(c.flipR||c.flipP){Q1.setFromEuler(EU.set(-c.flipP,0,c.flipR,'YXZ'));R.quaternion.multiply(Q1);tmp.set(0,-H2*s,0).applyQuaternion(Q1).add(V2.set(0,H2*s,0)).applyQuaternion(Q2.setFromEuler(EU.set(c.pitch,c.yaw,c.roll,'YXZ')));R.position.add(tmp)}
    const vf=c.vx*Math.sin(c.yaw)+c.vz*Math.cos(c.yaw);const sim=c.sim&&!c.ai;c.st=sim?-c.del:lerp(c.st||0,-c.steer*.42+(c.drift?clamp(c.slip*.05,-.4,.4):0),1-Math.exp(-dt*14));m.pose(c.st,vf*dt*(1+(c.spin||0)*1.6)/s,c.dive-(!sim&&c.nit?.022:0),-c.lean,sim&&!c.air?c.ssp:null,c.hv);
    const d=Math.hypot(c.x-this.cam.position.x,c.z-this.cam.position.z);m.lod(c!==this.me&&d>24?1:0);R.visible=c.ghost>0?(c.ghost*9|0)%2===0||c.ghost>2:true;u.uTail.value=c.brake?2.4:.35+.45*Math.max(U.night.value,this.wetK);u.uHead.value=.8+U.night.value*.8;u.uHurt.value=clamp((70-c.hp)/70,0,1);u.uSoot.value=c.cg||0;u.uShield.value=c.slowT>0?.5:c.shieldT>0?1:0;
    if(c.dead>0){if(Math.random()<.5)this.fx.puff(c.x,c.y+.8,c.z,.5,'#4b4a50',1.1,0,2.4,0);return}
    const f=this.fx,sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),W=c.meta.wh.R,tr=c.meta.track;
    // rubber marks and cotton smoke from the back wheels
    if(!c.air&&c.skid>0&&d<70){for(const k of [0,1]){const l=(k?-1:1)*tr*s,x=c.x+sn*W[0]*s+cs*l,z=c.z+cs*W[0]*s-sn*l,y=c.y+W[0]*s*c.vyG;if(c.sm[k]&&Math.hypot(c.sm[k][0]-x,c.sm[k][2]-z)<4){if(Math.hypot(c.sm[k][0]-x,c.sm[k][2]-z)>.35){f.skid(c.sm[k],[x,y,z],.26*s,.42*c.skid);c.sm[k]=[x,y,z]}}else c.sm[k]=[x,y,z];if(Math.random()<dt*(c.drift?34:14))f.puff(x,y+.2,z,(.30+Math.random()*.25)*s,c.kind===3?'#d9bd86':c.kind===2?'#a89a6a':'#e9e6e0',.75,c.vx*.12+(Math.random()-.5)*2,1.1,c.vz*.12+(Math.random()-.5)*2,0,2)}}else c.sm[0]=c.sm[1]=null;
    if(this.wetK>.5&&!c.air&&c.spd>9&&d<60&&Math.random()<dt*(6+c.spd*.7))f.puff(c.x-sn*1.9*s+cs*(Math.random()-.5)*1.5,c.y+.25,c.z-cs*1.9*s-sn*(Math.random()-.5)*1.5,(.25+Math.random()*.3)*s,'#c9d2d6',.55,c.vx*.45,1.3+Math.random(),c.vz*.45,0,2.6,.20);
    if(!c.air&&(c.kind===2||c.kind===3)&&c.spd>8&&Math.random()<dt*18)f.puff(c.x-sn*1.6,c.y+.2,c.z-cs*1.6,.4*s,c.kind===3?'#d9bd86':'#9a8f62',.7,0,1,0,0,2);
    if((c.nit||c.boost>0)&&d<90){const e=c.meta.ex,ys=[e.y,-e.y];for(const y of ys){const X=(e.x-.05)*s,Y=e.z*s,x=c.x+sn*X+cs*y*s,z=c.z+cs*X-sn*y*s,L=(.9+Math.random()*.5)*s*(c===this.me?1.2:1);f.flame(x,c.y+Y+X*c.vyG*(c.air?0:1),z,c.yaw,L,.16*s,'#4aa8ff',c.pitch);f.flame(x,c.y+Y+X*c.vyG*(c.air?0:1),z,c.yaw,L*.55,.10*s,'#ffe9c0',c.pitch)}}
    if(c.hp<45&&Math.random()<dt*10)f.puff(c.x+sn*1.4,c.y+1,c.z+cs*1.4,.28,'#5b5a60',.8,0,1.6,0);
  }
  /* views: 0 behind the car, 1 bonnet, 2 far. The camera is a mass on a rope: it feels braking, power and side load */
  camera(rdt,dt){
    const c=this.me,cam=this.cam,sp=clamp(c.spd/55,0,1.2),s=lerp(1,c.size,.62),hood=this.camMode===1&&c.dead<=0&&!(this.cinema>0&&c.jump),k=this.snap?1:1-Math.exp(-rdt*7.5),far=this.camMode===2?9.6:6.5,hi=this.camMode===2?3.9:2.35;
    if(this.snap||this.cy===undefined){this.cy=c.yaw;this.cgy=c.y;this.gx=this.gz=0;this.cyv=0}
    this.gx=lerp(this.gx,clamp((c.ax||0)/27,-1.1,1),1-Math.exp(-rdt*4.6));this.gz=lerp(this.gz,clamp((c.ay||0)/27,-1.2,1.2),1-Math.exp(-rdt*4.2));
    const vy=c.spd>5?Math.atan2(c.vx,c.vz):c.yaw;let e=lerpA(c.yaw,vy,c.drift?.58:.35)-this.cy;e=Math.atan2(Math.sin(e),Math.cos(e));this.cy+=e*(this.snap?1:1-Math.exp(-rdt*(c.air?2.2:6.2)));this.cgy=lerp(this.cgy,c.y,this.snap?1:1-Math.exp(-rdt*(c.air?6:15)));
    this.cin=lerp(this.cin||0,this.done||this.cinema>0&&c.jump&&c.jump.t/c.jump.T<.72?1:0,1-Math.exp(-rdt*3));const gyr=gyro.live&&!gyro.gone&&opt.mode==='gyro',gy=gyr?clamp(gyro.angle,-40,40)*Math.PI/180*opt.horizon:0;
    this.shake=Math.max(0,Math.min(1.2,this.shake)-rdt*2.6);const t=U.time.value*37,on=!c.air&&c.dead<=0?1:0,q=this.shake*this.shake*.30+on*((c.rough||0)*sp*.028+(c.skid||0)*.004)+sp*sp*sp*.0045;
    if(hood){
      const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),m=c.meta,H=((m.hood||[.62,1.16])[1]+.10)*s,Z=(m.hood||[.62,1.16])[0]*s,p=c.pitch+c.dive*.9,r=c.roll,al=Z,x=c.x+sn*al,z=c.z+cs*al,y=c.y+H-Math.sin(p)*al+c.hv*.8;
      cam.position.set(x+Math.sin(t*1.3)*q*.35-cs*this.gz*-.05,y+Math.sin(t*1.7+1)*q*.5,z+sn*this.gz*-.05);this.cp.set(c.x-sn*far,c.y+hi,c.z-cs*far);
      const look=c.yaw-c.del*.16,lp=p+.035;this.cl.set(x+Math.sin(look)*10,y-Math.sin(lp)*10,z+Math.cos(look)*10);cam.up.set(0,1,0);cam.lookAt(this.cl);this.roll=lerp(this.roll,(-r*.8)-c.lean*.55,1-Math.exp(-rdt*20));cam.rotateZ(this.roll+gy);cam.near=.10;
    }else{
      const cy=this.cy+this.cin*.62,D=(far+sp*1.0+this.gx*.75+this.cin*4+(c.nit?.55:0))*s,H_=(hi+sp*-.12+this.cin*-.1-this.gx*.10)*s,sn=Math.sin(cy),cs=Math.cos(cy),sd=this.gz*.42;
      let px=c.x-sn*D+cs*sd,pz=c.z-cs*D-sn*sd,py=this.cgy+H_;const g=this.land.ground(px,pz,py+2,gq);py=Math.max(py,g+1.0*s);
      if(this.land.hit(px,pz,py-.6,.5,hit)){px+=hit.nx*hit.d;pz+=hit.nz*hit.d}
      if(this.snap)this.cp.set(px,py,pz);else{this.cp.x=lerp(this.cp.x,px,1-Math.exp(-rdt*26));this.cp.z=lerp(this.cp.z,pz,1-Math.exp(-rdt*26));this.cp.y=lerp(this.cp.y,py,1-Math.exp(-rdt*11))}
      /* nothing may stand between the car and the camera: it glides closer and a little higher, and back again slowly */
      let w=1,wh=1;if(!(c.air&&c.jump)){const at=(f,r)=>this.land.hit(c.x+(this.cp.x-c.x)*f,c.z+(this.cp.z-c.z)*f,this.cp.y-.6,r,hit),far=r=>{for(let f=.2;f<1.05;f+=.1){const e=Math.min(1,f);if(at(e,r)){let a=Math.max(0,e-.1),b=e;for(let n=0;n<4;n++){const m=(a+b)/2;at(m,r)?b=m:a=m}return Math.max(.2,a-.02)}}return 1};w=far(1.1);wh=w<1?far(.4):1}
      /* a wall coming near: glide. A wall already there: be in front of it now */
      this.cw=this.snap?w:Math.min(wh,lerp(this.cw??1,w,1-Math.exp(-rdt*(w<(this.cw??1)?14:3.5))));const cx=c.x+(this.cp.x-c.x)*this.cw,cz=c.z+(this.cp.z-c.z)*this.cw,cyy=this.cp.y+(1-this.cw)*.9;
      cam.position.set(cx+Math.sin(t*1.3)*q,cyy+Math.sin(t*1.7+1)*q,cz+Math.sin(t*1.1+2)*q);
      const la=6.5+sp*5,lk=this.cy-(c.sim&&!c.ai?c.steer*(gyr?.085:.05):0);this.cl.set(c.x+Math.sin(lk)*la*(1-this.cin*.8),this.cgy+(1.02+this.gx*.12)*s+this.cin*.4,c.z+Math.cos(lk)*la*(1-this.cin*.8));cam.up.set(0,1,0);cam.lookAt(this.cl);
      this.roll=lerp(this.roll,gyr?0:-this.gz*.030,1-Math.exp(-rdt*18));cam.rotateZ(this.roll+gy);cam.near=.25;   // the horizon stays level while the device tilts
    }
    /* a flight over the city that ends behind the car */
    if(this.fly){const f=this.fly;f.t+=rdt;const u=clamp(f.t/f.T,0,1),n=f.at.length,sp3=(P,q,o)=>{const i=Math.min(n-2,q|0),w=q-i,g=k=>P[clamp(k,0,n-1)];for(let a=0;a<3;a++){const p0=g(i-1)[a],p1=g(i)[a],p2=g(i+1)[a],p3=g(i+2)[a];o[a]=.5*(2*p1+(p2-p0)*w+(2*p0-5*p1+4*p2-p3)*w*w+(3*p1-p0-3*p2+p3)*w*w*w)}return o},q=Math.min(n-1,u/.80*(n-1)),e=sstep(.70,1,u),A=sp3(f.at,q,FA),B=sp3(f.to,q,FB);
      tmp.copy(cam.position);V2.copy(this.cl);cam.position.set(lerp(A[0],tmp.x,e),lerp(A[1],tmp.y,e),lerp(A[2],tmp.z,e));this.cl.set(lerp(B[0],V2.x,e),lerp(B[1],V2.y,e),lerp(B[2],V2.z,e));cam.up.set(0,1,0);cam.lookAt(this.cl);if(u>=1)this.fly=null}
    const F=(hood?lerp(56,70,sp):lerp(47,64,sp))+(c.nit||c.boost>0?6:0)+(this.slowmo>0?-3:0);this.fov=lerp(this.fov,F,1-Math.exp(-rdt*4));const asp=cam.aspect;cam.fov=asp<1.5?2*Math.atan(Math.tan(this.fov*Math.PI/360)*1.6/asp)*180/Math.PI:this.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const L=this.env.lens,d=cam.position.distanceTo(tmp.set(c.x,c.y,c.z)),z=opt.mini??1;L.k.f0.value=hood||this.fly?.05:d*.42;const fs=this.fs=lerp(this.fs??sp,sp,1-Math.exp(-rdt*.8));L.k.f1.value=lerp(d+20,d+44,fs);L.k.f2.value=lerp(120,240,fs);L.k.tilt.value=z;if(this.fly){L.k.f1.value=140;L.k.f2.value=520}L.k.band.value=lerp(1,.75,fs);L.g.speed.value=lerp(L.g.speed.value,(c.nit||c.boost>0?.9:0)+sstep(.6,1.1,sp)*.35+(c.dr||0)*.34,1-Math.exp(-rdt*5));L.g.gray.value=lerp(L.g.gray.value,this.slowmo>0?.75:0,1-Math.exp(-rdt*6));L.g.hurt.value=lerp(L.g.hurt.value,c.dead>0?.55:clamp((32-c.hp)/60,0,.4),1-Math.exp(-rdt*5));L.g.flash.value=(this.fx.flash||0)*.5;
    if(this.env.shNow!==false)aimSun(this.w.studio.sun,c.x+Math.sin(this.cy)*24,c.y,c.z+Math.cos(this.cy)*24,this.env.shHalf||52,this.env.shSize||2048);this.snap=false;
  }
  dispose(){for(const c of this.cars){this.scene.remove(c.model.root);c.model.dispose()}this.w.pool.dispose();this.w.street.dispose();this.w.folk.dispose();this.scene.traverse(o=>{if(o.geometry&&!o.isInstancedMesh)o.geometry.dispose?.();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.dispose?.())});this.land.tex.dispose();this.land.htex.dispose();this.w.studio.env?.dispose?.()}
}
const EU=new T.Euler(),Q1=new T.Quaternion(),Q2=new T.Quaternion(),V2=new T.Vector3(),gq2={},gq3={};
const lerpA=(a,b,t)=>{let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*t};
