// Koli taşıma: pilot kolileri minibüsten alıp yükleme bandına koyar, varışta banttan alıp alıcının minibüsüne taşır.
import * as T from './lib/three.module.min.js';
import {Build} from './build.js';
import {teker} from './araba.js';
import {zemin} from './gemi.js';
import {clamp} from './map.js';
import {DUR,kar,yuru} from './adam.js';
import {adamlar} from './yukle.js';
import {U} from './glsl.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),A=V(),PI=Math.PI,GE={},lerp=(a,b,t)=>a+(b-a)*t,sar=a=>Math.atan2(Math.sin(a),Math.cos(a)),yum=t=>{t=clamp(t);return t*t*(3-2*t)};
const bir=(k,f)=>GE[k]||(GE[k]=(b=>{f(b);return b.geo()})(new Build(1)));
export function koliCiz(b,x=0,y=0,z=0,a=0,s=1){b.at(x,y,z,a,q=>{q.s('#a9814f',.9,0,1).box(.56,.44,.46,0,0,0);q.s('#d8c59a',.55).box(.565,.445,.09,0,0,0);q.s('#efe9da',.8).box(.20,.13,.465,.13,.20,0);q.s('#22272a',.8).box(.12,.012,.468,.13,.28,0).box(.09,.012,.468,.13,.24,0);q.s('#7d5c34',.9).box(.56,.006,.008,0,.44,0)},s,s,s)}
const koliGeo=()=>bir('koli',b=>koliCiz(b));
/* panelvan: +z önü, arkası açık; zemin y .62 */
const KZ=.64,vanGeo=(r,k)=>bir('van'+k,b=>{const w=.98,bo=()=>b.s(r,.34,.18),Y0=.42,Y1=2.34;
  bo();for(const s of[-1,1]){b.box(.06,Y1-Y0,3.9,s*(w-.03),Y0,-.75);/* şoför mahalli yanı */const P=[[1.2,Y0],[1.2,Y1],[1.55,Y1],[2.12,1.42],[2.74,1.16],[2.82,.98],[2.84,Y0]],X=s*w;for(let i=1;i<P.length-1;i++){const f=[[X,P[0][1],P[0][0]],[X,P[i][1],P[i][0]],[X,P[i+1][1],P[i+1][0]],[X,P[i+1][1],P[i+1][0]]];b.quad(...(s>0?f.reverse():f))}}
  b.box(2*w,.06,4.25,0,Y1-.06,-.575);b.box(2*w,.10,3.9,0,Y0,-.75);b.s('#4c4337',.9,0,6).box(2*w-.14,.04,3.8,0,KZ-.05,-.75);b.s('#6d7478',.7,.3).box(2*w-.1,Y1-KZ,.05,0,KZ,1.14);b.s('#9aa1a4',.7,.2);for(const s of[-1,1])for(const y of[1.0,1.6])b.box(.03,.05,3.7,s*(w-.075),y,-.75);
  bo();const yz=(a,c)=>b.quad([-w,a[1],a[0]],[w,a[1],a[0]],[w,c[1],c[0]],[-w,c[1],c[0]]);yz([2.12,1.42],[1.55,Y1]);yz([2.74,1.16],[2.12,1.42]);yz([2.82,.98],[2.74,1.16]);yz([2.84,Y0],[2.82,.98]);b.quad([-w,Y1,1.55],[w,Y1,1.55],[w,Y1,1.2],[-w,Y1,1.2]);
  /* camlar */b.s('#0c1216',.05,.5);b.quad([-.88,1.47,2.10],[.88,1.47,2.10],[.84,2.24,1.62],[-.84,2.24,1.62]);for(const s of[-1,1]){const X=s*(w+.006),f=[[X,1.40,1.30],[X,1.42,2.02],[X,2.16,1.60],[X,2.16,1.30]];b.quad(...(s>0?f.reverse():f))}
  /* ön: ızgara, far, tampon, ayna */b.s('#15181a',.6,.2).box(1.1,.24,.04,0,.72,2.83);b.s('#22272a',.7).box(2*w+.02,.26,.16,0,.36,2.82);b.s('#fff4da',.2,0,0,.9);for(const s of[-1,1])b.box(.34,.17,.05,s*.74,.80,2.81);b.s('#1a1d1f',.6);for(const s of[-1,1])b.box(.20,.26,.10,s*1.10,1.42,2.0);b.s('#f0efe9',.5).box(.52,.12,.02,0,.44,2.91);
  /* arka kapılar açık, stop lambaları */bo();for(const s of[-1,1])b.at(s*w,Y0+.1,-2.70,s*1.95,q=>q.box(.94,Y1-Y0-.16,.05,-s*.47,0,0));b.s('#ff2a18',.3,0,0,.7);for(const s of[-1,1])b.box(.05,.34,.05,s*(w-.02),1.0,-2.72);b.s('#22272a',.7).box(2*w,.16,.14,0,.36,-2.72);b.s('#1b1d1f',.9).box(1.5,.2,4.6,0,.26,0);
  b.s(k?'#f2efe6':'#c8102e',.45);for(const s of[-1,1])b.box(.012,.10,3.7,s*(w+.004),1.28,-.75);
  for(const z of[-1.75,2.0]){b.s('#0a0b0c',.9);for(const s of[-1,1])b.at(s*(w-.1),.36,z,0,q=>q.lathe([[0,-.13],[.43,-.13],[.43,.135],[.40,.14],[0,.14]],22),1,1,1,0,PI/2);for(const s of[-1,1])teker(b,s*(w-.06),z,.35,.24)}});
