// TCG Anadolu: açılış sahnesinin güvertesi, denizdeki hangar ve üstüne inilip kalkılan pist. Sarayburnu açığında demirli.
// Yerel eksen: x sancak, -z baş; güverte y=0, su y=-20. Boy 231 m, kalkış rampası başta.
import * as T from './lib/three.module.min.js';
import {bas,el} from './yuz.js';
import {Build,solidMat,shSolid,subdivide,bakeHits} from './build.js';
import {H,clamp} from './map.js';
export const HP={id:'anadolu',name:'TCG Anadolu',x:-1250,z:6750,az:335*Math.PI/180,y:20};
export const GEMILER=[HP,{id:'trakya',name:'TCG Trakya',x:8000,z:-22300,az:203*Math.PI/180,y:20}];
const KIC=-88,BAS=142,ORTA=12.5;
for(const s of GEMILER){s.F=[Math.sin(s.az),-Math.cos(s.az)];s.R=[-s.F[1],s.F[0]];s.yaw=Math.atan2(-s.F[0],-s.F[1]);s.pist={id:s.id,name:s.name,h:s.y,l:115,w:14}}
const ramp=f=>f<98?0:5.2*Math.pow(clamp((f-98)/44),1.9),sol=f=>f<92?0:7.5*Math.pow((f-92)/50,2),sag=f=>f<92?35:35-8*Math.pow((f-92)/50,2);
/* noktanın üstünde durduğu gemi; f: kıçtan başa konum, r: sancağa uzaklık */
const Q={s:null,f:0,r:0,y:0};
export function gemide(x,z){for(const s of GEMILER){const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>26000)continue;const r=dx*s.R[0]+dz*s.R[1],f=dx*s.F[0]+dz*s.F[1];const a=f>KIC&&f<BAS&&r>sol(f)&&r<sag(f);if(a||r>-16&&r<=0&&f>-14&&f<27){Q.s=s;Q.f=f;Q.r=r;Q.y=s.y+(a?ramp(f):0);return Q}}return null}
/* dünya noktası güvertenin üstündeyse yüksekliği, değilse -1e9 */
export const guverte=(x,z)=>{const q=gemide(x,z);return q?q.y:-1e9};
/* kalkış rampasının eğimi */
export const egim=(x,z)=>{const q=gemide(x,z);return q&&q.f>98&&q.r>0?5.2*1.9/44*Math.pow(clamp((q.f-98)/44),.9):0};
/* uçağın altındaki yükseltilmiş yol */
export const YOL={on:0},yolH=(x,z)=>{if(!YOL.on)return-1e9;const dx=x-YOL.x,dz=z-YOL.z,a=dx*YOL.dx+dz*YOL.dz;return Math.abs(a)>70||Math.abs(dx*YOL.dz-dz*YOL.dx)>YOL.w?-1e9:YOL.y+YOL.e*a};
/* evin bahçesi ve iskelesi: ev.js doldurur */
export const EVZ={f:null};
/* rıhtım ve iskele betonu: f(x,z) yüksekliği ya da -1e9 (props.js doldurur) */
export const RIHTIM={f:null},rihtim=(x,z)=>RIHTIM.f?RIHTIM.f(x,z):-1e9;
/* sokak: arazi ya da rıhtım betonu */
export const sokakY=(x,z)=>Math.max(0,H(x,z),rihtim(x,z));
export const zemin=(x,z)=>Math.max(0,H(x,z),rihtim(x,z),guverte(x,z),yolH(x,z),EVZ.f?EVZ.f(x,z):0);
/* altından geçerken güverte zemin sayılmaz */
export const yer=(x,z,y)=>{const d=guverte(x,z);if(d>-1e8&&y>d-3.5)return d;const h=H(x,z),r=yolH(x,z);return r>h&&y>r-3.5?r:h};
export function gemiPist(id){const s=GEMILER.find(q=>q.id===id)||HP,W=(r,f)=>[s.x+s.R[0]*r+s.F[0]*f,s.z+s.R[1]*r+s.F[1]*f],[x,z]=W(ORTA,-66);return{x,z,yaw:s.yaw,dx:s.F[0],dz:s.F[1],r:s.pist,a:s.pist}}

