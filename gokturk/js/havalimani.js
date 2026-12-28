// Hava üsleri: beton apron, kemerli hangarlar, yer araçları, rüzgâr tulumu, yaklaşma ışıkları, park etmiş uçaklar ve yer ekibi.
import * as T from './lib/three.module.min.js';
import {AIRPORTS} from './map.js';
import {Plane,PAINTS,fabrika,wheelY} from './planes.js';
import {kisi} from './gemi.js';
/* üs nerede: pist sırası, pist boyunca yer (başlangıçtan metre), yan */
const YER={ataturk:[0,430,1],istanbul:[1,520,1],sabiha:[0,520,1],samandira:[0,360,-1]};
export const USLER=AIRPORTS.map(a=>{const[i,m,yan]=YER[a.id],r=a.runs[i],c=Math.cos(r.a),s=Math.sin(r.a),d=-r.l+90+m,nx=-s*yan,nz=c*yan,t=r.w+98;return{id:a.id,name:a.name,x:r.x+c*d+nx*t,z:r.z+s*d+nz*t,y:a.h,ry:Math.atan2(-nx,-nz),run:r}});
const W=46,D=44,HX=[-108,-54,0,54,108];
function hangar(b,x,no,acik){b.at(x,0,-52,0,b=>{const P=(u,k=1)=>{const a=Math.PI*(1-u);return[Math.cos(a)*W/2*k,Math.pow(Math.sin(a),.72)*15.5*k]};
  b.hit=1;b.s('#8d979c',.55,.45,3);b.sheet(26,4,(u,v)=>{const p=P(u);return[p[0],p[1],(v-.5)*D]},{inv:1});b.hit=0;b.s('#59636a',.7,.2);b.sheet(26,4,(u,v)=>{const p=P(u,.975);return[p[0],p[1],(v-.5)*D]});
  /* kaburgalar, arka duvar, zemin */
  b.s('#c0492b',.5,.3);for(let i=0;i<5;i++){const z=-D/2+2+i*(D-4)/4,L=[];for(let j=0;j<=16;j++){const p=P(j/16,.96);L.push([p[0],p[1],z])}b.tube(L,.22,5)}
  b.s('#6f7a80',.8,.1,3).box(W*.96,13,.5,0,0,-D/2+.4);b.s('#8b8c88',.45,.05,18).box(W*.97,.10,D+3,0,0,1);
  /* kapı kanatları */
  const k=acik?1:0;for(const s of[-1,1])for(let i=0;i<3;i++){const cx=k?s*(W*.5-3.6-i*.5):s*(3.5+i*7);b.s(i%2?'#79858b':'#838f95',.55,.35,3).box(7,Math.min(12.4,k?9.4:13-i*1.9),.35,cx,.1,D/2+.5+i*.5);}
  b.s('#e8b83a',.5).box(W*.66,.55,.7,0,12.2,D/2+.9);b.s('#22303a',.5).box(9,1.9,.3,0,13,D/2+1.1);b.s('#f3f1ea',.6,0,0,.5).box(.9+no*.28,1.1,.1,0,13.4,D/2+1.3);
  /* içeride ışık ve tezgâh */
  b.s('#ffe6b8',.4,0,0,1);for(const z of[-12,0,12])for(const q of[-10,10])b.box(5,.14,.5,q,13.2,z);
  if(acik){b.s('#b3261e',.45,.2).box(2.6,1.3,.8,-15,0,-17).box(2.2,1.6,.8,-12,0,-17);b.s('#2f5d8c',.45,.2).box(3,1.1,.9,14,0,-16);b.s('#d9b13b',.5,.3);for(const q of[0,1.6])b.box(1.4,.12,2.2,9,1.1+q*.7,-10);b.box(.1,2.4,.1,8.3,0,-11).box(.1,2.4,.1,9.7,0,-11)}})}