/* bantlı yükleyici: alçak ucu x=x0, yüksek ucu x=x1 */
const BY=.80,bantGeo=(k,x0,x1,y1)=>bir('bant'+k,b=>{const L=Math.hypot(x1-x0,y1-BY),e=Math.atan2(y1-BY,x1-x0);b.at(x0,BY,0,0,q=>{q.s('#e0a91f',.45,.3);for(const s of[-1,1])q.box(L,.16,.07,L/2,-.13,s*.42);q.s('#16181a',.95).box(L,.05,.76,L/2,-.07,0);q.s('#2c3033',.9);for(let x=.15;x<L;x+=.34)q.box(.03,.016,.72,x,-.02,0);q.s('#9aa1a4',.35,.8);for(const x of[.02,L-.02])q.tube([[x,-.05,-.40],[x,-.05,.40]],.06,12)},1,1,1,0,e);
  const cx=(x0+x1)/2-.1,l=Math.min(3.4,Math.max(1.9,(x1-x0)*.62)),yb=x=>BY+(x-x0)*Math.tan(e)-.16;b.s('#e0a91f',.45,.25).box(l,.36,1.24,cx,.26,0);b.s('#2b3033',.7).box(l*.7,.06,1.26,cx,.62,0);b.s('#8f979a',.4,.7);for(const x of[cx-l*.36,cx+l*.36])for(const s of[-1,1])b.tube([[x,.58,s*.34],[x,Math.max(.62,yb(x)),s*.34]],.045,8);b.s('#1b1e20',.7).box(.30,.5,.34,cx-l*.2,.62,.82);b.s('#ff3b2a',.3,0,0,.6).cyl(.03,.03,.03,10,cx-l*.2,1.12,.86);b.s('#48e07a',.3,0,0,.6).cyl(.03,.03,.03,10,cx-l*.2,1.12,.76);for(const x of[cx-l*.32,cx+l*.32])for(const s of[-1,1])b.at(x,0,s*.58,PI/2,q=>teker(q,s*1e-4,0,.27,.2))});
