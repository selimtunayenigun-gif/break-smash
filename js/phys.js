// Rigid bodies for wrecks and loose parts: a box whose corners touch the ground
import {T,clamp} from './gfx.js';
const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),r=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3(),imp=new T.Vector3(),iq=new T.Quaternion();
export class Body{
  constructor(half,m,o={}){this.p=new T.Vector3();this.q=new T.Quaternion();this.v=new T.Vector3();this.w=new T.Vector3();this.h=half.clone();this.m=m;const x=half.x*2,y=half.y*2,z=half.z*2;this.I=new T.Vector3(m*(y*y+z*z)/12,m*(x*x+z*z)/12,m*(x*x+y*y)/12).addScalar(m*.02);this.e=o.e??.22;this.mu=o.mu??.62;this.sleep=0;this.obj=null;/* sheet metal does not stay on its edge */const a=[half.x,half.y,half.z],i=a.indexOf(Math.min(...a)),s=a.slice().sort((p,q)=>p-q);this.thin=s[0]<s[1]*.55?new T.Vector3(+(i===0),+(i===1),+(i===2)):null;this.life=0;this.hitV=0;this.air=0;this.float=o.float||0}
  /* angular change from an impulse j at arm r */
  spin(r,j){v.crossVectors(r,j).applyQuaternion(iq.copy(this.q).invert());v.set(v.x/this.I.x,v.y/this.I.y,v.z/this.I.z).applyQuaternion(this.q);this.w.add(v)}
  push(at,j){this.v.addScaledVector(j,1/this.m);r.subVectors(at,this.p);this.spin(r,j);this.sleep=0}
  step(dt,W){
    this.life+=dt;this.hitV=0;if(this.sleep>.8)return;this.v.y-=16*dt;this.p.addScaledVector(this.v,dt);const a=this.w.length();if(a>14)this.w.multiplyScalar(14/a);if(a>1e-4){q.setFromAxisAngle(v.copy(this.w).multiplyScalar(1/a),Math.min(a,14)*dt);this.q.premultiply(q).normalize()}
    this.v.multiplyScalar(1-.04*dt);this.w.multiplyScalar(1-.35*dt);let c=0;const R=Math.max(this.h.x,this.h.y,this.h.z);
    if(W.water!==undefined&&W.water!==null){const d=W.water-this.p.y+this.h.y*.3;if(d>0){this.v.multiplyScalar(1-Math.min(.9,1.9*dt));this.w.multiplyScalar(1-1.6*dt);if(this.float)this.v.y+=Math.min(1,d*3)*16*dt*(1+this.float)}}
    if(this.p.y-R*1.8>W.h(this.p.x,this.p.z)){this.air+=dt;return}
    for(let i=0;i<8;i++){
      r.set(i&1?this.h.x:-this.h.x,i&2?this.h.y:-this.h.y,i&4?this.h.z:-this.h.z).applyQuaternion(this.q);const x=this.p.x+r.x,z=this.p.z+r.z,g=W.h(x,z),pen=g-(this.p.y+r.y);if(pen<=0)continue;c++;
      const e=.6;n.set(W.h(x-e,z)-W.h(x+e,z),2*e,W.h(x,z-e)-W.h(x,z+e)).normalize();w.crossVectors(this.w,r).add(this.v);const vn=w.dot(n);
      this.p.addScaledVector(n,Math.min(pen,.3)*.28);
      if(vn<0){v.crossVectors(r,n).applyQuaternion(iq.copy(this.q).invert());const k=1/this.m+v.x*v.x/this.I.x+v.y*v.y/this.I.y+v.z*v.z/this.I.z,jn=-(1+(vn<-2?this.e:0))*vn/k*.62;this.hitV=Math.max(this.hitV,-vn);
        t.copy(w).addScaledVector(n,-vn);const vt=t.length();imp.copy(n).multiplyScalar(jn);if(vt>.01){const jt=Math.min(this.mu*jn,vt/k*.5);imp.addScaledVector(t,-jt/vt)}this.v.addScaledVector(imp,1/this.m);this.spin(r.clone(),imp)}
    }
    if(c&&this.thin&&this.v.lengthSq()<9){v.copy(this.thin).applyQuaternion(this.q);if(Math.abs(v.y)<.93){this.sleep=0;const s=v.y<0?-1:1;w.set(v.z*-s,0,v.x*s);if(w.lengthSq()<.01)w.set(1,0,0);this.w.addScaledVector(w.normalize(),9*dt)}}
    if(c){this.air=0;if(c>2&&this.v.lengthSq()<.12&&this.w.lengthSq()<.12)this.sleep+=dt;else this.sleep=0;this.v.multiplyScalar(1-.5*dt)}
  }
  sync(){if(this.obj){this.obj.position.copy(this.p);this.obj.quaternion.copy(this.q)}}
}
/* two upright boxes seen from above: returns contact point, normal from b to a, depth.
   rx, rz: speed of a against b. With it the side that was touched LAST decides, not the shallow one: at 40 m/s a car is half a metre
   inside the other one within a single picture, and a crash with the corner must not count as a brush along the door.
   dt: length of this picture, what has been inside for longer was not touched just now. side: depth across, sx sz: the way out across */
