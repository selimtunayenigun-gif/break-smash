// Everybody else's cars: the same panels, glass, wheels and engine as the player's car, plus a truck and a bus built here
import {T,vehicleMaterial,clamp} from './gfx.js';
import {join,xform,cyl,geometry} from './models.js';
import {Car,Shell,loadCar} from './car.js';

const lin=c=>new T.Color(c);
/* box with soft edges, finely divided so that it can fold; id: 0 paint, 5 rear lamp, 15 head lamp, 19 plain */
function rb(w,h,d,x,y,z,color='#fff',{r=.05,ro=.4,me=0,id=0,st=.2,ao=1,f}={}){
  const seg=v=>clamp(Math.round(v/st),2,34),b=new T.BoxGeometry(w,h,d,seg(w),seg(h),seg(d)),p=b.attributes.position,n=b.attributes.normal,N=p.count,c=lin(color),col=new Float32Array(N*3),pro=new Float32Array(N*4);r=Math.min(r,w/2,h/2,d/2);const v=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<N;i++){v.fromBufferAttribute(p,i);q.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));v.sub(q);if(v.lengthSq()>1e-9){v.normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r)}q.x+=x;q.y+=y;q.z+=z;if(f)f(q);p.setXYZ(i,q.x,q.y,q.z);col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,ao,id],i*4)}
  if(f)b.computeVertexNormals();
  return {pos:Float32Array.from(p.array),nor:Float32Array.from(n.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
const K={ro:.6,id:19},KM={ro:.35,me:.8,id:19},GL={r:.02,ro:.05,id:19,st:.22};
const pane=(p,c)=>{const g={...p,c,side:Math.abs(c[0])>.8};return g};
function finish(id,c,M,body,P,glass,w){
  const e=[rb(1.3,.6,1,0,1.0,M.wh.F[0],'#34373c',K),rb(1.1,.16,.8,0,1.36,M.wh.F[0],'#8a2a1c',K),rb(1.5,.8,.08,0,1.1,M.L[1]-.35,'#17181a',K)];for(let i=0;i<6;i++)e.push(cyl(.035,.5,-.35,1.3,M.wh.F[0]-.35+i*.14,'#8b8f95',.35,.9,'x',8));P.engine=join(e);
  const wh=[];for(const f of ['F','R'])for(const s of [1,-1])wh.push(xform(w.wlod,M.wh[f][1]*M.tw*s,M.wh[f][1],M.wh[f][1],s*M.track,M.wh[f][1],M.wh[f][0]));
  const dark=glass.map(g=>({...g,col:g.col.map(()=>.018),pro:g.pro.map((v,i)=>i%4===3?19:v)}));
  return {id,c:{n:id,arm:1.5,rust:0,paint:'#fff',...c},M,P,body,glass,tyre:w.tyre,rim:w.rim,flat:join([body,...Object.entries(P).filter(([k])=>k!=='engine').map(([,p])=>p),...dark,...wh])};
}
function truck(w){
  const W=1.12,M={W,H:3.15,L:[-3.95,3.5],track:.93,tw:1.25,fire:[1.45,3.45],wh:{F:[2.45,.47],R:[-2.35,.47]}},lean=q=>{if(q.y>1.65&&q.z>2.6)q.z-=(q.y-1.65)*.20};
  const B=[rb(2.2,1.0,1.75,0,1.18,2.5,'#fff',{r:.10,st:.14}),rb(2.2,1.05,1.75,0,2.14,2.5,'#fff',{r:.14,st:.15,f:lean}),rb(2.0,.12,.30,0,2.72,2.62,'#fff',{r:.05}),
    rb(.9,.26,7.1,0,.72,-.3,'#17181a',{...K,st:.4}),rb(2.24,.12,5.1,0,1.02,-1.4,'#24262a',{...K,st:.3}),
    rb(2.24,2.05,5.1,0,2.10,-1.4,'#e4e4df',{r:.05,ro:.5,id:19,st:.24}),
    rb(1.5,.34,.05,0,1.28,3.385,'#101113',{...K,r:.02}),...[0,1,2].map(i=>rb(1.45,.03,.04,0,1.18+i*.1,3.415,'#a9adb0',{...KM,r:.01})),
    ...[1,-1].flatMap(s=>[rb(.36,.22,.07,s*.86,1.18,3.375,'#fff',{r:.03,ro:.1,id:15,st:.1}),rb(.16,.14,.05,s*.98,.98,3.37,'#ff8a1a',{r:.02,ro:.2,id:6,st:.1}),rb(.05,.36,.18,s*1.27,2.1,3.0,'#111214',{...K,r:.02}),rb(.18,.03,.03,s*1.18,2.24,3.0,'#111214',{...K,r:.01}),rb(.12,.5,2.5,s*1.02,.76,.45,'#8c9196',{...KM,st:.3}),rb(.06,.06,.9,s*1.09,1.52,2.5,'#101113',{...K,r:.02,st:.3}),rb(.22,.16,.05,s*.85,.86,-3.97,'#c31a12',{r:.02,ro:.2,id:5,st:.1}),rb(.5,.42,.04,s*.8,.50,-3.0,'#111',{...K,r:.01})]),
    ...[-3.8,-2.6,-1.4,-.2,1.0].flatMap(z=>[1,-1].map(s=>rb(.04,1.95,.07,s*1.13,2.1,z,'#b9bbb8',{...KM,ro:.5,r:.01,st:.3}))),rb(.04,1.9,.03,0,2.1,-3.965,'#777b7e',{...KM,r:.01,st:.3}),...[1,-1].map(s=>rb(.03,1.8,.03,s*.2,2.1,-3.98,'#8d9194',{...KM,r:.01,st:.3}))];
  const win=(...a)=>rb(...a),glass=[],bl=[];
  const fr=rb(1.92,.74,.03,0,2.2,3.42,'#0a0c0e',{...GL,f:q=>{q.z-=(q.y-1.65)*.20}});glass.push(pane(fr,[0,2.2,3.3]));bl.push(rb(1.98,.80,.02,0,2.2,3.395,'#0b0c0d',{...K,r:.01,f:q=>{q.z-=(q.y-1.65)*.20}}));
  for(const s of [1,-1]){glass.push(pane(win(.03,.62,.86,s*1.125,2.18,2.42,'#0a0c0e',GL),[s*1.1,2.18,2.42]));bl.push(rb(.02,.68,.92,s*1.108,2.18,2.42,'#0b0c0d',{...K,r:.01}))}
  const P={bumpF:join([rb(2.26,.34,.26,0,.72,3.42,'#2a2c30',{...K,r:.07,st:.14}),rb(.52,.13,.02,0,.72,3.56,'#e9e9e4',{...K,r:.01})]),bumpR:rb(2.1,.14,.14,0,.60,-3.93,'#2a2c30',{...K,st:.2})};
  for(const [s,n] of [[1,'L'],[-1,'R']]){P['door0'+n]=join([rb(.05,.98,1.02,s*1.115,1.26,2.38,'#fff',{r:.02,st:.13}),rb(.03,.04,.18,s*1.15,1.55,2.05,'#0e0f10',{...K,r:.01})]);P['fend'+n]=rb(.07,.34,.62,s*1.11,.88,3.05,'#fff',{r:.03,st:.12})}
  return finish('kamyon',{m:3.6},M,join([...B,...bl]),P,glass,w);
}
function bus(w){
  const W=1.2,M={W,H:3.05,L:[-5.1,5.1],track:.98,tw:1.25,fire:[1.35,5.0],wh:{F:[3.4,.48],R:[-2.9,.48]}};
  const B=[rb(2.4,1.18,10.1,0,1.02,0,'#fff',{r:.12,st:.19}),rb(2.38,1.4,10.1,0,2.28,0,'#fff',{r:.2,st:.2}),rb(1.5,.18,2.2,0,3.03,-1.5,'#d9dbd8',{ro:.6,id:19,st:.4}),rb(1.8,.34,.05,0,.95,5.05,'#111214',{...K,r:.02}),rb(1.7,.26,.04,0,2.76,5.035,'#0c0d0e',{...K,r:.02}),rb(.9,.10,.03,-.1,2.76,5.06,'#ffb43a',{ro:.4,id:15,r:.01}),rb(1.9,.5,.04,0,.95,-5.05,'#17181a',{...K,r:.02}),
    ...[1,-1].flatMap(s=>[rb(.42,.22,.07,s*.88,.98,5.045,'#fff',{r:.04,ro:.1,id:15,st:.1}),rb(.14,.52,.05,s*1.05,1.35,-5.05,'#c31a12',{r:.02,ro:.2,id:5,st:.1}),rb(.12,.42,.2,s*1.34,2.35,5.0,'#111214',{...K,r:.03}),rb(.03,.10,9.6,s*1.205,1.38,0,'#e8e8e2',{r:.01,ro:.4,id:19,st:.3})])];
  const glass=[],bl=[];glass.push(pane(rb(2.06,1.0,.03,0,2.1,5.07,'#0a0c0e',GL),[0,2.1,5]));bl.push(rb(2.14,1.08,.02,0,2.1,5.05,'#0b0c0d',{...K,r:.01}));glass.push(pane(rb(1.7,.66,.03,0,2.2,-5.07,'#0a0c0e',GL),[0,2.2,-5]));bl.push(rb(1.76,.72,.02,0,2.2,-5.055,'#0b0c0d',{...K,r:.01}));
  for(const s of [1,-1])for(let i=0;i<6;i++){const z=-4.2+i*1.5;glass.push(pane(rb(.03,.80,1.36,s*1.20,2.14,z,'#0a0c0e',GL),[s*1.2,2.14,z]));bl.push(rb(.02,.86,1.44,s*1.188,2.14,z,'#0b0c0d',{...K,r:.01}))}
  const P={bumpF:join([rb(2.44,.36,.24,0,.55,5.0,'#33363a',{...K,r:.08,st:.15}),rb(.52,.12,.02,0,.55,5.13,'#e9e9e4',{...K,r:.01})]),bumpR:rb(2.44,.34,.2,0,.55,-5.02,'#33363a',{...K,r:.08,st:.15}),door0R:join([rb(.04,1.95,.95,-1.205,1.42,4.3,'#1a1c1f',{ro:.15,id:19,r:.02,st:.2}),rb(.05,1.9,.05,-1.22,1.42,4.3,'#c9cccd',{...KM,r:.01,st:.3})]),fendL:rb(.05,.5,1.0,1.2,.86,4.35,'#fff',{r:.02,st:.14}),fendR:rb(.05,.5,1.0,-1.2,.86,2.4,'#fff',{r:.02,st:.14})};
  return finish('otobus',{m:5,arm:2},M,join([...B,...bl]),P,glass,w);
}
/* far cars: points that share a small cell become one, about a fifth of the triangles is left */
function thin(p,cell=.105){const map=new Map(),n=p.pos.length/3,to=new Uint32Array(n),A=[];for(let i=0;i<n;i++){const k=Math.round(p.pos[i*3]/cell)+','+Math.round(p.pos[i*3+1]/cell)+','+Math.round(p.pos[i*3+2]/cell)+','+p.pro[i*4+3]+','+Math.round(p.nor[i*3]*.8)+Math.round(p.nor[i*3+1]*.8)+Math.round(p.nor[i*3+2]*.8);let j=map.get(k);if(j===undefined){j=A.length;map.set(k,j);A.push([0,0,0,0,0,0,0,0,0,0,0,0,p.pro[i*4+3],0])}to[i]=j;const a=A[j];for(let e=0;e<3;e++){a[e]+=p.pos[i*3+e];a[3+e]+=p.nor[i*3+e];a[6+e]+=p.col[i*3+e];a[9+e]+=p.pro[i*4+e]}a[13]++}
  const m=A.length,o={pos:new Float32Array(m*3),nor:new Float32Array(m*3),col:new Float32Array(m*3),pro:new Float32Array(m*4)};A.forEach((a,j)=>{const l=Math.hypot(a[3],a[4],a[5])||1;for(let e=0;e<3;e++){o.pos[j*3+e]=a[e]/a[13];o.nor[j*3+e]=a[3+e]/l;o.col[j*3+e]=a[6+e]/a[13];o.pro[j*4+e]=a[9+e]/a[13]}o.pro[j*4+3]=a[12]});const ix=[];for(let i=0;i<p.idx.length;i+=3){const a=to[p.idx[i]],b=to[p.idx[i+1]],c=to[p.idx[i+2]];if(a!==b&&b!==c&&a!==c)ix.push(a,b,c)}o.idx=Uint32Array.from(ix);return o}
const kept={},ready=d=>{d.far=geometry(thin(d.flat));return d};
/* melons in the back of the pickup */
function melons(){const l=[];for(let i=0;i<34;i++){const b=new T.SphereGeometry(.17,12,8),x=-.54+(i%6)*.215+(i%2)*.03,z=-.72-Math.floor(i/6)%4*.27,y=1.0+(i>=24?.17:0),n=b.attributes.position.count,c=lin(i%3?'#2d5a22':'#3f7430');b.translate(x,y,z);const col=new Float32Array(n*3),pro=new Float32Array(n*4);for(let k=0;k<n;k++){const u=Math.sin(k*2.1)*.12+1;col.set([c.r*u,c.g*u,c.b*u],k*3);pro.set([.4,0,.9,19],k*4)}l.push({pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)})}return join(l)}
export async function loadTraffic(id){
  if(kept[id])return kept[id];
  if(id==='kamyon'||id==='otobus'){const h=await loadCar('halk');return kept[id]=ready((id==='kamyon'?truck:bus)(h))}
  const k=id==='karpuz'?'kasa':id,d=await loadCar(k),W=d.M.wh,wh=[];for(const f of ['F','R'])for(const s of [1,-1])wh.push(xform(d.wlod,W[f][1]*(d.M.tw||1)*s,W[f][1],W[f][1],s*d.M.track,W[f][1],W[f][0]));
  const load=id==='karpuz'?melons():null;return kept[id]=ready({...d,load,flat:join([d.lod,load,...wh])});
}
/* far away one light shell; close by, or as soon as it is touched, the full car */
export class Traffic{
  constructor(d,paint,o={}){
    this.d=d;this.o=o;this.paint=paint;this.root=new T.Group();this.mat=vehicleMaterial({paint,coat:!!o.coat,rust:o.rust||0});this.u=this.mat.userData.u;this.low=null;this.far=new T.Mesh(d.far,this.mat);this.far.castShadow=true;this.root.add(this.far);const M=d.M;this.half=new T.Vector3(M.W,M.H/2,(M.L[1]-M.L[0])/2);this.mid=M.H/2;this.full=null;this.gone=0;
  }
  near(){if(this.low||this.full)return;this.low=new Shell(this.d.flat,this.mat);this.root.add(this.low.mesh);this.far.visible=false}
  /* something very heavy stands on it: x,z in the car's space */
  press(x,z,k=1){
    this.near();const c=this.full,y=this.half.y*2,h=new T.Vector3(x,y*.92,z),d=new T.Vector3(0,-1,0),sd=Math.random()*50,s=.30*k,list=c?c.shells():[this.low];for(const q of list){q.hit(h,d,s,1.05,.72,null,sd);q.scrape(h,.7,.35)}if(this.ls)this.ls.mesh.visible=false;
    if(c){c.engine.hit(h,d,s*.5,.9,.25,null,sd);for(const w of c.wins)if(w.on&&Math.abs(w.c.z-z)<1.5){w.on=false;w.s.mesh.visible=false;c.onGlass?.(w)}for(const w of c.wheels)if(Math.hypot(w.x-x,w.z-z)<1.3){w.cam=.32*w.s;w.flat=true;w.ty.visible=false}for(const p of c.panels)if(p.st===0&&p.c.distanceTo(h)<1.4&&Math.random()<.35){p.st=1;p.t=0;p.hp=-20}c.flush()}else this.low.flush()}
  upgrade(){
    if(this.full)return;const c=this.full=new Car(this.d,{paint:this.paint,rust:this.o.rust||0,armor:(this.o.armor||1)*(this.d.c.arm>1.45?1.15:.8)});c.body.traverse(m=>{if(m.isMesh)m.castShadow=m.material!==c.gmat});
    for(const k in this.u)if(c.u[k]){const v=this.u[k].value;if(v?.isColor)c.u[k].value.copy(v);else c.u[k].value=v}this.u=c.u;
    if(this.d.load){this.ls=new Shell(this.d.load,c.mat);c.body.add(this.ls.mesh)}
    c.onPart=p=>this.onPart?.(p,c);c.onWheel=w=>this.onWheel?.(w,c);c.onGlass=w=>this.onGlass?.(w,c);
    this.far.visible=false;if(this.low)this.low.mesh.visible=false;this.root.add(c.root);c.root.updateMatrixWorld(true);
  }
  spill(){if(this.ls)this.ls.mesh.visible=false}
  smash(h,d,v,k=1,w=1){this.upgrade();const L=this.d.M.L,b=this.half;h.x=clamp(h.x,-b.x,b.x);h.y=clamp(h.y,.3,Math.min(2.6,b.y*2-.1));h.z=clamp(h.z,L[0],L[1]);return this.full.smash(h,d,v,k,w)}
  wear(h,r,a,c,max){this.upgrade();this.full.wear(h,r,a,c,max)}
  live(dt,steer,v,bump,time){const c=this.full;if(!c)return;c.pose(steer,v,dt);c.flap(dt,v,bump,time);c.flush()}
  flush(){this.full?.flush()}
  dispose(){this.low?.dispose();this.mat.dispose();this.ls?.dispose();this.full?.dispose()}
}
