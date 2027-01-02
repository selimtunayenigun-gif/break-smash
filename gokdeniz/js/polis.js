// Polis: ateş etmek ve bombalamak suçtur, alçak uçmak değil. Beş yıldıza kadar çıkar; polis uçağını, boyasını ve son görüldüğün yeri hatırlar.
import * as T from './lib/three.module.min.js';
import {Build} from './build.js';
import {ground,clamp} from './map.js';
import {U,mat} from './glsl.js';
import {SPEC} from './flight.js';
import {PAINTS} from './planes.js';
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),UP=new T.Vector3(0,1,0),R=()=>Math.random()*2-1;
export const ESIK=[0,3,26,72,150,270],JET=['Polis','#12213f','#eef1f3','#c8102e',1,.32,.2,0];
/* polis helikopteri: burun -z */
function heliGeo(){const b=new Build(1),L='#16356e',W='#eef1f3';
  const ks=(L2,col,r=.3)=>{b.s(col,r,.15);b.sheet(18,L2.length-1,(u,v)=>{const i=Math.min(L2.length-2,Math.floor(v*(L2.length-1)+1e-6)),t=v*(L2.length-1)-i,q=L2[i].map((e,k)=>e+(L2[i+1][k]-e)*t),a=u*6.2832;return[Math.sin(a)*q[2],q[1]+Math.cos(a)*q[3],q[0]]},{wrap:1})};
  ks([[-3.6,-.35,.05,.05],[-3.3,-.32,.50,.42],[-2.6,-.18,.88,.80],[-1.6,0,1.08,1.08],[0,.05,1.12,1.16],[1.4,.12,1.02,1.05],[2.5,.36,.62,.66],[3.6,.52,.34,.36]],W);
  ks([[3.5,.52,.35,.37],[5.4,.62,.24,.25],[7.6,.74,.17,.18],[8.4,.8,.05,.05]],L);
  b.s('#0b1218',.05,.5);b.sheet(12,5,(u,v)=>{const a=(u-.5)*3.6,z=-3.32+v*2.05,w=.60+.52*Math.sin(Math.min(1,v*1.15)*1.57);return[Math.sin(a)*w*1.012,-.10+v*.10+Math.cos(a)*w*.98,z]});
  for(const s of[-1,1]){b.s('#0b1218',.05,.5).box(.05,.72,1.5,s*1.10,.0,.1);b.s(L,.35,.2).box(.06,.34,4.4,s*1.09,-.62,0);b.s('#23282b',.5,.6).tube([[s*1.15,-1.9,-2.5],[s*1.15,-2.02,-2.1],[s*1.15,-2.02,1.7]],.055,6).tube([[s*.7,-.9,-1.2],[s*1.15,-2.0,-1.3]],.05,5).tube([[s*.7,-.9,.9],[s*1.15,-2.0,1.0]],.05,5)}
  b.s(W,.35,.2).box(.95,.62,2.2,0,1.05,.35,.7,.8);b.s('#23282b',.5,.6).cyl(.12,.10,.55,10,0,1.65,.2);b.s(L,.4,.2).box(.1,1.6,.9,0,.7,7.9,1,.6).box(2.2,.07,.55,0,.72,6.6);b.s('#c8102e',.4).box(.11,.3,.8,0,2.0,8);
  b.s('#ff2015',.3,0,0,1).box(.5,.16,.3,.4,-1.16,-.9);b.s('#2a62ff',.3,0,0,1).box(.5,.16,.3,-.4,-1.16,-.9);b.s('#1c2023',.4,.5).cyl(.24,.24,.34,12,0,-1.35,-2.1);return b.geo()}