export function overlap(a,b,rx,rz,dt=.05){
  const ax=[Math.cos(a.yaw),-Math.sin(a.yaw)],az=[Math.sin(a.yaw),Math.cos(a.yaw)],bx=[Math.cos(b.yaw),-Math.sin(b.yaw)],bz=[Math.sin(b.yaw),Math.cos(b.yaw)],dx=a.x-b.x,dz=a.z-b.z;let best=1e9,N=null,bt=Math.min(.08,dt*1.6+.006),F=null;const L=rx===undefined?null:[];
  for(const X of [ax,az,bx,bz]){const d=dx*X[0]+dz*X[1],ra=a.hw*Math.abs(ax[0]*X[0]+ax[1]*X[1])+a.hl*Math.abs(az[0]*X[0]+az[1]*X[1]),rb=b.hw*Math.abs(bx[0]*X[0]+bx[1]*X[1])+b.hl*Math.abs(bz[0]*X[0]+bz[1]*X[1]),o=ra+rb-Math.abs(d);if(o<=0)return null;const s=d<0?-1:1;if(L){const c=-(rx*X[0]+rz*X[1])*s,t=c>1?o/c:9;L.push([X[0]*s,X[1]*s,o]);if(t<bt){bt=t;F=L[L.length-1]}}if(o<best){best=o;N=[X[0]*s,X[1]*s]}}
  let side=9,sx=0,sz=0;if(F){N=F;best=F[2]}if(L)for(const l of L)if(Math.abs(l[0]*N[0]+l[1]*N[1])<.6&&l[2]<side){side=l[2];sx=l[0];sz=l[1]}
  let cx=0,cz=0,k=0;const add=(P,Px,Pz,hw,hl,Q,Qx,Qz,qw,ql)=>{for(const i of [1,-1])for(const j of [1,0,-1]){const x=P.x+Px[0]*hw*i+Pz[0]*hl*j,z=P.z+Px[1]*hw*i+Pz[1]*hl*j,u=x-Q.x,v=z-Q.z;if(Math.abs(u*Qx[0]+v*Qx[1])<qw+.05&&Math.abs(u*Qz[0]+v*Qz[1])<ql+.05){cx+=x;cz+=z;k++}}for(const j of [1,-1]){const x=P.x+Pz[0]*hl*j,z=P.z+Pz[1]*hl*j,u=x-Q.x,v=z-Q.z;if(Math.abs(u*Qx[0]+v*Qx[1])<qw+.05&&Math.abs(u*Qz[0]+v*Qz[1])<ql+.05){cx+=x;cz+=z;k++}}};
  add(a,ax,az,a.hw,a.hl,b,bx,bz,b.hw,b.hl);add(b,bx,bz,b.hw,b.hl,a,ax,az,a.hw,a.hl);
  if(k){cx/=k;cz/=k}else{cx=a.x-N[0]*a.hw;cz=a.z-N[1]*a.hw}
  return {x:cx,z:cz,nx:N[0],nz:N[1],d:best,side,sx,sz};
}
