// Cars that really come apart: panels, glass, wheels, crumpling metal
import {T,vehicleMaterial,clamp,mix} from './gfx.js';
import {loadModel,raw,join,geometry,cut,islands,box,cyl,xform} from './models.js';
/* doors: [front edge, rear edge] in metres along the car, sill height; lid: [front edge, half width, lowest] */
export const CARS={
  halk:{n:'Halk 1.4',k:'Dede yadigârı sedan',v:38,a:9.5,g:1,m:1.05,arm:1,price:0,paint:'#d9a441',rust:.3,rf:'rf0',doors:[[.72,-.11],[-.13,-.70]],sill:.33,lid:[-1.40,.64,.66]},
  dolmus:{n:'Dolmuş',k:'14 kişilik koçbaşı',v:39,a:9.8,g:.95,m:1.4,arm:1.35,price:6000,paint:'#e8b31c',rust:.25,rf:'rf0',doors:[[.71,.18],[.16,-.72]],sill:.33,lid:[-1.72,.66,.6]},
  boga:{n:'Boğa 70',k:'Kaslı klasik',v:46,a:13,g:.95,m:1.3,arm:1.2,price:14000,paint:'#1f4a40',rust:.1,doors:[[.46,-.52]],sill:.32,lid:[-1.44,.62,.66]},
  kasa:{n:'Kasa V8',k:'Alçak kamyonet',v:45,a:13.4,g:1,m:1.45,arm:1.55,price:24000,paint:'#2b4a7d',rust:0,doors:[[.67,-.22]],sill:.38,lid:[-1.86,.66,.5]},
  volt:{n:'Volt E',k:'Sessiz füze',v:50,a:16.5,g:1.08,m:1.4,arm:1.4,price:38000,paint:'#c9ccca',rust:0,doors:[[.79,-.14],[-.16,-.70]],sill:.32,lid:[-1.46,.60,.7]},
  dag:{n:'Dağlı',k:'Zırhlı arazi tankı',v:46,a:14.5,g:1.12,m:1.8,arm:2.1,price:60000,paint:'#b5602a',rust:0,rf:'rf0',doors:[[.70,-.26],[-.28,-.80]],sill:.52,lid:[-1.70,.62,.7]},
  monster:{n:'Canavar',k:'Arabaların üstünden geçen monster truck',model:'dag',v:37,a:13,g:1.25,m:3.2,arm:3.4,price:120000,paint:'#3f9a2c',rust:0,doors:[[.70,-.26],[-.28,-.80]],sill:.52,lid:[-1.70,.62,.7],lift:.74,big:.80}
};
const RIM=['steel','five','twin','mesh','deep','turbine','blade','star','offroad','turbofan'];
const NAMES={hood:'Kaput',bumpF:'Ön tampon',bumpR:'Arka tampon',lid:'Bagaj',door:'Kapı',fend:'Çamurluk',roof:'Tavan yükü',ex:'Egzoz',spare:'Stepne'};

/* a tiny noise for crumpling */
const hs=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^(n>>>13),1103515245);return ((n^(n>>>16))>>>0)/4294967296};
export function noise3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let f=x-i,g=y-j,h=z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h);
  return mix(mix(mix(hs(i,j,k),hs(i+1,j,k),f),mix(hs(i,j+1,k),hs(i+1,j+1,k),f),g),mix(mix(hs(i,j,k+1),hs(i+1,j,k+1),f),mix(hs(i,j+1,k+1),hs(i+1,j+1,k+1),f),g),h)}

