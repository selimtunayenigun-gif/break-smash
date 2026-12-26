// Puts one city together: land, kit pieces, light, life
import {T,Pool,loadModel,worldMaterial,makeStudio,U,litByCity,cityMap,farShadow} from './gfx.js';
import {Land,rng,clamp,lerp,sstep} from './road.js';
const CLOTH=['#c23b32','#2f6f8f','#e6a22c','#3b7d4c','#8c3b62','#f0e6d2','#2b3350','#d9764a','#7d9fb8','#5a4a42','#c98fa6','#4d5a3a'].map(h=>{const c=new T.Color(h);return [c.r,c.g,c.b]});
const STAFF={p_simit:[['s_simit',-.9,.2,0]],p_cay:[['o_masa',-.441,.606,5.34],['o_masa',.75,0,3.14],['s_cayci',-.2,1.45,.4]],p_tezgah:[['i_kemal',-1.0,.1,0],['i_ayse',1.3,-.2,3.1]],p_taco:[['s_simit',-1.0,.1,0],['i_hasir',1.5,.3,3.1]],p_sosis:[['s_simit',-.9,.1,0]],p_ramen:[['i_ofis',1.0,.3,3.1]]};
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};
export class World{
  constructor(city,kit,street,renderer,folk){
    this.city=city;this.scene=new T.Scene();this.land=new Land(city);this.scene.add(this.land.build(city.look));
    this.mat=litByCity(worldMaterial(city.paint),false);this.pool=new Pool(kit,this.mat);this.street=new Pool(street,this.mat);this.folk=new Pool(folk,litByCity(worldMaterial(city.paint,true),false));this.folk.folk=true;this.scene.add(this.pool.group,this.street.group,this.folk.group);
    this.studio=makeStudio(this.scene,renderer,city.light);this.r=rng(city.id.length*977+7);this.ships=[];this.gulls=[];this.walk=[];this.spin=[];this.used=[];this.breaks=[];this.bx=[];this.trees=[];
    this.tw=(city.tint.wall||['#fff']).map(col);this.tf=(city.tint.fabric||['#c33']).map(col);
    city.build(this);this.fill();
    this.lamps=this.breaks.filter(b=>b.o.k.name==='p_lamba').map(b=>[b.x,b.o.y+4.9,b.z]);const things=this.breaks.map(b=>[b.x,b.z,Math.min(1.6,b.r)]).concat(this.trees||[]);cityMap(this.lamps.map(l=>[l[0],l[2]]),this.bx,things,this.land.S,(x,z)=>this.land.h(x,z));
    this.pool.all();this.street.all();farShadow(renderer,this.scene,city.light.sun,this.land.S);this.sun={d:new T.Vector3(...city.light.sun).normalize(),c:new T.Color(city.light.sunCol),k:city.light.air??.5};
  }
  pick(a){return a[this.r()*a.length|0]}
  p(t){return this.pool.has(t)?this.pool:this.folk.has(t)?this.folk:this.street}
  put(t,x,y,z,ry=0,sc=1,a,b){if(this.folk.has(t)){a||=this.pick(CLOTH);b||=this.pick(CLOTH)}return this.p(t).add(t,x,y??this.land.h(x,z),z,ry,sc,a||this.pick(this.tw),b||this.pick(this.tf))}
  mark(t,x,z,ry=0,sc=1,r=0,y=null,box=null){const o=this.put(t,x,y,z,ry,sc,[1,1,1]);if(r){this.used.push([x,z,r+2]);if(box)this.land.wall(x,z,box[0],box[1],ry);else this.land.wall(x,z,r*.72,r*.72,ry);this.bx.push([x,z,...(box||[r*.72,r*.72]),ry])}return o}
  free(x,z,r,road=1){if(Math.abs(x)>this.land.S-r-1||Math.abs(z)>this.land.S-r-1)return false;for(const u of this.used)if((u[0]-x)**2+(u[1]-z)**2<(u[2]+r)**2)return false;
    if(this.land.road(x,z)<r*.75*road+2.4)return false;
    for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){if(this.city.water!==undefined&&this.land.h(x+a,z+b)<this.city.water+.55)return false;for(const o of this.land.deck.get(x+a,z+b)){const q=o.r,i=o.i;if(Math.hypot(q.x[i]-x,q.z[i]-z)<q.hw[i]+r+2)return false}}return true}
  lot(L,x,z,ry,sc=1){   // a building whose back stands at depth d behind the street line
    const [t,w,d]=L,c=Math.cos(ry),s=Math.sin(ry);let y=1e9;for(const [a,b] of [[-w/2,0],[w/2,0],[-w/2,-d],[w/2,-d]])y=Math.min(y,this.land.h(x+a*c*sc+b*s*sc,z-a*s*sc+b*c*sc));
    const cx=x-s*d/2*sc,cz=z-c*d/2*sc;this.put(t,x,y-.02,z,ry,sc);this.land.wall(cx,cz,w/2*sc,d/2*sc,ry,y-2,y+30);this.bx.push([cx,cz,w/2*sc,d/2*sc,ry]);this.used.push([cx,cz,Math.min(w,d)*.5*sc]);
  }
  fill(){
    const C=this.city,land=this.land,r=this.r,tot=C.lots.reduce((a,l)=>a+l[3],0),pick=()=>{let k=r()*tot;for(const l of C.lots)if((k-=l[3])<=0)return l;return C.lots[0]};
    const boxes=[];const clash=(cx,cz,w,d,a)=>{for(const b of boxes){const R=(Math.hypot(w,d)+Math.hypot(b[2],b[3]))/2;const dx=b[0]-cx,dz=b[1]-cz;if(dx*dx+dz*dz>R*R)continue;if(sat(cx,cz,w,d,a,...b))return true}return false};
    // first row: shoulder to shoulder along every street
    for(const q of land.roads){if(!q.lots)continue;for(const side of [1,-1]){let s=3;while(s<q.len-4){const L=pick(),w=L[1],p=q.at(s+w/2);
          if(p.o.e||p.o.gap){s+=4;continue}
          const off=p.hw+q.walk+.35,x=p.x+p.rx*side*off,z=p.z+p.rz*side*off,ry=Math.atan2(-p.rx*side,-p.rz*side),cx=x+p.rx*side*L[2]/2,cz=z+p.rz*side*L[2]/2;
          let ok=true;for(const [a,b] of [[-.5,.02],[.5,.02],[-.5,1],[.5,1],[0,.5],[0,1]]){const px=x+p.tx*a*w+p.rx*side*b*L[2],pz=z+p.tz*a*w+p.rz*side*b*L[2];if(Math.abs(px)>land.S-2||Math.abs(pz)>land.S-2||land.road(px,pz)<3.2||(C.water!==undefined&&land.h(px,pz)<C.water+.7)||land.kind(px,pz)>1){ok=false;break}for(const o of land.deck.get(px,pz))if(Math.hypot(o.r.x[o.i]-px,o.r.z[o.i]-pz)<o.r.hw[o.i]+4)ok=false}
          if(ok)for(const u of this.used)if(u.lm!==0&&Math.hypot(u[0]-cx,u[1]-cz)<u[2]+Math.min(w,L[2])*.5&&!u.b){ok=false;break}
          if(ok&&clash(cx,cz,w-.1,L[2],ry))ok=false;
          if(ok&&r()<(q.gapRate??.06)){s+=5+r()*5;continue}
          if(ok){this.lot(L,x,z,ry);this.used[this.used.length-1].b=1;boxes.push([cx,cz,w,L[2],ry]);s+=w+.25}else s+=2.5}}}
    // second rows and greenery fill the blocks
    const S=land.S;for(let i=0;i<(C.dense??900);i++){const x=(r()*2-1)*S,z=(r()*2-1)*S,L=pick(),rr=Math.max(L[1],L[2])*.56;if(land.kind(x,z)>1||land.road(x,z)>28&&r()<.5||!this.free(x,z,rr*.9,1.2))continue;let a=0;const q=land.roads[0],k=q.near(x,z);a=Math.atan2(q.x[k]-x,q.z[k]-z);a=Math.round(a/(Math.PI/2))*Math.PI/2+.12;if(clash(x,z,L[1]+2,L[2]+2,a))continue;const s=Math.sin(a),c=Math.cos(a);this.lot(L,x+s*L[2]/2,z+c*L[2]/2,a);this.used[this.used.length-1].b=1;boxes.push([x,z,L[1],L[2],a])}
    for(let i=0;i<(C.treeN??1500);i++){const x=(r()*2-1)*S,z=(r()*2-1)*S,k=land.kind(x,z);if(k===0||land.road(x,z)<4.4)continue;if((k===1&&r()<.45)||(k===4&&r()<.8))continue;if(!this.free(x,z,1.4,1))continue;if(clash(x,z,3,3,0))continue;const t=this.pick(C.trees),sc=.75+r()*.5;this.put(t,x,null,z,r()*6.28,sc);this.used.push([x,z,1.5*sc]);this.trees.push([x,z,t==='t_cali'?.9:.45]);if(t!=='t_cali')land.wall(x,z,.35,.35,0,-99,99,1)}
    // street furniture on the pavements
    for(const q of land.roads)for(const [t,step] of C.props){let s=(r()*step)|0,side=1;while(s<q.len){const p=q.at(s),e=t==='p_tezgah'||t==='p_simit'||t==='p_cay';side=-side;const off=p.hw+(e?2.3:t[0]==='t'?2.9:1.1),x=p.x+p.rx*side*off,z=p.z+p.rz*side*off;s+=step*(.75+r()*.5);if(p.o.e||p.o.gap||land.road(x,z)<.7||this.used.some(u=>!u.b&&Math.hypot(u[0]-x,u[1]-z)<u[2]+.8)||clash(x,z,1,1,0))continue;
          const a=Math.atan2(-p.rx*side,-p.rz*side),o=this.put(t,x,null,z,a);this.used.push([x,z,1.2]);if(t[0]==='t'){land.wall(x,z,.3,.3,0,-99,99,1);this.trees.push([x,z,.45])}else this.breaks.push({o,x,z,r:o.k.r*.6,alive:true,big:e});const h=STAFF[t];if(h){const m=this.pick(h),s=Math.sin(a),c=Math.cos(a),f=m[1],l=m[2],q=this.put(m[0],x+f*s+l*c,null,z+f*c-l*s,a+m[3]);this.walk.push({o:q,q:null,stand:true,v:0,t:0,jump:0,sit:m[0]==='o_masa'})}}}
    // people
    for(const q of land.roads)for(let s=5;s<q.len;s+=C.people??13){const p=q.at(s),side=r()<.5?1:-1,off=p.hw+1.4+r()*1.5,x=p.x+p.rx*side*off,z=p.z+p.rz*side*off;if(p.o.e||p.o.gap||land.road(x,z)<.9)continue;const o=this.put(this.pick(C.walkers),x,null,z,r()*6.28,.93+r()*.12);o.ph=r()*6.28;this.walk.push({o,q,s,side,off,v:(r()<.5?-1:1)*(.7+r()*.7),t:r()*9,jump:0})}
    this.walk.forEach(w=>w.stand=!w.q||r()<.35);
  }
  cable(P,off,sag,deckY){   // main cables and hangers of a suspension bridge
    const m=[],pt=(i,t,s)=>{const a=P[i],b=P[i+1],y=lerp(a[1],b[1],t)-4*sag[i]*t*(1-t)*(i===1?1:.35);const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);return new T.Vector3(lerp(a[0],b[0],t)-dz/l*s*off[0],y,lerp(a[2],b[2],t)+dx/l*s*off[0])};
    const M=new T.MeshStandardMaterial({color:'#d9d4c8',roughness:.5,metalness:.3});for(const s of [-1,1])for(let i=0;i<P.length-1;i++){const pts=[];for(let k=0;k<=18;k++)pts.push(pt(i,k/18,s));const g=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,.26,6),M);g.castShadow=true;this.scene.add(g);if(i===1)for(let k=1;k<30;k++){const p=pt(i,k/30,s),h=p.y-(deckY-1);if(h>.5)m.push([p.x,p.y-h/2,p.z,h])}}
    const g=new T.InstancedMesh(new T.CylinderGeometry(.07,.07,1,5),M,m.length),o=new T.Object3D();m.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.scale.set(1,q[3],1);o.updateMatrix();g.setMatrixAt(i,o.matrix)});this.scene.add(g);
  }
  sail(t,pts,v){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],0,p[1])),true),o=this.put(t,0,this.city.water??0,0,0,1,[1,1,1]);this.ships.push({c,o,v,l:c.getLength(),t:Math.random()})}
  gull(x,y,z){const o=this.put('p_marti',x,y,z,0,1.6);this.gulls.push({o,x,y,z,r:8+this.r()*14,t:this.r()*9,v:.25+this.r()*.3})}
  update(dt,t,cam,fx,fz){
    for(const s of this.ships){s.t=(s.t+dt*s.v/s.l)%1;const p=s.c.getPointAt(s.t),q=s.c.getTangentAt(s.t);s.o.x=p.x;s.o.z=p.z;s.o.y=(this.city.water??0)+Math.sin(t*.8+s.l)*.12;s.o.ry=Math.atan2(q.x,q.z);s.o.rz=Math.sin(t*.7)*.012;s.o.k&&this.p(s.o.k.name).set(s.o)}
    for(const g of this.gulls){g.t+=dt*g.v;g.o.x=g.x+Math.cos(g.t)*g.r;g.o.z=g.z+Math.sin(g.t)*g.r;g.o.y=g.y+Math.sin(g.t*3)*1.2;g.o.ry=-g.t;g.o.rz=.35+Math.sin(g.t*9)*.1;this.pool.set(g.o)}
    for(const w of this.walk){const o=w.o,d=Math.hypot(o.x-fx,o.z-fz);if(d>130)continue;if(!w.stand){w.t+=dt;w.s+=w.v*dt;const p=w.q.at(w.s),x=p.x+p.rx*w.side*w.off,z=p.z+p.rz*w.side*w.off;if(w.s<2||w.s>w.q.len-2||p.o.e||p.o.gap||this.land.road(x,z)<.8){w.v=-w.v;w.s+=w.v*dt*2}else{o.x=x;o.z=z;o.ry=Math.atan2(p.tx*w.v,p.tz*w.v);o.w=Math.min(1.3,Math.abs(w.v)*1.05)}}else o.w=0;
      const g=this.land.h(o.x,o.z);w.jump=Math.max(0,w.jump-dt);o.y=g+(w.jump>0?Math.abs(Math.sin(w.jump*9))*.7:0);this.p(o.k.name).set(o)}
    this.pool.update(cam,fx,fz);this.street.update(cam,fx,fz);this.folk.update(cam,fx,fz);
  }
}
function sat(ax,az,aw,ad,aa,bx,bz,bw,bd,ba){for(const a of [aa,aa+Math.PI/2,ba,ba+Math.PI/2]){const c=Math.cos(a),s=Math.sin(a),e=(w,d,t)=>Math.abs(c*Math.cos(t)*w/2+s*Math.sin(t)*w/2)+Math.abs(-c*Math.sin(t)*d/2+s*Math.cos(t)*d/2);
  // axis (c,-s) in xz: local x of a box turned by a
  const p=(w,d,t)=>Math.abs(c*Math.cos(t)+s*Math.sin(t))*w/2+Math.abs(c*Math.sin(t)-s*Math.cos(t))*d/2;if(Math.abs((bx-ax)*c-(bz-az)*s)>p(aw,ad,aa)+p(bw,bd,ba))return false}return true}
export async function openCity(city,renderer){const [k,s,f]=await Promise.all([loadModel(city.kit),loadModel('street'),loadModel('insan')]);return new World(city,k,s,renderer,f)}
