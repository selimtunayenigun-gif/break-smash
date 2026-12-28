// Uçuş fiziği: kaldırma, sürükleme, tutunma kaybı, art yakıcı, amortisörlü iniş takımı. İki sürüş biçimi: Kolay (yardımlı) ve Gerçekçi.
import * as T from './lib/three.module.min.js';
import {clamp,lerp,H,ground,shore,AIRPORTS} from './map.js';
import {wheelY} from './planes.js';
const G=9.81,X=new T.Vector3(),Y=new T.Vector3(),Zv=new T.Vector3(),UP=new T.Vector3(0,1,0);
/* vs tutunma kaybı, dry kuru gaz hızı, max art yakıcıyla (m/s), t ivme, g yapısal sınır, roll/pitch dönüş hızı */
export const SPEC={
  hurkus:{name:'HÜRKUŞ',kind:'Eğitim uçağı',info:'Yerli turboprop. Yumuşak, affedici; ilk uçuşların için.',vs:36,dry:112,max:138,t:6.5,g:6,roll:2.3,pitch:1.15,k:7,hp:100,price:0,snd:'prop',r:1.6,ms:2},
  hurjet:{name:'HÜRJET',kind:'Hafif taarruz jeti',info:'İlk yerli jet eğitim uçağı. Çevik ve hızlı.',vs:56,dry:205,max:285,t:11,g:8,roll:3.5,pitch:1.35,k:8,hp:120,price:6000,snd:'jet',r:2,ms:4},
  a400m:{name:'A400M',kind:'Nakliye uçağı',info:'Dört motorlu dev. Kargo görevlerinde ödülü yüzde 50 artırır.',vs:50,dry:145,max:178,t:5,g:3.2,roll:.95,pitch:.55,k:2.6,hp:320,price:9000,snd:'prop',r:5,ms:0,cargo:1.5},
  akinci:{name:'AKINCI',kind:'Taarruzi İHA',info:'Ağır mühimmat taşır, havada uzun kalır. Hedef üstüne akıllı mühimmat bırakır.',vs:34,dry:92,max:118,t:4.6,g:3.6,roll:1.25,pitch:.7,k:3.4,hp:150,price:11000,snd:'prop',r:2,ms:8},
  f16:{name:'F-16',kind:'Çok amaçlı savaş uçağı',info:'Gökyüzünün emektarı. Yuvarlanma hızı en yüksek jet.',vs:60,dry:235,max:335,t:13,g:9,roll:4.4,pitch:1.45,k:9,hp:140,price:15000,snd:'jet',r:2.1,ms:6},
  anka3:{name:'ANKA-3',kind:'Uçan kanat İHA',info:'Kuyruksuz ve sessiz. Düşman füzeleri zor kilitlenir.',vs:48,dry:190,max:240,t:9.5,g:6,roll:2.6,pitch:1.1,k:6,hp:120,price:19000,snd:'jet',r:1.8,ms:4,stealth:.5},
  kizilelma:{name:'KIZILELMA',kind:'İnsansız savaş uçağı',info:'İçinde pilot yok, G sınırı insana göre değil: en sert dönüşler onda.',vs:55,dry:238,max:330,t:14,g:11,roll:4,pitch:1.7,k:9,hp:150,price:28000,snd:'jet',r:2.1,ms:6,stealth:.7},
  kaan:{name:'KAAN',kind:'Milli muharip uçak',info:'Çift motor, düşük görünürlük, en yüksek hız.',vs:60,dry:275,max:400,t:17,g:9.5,roll:3.8,pitch:1.55,k:8.5,hp:180,price:42000,snd:'jet2',r:2.6,ms:8,stealth:.6}};
