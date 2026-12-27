// Everybody else's cars: the same panels, glass, wheels and engine as the player's car, light versions far away
import {T,carMat,freeMat,dressPaint,clamp} from './gfx.js';
import {Car,Shell} from './car.js';
/* far away one light shell; close by, or as soon as it is touched, the full car */
export class Traffic{
  constructor(d,paint,o={}){
    this.d=d;this.o=o;this.paint=paint;this.root=new T.Group();this.mat=carMat({paint,coat:!!o.coat,rust:o.rust||0});this.u=this.mat.userData.u;if(o.look){dressPaint(this.u,o.look,paint,0,d.M);this.u.uTyI.value=d.inner||.7}this.low=null;this.far=new T.Mesh(d.far,this.mat);this.far.castShadow=true;this.root.add(this.far);const M=d.M;this.half=new T.Vector3(M.W,M.H/2,(M.L[1]-M.L[0])/2);this.mid=M.H/2;this.full=null;this.gone=0;
  }
  near(){if(this.full)return;if(!this.low){this.low=new Shell(this.d.flat,this.mat);this.root.add(this.low.mesh)}this.low.mesh.visible=true;this.far.visible=false}
  /* d metres from the eye: the lightest version that looks the same from there */
  view(d,q){if(this.full)this.full.view(d,[9,15,26][q],[16,28,50][q]);else if(this.low&&!this.low.own&&d>[36,52,66][q]&&!this.far.visible){this.low.mesh.visible=false;this.far.visible=true}}
  /* something very heavy stands on it: x,z in the car's space */
  press(x,z,k=1){
    this.near();const c=this.full,y=this.half.y*2,h=new T.Vector3(x,y*.92,z),d=new T.Vector3(0,-1,0),sd=Math.random()*50,s=.30*k,list=c?c.shells():[this.low];for(const q of list){q.hit(h,d,s,1.05,.72,null,sd);q.scrape(h,.7,.35)}if(this.ls)this.ls.mesh.visible=false;
    if(c){c.engine.hit(h,d,s*.5,.9,.25,null,sd);for(const w of c.wins)if(w.on&&Math.abs(w.c.z-z)<1.5){w.on=false;w.s.show(false);c.onGlass?.(w)}for(const w of c.wheels)if(Math.hypot(w.x-x,w.z-z)<1.3){w.cam=.32*w.s;c.burst(w)}for(const p of c.panels)if(p.st===0&&p.c.distanceTo(h)<1.4&&Math.random()<.35){c.loosen(p);p.hp=-20}c.flush()}else this.low.flush()}
  upgrade(){
    if(this.full)return;const c=this.full=new Car(this.d,{paint:this.paint,rust:this.o.rust||0,armor:(this.o.armor||1)*(this.d.c.arm>1.45?1.15:.8),lean:this.o.lean!==false,look:this.o.look});
    for(const k in this.u)if(c.u[k]){const v=this.u[k].value;/* never share a vector: materials are used again by other cars */if(v?.copy)c.u[k].value.copy(v);else c.u[k].value=v}this.u=c.u;
    if(this.d.load){this.ls=new Shell(this.d.load,c.mat,{noShadow:true});c.body.add(this.ls.mesh)}
    c.onPart=p=>this.onPart?.(p,c);c.onWheel=w=>this.onWheel?.(w,c);c.onGlass=w=>this.onGlass?.(w,c);
    this.far.visible=false;if(this.low)this.low.mesh.visible=false;this.root.add(c.root);c.root.updateMatrixWorld(true);
  }
  spill(){if(this.ls)this.ls.mesh.visible=false}
  smash(h,d,v,k=1,w=1){this.upgrade();const L=this.d.M.L,b=this.half;h.x=clamp(h.x,-b.x,b.x);h.y=clamp(h.y,.3,Math.min(2.6,b.y*2-.1));h.z=clamp(h.z,L[0],L[1]);return this.full.smash(h,d,v,k,w)}
  wear(h,r,a,c,max){this.upgrade();this.full.wear(h,r,a,c,max)}
  live(dt,steer,v,bump,time){const c=this.full;if(!c)return;c.pose(steer,v,dt);c.flap(dt,v,bump,time)}
  flush(){this.full?.flush()}
  dispose(){this.low?.dispose();freeMat(this.mat);this.ls?.dispose();this.full?.dispose()}
}
