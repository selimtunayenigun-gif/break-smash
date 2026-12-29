// Sokak donanımı: lamba direği, trafik ışığı, yaya geçidi levhası, bank, çöp kutusu, durak. Yalnız alçaktayken, yakın çevrede çizilir.
import * as T from './lib/three.module.min.js';
import {Build,instMat} from './build.js';
import {clamp,hash,shore} from './map.js';
import {sokakY as ground} from './gemi.js';
const V=new T.Vector3();
/* yerel eksen: +x yola bakar, y yukarı */
const TUR=[
  /* lamba direği */b=>{b.s('#59636a',.5,.5).lathe([[.17,0],[.17,.5],[.085,.6],[.05,7.6],[0,7.62]],7).tube([[0,7.4,0],[.35,8.0,0],[1.9,8.25,0]],.045,5);b.s('#3d464c',.5,.4).box(.72,.10,.24,2.15,8.18,0);b.s('#ffe2b0',.4,0,0,1).box(.56,.03,.18,2.18,8.155,0)},
  /* trafik ışığı */b=>{b.s('#59636a',.5,.5).lathe([[.12,0],[.12,.3],[.065,.36],[.06,3.5],[0,3.52]],7);b.s('#14171a',.7).box(.24,.98,.32,.10,2.55,0);for(const[y,c,g]of[[3.30,'#ff2a18',1],[3.02,'#5a3f0a',0],[2.74,'#0c3d20',0]])b.s(c,.35,0,0,g).box(.02,.17,.17,.235,y-.02,0);for(const s of[-1,1]){b.s('#14171a',.7).box(.28,.86,.22,0,2.60,s*.22);b.s('#19e07a',.35,0,0,1).box(.15,.15,.02,0,2.68,s*.34)}b.s('#d7b21c',.6).box(.10,.20,.14,.09,1.05,0)},
  /* yaya geçidi levhası */b=>{b.s('#8b959b',.4,.6).lathe([[.035,0],[.035,2.9],[0,2.92]],6);for(const s of[-1,1]){b.s('#1450a8',.45);const z=s*.05,q=(P,o)=>b.quad(...(s>0?P:P.slice().reverse()).map(([x,y])=>[x,y,z+s*o]));q([[-.32,2.18],[.32,2.18],[.32,2.82],[-.32,2.82]],0);b.s('#f2f2ee',.5);q([[-.25,2.25],[.25,2.25],[.004,2.75],[-.004,2.75]],.006);b.s('#15171a',.6);q([[-.03,2.42],[.05,2.42],[.04,2.60],[-.03,2.60]],.012);q([[-.10,2.30],[-.05,2.30],[.03,2.44],[-.03,2.44]],.012);q([[.07,2.30],[.12,2.30],[.05,2.44],[0,2.44]],.012)}},
  /* bank ve çöp kutusu */b=>{for(const z of[-.72,.72])b.s('#2a2f33',.5,.4).box(.46,.42,.06,0,0,z).box(.06,.50,.06,-.24,.42,z);b.s('#8a5a32',.7,0,6);for(let i=0;i<4;i++)b.box(.10,.035,1.75,-.17+i*.115,.42,0);for(let i=0;i<3;i++)b.box(.035,.10,1.75,-.25-i*.012,.55+i*.14,0);b.s('#2f6b4a',.6,.1).lathe([[.17,.18],[.21,.80],[.19,.80],[.15,.30],[0,.30]],10,0,0,1.55);b.s('#2a2f33',.5,.4).cyl(.03,.03,.3,5,0,0,1.55)},
  /* otobüs durağı */b=>{for(const z of[-1.8,1.8])for(const x of[-.55,.45])b.s('#2c3236',.4,.6).box(.07,2.45,.07,x,0,z);b.s('#2c3236',.45,.5).box(1.45,.09,4.1,0,2.45,0);b.s('#8fa6b2',.10,.35).box(.03,1.75,3.5,-.56,.45,0);b.s('#8a5a32',.7,0,6).box(.36,.05,2.6,-.32,.46,0);b.s('#2c3236',.5,.4).box(.05,.46,.05,-.32,0,-1).box(.05,.46,.05,-.32,0,1);b.s('#c8102e',.5).box(1.0,1.75,.07,-.02,.45,1.8);b.s('#fff4dd',.4,0,0,.25).box(.86,1.5,.085,-.02,.58,1.8);b.s('#c8102e',.5).box(.06,.5,.5,.35,2.62,-1.5);b.s('#f2f2ee',.5).box(.075,.34,.34,.35,2.70,-1.5)}];