export const ORDER=['hurkus','hurjet','a400m','akinci','f16','anka3','kizilelma','kaan'];
export const runwayPose=(ap,i=0,back=0)=>{const a=AIRPORTS.find(q=>q.id===ap),r=a.runs[Math.min(i,a.runs.length-1)],s=back?-1:1,dx=Math.cos(r.a)*s,dz=Math.sin(r.a)*s;return{x:r.x-dx*(r.l-90),z:r.z-dz*(r.l-90),yaw:Math.atan2(-dx,-dz),dx,dz,r,a}};
export function onRunway(x,z){for(const a of AIRPORTS)for(const r of a.runs){const dx=x-r.x,dz=z-r.z,c=Math.cos(r.a),s=Math.sin(r.a);if(Math.abs(dx*c+dz*s)<r.l+60&&Math.abs(-dx*s+dz*c)<r.w+34)return a}return null}
export class Craft{
  constructor(plane,id,up={}){this.pl=plane;const s=SPEC[id],m=1+.05*(up.motor||0);this.id=id;this.s={...s,dry:s.dry*Math.sqrt(m),max:s.max*Math.sqrt(m),t:s.t*m*1.0,hp:s.hp*(1+.16*(up.zirh||0))};this.hp=this.s.hp;this.p=new T.Vector3();this.v=new T.Vector3();this.q=new T.Quaternion();this.w=new T.Vector3();this.thr=.7;this.eng=.7;this.ab=0;this.gear=0;this.flap=0;this.brake=0;this.ground=0;this.alpha=0;this.G=1;this.V=0;this.assist=1;this.in={p:0,r:0,y:0};this.f=new T.Vector3(0,0,-1);this.u=new T.Vector3(0,1,0);this.r=new T.Vector3(1,0,0);this.low=wheelY(plane.md);this.as=0;this.pw=1;this.ex=0;this.crash=null;this.comp=[0,0,0]}
  place(x,y,z,yaw,V,pitch=0){this.p.set(x,y,z);this.q.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));this.axes();this.v.copy(this.f).multiplyScalar(V);this.w.set(0,0,0);this.V=V;this.crash=null;this.ground=0}
  onRun(ap,i,back){const r=runwayPose(ap,i,back);this.gear=1;this.pl.gearK=1;this.flap=.5;this.place(r.x,ground(r.x,r.z)-this.low-.12,r.z,r.yaw,0);this.thr=0;this.eng=0;this.ground=1;return r}
  axes(){this.f.set(0,0,-1).applyQuaternion(this.q);this.u.set(0,1,0).applyQuaternion(this.q);this.r.set(1,0,0).applyQuaternion(this.q)}
  get pitch(){return Math.asin(clamp(this.f.y,-1,1))}get bank(){return Math.atan2(-this.r.y,this.u.y)}get yaw(){return Math.atan2(-this.f.x,-this.f.z)}
  /* yerden yükseklik */
  get agl(){return this.p.y-ground(this.p.x,this.p.z)}
  step(dt){const n=Math.max(1,Math.ceil(dt/.009)),h=dt/n;for(let i=0;i<n&&!this.crash;i++)this.sub(h);const L=this.pl;L.g.position.copy(this.p);L.g.quaternion.copy(this.q);L.comp=this.comp;L.pose(dt,this.in,this.eng,this.gear,this.flap,this.brake)}
  sub(dt){const s=this.s,I=this.in,{f,u,r,v,w}=this;this.axes();const V=this.V=v.length(),vs=s.vs*(1-.2*this.flap),qb=(V/vs)**2,au=clamp(qb*.75-.06);
    this.eng+=(this.thr-this.eng)*Math.min(1,dt*1.7);this.abk=(this.abk||0)+((this.ab&&this.thr>.3?1:0)-(this.abk||0))*Math.min(1,dt*3);
    const vf=v.dot(f),vu=v.dot(u),vr=v.dot(r),al=V>3?Math.atan2(-vu,Math.max(vf,.1)):0,be=V>3?clamp(vr/V,-1,1):0;this.alpha=al;
    /* istenen açısal hız (gövde ekseninde): x burun yukarı, y burun sola, z sola yatış */
    let wx,wy,wz;const pr=Math.min(s.pitch,s.g*G/Math.max(V,30));
    if(this.assist){const air=clamp(this.agl/12),fl=1-this.ground,bk=this.bank,mb=1.28,bt=clamp(I.r,-1,1)*mb*Math.max(.12,fl*air);const p=clamp((bt-bk)*3.4,-s.roll,s.roll);
      let th=this.pitch,om=clamp(G*Math.tan(clamp(bk,-1.33,1.33))/clamp(V,45,190)*(1.18+.72*clamp((V-55)/70))*clamp(s.g/7.6,.75,1.4),-s.g*G*.95/Math.max(V,40),s.g*G*.95/Math.max(V,40))*fl+I.y*.32*(this.ground?0:1);let td=I.p*pr*.92;if(td>0)td*=clamp((1.32-th)*3);else td*=clamp((1.32+th)*3);
      if(V<vs*1.3&&th>-.12&&!this.ground)td-=clamp((vs*1.3-V)/(vs*.3))*.45;
      X.set(-f.z,0,f.x);if(X.lengthSq()<1e-4)X.copy(r);X.normalize();Y.set(0,-om,0).addScaledVector(X,td);wx=Y.dot(r);wy=Y.dot(u);wz=-p-0*Y.dot(f);wx=clamp(wx,-pr*1.1,pr*1.25)}
    else{wx=I.p*pr*1.05;wy=-I.y*.5;wz=-I.r*s.roll*clamp(qb/3,.35,1)}
    if(this.ground){wy=-(I.y||I.r*.9)*.75*clamp(V/9)*clamp(1.5-V/90,.16,1);wz=0;if(V<vs*.8)wx=0}
    /* rüzgâr gülü etkisi ve tutunma kaybı */
    const stall=this.stall=clamp((Math.abs(al)-.24)/.14)*(V>8?1:0)+(V<vs*.92&&!this.ground?clamp((vs-V)/vs*3):0);if(V>6&&!this.ground){const k=(.5+stall*1.6)*clamp(qb+.3);wx-=al*k*.9;wy-=be*k*2.2;if(stall>.5)wz+=Math.sin(this.p.x*.05+this.p.z*.05)*.5*stall}
    if(this.as&&!this.ground)wz-=this.as*clamp(qb*.3,0,1);
    const k=Math.min(1,dt*s.k*Math.max(au,.05));w.x+=(wx*Math.max(au,this.ground?.0:.25)-w.x)*k;w.y+=(wy-w.y)*Math.min(1,dt*(this.ground?6:s.k*.7));w.z+=(wz*Math.max(au,.2)-w.z)*Math.min(1,dt*s.k*1.15*Math.max(au,.25));
    /* kuvvetler (birim kütle) */
    const cl=al/.21,ca=Math.abs(cl)<1?cl:Math.sign(cl)*Math.max(.45,1-(Math.abs(cl)-1)*.6);let aL=clamp(ca*qb*G,-s.g*.5*G,s.g*G);const trim=Math.min(1,qb),cd=s.t/(s.dry*s.dry);
    X.copy(u).multiplyScalar(aL);if(this.assist)X.y+=G*trim-aL*Math.max(0,u.y)*.74*clamp(Math.abs(this.bank)/.5)*(1-.85*Math.abs(I.p))*(1-this.ground);else X.addScaledVector(u,G*trim);X.addScaledVector(r,-be*G*Math.min(qb,9)*3.2);
    this.G+=((aL/G+trim*(this.assist?1/Math.max(.25,Math.cos(this.bank)):1))-this.G)*Math.min(1,dt*7);
    const Tm=s.t*(this.eng+(s.max*s.max/(s.dry*s.dry)-1)*this.abk*this.eng)*(this.ground?1.15:1);X.addScaledVector(f,Tm*(this.dead?0:this.pw));
    const dr=cd*V*V*(1+this.gear*.45+this.flap*.55+this.brake*2.2+this.ex)+aL*aL*.0023*(150/Math.max(V,50))**2*.6+stall*4;if(V>.1)X.addScaledVector(v,-dr/V);X.y-=G;
    /* iniş takımı: üç bacak, yay ve sönümleyici */
    let gnd=0;const md=this.pl.md,sz=md.size;if(this.gear>.5&&this.p.y+this.low-1.2<ground(this.p.x,this.p.z)+1.5){const kx=196/(sz.z*sz.z)*6,kz=196/(sz.x*sz.x)*8;Zv.set(0,0,0);md.gear.forEach((g,j)=>{const lx=g.x,ly=g.y-g.L-g.r,lz=g.z;Y.set(lx,ly,lz).applyQuaternion(this.q);const px=Y.x,py=Y.y,pz=Y.z,h=H(this.p.x+px,this.p.z+pz),c=Math.max(h,0)-(this.p.y+py);this.comp[j]=clamp(c,0,.34);if(c<=0)return;gnd=1;
        if(h<.3&&shore(this.p.x+px,this.p.z+pz)>0){this.die('su');return}
        const vn=v.y+(r.y*0+w.x*-lz-0)*1+(w.z*lx);if(vn<-(this.assist?9.5:6)){this.die('sert');return}
        const share=j===0?.7:1.15,N=clamp(share*(G/3/.16)*c-vn*4.2,0,55);X.y+=N;Zv.x+=-lz*N*kx*.02;Zv.z+=lx*N*kz*.02;
        const lat=v.dot(r);X.addScaledVector(r,-clamp(lat*5,-N*.9,N*.9));const bf=(.018+(this.brake?.62:0)*(j?1:.3))*N;if(V>.2)X.addScaledVector(v,-Math.min(bf/V,1/dt*.3))});w.x+=(Zv.x-w.x*2.4)*dt;w.z+=(Zv.z-w.z*2.4)*dt;
      if(gnd&&Math.abs(this.bank)>.55)this.die('kanat')}
    if(gnd&&!this.ground)this.touch={v:-v.y,V,x:this.p.x,z:this.p.z,ap:onRunway(this.p.x,this.p.z)};this.ground=gnd;
    if(this.ground&&this.eng<.05&&V<.6){v.multiplyScalar(.9)}
    v.addScaledVector(X,dt);this.p.addScaledVector(v,dt);
    const wl=w.length();if(wl>1e-6){Y.copy(w).divideScalar(wl);this.q.multiply(new T.Quaternion().setFromAxisAngle(Y,wl*dt)).normalize()}
    /* gövde yere ya da suya değdi */
    const hh=H(this.p.x,this.p.z),bot=this.gear>.5?md.low*.8:md.low*.7;if(this.p.y+bot<Math.max(hh,0)){this.die(hh<.3?'su':'yer')}}
  die(k){if(!this.crash)this.crash=k}
}
/* yapay zekâ uçağı: yönünü sınırlı hızla çevirir, dönüşe yatar */
export class Bot{
  constructor(plane,o){this.pl=plane;this.p=new T.Vector3();this.f=new T.Vector3(0,0,-1);this.v=new T.Vector3();this.V=o.v||150;this.v0=this.V;this.bank=0;this.turn=o.turn||.5;this.hp=this.max=o.hp||60;this.q=new T.Quaternion();this.m=new T.Matrix4();this.d=new T.Vector3(0,0,-1);this.r=o.r||5;Object.assign(this,o.set||{})}
  steer(dt,want){const f=this.f,ang=f.angleTo(want),mx=this.turn*dt;const ox=f.x,oz=f.z;if(ang>1e-4){if(ang<=mx)f.copy(want);else{X.crossVectors(f,want);if(X.lengthSq()<1e-6)X.copy(UP);X.normalize();f.applyAxisAngle(X,mx)}f.normalize()}
    const yr=(ox*f.z-oz*f.x)/Math.max(dt,1e-4)/Math.max(.2,Math.hypot(f.x,f.z)),bt=clamp(yr*this.V/G*.8,-1.35,1.35);this.bank+=(bt-this.bank)*Math.min(1,dt*3.2);
    this.v.copy(f).multiplyScalar(this.V);this.p.addScaledVector(this.v,dt);X.set(-f.z,0,f.x).normalize();Y.crossVectors(X,f);Zv.copy(Y).multiplyScalar(Math.cos(this.bank)).addScaledVector(X,Math.sin(this.bank));X.crossVectors(f,Zv);this.m.makeBasis(X,Zv,Y.copy(f).negate());this.q.setFromRotationMatrix(this.m);
    const g=this.pl.g;g.position.copy(this.p);g.quaternion.copy(this.q);this.pl.pose(dt,{p:clamp(ang*2,0,1)*.6,r:clamp((bt-this.bank)*2,-1,1),y:0},.8)}
}
