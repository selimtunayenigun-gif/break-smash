// The rules: a race on a route, and driving around freely
import {Game,PK} from './game.js';
import {CARS,ORDER,DEF,PAINTS} from './cars.js';
import {S,save,money,mine,power,earn} from './save.js';
import {lights,el,IC} from './ui.js';
import {T} from './gfx.js';
import {clamp,rng} from './road.js';
import {route,close} from './route.js';
import {ROUTES} from './league.js';
import {Flow,Ghost} from './flow.js';
import {sfx} from './sound.js';
import {opt,gyro} from './input.js';
export function dress(id,r,lv){const c=DEF(),p=a=>a[r()*a.length|0];c.paint=r()<.25?CARS[id].paint:p(PAINTS);c.liv=r()*6|0;c.p2=p(['#e9e5dc','#17181b','#c99a2e','#a8261c']);c.fin=r()*3|0;c.rim=r()*10|0;c.rc=p(['#b9bec4','#17181b','#b08d4a','#e9e5dc']);for(const [k,n] of [['fb',4],['rb',4],['hd',4],['sk',4],['sp',5],['ex',4]])if(r()<.3+lv*.12)c[k]=r()*n|0;c.eng=Math.min(5,lv);c.tyr=Math.min(5,lv);return c}
export const fmt=t=>t?`${t/60|0}:${String(Math.floor(t%60)).padStart(2,'0')},${String(Math.floor(t*100%100)).padStart(2,'0')}`:'–';
/* revs that make the start perfect, the gauge shows them while the lights are on */
export const ZONE=[.60,.84];
class Mode{
  constructor(app,o){this.app=app;this.o=o;this.pay=[];this.flow=new Flow()}
  async base(){
    const a=this.app,w=await a.world(this.o.city,this.o.mood),g=this.g=new Game(a.env,w);a.game=g;this.mood=a.mood;const me=await g.addCar(S.car,mine().cfg,{player:true,name:'Frank'});
    const on=g.on;on.slots=()=>a.hud?.slots();on.pick=()=>sfx('pick',.6);on.cast=(k,c)=>{const d=Math.hypot(c.x-g.me.x,c.z-g.me.z);if(d<70)sfx('p_'+k,1-d/90)};
    on.hit=v=>{sfx('hit',clamp(v/16,.15,1));if(v>3)this.flow.hit(v);this.onHit?.(v)};on.smash=()=>{sfx('smash',.6);this.flow.hit(4)};on.coin=()=>sfx('coin');on.jump=()=>sfx('whoosh');on.land=v=>sfx('land',clamp(v/22,.2,1));on.trick=()=>{};
    on.drift=(s,t)=>{if(!s&&t>.6)S.drift+=t};on.boom=(c,by,d)=>{sfx('boom',clamp(1.1-d/120,.1,1));if(by===g.me&&c!==g.me)S.wrecks++};on.splash=()=>{sfx('splash');this.flow.hit(20)};on.respawn=()=>a.env.lens.g.fade.value=.9;on.toss=(v,c)=>{if(c===g.me){sfx('hit',.8);this.flow.hit(10)}};
    me.nitro=45;return g;
  }
  dispose(){this.g?.dispose();this.app.game=null}
}
export class Race extends Mode{
  async init(){
    const g=await this.base(),o=this.o,def=ROUTES[o.r],R=route(g.land,def),i0=R.near(...def.start);this.R=R;this.s0=i0*R.ds;this.laps=o.laps||2;g.mode='race';g.route=R;g.ease=o.ease??1.6;g.bias=o.bias??0;g.goal=(o.laps||2)*R.len;if(R.id==='r')close(g.w,R);
    for(const q of o.rivals){const c=await g.addCar(q.id,q.cfg||DEF(),{name:q.name,who:q.who,ai:{skill:.98*(o.hard??1)*(.5+.5*(q.lead??.98)),pow:1,angry:q.angry,mul:1}});c.lead=q.lead??(1.0-.02*(g.cars.length-2));c.ai.fade=[.55,.85,1.1,1.3,1.4][g.cars.length-2]??1;const h=o.hard??1,[V,A,G]=o.p||[41,11.6,1];c.ai.mul=V*c.lead*h/c.S.v;c.S={...c.S,a:A*c.lead*h,g:G};/* the pace belongs to the race, so a better car really helps */if(q.who)c.mark={pete:'#d04436',kenji:'#6f93cf',diego:'#5fae7c',sloane:'#aab0b8',elif:'#3fa3a0'}[q.who]}
    if(!o.tip)g.layItems(R.len/3);if(!o.tip){let k=o.id||0;for(const s of g.stuntSpots(R,R.len>1500?2:1,this.s0))g.stunt(R,s,k++%2?1:-1)}const p=R.at(this.s0);g.w.put('g_kapi',p.x,g.land.h(p.x,p.z),p.z,Math.atan2(p.tx,p.tz));for(const s of [-1,1])g.land.wall(p.x+p.rx*8.2*s,p.z+p.rz*8.2*s,.6,.6,0);
    // Jane waits next to the line
    const jx=p.x+p.rx*(p.hw+1.9)+p.tx*3,jz=p.z+p.rz*(p.hw+1.9)+p.tz*3;g.w.put(o.id===8?'jane_ayakta':'jane',jx,null,jz,Math.atan2(-p.rx-p.tx*.6,-p.rz-p.tz*.6),1,[1,1,1],[1,1,1]);
    this.ghost=new Ghost(g.scene,o.tip?'c_'+o.id:o.r);if(!o.tip||o.tip==='sure')await this.ghost.load();const best=this.ghost.best;this.old=best;g.rule=dt=>this.rule(dt);this.grid();return this;
  }
  /* back to the grid at once, nothing is loaded again */
  grid(){
    const g=this.g,R=this.R,i0=R.near(...ROUTES[this.o.r].start),me=g.me,n=g.cars.length;let k=0;
    for(let i=0;i<n;i++){const c=i===n-1?me:g.cars.filter(q=>q!==me)[k++];if(!c)continue;c.place(g.land,R,this.s0-7-Math.floor(i/2)*8.5-(i%2)*3.5,i%2?R.hw[i0]*.42:-R.hw[i0]*.42);let w=c.ri-i0;if(w>R.count/2)w-=R.count;c.wp=w;c.prog=w*R.ds;c.lap=-1;c.hold=99;c.fin=0;c.nitro=45;c.slowT=c.growT=c.shrinkT=c.shieldT=c.boost=c.ghost=0;c.size=1;if(c!==me)Object.assign(c.ai,{st:0,pt:null,nt:null,non:0});else{me.ai=null;me.gear=0;me.thr=me.brk=me.spin=me.dive=me.diveV=me.lean=me.leanV=me.hv=me.hvv=0}}
    for(const v of g.traffic)if(v.park){const P=v.park;Object.assign(v.o,{x:P.x,y:P.y,z:P.z,ry:P.ry,rx:0,rz:0});v.x=P.x;v.y=P.y;v.z=P.z;v.fly=0;g.w.p(v.o.k.name).set(v.o)}g.slots.length=0;g.emit('slots');for(const it of g.items){it.off=0;it.o.on=true}for(const f of [...g.flying]){Object.assign(f.o,{x:f.x0,y:f.y0,z:f.z0,ry:f.ry,rx:0,rz:0});f.b.alive=true;g.w.p(f.o.k.name).set(f.o)}g.flying.length=0;
    Object.assign(this,{time:0,dn:0,cd:3.6,lit:0,over:false,lp:0,win:false,pay:[],lapT:0,bl:0,rec:false});this.flow.v=this.flow.show=0;this.ghost.hide();this.ghost.start(0);g.started=false;g.done=0;g.me.auto=opt.auto;g.snap=true;g.slowmo=0;g.shake=0;g.fx.flash=0;
  }
  begin(){lights(0)}
  rank(){return [...this.g.cars].sort((a,b)=>(a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog))}
  /* start lights; true while nobody may go */
  wait(dt){const g=this.g;if(!g.started){this.cd-=dt;const n=clamp(Math.floor((3.1-this.cd)/.75),0,4);if(n>this.lit){this.lit=n;lights(n);sfx('beep')}if(this.cd<=-.1){g.started=true;lights(-1);sfx('go');const me=g.me;if(me.gas&&!opt.auto&&me.rpm>=ZONE[0]&&me.rpm<=ZONE[1]){me.boost=1.25;me.thr=1;sfx('p_nitro',.8)}for(const c of g.cars)c.hold=0}return true}return false}
  /* wedged somewhere: back on the road without a question */
  free(dt){const g=this.g,me=g.me;this.stk=me.spd<2.2&&!!me.gas!==!!me.brake&&me.dead<=0&&!me.air?(this.stk||0)+dt:0;if(this.stk>1.5){this.stk=0;g.respawn(me)}
    const R=g.route,j=me.ri;this.bk=Math.sin(me.yaw)*R.tx[j]+Math.cos(me.yaw)*R.tz[j]<-.35&&!me.air&&!me.drift&&me.dead<=0?(this.bk||0)+dt:0;if(this.bk>1.7){this.bk=0;g.respawn(me)}}
  rule(dt){
    const g=this.g,me=g.me;if(this.wait(dt))return;
    this.flow.update(dt,me);if(this.over)return;this.time+=dt;this.free(dt);this.lapT+=dt;if(this.time>.02)this.ghost.tick(dt,me);
    const D=this.laps*this.R.len;for(const c of g.cars)if(!c.fin&&c.prog>=D)c.fin=this.time;const lap=clamp(me.lap+1,1,this.laps),H=this.app.hud;
    if((me.fin&&!this.dn)||lap>this.lp){this.dn=me.fin;if(this.lp>0||me.fin){const t=this.lapT;if(!this.bl||t<this.bl)this.bl=t;if(this.ghost.lap(t,me.id))this.rec=true;this.lapT=0;this.ghost.start(1);if(!me.fin)sfx('lap',.6)}this.lp=lap}
    if(!me.fin&&(this.chk=(this.chk||0)-dt)>0)return;this.chk=.1;const pos=this.pos=this.rank().indexOf(me)+1;H?.setPlace(pos,g.cars.length,`Tur ${lap}/${this.laps}`);H?.goal(fmt(this.lapT));if(me.fin)this.end(pos);
  }
  end(pos){
    if(this.over)return;this.over=true;this.pos=pos;const g=this.g,me=g.me,o=this.o;this.win=pos<=(o.need||3);g.done=1.1;me.ai={skill:.7,pow:0,mul:.8,lane:0};this.ghost.hide();sfx(this.win?'win':'lose');
    const base=o.pay||1500;this.pay.push(['Yarış',Math.round(base*([1,.62,.38,.18,.1,.06][pos-1]||.05)/10)*10]);const f=Math.round(base*.35*this.flow.best/10)*10;if(f)this.pay.push(['Akış',f]);if(this.rec&&this.old)this.pay.push(['Tur rekoru',500]);this.tm=setTimeout(()=>this.app.results(this),1500);
  }
  dispose(){clearTimeout(this.tm);super.dispose()}
  table(){return this.rank().map(c=>({n:c===this.g.me?'Frank':c.name,me:c===this.g.me,t:fmt(c.fin||this.time+(this.laps*this.R.len-c.prog)/clamp(c.prog/Math.max(1,this.time),12,60))}))}
}
/* ---------------- challenges: alone, one thing to do well, three targets ---------------- */
const LOW={sure:1,kova:1};
export const unit={sure:fmt,kova:fmt,drift:v=>money(Math.floor(v))+' m',temiz:v=>money(Math.floor(v))+' m',akis:v=>Math.floor(v)+' sn',hiz:v=>Math.floor(v)+' km/sa'};
export class Chal extends Race{
  async init(){
    this.o.rivals??=[];await super.init();const g=this.g,o=this.o,on=g.on;g.rubber=0;
    this.onHit=v=>{if(v>4)this.knock()};const sm=on.smash,bo=on.boom,sp=on.splash,ju=on.jump;on.smash=(...a)=>{sm(...a);this.knock()};on.splash=(...a)=>{sp(...a);this.knock()};on.boom=(c,...a)=>{bo(c,...a);if(c===g.me)this.knock()};
    on.jump=(...a)=>{ju(...a);if(o.tip==='hiz'&&!this.over&&!this.val&&g.me.jump){this.val=g.me.spd*4.3;this.out=1.5}};return this;
  }
  /* a knock costs what is not safe yet */
  knock(){if(this.o.tip==='drift'||this.o.tip==='temiz')this.cur=0}
  grid(){
    super.grid();const g=this.g,o=this.o,R=this.R,i0=R.near(...ROUTES[o.r].start),put=(c,s,lat)=>{c.place(g.land,R,(s+R.len)%R.len,lat);let w=c.ri-i0;if(w>R.count/2)w-=R.count;if(w<-R.count/2)w+=R.count;c.wp=w;c.prog=w*R.ds;c.hold=99};
    Object.assign(this,{val:0,cur:0,bank:0,out:0,idle:0,lp0:null});
    if(o.tip==='kova'){this.prey=g.cars.find(c=>c!==g.me);put(this.prey,this.s0+o.gap,0);put(g.me,this.s0-7,0)}
    if(o.tip==='hiz'){const j=g.W.jumps.find(j=>j.road===R);put(g.me,j.s0-o.from,0)}
  }
  level(v=this.val){return v?this.o.t.filter(q=>LOW[this.o.tip]?v<=q:v>=q).length:0}
  rule(dt){
    if(this.wait(dt))return;const g=this.g,me=g.me,o=this.o,H=this.app.hud,k=o.tip,on=me.kind<2&&me.dead<=0;this.flow.update(dt,me);if(this.over)return;this.time+=dt;this.free(dt);
    if(this.out){if((this.out-=dt)<=0)this.end();return}
    const left=(o.sn||0)-this.time,d=this.lp0===null?0:clamp(me.prog-this.lp0,-3,3);this.lp0=me.prog;let line='',aim=o.t[Math.min(2,this.level())],low=o.t.filter(q=>this.time<=q).pop();
    if(k==='sure'){this.ghost.tick(dt,me);line=fmt(this.time);aim=low;if(me.prog>=(o.laps||1)*this.R.len){this.val=this.time;if(this.ghost.lap(this.time,me.id))this.rec=true;return this.end()}}
    else if(k==='kova'){const q=this.prey.prog-me.prog;line=Math.max(0,Math.round(q))+' m';aim=low;if(q<0){this.val=this.time;return this.end()}}
    else if(k==='drift'){if(me.drift&&on&&!me.air){this.cur+=me.spd*dt;this.idle=0}else if(this.cur&&(this.idle+=dt)>.35){this.bank+=this.cur;this.cur=0}this.val=this.bank+(left<=0?this.cur:0);line=Math.floor(this.bank)+' m'+(this.cur>=1?'  +'+Math.floor(this.cur):'')}
    else if(k==='temiz'){if(!on&&!me.air)this.cur=0;else this.cur=Math.max(0,this.cur+d);this.val=Math.max(this.val,this.cur);line=Math.floor(this.cur)+' m'}
    else if(k==='akis'){if(this.flow.v>=.5)this.val+=dt;line=Math.floor(this.val)+' sn'}
    if((LOW[k]&&!low)||(o.sn&&left<=0)||(k==='hiz'&&this.time>40)||(!LOW[k]&&k!=='hiz'&&this.level()===3))return this.end();
    if((this.chk=(this.chk||0)-dt)>0)return;this.chk=.08;
    if(k==='hiz')H?.goal('Hedef '+unit.hiz(o.t[Math.min(2,S.med[o.id]||0)]));else H?.goal([line,k==='kova'?fmt(this.time)+' / '+fmt(aim):'Hedef '+unit[k](aim),o.sn?Math.ceil(left)+' sn':''].filter(Boolean).join('\t'));
  }
  end(){
    if(this.over)return;this.over=true;const o=this.o,me=this.g.me,lv=this.lv=this.level(),old=this.oldLv=S.med[o.id]||0,sum=(a,b)=>o.pay.slice(a,b).reduce((x,y)=>x+y,0);this.win=lv>0;me.ai={skill:.7,pow:0,mul:.8,lane:0};this.ghost.hide();sfx(lv>0?'win':'lose');this.app.hud?.goal('');
    if(lv>old)this.pay.push(['Yeni hedef',sum(old,lv)]);if(lv&&old)this.pay.push(['Tekrar',Math.round(sum(0,Math.min(old,lv))*.25/10)*10]);
    const b=S.cb[o.id];this.rec=this.val>0&&(!b||(LOW[o.tip]?this.val<b:this.val>b));if(this.rec)S.cb[o.id]=Math.round(this.val*100)/100;S.med[o.id]=Math.max(old,lv);earn(this.pay.reduce((a,p)=>a+p[1],0));save(true);this.tm=setTimeout(()=>this.app.results(this),1100);
  }
}
/* ---------------- the first drive: a short ride over the bridge that shows how the car is steered ----------------
   on this shore with the gyroscope, on the other with the buttons; without a gyroscope all of it with the buttons */
