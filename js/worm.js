// The giant worm of the desert: a baked model from Blender bent along a spline, frame by frame
import {T,clamp,mix,smooth} from './gfx.js';
import {loadGlb,bakedMaterial} from './glb.js';
const LEN=33,HEAD=3,R0=1.7;
let file=null;
export const wormFile=()=>file??=loadGlb(new URL('../a/solucan.glb',import.meta.url)).catch(e=>{file=null;throw e});
/* a smooth line through points (Catmull-Rom), measured, so that a distance finds its place on it */
export class Spline{
  constructor(pts,n=14){const P=[],q=i=>pts[clamp(i,0,pts.length-1)];for(let i=0;i<pts.length-1;i++)for(let j=0;j<n;j++){const t=j/n,a=q(i-1),b=q(i),c=q(i+1),d=q(i+2),w=[0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t));P.push(w)}P.push([...q(pts.length-1)]);
    this.set(P)}
  set(P){this.P=P;const L=this.L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));this.len=L[L.length-1];return this}
  /* place at distance d from the start; the ends go on straight */
  at(d,o){const {P,L}=this;let a=0,b=P.length-1;while(b-a>1){const m=(a+b)>>1;if(L[m]<=d)a=m;else b=m}const t=(d-L[a])/Math.max(1e-4,L[b]-L[a]);for(let k=0;k<3;k++)o[k]=P[a][k]+(P[b][k]-P[a][k])*t;return o}
}
export class Worm{
  constructor(scene,f){
    const g=this.g=f.geo.solucan.clone();this.p0=g.attributes.position.array.slice();this.n0=g.attributes.normal.array.slice();/* head and body end in open rings of different width at x=0: slide them through each other, so that no gap is left at the neck */{const p=this.p0;for(let i=0;i<p.length;i+=3){const r=Math.hypot(p[i+1],p[i+2]);if(Math.abs(p[i])>.01||r<1.4)continue;const h=r>1.6,k=(h?1.45:1.5)/r;p[i]=h?-.35:.15;p[i+1]*=k;p[i+2]*=k}}g.attributes.position.setUsage(T.DynamicDrawUsage);g.attributes.normal.setUsage(T.DynamicDrawUsage);
    this.m=new T.Mesh(g,Worm.mat??=bakedMaterial(f,true));this.m.castShadow=this.m.receiveShadow=true;this.m.frustumCulled=false;this.m.visible=false;scene.add(this.m);this.fr=Array.from({length:49},()=>new Float32Array(12));this.head=new T.Vector3();this.on=false}
  /* the body lies on the line: s = how far the tip of the head has come */
  pose(line,s,time=0){
    const F=this.fr,N=F.length-1,a=[0,0,0],b=[0,0,0],c=[0,0,0];for(let i=0;i<=N;i++){const x=HEAD-(LEN)*i/N,d=s-HEAD+x,f=F[i];line.at(d,a);line.at(d+.6,b);line.at(d-.6,c);let tx=b[0]-c[0],ty=b[1]-c[1],tz=b[2]-c[2],l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
      /* side vector stays level, so the belly stays below */let sx=this.side?.[0]??-tz,sz=this.side?.[1]??tx;l=sx*tx+sz*tz;let ux=sx-tx*l,uy=-ty*l,uz=sz-tz*l;l=Math.hypot(ux,uy,uz)||1;ux/=l;uy/=l;uz/=l;const wag=Math.sin(d*.34-time*5)*.35*smooth(2,-6,x);
      f[0]=a[0]+ux*wag;f[1]=a[1]+uy*wag;f[2]=a[2]+uz*wag;f[3]=tx;f[4]=ty;f[5]=tz;/* up = side x forward */f[6]=uy*tz-uz*ty;f[7]=uz*tx-ux*tz;f[8]=ux*ty-uy*tx;f[9]=ux;f[10]=uy;f[11]=uz}
    const P=this.g.attributes.position.array,Q=this.g.attributes.normal.array,p=this.p0,n=this.n0;for(let i=0;i<p.length;i+=3){const x=p[i],u=clamp((HEAD-x)/LEN*N,0,N),j=Math.min(N-1,u|0),t=u-j,A=F[j],B=F[j+1],r=x>-13?1:mix(1,.10,smooth(-13,-30,x)),y=p[i+1]*r,z=p[i+2]*r,ny=n[i+1],nz=n[i+2],nx=n[i];for(let k=0;k<3;k++){const c=A[k]+(B[k]-A[k])*t,f=A[k+3]+(B[k+3]-A[k+3])*t,U=A[k+6]+(B[k+6]-A[k+6])*t,S=A[k+9]+(B[k+9]-A[k+9])*t;P[i+k]=c+U*y+S*z;Q[i+k]=f*nx+U*ny+S*nz}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true;this.head.set(F[2][0],F[2][1],F[2][2]);this.m.visible=true}
  /* jump over the road at z, from one side to the other */
  leap(W,z,side,v=22){
    const x=W.cx(z),b=W.base(z),g=l=>W.raw(x+l,z),P=[[-46,-20],[-31,-9],[-20,1],[-10,9.2],[0,12.4],[10,9.2],[20,1],[31,-9],[46,-20],[60,-34]].map(([l,h],i)=>[x+l*side,(Math.abs(l)>15?Math.min(g(l*side),b+5):b)+h,z+i*1.7]);
    this.line=new Spline(P);this.side=[0,side];this.s=0;this.v=v;this.z=z;this.sd=side;this.on=true;this.hit=0;this.told=0}
  /* out of the ground behind the car, over it with an open mouth, and down again in front */
  swallow(W,x,z){const P=[[-46,-17],[-27,-6],[-13,.8],[-3,1.9],[6,3.4],[16,2.2],[27,-5],[42,-18],[60,-36]].map(([d,h])=>[x+(W.cx(z+d)-W.cx(z))*.5,W.base(z)+h,z+d]);this.line=new Spline(P);this.side=null;this.v=19;this.z=z;this.on=true;this.hit=0;let i=0;while(this.line.P[i][2]<z)i++;this.meal=this.line.L[i];this.s=this.meal-15}
  /* one step of the jump; sand flies where the body goes through the ground */
  step(dt,W,fx,o){
    if(!this.on)return;this.s+=this.v*dt;this.pose(this.line,this.s,o.time);if(this.s>this.line.len+LEN*.55)return this.hide();this.sand(dt,W,fx,o)}
  /* swims after the car, up and down through the ground; z = tip of its head */
  chase(dt,W,z,fx,o){const P=this.cp??=Array.from({length:44},()=>[0,0,0]);for(let i=0;i<44;i++){const q=z-42+i,k=i/43;P[i][0]=W.cx(q)+2.4*Math.sin(q/19)*(o.home??1)+(o.x??0)*k*k;P[i][1]=W.base(q)-1.9+3.5*Math.sin(q/8.6)+(o.up||0)*k*k;P[i][2]=q}(this.line??=new Spline([[0,0,0],[0,0,1]])).set(P);this.side=null;this.pose(this.line,this.line.len,o.time);if((this.hit&3)===3||Math.random()<dt*.8)this.hit=0;this.sand(dt,W,fx,o)}
  sand(dt,W,fx,o){const F=this.fr;let k=0;for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1],ga=W.h(a[0],a[2]),gb=W.h(b[0],b[2]),ua=a[1]-ga,ub=b[1]-gb;if(ua*ub<=0&&k<2){k++;const t=ua/(ua-ub||1),X=mix(a[0],b[0],t),Z=mix(a[2],b[2],t),Y=mix(ga,gb,t),big=i<5?1:0,up=ua>ub?1:-1;
        /* first touch of the head: a fountain of sand */if(big&&!(this.hit&(up>0?1:2))){this.hit|=up>0?1:2;o.boom?.(X,Y,Z,up);for(let e=0;e<26;e++){const w=Math.random()*6.28,r=1+Math.random()*5;fx.smoke({x:X+Math.cos(w)*1.4,y:Y+.3,z:Z+Math.sin(w)*1.4},{x:Math.cos(w)*r,y:3+Math.random()*9,z:Math.sin(w)*r},{c:o.c,s:.8,ds:2.6,T:2+Math.random(),a:.34,g:4.5,dr:.9,k:1})}fx.drops({x:X,y:Y+.4,z:Z},{x:0,y:7,z:0},40,o.c,9)}
        if(Math.random()<dt*44)fx.smoke({x:X+(Math.random()-.5)*3.4,y:Y+.2,z:Z+(Math.random()-.5)*3.4},{x:(Math.random()-.5)*4,y:1.5+Math.random()*3.5,z:(Math.random()-.5)*4},{c:o.c,s:.7,ds:2.2,T:1.8,a:.26,g:1.2,k:1.5})}}
    /* sand runs off its back */if(Math.random()<dt*50){const f=F[4+(Math.random()*30|0)];if(f[1]>W.h(f[0],f[2])+1)fx.drops({x:f[0],y:f[1]-R0*.8,z:f[2]},{x:0,y:-1,z:0},2,o.c,1.6)}}
  hide(){this.on=false;this.m.visible=false}
}