const teker=(b,L,r=.45,w=.3)=>{b.s('#141516',.9);for(const[x,z]of L)b.tube([[x-w/2,r,z],[x+w/2,r,z]],r,12)};
function tanker(b){b.s('#e9e9e4',.35,.2).box(2.4,1.7,2.2,0,.9,4.1,.92,.86);b.s('#0d1418',.08,.4).box(2.44,.75,1.5,0,1.65,4.45,.94,.9);b.s('#2c3135',.7).box(2.2,.35,9.6,0,.65,.4);b.s('#d8dcdc',.28,.55);b.tube([[0,1.95,-4.2],[0,1.95,2.6]],1.05,16);b.s('#c8231c',.5).box(2.16,.28,6.7,0,1.75,-.8);b.s('#e8b83a',.5).box(2,.5,.5,0,.6,-4.5);teker(b,[[-1,4],[1,4],[-1,-2],[1,-2],[-1,-3.2],[1,-3.2]],.5,.32)}
function itfaiye(b){b.s('#d92414',.32,.2).box(2.7,2.3,2.6,0,.8,4,.95,.88).box(2.7,2.1,6.2,0,.8,-.6);b.s('#0d1418',.08,.4).box(2.74,.95,1.9,0,1.9,4.3,.95,.92);b.s('#f0efe9',.5).box(2.76,.24,6.24,0,1.6,-.6);b.s('#e8b83a',.45,.3).tube([[0,3.2,.6],[0,3.6,2.2],[0,3.7,4.4]],.16,8);b.s('#3aa0ff',.2,0,0,1).box(1.6,.2,.3,0,3.12,4);teker(b,[[-1.2,4],[1.2,4],[-1.2,-1.6],[1.2,-1.6],[-1.2,-3],[1.2,-3]],.6,.4)}
function cekici(b){b.s('#e0b32c',.45,.15).box(1.9,.7,3.4,0,.45,0,.96,.96).box(1.6,.6,1.1,0,1.1,-.9,.9,.8);b.s('#1a1d1f',.8).box(1.5,.12,1.1,0,1.2,.3);teker(b,[[-.8,1.1],[.8,1.1],[-.8,-1.1],[.8,-1.1]],.42,.3)}
function yapi(b,u){
  /* beton apron ve pist bağlantıları */
  b.hit=0;const Q=(x0,x1,z0,z1,y)=>b.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]);b.s('#85847d',.88,0,18);Q(-150,150,-32,76,.14);b.s('#6e6e6a',.9,0,18);for(const s of[-1,1])Q(s*118-13,s*118+13,76,100,.12);
  /* sarı yönlendirme çizgileri, park yerleri */
  b.s('#d9a51e',.7);Q(-140,140,57.7,58.3,.24);for(const s of[-1,1])Q(s*118-.3,s*118+.3,58,99,.24);for(const x of HX){Q(x-.25,x+.25,-29,58,.24);Q(x-3,x+3,19.7,20.2,.24)}b.s('#b9261c',.7);Q(-148,148,71.4,72,.24);
  HX.forEach((x,i)=>hangar(b,x,i+1,i!==3));
  /* harekât binası */
  b.hit=1;b.s('#c9c4b6',.8,0,5).box(34,7.4,16,178,0,-34);b.hit=0;b.s('#17242c',.1,.5,4).box(34.2,1.7,16.2,178,1.2,-34).box(34.2,1.7,16.2,178,4.8,-34);b.s('#b9261c',.6).box(35,.5,17,178,7.4,-34);b.s('#a9b0b2',.5,.4).box(4,1.6,3,170,7.9,-34);b.s('#dfe2e3',.35,.6).cyl(.12,.07,14,8,192,0,-22);b.s('#c8102e',.85);b.sheet(10,4,(q,v)=>[192+q*3.6,11.2+v*2.4+Math.sin(q*6)*.12*q,-22+Math.sin(q*7+v)*.28*q],{});b.sheet(10,4,(q,v)=>[192+q*3.6,11.2+v*2.4+Math.sin(q*6)*.12*q,-22+Math.sin(q*7+v)*.28*q],{inv:1});
  /* yakıt tankları */
  b.hit=1;for(const s of[0,1]){b.s('#e4e4de',.4,.3).cyl(6,6,8,24,-176-s*15,0,-40)}b.hit=0;b.s('#e4e4de',.4,.3);for(const s of[0,1])b.dome(6,1.4,-176-s*15,8,-40,20,3);
  /* araçlar */
  b.at(-84,.15,2,.4,tanker);b.at(150,.15,-8,-.2,itfaiye);b.at(157,.15,-8,-.2,itfaiye);b.at(30,.15,34,2.2,cekici);b.at(-26,.15,2,1.1,cekici);b.at(84,.15,8,-2.4,cekici);
  /* bomba ve füze arabaları */
  for(const[x,z]of[[-66,18],[66,24],[12,-6]]){b.s('#e0b32c',.5).box(1.3,.25,3,x,.5,z);teker(b,[[x-.6,z-1],[x+.6,z-1],[x-.6,z+1],[x+.6,z+1]],.25,.18);b.s('#4d5a3c',.5,.2);for(const q of[-.35,.35])b.tube([[x+q,1,z-1.4],[x+q,1,z+1.1],[x+q,1,z+1.5]],.19,10)}
  /* aydınlatma direkleri */
  for(const x of[-146,-81,81,146]){b.s('#8d9599',.5,.6).cyl(.35,.18,22,8,x,0,-28);b.s('#8d9599',.5,.6).box(5,.3,.8,x,21.6,-27.6);b.s('#fff0d0',.4,0,0,1);for(let i=0;i<4;i++)b.box(.8,.45,.25,x-1.8+i*1.2,21,-27.1)}
  /* rüzgâr tulumu */
  b.s('#e8e8e2',.5,.3).cyl(.12,.09,8,8,-150,0,84);for(let i=0;i<5;i++){b.s(i%2?'#f3f1ea':'#e2521d',.9);const f=k=>[-150-k*.96,7.7-k*k*.05,84+k*.25],r=k=>.52-k*.05;b.sheet(10,1,(q,v)=>{const k=i+v,p=f(k),a=q*6.283;return[p[0],p[1]+Math.cos(a)*r(k),p[2]+Math.sin(a)*r(k)]},{wrap:1})}
  /* yer ekibi */
  const E=[[-60,30,'isaret',Math.PI,'#e2521d'],[-49,8,'yan',1,'#d8b52a'],[-5,31,'isaret',Math.PI,'#e2521d'],[8,9,'bel',-1.4,'#3b7d4f'],[14,-3,'yuru',2,'#8c2a22'],[60,8,'yan',-2,'#d8b52a'],[-80,6,'yuru',.6,'#6b4a8a'],[101,20,'bel',2.4,'#3b7d4f'],[112,31,'isaret',Math.PI,'#e2521d'],[146,-1,'yan',.3,'#8c2a22'],[36,31,'yuru',-1,'#d8b52a']];for(const[x,z,p,a,c]of E)b.at(x,.15,z,a,q=>kisi(q,c,p))}
