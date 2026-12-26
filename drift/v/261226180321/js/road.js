// Ground, roads and everything the wheels can touch
import {T,NOISE,U,litByCity} from './gfx.js';
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const STEP=2;
/* a road from hand placed points [x,z,y,opt]; opt: e raised deck, gap nothing, w width, r rails (3 both,1 left,2 right,0 none), pil pillars off, bank */
export class Road{
  constructor(d){
    Object.assign(this,{w:12,loop:false,walk:3.2,lots:true},d);const P=this.pts,n=P.length,L=this.loop,at=i=>L?P[(i+n)%n]:P[clamp(i,0,n-1)],raw=[];
    for(let i=0;i<(L?n:n-1);i++){
      const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2),o=b[3]||{},k=Math.max(4,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*1.2));
      const cr=(p,q,r,s,t)=>{const u=t*t,v=u*t;return .5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*u+(-p+3*q-3*r+s)*v)};
      // tangents scaled by the chord keep hairpins round even when points are unevenly spaced
      const d1=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d2=Math.hypot(c[0]-b[0],c[1]-b[1])||1,d3=Math.hypot(e[0]-c[0],e[1]-c[1])||1;
      const her=(p,q,r,s,t)=>{const m1=d2*((q-p)/d1*(d2/(d1+d2))+(r-q)/d2*(d1/(d1+d2)))*(i===0&&!L?1:1),m2=d2*((r-q)/d2*(d3/(d2+d3))+(s-r)/d3*(d2/(d2+d3))),u=t*t,v=u*t;return (2*v-3*u+1)*q+(v-2*u+t)*m1+(-2*v+3*u)*r+(v-u)*m2};
      for(let j=0;j<k;j++){const t=j/k,st=o.str;raw.push(st?[lerp(b[0],c[0],t),lerp(b[1],c[1],t),o.hs?lerp(b[2],c[2],t):lerp(b[2],c[2],sstep(0,1,t)),o,i]:[her(a[0],b[0],c[0],e[0],t),her(a[1],b[1],c[1],e[1],t),her(a[2],b[2],c[2],e[2],t),o,i])}
    }
    if(!L)raw.push([...P[n-1].slice(0,3),P[n-2][3]||{},n-2]);else raw.push([...raw[0].slice(0,3),raw[raw.length-1][3],n-1]);
    let s=0;const S=[0];for(let i=1;i<raw.length;i++){s+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);S.push(s)}
    this.len=s;const m=this.n=Math.max(2,Math.round(s/STEP)),N=L?m:m+1;this.count=N;this.ds=s/m;
    for(const k of ['x','y','z','tx','tz','rx','rz','hw','bank','cur','slope'])this[k]=new Float32Array(N);this.o=new Array(N);this.pi=new Int16Array(N);
    let j=0;for(let i=0;i<N;i++){const q=i*this.ds;while(j<S.length-2&&S[j+1]<q)j++;const t=clamp((q-S[j])/(S[j+1]-S[j]||1),0,1),a=raw[j],b=raw[j+1];this.x[i]=lerp(a[0],b[0],t);this.z[i]=lerp(a[1],b[1],t);this.y[i]=lerp(a[2],b[2],t);this.o[i]=a[3];this.pi[i]=a[4]}
    const I=i=>L?(i%N+N)%N:clamp(i,0,N-1);this.I=I;
    for(let i=0;i<N;i++){const a=I(i-1),b=I(i+1),dx=this.x[b]-this.x[a],dz=this.z[b]-this.z[a],l=Math.hypot(dx,dz)||1;this.tx[i]=dx/l;this.tz[i]=dz/l;this.rx[i]=-dz/l;this.rz[i]=dx/l;this.slope[i]=(this.y[b]-this.y[a])/l}   // r points to the right hand side
    for(let i=0;i<N;i++){let c=0;for(let k=-3;k<3;k++){const a=I(i+k),b=I(i+k+1);c+=this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b]}this.cur[i]=c/(6*this.ds)}  // + = bends right
    const w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=(this.o[i].w||this.w)/2;for(let i=0;i<N;i++){let a=0;for(let k=-5;k<=5;k++)a+=w[I(i+k)];this.hw[i]=a/11}
    for(let i=0;i<N;i++){let a=0;for(let k=-4;k<=4;k++){const q=I(i+k);a+=this.o[q].e?clamp(this.cur[q]*(this.o[q].bank??5),-.22,.22):0}this.bank[i]=a/9}
  }
  near(x,z,hint=-1,span=30){   // closest sample; with a hint only nearby samples are searched
    let b=-1,d=1e18;const N=this.count;
    if(hint>=0){for(let k=-span;k<=span;k++){const i=this.I(hint+k),q=(this.x[i]-x)**2+(this.z[i]-z)**2;if(q<d){d=q;b=i}}return b}
    for(let i=0;i<N;i+=4){const q=(this.x[i]-x)**2+(this.z[i]-z)**2;if(q<d){d=q;b=i}}return this.near(x,z,b,5);
  }
  at(s,out={}){   // smooth position at distance s
    const N=this.count,f=this.loop?((s/this.ds)%N+N)%N:clamp(s/this.ds,0,N-1.001),i=f|0,j=this.I(i+1),t=f-i;
    for(const k of ['x','y','z','tx','tz','rx','rz','hw','cur','slope','bank'])out[k]=this[k][i]+(this[k][j]-this[k][i])*t;out.i=i;out.o=this.o[i];return out;
  }
}
class Hash{constructor(c=16){this.c=c;this.m=new Map()}k(x,z){return Math.floor(x/this.c)*4096+Math.floor(z/this.c)}
  add(o,x0,z0,x1,z1){const c=this.c;for(let a=Math.floor(x0/c);a<=Math.floor(x1/c);a++)for(let b=Math.floor(z0/c);b<=Math.floor(z1/c);b++){const k=a*4096+b;let l=this.m.get(k);if(!l)this.m.set(k,l=[]);l.push(o)}}
  get(x,z){return this.m.get(this.k(x,z))||NONE}
  del(o){for(const l of this.m.values()){const i=l.indexOf(o);if(i>=0)l.splice(i,1)}}}