function rotorGeo(){const b=new Build(1);b.s('#15181a',.6,.2);for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI/2,q=>q.box(.30,.05,5.2,0,0,2.75));b.cyl(.28,.24,.22,10,0,-.08,0);return b.geo()}
/* arama ışığı ve dönen tepe lambası */
export const isikM=()=>mat('out vec3 vL;out vec3 vP;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}','in vec3 vL,vP;uniform float uK;void main(){float t=sat(-vL.y);float r=length(vL.xz)/max(t,.02);O=vec4(vec3(.75,.88,1.)*uK*(1.-t)*(1.-t)*.055*smoothstep(1.,.4,r)*uLamp,0.);}',{transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,u:{uK:{value:1}}});
export class Polis{
  constructor(G){this.G=G;this.hg=heliGeo();this.rg=rotorGeo();this.cg=new T.ConeGeometry(1,1,20,1,true);this.cg.translate(0,-.5,0);this.im=isikM();this.sifir()}
  sifir(){this.y=0;this.puan=0;this.isi=0;this.gor=0;this.t=0;this.son=null;this.ara=0;this.dt=0;this.cag=0;this.devT=8;this.dev=null;this.sirT=0;this.kon=0;this.yak=0;this.sam=0;this.L=[]}
  get ac(){const G=this.G;return(G.mode==='serbest'||G.kacakP)&&G.state==='uçuş'}
  boya(){const G=this.G,i=G.save.d.paint[G.pid]??0;return i}
  ad(){const G=this.G,p=PAINTS[this.boya()];return`${SPEC[G.pid].name}${p&&this.boya()?', boyası '+p[0].toLocaleLowerCase('tr'):''}`}
  yer(p){return this.G.yer.name(p.x,p.z)||'İstanbul'}
  /* suç: n puan, yer. Ateş ya da patlama binaya, yola, insanlara ya da polise gelirse */
  suc(n,x,z,ne){if(!this.ac)return;const G=this.G;const once=this.y;this.puan=Math.min(330,this.puan+n);let y=0;while(y<5&&this.puan>=ESIK[y+1])y++;if(y>this.y){this.y=y;this.t=0;this.cag=y===1?2.2:.8;this.son={x:G.me.p.x,z:G.me.p.z};this.ara=700;this.gor=1;G.snd.tone(520,.18,'square',.06,780);G.ui.radio('Telsiz',once?['','','Şüpheli durmuyor, ikinci ekip havalandı.','Hava Kuvvetleri devrede, jetler yolda.','Şehir hava sahası kapatıldı. Füze izni var.','Bütün birlikler: hedefi ne pahasına olursa olsun düşürün.'][y]:`${this.yer({x,z})}: ${ne||'uçaktan ateş açıldı'}. Uçak ${this.ad()}.`)}
    if(this.dev&&!this.dev.f.gone&&Math.hypot(this.dev.f.p.x-G.me.p.x,this.dev.f.p.z-G.me.p.z)<3500){const f=this.dev.f;this.dev=null;G.foes.push(f)}}
  heli(x,z,y){const G=this.G,{m,s}=G.mesh(this.hg),r=new T.Mesh(this.rg,m.material),k=new T.Mesh(this.cg,this.im);r.frustumCulled=false;r.position.set(0,1.95,.2);m.add(r);k.frustumCulled=false;k.renderOrder=8;G.g.fx.add(k);k.matrixAutoUpdate=true;
    const f={k:'heli',polis:1,name:'Polis helikopteri',m,s,rot:r,kon:k,p:new T.Vector3(x,Math.max(y||0,ground(x,z)+150),z),v:new T.Vector3(),f:new T.Vector3(0,0,-1),a:Math.random()*6.28,hp:70,max:70,r:4.5,F:{pay:0},gcd:2,mcd:14,yan:Math.random()*6.28,lvl:0,hiz:78};return f}
  jet(x,z,y,l){const G=this.G,f=G.foe('kuzgun',x,y,z,{lvl:l,id:'f16',paint:JET});f.polis=1;f.name='Polis F-16';f.F={...f.F,pay:0};return f}
  cagir(){const G=this.G,me=G.me,y=this.y,L=G.foes.filter(f=>f.polis&&!f.dead&&!f.git),h=L.filter(f=>f.k==='heli').length,j=L.length-h,H=[0,1,2,2,2,2][y],J=[0,0,0,1,2,3][y],P=this.gor||!this.son?me.p:this.son,yer=d=>{const a=Math.random()*6.283;return[clamp(P.x+Math.sin(a)*d,-27e3,27e3),clamp(P.z+Math.cos(a)*d,-27e3,27e3)]};
    if(h<H){const q=yer(1500+Math.random()*500);G.foes.push(this.heli(q[0],q[1],me.p.y*.8));this.cag=5;return}if(j<J){const q=yer(4200);this.jet(q[0],q[1],Math.max(700,me.p.y+200),y-3);this.cag=7;return}this.cag=3}
  /* bir birlik uçağı görüyor mu: uzaklık, alçaklık, bulut, bina ve tepe */
  goruyor(f){const G=this.G,me=G.me,d=f.p.distanceTo(me.p);let r=f.k==='heli'?1900:3400;/* kaçış görevinde takip zamanla gevşer */if(G.st?.t==='kacis')r*=clamp(1.2-G.stT/160,.3,1);const cl=U.uCloud.value;if(me.agl<60)r*=.62;r*=1-.35*(1-(me.s.stealth||1));if(me.p.y>cl.y&&me.p.y<cl.z)r*=.45;if(d>r)return 0;if(d<220)return 1;const n=7,o=G.tmpHit;for(let i=1;i<n;i++){A.copy(f.p).lerp(me.p,i/n);if(A.y<ground(A.x,A.z))return 0;if(A.y<300){o.d=1e9;if(G.city.hit(A.x,A.y,A.z,1,o))return 0}}return 1}
  bitir(){const G=this.G,d=G.save.d;this.y=0;this.puan=0;this.gor=0;this.t=0;for(const f of G.foes)if(f.polis)f.git=1;d.aranan={u:G.pid,b:this.boya(),x:Math.round(this.son?.x||0),z:Math.round(this.son?.z||0),y:this.enY||1};this.enY=0;G.save.put();G.snd.ok();G.ui.banner?.('İzini kaybettirdin');G.ui.radio('Telsiz',`Hedef kayıp. Son görüldüğü yer ${this.son?this.yer(this.son):'bilinmiyor'}. Uçak kayıtlarda: ${this.ad()}.`);this.son=null;this.tanK=25}
  tick(dt){const G=this.G,me=G.me;if(!this.ac){return}
    if(G.insan)G.insan.w.cars.pol=this.y?6+this.y*4:1;this.puan=Math.max(this.y?ESIK[this.y]:0,this.puan-dt*(this.y?0:.05));const a=G.save.d.aranan,ayni=a&&a.u===G.pid&&a.b===this.boya();this.tanK=(this.tanK||0)-dt;
    /* sıradan devriye: tek helikopter, şehrin üstünde gezer; aranan uçağı görürse tanır */
    if(!this.y){if(this.dev&&(this.dev.f.gone||Math.hypot(this.dev.f.p.x-me.p.x,this.dev.f.p.z-me.p.z)>7000)){if(!this.dev.f.gone)this.sil(this.dev.f);this.dev=null}
      if(!this.dev&&(this.devT-=dt)<0&&G.time>20){this.devT=20;const q=Math.random()*6.28,x=me.p.x+Math.sin(q)*3600,z=me.p.z+Math.cos(q)*3600;if(Math.abs(x)<26e3&&Math.abs(z)<26e3&&ground(x,z)>1){const f=this.heli(x,z,0);f.dev=1;this.dev={f}}}
      if(this.dev&&ayni&&this.tanK<0&&(this.gT=(this.gT||0)-dt)<0){this.gT=.6;if(this.dev.f.p.distanceTo(me.p)<1500&&this.goruyor(this.dev.f)&&(this.tanN=(this.tanN||0)+1)>4){this.tanN=0;const y=clamp((a.y||1)-1,1,3);this.puan=ESIK[y]-1;G.ui.toast('Uçağın tanındı');this.suc(1.5,me.p.x,me.p.z,'aranan uçak görüldü')}}}
    if(this.dev){this.ucur(this.dev.f,dt,0)}
    if(!this.y)return;this.enY=Math.max(this.enY||0,this.y);
    const L=G.foes.filter(f=>f.polis&&!f.dead&&!f.git);if((this.cag-=dt)<0)this.cagir();
    if((this.gT=(this.gT||0)-dt)<0){this.gT=.3;const g=L.some(f=>this.goruyor(f))||(!L.length&&this.t<6&&this.gor);if(g){if(!this.gor&&this.t>4)G.ui.radio('Polis',['Uçak görüldü, takipteyim.','Hedef yeniden görüşte.','Buldum onu, peşindeyim.'][Math.random()*3|0]);this.gor=1;this.son={x:me.p.x,z:me.p.z,yaw:me.yaw}}else{if(this.gor){this.t=0;this.ara=600;G.ui.radio('Polis','Görüşü kaybettim, bölgeyi arıyorum.')}this.gor=0}}
    if(this.gor)this.t=0;else{this.t+=dt;this.ara=Math.min(2600,this.ara+dt*45);if(this.t>12+this.y*7)return this.bitir()}
    /* siren: en yakın helikoptere göre */
    if((this.sirT-=dt)<0){this.sirT=.62;let d=1e9;for(const f of L)d=Math.min(d,f.p.distanceTo(me.p));this.sk=!this.sk;const v=clamp(1-d/1800)*.030;if(v>.002)G.snd.tone(this.sk?640:860,.6,'triangle',v,this.sk?860:640)}
    /* beş yıldızda karadan füze */
    if(this.y>=5&&this.gor&&(this.sam-=dt)<0){this.sam=15;const q=Math.random()*6.28,x=me.p.x+Math.sin(q)*1900+me.f.x*900,z=me.p.z+Math.cos(q)*1900+me.f.z*900,g=ground(x,z);B.set(x,g+4,z);A.copy(me.p).sub(B).normalize();A.y+=.5;A.normalize();G.fireM({p:B},B,A,me,{v:380,turn:.72,dmg:30,foe:1});for(let i=0;i<10;i++)G.fx.p(x,g+2,z,R()*9,2+Math.random()*4,R()*9,2.6,2,12,0,.8,.8,.8);G.snd.missile(1200);G.ui.radio('Hava savunma','Füze ateşlendi.')}
    /* yakalanma: yerde dur, helikopter tepende */
    if(me.ground&&me.V<4){const n=L.some(f=>f.k==='heli'&&f.p.distanceTo(me.p)<420);this.yak=n?this.yak+dt:0;if(n&&this.yak>.1&&!this.yk){this.yk=1;G.ui.radio('Polis','Motoru kapat, ellerini göster!')}if(this.yak>5){const c=Math.min(G.save.d.money,400*this.y);G.save.d.money-=c;G.money=0;G.save.d.aranan=null;this.y=0;this.puan=0;G.state='bitti';G.ok=0;G.why=`Yakalandın. Ceza ${c.toLocaleString('tr-TR')} akçe`;G.endT=1.6;G.snd.dead()}}else{this.yak=0;this.yk=0}}
  /* boya ya da uçak değişince kayıt düşer */
  static temiz(S){const a=S.d.aranan;if(a&&(a.u!==S.d.plane||a.b!==(S.d.paint[S.d.plane]??0)))return 1;return 0}
  sil(f){this.G.kill0(f);this.bk(f)}
  bk(f){if(f.kon){this.G.g.fx.remove(f.kon);f.kon=null}}
  /* helikopter: dolaş, izle, ara, uzaklaş */
  ucur(f,dt,alive){const G=this.G,me=G.me,p=f.p;f.a+=dt*.22;f.rot.rotation.y+=dt*34;
    if(f.dead){f.dead+=dt;this.bk(f);f.v.y-=9*dt;p.addScaledVector(f.v,dt);f.m.rotation.y+=dt*5;f.m.rotation.z+=dt*.5;f.m.position.copy(p);if(Math.random()<dt*30)G.fx.p(p.x,p.y,p.z,f.v.x*.4,2,f.v.z*.4,2.2,1.5,7,Math.random()<.4?1:0,.05,.045,.04,2);const g=ground(p.x,p.z);if(p.y<g+2){G.fx.boom(p.x,g+2,p.z,2.2);G.snd.boom(G.dist(p),1);if(g<.5)G.fx.splash(p.x,p.z,5);G.kill0(f)}return}
    const d=p.distanceTo(me.p),W=A;if(f.git){W.copy(p).sub(me.p).setY(0).normalize().multiplyScalar(900).add(p);W.y=p.y+60;f.gt=(f.gt||0)+dt;if(d>2600||f.gt>22){this.sil(f);return}}
    else if(f.dev)W.set(p.x+Math.sin(f.a*.35)*500,0,p.z+Math.cos(f.a*.35)*500);
    else if(this.gor)W.copy(me.p).addScaledVector(me.v,1.4).add(B.set(Math.sin(f.yan+f.a*.5)*230,70,Math.cos(f.yan+f.a*.5)*230));
    else{const s=this.son||me.p;W.set(s.x+Math.sin(f.yan+f.a)*this.ara*.7,0,s.z+Math.cos(f.yan+f.a)*this.ara*.7)}
    const g=Math.max(ground(p.x,p.z),ground(p.x+f.v.x*4,p.z+f.v.z*4)),en=g+(f.dev||!this.gor?190:75);W.y=Math.max(W.y,en);W.y=Math.min(W.y,1700);/* kaçış görevinde helikopter zamanla geride kalır, yavaş uçakla da atlatılır */const mx=f.dev?38:Math.max(f.hiz,Math.min(165,me.V*(d>600?1.15:.98)+6))*(G.st?.t==='kacis'?clamp(1.25-G.stT/130,.55,1):1);B.copy(W).sub(p);const l=B.length();B.multiplyScalar(Math.min(mx,l*.5)/Math.max(l,1));f.v.lerp(B,1-Math.exp(-dt*.9));if(p.y<en-10)f.v.y=Math.max(f.v.y,16);
    /* yapılara girme */
    if(p.y<330){const o=G.tmpHit;o.d=1e9;C.copy(p).addScaledVector(f.v,1.2);if(G.city.hit(C.x,C.y,C.z,14,o))f.v.y=Math.max(f.v.y,24)}
    p.addScaledVector(f.v,dt);const h=Math.hypot(f.v.x,f.v.z);if(!f.git&&!f.dev&&this.gor&&d<900)C.copy(me.p).sub(p);else C.copy(f.v);const yw=Math.atan2(-C.x,-C.z);f.yw=f.yw===undefined?yw:f.yw+Math.atan2(Math.sin(yw-f.yw),Math.cos(yw-f.yw))*Math.min(1,dt*2);f.f.set(-Math.sin(f.yw),0,-Math.cos(f.yw));
    const ile=f.v.x*f.f.x+f.v.z*f.f.z,yn=f.v.x*Math.cos(f.yw)-f.v.z*Math.sin(f.yw);f.m.position.copy(p);f.m.rotation.set(-clamp(ile*.0048,-.3,.3),f.yw,-clamp(yn*.006,-.3,.3),'YXZ');
    if(f.hp<f.max*.5&&Math.random()<dt*10)G.fx.p(p.x,p.y+1,p.z,f.v.x*.4,2,f.v.z*.4,1.8,1,5,0,.07,.07,.07,1);
    /* tepe lambası: kırmızı ve mavi */
    f.lt=(f.lt||0)-dt;if(!f.dev&&!f.git&&f.lt<0){f.lt=.16;f.ls=!f.ls;const s=f.ls?1:-1;G.fx.p(p.x+Math.cos(f.yw)*s*.7,p.y-1.25,p.z-Math.sin(f.yw)*s*.7,f.v.x,f.v.y,f.v.z,.16,2.6,3.4,4,f.ls?1:.10,.12,f.ls?.08:1)}
    const k=f.kon;if(k){k.visible=U.uLamp.value>.15;if(k.visible){C.copy(this.y&&this.gor&&!f.dev?me.p:B.set(p.x+Math.sin(f.a*2)*90,g,p.z+Math.cos(f.a*2)*90)).sub(p);const L=Math.min(600,C.length()*1.25);k.position.set(p.x,p.y-1.3,p.z);k.quaternion.setFromUnitVectors(B.set(0,-1,0),C.normalize());k.scale.set(L*.09,L,L*.09);k.updateMatrixWorld(true)}}
    if(alive&&!f.dev&&!f.git&&this.gor){if(this.y>=2)G.shootAt({...KOP,p:f.p,r:3,get gcd(){return f.gcd},set gcd(v){f.gcd=v},get bn(){return f.bn||0},set bn(v){f.bn=v}},dt,850,this.y>3?.035:.055,2.6+this.y*.4,640,this.y>3?1:.7);else if((this.uy=(this.uy||0)-dt)<0){this.uy=14;G.ui.radio('Polis',['Uçağı en yakın piste indir!','Silahını bırak, beni takip et!','Son uyarı: piste in!'][Math.random()*3|0])}}}
}
const KOP={boat:0,lvl:0};
