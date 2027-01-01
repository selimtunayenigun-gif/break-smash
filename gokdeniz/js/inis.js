// İniş yardımı: en yakın üsse kendi inen uçuş (I ya da düğme) ve elle inerken yolu gösteren halkalar.
import * as T from './lib/three.module.min.js';
import {clamp,AIRPORTS} from './map.js';
import {zemin as ground,GEMILER} from './gemi.js';
import {runwayPose} from './flight.js';
const V3=(x,y,z)=>new T.Vector3(x,y,z),don=a=>Math.atan2(Math.sin(a),Math.cos(a));
const US=[];for(const g of GEMILER)US.push({id:g.id,name:g.name,x:g.x,z:g.z,gemi:g,P:[runwayPose(g.id)]});
for(const a of AIRPORTS){const P=[];a.runs.forEach((_,i)=>{for(const b of[0,1])P.push(runwayPose(a.id,i,b))});US.push({id:a.id,name:a.name,x:a.x,z:a.z,P})}
export class Inis{
  constructor(G){this.G=G;this.sifir()}
  sifir(){this.oto=null;this.yol=null;this.us=null;this.t=0;this.gor=0}
  /* pist eksenine göre konum: boyuna, yana (sağ artı), yön farkı */
  kon(a){const m=this.G.me,dx=m.p.x-a.x,dz=m.p.z-a.z;return{al:dx*a.dx+dz*a.dz,la:-dx*a.dz+dz*a.dx,dy:don(a.yaw-m.yaw)}}
  /* görevin iniş adımında hedef pist bellidir */
  gorev(){const s=this.G.st;return this.G.mode!=='serbest'&&s?.t==='land'?s:null}
  yakin(){const m=this.G.me,s=this.gorev();if(s){const u=US.find(u=>u.id===s.ap);if(u){this.uz=Math.hypot(u.x-m.p.x,u.z-m.p.z);return u}}let b=1e9,r=null;for(const u of US){const d=Math.hypot(u.x-m.p.x,u.z-m.p.z);if(d<b){b=d;r=u}}this.uz=b;return r}
  basla(){const G=this.G,m=G.me;if(this.oto){this.birak();return}if(!this.gor)return;const u=this.yakin();m.oto=1;let b=1e9,a=null;for(const p of u.P){const d=Math.hypot(p.x-p.dx*3000-m.p.x,p.z-p.dz*3000-m.p.z);if(d<b){b=d;a=p}}if(this.gorev()&&G.lr)a=G.lr;const k=this.kon(a);this.sil();this.oto={u,a,f:k.al<-1500&&Math.abs(k.la)<-k.al*.4&&Math.abs(k.dy)<1?1:0,yan:k.la<0?-1:1,t:0,el:0,n:0,as:m.assist};m.assist=1;G.wp=V3(a.x,ground(a.x,a.z)+4,a.z);G.wpn=null;G.ui.goal(u.name+' için inişteyiz',G.input.touch?'Kolu itersen kontrol sana geçer':'Yön tuşlarına basarsan kontrol sana geçer');G.snd.ok()}
  birak(s){const o=this.oto,G=this.G;if(!o)return;this.oto=null;if(G.me){G.me.assist=o.as;G.me.oto=0}if(this.gorev()){const a=G.lr;G.wp=V3(a.x,ground(a.x,a.z)+3,a.z);G.goalText()}else if(G.mode==='serbest'){G.wp=null;G.ui.goal('','')}if(!s)G.ui.toast('Kontrol sende')}
  /* kumandayı uçağa verir; oyuncu kolu iterse hemen bırakır */
  pilot(dt){const o=this.oto,G=this.G,m=G.me,I=G.input;if(!o)return;o.t+=dt;o.el=I.ham>.5?o.el+dt:0;if(o.el>.15||G.polis.y||G.state!=='uçuş'){this.birak(G.state!=='uçuş');return}
    const a=o.a,k=this.kon(a),gy=ground(a.x,a.z),h=m.p.y+m.low-gy,vs=m.s.vs;I.fire=I.ab=I.y=0;I.thrD=0;let yon=0,vy=0,V;
    if(m.ground){m.thr=0;I.brake=1;I.p=0;I.r=clamp((a.yaw?don(m.yaw-a.yaw):0)*1.5-k.la*.02,-.4,.4);if(m.V<1.2){if(this.gorev())return;this.birak(1);G.ui.toast(o.u.name+', indik')}return}
    if(!o.f){const D=clamp(vs*42,1700,2600),x=a.x-a.dx*D-a.dz*o.yan*D*.27,z=a.z-a.dz*D+a.dx*o.yan*D*.27,d=Math.hypot(x-m.p.x,z-m.p.z);yon=don(Math.atan2(-(x-m.p.x),-(z-m.p.z))-m.yaw);let y=gy+260;for(const q of[0,250,600,1100,1700])y=Math.max(y,ground(m.p.x+m.f.x*q,m.p.z+m.f.z*q)+230);for(const q of[150,350,600,900])if(G.duvar(m.p.x+m.f.x*q,m.p.y-20,m.p.z+m.f.z*q))y=Math.max(y,m.p.y+120);vy=clamp((y-m.p.y)*.25,-14,m.V*.3);V=d>3500?m.s.dry*.85:Math.max(vs*1.9,Math.min(95,m.s.dry*.8));if(d<500||k.al<-D*.7&&Math.abs(k.la)<D*.33&&Math.abs(k.dy)<1.2)o.f=1}
    else{const e=Math.max(0,(o.u.gemi?-14:40)-k.al)*.055+(o.u.gemi?.4:1);yon=don(k.dy+clamp(k.la*(k.al>-1200?.005:.003),-.9,.9));vy=clamp((e-h)*.4-.055*m.V,-11,8);if(!o.u.gemi&&h<12)vy=-1.4-h*.12;if(o.u.gemi&&k.al>-30)vy=-5;V=vs*(k.al>-1600?1.32:1.6);
      if(k.al>-1700&&m.gear<.5){m.gear=1;G.snd.gear();G.ui.toast('İniş takımı açıldı')}if(m.gear>.5)m.flap=.6;
      if(k.al>-800&&k.al<-60&&(Math.abs(k.la)>70||h>e+70)||k.al>(o.u.gemi?70:900)){o.f=0;o.n++;m.gear=0;m.flap=0;G.ui.toast('Pas geçtik, yeniden deniyorum')}}
    I.r=clamp(-yon*2.4,-1,1);I.p=clamp((Math.asin(clamp(vy/Math.max(m.V,20),-.45,.45))-m.pitch)*3.5,-1,1);m.thr+=(clamp(.34+(V-m.V)*.07+(vy>3?.3:0),0,1)-m.thr)*Math.min(1,dt*3);if(o.u.gemi&&o.f&&k.al>-40)m.thr=0;I.brake=m.V>V*1.15?1:0}
  sil(){const G=this.G;if(!this.yol)return;this.yol=null;for(const t of G.things)if(t.inis)G.rmThing(t);G.things=G.things.filter(t=>!t.inis);G.ui.goal('','')}
  /* düğme ne zaman görünür, elle inişte halkalar ne zaman yanar */
  tick(dt){const G=this.G,m=G.me,I=G.input;this.gor=(G.mode==='serbest'||this.gorev())&&G.state==='uçuş'&&!m.ground&&G.time>6&&(m.agl>25||this.oto)&&!G.polis.y?1:0;if(I.hit('KeyI'))this.basla();if((this.t-=dt)<0){this.t=.4;const u=this.us=this.yakin();if(!this.oto){let b=null;if(this.gor&&!G.wpn&&!this.gorev())for(const p of u.P){const k=this.kon(p);if(k.al>-4800&&k.al<-120&&Math.abs(k.la)<250-k.al*.35&&Math.abs(k.dy)<.8)b=p}if(b!==this.yol){this.sil();if(b){this.yol=b;const y=ground(b.x,b.z);for(let i=1;i<9;i++){const d=i*420,x=b.x-b.dx*d,z=b.z-b.dz*d;G.thing({inis:1,mark:G.fx.gate(x,y+7+d*.055,z,Math.atan2(b.dx,b.dz),24,[.3,1,.6]),p:V3(x,y+7+d*.055,z)})}G.ui.goal(u.name+' önünde','Halkalardan geç, gazı kıs, '+(I.touch?'Fren düğmesine':'B tuşuna')+' basılı tut')}}}G.ui.inis(this.gor?u:null,this.uz,!!this.oto)}}
}