const NONE=[];
export {Hash};
export class Land{
  /* city:{size,base(x,z),roads,zones,water,edge} */
  constructor(c){
    this.c=c;this.S=c.size;const G=this.G=2.5,n=this.n=Math.ceil(2*c.size/G)+1;this.H=new Float32Array(n*n);this.roads=c.roads.map(r=>new Road(r));this.byId={};for(const r of this.roads)this.byId[r.id]=r;
    this.deck=new Hash(16);this.walls=new Hash(16);this.extra=[];
    const D=new Float32Array(n*n).fill(1e9),Y=new Float32Array(n*n),W=new Float32Array(n*n);
    for(const r of this.roads)for(let i=0;i<r.count;i++){
      const o=r.o[i];if(o.e||o.gap)continue;const x=r.x[i],z=r.z[i],R=r.hw[i]+22,a0=Math.max(0,Math.floor((x-R+c.size)/G)),a1=Math.min(n-1,Math.ceil((x+R+c.size)/G)),b0=Math.max(0,Math.floor((z-R+c.size)/G)),b1=Math.min(n-1,Math.ceil((z+R+c.size)/G));
      for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const px=a*G-c.size-x,pz=b*G-c.size-z,al=px*r.tx[i]+pz*r.tz[i];if(Math.abs(al)>r.ds*2.5)continue;const d=Math.max(0,Math.hypot(px-al*r.tx[i]*(Math.abs(al)<r.ds),pz-al*r.tz[i]*(Math.abs(al)<r.ds))-r.hw[i]-(r.walk+.6)),k=b*n+a,w=1/(d*d*d+.02)*Math.exp(-al*al/(r.ds*r.ds));if(d>R)continue;D[k]=Math.min(D[k],d);Y[k]+=w*(r.y[i]+al*r.slope[i]);W[k]+=w}
    }
    for(let b=0;b<n;b++)for(let a=0;a<n;a++){const k=b*n+a,x=a*G-c.size,z=b*G-c.size,B=c.base(x,z);this.H[k]=W[k]>1e-9?lerp(Y[k]/W[k],B,sstep(0,14,D[k])):B}
    // raised decks go to a hash for quick lookups
    for(const r of this.roads)for(let i=0;i<r.count;i++){const o=r.o[i];if(!o.e||o.gap)continue;const R=r.hw[i]+3;this.deck.add({r,i},r.x[i]-R,r.z[i]-R,r.x[i]+R,r.z[i]+R)}
    this.sdf();
  }
  sdf(){   // distance to the road edge for every texel: rounded corners for free
    const N=this.tn=1024,S=this.S,px=2*S/N,F=this.F=new Float32Array(N*N).fill(30);
    for(const r of this.roads)for(let i=0;i<r.count;i++){
      const o=r.o[i];if(o.e||o.gap)continue;const x=r.x[i],z=r.z[i],R=r.hw[i]+13,a0=Math.max(0,Math.floor((x-R+S)/px)),a1=Math.min(N-1,Math.ceil((x+R+S)/px)),b0=Math.max(0,Math.floor((z-R+S)/px)),b1=Math.min(N-1,Math.ceil((z+R+S)/px)),h=r.ds*.5;
      for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const dx=(a+.5)*px-S-x,dz=(b+.5)*px-S-z,al=clamp(dx*r.tx[i]+dz*r.tz[i],-h,h),d=Math.hypot(dx-al*r.tx[i],dz-al*r.tz[i])-r.hw[i],k=b*N+a;(r.f??=new Map());const v=r.f.get(k);if(v===undefined||d<v)r.f.set(k,d)}
    }
    for(const r of this.roads){if(!r.f)continue;for(const [k,d] of r.f){const e=F[k],K=5;if(e>=30)F[k]=d;else{const h=Math.max(K-Math.abs(e-d),0)/K;F[k]=Math.min(e,d)-h*h*K*.25}}r.f=null}
    const Z=this.zone=new Float32Array(N*N*4);const z=this.c.zones||[];
    for(let k=0;k<N*N;k++)Z[k*4]=F[k];
    for(const q of z){const ch={grass:1,sand:2,plaza:3}[q.k],R=(q.r||Math.max(q.w,q.d)*.75)+6,a0=Math.max(0,Math.floor((q.x-R+S)/px)),a1=Math.min(N-1,Math.ceil((q.x+R+S)/px)),b0=Math.max(0,Math.floor((q.z-R+S)/px)),b1=Math.min(N-1,Math.ceil((q.z+R+S)/px)),c=Math.cos(q.a||0),s=Math.sin(q.a||0);
      for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const dx=(a+.5)*px-S-q.x,dz=(b+.5)*px-S-q.z;let d;if(q.r)d=Math.hypot(dx,dz)-q.r;else{const u=Math.abs(dx*c-dz*s)-q.w/2,v=Math.abs(dx*s+dz*c)-q.d/2;d=Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v))-2}const t=clamp(.5-d*.8,0,1);const k=(b*N+a)*4;for(let e=1;e<4;e++)Z[k+e]=e===ch?Math.max(Z[k+e],t):Z[k+e]*(1-t)}}
    const H16=new Uint16Array(N*N*4);for(let k=0;k<Z.length;k++)H16[k]=T.DataUtils.toHalfFloat(Z[k]);
    const t=this.tex=new T.DataTexture(H16,N,N,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
    const Hh=new Uint16Array(this.n*this.n);for(let k=0;k<Hh.length;k++)Hh[k]=T.DataUtils.toHalfFloat(this.H[k]);this.htex=new T.DataTexture(Hh,this.n,this.n,T.RedFormat,T.HalfFloatType);this.htex.minFilter=this.htex.magFilter=T.LinearFilter;this.htex.needsUpdate=true;
  }
  road(x,z){const N=this.tn,a=clamp((x+this.S)/(2*this.S)*N|0,0,N-1),b=clamp((z+this.S)/(2*this.S)*N|0,0,N-1);return this.F[b*N+a]}
  kind(x,z){const N=this.tn,a=clamp((x+this.S)/(2*this.S)*N|0,0,N-1),b=clamp((z+this.S)/(2*this.S)*N|0,0,N-1),k=(b*N+a)*4,Z=this.zone;return Z[k]<.2?0:Z[k]<3.4?1:Z[k+1]>.5?2:Z[k+2]>.5?3:Z[k+3]>.5?4:1}
  h(x,z){   // same two triangles per cell as the mesh
    const n=this.n,u=clamp((x+this.S)/this.G,0,n-1.001),v=clamp((z+this.S)/this.G,0,n-1.001),a=u|0,b=v|0,f=u-a,g=v-b,H=this.H,k=b*n+a,p=H[k],q=H[k+1],r=H[k+n],s=H[k+n+1];
    return f+g<1?p+(q-p)*f+(r-p)*g:s+(r-s)*(1-f)+(q-s)*(1-g);
  }
  /* highest surface that a wheel at height y can stand on; fills out: y, kind, deck */
  ground(x,z,y,out){
    let best=this.h(x,z),kind=-1,dk=null,u=0;if(best>y+1.6)best=best;
    for(const o of this.deck.get(x,z)){const r=o.r,i=o.i,dx=x-r.x[i],dz=z-r.z[i],al=dx*r.tx[i]+dz*r.tz[i];if(al<-r.ds*.75||al>r.ds*.75)continue;const la=dx*r.rx[i]+dz*r.rz[i];if(Math.abs(la)>r.hw[i]+.25)continue;const q=r.y[i]+al*r.slope[i]-la*r.bank[i];if(q<y+1.5&&q>best-.35){best=Math.max(best,q);kind=0;dk=o;u=la}}
    for(const e of this.extra){const dx=x-e.x,dz=z-e.z,f=dx*e.s+dz*e.c,l=dx*e.c-dz*e.s;if(Math.abs(f)<e.L/2&&Math.abs(l)<e.W/2){const t=f/e.L+.5,q=e.y+(e.h?e.h*Math.pow(t,1.35):0)+(e.top||0);if(q<y+1.5&&q>best){best=q;kind=0;dk=e}}}
    out.y=best;out.deck=dk;out.u=u;out.kind=kind<0?this.kind(x,z):0;return best;
  }
  /* ---- meshes ---- */
  build(look){
    const g=this.group=new T.Group(),n=this.n,S=this.S,G=this.G,C=40;this.gmat=litByCity(groundMaterial(this,look));
    for(let bz=0;bz<n-1;bz+=C)for(let bx=0;bx<n-1;bx+=C){
      const w=Math.min(C,n-1-bx),h=Math.min(C,n-1-bz),P=[],N=[],I=[];
      for(let b=0;b<=h;b++)for(let a=0;a<=w;a++){const i=bx+a,j=bz+b,H=(p,q)=>this.H[clamp(q,0,n-1)*n+clamp(p,0,n-1)];P.push(i*G-S,H(i,j),j*G-S);const nx=H(i-1,j)-H(i+1,j),nz=H(i,j-1)-H(i,j+1),l=Math.hypot(nx,2*G,nz);N.push(nx/l,2*G/l,nz/l)}
      for(let b=0;b<h;b++)for(let a=0;a<w;a++){const k=b*(w+1)+a;I.push(k,k+w+1,k+1,k+1,k+w+1,k+w+2)}
      const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setIndex(I);m.computeBoundingSphere();const q=new T.Mesh(m,this.gmat);q.receiveShadow=true;g.add(q);
    }
    this.lines(g,look);this.decks(g,look);this.frame(g,look);if(this.c.water!==undefined)this.waterMesh(g,look);
    g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});return g;
  }
  lines(g,look){   // painted lane marks as thin strips
    const P=[],N=[],I=[],A=[];const quad=(a,b,c,d,v)=>{const k=P.length/3;for(const p of [a,b,c,d]){P.push(...p);N.push(0,1,0);A.push(v)}I.push(k,k+1,k+2,k,k+2,k+3)};
    const pt=(r,i,la)=>{const j=r.I(i),x=r.x[j]+r.rx[j]*la,z=r.z[j]+r.rz[j]*la;return [x,(r.o[j].e?r.y[j]-la*r.bank[j]:this.h(x,z))+.035,z]};
    for(const r of this.roads){
      const free=(i,la)=>{if(r.o[r.I(i)].gap)return false;if(r.o[r.I(i)].e)return true;for(const q of this.roads){if(q===r)continue;const p=pt(r,i,la),k=q.near(p[0],p[2]);if(!q.o[k].e&&Math.hypot(q.x[k]-p[0],q.z[k]-p[2])<q.hw[k]+2.5)return false}return true};
      const ok=[];for(let i=0;i<r.count;i++)ok.push(i%2?ok[i-1]:free(i,0));
      const M=r.loop?r.count:r.count-1;
      for(let i=0;i<M;i++){const j=r.I(i+1);if(!ok[i]||!ok[j])continue;const w=.09;
        if(r.mid!==0&&i%4<2)quad(pt(r,i,-w),pt(r,i,w),pt(r,i+1,w),pt(r,i+1,-w),1);
        if(r.w>=11)for(const s of [-1,1]){const e=s*(r.hw[i]-.55),f=s*(r.hw[j]-.55);quad(pt(r,i,e-.07),pt(r,i,e+.07),pt(r,i+1,f+.07),pt(r,i+1,f-.07),1)}
      }
      for(const cw of r.cross||[]){const i=r.near(cw[0],cw[1]),hw=r.hw[i]-.6;for(let q=-hw;q<hw;q+=1.05){const k=(la,al)=>{const x=r.x[i]+r.rx[i]*la+r.tx[i]*al,z=r.z[i]+r.rz[i]*la+r.tz[i]*al;return [x,this.h(x,z)+.04,z]};quad(k(q,-1.7),k(q+.55,-1.7),k(q+.55,1.7),k(q,1.7),1)}}
    }
    if(!P.length)return;const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setIndex(I);const q=new T.Mesh(m,litByCity(new T.MeshStandardMaterial({color:look.line||'#efe9da',roughness:.7,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));q.receiveShadow=true;g.add(q);
  }
  decks(g,look){
    const mats={top:litByCity(new T.MeshStandardMaterial({color:look.asphalt||'#4a4b52',roughness:U.wet.value>.3?.30:.88})),side:new T.MeshStandardMaterial({color:look.deck||'#c9c2b4',roughness:.8,side:T.DoubleSide}),rail:new T.MeshStandardMaterial({color:look.rail||'#d8d4c8',roughness:.45,metalness:.2,side:T.DoubleSide})};const B={top:[[],[]],side:[[],[]],rail:[[],[]]};
    const quad=(b,a,c,d,e)=>{const [P,N]=B[b];const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(const p of [a,c,d,a,d,e]){P.push(...p);N.push(n[0]/l,n[1]/l,n[2]/l)}};
    this.pillars=[];
    for(const r of this.roads){let run=0;const M=r.loop?r.count:r.count-1;
      for(let i=0;i<M;i++){const o=r.o[i];if(!o.e||o.gap){run=0;continue}const j=r.I(i+1),T_=o.th??.9;
        const p=(k,la,dy)=>[r.x[k]+r.rx[k]*la,r.y[k]-la*r.bank[k]+dy,r.z[k]+r.rz[k]*la],a=r.hw[i]+.35,b=r.hw[j]+.35;
        quad('top',p(i,-a,0),p(i,a,0),p(j,b,0),p(j,-b,0));quad('side',p(i,-a,-T_),p(j,-b,-T_),p(j,b,-T_),p(i,a,-T_));
        for(const s of [-1,1]){const y0=this.h(...(q=>[q[0],q[2]])(p(i,s*a,0))),y1=this.h(...(q=>[q[0],q[2]])(p(j,s*b,0))),lo=(k,w,h)=>{const q=p(k,s*w,0);const t=q[1]-h<2.6&&!o.air?h-.6:q[1]-T_;return [q[0],Math.min(t,q[1]-T_),q[2]]};quad('side',p(i,s*a,0),lo(i,a,y0),lo(j,b,y1),p(j,s*b,0));
          const rr=o.r??3;if(rr&(s<0?1:2)){const w0=s*(a-.02),w1=s*(b-.02),t=.24*s;const h=.62;quad('rail',p(i,w0,0),p(j,w1,0),p(j,w1,h),p(i,w0,h));quad('rail',p(i,w0-t,0),p(i,w0-t,h),p(j,w1-t,h),p(j,w1-t,0));quad('rail',p(i,w0,h),p(j,w1,h),p(j,w1-t,h),p(i,w0-t,h));if(o.pole){if(i%2===0)quad('rail',p(i,w0-t*.5,h),p(i,w0-t*.5,h+.55),[p(i,w0-t*.5,0)[0]+r.tx[i]*.12,p(i,0,0)[1]+h+.55,p(i,w0-t*.5,0)[2]+r.tz[i]*.12],[p(i,w0-t*.5,0)[0]+r.tx[i]*.12,p(i,0,0)[1]+h,p(i,w0-t*.5,0)[2]+r.tz[i]*.12]);quad('rail',p(i,w0-t*.5,h+.55),p(j,w1-t*.5,h+.55),p(j,w1-t*.5,h+.66),p(i,w0-t*.5,h+.66))}}}
        if((run++)%14===7&&!o.nopil){const h=this.h(r.x[i],r.z[i]);if(r.y[i]-h>3.2)this.pillars.push({x:r.x[i],z:r.z[i],y0:Math.max(h,-6)-.5,y1:r.y[i]-T_,w:r.hw[i]*1.25,a:Math.atan2(r.tx[i],r.tz[i])})}
      }}
    for(const p of this.pillars){const c=Math.cos(p.a),s=Math.sin(p.a),q=(l,f,y)=>[p.x+l*c+f*s,y,p.z-l*s+f*c];for(const [w,d,y0,y1] of [[Math.min(p.w,3.4),1.5,p.y0,p.y1-1.1],[p.w,1.9,p.y1-1.1,p.y1]]){const a=w/2,b=d/2;for(const [l0,f0,l1,f1] of [[-a,b,a,b],[a,b,a,-b],[a,-b,-a,-b],[-a,-b,-a,b]])quad('side',q(l0,f0,y0),q(l1,f1,y0),q(l1,f1,y1),q(l0,f0,y1));quad('side',q(-a,-b,y0),q(a,-b,y0),q(a,b,y0),q(-a,b,y0));quad('side',q(-a,b,y1),q(a,b,y1),q(a,-b,y1),q(-a,-b,y1))}this.wall(p.x,p.z,Math.min(p.w,3.4)/2,.75,p.a,p.y0,p.y1)}
    for(const k in B)if(B[k][0].length){const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(B[k][0],3));m.setAttribute('normal',new T.Float32BufferAttribute(B[k][1],3));const q=new T.Mesh(m,mats[k]);q.castShadow=q.receiveShadow=true;g.add(q)}
  }
  frame(g,look){   // the edge of the tabletop: cut layers and a wooden border
    const n=this.n,S=this.S,G=this.G,w=.0,P=[],N=[],C=[],col=(look.layers||['#6d5a49','#8c6d50','#b08a5f','#5a4334']).map(c=>new T.Color(c)),hy=[0,-.5,-2.2,-5,-13];
    const side=(ax,s)=>{for(let i=0;i<n-1;i++){const e=j=>ax?[s*S,this.H[j*n+(s>0?n-1:0)],j*G-S]:[j*G-S,this.H[(s>0?n-1:0)*n+j],s*S],a=e(i),b=e(i+1);for(let k=0;k<4;k++){const wob=(x,q)=>q&&q<4?Math.sin(x*.05+q)*.5:0,ya=q=>q===4?-14:a[1]+hy[q]+wob(a[0]+a[2],q),yb=q=>q===4?-14:b[1]+hy[q]+wob(b[0]+b[2],q),q=[[a[0],ya(k),a[2]],[b[0],yb(k),b[2]],[b[0],yb(k+1),b[2]],[a[0],ya(k+1),a[2]]];const o=(ax?s<0:s>0)?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const t of o){P.push(...q[t]);N.push(ax?s:0,0,ax?0:s);C.push(col[k].r,col[k].g,col[k].b)}}}};side(0,1);side(0,-1);side(1,1);side(1,-1);
    const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setAttribute('color',new T.Float32BufferAttribute(C,3));g.add(new T.Mesh(m,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})));
    const wood=new T.MeshStandardMaterial({color:look.table||'#8a5a38',roughness:.6});for(const [x,z,a,b] of [[0,S+2.6,2*S+10.4,5.2],[0,-S-2.6,2*S+10.4,5.2],[S+2.6,0,5.2,2*S],[-S-2.6,0,5.2,2*S]]){const q=new T.Mesh(new T.BoxGeometry(a,16,b),wood);q.position.set(x,(this.c.rim??1.6)-8,z);q.receiveShadow=true;g.add(q)}
    const t=new T.Mesh(new T.CircleGeometry(1500,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:look.desk||'#5b4636',roughness:.7}));t.position.y=-15;g.add(t);
  }
  waterMesh(g,look){
    const S=this.S,m=new T.MeshStandardMaterial({color:look.sea||'#1d6f86',roughness:.09,metalness:0});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{hT:{value:this.htex},wS:{value:S},wY:{value:this.c.water},shal:{value:new T.Color(look.shallow||'#58b7ad')},uTime:U.time});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;uniform sampler2D hT;uniform float wS,wY,uTime;uniform vec3 shal;${NOISE}