/* one piece of sheet metal */
export class Shell{
  constructor(p,mat,o={}){
    const n=p.pos.length/3;this.p={...p,pos:p.pos.slice(),nor:p.nor.slice(),dmg:new Float32Array(n),wear:new Float32Array(n*2)};this.o=p.pos;this.n0=p.nor;this.mesh=new T.Mesh(geometry(this.p),mat);this.mesh.castShadow=!o.noShadow;this.mesh.receiveShadow=true;this.f0=null;this.soft=o.soft||1;
    this.mesh.geometry.computeBoundingBox();this.bb=this.mesh.geometry.boundingBox.clone();this.touched=false;
  }
  faces(){const {pos,idx}=this.p,f=new Float32Array(pos.length);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1,X=x/l,Y=y/l,Z=z/l;for(const q of [a,b,c]){f[q]+=X;f[q+1]+=Y;f[q+2]+=Z}}
    for(let i=0;i<f.length;i+=3){const l=Math.hypot(f[i],f[i+1],f[i+2])||1;f[i]/=l;f[i+1]/=l;f[i+2]/=l}return f}
  /* h: where, d: push direction, s: depth in metres, r: how wide, cap: how much a point may move in all */
  hit(h,d,s,r,cap=.6,off=null,sd=0){
    const {pos,dmg}=this.p,o=this.o,ox=off?off.x:0,oy=off?off.y:0,oz=off?off.z:0;let any=false;
    if(h.x<this.bb.min.x+ox-r||h.x>this.bb.max.x+ox+r||h.y<this.bb.min.y+oy-r-.4||h.y>this.bb.max.y+oy+r+.4||h.z<this.bb.min.z+oz-r-.3||h.z>this.bb.max.z+oz+r+.3)return false;
    if(!this.f0)this.f0=this.faces();s*=this.soft;const deep=.34+s*.9;
    for(let i=0,n=pos.length;i<n;i+=3){
      const x=pos[i]+ox-h.x,y=pos[i+1]+oy-h.y,z=pos[i+2]+oz-h.z,t=x*d.x+y*d.y+z*d.z,lx=x-t*d.x,ly=(y-t*d.y)*.62,lz=z-t*d.z,l=Math.sqrt(lx*lx+ly*ly+lz*lz)/r;
      if(l>=1||t>deep*3.2||t<-1.2)continue;
      const w=(1-l*l)*(1-l*l),k=w*Math.exp(-Math.max(0,t)/deep);if(k<.02)continue;
      const X=o[i],Y=o[i+1],Z=o[i+2],nn=noise3(X*4.3+7+sd,Y*4.3+sd*.7,Z*4.3-sd),n2=noise3(X*13+sd,Y*13+5,Z*13);
      let m=s*k*(.62+.76*nn);const fold=Math.sin(t*(15+(sd%7))+nn*7+Y*4+sd)*s*k*.20*(.4+n2),N=this.n0;
      let px=pos[i]+d.x*m+N[i]*fold+(n2-.5)*s*k*.16,py=pos[i+1]+d.y*m+N[i+1]*fold+(nn-.42)*s*k*.22,pz=pos[i+2]+d.z*m+N[i+2]*fold;
      const ex=px-X,ey=py-Y,ez=pz-Z,e=Math.hypot(ex,ey,ez);if(e>cap){const q=(cap+(e-cap)*.12)/e;px=X+ex*q;py=Y+ey*q;pz=Z+ez*q}
      pos[i]=px;pos[i+1]=py;pos[i+2]=pz;dmg[i/3]=Math.min(1,dmg[i/3]+k*Math.min(.8,s*3.2));any=true;
    }
    if(any)this.touched=true;return any;
  }
  /* wear without bending: c 0 scratches, c 1 soot */
  scrape(h,r,a,c=0,max=.9){const {pos,wear}=this.p,b=this.bb;if(h.x<b.min.x-r||h.x>b.max.x+r||h.z<b.min.z-r*1.5||h.z>b.max.z+r*1.5)return;let any=false;for(let i=0,j=c;i<pos.length;i+=3,j+=2){if(wear[j]>=max)continue;const x=pos[i]-h.x,y=(pos[i+1]-h.y)*(c?.7:1.7),z=(pos[i+2]-h.z)*(c?1:.7),l=(x*x+y*y+z*z)/(r*r);if(l<1){wear[j]=Math.min(max,wear[j]+a*(1-l));any=true}}if(any)this.mesh.geometry.attributes.aWear.needsUpdate=true}
  flush(){
    if(!this.touched)return;this.touched=false;const f=this.faces(),a=this.f0,N=this.p.nor,n=this.n0;
    for(let i=0;i<N.length;i+=3){const x=n[i]+f[i]-a[i],y=n[i+1]+f[i+1]-a[i+1],z=n[i+2]+f[i+2]-a[i+2],l=Math.hypot(x,y,z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l}
    const g=this.mesh.geometry.attributes;g.position.needsUpdate=g.normal.needsUpdate=g.aDmg.needsUpdate=true;
  }
  dispose(){this.mesh.geometry.dispose()}
}