/* organik uzuv: dört köşeli kesitler Catmull-Clark ile yumuşar */
export function limb(b,R,n=2){const P=[],Fc=[];R.forEach((r,j)=>{const[x,y,z,w,d,tx=0,ty=0,tz=0]=r;const q=new T.Quaternion().setFromEuler(new T.Euler(tx,ty,tz));for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new T.Vector3(a*w,0,c*d).applyQuaternion(q);P.push([x+v.x,y+v.y,z+v.z])}if(j)for(let i=0;i<4;i++){const a=(j-1)*4+i,e=(j-1)*4+(i+1)%4;Fc.push([a,a+4,e+4,e])}});Fc.push([0,1,2,3]);const l=(R.length-1)*4;Fc.push([l+3,l+2,l+1,l]);const[A,B]=subdivide(P,Fc,n);b.mesh(A,B)}
/* ayakta güverte personeli, 1,78 m; yelek rengi görevini söyler */
const TEN=['#c69472','#b98262','#d0a080','#a8744f'];let KN=0;
export function kisi(b,yel,poz='yan',o={}){const tul=o.tul||'#2b3440',n=KN++,ten=TEN[n%4],D=(R,L=2)=>limb(b,R,L);b.s(tul,.95,0,16);
  for(const s of[-1,1]){const a=poz==='yuru'?s*.20:s*.02,dz=poz==='yuru'?1:.25;b.s(tul,.95,0,16);D([[s*.088,.98,.005,.098,.118],[s*.098,.86,-a*.18,.098,.112],[s*.104,.70,-a*.44,.083,.092],[s*.107,.55,-a*.72-.012*dz,.066,.074],[s*.108,.49,-a*.74-.014*dz,.064,.073],[s*.110,.36,-a*.58+.018,.062,.071],[s*.110,.20,-a*.34+.022,.050,.056],[s*.110,.125,-a*.26+.02,.054,.062]]);/* çizme: topuk, burun, taban */b.s('#17140f',.55);D([[s*.110,.185,-a*.30+.02,.050,.056],[s*.111,.10,-a*.24+.018,.047,.060],[s*.114,.062,-a*.24-.018,.048,.092],[s*.117,.034,-a*.24-.048,.050,.128],[s*.117,.016,-a*.24-.050,.051,.133]]);b.s('#0b0a09',.9);D([[s*.117,.020,-a*.24-.050,.053,.136],[s*.117,.0,-a*.24-.050,.052,.134]],1)}
  b.s(tul,.95,0,16);D([[0,.90,.004,.158,.112],[0,.98,.002,.170,.122],[0,1.07,0,.158,.112]]);
  /* gövde: göğüs, omuz; yelek ve cepleri */b.s(yel,.9,0,16);D([[0,1.03,0,.160,.114],[0,1.12,-.002,.166,.122],[0,1.25,-.008,.186,.134],[0,1.36,-.004,.200,.130],[0,1.435,.004,.180,.104],[0,1.475,.008,.110,.078]]);D([[0,1.045,0,.168,.122],[0,1.075,0,.171,.125]],1);b.s('#e9ead8',.4,0,0,.10);D([[0,1.185,-.005,.178,.131],[0,1.215,-.006,.183,.135]],1);b.s(yel,.92,0,16);for(const s of[-1,1]){b.at(s*.085,1.09,-.121,0,q=>{q.box(.085,.085,.026,0,0,0,.94);q.box(.088,.024,.030,0,.066,0,.96)},1,1,1,.05);b.at(s*.082,1.285,-.128,0,q=>q.box(.070,.062,.020,0,0,0,.94),1,1,1,-.02)}
  b.s('#101214',.6,.2).box(.052,.105,.034,-.088,1.30,-.150);b.tube([[-.10,1.40,-.150],[-.10,1.50,-.140]],.004,5);b.s('#1a1c1e',.7);D([[0,.985,.002,.174,.126],[0,1.028,.002,.172,.124]],1);b.s('#a9adb0',.35,.7).box(.045,.036,.01,0,.988,-.127);
  const kol={yan:s=>[[s*.185,1.41,.004],[s*.226,1.27,.012],[s*.243,1.13,.012],[s*.240,1.00,-.025],[s*.234,.895,-.058]],yuru:s=>[[s*.185,1.41,.004],[s*.224,1.27,s*.06],[s*.240,1.14,s*.10],[s*.236,1.03,s*.045-.02],[s*.228,.95,-s*.01-.07]],isaret:s=>[[s*.185,1.41,.004],[s*.30,1.40,-.03],[s*.415,1.42,-.06],[s*.45,1.545,-.09],[s*.465,1.665,-.115]],bel:s=>[[s*.185,1.41,.004],[s*.27,1.30,.05],[s*.335,1.17,.065],[s*.265,1.09,.0],[s*.195,1.045,-.065]]}[poz];
  for(const s of[-1,1]){const K=kol(s),w=[.070,.060,.052,.047,.037],ln=[0,0,0,0,0];/* kesitler kol doğrultusuna dik */const Q=K.map((p,i)=>{const a=K[Math.max(0,i-1)],c=K[Math.min(4,i+1)],d=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize();const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d));return[p[0],p[1],p[2],w[i],w[i]*1.04,e.x,e.y,e.z]});b.s(tul,.95,0,16);D(Q);
    const e=K[4],q=K[3],d=new T.Vector3(e[0]-q[0],e[1]-q[1],e[2]-q[2]).normalize(),m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d));m.setPosition(e[0]-d.x*.012,e[1]-d.y*.012,e[2]-d.z*.012);b.st.push(b.M.clone());b.M.multiply(m);if(o.elsiz!==1)el(b,s,poz==='isaret'?1:poz==='bel'?.7:.38,o.eldiven===0?{renk:ten}:{renk:'#2a2723',k:1.12});b.pop();if(poz==='isaret'){const h=[e[0]+d.x*.07-s*.02,e[1]+d.y*.07,e[2]+d.z*.07-.02];b.s('#17191b',.6).tube([[h[0],h[1]-.05,h[2]],[h[0],h[1]+.06,h[2]-.01]],.017,8);b.s('#ff6a20',.4,0,0,.9).tube([[h[0],h[1]+.06,h[2]-.01],[h[0],h[1]+.36,h[2]-.05]],.016,8)}}
  /* boyun, baş, kask, kulaklık, gözlük */
  b.s(ten,.6,0,17);D([[0,1.44,.012,.062,.060],[0,1.50,.004,.053,.055],[0,1.575,-.010,.050,.054]]);b.s(tul,.95,0,16);D([[0,1.455,.012,.080,.074],[0,1.50,.012,.070,.068]],1);
  b.at(0,1.655,-.010,poz==='bel'?.35:0,h=>{bas(h,{ten,sac:['#17110d','#2a1c12','#0f0d0c'][n%3],q:.8,sakal:[.25,.55,.1,.75][n%4],sapka:1});
    h.s(yel,.42);h.sheet(22,8,(u,v)=>{const a=u*Math.PI*2,p=v*1.42,c=Math.cos(p);return[Math.sin(a)*c*.088,.038+Math.sin(p)*.098,.006+Math.cos(a)*c*.108]},{wrap:1});h.s(yel,.5);h.sheet(22,1,(u,v)=>{const a=u*Math.PI*2;return[Math.sin(a)*(.088+v*.003),.038-v*.012,.006+Math.cos(a)*(.108+v*.003)]},{wrap:1,inv:1});
    h.s('#141618',.35,.15);for(const s of[-1,1]){h.at(s*.083,-.004,.012,0,q=>{q.st.push(q.M.clone());q.M.multiply(new T.Matrix4().makeRotationZ(-s*Math.PI/2));q.lathe([[0,.030],[.022,.029],[.031,.020],[.034,.006],[.033,-.006],[0,-.006]],14);q.pop()})}h.tube([[-.092,.02,.012],[-.098,.08,.012],[-.06,.140,.010],[0,.152,.010],[.06,.140,.010],[.098,.08,.012],[.092,.02,.012]],.007,6);
    if(n%2===0){h.s('#101215',.3,.2);h.sheet(18,3,(u,v)=>{const a=(u-.5)*2.3;return[Math.sin(a)*.084,-.008+v*.044,-.012-Math.cos(a)*.089]});h.s('#1c3a44',.05,.5);h.sheet(16,3,(u,v)=>{const a=(u-.5)*2.0;return[Math.sin(a)*.086,-.003+v*.034,-.013-Math.cos(a)*.0905]})}else{h.s('#101215',.3,.2);h.sheet(18,2,(u,v)=>{const a=(u-.5)*2.4;return[Math.sin(a)*.092,.062+v*.036,-.004-Math.cos(a)*.104]});h.s('#1c3a44',.05,.5);h.sheet(16,2,(u,v)=>{const a=(u-.5)*2.0;return[Math.sin(a)*.094,.066+v*.028,-.005-Math.cos(a)*.1055]})}})}

