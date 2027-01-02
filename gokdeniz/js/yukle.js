// Araba yükleme ve indirme: burun açılır, rampa iner, arabaya binip kendin sürersin, adamlar kayışla bağlar.
import * as T from './lib/three.module.min.js';
import {Build} from './build.js';
import {araba,teker} from './araba.js';
import {zemin} from './gemi.js';
import {clamp,smooth} from './map.js';
import {Adam,DUR,kar,yuru} from './adam.js';
import {OTUR} from './yaya.js';
import {U} from './glsl.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),A=V(),B=V(),E=new T.Euler(),RENK=['#b3161d','#d8a513','#e9ebea'],GE={},PI=Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t,sar=a=>Math.atan2(Math.sin(a),Math.cos(a)),yum=t=>{t=clamp(t);return t*t*(3-2*t)};
const bir=(k,f)=>GE[k]||(GE[k]=(b=>{f(b);return b.geo()})(new Build(1)));
/* araba sacını istenen renge boyar */
const boyali=(b,r,f)=>{const s=b.s;b.s=(c,...o)=>s.call(b,c==='#fff'||c==='#ffffff'?r:c,...o);f();b.s=s};
/* uçağın yerel ölçüleri: burun −z. MZ menteşe, UZ rampanın yerdeki boyu, KY ambar zemini */
const MZ=-30,UZ=17,KY=-1.28,DIP=MZ-UZ,DZ=1.36,HX=.90,MEN=.90;
const TIP=i=>i%3===1?'suv':'sedan',YUVA=[-12.7,-17.9,-23.1],SIRA=i=>{const x=15.5-i*4.2,z=-79+i*1.5;return{x,z,a:Math.atan2(-x,DIP-5-z)}},PARK=i=>({x:-15.8+i*4.4,z:-77,a:PI});
const gov=i=>bir('g'+i,b=>boyali(b,RENK[i%3],()=>araba(b,TIP(i),{teker:0}))),
  kapi=i=>bir('k'+i,b=>boyali(b,RENK[i%3],()=>b.at(-HX,0,-MEN,0,q=>araba(q,TIP(i),{kapi:1})))),
  oyuk=i=>bir('o'+i,b=>araba(b,TIP(i),{oyuk:1})),
  tekGeo=s=>bir('t'+s,b=>b.at(0,-.34,0,0,q=>teker(q,s*1e-4,0,.34,.225))),
  frenGeo=suv=>bir('f'+suv,b=>{b.s('#ff2a18',.3,0,0,1);for(const s of[-1,1])b.box(.34,.05,.02,s*.58,suv?.97:.86,suv?-2.085:-2.265)}),
  koniGeo=()=>bir('koni',b=>{b.s('#1b1d1f',.9).box(.42,.04,.42,0,0,0);b.s('#e8501c',.6).lathe([[.16,.04],[.03,.70],[0,.71]],14);b.s('#f2f0ea',.4).lathe([[.118,.26],[.083,.46]],14)}),
  kayisGeo=()=>bir('kayis',b=>{b.s('#e0a51c',.8).box(.055,.012,1,0,0,-.5);b.s('#aeb5b8',.3,.9).box(.10,.05,.16,0,-.01,-.42)}),
  cubukGeo=()=>bir('cubuk',b=>{b.s('#1b1d1f',.6).cyl(.018,.018,.12,8);b.s('#ff5a1c',.3,0,0,1).cyl(.022,.018,.30,8,0,.12,0)}),
  lambaGeo=()=>bir('lamba',b=>{b.s('#22272a',.5,.5).cyl(.12,.11,.07,12);b.s('#ffae1e',.3,0,0,1).dome(.085,.13,0,.07,0,12,5)}),
  okGeo=()=>bir('ok',b=>{b.s('#48e07a',.5,0,0,1);for(const s of[-1,1])b.box(.16,.015,.95,0,0,0);b.nm();for(const s of[-1,1])b.quad([0,.02,.55],[s*.75,.02,-.15],[s*.75,.02,-.55],[0,.02,.15])}),
  yerGeo=()=>bir('yer',b=>{b.s('#48e07a',.5,0,0,.8);for(const s of[-1,1]){b.box(.10,.015,5.2,s*1.35,.01,0);b.box(.8,.015,.10,s*.95,.01,2.55).box(.8,.015,.10,s*.95,.01,-2.55)}}),
  cantaGeo=()=>bir('canta',b=>{b.s('#15100c',.4).box(.46,.32,.12,0,-.40,0);b.s('#b9a56a',.3,.8).box(.05,.03,.13,.13,-.16,0).box(.05,.03,.13,-.13,-.16,0);b.s('#15100c',.5).tube([[-.08,-.08,0],[-.07,0,0],[.07,0,0],[.08,-.08,0]],.014,6)});