/* pist başı yaklaşma ışıkları ve kenar lambaları */
function isik(b,r){for(const s of[-1,1]){for(let i=1;i<=7;i++){const z=s*(r.l+i*30);b.s('#c9cfd0',.5,.4).box(.2,.9,.2,0,0,z);b.s('#fff3da',.4,0,0,1);for(let j=-2;j<=2;j++)b.box(.45,.22,.3,j*(1.5+i*.2),.9,z)}b.s('#3dff7a',.4,0,0,1);for(let j=-6;j<=6;j++)b.box(.4,.25,.3,j/6*r.w,.05,s*(r.l+3));
    /* PAPI */for(let j=0;j<4;j++){b.s('#d9dcd8',.5).box(1.4,.7,1,s*(r.w+15+j*7),.3,-s*(r.l-310));b.s(j<2?'#ffffff':'#ff2418',.4,0,0,1).box(1,.35,.1,s*(r.w+15+j*7),.45,-s*(r.l-310.6))}}}
export function ussler(A){for(const u of USLER)A(u.x,u.z,u.ry,b=>yapi(b,u),{hole:178,y:u.y});for(const a of AIRPORTS)for(const r of a.runs)A(r.x,r.z,Math.atan2(Math.cos(r.a),Math.sin(r.a)),b=>isik(b,r),{y:a.h})}
/* park etmiş uçaklar: yalnız yakındayken kurulur ve çizilir */
const DIZ=[['f16',-54,20,0,1],['kizilelma',0,20,0,2],['hurjet',108,20,0,6],['akinci',-108,16,0,0],['hurkus',0,-50,0,3]];
export class Park{
  constructor(w){this.g=w.g;this.on=null;this.L=[]}
  tick(C,ben){let u=null;for(const q of USLER)if(Math.abs(q.x-C.x)<3200&&Math.abs(q.z-C.z)<3200)u=q;if(u!==this.on){for(const p of this.L)p.dispose(this.g.solid,this.g.shA);this.L=[];this.on=u;this.k=0}
    if(!u)return;if(this.k<DIZ.length&&(this.f=(this.f||0)+1)%12===0){const[id,x,z,a,p]=DIZ[this.k++],P=new Plane(id,p?PAINTS[p]:fabrika(id),{}).shadowInto(this.g.shA),c=Math.cos(u.ry),s=Math.sin(u.ry);P.gearK=1;P.g.position.set(u.x+x*c+z*s,u.y+.16-wheelY(P.md),u.z-x*s+z*c);P.g.rotation.y=u.ry+Math.PI+a;P.pose(.02,{p:0,r:0,y:0},0,1,0);this.g.solid.add(P.g);P.g.updateMatrixWorld(true);this.L.push(P)}
    for(const P of this.L){const d=P.g.position.distanceTo(C),v=d<1900&&this.g.sees(P.g.position.x,P.g.position.y,P.g.position.z,12);P.g.visible=v;for(const q of P.sh)q.visible=d<500}}
}