export class Tour extends Race{
  async init(){
    const g=await this.base(),R=route(g.land,ROUTES.tam),me=g.me,i0=R.near(-126,146);this.R=R;this.s0=i0*R.ds;g.mode='race';g.route=R;g.rubber=0;g.started=false;me.auto=opt.auto;me.place(g.land,R,this.s0,0);me.wp=0;me.prog=0;me.hold=99;me.nitro=70;g.me.S={...me.S,v:Math.min(me.S.v,44)};
    const j=g.W.jumps.find(q=>q.road.id==='main'),near=(x,z)=>((R.near(x,z)-i0+R.count)%R.count)*R.ds;this.dj=near(42,-222);this.dl=near(158,-176);this.end_=near(214,84);
    const p=R.at((this.s0+this.end_+16)%R.len);g.w.put('jane',p.x+p.rx*(p.hw+1.9),null,p.z+p.rz*(p.hw+1.9),Math.atan2(-p.rx-p.tx*.6,-p.rz-p.tz*.6),1,[1,1,1],[1,1,1]);
    this.m0=opt.mode;this.tilt=opt.mode==='gyro'&&gyro.live;this.ghost=new Ghost(g.scene,'tur');g.rule=dt=>this.rule(dt);
    /* the city from above, then down to the car */
    g.fly={t:0,T:7.5,at:[[104,40,-196],[34,42,-160],[-30,36,-60],[-92,20,92]],to:[[-120,22,-196],[-150,24,-190],[-205,24,90],[-126,3,120]]};return this;
  }
  begin(){this.dress()}
  dress(){const h=this.app.hud;h.n.classList.toggle('off',!!this.g.fly);if(!this.over)h.skip(()=>this.fin())}
  say(s){if(this.said!==s){this.said=s;this.app.hud?.goal(s)}}
  rule(dt){
    const g=this.g,me=g.me,A=this.app;if(g.fly)return;
    if(!g.started){g.started=true;me.hold=0;A.hud?.n.classList.remove('off');sfx('go')}
    this.flow.update(dt,me);this.free(dt);if(this.over)return;this.time=(this.time||0)+dt;const d=me.prog,t=this.tilt&&!this.sw,far=d>this.dl+14&&!me.air;
    if(far&&this.tilt&&!this.sw&&opt.mode==='gyro'){this.sw=true;opt.mode='keys';sfx('lap',.6)}
    this.say(me.dead>0||(me.air&&d>this.dj-12)?'':d<26?matchMedia('(pointer:coarse)').matches?opt.auto?'Gaz kendiliğinden':'Sağ alttaki büyük düğme gaz':opt.auto?'Gaz kendiliğinden':'Yukarı ok gaz':d<170?t?'Telefonu direksiyon gibi eğ':matchMedia('(pointer:coarse)').matches?'Soldaki noktayı kaydır, araba döner':'Oklarla dön ya da noktayı kaydır':d<250?'Yanındaki küçük düğme fren':d<this.dj-330?'':d<this.dj+6?'Köprünün ortası açık\tAlevli düğmeye bas, uç':this.sw&&d<this.end_-60?'Şimdi soldaki noktayı kaydır':'');
    if(d>=this.end_)this.fin();
  }
  fin(){if(this.over)return;this.over=true;const g=this.g;if(g.fly)g.fly=null;g.started=true;g.me.hold=0;this.say('');g.me.ai={skill:.7,pow:0,mul:.55,lane:0};g.done=1.1;sfx('win');this.back();this.tm=setTimeout(()=>this.app.tour(this),900)}
  back(){if(this.sw&&opt.mode==='keys'&&this.m0==='gyro')opt.mode='gyro'}
  dispose(){if(!this.over)this.back();super.dispose()}
}
/* ---------------- free driving: the city, traffic, and a job if you want one ---------------- */
const JOB={taksi:{n:'Yolcuyu al',c:'#d9b44a'},kargo:{n:'Kargoyu al',c:'#b07a4a'}};
export class Roam extends Mode{
  async init(){
    const g=await this.base(),L=g.land,R=g.main;g.mode='roam';g.started=true;g.rubber=0;g.me.place(L,R,R.near(-100,62)*R.ds,2);for(const [i,s] of g.stuntSpots(R,3,0).entries())g.stunt(R,s,i%2?1:-1);g.addTraffic(12);const r=this.r=rng(41);this.spots=[];this.group=new T.Group();g.scene.add(this.group);
    for(const k of ['taksi','kargo','taksi','kargo','taksi','kargo']){const p=this.spot();if(!p)continue;p.k=k;p.c=JOB[k].c;p.m=this.beacon(p,p.c);p.who=k==='taksi'?g.w.put(g.w.pick(g.w.city.walkers),p.px,null,p.pz,p.ry):g.w.put('p_kutu',p.px,null,p.pz,p.ry,1.4);this.spots.push(p)}
    g.on.rescue=()=>g.respawn(g.me);g.rule=dt=>this.rule(dt);g.snap=true;this.t=0;this.safeT=0;this.onHit=v=>{if(this.job&&v>6&&this.t-(this.lh||0)>.6){this.lh=this.t;this.job.dmg+=Math.min(30,v*1.4)}};return this;
  }
  spot(){const L=this.g.land,r=this.r,roads=L.roads;for(let i=0;i<80;i++){const q=roads[(r()*roads.length*1.4|0)%roads.length],p=q.at(r()*q.len);if(p.o.e||p.o.gap)continue;const x=p.x+p.rx*(p.hw-1.8),z=p.z+p.rz*(p.hw-1.8);if(this.spots.some(u=>Math.hypot(u.x-x,u.z-z)<75))continue;return {x,z,y:L.h(x,z)+.02,ry:Math.atan2(-p.rx,-p.rz),px:p.x+p.rx*(p.hw+1.6),pz:p.z+p.rz*(p.hw+1.6)}}return null}
  begin(){this.app.hud.pins=this.spots}
  beacon(p,c){const m=new T.Mesh(BG,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Color(c)}},vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*1.3,.55*pow(1.-h,2.));}'}));m.position.set(p.x,p.y,p.z);m.scale.set(3.4,1.6,3.4);this.group.add(m);return m}
  rule(dt){
    const g=this.g,me=g.me,A=this.app;this.t+=dt;this.stk=me.spd<2.2&&!!me.gas!==!!me.brake&&me.dead<=0&&!me.air?(this.stk||0)+dt:0;if(this.stk>2){this.stk=0;g.respawn(me)}this.flow.update(dt,me);if((this.safeT-=dt)<=0){this.safeT=.4;if(!me.air&&me.dead<=0&&g.land.road(me.x,me.z)<-1||me.on?.r){let b=null,bd=1e9;for(const q of g.land.roads){const i=q.near(me.x,me.z),d=Math.hypot(q.x[i]-me.x,q.z[i]-me.z);if(d<bd&&!q.o[i].gap){bd=d;b=[q,i*q.ds]}}if(b)g.safe=b}}
    const j=this.job,H=A.hud;if(j){j.left-=dt;H?.goal(`${Math.max(0,Math.ceil(j.left))} sn`);const at=Math.hypot(me.x-j.to.x,me.z-j.to.z)<6&&me.spd<9;if(at||j.left<=0||j.dmg>=100){this.job=null;this.group.remove(j.m);H?.target(null);H?.goal('');if(at&&j.dmg<100){const m=Math.round((280+j.d*.6)*(1+j.left/j.lim)*(1-j.dmg/150)/10)*10;earn(m);S.jobs++;save();sfx('coin');H?.goal(`+${money(m)} ₺`);setTimeout(()=>{if(!this.job)A.hud?.goal('')},2200)}else sfx('lose');for(const p of this.spots){p.hide=false;p.m.visible=p.who.on=true}}return}
    let n=null;for(const p of this.spots)if(Math.hypot(me.x-p.x,me.z-p.z)<4.6&&me.spd<10){n=p;break}if(n!==this.near){this.near=n;A.offer(n?{n:JOB[n.k].n,go:()=>this.take(n)}:null)}
  }
  take(p){this.app.offer(null);this.near=null;let to=null;for(let i=0;i<20;i++){const q=this.spot();if(q&&Math.hypot(q.x-p.x,q.z-p.z)>200){to=q;break}to??=q}if(!to)return;const d=Math.hypot(to.x-p.x,to.z-p.z),lim=d*1.7/(this.g.me.S.v*.55)+16;for(const q of this.spots){q.hide=true;q.m.visible=false}p.who.on=false;this.job={to,d,lim,left:lim,dmg:0,m:this.beacon(to,'#f3f0e9')};this.app.hud.target(to);sfx('pick')}
}
const BG=new T.CylinderGeometry(1,1,1,40,1,true).translate(0,.5,0);
