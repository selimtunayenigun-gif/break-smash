// Ekip: operasyonlarda yanında uçan iki kol arkadaşı. Kol düzeninde gelir, emirle saldırır ya da arkanı kollar, telsizden konuşur, kaçak işlerde polisi oyalar.
import * as T from './lib/three.module.min.js';
import {zemin as ground} from './gemi.js';
import {clamp} from './map.js';
import {Plane,fabrika} from './planes.js';
import {Bot,SPEC,buyuk} from './flight.js';
import {hitTest} from './build.js';
const V=()=>new T.Vector3(),A=V(),B=V(),C=V(),W=V(),S=V(),UP=new T.Vector3(0,1,0),R=()=>Math.random()-.5,sec=L=>L[Math.random()*L.length|0];
export const EKIP=[{ad:'Poyraz',sl:1},{ad:'Lodos',sl:-1}];
export const EMIR=['saldir','koru','yan'],EAD={saldir:'Saldır',koru:'Arkamı kolla',yan:'Yanımda kal'};
const SOZ={
  sal:['Anlaşıldı, dalıyorum.','Hedefi aldım, üstüne gidiyorum.','Bu benim.'],
  koru:['Arkandayım, sen önüne bak.','Kuyruğun bende, rahat uç.'],
  yan:['Anlaşıldı, yanındayım.','Kola giriyorum.'],
  vur:['Birini indirdim!','Hedef düştü, temiz.','Tam isabet, düşüyor!'],
  sen:['Güzel vuruş Gökdeniz!','Gördüm, tertemiz indirdin.','Bravo, bir eksildi.'],
  arka:['Arkanda biri var, ben hallediyorum!','Kuyruğundaki bende, sert dön!'],
  fuze:['Füze geliyor, fişek at!','Füze sana kilitli, kır ve fişekle!'],
  atis:['Füze yolda!','Ateşledim, izle.'],
  yara:['Vuruldum, üsse dönüyorum. Tamir olunca gelirim.','Motor duman atıyor, çekiliyorum.'],
  geri:['Onarıldım, yanına geliyorum.','Geri döndüm, kaldığımız yerden.'],
  temiz:['Hava temiz, yanına dönüyorum.','Hepsi bu kadar, kola giriyorum.'],
  hasar:['Uçağın yara aldı, dikkat et.','Duman çıkarıyorsun, zorlama.'],
  oya:['Peşindekini üstüme çekiyorum, kaç!','Siren bende, sen kaybol!'],
  yok:['Şu an oyalayacak kimse yok.']};
