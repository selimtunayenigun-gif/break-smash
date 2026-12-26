// Race lines cut out of the streets that already exist, joined with round corners
import {Road} from './road.js';
export function route(land,def){
  if(!def.legs)return land.byId.main;const P=[],K=4,T=5;
  for(const [id,a,b,dir] of def.legs){const r=land.byId[id],N=r.count,i=r.near(...a),k=r.near(...b),d=dir||Math.sign(k-i)||1,n=r.loop?(((k-i)*d)%N+N)%N:Math.abs(k-i);
    for(let j=T;j<=n-T;j+=K){const q=r.I(i+d*j),o=r.o[q];P.push([r.x[q],r.z[q],r.y[q],{...o,w:r.hw[q]*2,str:0,hs:0}])}}
  const R=new Road({id:'r',loop:true,lots:false,pts:P});R.cut=def.legs.map(l=>l[0]);return R;
}
/* streets that leave the race line get closed with barriers */
export function close(world,R){
  const L=world.land;for(const q of L.roads){let was=null;const D=i=>{const k=R.near(q.x[i],q.z[i]);return Math.hypot(R.x[k]-q.x[i],R.z[k]-q.z[i])-R.hw[k]};
    for(let i=0;i<q.count+(q.loop?1:0);i++){const a=q.I(i),d=D(a),st=d>4;if(was!==null&&st!==was){const e=q.I(i+(st?5:-6));if(D(e)>5&&!q.o[a].e&&!q.o[a].gap)for(const l of [-.66,-.22,.22,.66]){const x=q.x[a]+q.rx[a]*l*q.hw[a],z=q.z[a]+q.rz[a]*l*q.hw[a],o=world.put('p_bariyer',x,null,z,Math.atan2(q.tx[a],q.tz[a]));world.breaks.push({o,x,z,r:o.k.r*.6,alive:true,big:true})}}was=st}}
}