function gemiGeo(){const b=new Build(1),G='#767f86',gr=(c,r=.62,p=0)=>b.s(c,r,.12,p),dz=1/40;
  /* gövde: su hattından güverteye açılan yanlar */
  const su=(f,s)=>{const t=clamp((f-60)/78),k=clamp((KIC+16-f)/16),w=15.2*(1-Math.pow(t,1.9))*(1-k*.10);return 17.5+s*w};
  const yan=(f,v,s)=>{const top=s<0?sol(f):sag(f),y=-23+v*(23-.55)+ramp(f)*v;const e=Math.pow(clamp((v-.22)/.78),1.7);return[su(f,s)+(top-su(f,s))*e,y,-f]};
  for(const s of[-1,1]){gr(G);b.sheet(74,12,(u,v)=>yan(KIC+u*(BAS-KIC),.17+v*.83,s),{inv:s>0});b.s('#5a1c18',.8);b.sheet(74,2,(u,v)=>yan(KIC+u*(BAS-KIC),v*.145,s),{inv:s>0});b.s('#17191b',.7);b.sheet(74,1,(u,v)=>yan(KIC+u*(BAS-KIC),.145+v*.025,s),{inv:s>0})}
  gr(G);b.sheet(10,12,(u,v)=>{const A=yan(BAS,v,-1),B=yan(BAS,v,1);return[A[0]+(B[0]-A[0])*u,A[1],A[2]]});b.sheet(10,12,(u,v)=>{const A=yan(KIC,v,-1),B=yan(KIC,v,1);return[A[0]+(B[0]-A[0])*u,A[1],A[2]]},{inv:1});
  gr('#4c5358');b.box(17,12,.5,17.5,-17,-KIC+.1);gr('#5c646a');for(let i=0;i<5;i++)b.box(17,.18,.3,17.5,-15.4+i*2.4,-KIC+.4);
  /* yan açıklıklar, kapaklar, gövde kuşağı */
  for(const s of[-1,1])for(let i=0;i<9;i++){const f=-70+i*17,X=yan(f,.62,s)[0];gr('#3b4145',.8).box(.6,2.2,5.4,X-s*.05,-8.2,-f);gr('#8c959b').box(.5,.25,6,X+s*.14,-8.45,-f)}
  /* güverte */
  const deck=(r0,r1,f0,f1,c,y=0,p=0,n=8)=>{b.s(c,.93,0,p);b.sheet(2,n,(u,v)=>{const f=f0+(f1-f0)*v,a=typeof r0==='function'?r0(f):r0,q=typeof r1==='function'?r1(f):r1;return[a+(q-a)*u,ramp(f)+y,-f]})};
  deck(sol,sag,KIC,BAS,'#4a5055',0,18,90);b.s('#4a5055',.93,0,18);b.box(16.2,.55,41,-7.9,-.55,-6.5);gr('#5c646a').box(15,1.6,38,-7.4,-2.1,-6.5,1);
  for(let i=0;i<5;i++)gr('#5c646a').tube([[-13.5,-2,-(-11+i*8.6)],[.8,-9.5,-(-11+i*8.6)]],.22,6);
  /* boya çizgileri */
  const beyaz='#d9d8cf';for(let f=-84;f<128;f+=8)deck(ORTA-.18,ORTA+.18,f,f+4.6,beyaz,.03,0,2);deck(ORTA-8.6,ORTA-8.35,-86,120,beyaz,.03,0,30);deck(ORTA+8.35,ORTA+8.6,-86,120,beyaz,.03,0,30);deck(ORTA+12.2,ORTA+12.45,-86,96,'#c9a02c',.03,0,20);deck(4,21,-87.4,-86.6,beyaz,.03,0,1);
  for(let i=0;i<5;i++){const f=-62+i*34;b.s('#c9a02c',.9).lathe([[3.9,.035],[4.2,.035]],40,ORTA,0,-f);if(i<4)deck(ORTA-1.5,ORTA+1.5,f-.15,f+.15,'#c9a02c',.032,0,1)}
  /* durdurma halatları */
  for(let i=0;i<4;i++)b.s('#1b1d1f',.5,.6).tube([[2.6,.07,-(-52+i*11)],[22.6,.07,-(-52+i*11)]],.045,5);
  /* asansör ağzı, kapaklar */
  deck(20.5,27.5,-58,-44,'#3d4347',.025,5,1);deck(-12,-3,-8,5,'#3d4347',.025,5,1);
  /* kenar: yürüme yolu, ağ, korkuluk, ışık */
  for(const s of[-1,1])for(let i=0;i<22;i++){const f=-84+i*8.2;if(s<0&&f>-23&&f<30)continue;const X=(s<0?sol(f):sag(f))+s*.9,y=ramp(f);gr('#5f676d').box(1.9,.12,7.9,X,-1.15+y,-f);b.s('#2c3135',.6,.4).tube([[X+s*.9,-.1+y,-f-3.9],[X+s*.9,-.1+y,-f+3.9]],.03,4).tube([[X+s*.9,-1.1+y,-f],[X+s*.9,-.1+y,-f]],.03,4);b.s(i&1?'#ffd9a0':'#6fc0ff',.4,0,0,1).dome(.10,.08,s<0?sol(f)+.3:sag(f)-.3,y+.01,-f,8,3)}
  /* köprüüstü: basamaklı kütle, eğik yüzler */
  const X=31.2,kat=(w,h,d,y,f,t=.94,c='#7f888f')=>gr(c).box(w,h,d,X,y,-f,t,.985);
  kat(6.6,3.4,66,0,8);kat(6.2,3.2,58,3.4,9);kat(6.0,3.0,34,6.6,20);kat(5.8,3.0,22,6.6,-10);kat(6.6,2.7,13,9.6,30.5,1.0);kat(5.6,2.4,10,12.3,29,.9);kat(5.0,3.6,9,9.6,-8,.85);
  b.s('#0b1217',.06,.6).box(6.75,1.05,13.2,X,10.6,-30.5).box(5.75,.8,8.4,X,13.0,-29);gr('#8d969c').box(8.4,.25,4.6,X-.6,9.5,-34.5);
  for(let k=0;k<2;k++)for(let i=0;i<9;i++)b.s('#11181c',.1,.4).box(.08,.55,.75,X-3.28+k*.09,1.8+k*3.2,-(-16+i*6));gr('#565e64').box(.12,2.2,1.1,X-3.33,.1,-12).box(.12,2.2,1.1,X-3.33,.1,18).box(.14,3.0,5,X-3.3,.1,3);
  for(let i=0;i<3;i++)b.s('#a32a20',.6).box(.3,.7,.35,X-3.45,1,-(-6+i*15));
  /* direkler, radarlar, baca */
  const direk=(f,y,h)=>{gr('#757e85');for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])b.tube([[X+a*1.3,y,-f+c*1.3],[X+a*.4,y+h,-f+c*.4]],.17,6);for(let i=1;i<6;i++){const t=i/6,q=1.3-.9*t;b.tube([[X-q,y+h*t,-f-q],[X+q,y+h*t,-f+q]],.07,4).tube([[X+q,y+h*t,-f-q],[X-q,y+h*t,-f+q]],.07,4)}b.box(4.6,.22,2.4,X,y+h*.62,-f).box(7,.14,.3,X,y+h*.84,-f);b.s('#d9dcda',.4).dome(.75,1.1,X-1.5,y+h*.64,-f,14,5).dome(.6,.9,X+1.6,y+h*.64,-f,14,5);b.s('#5a6268',.5,.4).tube([[X,y+h,-f],[X,y+h+5.5,-f]],.07,5);b.s('#ff2a18',.5,0,0,1).dome(.16,.2,X,y+h+5.5,-f,8,3)};
  direk(22,14.2,11);direk(-3,12.8,9);gr('#7f888f').box(4.6,4.7,5.4,X,9.6,-21.8,.84).box(4.2,3.3,4.6,X,9.6,3.4,.9);gr('#6c757b').box(2.2,10.4,2.2,X,9.6,-13,.45).box(.6,3,.6,X,19.8,-13).box(5.6,1.7,.35,X,22.4,-13.2,1);b.s('#3a4146',.7,.2);for(let i=0;i<7;i++)b.box(5.5,.05,.05,X,22.5+i*.25,-13.42);
  /* kat çıkmaları, korkuluk, can salı, boru, havalandırma, borda numarası */
  for(const[f0,f1,y,w]of[[-20,37.5,3.4,3.32],[-19.5,37,6.6,3.12],[4,36,9.6,3.02]]){gr('#697278').box(.75,.12,f1-f0,X-w-.28,y-.06,-(f0+f1)/2);b.s('#b9bfc2',.5,.3);for(const h of[.5,1.0])b.tube([[X-w-.6,y+h,-f0],[X-w-.6,y+h,-f1]],.022,4);for(let f=f0;f<=f1;f+=1.9)b.tube([[X-w-.6,y,-f],[X-w-.6,y+1,-f]],.02,4)}
  for(let i=0;i<6;i++){const f=-17+i*2.1;b.s('#e7e9e6',.45);b.at(X-3.75,4.0,-f,0,q=>q.lathe([[0,-.72],[.26,-.68],[.33,-.5],[.33,.5],[.26,.68],[0,.72]],14),1,1,1,Math.PI/2);b.s('#33393d',.6,.3).box(.7,.12,.12,X-3.7,3.6,-f-.4).box(.7,.12,.12,X-3.7,3.6,-f+.4)}
  for(const f of[-19.5,-6,9.5,23,33.5]){gr('#6a7379').tube([[X-3.42,.1,-f],[X-3.40,3.3,-f]],.07,6).tube([[X-3.44,.1,-f-.28],[X-3.42,3.3,-f-.28]],.045,5)}
  for(const f of[-9.5,4,16,27]){b.s('#2f363a',.8,.2).box(.1,1.0,1.5,X-3.36,2.1,-f-1.5);gr('#8a9399').box(.14,.05,1.6,X-3.4,2.1,-f-1.5);for(let i=0;i<5;i++)b.box(.14,.04,1.5,X-3.4,2.28+i*.17,-f-1.5)}
  {const S={4:['a1','m','b1','b2'],0:['a1','a2','b1','b2','u','d']},no=(ch,f)=>{b.s('#e6e8e4',.6);const y=4.05,H=2.0,w=1.05,t=.24,x=X-3.30;for(const k of S[ch]){const P={a1:[y+H/2,H/2,f+w/2,t],a2:[y,H/2,f+w/2,t],b1:[y+H/2,H/2,f-w/2,t],b2:[y,H/2,f-w/2,t],m:[y+H/2-t/2,t,f,w+t],u:[y+H-t,t,f,w+t],d:[y,t,f,w+t]}[k];b.box(.06,P[1],P[3],x,P[0],-P[2])}};no(4,33.5);no(0,31.4);no(0,29.3)}