/* rampa: menteşeden ileri düz uzanır, kare içinde eğilir; L gerçek boyu */
const rampa=L=>bir('rmp',b=>{const w=1.9;b.s('#8d9599',.55,.5,3).box(2*w,.10,L,0,-.10,-L/2);b.s('#5d666b',.5,.5);for(const s of[-1,1])b.box(.16,.30,L*.9,s*1.5,-.38,-L*.45);b.s('#40474b',.7,.4);for(let z=.5;z<L;z+=.55)b.box(3.3,.018,.07,0,0,-z);b.s('#e0b32c',.5,.1);for(const s of[-1,1])b.box(.10,.16,L-.3,s*w,-.06,-L/2)});
const bacakGeo=()=>bir('bacak',b=>{b.s('#5d666b',.5,.5);for(const s of[-1,1])b.tube([[s*1.5,0,0],[s*1.5,-1,0]],.08,7);b.tube([[-1.5,-.55,0],[1.5,-.55,0]],.05,6)});
/* iş yeleği renkleri */
const YEL=[null,[.95,.30,.03],[.80,.85,.05],[.95,.30,.03]];
let AD=null;
/* dört kişilik ekip, sahneler arasında ortak: 0 pilot, 1–3 yelekli */
export const adamlar=g=>AD||(AD=[0,1,2,3].map(i=>{const a=new Adam(g);if(YEL[i])a.yelek(YEL[i]);return a}));
/* ---- yardımcılar: uçak eksenindeki noktayı dünyaya taşır, y yerden yükseklik ---- */
export class Yuk{
  constructor(G,s){const me=G.me;this.G=G;this.s=s;this.yk=s.t==='yukle';this.L=[];this.t=0;this.n=s.n||3;this.i=this.yk?0:this.n-1;this.tam=0;this.cizik=0;this.p0=me.p.clone();this.yaw=me.yaw;this.y0=zemin(me.p.x,me.p.z);this.h=me.p.y-this.y0+KY;this.C=Math.cos(me.yaw);this.S=Math.sin(me.yaw);this.EG=Math.atan2(this.h,UZ);this.cp=V();this.cl=V();this.ck=0;
    this.rl=Math.hypot(this.h,UZ)+.25;this.rm=this.mesh(rampa(this.rl));this.by=[.14,.46].map(f=>({f,m:this.mesh(bacakGeo())}));this.lm=[this.mesh(lambaGeo(),0),this.mesh(lambaGeo(),0)];
    this.ar=[];for(let i=0;i<this.n;i++){const suv=TIP(i)==='suv',q=this.yk?SIRA(i):{x:0,z:YUVA[i],a:PI},a={i,suv,dy:suv?.035:0,zw:suv?1.26:DZ,x:q.x,z:q.z,a:q.a,v:0,st:0,tk:0,pt:0,rl:0,rx:0,ax:0,g:this.mesh(gov(i)),t:[0,1,2,3].map(j=>this.mesh(tekGeo(j%2?1:-1))),f:this.mesh(frenGeo(suv),0),ks:null};this.ar.push(a);if(!this.yk)this.bagla(a,1)}
    this.kp=this.mesh(kapi(0));this.oy=this.mesh(oyuk(0),0);this.kpi=0;this.kapiAc(0);
    this.ko=[];for(const[x,z]of[[2.9,-49.5],[3.6,-53],[4.7,-56.5],[6.2,-60]])for(const s of[-1,1])this.ko.push({m:this.mesh(koniGeo()),x:x*s,y:0,z,vx:0,vy:0,vz:0,r:0,w:0,ax:0,d:0});
    this.ok=[0,1,2].map(()=>this.mesh(okGeo(),0));this.yr=this.mesh(yerGeo(),0);this.cu=[this.mesh(cubukGeo(),0),this.mesh(cubukGeo(),0)];this.ca=this.yk?null:this.mesh(cantaGeo());
    adamlar(G.g);AD.forEach((a,i)=>{a.kask(i>0);a.goster(0)});
    /* işaretçi ve iki bağlayıcı: x z bakış */this.is=[{x:-3.4,z:-50,a:PI},{x:-2.45,z:-9.6-2,a:PI},{x:2.45,z:-9.6-2,a:PI}].map(q=>({...q,u:0,v:0,hx:q.x,hz:q.z}));
    for(const q of this.is.slice(1))q.z=q.hz=YUVA[this.i];
    this.faz('ac')}
  mesh(g,sh=1){const t=this.G.mesh(g,sh);t.m.rotation.order='YXZ';this.L.push(t);return t}
  w(x,y,z,o=A){return o.set(this.p0.x+x*this.C+z*this.S,this.y0+y,this.p0.z-x*this.S+z*this.C)}
  koy(t,x,y,z,a=0,rx=0,rz=0){this.w(x,y,z,t.m.position);t.m.rotation.set(rx,this.yaw+a,rz);return t}
  gz(t,v){t.m.visible=!!v;if(t.s)t.s.visible=!!v}
  zy(z){return z>MZ?this.h:z>DIP?this.h*(z-DIP)/UZ:0}
  adam(k,o,x,y,z,a){this.w(x,y,z);AD[k].goster(1);AD[k].uygula(o,A.x,A.y,A.z,this.yaw+a)}
  faz(f){this.f=f;this.t=0;this.ses1={};const G=this.G;G.g.cut=1;this.ck=f==='sur'&&this.onc==='bin'?1:0;this.onc=f;this.w0=1;if(f==='sur')this.oto=0;this.yaz()}
  /* bir kez çalan ses */
  bk(k,t,f){if(this.t>=t&&!this.ses1[k]){this.ses1[k]=1;f()}}
  yaz(){const u=this.G.ui,t=this.G.input.touch,n=this.yk?this.i+1:this.n-this.i,nt=`${n} / ${this.n}`,f=this.f,a=this.ar[this.i];this.G.n=this.tam;
    if(f==='ac')u.goal(this.yk?'Burun açılıyor':'Alıcı geldi, burnu açıyoruz','');
    else if(f==='sur')u.goal(this.yk?'Arabayı rampadan uçağa sür':'Arabayı indir, yeşil yere bırak',nt+' · '+(t?'Yukarı it: gaz. Aşağı çek: fren':'W gaz, S fren, A D dön'));
    else if(f==='bag')u.goal('Kayışlar bağlanıyor',nt);else if(f==='coz')u.goal('Kayışlar çözülüyor',nt);else if(f==='kapat')u.goal(this.yk?'Hepsi içeride, burun kapanıyor':this.cizik?'Teslim tamam':'Çiziksiz teslim','');else u.goal(f==='bin'?'Arabaya biniyorsun':'Arabadan iniyorsun',nt)}
  kapiAc(k){const a=this.ar[this.i];if(!a)return;if(this.kpi!==a.i){this.kpi=a.i;for(const[t,g]of[[this.kp,kapi(a.i)],[this.oy,oyuk(a.i)]]){t.m.geometry=g;if(t.s)t.s.geometry=g}}this.ka=k;const v=k>.002;this.gz(this.kp,v);this.gz(this.oy,v);if(!v)return;const e=a.g.m;this.oy.m.position.copy(e.position);this.oy.m.quaternion.copy(e.quaternion);this.kp.m.position.copy(B.set(HX,0,MEN).applyQuaternion(e.quaternion).add(e.position));this.kp.m.quaternion.copy(e.quaternion).multiply(new T.Quaternion().setFromEuler(E.set(0,-1.12*k,0)))}
  /* dört köşeden zemine inen kayışlar; k 0..1 */
  bagla(a,k){if(!a.ks)a.ks=[0,1,2,3].map(()=>this.mesh(kayisGeo(),0));a.ks.forEach((t,j)=>{const s=j%2?1:-1,e=j<2?-1:1,q=clamp(k*4-j*1),v=q>.01;this.gz(t,v);if(!v)return;const X=s*.80,Y=.42,Z=e*a.zw,x=s*1.85,z=e*(a.zw+.95);this.w(a.x+x,this.h+.03,a.z+z,A);this.w(a.x+X,this.h+Y,a.z+Z,B);t.m.position.copy(A);const l=A.distanceTo(B);t.m.up.set(0,1,0);t.m.lookAt(A.x*2-B.x,A.y*2-B.y,A.z*2-B.z);t.m.scale.set(1,1,Math.max(.05,l*yum(q)))})}
  /* ---- sürüş ---- */
  gir(a,dt){const I=this.G.input;if(this.G.auto||this.oto){const H=this.hedef(a);return[clamp(H.v-Math.abs(a.v),-1,1),clamp(-sar(H.a-a.a)*2.6,-1,1),0]}let g=-I.p*(I.inv||1);if(Math.abs(g)<.08)g=0;if(I.thrD)g=I.thrD;return[g,Math.abs(I.r)<.05?0:I.r,I.brake||I.fire]}
  /* kendi kendine sürerken gidilecek yön ve hız */
  hedef(a){if(this.yk){if(a.z<DIP-7&&Math.abs(a.x)>.7)return{a:Math.atan2(-a.x,DIP-5-a.z),v:5.5};return{a:clamp(-a.x*.5,-.4,.4),v:4.4}}const p=PARK(this.sb);if(a.z>DIP-4)return{a:PI,v:4};const d=Math.hypot(p.x-a.x,p.z-a.z);return{a:Math.atan2(p.x-a.x,p.z+(d>9?6:0)-a.z),v:d>9?6:3}}
  get sb(){return this.n-1-this.i}
  sur(a,dt){let[g,r,fr]=this.gir(a,dt);const yn=a.ramp?4.6:8.5;let ac=0;if(fr||g<0&&a.v>.3)ac=-a.v*3.5-Math.sign(a.v)*2.5;else if(g>0)ac=(a.v<0?9:5.2)*g*(1-Math.max(0,a.v)/yn);else if(g<0)ac=3.4*g*(1+Math.min(0,a.v)/3);else ac=-a.v*1.5;const v0=a.v;a.v+=ac*dt;if((fr||!g)&&Math.abs(a.v)<.12)a.v=0;a.fr=fr||g<0&&v0>.3||!g&&a.v<.4;
    a.st+=(r*.62-a.st)*Math.min(1,dt*7);const dn=-a.v/2.7*Math.tan(a.st)*dt;a.a+=dn;
    const ic=a.z>DIP-1.5;/* rampaya yaklaşırken direksiyona küçük yardım */if(this.yk?a.v>.3:a.v>.3){let h=null,k=0;if(this.yk){if(ic&&a.ramp){h=clamp(-a.x*.55,-.3,.3);k=3.2}else if(a.z>DIP-27&&Math.abs(a.x)<12&&Math.abs(sar(a.a))<1.15){h=Math.atan2(-a.x,Math.max(4.5,DIP-4-a.z));k=2.3*(1-Math.abs(r)*.55)}}else if(a.z>DIP-3){h=PI+clamp(a.x*.5,-.3,.3);k=3}else{const p=PARK(this.sb),d=Math.hypot(p.x-a.x,p.z-a.z);if(d<60){h=Math.atan2(p.x-a.x,p.z-a.z);k=(Math.abs(sar(h-a.a))<1.2?1.5:.8)*(1-Math.abs(r)*.55)}}if(h!==null)a.a+=sar(h-a.a)*Math.min(1,dt*k)}
    const sx=Math.sin(a.a),cz=Math.cos(a.a);let x=a.x+sx*a.v*dt,z=a.z+cz*a.v*dt;const carp=s=>{if(Math.abs(a.v)>1.2){const G=this.G;this.cizik++;G.snd.hit();G.shake=Math.max(G.shake,.18);this.w(x+sx*2,.5+this.zy(z),z+cz*2);for(let i=0;i<7;i++)G.fx.p(A.x,A.y,A.z,Math.random()*5-2.5,1+Math.random()*3,Math.random()*5-2.5,.5,.06,.02,2,1,.7,.3)}a.v*=s};
    /* rampa yanları, uçağın altı, alanın sınırı */for(const e of[1,-1]){const ez=z+cz*2.1*e,ex=x+sx*2.1*e;if(ez>DIP+.3){const q=Math.abs(ex);if(ez<MZ+.5){if(q<1.35||a.ramp){const m=.98;if(q>m){x-=Math.sign(ex)*(q-m);if(q>m+.12&&!a.sur_){a.sur_=1;carp(.55)}}else a.sur_=0}else if(q<3.1&&ez>DIP+.3){carp(-.3);x=a.x;z=a.z-cz*.06*Math.sign(a.v||1);}else if(ez>-41){carp(-.3);x=a.x;z=a.z}}else if(!a.ramp){carp(-.3);x=a.x;z=a.z}else if(q>1.55)x-=Math.sign(ex)*(q-1.55)}}
    a.ramp=z+2.1>DIP&&Math.abs(x)<1.6||z-2.1>DIP&&Math.abs(x)<1.6;x=clamp(x,-26,26);if(z<-104){z=-104;a.v=clamp(a.v,-1.5,1.5)}
    for(const o of this.ar)if(o!==a&&Math.abs(this.zy(o.z)-this.zy(z))<1){const d=Math.hypot(o.x-x,o.z-z);if(d<2.35&&d<Math.hypot(o.x-a.x,o.z-a.z)){carp(-.35);/* takılıp kalmaz, yanından kayar */const k=2.36/Math.max(d,.1);x=o.x+(x-o.x)*k;z=o.z+(z-o.z)*k}}
    a.x=x;a.z=z;a.tk+=a.v*dt/.34;a.pt+=(-(a.v-v0)/Math.max(dt,.001)*.0075-a.pt)*Math.min(1,dt*6);a.rl+=(dn/Math.max(dt,.001)*a.v*.011-a.rl)*Math.min(1,dt*6);
    for(const c of this.ko){const dx=c.x-x,dz=c.z-z,u=dx*sx+dz*cz,y=dx*cz-dz*sx;if(c.y<.9&&Math.abs(u)<2.35&&Math.abs(y)<1.08&&Math.abs(a.v)>.4&&!(c.d>.01&&c.vy>0)){const q=Math.abs(a.v);c.vx=sx*a.v*.9+cz*Math.sign(y||1)*(1+q*.3);c.vz=cz*a.v*.9-sx*Math.sign(y||1)*(1+q*.3);c.vy=1.6+q*.35;c.w=5+q*1.3;c.ax=a.a;c.d=.02;this.G.snd.tone(190,.09,'square',.05,120)}}}
  koni(dt){for(const c of this.ko){if(c.d>0&&(c.vx||c.vz||c.y>0||c.vy)){c.vy-=9.8*dt;c.y+=c.vy*dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.r+=c.w*dt;if(c.y<.16){c.y=.16;c.vy=c.vy<-1.2?-c.vy*.35:0;c.vx*=Math.exp(-dt*5);c.vz*=Math.exp(-dt*5);if(!c.vy){c.w=0;c.r=lerp(c.r,Math.round((c.r-1.45)/PI)*PI+1.45,Math.min(1,dt*9));if(Math.hypot(c.vx,c.vz)<.05)c.vx=c.vz=0}}}this.koy(c.m,c.x,c.y,c.z,c.ax,c.r)}}
  /* arabayı yerine çizer: dingil yükseklikleri rampayı izler */
  ciz(a){const c=Math.cos(a.a),s=Math.sin(a.a),yo=this.zy(a.z+c*a.zw),ya=this.zy(a.z-c*a.zw),y=(yo+ya)/2,eg=-Math.atan2(yo-ya,2*a.zw);this.koy(a.g,a.x,y+.005,a.z,a.a,eg+a.pt,a.rl);a.g.m.updateMatrixWorld(true);const Q=a.g.m.quaternion,P=a.g.m.position;const q0=new T.Quaternion().setFromEuler(E.set(eg,this.yaw+a.a,0,'YXZ'));
    a.t.forEach((t,j)=>{const o=j<2;B.set((j%2?1:-1)*.805,.34+a.dy,o?a.zw:-a.zw).applyQuaternion(q0);t.m.position.copy(P).add(B);t.m.quaternion.copy(q0).multiply(new T.Quaternion().setFromEuler(E.set(a.tk,o?-a.st*.9:0,0,'YXZ')))});a.f.m.position.copy(P);a.f.m.quaternion.copy(Q);a.f.m.visible=!!a.fr&&a===this.ar[this.i]}
  /* ---- pilotun binişi; t ileri: biner, geri: iner ---- */
  binis(a,t){const c=Math.cos(a.a),s=Math.sin(a.a),y=this.zy(a.z),yr=(x,z)=>[a.x+x*c+z*s,a.z-x*s+z*c],kk=yum((t-.95)/.5)*(1-yum((t-2.35)/.4));this.kapiAc(kk);if(t>2.62){AD[0].goster(0);return}
    let x,z,o,yw;if(t<1.05){const e=t/1.05,q=e*(1.6-.6*e);x=lerp(3.7,1.52,q);z=lerp(-2.1,-.12,q);o=yuru(t*1.35,1.5*(1-smooth(.75,1,e)*.9),this.T);yw=Math.atan2(-(1.52-3.7),-(-.12+2.1))}
    else{x=1.52;z=-.12;yw=PI;o=DUR()}
    if(t>=.8&&t<1.9){const e=yum((t-.8)/.35)*(1-yum((t-1.5)/.35));o=kar(o,DUR({l:.14,b:.1,er:[.16,1.02,-.55],el:[-.25,.92,-.02]}),e);if(t>1)yw=lerp(Math.atan2(2.18,-1.98),PI,yum((t-1)/.35))}
    if(t>1.5){const e=yum((t-1.5)/.95),m=Math.sin(e*PI);o=kar(o,OTUR,e);o[3]+=m*.42;o[1]+=m*.05;x=lerp(1.52,.36,e);z=lerp(-.12,-.18,e);o[7]-=m*.1;o[9]-=m*.18;o[8]+=m*.22}
    const[X,Z]=yr(x,z);AD[0].goster(1);this.adam(0,o,X,y,Z,a.a+yw)}
  /* ---- kare ---- */
  tick(dt){const G=this.G,me=G.me,I=G.input;this.T=(this.T||0)+dt;this.t+=dt;const a=this.ar[this.i],ad=G.auto&&this.hzl?6:1;me.p.copy(this.p0);me.v.set(0,0,0);me.w.set(0,0,0);me.thr=me.eng=0;if(!this.yk)me.gear=1;
    let ac=1,rk=1;/* ac burun, rk rampa */let bt=0;
    if(this.f==='ac'){const t=this.t;ac=yum((t-.5)/2);rk=yum((t-1.7)/2.2);this.bk('a',.4,()=>G.snd.noise(2.2,220,1.2,.22,160,'lowpass'));this.bk('b',1.7,()=>G.snd.noise(2,480,2.5,.10,300));this.bk('c',3.75,()=>{G.snd.hit();this.toz(0,0,DIP,16)});if(t>4.5)bt=1}
    else if(this.f==='bin'){if(this.w0){this.w0=0;for(const q of this.is.slice(1)){q.hz=YUVA[this.i]+(q.x>0?.9:-.9)}}this.binis(a,this.t);this.bk('a',1,()=>G.snd.tone(95,.1,'square',.07,70));this.bk('b',2.7,()=>{G.snd.noise(.12,160,1,.5,80,'lowpass');G.snd.tone(70,.12,'sine',.2,45)});this.bk('c',2.95,()=>G.snd.noise(.35,300,2,.16,620));if(this.t>3.35)bt=1}
    else if(this.f==='sur'){const n=Math.max(1,Math.ceil(dt/.02));for(let i=0;i<n;i++)this.sur(a,dt/n);if(this.yk){const y=YUVA[this.i];if(a.ramp&&a.z>y-1.5){bt=1}}else{const p=PARK(this.sb);if(Math.hypot(a.x-p.x,a.z-p.z)<1.9)bt=1}
      if(Math.abs(a.v)>3&&!a.ramp&&Math.random()<dt*9)this.toz(a.x-Math.sin(a.a)*2,0,a.z-Math.cos(a.a)*2,1)}
    else if(this.f==='bag'){if(this.w0){this.w0=0;this.x0=[a.x,a.z,a.a,a.st,a.v]}const e=yum(this.t/.7);a.x=lerp(this.x0[0],0,e);a.a=this.x0[2]+sar(-this.x0[2])*e;a.z=lerp(this.x0[1],YUVA[this.i],1-(1-clamp(this.t/.7))**2);a.st=this.x0[3]*(1-e);a.v=0;a.fr=this.t<1;this.bagla(a,clamp((this.t-1)/1.9));for(let j=0;j<4;j++)this.bk('k'+j,1.35+j*.47,()=>{G.snd.tick();G.snd.tone(900+j*90,.05,'square',.05,500)});if(this.t>3.5)bt=1}
    else if(this.f==='coz'){this.bagla(a,1-clamp((this.t-.4)/1.2));for(let j=0;j<4;j++)this.bk('k'+j,.5+j*.3,()=>G.snd.tick());if(this.t>1.9)bt=1}
    else if(this.f==='in'){if(this.w0){this.w0=0;this.x0=[a.x,a.z,a.a,a.st]}const p=PARK(this.sb),e=yum(this.t/.6);a.x=lerp(this.x0[0],p.x,e);a.z=lerp(this.x0[1],p.z,e);a.a=this.x0[2]+sar(PI-this.x0[2])*e;a.st=this.x0[3]*(1-e);a.v=0;a.fr=this.t<.9;this.binis(a,3-Math.max(0,this.t-.7));this.bk('b',1.1,()=>G.snd.tone(95,.1,'square',.07,70));this.bk('c',2.3,()=>{G.snd.noise(.12,160,1,.5,80,'lowpass')});if(this.t>3.3)bt=1}
    else if(this.f==='kapat'){if(this.yk){const t=this.t;rk=1-yum((t-.6)/1.9);ac=1-yum((t-2.2)/1.9);this.bk('a',.6,()=>G.snd.noise(2,480,2.5,.10,300));this.bk('b',2.2,()=>G.snd.noise(1.8,220,1.2,.22,160,'lowpass'));this.bk('c',4.05,()=>G.snd.hit());if(t>4.8)bt=1}else{this.bk('a',2.1,()=>G.snd.ok?.());if(this.t>4.4)bt=1}}
    me.pl.burun=1.28*ac;this.ramp(rk);this.koni(dt);for(const q of this.ar)this.ciz(q);if(this.f!=='bin'&&this.f!=='in')this.kapiAc(0);this.ekip(dt);this.isik(ac,rk);this.ses();
    if(bt)this.sonra();return this.bitti}
  sonra(){const f=this.f,a=this.ar[this.i],G=this.G;if(f==='ac')this.faz(this.yk?'bin':'coz');else if(f==='bin')this.faz('sur');else if(f==='coz'){this.bagla(a,0);this.faz('sur')}
    else if(f==='sur')this.faz(this.yk?'bag':'in');else if(f==='bag'||f==='in'){this.tam++;G.n=this.tam;G.snd.ok?.();this.i+=this.yk?1:-1;if(this.tam>=this.n){if(!this.cizik&&!this.atl){G.money+=600;G.ui.toast(this.yk?'Çiziksiz yükledin':'Çiziksiz teslim',600)}this.faz('kapat')}else{AD[0].goster(0);this.faz(this.yk?'bin':'coz')}}else this.bitti=1}
  /* Geç düğmesi: canlandırma atlanır; sürerken önce adamlar götürür, ikinci basışta araba yerine geçer */
  gec(){if(this.f==='sur'){const a=this.ar[this.i];this.atl=1;if(!this.oto){this.oto=1;return}const q=this.yk?{x:0,z:YUVA[this.i]-1,a:0}:PARK(this.sb);Object.assign(a,q,{v:0,st:0});this.faz(this.yk?'bag':'in')}else this.t=99}
  toz(x,y,z,n){for(let i=0;i<n;i++){this.w(x+(n>1?Math.random()*4-2:0),y+.15,z);this.G.fx.p(A.x,A.y,A.z,Math.random()*3-1.5,.4+Math.random(),Math.random()*3-1.5,1.2,.35,2.2,3,.50,.47,.43)}}
  ramp(k){const q=yum((k-.45)/.55),l=this.rl,kz=(1-clamp(k/.45))*(l-.6);this.koy(this.rm,0,this.h,MZ+.15+kz,0,-this.EG*q);this.gz(this.rm,k>.01);for(const b of this.by){const z=-b.f*l,y=this.h*(1-b.f),v=k>.97;this.gz(b.m,v);if(v){this.koy(b.m,0,y-.2,MZ+.15+z*Math.cos(this.EG));b.m.m.scale.y=y-.2}}}
  /* işaretçi kolları sallar, bağlayıcılar yerine yürür, çömelip kayışı gerer */
  ekip(dt){const f=this.f,T=this.T,a=this.ar[Math.min(this.n-1,Math.max(0,this.i))];for(const[k,q]of this.is.entries()){const dz=q.hz-q.z,dx=q.hx-q.x,d=Math.hypot(dx,dz),yr=d>.08;q.v+=((yr?Math.min(1.5,d*2.5):0)-q.v)*Math.min(1,dt*6);if(yr){q.x+=dx/d*q.v*dt;q.z+=dz/d*q.v*dt;q.a+=sar(Math.atan2(-dx,-dz)-q.a)*Math.min(1,dt*7)}q.u=(q.u+q.v*dt/1.15)%1;let o=yuru(q.u,q.v,T+k*3),y=this.zy(q.z);
      if(!k){/* işaretçi */if(!yr)q.a+=sar(Math.atan2(-((a?.x||0)-q.x),-((a?.z||-70)-q.z))-q.a)*Math.min(1,dt*4);const e=q.e=lerp(q.e||0,f==='sur'||f==='ac'?1:0,Math.min(1,dt*5)),w=Math.sin(T*4.6),sel=f==='kapat'?1:0;q.s=lerp(q.s||0,sel,Math.min(1,dt*4));o=kar(o,DUR({el:[-.34-.06*w,1.55+.26*w,-.34+.10*w],er:[.34+.06*w,1.55+.26*w,-.34+.10*w],dr:.8}),e*(1-clamp(q.v)));o=kar(o,DUR({er:[.34+.14*Math.sin(T*7),1.86,-.10]}),q.s)}
      else{const s=q.x<0?-1:1;if(!yr)q.a+=sar((s<0?-PI/2:PI/2)-q.a)*Math.min(1,dt*5);/* çömelip çeker */const is=f==='bag'&&this.t>.9&&this.t<3.1||f==='coz'&&this.t>.3&&this.t<1.7;q.e=lerp(q.e||0,is?1:0,Math.min(1,dt*6));const c=Math.sin(T*8+k);if(q.e>.01)o=kar(o,DUR({h:[0,.56,.10],l:.50+.10*c,fl:[-.14,.095,-.16,0],fr:[.14,.16,.24,-.5],el:[-.14,.62+.08*c,-.46+.08*c],er:[.14,.62+.08*c,-.46+.08*c],kn:.3,dr:.6}),q.e);if(f==='bag'&&this.t>=3.05&&s>0)o=kar(o,DUR({er:[.20,1.42,-.44],dr:.5}),yum((this.t-3.05)/.25))}
      const gor=!(k&&f==='ac'&&this.t<.7)&&!(k&&f==='kapat'&&this.yk&&this.t>3.2);if(gor)this.adam(k+1,o,q.x,y,q.z,q.a);else AD[k+1].goster(0);
      if(!k)for(const j of[0,1]){const t=this.cu[j],e=15+j*3;this.w(0,0,0);const c=Math.cos(q.a),s=Math.sin(q.a),x=o[e],z=o[e+2];this.koy(t,q.x+x*c+z*s,y+o[e+1]-.03,q.z-x*s+z*c,q.a,-.5+(1-(q.e||0))*2.4);this.gz(t,f!=='kapat'||this.yk)}}
    if(f==='sur'||f==='bin'){const y=this.yk?YUVA[this.i]:null;if(y!==null)for(const q of this.is.slice(1))q.hz=y-(q.x>0?.9:-.9)}else if(f==='coz')for(const q of this.is.slice(1))q.hz=a.z;
    /* araba geçerken duvara yaslan */
    if(f==='kapat'&&!this.yk){/* alıcı çantayı verir */const t=this.t,g=clamp(t/1.5),p=PARK(1),x=p.x+2.2,z=p.z-1.2,q=this.is[0];q.hx=q.x=x+.62;q.hz=q.z=z;q.a=PI/2;const ver=yum((t-1.5)/.5),al=yum((t-2.3)/.5);const o=kar(DUR(),DUR({er:[.10,1.06,-.52],l:.08}),ver*(1-al)),o2=kar(t<1.5?yuru(t*1.3,1.5*(1-smooth(1.1,1.5,t)),T):DUR(),DUR({er:[.10,1.06,-.50],l:.08}),yum((t-1.7)/.5)*(1-al));const px=lerp(x-2.9,x-.55,g*(2-g));this.adam(1,o,q.x,0,q.z,PI/2);this.adam(0,al>.9?kar(o2,DUR({el:[-.34,1.62,-.20]}),yum((t-3)/.4)):o2,px,0,z,-PI/2);const k2=t>2.2,hx=k2?px:q.x,hk=k2?-PI/2:PI/2,oo=k2?o2:o,c=Math.cos(hk),s=Math.sin(hk);this.koy(this.ca,hx+oo[18]*c+oo[20]*s,oo[19]-.03,z-oo[18]*s+oo[20]*c,hk+PI/2);this.gz(this.ca,1)}
    else if(this.ca)this.gz(this.ca,0);
    if(f==='kapat'&&this.yk){const t=this.t,g=Math.min(1,t/3);this.adam(0,kar(yuru(t*1.3,1.5,T),DUR({er:[.34+.14*Math.sin(T*7),1.86,-.10]}),0),2.6,0,DIP+lerp(1,7,g),PI);if(!this.kd){this.kd=1;this.is[1].hx=-4;this.is[2].hx=4}}
    else if(!['bin','in','kapat'].includes(f))AD[0].goster(0);
    /* yere düşen yeşil oklar ve park yeri */const sr=f==='sur',p=this.yk?{x:0,z:DIP-3}:PARK(this.sb);this.ok.forEach((t,j)=>{const v=sr&&a&&(this.yk?a.z<DIP-6:a.z<DIP-2);this.gz(t,v);if(!v)return;const d=Math.hypot(p.x-a.x,p.z-a.z),u=((T*.55+j/3)%1),k=Math.min(d-1.5,4+u*9);this.koy(t,lerp(a.x,p.x,k/d),.03,lerp(a.z,p.z,k/d),Math.atan2(p.x-a.x,p.z-a.z));t.m.scale.setScalar(Math.max(.05,Math.sin(u*PI)))});this.gz(this.yr,!this.yk&&(sr||f==='in'&&this.t<1));if(!this.yk&&this.sb<this.n){const q=PARK(this.sb);this.koy(this.yr,q.x,.01,q.z)}}
  /* tepe lambası döner, ambar ya da far ışığı */
  isik(ac,rk){const T=this.T,hr=this.f==='ac'||this.f==='kapat'&&this.yk;this.lm.forEach((t,j)=>{this.koy(t,(j?1:-1)*2.35,0,DIP+.6);t.m.scale.setScalar(hr?.85+.35*Math.max(0,Math.sin(T*9+j*PI)):.8)});const A0=this.G.fx;if(A0.flash>0||U.uSun.value.y>.25)return;const a=this.ar[this.i],ic=this.f==='bag'||this.f==='coz';if(a&&(this.f==='sur'||this.f==='bin')&&a.z<DIP+4)this.w(a.x+Math.sin(a.a)*6,2.2,a.z+Math.cos(a.a)*6);else if(ic||this.f==='sur')this.w(0,this.h+2.6,(a?.z??-18)-2);else this.w(5,6,DIP-4);U.uFlash.value.set(A.x,A.y,A.z,(ic?.10:.16)/U.uDim.value);U.uFlC.value.set(1,.86,.64)}
  ses(){const G=this.G,a=this.ar[this.i],c=this.f==='sur'||this.f==='bin'&&this.t>3||(this.f==='bag'||this.f==='in')&&this.t<.9;G.ui.app.motor.ses(c?1:0,c&&a?clamp(Math.abs(a.v)/13+Math.abs(a.v)%3/9*.5)*.75:0)}
  /* ---- kamera ---- */
  kamera(G,dt){const c=G.g.cam,I=G.input,port=c.aspect<1,a=this.ar[Math.min(this.n-1,Math.max(0,this.i))],f=this.f,t=this.t,P=V(),L=V();let fov=port?62:52;const ar=(x,y,z,o)=>{const q=Math.cos(a.a),s=Math.sin(a.a);return this.w(a.x+x*q+z*s,this.zy(a.z)+y,a.z-x*s+z*q,o)};
    const ark=o=>{const h=a.a+I.look[0]*1,d=port?8.4:6.7,g=clamp(-I.look[1],-.15,.9);let x=a.x-Math.sin(h)*d,z=a.z-Math.cos(h)*d;const ic=z>MZ-4;let y=Math.max(this.zy(z),this.zy(a.z)-.9)+2.35+g*4;if(ic||a.z>MZ+1&&!this.yk){x=clamp(x,-1.9,1.9);z=Math.min(z,-10.6);y=this.yk?Math.min(y,this.h+2.25):a.z>MZ?this.h+2.95:Math.max(this.h+.95,Math.min(this.h+2.5,this.zy(a.z)+3.1))}this.w(x,y,z,o);ar(0,1.05,2.6,L)};
    if(f==='sur'){ark(P);fov=(port?66:58)+Math.min(8,Math.abs(a.v))}
    else if(f==='bin'||f==='in'){const e=f==='bin'?yum(t/3.3):.25+.35*yum(t/3.3),th=lerp(.95,-.55,e),r=port?9.6:6.0;ar(Math.cos(th*.9)*r*.95,lerp(1.35,1.9,e),Math.sin(th)*r*.85,P);ar(.5,.95,0,L);fov=port?56:46;if(f==='bin'&&t>2.75){const k=yum((t-2.75)/.6),p0=P.clone(),l0=L.clone();ark(P);P.lerpVectors(p0,P,k);L.lerpVectors(l0,L,k);fov=lerp(fov,port?66:58,k)}}
    else if(f==='bag'||f==='coz'){const s=this.i%2?1:-1;this.w(s*lerp(2.35,1.5,yum(t/3.4)),this.h+lerp(1.75,1.35,yum(t/3.4)),a.z-lerp(5.0,4.4,yum(t/3.4)),P);this.w(s*-.5,this.h+.75,a.z,L);fov=port?74:60}
    else{const k=f==='ac'?yum(t/4.5):1-yum(t/5)*.8,r=port?40:25;if(f==='kapat'&&!this.yk){const p=PARK(1);this.w(p.x+1.6,1.55,p.z-5.6-(port?1.5:0),P);this.w(p.x+1.9,1.15,p.z,L);fov=port?54:42}else{const th=lerp(.95,.62,k);this.w(Math.sin(th)*r+2,lerp(3.2,4.6,k),DIP+2-Math.cos(th)*r,P);this.w(0,3.4,MZ-3,L);fov=port?56:48}}
    /* duvarın içine girme */if(this.ck&&f==='sur'||!G.g.cut&&f==='sur'){const k=1-Math.exp(-dt*7);this.cp.lerp(P,k);this.cl.lerp(L,1-Math.exp(-dt*11))}else{this.cp.copy(P);this.cl.copy(L)}this.ck=0;
    c.near=.12;c.up.set(0,1,0);c.position.copy(this.cp);if(G.shake>.004){c.position.x+=(Math.random()-.5)*G.shake*.5;c.position.y+=(Math.random()-.5)*G.shake*.5}c.fov=fov;c.lookAt(this.cl);c.updateMatrixWorld()}
  bitir(){const G=this.G;for(const t of this.L){G.g.solid.remove(t.m);if(t.s)G.g.shA.remove(t.s)}this.L=[];AD?.forEach(a=>a.goster(0));if(G.me?.pl)G.me.pl.burun=0;U.uFlash.value.w=0;U.uFlC.value.set(1,.55,.2);G.ui.app.motor?.ses(0);this.bitti=1}
}