const halkaGeo=()=>bir('halka',b=>{b.s('#48e07a',.5,0,0,1).lathe([[.62,0],[.62,.02],[.70,.02],[.70,0]],40)}),okGeo=()=>bir('ok',b=>{b.s('#48e07a',.5,0,0,1).lathe([[0,0],[.16,.26],[.055,.26],[.055,.52],[0,.52]],4)});
/* kargo kapısı: gövdenin burundan dörtte bir gerisindeki en geniş yeri */
function kapak(pl){const g=pl.md.geo;if(g.kpk)return g.kpk;const P=g.attributes.position,n=P.count;let z0=1e9,z1=-1e9;for(let i=0;i<n;i++){const z=P.getZ(i);z0=Math.min(z0,z);z1=Math.max(z1,z)}const Z=z0+(z1-z0)*.27;let x=-.3,y=0;for(let i=0;i<n;i++)if(Math.abs(P.getZ(i)-Z)<.45&&P.getX(i)<x){x=P.getX(i);y=P.getY(i)}return g.kpk={x,y,z:Z}}
const TASI=DUR({el:[-.21,.98,-.40],er:[.21,.98,-.40],dr:.3});
const kollar=(o,k)=>{for(let i=15;i<21;i++)o[i]+=(TASI[i]-o[i])*k;return o};
export class Koli{
  constructor(G,s){const me=G.me;this.G=G;this.s=s;this.koli=1;this.yk=s.t==='yukle';this.n=s.n||4;this.L=[];this.tam=0;this.T=0;this.p0=me.p.clone();this.yaw=me.yaw;this.y0=zemin(me.p.x,me.p.z);this.C=Math.cos(me.yaw);this.S=Math.sin(me.yaw);
    const K=kapak(me.pl),yc=Math.max(1.05,me.p.y-this.y0+K.y+.05),L=Math.max(2.7,(yc-BY)*2.1),x1=K.x+.12,x0=x1-L;this.z=K.z;this.b={x0,x1,y1:yc};this.pid=G.pid;
    this.mesh(bantGeo(G.pid,x0,x1,yc));this.koy(this.L[0],0,0,this.z);this.vx=x0-7.2;this.van=this.mesh(vanGeo(this.yk?'#dfe2e0':'#1f3f5c',this.yk?0:1));this.vd=0;
    this.pb={x:x0-.72,z:this.z};this.pv={x:this.vx+.62,z:this.z};/* alınacak ve bırakılacak yer */this.al=this.yk?this.pv:this.pb;this.ko=this.yk?this.pb:this.pv;
    /* koliler: oyuncunun n tane, işçinin 3 tane */this.k=[];const N=this.n+(s.yar??3);for(let i=0;i<N;i++)this.k.push({m:this.mesh(koliGeo()),d:this.yk?'van':'ucak',i,t:0,p:V(),a:0});
    this.ha=this.mesh(halkaGeo(),0);this.ok=this.mesh(okGeo(),0);this.AD=adamlar(G.g);this.AD.forEach((a,i)=>{a.kask(i>0);a.goster(0)});
    this.me={x:this.pv.x+2.6,z:this.z+3.4,a:0,v:0,u:0,el:null,is:null,t:0};this.ic={x:this.pv.x+1.4,z:this.z-1.5,a:0,v:0,u:0,el:null,is:null,t:0,bk:0};this.ka=PI/2*(this.yk?1:-1);this.cp=V();this.cl=V();this.faz('ac')}
  mesh(g,sh=1){const t=this.G.mesh(g,sh);t.m.rotation.order='YXZ';this.L.push(t);return t}
  w(x,y,z,o=A){return o.set(this.p0.x+x*this.C+z*this.S,this.y0+y,this.p0.z-x*this.S+z*this.C)}
  koy(t,x,y,z,a=0,rx=0,rz=0){this.w(x,y,z,t.m.position);t.m.rotation.set(rx,this.yaw+a,rz);return t}
  gz(t,v){t.m.visible=!!v;if(t.s)t.s.visible=!!v}
  faz(f){this.f=f;this.t=0;this.G.g.cut=1;this.kes=1;this.yaz()}
  yaz(){const u=this.G.ui,t=this.G.input.touch,y=this.yk,m=this.me,n=`${Math.min(this.n,this.tam+1)} / ${this.n}`;this.G.n=this.tam;if(this.f==='ac')u.goal(y?'Koliler uçağa yüklenecek':'Alıcı seni bekliyor','');else if(this.f==='sur')u.goal(m.el?(y?'Koliyi banda bırak':'Koliyi minibüse koy'):(y?'Minibüsten koli al':'Banttan koli al'),n+' · '+(t?'Solda sürükle, yürü':'W yürü, A D dön'));else u.goal(y?'Yükleme tamam':'Teslim tamam','')}
  gec(){if(this.f==='sur'){if(!this.oto){this.oto=1;return}this.tam=this.n;for(const q of this.k)q.d='yok';this.me.el=this.ic.el=null;this.faz('son')}else this.t=99}
  /* bantta koli: u 0 alçak uç, 1 uçağın kapısı */
  bant(u,o){const{x0,x1,y1}=this.b;return o.set(lerp(x0+.25,x1,u),lerp(BY+(y1-BY)*.25/(x1-x0),y1,u)+.02,this.z)}
  yer(q,o){/* minibüsteki sıra: arkadan öne, ikişer */const i=this.yk?q.i:this.k.length-1-(q.vi??0),r=i>>2,c=i&1,h=(i>>1)&1;return o.set(this.vx-.55-r*.62,KZ+h*.45,this.z+(c?-.34:.34))}
  /* taşıyan kişi: m, hedefe yürür, yaklaşınca alır ya da bırakır */
  kisi(m,dt,hx,hz,oyn){if(m.is){m.t+=dt;const s=m.is,e=clamp(m.t/.62),q=m.q;m.v*=Math.exp(-dt*12);m.a+=sar(s.a-m.a)*Math.min(1,dt*10);this.elde(m,A);if(s.k==='al')q.p.lerpVectors(s.p,A,yum((e-.35)/.65));else q.p.lerpVectors(A,s.p,yum(e/.75));q.a=m.a;if(e>=1){if(s.k==='al'){m.el=q;q.d='el'}else{q.d=s.d;q.t=0;m.el=null;this.G.snd.tone(110,.07,'square',.05,70);if(oyn){this.tam++;this.G.snd.tick()}}m.is=null;if(oyn)this.yaz()}return}
    const al=!m.el,h=al?this.al:this.ko,d=Math.hypot(hx-m.x,hz-m.z);if(Math.hypot(h.x-m.x,h.z+(oyn?0:-.0)-m.z)<(oyn?.95:.55)){if(al){const q=this.siradaki(oyn);if(q){m.q=q;q.d='ara';m.is={k:'al',p:q.p.clone(),a:this.bak(al)};m.t=0;return}}else{const q=m.el;q.vi=this.vs=(this.vs??-1)+(this.yk?0:1);const p=this.yk?this.bant(0,V()):this.yer(q,V());if(!this.yk||!this.k.some(c=>c.d==='bant'&&c.t<.62)){m.q=q;m.is={k:'koy',p,d:this.yk?'bant':'bitti',a:this.bak(al)};m.t=0;return}if(!this.yk)this.vs--}}
    return d}
  bak(al){const van=al===this.yk;return van?PI/2:-PI/2}
  siradaki(oyn){if(oyn&&this.tam>=this.n)return null;if(this.yk){const L=this.k.filter(q=>q.d==='van');return oyn||L.length>this.n-this.tam-(this.me.el?1:0)?L[L.length-1]:null}const q=this.k.find(q=>q.d==='bant'&&q.t<=0);const kal=this.k.filter(q=>q.d==='bant'||q.d==='ucak').length;return q&&(oyn||kal>this.n-this.tam-(this.me.el?1:0))?q:null}
  elde(m,o){const c=Math.cos(m.a),s=Math.sin(m.a);return o.set(m.x-s*.46,.80+Math.abs(Math.sin(m.u*PI*2))*.02*m.v,m.z-c*.46)}
  ilerle(m,dt,yon,hiz){m.v+=(hiz-m.v)*Math.min(1,dt*8);if(hiz>.05)m.a+=sar(yon-m.a)*Math.min(1,dt*9);m.x-=Math.sin(m.a)*m.v*dt;m.z-=Math.cos(m.a)*m.v*dt;m.x=clamp(m.x,this.vx+.45,this.b.x0-.5);m.z=clamp(m.z,this.z-7,this.z+7);m.u=(m.u+m.v*dt/(1.15+m.v*.28))%1}
  ciz(k,m,ek){let o=yuru(m.u,m.v,this.T+k*2);const el=m.el||m.is;if(el)o=kollar(o,m.is?.k==='al'?yum(m.t/.25):m.is?.k==='koy'?1-yum((m.t-.42)/.2):1);if(m.is){const e=Math.sin(clamp(m.t/.62)*PI);o[1]-=.10*e;o[3]+=.16*e}if(ek)o=ek(o);this.w(m.x,0,m.z);this.AD[k].goster(1);this.AD[k].uygula(o,A.x,A.y,A.z,this.yaw+m.a)}
  tick(dt){const G=this.G,me=G.me,I=G.input,m=this.me,i=this.ic;this.T+=dt;this.t+=dt;me.p.copy(this.p0);me.v.set(0,0,0);me.w.set(0,0,0);me.thr=me.eng=0;me.gear=1;
    if(this.f==='ac'){const e=clamp(this.t/2.1),hx=this.al.x+(this.yk?1.9:-1.9),hz=this.z+.9;const yon=Math.atan2(-(hx-m.x),-(hz-m.z));this.ilerle(m,dt,yon,Math.hypot(hx-m.x,hz-m.z)>.2?1.5:0);if(this.t>2.4){this.ka=m.a=this.yk?PI/2:-PI/2;this.faz('sur')}}
    else if(this.f==='sur'){const h=m.el?this.ko:this.al,yh=Math.atan2(-(h.x-m.x),-(h.z-m.z)),d=this.kisi(m,dt,h.x,h.z,1);
      if(d!==undefined){if(G.auto||this.oto)this.ilerle(m,dt,yh,d>.5?2.3:0);else{let g=-I.p*(I.inv||1),r=I.r;const l=Math.min(1,Math.hypot(g,r));if(l<.12)this.ilerle(m,dt,m.a,0);else{/* düz yürürken kamera hafifçe hedefe döner */if(g>.2&&Math.abs(r)<.25)this.ka+=sar(yh-this.ka)*Math.min(1,dt*2.4);else this.ka-=r*dt*1.5;this.ilerle(m,dt,this.ka+Math.atan2(-r,g),2.5*l)}}}
      if(m.is)this.ka+=sar((m.is.k==='al'?-this.bak(1):-this.bak(0))-this.ka)*Math.min(1,dt*2.2);if(G.auto||this.oto)this.ka+=sar(m.a-this.ka)*Math.min(1,dt*3);
      if(this.tam>=this.n)this.bk=(this.bk||0)+dt;if(this.bk>.8&&!m.is&&!i.is&&(this.bk>2.6||!i.el&&!this.k.some(q=>/^(van|ucak|bant)$/.test(q.d)))){if(this.yk)for(const q of this.k)if(q.d!=='el')q.d='yok';this.faz('son');G.snd.ok?.()}}
    /* işçi kendi kolilerini taşır */if(this.f==='sur'){if(i.bk>0){i.bk-=dt;this.ilerle(i,dt,i.a,0)}else{const h=i.el?this.ko:this.al,kal=this.siradaki(0);if(!i.el&&!i.is&&!kal){/* boşta kenarda durur */const hx=this.al.x+(this.yk?1.6:-1.6),hz=this.z-2.2,d=Math.hypot(hx-i.x,hz-i.z);this.ilerle(i,dt,d>.25?Math.atan2(-(hx-i.x),-(hz-i.z)):Math.atan2(-(m.x-i.x),-(m.z-i.z)),d>.25?1.3:.06)}else{/* oyuncuyla üst üste binmesin */const ya=Math.hypot(m.x-h.x,m.z-h.z)<1.3&&Math.hypot(i.x-h.x,i.z-h.z)<2.1;const d=ya?9:this.kisi(i,dt,h.x,h.z,0);if(ya)this.ilerle(i,dt,Math.atan2(-(h.x-i.x),-(h.z-i.z)),0);else if(d!==undefined){const yn=Math.abs(h.x-i.x)>1.6?-1.25:0;this.ilerle(i,dt,Math.atan2(-(h.x-i.x),-(h.z+yn-i.z)),d>.4?1.95:0)}}}}else this.ilerle(i,dt,i.a,0);
    /* bant */let ses=0;for(const q of this.k){if(q.d==='van')this.yer(q,q.p),q.a=(q.i*37%7-3)*.03+PI/2;else if(q.d==='bant'){const L=this.b.x1-this.b.x0;if(this.yk){q.t+=dt*1.25/L;ses=1;if(q.t>=1)q.d='yok'}else{const on=this.k.some(c=>c!==q&&c.d==='bant'&&c.t<q.t&&q.t-c.t<.72/L);if(q.t>0&&!on){q.t=Math.max(0,q.t-dt*1.1/L);ses=1}}this.bant(q.t,q.p);q.a=PI/2}else if(q.d==='el'){const s=this.me.el===q?this.me:this.ic;this.elde(s,q.p);q.a=s.a}else if(q.d==='ucak'&&!this.k.some(c=>c.d==='bant'&&c.t>1-.8/(this.b.x1-this.b.x0))&&this.k.filter(c=>c.d==='bant').length<3){q.d='bant';q.t=1;this.bant(1,q.p)}
      const v=q.d!=='ucak'&&q.d!=='yok';this.gz(q.m,v);if(v){const e=q.d==='bant'||(q.d==='ara')?0:0;this.koy(q.m,q.p.x-(q.d==='bitti'||q.d==='van'?this.vd:0),q.p.y,q.p.z,q.a,0,q.d==='bant'?Math.atan2(this.b.y1-BY,this.b.x1-this.b.x0)*0:e)}}
    if(ses&&(this.bs=(this.bs||0)-dt)<0){this.bs=.5;G.snd.noise(.55,150,2,.06,150,'lowpass')}
    /* son: minibüs uzaklaşır, el sallanır */let ek=null,ei=null;if(this.f==='son'){const t=this.t;this.vd=t>.7?(t-.7)**2*1.5:0;G.ui.app.motor.ses(t>.3?1:0,clamp((t-.3)/3)*.5);for(const q of[m,i])q.a+=sar((q===m?Math.atan2(this.vx-this.vd-m.x,0)*0+PI/2:PI/2)-q.a)*Math.min(1,dt*5);const sl=o=>kar(o,DUR({er:[.34+.14*Math.sin(this.T*7),1.84,-.12]}),yum((t-.9)/.3));ek=ei=sl;if(t>3.3)return 1}
    this.koy(this.van,this.vx-2.72-this.vd,0,this.z,-PI/2);this.ciz(0,m,ek);this.ciz(1,i,ei);
    /* bandın başındaki operatör ve listeli görevli */const bx=(this.b.x0+this.b.x1)/2-.3;this.w(bx,0,this.z+1.55);this.AD[2].goster(1);this.AD[2].uygula(kar(DUR(),DUR({er:[.16,1.06,-.48],l:.06,kn:.1}),.8+.2*Math.sin(this.T*2)),A.x,A.y,A.z,this.yaw);const lx=this.vx+.5,lz=this.z+2.7;this.w(lx,0,lz);this.AD[3].goster(1);const yz=Math.atan2(-(m.x-lx),-(m.z-lz)),o3=DUR({el:[-.12,1.14,-.36],er:[.06+.03*Math.sin(this.T*9),1.20,-.36],dr:.7});o3[5]=.25+.2*Math.sin(this.T*.7);this.AD[3].uygula(o3,A.x,A.y,A.z,this.yaw+yz);
    const sr=this.f==='sur'&&!m.is,h=m.el?this.ko:this.al;this.gz(this.ha,sr);this.gz(this.ok,sr);if(sr){this.koy(this.ha,h.x,.03,h.z);this.ha.m.scale.setScalar(.9+.08*Math.sin(this.T*5));this.koy(this.ok,h.x,(m.el===null&&this.yk?1.9:1.75)+.10*Math.sin(this.T*4),h.z,this.T*1.5)}
    if(!(G.fx.flash>0)&&U.uSun.value.y<.25){this.w((this.vx+this.b.x0)/2,4.2,this.z-1);U.uFlash.value.set(A.x,A.y,A.z,.16/U.uDim.value);U.uFlC.value.set(1,.88,.68)}return 0}
  kamera(G,dt){const c=G.g.cam,I=G.input,port=c.aspect<1,m=this.me,f=this.f,t=this.t,P=V(),L=V();let fov=port?60:50;
    if(f==='sur'){const a=this.ka+I.look[0],d=port?4.6:3.9,y=1.95+clamp(-I.look[1],-.4,1)*2;let x=m.x+Math.sin(a)*d+Math.cos(a)*.35,z=m.z+Math.cos(a)*d-Math.sin(a)*.35;/* minibüsün ve bandın içine girmez, yana açılır */const e0=this.vx+1.2-x,e1=x-this.b.x0+.5;if(e0>0&&z>this.z-3.4){x+=e0;z-=Math.min(e0*1.1,3.4)}else if(e1>0&&z>this.z-3.4){x-=e1;z-=Math.min(e1*1.1,3.4)}this.w(x,y,z,P);this.w(m.x-Math.sin(a)*1.6,1.12,m.z-Math.cos(a)*1.6,L)}
    else if(f==='ac'){const e=yum(t/2.4),x=(this.vx+this.b.x0)/2;this.w(x+lerp(4,1,e),lerp(3.4,2.3,e),this.z+lerp(12,port?10:7.5,e),P);this.w(x+lerp(2.5,.2,e),1.1,this.z,L)}
    else{/* pilot da minibüs de kadrajda */const x=lerp(this.vx,m.x,.55),d=Math.abs(m.x-this.vx)*.35;this.w(x+2.4+d*.5,2.1,this.z+(port?8.6:6.2)+d,P);this.w(x+.4-Math.min(3,this.vd*.25),1.1,lerp(this.z,m.z,.4),L)}
    if(this.kes){this.cp.copy(P);this.cl.copy(L);this.kes=0}else{this.cp.lerp(P,1-Math.exp(-dt*7));this.cl.lerp(L,1-Math.exp(-dt*10))}c.near=.12;c.up.set(0,1,0);c.position.copy(this.cp);c.fov=fov;c.lookAt(this.cl);c.updateMatrixWorld()}
  bitir(){const G=this.G;for(const t of this.L){G.g.solid.remove(t.m);if(t.s)G.g.shA.remove(t.s)}this.L=[];this.AD.forEach(a=>a.goster(0));U.uFlash.value.w=0;U.uFlC.value.set(1,.55,.2);G.ui.app.motor?.ses(0)}
}