b.s('#2a2e31',.8).box(4.2,4.4,7,X,12.8,8,.86);b.s('#111315',.9).box(3.2,.3,5.6,X,17.1,8);for(const f of[-20,40]){b.s('#cfd3d2',.4,.1).cyl(.9,.9,1.6,16,X,f<0?9.6:6.6,-f).dome(.9,.9,X,f<0?11.2:8.2,-f,16,5);b.s('#3a4044',.5,.5).tube([[X,f<0?10.6:7.6,-f],[X,f<0?11:8,-f-(f<0?-2.2:2.2)]],.1,6)}
  /* ay yıldızlı bayrak kıçta */
  b.s('#c9cdd0',.4,.5).tube([[X-3,12.8,16],[X-3.3,20,19]],.06,5);b.s('#c8102e',.85).sheet(10,5,(u,v)=>[X-3.25+Math.sin(u*5)*.16*u,17+v*2.6,18.4+u*4]);b.s('#f4f2ec',.85);for(const e of[-.03,.03])b.at(X-3.18+e*4,18.3,19.7,Math.PI/2,q=>q.lathe([[.0,0],[.62,0]],20,0,0,0),1,1,1,Math.PI/2);
  /* güverte araçları ve malzeme */
  b.at(23.6,0,-52,.25,q=>{q.s('#c9a02c',.5,.1).box(1.7,.75,3.6,0,.35,0,.96);q.s('#23272a',.7).box(1.3,.35,1.2,0,1.1,.5);q.s('#101214',.9);for(const x of[-.8,.8])for(const z of[-1.15,1.15])q.at(x,.38,z,0,e=>e.lathe([[0,-.13],[.36,-.13],[.38,0],[.36,.13],[0,.13]],16),1,1,1,0,Math.PI/2)});
  b.at(-13.4,0,6,.1,q=>{q.s('#4d5648',.8).box(1.4,.8,.9).box(1.2,.7,.8,.05,.8,0);q.s('#6e7468',.6,.3).box(1.42,.06,.92,0,.38,0)});b.s('#b32a1e',.5).cyl(.28,.28,.9,14,-12,0,8.5).cyl(.28,.28,.9,14,-11.3,0,8.7);
  return b}
