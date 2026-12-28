// Gerçek ayak izinden yükselen yapılar: saraylar, kışlalar, garlar, hanlar, hamamlar, Topkapı Sarayı, Kapalıçarşı (tools/gokturk_anit.py çıktısı).
import * as T from './lib/three.module.min.js';
import {Build,solidMat,shSolid} from './build.js';
import {H,ground,rng} from './map.js';
const LEAD='#7d8b92',TILE='#8c5e4b';
//            duvar, desen, çatı, çatı deseni, silme
const BI=[['#e6dcc6',2,'#87929a',3,'#f4eddd'],['#cdb68c',2,TILE,11,'#dccaa4'],['#a35a42',2,'#85503f',11,'#d9c9a8'],['#c2b28f',1,'#9b9484',5,'#d3c6a6'],['#7d95a1',4,'#aeb3b3',5,'#d4d9da'],['#d5d0c5',9,'#a9a69c',5,'#e4e0d6'],['#d9cdb4',2,LEAD,3,'#e6dcc6'],['#c6b187',1,TILE,11,'#d3c6a6'],['#d6c8ab',2,LEAD,3,'#e6dcc6'],['#c9b995',1,LEAD,3,'#d8cbaa'],['#efe9dc',10,TILE,11,'#ffffff'],['#b98d6c',2,LEAD,3,'#d9c9a8']];
const YAL=['#efe9dc','#a5392c','#e9dcc0','#dfe6e2','#e8d3b8','#c9d6d2'];
export class Anit{
  constructor(g){this.g=g;this.items=[];this.groups=[]}
  async load(onp){const r=await fetch(new URL('../d/anit.bin',import.meta.url));if(!r.ok)throw Error('anit '+r.status);const a=await r.arrayBuffer();onp?.(a.byteLength);const b=new Uint8Array(a);this.d=JSON.parse(await new Response(b[0]===31?new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')):a).text());return this}
  build(){const G=new Map();for(const it of this.d){const k=Math.floor(it.x/900)*1000+Math.floor(it.z/900);let q=G.get(k);if(!q)G.set(k,q=[]);q.push(it)}
    for(const L of G.values()){let cx=0,cz=0;for(const i of L){cx+=i.x/L.length;cz+=i.z/L.length}cx=Math.round(cx);cz=Math.round(cz);const b=new Build(1);for(const i of L)this.one(b,i,cx,cz);const geo=b.geo(),m=new T.Mesh(geo,solidMat),s=new T.Mesh(geo,shSolid);for(const q of[m,s]){q.matrixAutoUpdate=false;q.matrixWorld.makeTranslation(cx,0,cz)}s.frustumCulled=false;s.layers.enable(1);s.layers.enable(2);this.g.solid.add(m);this.g.shA.add(s);this.groups.push({m,s,x:cx,z:cz,r:geo.boundingSphere.radius})}
    this.d=null}
  one(b,it,cx,cz){const X=it.x-cx,Z=it.z-cz,st=it.s,[wc,wp,rc,rp,cc]=BI[st],R=rng(it.x*31+it.z*7),W=it.w.map(w=>{const o=[];for(let i=0;i<w.length;i+=2)o.push([w[i]/10,w[i+1]/10]);return o});
    let lo=1e9,hi=-1e9;for(const p of W[0]){const g=ground(it.x+p[0],it.z+p[1]);lo=Math.min(lo,g);hi=Math.max(hi,g)}const y0=Math.max(1.8,lo+Math.min(hi-lo,8)*.5),yb=lo-2,h=it.h,top=y0+h;const col=st===10?YAL[R()*YAL.length|0]:wc;b.seed(R()*255);
    const o={x:it.x,z:it.z,w:W,y0:yb,y1:top,n:it.n,s:st,yr:y0,b:it.b,r:0};for(const p of W[0])o.r=Math.max(o.r,Math.hypot(p[0],p[1]));this.items.push(o);
    if(st===7){const a=it.a;o.y1=y0+9;for(let i=0;i<it.c.length;i+=5){const x=it.c[i]/10,z=it.c[i+1]/10,w=it.c[i+2]/10,d=it.c[i+3]/10,hh=it.c[i+4]/10,g=ground(it.x+x,it.z+z);b.at(X+x,0,Z+z,-a,q=>{q.s(wc,.9,0,1).box(w,hh-1.4+3,d,0,g-3,0);q.s(R()<.2?'#8c6a55':['#875947','#7d5343','#946652'][R()*3|0],.86,0,11);const u=w/2+.3,v=d/2+.25,y=g+hh-1.4,t=y+Math.min(2.6,d*.2);q.quad([-u,y,v],[u,y,v],[u,t,0],[-u,t,0]).quad([u,y,-v],[-u,y,-v],[-u,t,0],[u,t,0]);q.s(wc,.9,0,1);for(const e of[-1,1])q.quad([e*w/2,y,-v*e],[e*w/2,y,v*e],[e*w/2,t-.1,.01*e],[e*w/2,t-.1,-.01*e]);if(R()<.35)q.s('#8f8a7e',.8).box(1,1.5,1,(R()-.5)*w*.7,t-.6,(R()-.5)*d*.4)})}
      /* Cevahir ve Sandal bedestenleri: kurşun kubbeler */
      for(const[x,z,n,m]of[[-4360,4924,5,3],[-4224,4884,5,4]]){const g=ground(x,z);b.at(x-cx,g,z-cz,-a,q=>{q.s('#b59c78',.9,0,1).box(n*8.6,10.5,m*8.6);for(let i=0;i<n;i++)for(let j=0;j<m;j++)q.s(LEAD,.46,.3,3).dome(3.9,2.9,(i-(n-1)/2)*8.6,10.5,(j-(m-1)/2)*8.6,16,5)})}return}
    /* duvarlar, su basman ve saçak silmesi */
    for(const w of W){const n=w.length,sg=w.reduce((s,p,i)=>{const q=w[(i+1)%n];return s+p[0]*q[1]-q[0]*p[1]},0)>0?1:-1;for(let i=0;i<n;i++){const p=w[i],q=w[(i+1)%n],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<.05)continue;const nx=dz/l*sg*(w===W[0]?1:-1),nz=-dx/l*sg*(w===W[0]?1:-1),A=[X+p[0],Z+p[1]],B=[X+q[0],Z+q[1]];
        /* cephe deseni kendi kenarında başlasın */
        b.s(col,.84,0,wp);const c=Math.cos(Math.atan2(dz,dx)),e=sg*(w===W[0]?1:-1)>0;b.quad(...(e?[[B[0],yb,B[1]],[A[0],yb,A[1]],[A[0],top,A[1]],[B[0],top,B[1]]]:[[A[0],yb,A[1]],[B[0],yb,B[1]],[B[0],top,B[1]],[A[0],top,A[1]]]));
        if(st!==4&&st!==5&&l>1.2){const k=.45,P=(a,u,y)=>[a[0]+nx*u,y,a[1]+nz*u];b.s(cc,.75);const s=(a,c,u0,y0,u1,y1)=>e?b.quad(P(c,u0,y0),P(a,u0,y0),P(a,u1,y1),P(c,u1,y1)):b.quad(P(a,u0,y0),P(c,u0,y0),P(c,u1,y1),P(a,u1,y1));s(A,B,0,top-1.1,k,top-.6);s(A,B,k,top-.6,k,top+.02);if(h>11&&st<3){s(A,B,0,y0+h*.42,.28,y0+h*.42+.15);s(A,B,.28,y0+h*.42+.15,.28,y0+h*.42+.5);s(A,B,.28,y0+h*.42+.5,0,y0+h*.42+.6)}}}}
    /* çatı */
    const r=it.r,t=it.t;b.s(rc,st===4||st===5?.8:.62,0,rp);b.nm();for(let i=0;i<t.length;i+=3){const P=[0,1,2].map(k=>{const v=t[i+k]*3;return[X+r[v]/10,top+r[v+2]/10,Z+r[v+1]/10]}),[a,c,d]=P,n=[(c[1]-a[1])*(d[2]-a[2])-(c[2]-a[2])*(d[1]-a[1]),(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]),(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0])];if(n[1]<0){n[0]=-n[0];n[1]=-n[1];n[2]=-n[2]}const e=P.map(p=>b.v(p,n));b.t(e[0],e[1],e[2])}
    if(it.d)for(let i=0;i<it.d.length;i+=3){const x=X+it.d[i]/10,z=Z+it.d[i+1]/10,q=it.d[i+2]/10,big=i===0&&st===11;if(st===11&&i>12)break;if(big){b.s(col,.85,0,2).cyl(q,q,5,20,x,top+1,z);b.s(LEAD,.46,.3,3).dome(q*1.02,q*.8,x,top+6,z,20,6)}else{if(st===8&&R()<.35)continue;b.s(wc,.86,0,1).cyl(q*1.02,q*1.0,st===9?2.2:1.1,12,x,top,z);b.s(LEAD,.46,.3,3).dome(q*1.02,q*.72,x,top+(st===9?2.2:1.1),z,14,4);if(st===9)for(const e of[-1,1])b.s('#cbbd9f',.85,0,1).cyl(1.5,1.0,7.5,8,x+e*q*.55,top+2,z+q*.9).s(LEAD,.46,.3,3).lathe([[1.5,0],[0,2.2]],8,x+e*q*.55,top+9.5,z+q*.9);if((st===8||st===3)&&R()<.4)b.s('#cbbd9f',.85).box(.9,2.6,.9,x+q*.8,top+.5,z)}}
    /* gözü dolduran küçükler: bacalar */
    if((st<3||st===6||st===10)&&r.length>90)for(let i=0;i<Math.min(9,r.length/90);i++){const v=(R()*(r.length/3)|0)*3;if(r[v+2]>12)b.s(cc,.85).box(1,2.6,1.4,X+r[v]/10,top+r[v+2]/10-1,Z+r[v+1]/10)}}
  tick(C){for(const o of this.groups)o.m.visible=Math.hypot(o.x-C.x,o.z-C.z)-o.r<11000}
  shadowSet(k,f,r){for(const o of this.groups){const d=Math.hypot(o.x-f.x,o.z-f.z);o.s.visible=d<r*1.1+o.r&&(!k||d<900+o.r||this.g.sees(o.x,40,o.z,o.r+500))}}
  /* çokgene işaretli uzaklık */
  hit(x,y,z,r,o){for(const i of this.items){const X=x-i.x,Z=z-i.z;if(X*X+Z*Z>(i.r+40)**2||y>i.y1+60)continue;let ins=0,d=1e9;for(const w of i.w)for(let k=0,n=w.length,j=n-1;k<n;j=k++){const a=w[k],b=w[j];if(a[1]>Z!==b[1]>Z&&X<(b[0]-a[0])*(Z-a[1])/(b[1]-a[1])+a[0])ins^=1;const ux=b[0]-a[0],uz=b[1]-a[1],t=Math.max(0,Math.min(1,((X-a[0])*ux+(Z-a[1])*uz)/(ux*ux+uz*uz||1)));d=Math.min(d,Math.hypot(X-a[0]-ux*t,Z-a[1]-uz*t))}
      const u=ins?-d:d,v=y-i.y1-1.5,q=u>0||v>0?Math.hypot(Math.max(u,0),Math.max(v,0)):Math.max(u,v);if(q<o.d){o.d=q;o.h=v}}return o.d<r}
}