/* prepared pieces of a car are kept: cutting is done once per model */
const prep={};
export async function loadCar(id){
  if(prep[id])return prep[id];const [m,w]=await Promise.all([loadModel(CARS[id].model||id),loadModel('wheels')]);const c=CARS[id],M=m.meta,W=M.W,P={},base=c.model||id;
  let body=join([raw(m,'base')]);if(base==='dag')for(let i=1;i<body.pos.length;i+=3)if(body.pos[i]<.36&&Math.abs(body.pos[i+1])<1.2)body.pos[i]+=.17;const wh=M.wh,glass=islands(raw(m,'glass'));
  for(const g of glass){let a=[9,9,9],b=[-9,-9,-9];for(let i=0;i<g.pos.length;i++){const k=i%3;a[k]=Math.min(a[k],g.pos[i]);b[k]=Math.max(b[k],g.pos[i])}g.c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];g.min=a;g.max=b;g.side=b[0]-a[0]<.6}
  const belt=Math.min(...glass.filter(g=>g.side).map(g=>g.min[1]))-.025;
  const X=(i,p)=>Math.abs(p[i*3]);const outer=(poly,p)=>poly.every(i=>X(i,p)>W-.24);
  for(const s of [1,-1]){c.doors.forEach((d,i)=>{const [a,b]=cut(body,[[s,0,0,W-.24],[0,0,-1,-d[0]],[0,0,1,d[1]],[0,1,0,c.sill],[0,-1,0,-belt]],outer);P[`door${i}${s>0?'L':'R'}`]=a;body=b})}
  {const [z,hw,y]=c.lid;const [a,b]=cut(body,[[0,0,-1,-z],[1,0,0,-hw],[-1,0,0,-hw],[0,1,0,y]],(q,p)=>q.every(i=>p[i*3+2]<z+.08));P.lid=a;body=b}
  for(const s of [1,-1]){const z=c.doors[0][0]+.02;const [a,b]=cut(body,[[s,0,0,W-.26],[0,0,1,z],[0,1,0,.30],[0,-1,0,-belt-.05]],(q,p,n,pr)=>q.every(i=>X(i,p)>W-.32&&p[i*3+2]>z-.05&&(pr[i*4+3]===0||pr[i*4+3]===3||pr[i*4+3]===4||pr[i*4+3]===15||pr[i*4+3]===6)));P['fend'+(s>0?'L':'R')]=a;body=b}
  P.hood=raw(m,'hd0');P.bumpF=raw(m,'fb0');P.bumpR=raw(m,'rb0');if(c.rf)P.roof=raw(m,c.rf);const ex=raw(m,'ex0');if(ex&&M.ex)P.ex=xform(ex,1,1,1);
  /* what one sees without a bonnet */
  const z=wh.F[0],y=wh.F[1]+.12,eng=[box(.5,.34,.52,0,y+.05,z,'#3a3d42',.5,.7),box(.44,.09,.46,0,y+.26,z,id==='boga'||id==='kasa'?'#a02a1c':'#202226',.45,.2),box(.98,.34,.05,0,y,z+.42,'#1a1b1e',.7,.4),box(.22,.2,.17,.44,y+.1,z+.1,'#111',.6),cyl(.09,.16,-.42,y+.12,z+.12,'#d8d4c8',.6,0),box(1.24,.05,1,0,y-.16,z,'#17181a',.9),box(.09,.12,1.1,.60,y-.02,z,'#26282c',.7,.4),box(.09,.12,1.1,-.60,y-.02,z,'#26282c',.7,.4)];
  for(let i=0;i<4;i++)eng.push(cyl(.028,.3,-.3,y+.16,z-.17+i*.115,'#8b8f95',.35,.9,'x',8));eng.push(cyl(.035,.72,.1,y+.3,z+.3,'#0c0c0d',.7,0,'x',8),cyl(.13,.05,0,y,z+.37,'#2a2c30',.6,.3,'z'));P.engine=join(eng);
  const ri=Math.max(0,RIM.indexOf(M.rim)),lod=raw(m,'lod');
  let MM=M,under=null;if(c.big){const r=c.big;MM={...M,W:1.32,H:M.H+c.lift,track:1.10,tw:1.55,wh:{F:[wh.F[0]+.06,r],R:[wh.R[0]-.06,r]}};
    /* ladder frame, axles, long springs */
    const u=[];for(const s of [1,-1]){u.push(box(.10,.16,3.5,s*.45,1.02,0,'#1b1c1f',.5,.6));for(const f of ['F','R']){const z0=MM.wh[f][0];for(const k of [-.16,.16])u.push(cyl(.055,.62,s*.66,1.08,z0+k,'#e8b31c',.35,.4),cyl(.03,.78,s*.66,1.10,z0+k,'#c9cdd0',.2,.95));u.push(box(.05,.05,1.0,s*.52,.86,z0*.62,'#c9322a',.4,.3))}}
    for(const f of ['F','R']){const z0=MM.wh[f][0];u.push(cyl(.075,1.9,0,r,z0,'#2a2c30',.45,.7,'x'),cyl(.2,.26,.1,r,z0,'#2a2c30',.45,.7,'z'))}under=join(u)}
  return prep[id]={id,c,M:MM,under,lift:c.lift||0,P,body,glass,belt,tyre:raw(w,'tyre'),rim:join([raw(w,'rim'+ri),raw(w,'brake')]),wlod:raw(w,'lod'),lod};
}