const N=[260,60,90,70,20];
export class Sokak{
  constructor(g,roads,city){this.g=g;this.roads=roads;this.city=city;this.x=1e9;this.z=0;this.rev=-1;this.kaz=[];this.on=0;this.sira=[];
    this.t=TUR.map((f,i)=>{const b=new Build(1);f(b);const geo=b.geo(),ig=new T.InstancedBufferGeometry();ig.index=geo.index;for(const a in geo.attributes)ig.setAttribute(a,geo.attributes[a]);for(const k of['iA','iB']){const a=new T.InstancedBufferAttribute(new Float32Array(N[i]*4),4);a.setUsage(T.DynamicDrawUsage);ig.setAttribute(k,a)}ig.instanceCount=0;const m=new T.Mesh(ig,instMat);m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;g.solid.add(m);return{ig,m,n:N[i],c:0}})}
  /* bir yolun donanımı bir kez hesaplanır */
  yol(p,hepsi){const L=p.mob=[],X=p.X,Z=p.Z,S=p.S,n=X.length;if(p.c>5||p.L<30||p.hw<2.2)return;const ses=hash(X[0]|0,Z[0]|0,5),koy=(s,e,d,t)=>{let k=1;while(k<n-1&&S[k]<s)k++;const a=k-1,u=clamp((s-S[a])/Math.max(.1,S[k]-S[a])),dx=X[k]-X[a],dz=Z[k]-Z[a],l=Math.hypot(dx,dz)||1,nx=-dz/l*e,nz=dx/l*e,x=X[a]+dx*u+nx*(p.hw+d),z=Z[a]+dz*u+nz*(p.hw+d);if(shore(x,z)>-1.5)return;const g=ground(x,z),y=p.Y?p.Y[a]+(p.Y[k]-p.Y[a])*u:g;if(p.Y&&y-g>1.6)return;
      /* başka bir yolun üstüne ya da binanın içine düşen konmaz */
      for(const q of hepsi){if(q===p||x<q.bx[0]-q.hw||x>q.bx[1]+q.hw||z<q.bx[2]-q.hw||z>q.bx[3]+q.hw)continue;const A=q.X,B=q.Z;for(let i=1;i<A.length;i++){const ex=A[i]-A[i-1],ez=B[i]-B[i-1],m=ex*ex+ez*ez||1,w=clamp(((x-A[i-1])*ex+(z-B[i-1])*ez)/m),r=Math.hypot(x-A[i-1]-ex*w,z-B[i-1]-ez*w);if(r<q.hw+.25)return}}
      if(this.city.hit(x,y+1.4,z,t===4?1.6:t===3?.7:.25))return;L.push([x,Math.max(y,g)-.04,z,Math.atan2(nz,-nx),t])};
    const ara=p.c<3?42:p.c<5?34:29;let e=ses<.5?1:-1;for(let s=9+ses*8;s<p.L-6;s+=ara){koy(s,e,p.c<3?.9:.55,0);if(!p.ow)e=-e;else if(p.c<3)koy(s,-e,.9,0)}
    /* yer dokusundaki yaya geçidiyle aynı yerler */if(p.c>=2&&p.hw>2.4){const o=((59-p.hw*31)%118+118)%118;for(let s=o;s<p.L-4;s+=118){if(s<4)continue;const t=p.c<=3?1:2;koy(s-2.6,1,.5,t);koy(s+2.6,-1,.5,t)}}
    if(p.c>=3)for(let s=22+ses*30;s<p.L-10;s+=47+ses*30)if(hash(s|0,X[0]|0,3)<.55)koy(s,hash(s|0,Z[0]|0,4)<.5?1:-1,1.5,3);
    if(p.c>=2&&p.c<=4&&p.L>150&&ses>.35)koy(p.L*(.3+.4*ses),1,1.7,4)}
  tick(C,alt,all){const on=alt<230;if(on!==this.on){this.on=on;this.x=1e9;if(!on)for(const t of this.t)t.m.visible=false}if(!on)return;
    const R=this.g.q?.tree<.5?190:300;if(Math.hypot(C.x-this.x,C.z-this.z)>24||this.rev!==this.roads.rev){this.x=C.x;this.z=C.z;this.rev=this.roads.rev;this.yak=[];const hp=[];
      for(const o of this.roads.live.values()){if(!o.t||C.x<o.t.x-R||C.x>o.t.x+4096+R||C.z<o.t.z-R||C.z>o.t.z+4096+R)continue;for(const p of o.J){if(!p.bx){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<p.X.length;i++){a=Math.min(a,p.X[i]);b=Math.max(b,p.X[i]);c=Math.min(c,p.Z[i]);d=Math.max(d,p.Z[i])}p.bx=[a,b,c,d]}const b=p.bx;if(C.x<b[0]-R||C.x>b[1]+R||C.z<b[2]-R||C.z>b[3]+R)continue;this.yak.push(p)}}
      this.sira=this.yak.filter(p=>!p.mob);this.yaz=1}
    /* karede en çok 1,2 ms yeni yol */
    if(this.sira.length){const t0=performance.now();while(this.sira.length&&(all||performance.now()-t0<1.2)){const p=this.sira.pop();this.yol(p,this.yak);this.yaz=1}if(this.sira.length&&!all&&(this.sy=(this.sy||0)+1)%12)return}
    if(!this.yaz)return;this.yaz=0;for(const t of this.t)t.c=0;this.kaz.length=0;const H=[];for(const p of this.yak)if(p.mob)for(const q of p.mob){const d=(q[0]-this.x)**2+(q[2]-this.z)**2;if(d<R*R)H.push([d,q])}H.sort((a,b)=>a[0]-b[0]);
    for(const[d,q]of H){const t=this.t[q[4]];if(t.c>=t.n)continue;const i=t.c++*4;t.ig.attributes.iA.array.set(q.slice(0,4),i);t.ig.attributes.iB.array.set([1,.5,0,0],i);if(d<3600)this.kaz.push(q)}
    for(const t of this.t){t.ig.instanceCount=t.c;t.m.visible=t.c>0;for(const k of['iA','iB']){const a=t.ig.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,t.c*4);a.needsUpdate=true}}}
}