export class Ekip{
  constructor(G){this.G=G;this.L=[];this.emir='saldir';this.cd=0}
  sil(){for(const m of this.L)this.G.kill0(m.b);this.L=[]}
  /* kimler gelir: operasyonlarda iki, eğitim ve kaçak işte bir kişi. Yarış ve ticarette yalnızsın */
  kur(M){this.sil();const G=this.G,me=G.me;this.emir='saldir';this.cd=0;this.oyT=0;this.kac=M.ch===4;this.ses=3;this.yk=0;this.hp0=1;this.nf=0;
    if(G.save.d.set.ekip===0||!(G.mode==='gorev'||G.mode==='savas')||M.tic||M.tek)return;
    /* en düşük kalitede tek arkadaş: telefon yorulmasın */const n=this.kac||M.ch===0||G.g.key==='dusuk'?1:2,s=SPEC[G.pid],id=s.cargo||s.bomba||buyuk(G.pid)?'f16':G.pid,L=this.kac?[EKIP[1]]:EKIP.slice(0,n);
    L.forEach((e,i)=>{const pl=new Plane(id,fabrika(id),{fx:G.g.fx});G.g.solid.add(pl.g);const b=new Bot(pl,{v:SPEC[id].dry*.8,turn:1,hp:110,r:SPEC[id].r+2});b.ek=1;/* pistin gerisinden alçaktan gelir, kalkışta üstünden geçer */
      b.p.copy(me.p).addScaledVector(me.f,-(1500+i*260)).addScaledVector(me.r,e.sl*60);b.p.y=Math.max(ground(b.p.x,b.p.z),me.p.y)+190+i*30;b.f.copy(me.f).setY(0).normalize();this.L.push({...e,i,b,st:'bekle',t:0,g:0,bn:0,fz:2,fc:10+i*6,n:0,jr:G.fx.ribbon({w0:.25,w1:1.5,life:2.2,gap:12}),sc:SPEC[id]})});
    G.ui.radio(L[0].ad,this.kac?'Yukarıdayım, gözüm yolda. Polis gelirse üstüme çekerim.':n>1?'Poyraz ve Lodos havada, üstünden geçiyoruz. Kalk da yanına gelelim.':'Yukarıdayım, kalkınca yanına gelirim.')}
  /* telsiz: sıra doluyken konuşmaz */
  de(m,k,ac){const u=this.G.ui;if(!ac&&(this.ses>0||u.q.length||u.rT>0))return;if(u.q.length>1)return;this.ses=6.5;u.radio(m.ad,sec(SOZ[k]))}
  hazir(){return this.L.filter(m=>m.st!=='yarali')}
  /* emir tuşu: kaçak işte oyala, diğerlerinde emir değiştir */
  komut(){const G=this.G,L=this.hazir();if(!this.L.length)return;if(!L.length){G.ui.toast('Ekip onarımda');return}
    if(this.kac){const f=G.foes.filter(f=>f.polis&&!f.dead&&!f.git).sort((a,b)=>a.p.distanceTo(G.me.p)-b.p.distanceTo(G.me.p))[0];if(!f){this.de(L[0],'yok',1);return}if(this.oyT>0){G.ui.toast(`Oyalama ${Math.ceil(this.oyT)} saniye sonra hazır`);return}this.oyT=32;f.git=1;f.gt=0;G.polis.cag=Math.max(G.polis.cag,15);L[0].kov=f;L[0].kt=14;this.de(L[0],'oya',1);G.ui.toast('Lodos polisi oyalıyor');return}
    this.emir=EMIR[(EMIR.indexOf(this.emir)+1)%3];for(const m of this.L)m.h=null;G.ui.toast('Ekip: '+EAD[this.emir]);this.de(L[0],{saldir:'sal',koru:'koru',yan:'yan'}[this.emir],1)}
  /* arkadaşın hedefi: paylaşılmamış, yakın, önce senin peşindeki */
  sec(m){const G=this.G,me=G.me;if(this.emir==='yan'||this.kac)return null;let b=null,bs=1e9;for(const f of G.foes){if(f.dead||f.still||f.polis||f.git)continue;const d=f.p.distanceTo(m.b.p),e=f.p.distanceTo(me.p);if(e>(this.emir==='koru'?2200:4600))continue;let s=d+(f===G.tgt?900:0)+(this.L.some(q=>q!==m&&q.h===f)?2400:0);if(f.k==='kuzgun'&&f.st==='av'&&!f.at&&e<1500)s-=2600;if(f.at&&G.base)s+=f.p.distanceTo(G.base.p)*.3-800;if(s<bs){bs=s;b=f}}return b}
  vur(m,f,d,x,y,z){const G=this.G;G.ekV=m;G.hurtFoe(f,d,x,y,z);G.ekV=null;if(f.dead){m.h=null;m.n++;this.de(m,'vur')}}
  tick(dt,alive){const G=this.G,me=G.me;if(!this.L.length||!me)return;this.ses-=dt;this.oyT-=dt;
    /* genel uyarılar */
    const H=this.hazir();if(alive&&H.length){const hk=me.hp/me.hpMax;if(G.warn===2&&!this.wf){this.wf=12;this.de(H[H.length-1],'fuze',1)}this.wf=Math.max(0,(this.wf||0)-dt)||0;if(hk<.45&&this.hp0>=.45)this.de(H[0],'hasar');this.hp0=hk;if(G.kills>this.nf){if(Math.random()<.4)this.de(sec(H),'sen');this.nf=G.kills}const a=G.foes.some(f=>!f.dead&&!f.still&&!f.polis);if(this.ak&&!a&&G.state==='uçuş')this.de(H[0],'temiz');this.ak=a}
    for(const m of this.L){const b=m.b,d=b.p.distanceTo(me.p);m.t-=dt;
      if(m.st==='yarali'){m.yt-=dt;W.copy(b.p).sub(me.p).setY(160).normalize();b.V+=(m.sc.dry*.9-b.V)*dt;if(d<3500){this.sur(m,dt,W,1);if(Math.random()<dt*26)G.fx.p(b.p.x,b.p.y,b.p.z,b.v.x*.4,2,b.v.z*.4,2,1.2,6,0,.07,.07,.07,1)}else if(b.pl.g.visible)b.pl.show(false);if(m.yt<0){m.st='kol';b.hp=b.max;b.pl.show(true);this.arka(m);this.de(m,'geri')}continue}
      if(b.hp<=0){m.st='yarali';m.yt=38;m.h=null;this.birak(m);G.fx.boom(b.p.x,b.p.y,b.p.z,1.2);this.de(m,'yara',1);continue}b.hp=Math.min(b.max,b.hp+dt*.7);
      /* uzun yol atlandıysa ya da çok geride kaldıysa görüş dışından yetişir */if(d>5200&&!me.ground)this.arka(m);
      if(m.kov){m.kt-=dt;if(m.kt<0||m.kov.gone||m.kov.dead){m.kov=null}else{W.copy(m.kov.p).sub(b.p).normalize();W.y=Math.max(W.y,-.1);b.V+=(Math.max(120,me.V)-b.V)*dt;this.sur(m,dt,W);continue}}
      const sv=me.ground||me.agl<25;if(!sv&&(m.ht=(m.ht||0)-dt)<0){m.ht=.8+m.i*.2;if(!m.h||m.h.dead||m.h.gone||this.emir==='koru'&&m.h.p.distanceTo(me.p)>2600){const o=m.h;m.h=this.sec(m);if(m.h&&m.h!==o){if(m.h.k==='kuzgun'&&m.h.st==='av'&&m.h.p.distanceTo(me.p)<1200&&!m.h.at)this.de(m,'arka');else if(Math.random()<.35)this.de(m,'sal')}}
        /* düşman da ekiple uğraşır: bir süre onu kovalar */if(m.h?.k==='kuzgun'&&!m.h.at&&Math.random()<.45){m.h.at=b;m.h.atE=m;m.at=m.h;m.att=7}}
      if(m.at&&((m.att-=dt)<0||m.at.dead))this.birak(m);
      if(this.emir==='yan'||m.h?.gone||m.h?.dead)m.h=null;
      if(m.h&&alive)this.savas(m,dt);else if(sv)this.don(m,dt);else this.kol(m,dt)}}
  birak(m){if(m.at){if(m.at.at===m.b)m.at.at=null;m.at=null}}
  arka(m){const me=this.G.me,b=m.b;b.p.copy(me.p).addScaledVector(me.f,-950-m.i*160).addScaledVector(me.r,m.sl*120);b.p.y=Math.max(b.p.y+60,ground(b.p.x,b.p.z)+190);b.f.copy(me.f).setY(0).normalize();b.V=Math.max(me.V,70);this.G.fx.push&&(m.jr.dead=1,m.jr=this.G.fx.ribbon({w0:.25,w1:1.5,life:2.2,gap:12}))}
  /* sen yerdeyken tepende döner */
  don(m,dt){const me=this.G.me,b=m.b,r=620+m.i*110,a=Math.atan2(b.p.x-me.p.x,b.p.z-me.p.z)+.5;W.set(me.p.x+Math.sin(a)*r,me.p.y+230+m.i*45,me.p.z+Math.cos(a)*r).sub(b.p).normalize();b.V+=(clamp(m.sc.dry*.55,55,120)-b.V)*Math.min(1,dt*.8);b.turn=.6;this.sur(m,dt,W)}
  /* kol düzeni: sağında ve solunda */
  kol(m,dt){const me=this.G.me,b=m.b,z=me.pl.md.size,e=m.sl*(z.x*.5+b.pl.md.size.x*.5+9);/* hafif önde: hem dış kamerada hem kokpitten yana bakınca görünür */S.copy(me.p).addScaledVector(me.f,7+m.i*3);S.x+=me.r.x*e;S.z+=me.r.z*e;S.y+=11+me.r.y*e*.5;const g=ground(S.x,S.z);if(S.y<g+115)S.y=g+115;W.copy(S).sub(b.p);const al=W.dot(me.f),d=W.length();W.addScaledVector(me.v,clamp(d/Math.max(me.V,60)*.8,1.1,3.2));W.normalize();b.turn=d>400?1.1:.8;const mx=Math.max(me.V*1.55,me.V+70,90);b.V+=(clamp(me.V+al*.42,Math.max(38,me.V*.55),mx)-b.V)*Math.min(1,dt*1.8);this.sur(m,dt,W)}
  savas(m,dt){const G=this.G,b=m.b,f=m.h;A.copy(f.p).sub(b.p);const d=A.length();b.turn=1.25;
    if(!f.boat||d>1500)m.uz=0;if(m.uz){/* gemi geçişi: uzaklaş, yüksel, yeniden dal */W.copy(b.p).sub(f.p).setY(0).normalize();W.y=clamp((420-b.p.y)/900,-.1,.35);W.normalize()}else if(m.ay>0){m.ay-=dt;W.copy(b.f).applyAxisAngle(UP,m.sl*.7);W.y=.28;W.normalize()}else{W.copy(f.p).addScaledVector(f.v||S.set(0,0,0),Math.min(1.4,d/850)).sub(b.p).normalize();if(d<(f.r||8)*3+130){if(f.boat)m.uz=1;else m.ay=1.5}}
    const hv=f.boat?0:f.v.length();b.V+=(clamp(d>1400?hv*1.35+60:hv*1.06+25,m.sc.vs*1.6,Math.max(m.sc.max,hv*1.25))-b.V)*Math.min(1,dt*.9);this.sur(m,dt,W,0,f.boat||f.p.y<300);
    const a=A.angleTo(b.f);m.g-=dt;m.fc-=dt;
    if(d<1050&&d>70&&a<.13&&m.g<0){m.g=.11;if(++m.bn>(f.boat?16:7)){m.bn=0;m.g=1.3+Math.random()}B.copy(f.p).addScaledVector(f.v||S.set(0,0,0),d/850).sub(b.p).normalize();B.x+=R()*.016;B.y+=R()*.016;B.z+=R()*.016;B.normalize();C.copy(b.p).addScaledVector(b.f,7);G.shoot(C,B,0,3,0,850,[1,.78,.30],{w:.13,life:d/850+.1});if(Math.random()<(f.boat?.9:.55)*(1.15-d/1300)){const e=f.eng?.find(q=>q.hp>0);if(e)S.copy(e.o).applyQuaternion(f.q).add(f.p);else S.copy(f.p);G.fx.hitFx(S.x,S.y,S.z,2);this.vur(m,f,6,S.x,S.y,S.z)}}
    if(m.fz>0&&m.fc<0&&f.k!=='akbaba'&&d<2300&&d>550&&a<.28){m.fz--;m.fc=26;C.copy(b.p).addScaledVector(b.f,6);C.y-=1.5;const q=G.fireM(b,C,b.f,f,{v:400,turn:.95,dmg:44,v0:b.V});q.ek=m;G.snd.missile(G.dist(b.p));this.de(m,'atis')}if(m.fz<2&&(m.fd=(m.fd||0)+dt)>40){m.fd=0;m.fz++}}
  /* ortak: yere ve yapıya çarpma, çizim, iz */
  sur(m,dt,w,yr,al){const G=this.G,b=m.b,g=Math.max(ground(b.p.x,b.p.z),ground(b.p.x+b.f.x*350,b.p.z+b.f.z*350)),mn=al?70:110,h=b.p.y-g;if(h<mn){w.y=Math.max(w.y,clamp((mn-h)/mn*1.5,.12,.9));w.normalize()}
    if(b.p.y<430&&(m.kt2=(m.kt2||0)-dt)<0){m.kt2=.12;m.en=0;const o=G.tmpHit;for(const k of[90,190]){o.d=1e9;S.copy(b.p).addScaledVector(b.f,k);if(G.city.hit(S.x,S.y,S.z,16,o)||(o.d=1e9,hitTest(G.lm.solids,S.x,S.y,S.z,22,o))){m.en=1;break}}}if(m.en&&b.p.y<430){w.y=Math.max(w.y,.75);w.normalize()}
    b.steer(dt,w);const d=b.p.distanceTo(G.me.p);{/* yanındayken hız bulanıklığına girmez */const v=d<420?0:1,pl=b.pl;pl.mat.uniforms.uSelf.value=v;if(pl.gm)pl.gm.uniforms.uSelf.value=v}if(d<2600){for(const j of b.pl.md.jets){A.set(j[0],j[1],j[2]).applyQuaternion(b.q).add(b.p);B.copy(b.f).negate();G.fx.jet(A.x,A.y,A.z,B.x,B.y,B.z,j[3],b.V>G.me.V*1.25?.95:.45)}if(b.pl.md.jets.length)G.fx.push(m.jr,b.p.x-b.f.x*7,b.p.y,b.p.z-b.f.z*7,Math.min(.22,Math.abs(b.bank)*.25+.05))}
    if(b.hp<b.max*.4&&Math.random()<dt*16)G.fx.p(b.p.x,b.p.y,b.p.z,b.v.x*.4,2,b.v.z*.4,1.6,.9,4,0,.07,.07,.07,1)}
  durum(m){return m.st==='yarali'?'onarımda':m.kov?'polisi oyalıyor':m.h?'saldırıyor':this.G.me.ground?'tepende':m.b.p.distanceTo(this.G.me.p)<160?'yanında':'geliyor'}
}