float wv(vec2 p){return vn(vec3(p*.21,uTime*.25))*.9+vn(vec3(p*.62+7.,uTime*.45))*.42+vn(vec3(p*1.7+3.,uTime*.8))*.13;}`)
      .replace('#include <color_fragment>',`float dp=wY-texture2D(hT,(vWp.xz+wS)/(2.*wS)).r;diffuseColor.rgb=mix(shal,diffuseColor.rgb,smoothstep(.1,3.2,dp));float fo=smoothstep(.55,.05,dp+vn(vec3(vWp.xz*.8,uTime*.5))*.5-.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,.95),fo*.85);`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>\n{float fd=1.-smoothstep(60.,260.,length(vViewPosition));vec2 p=vWp.xz;float a=wv(p);vec3 wn=normalize(vec3((a-wv(p+vec2(.25,0.)))*1.0*fd,1.,(a-wv(p+vec2(0.,.25)))*1.0*fd));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)};
    const q=new T.Mesh(new T.PlaneGeometry(2*S,2*S).rotateX(-Math.PI/2),m);q.position.y=this.c.water;q.receiveShadow=true;g.add(q);this.sea=q;
  }
  /* ---- solids ---- */
  wall(x,z,hx,hz,a,y0=-99,y1=99,soft=0,ref=null){const o={x,z,hx,hz,c:Math.cos(a),s:Math.sin(a),y0,y1,soft,ref,on:true},R=Math.hypot(hx,hz)+.1;this.walls.add(o,x-R,z-R,x+R,z+R);return o}
  /* push a circle out of solids; returns the hit with depth and direction */
  hit(x,z,y,r,out){
    out.d=0;for(const o of this.walls.get(x,z)){if(!o.on||y>o.y1||y+1.2<o.y0)continue;const dx=x-o.x,dz=z-o.z,l=dx*o.c-dz*o.s,f=dx*o.s+dz*o.c,cl=clamp(l,-o.hx,o.hx),cf=clamp(f,-o.hz,o.hz);let nl=l-cl,nf=f-cf,d=Math.hypot(nl,nf);
      if(d>=r)continue;let dep;if(d>1e-4){dep=r-d;nl/=d;nf/=d}else{const a=o.hx-Math.abs(l),b=o.hz-Math.abs(f);if(a<b){nl=Math.sign(l)||1;nf=0;dep=a+r}else{nl=0;nf=Math.sign(f)||1;dep=b+r}}
      if(dep>out.d){out.d=dep;out.nx=nl*o.c+nf*o.s;out.nz=-nl*o.s+nf*o.c;out.o=o}}
    return out.d>0;
  }
}
function groundMaterial(land,L){
  const m=new T.MeshStandardMaterial({roughness:1}),c=k=>({value:new T.Color(k)});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{gT:{value:land.tex},gS:{value:land.S},cA:c(L.asphalt||'#4a4b52'),cK:c(L.kerb||'#d9d2c3'),cW:c(L.walk||'#b9ad9b'),cG:c(L.ground||'#a99b84'),cL:c(L.grass||'#6f9a45'),cS:c(L.sand||'#dcc08c'),cP:c(L.plaza||'#cbbda4'),uWet:U.wet,cob:{value:L.cobble||0}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;uniform sampler2D gT;uniform float gS,uWet,cob;uniform vec3 cA,cK,cW,cG,cL,cS,cP;float rgh,bmp;${NOISE}`)
    .replace('#include <color_fragment>',`vec2 p=vWp.xz;vec4 z=texture2D(gT,(p+gS)/(2.*gS));float d=z.r,aa=max(fwidth(d),.012);float n1=vn(vec3(p*.33,1.)),n2=vn(vec3(p*2.3,4.)),n3=vn(vec3(p*11.,9.));
 vec3 as=cA*(.80+.24*n1+.16*n2+.14*n3);if(cob>.5){vec2 q=p*1.5;q.x+=mod(floor(q.y),2.)*.5;vec2 f=abs(fract(q)-.5);float e=smoothstep(.5,.40,max(f.x,f.y));as=cA*(.55+.45*e)*(.8+.35*h31(vec3(floor(q),2.)));}
 as*=mix(.72,1.,smoothstep(0.,-1.6,d));
 vec2 tq=p/1.05,tf=abs(fract(tq)-.5);float jl=smoothstep(.5,.465,max(tf.x,tf.y));vec3 wk=cW*(.86+.2*h31(vec3(floor(tq),1.))+.1*n3)*(.74+.26*jl);
 float fl=vn(vec3(p*5.,2.))*.5+vn(vec3(p*13.,5.))*.5;vec3 gr=cL*(.55+.55*fl+.35*n1);vec3 sa=cS*(.86+.16*n2+.10*n3+.08*sin(p.x*1.3+n1*9.));vec2 pq=p/2.4,pf=abs(fract(pq)-.5);vec3 pz=cP*(.88+.16*h31(vec3(floor(pq),7.)))*(.80+.20*smoothstep(.5,.48,max(pf.x,pf.y)));
 vec3 ou=cG*(.82+.22*n1+.12*n2+.10*n3);ou=mix(ou,pz,z.a);ou=mix(ou,sa,z.b);ou=mix(ou,gr,smoothstep(.35,.65,z.g+(fl-.5)*.3));
 float ew=3.4+.0*n2;vec3 col=mix(as,cK*(.92+.12*n2),smoothstep(-aa,aa,d));col=mix(col,wk,smoothstep(.34-aa,.34+aa,d));float wm=smoothstep(ew-aa,ew+aa,d+max(z.g,z.b)*.0);col=mix(col,ou,wm);col*=1.-.38*smoothstep(.0,-.30,d)*smoothstep(-.75,-.12,d);col*=1.-.22*smoothstep(.12,.0,abs(d-.36));
 diffuseColor.rgb=col;bmp=smoothstep(-.10,.0,d)*smoothstep(.22,.06,d);rgh=mix(.86,.80,step(0.,d));rgh=mix(rgh,mix(.30,.10,smoothstep(.45,.7,n1)),uWet*(1.-smoothstep(.0,.5,d)*.6)*(1.-z.g));diffuseColor.rgb*=1.-.35*uWet*(1.-z.g);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=rgh;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nif(bmp>.01){vec2 e=vec2(dFdx(d),dFdy(d));vec3 gx=dFdx(vWp),gy=dFdy(vWp);vec3 gd=normalize(gx*e.x+gy*e.y+1e-6);normal=normalize(normal-(viewMatrix*vec4(gd,0.)).xyz*bmp*.9);}`)};
  return m;
}
