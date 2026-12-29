// Çarpışma: yapıların ve park etmiş uçakların çizilen üçgenlerinden kendiliğinden doluluk ızgarası çıkarır; görünen ne varsa içinden geçilmez.
import * as T from './lib/three.module.min.js';
import {zemin} from './gemi.js';
/* üçgeni h aralıkla noktalara böler: uzun kenar boyunca satırlar */
export function doldur(a,b,c,h,f){const L=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),x=L(a,b),y=L(b,c),z=L(c,a);if(y>=x&&y>=z)[a,b,c]=[b,c,a];else if(z>=x&&z>=y)[a,b,c]=[c,a,b];
  const U=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],V=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],m=Math.max(x,y,z),ar=Math.hypot(U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]);if(m<1e-6)return;const n=Math.max(1,Math.ceil(ar/m/h));
  for(let k=0;k<=n;k++){const t=k/n,e=Math.max(1,Math.ceil(m*(1-t)/h)),px=a[0]+V[0]*t,py=a[1]+V[1]*t,pz=a[2]+V[2]*t;for(let i=0;i<=e;i++){const u=i/e*(1-t);f(px+U[0]*u,py+U[1]*u,pz+U[2]*u)}}}
/* çokgeni y aralığına kırp */
const kirp=(P,y,s)=>{const O=[];for(let i=0,n=P.length;i<n;i++){const a=P[i],b=P[(i+1)%n],u=(a[1]-y)*s,v=(b[1]-y)*s;if(u>=0)O.push(a);if(u*v<0){const t=u/(u-v);O.push([a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t])}}return O};
const nokta=(P,e,i)=>{const x=P[i],y=P[i+1],z=P[i+2];return[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
const S=.5,K=(i,j)=>(i+7e4)*140001+j+7e4,ALT=.45,UST=1.7;
/* ---- yapılar: ayak ile baş arasındaki yükseklikte dolu kareler ---- */
export class Carpis{
  constructor(app){this.a=app;this.m=new Map();this.t=0;this.q=[]}
  *kur(o,L){let n=0;for(const m of L){const g=m.geometry,P=g.attributes.position.array,I=g.index?.array,N=I?I.length:P.length/3,e=m.matrixWorld.elements;
      for(let i=0;i<N;i+=3){if(++n>240){n=0;yield}const v=[0,1,2].map(k=>nokta(P,e,(I?I[i+k]:i+k)*3)),lo=Math.min(v[0][1],v[1][1],v[2][1]),hi=Math.max(v[0][1],v[1][1],v[2][1]);
        const G=v.map(q=>zemin(q[0],q[2])),g0=Math.min(...G),g1=Math.max(...G);if(lo>g1+UST+3||hi<g0+ALT-3)continue;let R=kirp(v,g0+ALT-1,1);if(R.length>2)R=kirp(R,g1+UST+1,-1);
        for(let k=1;k+1<R.length;k++)doldur(R[0],R[k],R[k+1],.36,(x,y,z)=>{n+=.02;const h=y-zemin(x,z);if(h>ALT&&h<UST)o.s.add(K(Math.floor(x/S),Math.floor(z/S)))})}}}
  /* yakındaki kaynaklar: simge yapılar, viyadük ayakları, park etmiş uçaklar */
  kaynak(p){const A=this.a,L=[];for(const i of A.lm.items)if(!i.yok&&Math.hypot(i.x-p.x,i.z-p.z)-i.r<170)L.push([i.m,[i.m],i.x,i.z,i.r]);
    for(const o of A.roads.live.values())if(o.M.length&&p.x>o.t.x-150&&p.x<o.t.x+4246&&p.z>o.t.z-150&&p.z<o.t.z+4246)for(const m of o.M)if(!m.geometry.attributes.uvw)L.push([m,[m],o.t.x+2048,o.t.z+2048,2900]);
    for(const m of A.lm.mlist||[]){const dx=m[0]-p.x,dz=m[2]-p.z;if(dx*dx+dz*dz<1e4){m.k||(m.k={geometry:A.lm.ml[m[5]<.34?3:0].ig,matrixWorld:new T.Matrix4().compose(new T.Vector3(m[0],m[1]-.6,m[2]),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),m[3]),new T.Vector3(m[4],m[4],m[4]))});L.push([m,[m.k],m[0],m[2],20*m[4]])}}
    for(const P of A.park.L){const q=P.g.position;if(Math.hypot(q.x-p.x,q.z-p.z)<170)L.push([P,P.ms,q.x,q.z,P.md.size.x+P.md.size.z])}return L}
  tara(p){const L=this.kaynak(p),v=new Set(L.map(q=>q[0]));for(const k of[...this.m.keys()])if(!v.has(k))this.m.delete(k);for(const[k,ms,x,z,r]of L)if(!this.m.has(k)){const o={s:new Set(),x,z,r,yol:r===2900};o.g=this.kur(o,ms);this.m.set(k,o)}}
  ver=0;
  tick(dt,p,ms=1.5){if((this.t-=dt)<0){this.t=.4;this.tara(p)}const t0=performance.now();for(const o of this.m.values())while(o.g){if(o.g.next().done){o.g=null;this.ver++}if(performance.now()-t0>ms)return}}
  hepsi(p,ms=700){this.t=.4;this.tara(p);this.tick(0,p,ms)}
  hazir(m){const o=this.m.get(m);return o&&!o.g}
  /* yol: yükseltilmiş yolun üstündeyken kendi ayakları sayılmaz */
  hit(x,y,z,r,yol){if(y-zemin(x,z)>1.95)return 0;const i0=Math.floor((x-r)/S),i1=Math.floor((x+r)/S),j0=Math.floor((z-r)/S),j1=Math.floor((z+r)/S);for(const o of this.m.values()){if(!o.s.size||yol&&o.yol||Math.hypot(x-o.x,z-o.z)>o.r+4)continue;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)if(o.s.has(K(i,j))&&Math.hypot((i+.5)*S-x,(j+.5)*S-z)<r+.22)return 1}return 0}
}
/* ---- inilen uçak: 20 cm'lik kareler, her birinde 30 cm'lik yükseklik katmanları ---- */
const u=.2,KAT=.3;
export class UcakIzi{
  constructor(B){this.B=B;const nx=this.nx=Math.ceil((B.W+3)/u),nz=this.nz=Math.ceil((B.L+3)/u),D=this.D=new Uint32Array(nx*nz),pl=B.pl;pl.g.updateMatrixWorld(true);
    for(const m of pl.ms){if(!m.visible||m===pl.kan||m===pl.pil)continue;const g=m.geometry,P=g.attributes.position.array,I=g.index.array,e=m.matrixWorld.elements;for(let i=0;i<I.length;i+=3)doldur(nokta(P,e,I[i]*3),nokta(P,e,I[i+1]*3),nokta(P,e,I[i+2]*3),.18,(x,y,z)=>{const k=Math.floor((y-B.y)/KAT);if(k<0||k>31)return;const[s,a]=this.yer(x,z),c=Math.floor(s/u+nx/2),d=Math.floor(a/u+nz/2);if(c>=0&&d>=0&&c<nx&&d<nz)D[d*nx+c]|=1<<k})}}
  yer(x,z){const B=this.B,dx=x-B.x,dz=z-B.z;return[dx*B.R[0]+dz*B.R[1],dx*B.F[0]+dz*B.F[1]]}
  dun(s,a){const B=this.B;return[B.x+B.R[0]*s+B.F[0]*a,B.z+B.R[1]*s+B.F[1]*a]}
  mask(y0,y1){let m=0;for(let k=Math.max(0,Math.floor(y0/KAT));k<=Math.min(31,Math.floor(y1/KAT));k++)m|=1<<k;return m}
  /* yerel: s sağ, a ileri; y0-y1 yerden yükseklik */
  ic(s,a,y0,y1,r){const X=s/u+this.nx/2,Z=a/u+this.nz/2,q=r/u,m=this.mask(y0,y1);if(X<-q||Z<-q||X>this.nx+q||Z>this.nz+q)return 0;for(let j=Math.max(0,Math.floor(Z-q));j<=Math.min(this.nz-1,Math.floor(Z+q));j++)for(let i=Math.max(0,Math.floor(X-q));i<=Math.min(this.nx-1,Math.floor(X+q));i++)if(this.D[j*this.nx+i]&m&&(i+.5-X)**2+(j+.5-Z)**2<(q+.4)**2)return 1;return 0}
  vur(x,y,z,y0,y1,r){const B=this.B;if(Math.abs(y-B.y)>9)return 0;const[s,a]=this.yer(x,z);return this.ic(s,a,y-B.y+y0,y-B.y+y1,r)}
}
/* engellerin çevresinden dolaşan kısa yol: hedeften başlayıp yayılan dalga, sonra düz görüşle sadeleşir */
export function dolas(x,z,tx,tz,bos,R=34){const h=.5,n=Math.ceil(R*2/h),x0=(x+tx)/2-R,z0=(z+tz)/2-R,D=new Int32Array(n*n).fill(-1),c=(X,Z)=>[Math.floor((X-x0)/h),Math.floor((Z-z0)/h)],[bi,bj]=c(tx,tz),[si,sj]=c(x,z);if(si<0||sj<0||si>=n||sj>=n)return null;const duz=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.ceil(l/.3);for(let i=1;i<m;i++)if(!bos(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m))return 0;return 1};if(duz([x,z],[tx,tz]))return[[tx,tz]];
  const Q=[bj*n+bi];D[Q[0]]=0;let ok=0;for(let q=0;q<Q.length&&!ok;q++){const k=Q[q],i=k%n,j=k/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b,m=J*n+I;if(I<0||J<0||I>=n||J>=n||D[m]>=0)continue;if(I===si&&J===sj){D[m]=D[k]+1;ok=1;break}if(!bos(x0+(I+.5)*h,z0+(J+.5)*h)){D[m]=1e9;continue}D[m]=D[k]+1;Q.push(m)}}if(!ok)return null;
  const P=[[x,z]];let i=si,j=sj;while(D[j*n+i]>0){let b=null,d=D[j*n+i];for(let a=-1;a<2;a++)for(let e=-1;e<2;e++){const I=i+a,J=j+e,v=I<0||J<0||I>=n||J>=n?-1:D[J*n+I];if(v<0||v>=d||a&&e&&(D[j*n+I]>9e8||D[J*n+i]>9e8))continue;d=v;b=[I,J]}if(!b)break;[i,j]=b;P.push([x0+(i+.5)*h,z0+(j+.5)*h])}P.push([tx,tz]);
  const O=[];let a=0;while(a<P.length-1){let b=P.length-1;for(;b>a+1;b--)if(duz(P[a],P[b]))break;O.push(P[b]);a=b}return O}