export class Gemi{
  constructor(w){this.g=w.g;const geo=gemiGeo().geo();this.L=GEMILER.map(p=>{const o=new T.Object3D();o.position.set(p.x,p.y,p.z);o.rotation.y=p.yaw;o.updateMatrixWorld(true);const m=new T.Mesh(geo,solidMat),s=new T.Mesh(geo,shSolid);for(const q of[m,s]){q.matrixAutoUpdate=q.matrixWorldAutoUpdate=false;q.matrixWorld.copy(o.matrixWorld);q.frustumCulled=false}s.layers.enable(1);s.layers.enable(3);w.g.solid.add(m);w.g.shA.add(s);
    /* çarpışma: tekne ve köprüüstü; güvertenin kendisi pisttir */
    const b=new Build();b.hit=1;b.box(29,17,200,17.5,-21,-20);b.box(7,13,66,31.2,0,-8);b.box(4,16,26,31.2,12,-12);w.lm.solids.push(...bakeHits(b.hits,o.matrixWorld));w.lm.places.push({name:p.name,x:p.x+p.F[0]*20,z:p.z+p.F[1]*20,y:20,h:30});return{p,m,s}})}
  tick(p){for(const{p:q,m,s}of this.L){const d=Math.hypot(p.x-q.x,p.z-q.z);m.visible=d<15e3&&this.g.sees(q.x,30,q.z,170);s.visible=d<3500}}
}