const V=()=>new T.Vector3();
export class Car{
  constructor(d,o={}){
    this.d=d;this.id=d.id;this.root=new T.Group();this.body=new T.Group();this.root.add(this.body);this.body.position.y=d.lift||0;const c=d.c;
    this.mat=vehicleMaterial({paint:o.paint||c.paint,rust:o.rust??c.rust});this.gmat=vehicleMaterial({glass:true});this.u=this.mat.userData.u;
    if(d.under){this.ug=geometry(d.under);const m=new T.Mesh(this.ug,this.mat);m.castShadow=true;this.root.add(m)}
    this.core=new Shell(d.body,this.mat);this.body.add(this.core.mesh);this.panels=[];this.wins=[];this.wheels=[];
    const add=(k,p,hp,hinge)=>{if(!p||!p.idx.length)return;const s=new Shell(p,this.mat,{soft:k==='ex'?.4:1.05}),b=s.bb,c=b.getCenter(V()),g=new T.Group();const piv=hinge(b);g.position.copy(piv);s.mesh.position.copy(piv).negate();g.add(s.mesh);this.body.add(g);
      this.panels.push({k,name:NAMES[k.replace(/\d?[LR]$/,m=>k.startsWith('bump')?m:'')]||NAMES[k]||k,s,g,piv,c,hp,max:hp,st:0,t:0,a:0,va:0})};
    for(const k in d.P){const p=d.P[k];if(k==='engine'){this.engine=new Shell(p,this.mat);this.body.add(this.engine.mesh);continue}
      if(k==='hood')add(k,p,60,b=>new T.Vector3(0,b.max.y,b.min.z));else if(k==='lid')add(k,p,55,b=>new T.Vector3(0,b.max.y,b.max.z));
      else if(k==='bumpF')add(k,p,42,b=>new T.Vector3(b.max.x*.8,(b.min.y+b.max.y)/2,b.max.z-.3));else if(k==='bumpR')add(k,p,42,b=>new T.Vector3(b.min.x*.8,(b.min.y+b.max.y)/2,b.min.z+.3));
      else if(k.startsWith('door'))add(k,p,50,b=>new T.Vector3((b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,b.max.z));else if(k.startsWith('fend'))add(k,p,65,b=>new T.Vector3((b.min.x+b.max.x)/2,b.max.y,b.min.z));
      else add(k,p,k==='roof'?30:35,b=>b.getCenter(V()))}
    for(const p of this.panels)if(/^(door|fend)/.test(p.k)){p.name=(p.k.startsWith('door')?'Kapı':'Çamurluk')}
    for(const g of d.glass){const s=new Shell(g,this.gmat,{noShadow:true});s.mesh.renderOrder=3;this.body.add(s.mesh);this.wins.push({s,c:new T.Vector3(...g.c),hp:22,side:g.side,on:true})}
    const Wg=this.wg=[geometry({...d.tyre,dmg:new Float32Array(d.tyre.pos.length/3)}),geometry({...d.rim,dmg:new Float32Array(d.rim.pos.length/3)})];const W=d.M.wh;
    for(const f of ['F','R'])for(const s of [1,-1]){const r=W[f][1],w=r*(d.M.tw||1),g=new T.Group(),sp=new T.Group(),ty=new T.Mesh(Wg[0],this.mat),ri=new T.Mesh(Wg[1],this.mat);for(const m of [ty,ri]){m.scale.set(w,r,r);m.castShadow=true;sp.add(m)}if(s<0)sp.rotation.y=Math.PI;g.add(sp);g.position.set(s*d.M.track,r,W[f][0]);this.root.add(g);
      this.wheels.push({g,sp,ty,x:s*d.M.track,y:r,z:W[f][0],r,s,f:f==='F',hp:100,on:true,flat:false,cam:0,toe:0,dx:0,dz:0,susp:0,spin:0})}
    this.L=[d.M.L[0],d.M.L[1]];this.half=new T.Vector3(d.M.W,d.M.H/2,(d.M.L[1]-d.M.L[0])/2);
    this.eng=100;this.armor=o.armor||c.arm;this.crush=0;this.onPart=null;this.onGlass=null;this.root.updateMatrixWorld(true);
  }
  /* h, d in the car's own space; v closing speed in m/s; k how heavy the other side is. returns what happened */
  smash(h,d,v,k=1,w=1){
    /* energy grows with the square of the speed: a touch scratches, a knock dents, a real crash folds the car */
    const A=this.armor,e=v*Math.sqrt(k),s=(e<4?e*.003:Math.min(.6,.012+(e-4)*.027))/Math.pow(A,.4)*(w<.6?1.35:1),r=(.32+Math.min(1.05,v*.036))*w,dm=Math.min(42,v*v/19*k)/A,bd=v<5?dm:Math.min(110,v*v/8.5*Math.sqrt(k))/Math.pow(A,.6),sd=Math.random()*50;
    this.wear(h,.35+Math.min(.6,v*.03),.25+v*.04);if(v<2.2)return {s:0,lost:[],glass:0,dm:0};this.crush+=s;
    this.core.hit(h,d,s,r,Math.abs(h.z)>1?.66:.32,null,sd);if(h.z>.6)this.engine.hit(h,d,s*.6,r,.34,null,sd);
    const out={s,dm,lost:[],wheel:null,glass:0};
    for(const p of this.panels){if(p.st===2)continue;const D=p.c.distanceTo(h);const b=p.s.bb,q=Math.hypot(Math.max(b.min.x-h.x,0,h.x-b.max.x),Math.max(b.min.y-h.y,0,h.y-b.max.y)*.6,Math.max(b.min.z-h.z,0,h.z-b.max.z));p.s.hit(h,d,s*1.1,r,.75,null,sd);
      const near=clamp(1-q/.95,0,1);if(near>0){p.hp-=bd*(1.5*near+.15)*(p.k==='ex'?.6:1);if(p.hp<=0&&p.st===0&&v>5){if(p.k.startsWith('fend')||p.k==='roof'||p.k==='ex'||p.hp<-p.max*.5)out.lost.push(this.detach(p));else{p.st=1;p.t=0}}else if(p.st===1&&bd*near>7)out.lost.push(this.detach(p))}
      else if(D<2.4&&bd>40){p.hp-=bd*.12;if(p.hp<=0&&p.st===0){p.st=1;p.t=0}}}
    for(const w of this.wins){if(!w.on)continue;w.s.hit(h,d,s*.5,r*1.2,.12);const D=w.c.distanceTo(h),near=clamp(1.75-D*.8,0,1.3);if(dm>1.6&&near>.05||dm>30){w.hp-=bd*.6*(near*.95+.12);const a=w.s.p.dmg,q=w.s.p.pos,am=clamp(1-w.hp/22,0,.75);for(let i=0;i<a.length;i++){a[i]=Math.max(a[i],am)}w.s.mesh.geometry.attributes.aDmg.needsUpdate=true;if(w.hp<=0){w.on=false;w.s.mesh.visible=false;out.glass++;this.onGlass?.(w)}}}
    for(const w of this.wheels){if(!w.on)continue;const D=Math.hypot(w.x-h.x,w.z-h.z);if(D<1.25){const n=1-D/1.25;w.hp-=dm*(1.9*n+.15);w.cam=clamp(Math.max(Math.abs(w.cam),(100-w.hp)*.0045)+bd*n*.0022,0,.42)*w.s;w.toe+=(Math.random()-.5)*.012*bd*n;w.toe=clamp(w.toe,-.3,.3);w.dz=clamp(w.dz+d.z*s*n*.6,-.2,.2);w.dx=clamp(w.dx+d.x*s*n*.4,-.1,.1);if(w.hp<38&&!w.flat){w.flat=true;w.ty.visible=false;out.flat=w}if(w.hp<=0){w.on=false;out.wheel=w;this.onWheel?.(w)}}}
    const front=clamp((h.z-.2)/1.3,0,1);this.eng=Math.max(0,this.eng-dm*.34*front);
    if(this.crush>1.2&&!this._bent){this._bent=1}
    return out;
  }
  shells(){return [this.core,...this.panels.filter(p=>p.st<2).map(p=>p.s)]}
  wear(h,r,a,c=0,max=.9){for(const s of this.shells())s.scrape(h,r,a,c,max);if(c)this.engine.scrape(h,r,a,c,max)}
  detach(p){p.st=2;this.onPart?.(p);return p}
  /* loose panels flap in the wind until they tear off */
  flap(dt,v,bump,time){
    for(const p of this.panels){if(p.st!==1)continue;p.t+=dt;const wind=Math.min(1.4,v*v*.0016);let tgt=0,ax='x',max=1;
      if(p.k==='hood'){tgt=-(.12+wind*1.05);ax='x';max=1.45}else if(p.k==='lid'){tgt=.35+.25*Math.sin(time*5)+wind*.2;ax='x';max=1.3}
      else if(p.k==='bumpF'){tgt=-.38;ax='z'}else if(p.k==='bumpR'){tgt=-.42;ax='z'}else if(p.k.startsWith('door')){tgt=(p.c.x>0?-1:1)*(.55-.3*Math.min(1,v/25)+.22*Math.sin(time*4+p.c.z));ax='y';max=1.2}
      p.va+=((tgt-p.a)*42-p.va*4.5+(Math.random()-.5)*bump*60)*dt;p.a=clamp(p.a+p.va*dt,-max,max);p.g.rotation[ax]=p.a;if((p.k==='bumpF'||p.k==='bumpR'))p.g.position.y=p.piv.y-.06;
      if(p.t>2.2+(p.hp+60)*.05&&v>9&&Math.random()<dt*(.3+wind*.7)){this.detach(p);this.onLose?.(p)}}
  }
  flush(){this.core.flush();this.engine.flush();for(const p of this.panels)p.s.flush();for(const w of this.wins)if(w.on)w.s.flush()}
  pose(steer,v,dt){
    for(const w of this.wheels){if(!w.on){w.g.visible=false;continue}w.spin+=v/w.r*dt;const wob=(1-w.hp/100)*.09*Math.sin(w.spin);w.g.position.set(w.x+w.dx,w.y+w.susp-(w.flat?.0:0),w.z+w.dz);w.g.rotation.set(0,(w.f?steer:0)+w.toe+wob,-w.cam+wob*.6);w.sp.rotation.x=w.s>0?w.spin:-w.spin}
  }
  wheelsLeft(){return this.wheels.filter(w=>w.on).length}
  health(){let s=this.eng*.5;for(const w of this.wheels)s+=Math.max(0,w.hp)*.125;return s}
  dispose(){this.ug?.dispose();this.core.dispose();this.engine.dispose();for(const p of this.panels)p.s.dispose();for(const w of this.wins)w.s.dispose();this.wg.forEach(g=>g.dispose());this.mat.dispose();this.gmat.dispose()}
}
