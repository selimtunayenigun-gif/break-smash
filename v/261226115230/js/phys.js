// How a car moves: arcade tyres, real hills, long guided jumps, knocks and takedowns
import {clamp,lerp,sstep} from './road.js';
import {CARS} from './cars.js';
import {ride,fit} from './ride.js';
const GR=25,g0={},h0={};
export class Car{
  constructor(id,cfg,meta){this.id=id;this.cfg=cfg;this.meta=meta;this.S=stats(id,cfg);this.L=meta.L[1]-meta.L[0];this.W=meta.W*2;
    Object.assign(this,{x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,yr:0,pitch:0,roll:0,size:1,sizeT:1,growT:0,shrinkT:0,slowT:0,shieldT:0,boost:0,nitro:35,nOn:false,air:false,airT:0,spinR:0,spinP:0,flipR:0,flipP:0,drift:false,slip:0,driftT:0,hp:100,dead:0,ghost:0,steer:0,gas:0,brake:0,ri:0,lap:0,prog:0,wp:0,susp:[0,0,0,0],lean:0,dive:0,hv:0,hvv:0,kind:0,spd:0,ev:[],mul:1,jump:null,gy:0,flips:0,vyG:0,skid:0,hold:0,tricks:0,on:null})}
  place(land,road,s,lat){const p=road.at(s);this.x=p.x+p.rx*lat;this.z=p.z+p.rz*lat;this.y=p.o.e?p.y:land.h(this.x,this.z);this.yaw=Math.atan2(p.tx,p.tz);this.vx=this.vy=this.vz=this.yr=0;this.air=false;this.jump=null;this.roll=this.pitch=this.flipR=this.flipP=0;this.ri=road.near(this.x,this.z);this.drift=false;this.dead=0;this.hp=100;this.wp=0;this.vyG=0;this.gy=this.y;this.nx=0;this.nz=0;this.vyS=0;this.spinR=this.spinP=this.airT=this.hitT=this.wallT=this.slowT=0;this.dive=this.lean=this.hv=this.hvv=0;if(this.T)Object.assign(this,{del:0,beta:0,hbT:0,dd:0,wb:false,lt:0,sq:0,spin:0,skid:0,cz:1,ax:0,ay:0,diveV:0,leanV:0,pv:0,pp:0,pr:0,pRate:0,rRate:0,gear:0,shT:0,shC:0,aF:0,aR:0,thr:0,brk:0})}
  step(dt,W){
    const land=W.land,S=this.S;this.ev.length=0;for(const k of ['growT','shrinkT','slowT','shieldT','ghost','hold'])if(this[k]>0)this[k]=Math.max(0,this[k]-dt);
    const want=this.growT>0?1.45:this.shrinkT>0?.6:1;this.size+=(want-this.size)*(1-Math.exp(-dt*6));
    if(this.dead>0){this.dead-=dt;this.vx*=1-dt*1.2;this.vz*=1-dt*1.2;this.x+=this.vx*dt;this.z+=this.vz*dt;this.vy-=GR*dt;this.y+=this.vy*dt;const q=land.ground(this.x,this.z,this.y+1,g0);if(this.y<q){this.y=q;this.vy=Math.abs(this.vy)>4?-this.vy*.35:0}this.flipR+=this.spinR*dt;this.flipP+=this.spinP*dt;this.spinR*=1-dt*.9;this.spinP*=1-dt*.9;return}
    const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);let vf=this.vx*sn+this.vz*cs,vs=-this.vx*cs+this.vz*sn;const slowK=this.slowT>0?.72:1,off=(this.kind===2||this.kind===3)?(this.id==='dag'?.96:.70):this.kind===1||this.kind===4?.94:1;
    if(!this.air){
      if(this.sim&&!this.ai)ride(this,dt,W.wet||1);else{
      const nit=this.nOn&&this.nitro>0&&this.hold<=0;if(nit)this.nitro=Math.max(0,this.nitro-dt*S.burn);this.nit=nit;if(this.boost>0)this.boost-=dt;
      const bst=nit||this.boost>0,Vm=S.v*this.mul*slowK*off*(bst?1.22:1)*(this.shrinkT>0?1.03:1)*(this.growT>0?.97:1),A=S.a*(bst?1.6:1)*(this.shrinkT>0?1.1:1);
      let a=0;if(this.hold<=0){if(this.gas)a+=A*this.gas*(vf<Vm?1-Math.pow(Math.max(0,vf)/Vm,2.2):0);if(vf>Vm)a-=(vf-Vm)*1.6+1;if(this.brake){if(vf>1&&!this.drift)a-=26;else if(vf>1)a-=5;else if(!this.gas)a=vf>-9?-9:0}if(!this.gas&&!this.brake)a-=clamp(vf,-1,1)*2.6+vf*.05;}else{a=-vf*8}
      a-=GR*this.vyG*.42;   // hills
      // steering
      const st=this.steer,av=Math.abs(vf),lat=27*S.g*(off<.8?.75:1)*(this.shrinkT>0?1.15:1);let w=Math.min(av/6.2,lat/Math.max(av,1))*Math.sign(vf||1);
      if(!this.drift&&this.brake&&this.gas+av>.5&&Math.abs(st)>.28&&av>13){this.drift=true;this.driftT=0;this.dd=Math.sign(st);this.ev.push('drift')}
      if(this.drift){this.driftT+=dt;const ang=Math.atan2(vs,Math.max(4,vf));   // + when sliding to the right
        const tgt=-(this.dd*(.36+.30*S.d)+st*.34);w=clamp(st*1.0+this.dd*.32,-1.6,1.6)*Math.min(1.9,lat*1.05/Math.max(av,9));this.yr=lerp(this.yr,w-(ang-tgt)*-2.6*1,1-Math.exp(-dt*9));
        if(av<9||(st*this.dd<.10&&this.driftT>.35)||(Math.abs(st)<.10&&this.driftT>.25)){this.drift=false;this.ev.push('driftEnd')}
      }else this.yr=lerp(this.yr,st*w,1-Math.exp(-dt*(av>5?11:14)));
      this.yaw-=this.yr*dt;
      const grip=this.drift?lerp(3.4,2.1,S.d):10*S.g*(off<.8?.55:1);const v0=Math.hypot(vf,vs);vs*=Math.exp(-grip*dt);vf+=a*dt;if(this.drift||Math.abs(vs)>1){const k=Math.sqrt(Math.max(0,v0*v0-vs*vs));vf=lerp(vf,Math.sign(vf||1)*Math.max(Math.abs(vf),k*.995),this.drift?.55:.35)}   // sliding keeps most of the speed
      this.slip=vs;const s2=Math.sin(this.yaw),c2=Math.cos(this.yaw);this.vx=vf*s2-vs*c2;this.vz=vf*c2+vs*s2;
      if(this.drift&&av>12){this.nitro=Math.min(100,this.nitro+dt*(9+Math.abs(vs)*1.1));this.skid=1}else this.skid=(this.brake&&av>8)||Math.abs(vs)>4?.6:0;
      }
    }else{   // in the air: tilt to roll, lean back or forward to flip
      this.airT+=dt;this.skid=0;const j=this.jump,G=j?j.g:GR;this.vy-=G*dt;this.yaw-=this.steer*.22*dt;
      if(this.sim&&!this.ai){this.rpm=lerp(this.rpm,this.gas?1:.3,1-Math.exp(-dt*5));this.sq=0;this.spin=0}if(j){j.t+=dt;const lx=j.rx,lz=j.rz,st=this.steer*7*dt;j.off=clamp(j.off+st,-j.hw,j.hw);const T=Math.max(.08,j.T-j.t),tx=j.x+lx*j.off,tz=j.z+lz*j.off;if(j.t<j.T){this.vx=lerp(this.vx,(tx-this.x)/T,1-Math.exp(-dt*5));this.vz=lerp(this.vz,(tz-this.z)/T,1-Math.exp(-dt*5));const w=Math.atan2(j.tx,j.tz);let d=w-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*2.2)}}
      const left=this.landIn(land,G),can=(this.airT>.16&&left>.42);const rT=can&&Math.abs(this.steer)>.42?this.steer*6.2:null,pT=can&&Math.abs(this.pin||0)>.55?-this.pin*5.6:null;
      const lev=(a,v,t)=>{const n=Math.round(a/(2*Math.PI)+clamp(v*.05,-.35,.35))*2*Math.PI;const need=(n-a)/Math.max(.12,Math.min(t,.5))*1.5;return need};
      this.spinR=lerp(this.spinR,rT??lev(this.flipR,this.spinR,left),1-Math.exp(-dt*(rT!==null?7:14)));this.spinP=lerp(this.spinP,pT??lev(this.flipP,this.spinP,left),1-Math.exp(-dt*(pT!==null?6:14)));this.flipR+=this.spinR*dt;this.flipP+=this.spinP*dt;
      const f=Math.floor(Math.abs(this.flipR)/(2*Math.PI)+.12)+Math.floor(Math.abs(this.flipP)/(2*Math.PI)+.12);if(f>this.flips){this.flips=f;this.nitro=Math.min(100,this.nitro+22);this.ev.push('trick')}
    }
    // move, then find what is under the wheels
    const ox=this.x,oz=this.z,wasG=this.gy;this.x+=this.vx*dt;this.z+=this.vz*dt;
    const g=land.ground(this.x,this.z,this.y,g0);this.kind=g0.kind;const dk=g0.deck;this.on=dk;
    if(!this.air){
      const drop=this.y-g,sp=Math.hypot(this.vx,this.vz),rise=(g-wasG)/Math.max(dt,1e-4),jz=this.jumpAt(W);
      const fall=this.vyS-GR*dt*.9;   // the road drops away faster than gravity can follow: take off
      if(jz){this.takeoff(jz,W,sp)}
      else if(drop>.5||(sp>16&&rise<fall-3.4&&this.vyS>1.2)){this.air=true;this.airT=0;this.vy=clamp(this.vyS,-3,16);this.flips=0;this.y+=this.vy*dt;this.ev.push('air')}
      else{if(g-this.y>1.1){this.x=ox;this.z=oz;this.vx*=-.2;this.vz*=-.2}else{this.vyS=lerp(this.vyS??0,clamp(rise,-18,18),1-Math.exp(-dt*30));this.y=g}}
      if(!this.air){const e=.9*this.size,fx=Math.sin(this.yaw),fz=Math.cos(this.yaw),a=land.ground(this.x+fx*e*1.2,this.z+fz*e*1.2,this.y,h0),b=land.ground(this.x-fx*e*1.2,this.z-fz*e*1.2,this.y,h0),c=land.ground(this.x-fz*e*.8,this.z+fx*e*.8,this.y,h0),d=land.ground(this.x+fz*e*.8,this.z-fx*e*.8,this.y,h0),p=clamp((a-b)/(e*2.4),-.8,.8),r=clamp((d-c)/(e*1.6),-.5,.5);this.vyG=p;this.pitch=lerp(this.pitch,-Math.atan(p),1-Math.exp(-dt*22));this.roll=lerp(this.roll,Math.atan(r),1-Math.exp(-dt*22))}
      this.gy=g;
    }else{
      this.y+=this.vy*dt;this.pitch=lerp(this.pitch,clamp(-Math.atan2(this.vy,Math.max(10,Math.hypot(this.vx,this.vz)))*.8,-.6,.6),1-Math.exp(-dt*2.2));this.roll*=1-dt*2;
      if(this.y<=g&&this.vy<=0||this.y<g-.2){const hit=-this.vy;this.y=g;this.air=false;this.vyS=0;this.gy=g;this.jump=null;this.flipR=this.flipP=this.spinR=this.spinP=0;this.hvv-=clamp(hit*(this.sim?.16:.10),0,3.2);if(this.sim){this.pv=0;this.pp=this.pitch;this.pr=this.roll;this.diveV=(this.diveV||0)+clamp(hit*.03,0,.6)}this.vy=0;this.ev.push('land');this.landV=hit;const tr=this.flips;if(tr){this.tricks+=tr;this.boost=Math.max(this.boost,.7+tr*.35)}}
    }
    if(W.water!==undefined&&this.y<W.water-.9){this.ev.push('splash');return}
    this.solids(land,dt);
    const n=Math.hypot(this.vx,this.vz);this.spd=n;
    // springs of the body
    const acc=(n-(this.pn??n))/Math.max(dt,1e-3);this.pn=n;if(this.sim&&!this.ai&&!this.air)return;this.dive=lerp(this.dive,clamp(-acc*.0042,-.06,.07),1-Math.exp(-dt*8));this.lean=lerp(this.lean,clamp(this.yr*n*.0036,-.13,.13),1-Math.exp(-dt*7));this.hvv+=(-this.hv*190-this.hvv*15)*dt;this.hv=clamp(this.hv+this.hvv*dt,-.12,.16);
  }
  landIn(land,G){const j=this.jump;if(j&&j.t<j.T)return j.T-j.t;const h=Math.max(0,this.y-land.ground(this.x+this.vx*.3,this.z+this.vz*.3,this.y,h0));return (this.vy+Math.sqrt(Math.max(0,this.vy*this.vy+2*G*h)))/G}
  jumpAt(W){for(const j of W.jumps){const dx=this.x-j.x0,dz=this.z-j.z0,al=dx*j.tx0+dz*j.tz0,la=dx*j.rx0+dz*j.rz0;if(al>-1.2&&al<7&&Math.abs(la)<j.hw0+.6&&Math.abs(this.y-j.y0)<4&&this.vx*j.tx0+this.vz*j.tz0>9)return j}return null}
  takeoff(j,W,sp){const extra=clamp((sp-34)*.9,-6,22),q=j.road.at(j.s1+extra),D=Math.hypot(q.x-this.x,q.z-this.z),v=clamp(sp,34,62)*(j.k||1),T=D/v,vy=Math.max(6,v*(j.up||.30)),yl=W.land.ground(q.x,q.z,q.y+1,h0),G=2*(vy*T-(yl-this.y))/(T*T),la=(this.x-j.x0)*j.rx0+(this.z-j.z0)*j.rz0;
    this.jump={g:Math.max(4,G),T,t:0,x:q.x,z:q.z,tx:q.tx,tz:q.tz,rx:q.rx,rz:q.rz,off:clamp(la*.6,-q.hw+2,q.hw-2),hw:q.hw-1.8,big:j};this.air=true;this.airT=0;this.vy=vy;this.flips=0;this.drift=false;this.ev.push('jump')}
  solids(land,dt){
    const r=this.W*.5*this.size,off=(this.L*.5-this.W*.45)*this.size,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);
    // rails of raised roads
    const dk=this.on;if(dk&&dk.r&&!this.air){const R=dk.r,i=dk.i,rr=R.o[i].r??3,la=(this.x-R.x[i])*R.rx[i]+(this.z-R.z[i])*R.rz[i],lim=R.hw[i]-r*.9;if(Math.abs(la)>lim&&(rr&(la<0?1:2))){const s=Math.sign(la),d=Math.abs(la)-lim;this.bump(-s*R.rx[i],-s*R.rz[i],d,null)}}
    for(const k of [1,-1]){const x=this.x+sn*off*k,z=this.z+cs*off*k;if(land.hit(x,z,this.y+.3,r,h0)){if(h0.o.soft&&this.size>1.4)continue;this.bump(h0.nx,h0.nz,h0.d,h0.o,k)}}
    const S=land.S-1.5;if(Math.abs(this.x)>S||Math.abs(this.z)>S){const nx=this.x>S?-1:this.x<-S?1:0,nz=this.z>S?-1:this.z<-S?1:0;this.bump(nx,nz,.0,null);this.x=clamp(this.x,-S,S);this.z=clamp(this.z,-S,S)}
  }
  bump(nx,nz,d,o,end=0){
    this.x+=nx*d;this.z+=nz*d;if(end>=0){this.wallT=.2;this.wnx=nx;this.wnz=nz}const v=this.vx*nx+this.vz*nz;if(v>=0)return;const hit=-v;if(hit>1.5){if(hit>4&&this.drift){this.drift=false;this.ev.push('driftEnd')}if(!this.drift)this.hitT=Math.max(this.hitT||0,.28+Math.min(.30,hit*.02))}this.vx-=nx*v*1.22;this.vz-=nz*v*1.22;const k=clamp(1-hit*.010,.82,1);this.vx*=k;this.vz*=k;
    if(end){const tx=Math.abs(nz),h=Math.sin(this.yaw)*nx+Math.cos(this.yaw)*nz;const cr=Math.sin(this.yaw)*nz-Math.cos(this.yaw)*nx;if(h*end<0)this.yaw+=clamp(cr*-end*hit*.004,-.05,.05)*(end>0?1:-1)*-1}   // nose is led along the wall
    if(hit>3){this.ev.push('bump');this.hitV=hit;this.hx=this.x-nx*this.W*.5;this.hz=this.z-nz*this.W*.5;if(hit>9&&this.shieldT<=0&&this.growT<=0)this.hp-=(hit-7)*(1.9-.35*(this.cfg.cg||0)*.5)/this.S.h}
  }
  wreck(by){if(this.dead>0||this.ghost>0||this.shieldT>0||this.growT>0)return false;this.dead=2.3;this.spinR=(Math.random()-.5)*9;this.spinP=(Math.random()-.5)*5;this.vy=7+Math.random()*4;this.by=by;this.drift=false;this.ev.push('wreck');return true}
}
export function stats(id,cfg){const c=CARS[id],e=cfg.eng||0,t=cfg.tyr||0,n=cfg.nit||0,a=cfg.arm||0,sp=cfg.sp||0;return {v:c.v*(1+.035*e+(cfg.ex?.006*cfg.ex:0)),a:c.a*(1+.075*e+.012*(cfg.ex||0)),g:c.g*(1+.045*t+.014*sp+(cfg.fd?.03:0)),d:c.d,m:c.m*(1+.10*(cfg.cg||0)),h:c.h*(1+.22*a+.12*(cfg.cg||0)),burn:21/(1+.16*n),ram:1+.38*(cfg.cg||0)}}
/* car against car: two circles each */
export function clash(a,b,out){
  if(a.dead>0||b.dead>0||a.ghost>0||b.ghost>0)return 0;const dx=b.x-a.x,dz=b.z-a.z,R=(a.L*a.size+b.L*b.size)*.6;if(dx*dx+dz*dz>R*R||Math.abs(a.y-b.y)>1.6*Math.max(a.size,b.size))return 0;
  let bd=0,nx,nz,px,pz;const c=q=>{const o=(q.L*.5-q.W*.45)*q.size,s=Math.sin(q.yaw),k=Math.cos(q.yaw);return [[q.x+s*o,q.z+k*o],[q.x-s*o,q.z-k*o],[q.x,q.z]]},A=c(a),B=c(b),rr=(a.W*a.size+b.W*b.size)*.5;
  for(const p of A)for(const q of B){const ex=q[0]-p[0],ez=q[1]-p[1],d=Math.hypot(ex,ez)||.01;if(rr-d>bd){bd=rr-d;nx=ex/d;nz=ez/d;px=(p[0]+q[0])/2;pz=(p[1]+q[1])/2}}
  if(!bd)return 0;const ma=a.S.m*a.size**3,mb=b.S.m*b.size**3,ta=mb/(ma+mb),tb=1-ta;a.x-=nx*bd*ta;a.z-=nz*bd*ta;b.x+=nx*bd*tb;b.z+=nz*bd*tb;
  const rv=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(rv<=0)return 0;const j=rv*1.35,ka=b.S.ram,kb=a.S.ram;a.vx-=nx*j*ta*ka;a.vz-=nz*j*ta*ka;b.vx+=nx*j*tb*kb;b.vz+=nz*j*tb*kb;
  out.x=px;out.z=pz;out.y=(a.y+b.y)/2+.6;out.v=rv;const fa=a.vx*nx+a.vz*nz,sa=Math.sin(b.yaw)*nz-Math.cos(b.yaw)*nx;b.yr+=clamp(sa*rv*.05*kb,-1.2,1.2);
  for(const q of [a,b])if(rv>2.5&&!q.drift)q.hitT=Math.max(q.hitT||0,.22+Math.min(.28,rv*.02));
  // who hurts whom: speed into the other, protection kit, size
  const pa=Math.max(0,a.vx*nx+a.vz*nz+j*ta*ka),pb=Math.max(0,-(b.vx*nx+b.vz*nz)+j*tb*kb);const da=rv*(pa/(pa+pb+.1))*a.S.ram*(a.size>1.3?1.7:1)*(a.nit?1.35:1),db=rv*(pb/(pa+pb+.1))*b.S.ram*(b.size>1.3?1.7:1)*(b.nit?1.35:1);
  if(b.shieldT<=0)b.hp-=Math.max(0,da-3)*3.4/b.S.h;if(a.shieldT<=0)a.hp-=Math.max(0,db-3)*3.4/a.S.h;return rv;
}
