// Cars that really come apart: panels, glass, wheels, crumpling metal
import {T,G,dressPaint,dressGlass,CALC,NEON,carMat,freeMat,shadeMat,clamp,mix} from './gfx.js';
import {loadModel,raw,join,geometry,box,cyl,xform} from './models.js';
import {truck,bus,plain,top,melons} from './heavy.js';
import {faces} from './unpack.js';
import {RIM,rimOf,kit,caliper,GEO} from './mod.js';
/* v: top speed m/s, a: push, g: grip, m: tonnes, arm: how much it takes */
export const CARS={
  halk:{n:'Halk 1.4',k:'Dede yadigârı sedan',v:38,a:9.5,g:1,m:1.05,arm:1,price:0,paint:'#d9a441',rust:.3},
  pico:{n:'Pico GT',k:'Küçük ama hırçın',v:41,a:11.4,g:1.08,m:.85,arm:.95,price:3500,paint:'#d8d2c0',rust:.1},
  dolmus:{n:'Dolmuş',k:'14 kişilik koçbaşı',v:39,a:9.8,g:.95,m:1.4,arm:1.35,price:6000,paint:'#e8b31c',rust:.25},
  sivri:{n:'Sivri R',k:'Mahallenin en hızlısı',v:44,a:12.4,g:1.08,m:.98,arm:1.05,price:9000,paint:'#b3261e',rust:0},
  turna:{n:'Turna SW',k:'Aile arabası, sağlam çıkar',v:43,a:11.8,g:1.02,m:1.35,arm:1.35,price:11500,paint:'#37506a',rust:0},
  boga:{n:'Boğa 70',k:'Kaslı klasik',v:46,a:13,g:.95,m:1.3,arm:1.2,price:14000,paint:'#1f4a40',rust:.1},
  roda:{n:'Roda S',k:'İki kişilik, hafif',v:47,a:14,g:1.12,m:.9,arm:.95,price:19000,paint:'#e9e4d6',rust:0},
  kasa:{n:'Kasa V8',k:'Alçak kamyonet',v:45,a:13.4,g:1,m:1.45,arm:1.55,price:24000,paint:'#2b4a7d',rust:0},
  kaze:{n:'Kaze RS',k:'Doksanların efsane coupesi',v:50,a:15,g:1.1,m:1.12,arm:1.15,price:30000,paint:'#e06a1c',rust:0},
  volt:{n:'Volt E',k:'Sessiz füze',v:50,a:16.5,g:1.08,m:1.4,arm:1.4,price:38000,paint:'#c9ccca',rust:0},
  lodos:{n:'Lodos GT',k:'Uzun burun, uzun yol',v:54,a:16,g:1.1,m:1.35,arm:1.4,price:48000,paint:'#1d2f52',rust:0},
  dag:{n:'Dağlı',k:'Zırhlı arazi tankı',v:46,a:14.5,g:1.12,m:1.8,arm:2.1,price:60000,paint:'#b5602a',rust:0},
  kamyon:{n:'Kamyon',k:'Önüne çıkanı süpürür',build:'truck',v:35,a:10.5,g:1,m:3.4,arm:2.9,price:75000,paint:'#a5281c',rust:.1},
  akrep:{n:'Akrep R',k:'Pistten kaçmış',v:57,a:19,g:1.25,m:.95,arm:1.15,price:85000,paint:'#e8c51a',rust:0},
  otobus:{n:'Otobüs',k:'Kırk kişilik balyoz',build:'bus',v:34,a:9.6,g:.98,m:4.6,arm:3.6,price:100000,paint:'#1f6f5c',rust:0},
  monster:{n:'Canavar',k:'Arabaların üstünden geçen monster truck',model:'dag',v:37,a:13,g:1.25,m:3.2,arm:3.4,price:120000,paint:'#3f9a2c',rust:0,lift:.74,big:.80},
  falkon:{n:'Falkon V12',k:'On iki silindirli çekiç',v:61,a:20.5,g:1.22,m:1.3,arm:1.5,price:160000,paint:'#a31515',rust:0},
  nebula:{n:'Nebula Zero',k:'Yola inmiş uçak',v:66,a:23,g:1.28,m:1.35,arm:1.7,price:240000,paint:'#2a2f3a',rust:0}
};
/* only in traffic */
const NPC={taksi:{n:'Taksi',model:'halk',top:'taksi',arm:1,rust:0,paint:'#e6ac12'},polis:{n:'Polis',model:'volt',top:'polis',arm:1.5,rust:0,paint:'#eceff1'},ambulans:{n:'Ambulans',model:'dolmus',top:'ambulans',arm:1.5,rust:0,paint:'#f2f2ee'},karpuz:{n:'Karpuzcu',model:'kasa',load:1,arm:1.55,rust:.2,paint:'#2b4a7d'}};
const NAMES={hood:'Kaput',bumpF:'Ön tampon',bumpR:'Arka tampon',lid:'Bagaj',door:'Kapı',fend:'Çamurluk',roof:'Tavan yükü',ex:'Egzoz',wing:'Rüzgarlık',skirt:'Marşpiyel',arcF:'Çamurluk eki',arcR:'Çamurluk eki'};

/* a tiny noise for crumpling */
const hs=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^(n>>>13),1103515245);return ((n^(n>>>16))>>>0)/4294967296};
export function noise3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let f=x-i,g=y-j,h=z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h);
  return mix(mix(mix(hs(i,j,k),hs(i+1,j,k),f),mix(hs(i,j+1,k),hs(i+1,j+1,k),f),g),mix(mix(hs(i,j,k+1),hs(i+1,j,k+1),f),mix(hs(i,j+1,k+1),hs(i+1,j+1,k+1),f),g),h)}

/* what all undamaged copies of a piece share: one buffer on the graphics card, however many cars there are */
const sheets=new WeakMap();
function sheet(p){let s=sheets.get(p);if(!s){const n=p.pos.length/3,q={...p,dmg:new Float32Array(n),wear:new Float32Array(n*2)},g=geometry(q);g.computeBoundingBox();sheets.set(p,s={p:q,g,f:p.f||null})}return s}
/* triangles that may still be smoothed in this picture: a pile-up is spread over a few of them */
export const FL={n:1e9};
/* one piece of sheet metal. It gets points of its own with the first dent */
export class Shell{
  constructor(p,mat,o={}){
    const s=this.s=sheet(p);this.p=s.p;this.o=p.pos;this.n0=p.nor;this.mesh=new T.Mesh(s.g,mat);this.mesh.castShadow=!o.noShadow;this.mesh.receiveShadow=true;this.soft=o.soft||1;this.bb=s.g.boundingBox;this.touched=this.own=false;
  }
  open(){if(this.own)return;this.own=true;const a=this.s.p,b=this.s.g,p=this.p={...a,pos:a.pos.slice(),nor:a.nor.slice(),dmg:a.dmg.slice(),wear:a.wear.slice()},g=new T.BufferGeometry(),A=(n,v,k)=>g.setAttribute(n,new T.BufferAttribute(v,k));A('position',p.pos,3);A('normal',p.nor,3);g.setAttribute('color',b.attributes.color);g.setAttribute('aPro',b.attributes.aPro);A('aWear',p.wear,2);A('aDmg',p.dmg,1);g.setIndex(b.index);g.boundingSphere=b.boundingSphere.clone();g.boundingSphere.radius+=.5;this.mesh.geometry=g}
  /* the shared buffers must survive */
  free(){if(!this.own)return;const g=this.mesh.geometry;g.deleteAttribute('color');g.deleteAttribute('aPro');g.setIndex(null);g.dispose();this.own=false}
  /* as good as new */
  mend(){this.free();this.p=this.s.p;this.mesh.geometry=this.s.g;this.touched=false}
  /* h: where, d: push direction, s: depth in metres, r: how wide, cap: how much a point may move in all */
  hit(h,d,s,r,cap=.6,off=null,sd=0){
    let {pos,dmg}=this.p;const o=this.o,ox=off?off.x:0,oy=off?off.y:0,oz=off?off.z:0;let any=false;
    if(h.x<this.bb.min.x+ox-r||h.x>this.bb.max.x+ox+r||h.y<this.bb.min.y+oy-r-.4||h.y>this.bb.max.y+oy+r+.4||h.z<this.bb.min.z+oz-r-.3||h.z>this.bb.max.z+oz+r+.3)return false;
    s*=this.soft;const deep=.34+s*.9;
    for(let i=0,n=pos.length;i<n;i+=3){
      const x=pos[i]+ox-h.x,y=pos[i+1]+oy-h.y,z=pos[i+2]+oz-h.z,t=x*d.x+y*d.y+z*d.z,lx=x-t*d.x,ly=(y-t*d.y)*.62,lz=z-t*d.z,l=Math.sqrt(lx*lx+ly*ly+lz*lz)/r;
      if(l>=1||t>deep*3.2||t<-1.2)continue;
      const w=(1-l*l)*(1-l*l),k=w*Math.exp(-Math.max(0,t)/deep);if(k<.02)continue;
      const X=o[i],Y=o[i+1],Z=o[i+2],nn=noise3(X*4.3+7+sd,Y*4.3+sd*.7,Z*4.3-sd),n2=noise3(X*13+sd,Y*13+5,Z*13);
      let m=s*k*(.62+.76*nn);const fold=Math.sin(t*(15+(sd%7))+nn*7+Y*4+sd)*s*k*.20*(.4+n2),N=this.n0;
      let px=pos[i]+d.x*m+N[i]*fold+(n2-.5)*s*k*.16,py=pos[i+1]+d.y*m+N[i+1]*fold+(nn-.42)*s*k*.22,pz=pos[i+2]+d.z*m+N[i+2]*fold;
      const ex=px-X,ey=py-Y,ez=pz-Z,e=Math.hypot(ex,ey,ez);if(e>cap){const q=(cap+(e-cap)*.12)/e;px=X+ex*q;py=Y+ey*q;pz=Z+ez*q}
      if(!any&&!this.own){this.open();({pos,dmg}=this.p)}pos[i]=px;pos[i+1]=py;pos[i+2]=pz;dmg[i/3]=Math.min(1,dmg[i/3]+k*Math.min(.8,s*3.2));any=true;
    }
    if(any)this.touched=true;return any;
  }
  /* wear without bending: c 0 scratches, c 1 soot */
  scrape(h,r,a,c=0,max=.9){let {pos,wear}=this.p;const b=this.bb;if(h.x<b.min.x-r||h.x>b.max.x+r||h.z<b.min.z-r*1.5||h.z>b.max.z+r*1.5)return;let any=false;for(let i=0,j=c;i<pos.length;i+=3,j+=2){if(wear[j]>=max)continue;const x=pos[i]-h.x,y=(pos[i+1]-h.y)*(c?.7:1.7),z=(pos[i+2]-h.z)*(c?1:.7),l=(x*x+y*y+z*z)/(r*r);if(l<1){if(!any&&!this.own){this.open();({pos,wear}=this.p)}wear[j]=Math.min(max,wear[j]+a*(1-l));any=true}}if(any)this.mesh.geometry.attributes.aWear.needsUpdate=true}
  flush(){
    if(!this.touched||FL.n<=0)return;this.touched=false;FL.n-=this.p.idx.length/3;const f=faces(this.p.pos,this.p.idx),a=this.s.f??=faces(this.o,this.p.idx),N=this.p.nor,n=this.n0;
    for(let i=0;i<N.length;i+=3){const x=n[i]+f[i]-a[i],y=n[i+1]+f[i+1]-a[i+1],z=n[i+2]+f[i+2]-a[i+2],l=Math.sqrt(x*x+y*y+z*z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l}
    const g=this.mesh.geometry.attributes;g.position.needsUpdate=g.normal.needsUpdate=g.aDmg.needsUpdate=true;
  }
  dispose(){this.free()}
}

/* prepared pieces of a car are kept. Files come ready cut (tools/bake.mjs) */
const prep={};
export const loadCar=id=>prep[id]??=make(id).catch(e=>{delete prep[id];throw e});
export const known=id=>made[id];
const made={};
async function make(id){
  const c=CARS[id]||NPC[id],w=await loadModel('wheels'),tyre=raw(w,'tyre'),wl=raw(w,'lod'),dress=d=>{const W=d.M.wh,wh=[];for(const f of ['F','R'])for(const s of [1,-1])wh.push(xform(wl,W[f][1]*(d.M.tw||1)*s,W[f][1],W[f][1],s*d.M.track,W[f][1],W[f][0]));
    d.flat=join([d.lod,d.P.roof,d.load,...wh]);const few=d.farLod||d.lod;d.far=geometry(join([few,c.top?d.P.roof:null,...wh]));{const f=p=>geometry({...p,dmg:new Float32Array(p.pos.length/3),wear:new Float32Array(p.pos.length/3*2)});d.wg=[f(join([d.tyre,d.rim])),f(d.rim)]}
    /* the shadow comes from the light model: one drawing instead of thirty */const g=d.shade=new T.BufferGeometry(),q=join([d.lod,c.top||d.load?d.P.roof||d.load:null]);g.setAttribute('position',new T.BufferAttribute(q.pos,3));g.setIndex(new T.BufferAttribute(q.pos.length/3<65536?Uint16Array.from(q.idx):q.idx,1));g.computeBoundingSphere();return made[id]=d};
  if(c.build){const f=c.build==='bus'?bus:truck,h=f(w),rimOnly=raw(w,'rim0'),rim=join([rimOnly,raw(w,'brake')]);return dress({id,c,lift:0,under:null,tyre,rim,rimOnly,...h,farLod:plain(f)(w)})}
  const m=await loadModel(c.model||id),M=m.meta,P={},glass=[],wh=M.wh;
  for(const k in m.P){const p=m.P[k];if(/^gl\d/.test(k)){let a=[9,9,9],b=[-9,-9,-9];for(let i=0;i<p.pos.length;i++){const k=i%3;a[k]=Math.min(a[k],p.pos[i]);b[k]=Math.max(b[k],p.pos[i])}glass.push({...p,c:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],side:b[0]-a[0]<.6})}else if(!/^(body|lod|far)$/.test(k)&&!(k==='roof'&&c.top))P[k]=p}
  if(c.top)P.roof=top(c.top,M.H-(id==='ambulans'?.02:.035),id==='taksi'?-.12:-.2);
  /* what one sees without a bonnet */
  const z=wh.F[0],y=wh.F[1]+.12,eng=[box(.5,.34,.52,0,y+.05,z,'#3a3d42',.5,.7),box(.44,.09,.46,0,y+.26,z,id==='boga'||id==='kasa'?'#a02a1c':'#202226',.45,.2),box(.98,.34,.05,0,y,z+.42,'#1a1b1e',.7,.4),box(.22,.2,.17,.44,y+.1,z+.1,'#111',.6),cyl(.09,.16,-.42,y+.12,z+.12,'#d8d4c8',.6,0),box(1.24,.05,1,0,y-.16,z,'#17181a',.9),box(.09,.12,1.1,.60,y-.02,z,'#26282c',.7,.4),box(.09,.12,1.1,-.60,y-.02,z,'#26282c',.7,.4)];
  /* flat noses have no room for a tall engine */
  const low=clamp((M.H-1.10)/.2,.62,1);for(let i=0;i<4;i++)eng.push(cyl(.028,.3,-.3,y+.16,z-.17+i*.115,'#8b8f95',.35,.9,'x',8));eng.push(cyl(.035,.72,.1,y+.3,z+.3,'#0c0c0d',.7,0,'x',8),cyl(.13,.05,0,y,z+.37,'#2a2c30',.6,.3,'z'));P.engine=low<1?xform(join(eng),1,low,1,0,y*(1-low)-.02):join(eng);
  const ri=Math.max(0,RIM.indexOf(M.rim));
  let MM=M,under=null;if(c.big){const r=c.big;MM={...M,W:1.32,H:M.H+c.lift,track:1.10,tw:1.55,wh:{F:[wh.F[0]+.06,r],R:[wh.R[0]-.06,r]}};
    /* ladder frame, axles, long springs */
    const u=[];for(const s of [1,-1]){u.push(box(.10,.16,3.5,s*.45,1.02,0,'#1b1c1f',.5,.6));for(const f of ['F','R']){const z0=MM.wh[f][0];for(const k of [-.16,.16])u.push(cyl(.055,.62,s*.66,1.08,z0+k,'#e8b31c',.35,.4),cyl(.03,.78,s*.66,1.10,z0+k,'#c9cdd0',.2,.95));u.push(box(.05,.05,1.0,s*.52,.86,z0*.62,'#c9322a',.4,.3))}}
    for(const f of ['F','R']){const z0=MM.wh[f][0];u.push(cyl(.075,1.9,0,r,z0,'#2a2c30',.45,.7,'x'),cyl(.2,.26,.1,r,z0,'#2a2c30',.45,.7,'z'))}under=join(u)}
  return dress({id,c,M:MM,under,lift:c.lift||0,P,body:raw(m,'body'),glass,tyre,rimOnly:rimOf(w,ri),rim:join([rimOf(w,ri),raw(w,'brake')]),lod:raw(m,'lod'),farLod:raw(m,'far'),load:c.load?melons():null});
}

const V=()=>new T.Vector3();
const HINGE={hood:b=>[0,b.max.y,b.min.z],lid:b=>[0,b.max.y,b.max.z],bumpF:b=>[b.max.x*.8,(b.min.y+b.max.y)/2,b.max.z-.3],bumpR:b=>[b.min.x*.8,(b.min.y+b.max.y)/2,b.min.z+.3],door:b=>[(b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,b.max.z],fend:b=>[(b.min.x+b.max.x)/2,b.max.y,b.min.z]},HP={hood:60,lid:55,bumpF:42,bumpR:42,door:50,fend:65,roof:30,ex:35,wing:40,skirt:42,arcF:46,arcR:46},LIGHT=/^(fend|roof|ex|wing|skirt|arc)/;
/* a car with chosen parts is put together once and kept for a while */
const own=[];export async function fitted(d,look,far){if(!look||!GEO.some(s=>look[s]))return d;const k=(far?'u':'')+d.id+GEO.map(s=>look[s]||0).join();let e=own.find(e=>e.k===k);if(e){own.splice(own.indexOf(e),1);own.push(e);return e.d}e={k,d:kit(d,look,await loadModel('wheels'),far)};own.push(e);if(own.length>9){const o=own.shift().d;for(const g of o.geo)g.dispose();for(const p of o.piece)sheets.get(p)?.g.dispose()}return e.d}
/* light under the car */
const glowG=new T.BufferGeometry();glowG.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,0,-.5,-.5,0,.5,.5,0,.5,.5,0,-.5]),3));glowG.setIndex([0,1,2,0,2,3]);
function glow(M,c){const w=M.W+.85,l=(M.L[1]-M.L[0])/2+.8,m=new T.Mesh(glowG,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uC:{value:new T.Color(c)},uNight:G.uNight,uB:{value:new T.Vector4(w,l,M.W-.12,(M.L[1]-M.L[0])/2-.15)},uOn:{value:1}},vertexShader:'varying vec2 v;uniform vec4 uB;void main(){v=position.xz*2.*uB.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*2.*uB.x,position.y,position.z*2.*uB.y,1.);}',fragmentShader:'precision highp float;varying vec2 v;uniform vec4 uB;uniform vec3 uC;uniform float uNight,uOn;void main(){vec2 q=abs(v)-uB.zw;float d=length(max(q,0.))+min(max(q.x,q.y),0.),e=1.-smoothstep(.45,.93,max(abs(v.x)-uB.z,abs(v.y)-uB.w)+.0);float g=exp(-max(d,0.)*4.2)*e*(1.-.35*exp(min(d,0.)*3.)*0.);gl_FragColor=vec4((uC+.06)*g*uOn*mix(.75,2.6,uNight),1.);}'}));m.position.y=.045;m.renderOrder=2;m.frustumCulled=false;return m}
export class Car{
  /* o.lean: the shadow is cast by the light model instead of every single piece */
  constructor(d,o={}){
    this.d=d;this.id=d.id;this.root=new T.Group();this.body=new T.Group();this.root.add(this.body);this.body.position.y=d.lift||0;const c=d.c;this.lean=!!o.lean;this.hold=0;this.gone=false;
    this.mat=carMat({paint:o.paint||c.paint,rust:o.rust??c.rust});this.gmat=carMat({glass:true});this.u=this.mat.userData.u;this.repaint(o.look);this.u.uTyI.value=d.inner||.7;
    if(d.under){const m=new T.Mesh(sheet(d.under).g,this.mat);m.castShadow=true;this.root.add(m)}
    if(this.lean){const m=this.sm=new T.Mesh(d.shade,shadeMat());m.castShadow=true;this.body.add(m)}
    this.core=new Shell(d.body,this.mat,{noShadow:this.lean});this.body.add(this.core.mesh);this.engine=new Shell(d.P.engine,this.mat,{noShadow:this.lean});this.body.add(this.engine.mesh);this.panels=[];this.wins=[];this.wheels=[];
    for(const k in d.P)if(k!=='engine'&&d.P[k]?.idx.length)this.panels.push(this.panel(k));
    for(const g of d.glass){const s=new Shell(g,this.gmat,{noShadow:true});s.mesh.renderOrder=3;this.body.add(s.mesh);this.wins.push({s,c:new T.Vector3(...g.c),hp:22,side:g.side,on:true})}
    const W=d.M.wh;for(const f of ['F','R'])for(const s of [1,-1]){const r=W[f][1],g=new T.Group();g.position.set(s*d.M.track,r,W[f][0]);this.root.add(g);const w={g,x:s*d.M.track,y:r,z:W[f][0],r,s,f:f==='F',hp:100,on:true,flat:false,cam:0,toe:0,dx:0,dz:0,susp:0,spin:0};this.wheel(w);this.wheels.push(w)}
    this.L=[d.M.L[0],d.M.L[1]];this.half=new T.Vector3(d.M.W,d.M.H/2,(d.M.L[1]-d.M.L[0])/2);
    this.eng=100;this.soft=1;this.armor=o.armor||c.arm;this.crush=0;this.jobs=[];this.onPart=null;this.onGlass=null;this.root.updateMatrixWorld(true);
  }
  repaint(look){dressPaint(this.u,look,this.d.c.paint,this.d.c.rust,this.d.M);dressGlass(this.gmat.userData.u,look);const n=NEON[look?.nl||0]?.[1];if(this.neon){this.root.remove(this.neon);this.neon.material.dispose();this.neon=null}if(n)this.root.add(this.neon=glow(this.d.M,n));const c=!!CALC[look?.bc||0]?.[1];if(c!==!!this.cal){this.cal=c;for(const w of this.wheels||[])this.brake(w)}}
  brake(w){if(w.cal){w.g.remove(w.cal);w.cal=null}if(!this.cal)return;const m=w.cal=new T.Mesh(caliper(),this.mat),r=w.r;m.scale.set(w.s*r*(this.d.M.tw||1)*.9,r,r*(w.f?-1:1));m.castShadow=false;w.g.add(m)}
  panel(k){const q=k.replace(/\d?[LR]$/,''),t=k.startsWith('bump')?k:q,s=new Shell(this.d.P[k],this.mat,{soft:k==='ex'?.4:1.05,noShadow:this.lean}),b=this.d.P[k].hb||s.bb,c=b.getCenter(V()),g=new T.Group(),piv=HINGE[t]?new T.Vector3(...HINGE[t](b)):c.clone(),hp=HP[t]||35;g.position.copy(piv);s.mesh.position.copy(piv).negate();g.add(s.mesh);this.body.add(g);return {k,name:NAMES[t]||k,s,g,piv,c,hp,max:hp,st:0,t:0,a:0,va:0}}
  wheel(w){const sp=w.sp=new T.Group(),m=w.m=new T.Mesh(this.d.wg[0],this.mat);m.scale.set(w.r*(this.d.M.tw||1),w.r,w.r);m.castShadow=true;sp.add(m);if(w.s<0)sp.rotation.y=Math.PI;w.g.add(sp);w.g.visible=true;this.brake(w)}
  /* the tyre is gone, the rim stays */
  burst(w){w.flat=true;w.m.geometry=this.d.wg[1]}
  /* repair on the road: everything is back in its place */
  repair(k=1){this.jobs=[];this.core.mend();this.engine.mend();this.panels=this.panels.map(p=>{if(p.st===2)return this.panel(p.k);p.s.mend();p.g.rotation.set(0,0,0);p.g.position.copy(p.piv);p.hp=p.max;p.st=p.t=p.a=p.va=0;return p});for(const w of this.wins){w.on=true;w.hp=22;w.s.mend();w.s.mesh.visible=true}
    for(const w of this.wheels){if(!w.on)this.wheel(w);else w.m.geometry=this.d.wg[0];w.on=true;w.flat=false;w.hp=100;w.cam=w.toe=w.dx=w.dz=0}this.eng=Math.min(100,this.eng+(100-this.eng)*k);this.crush=0;this.root.updateMatrixWorld(true)}
  /* h, d in the car's own space; v closing speed in m/s; k how heavy the other side is. returns what happened */
  smash(h,d,v,k=1,w=1){
    /* energy grows with the square of the speed: a touch scratches, a knock dents, a real crash folds the car */
    /* looks and life are two things: tk only says how much of it the engine and the wheels feel */const A=this.armor,tk=this.soft*Math.pow(A,.3),e=v*Math.sqrt(k),s=(e<4?e*.003:Math.min(.6,.012+(e-4)*.027))/Math.pow(A,.4)*(w<.6?1.35:1),r=(.32+Math.min(1.05,v*.036))*w,dm=Math.min(42,v*v/19*k)/A,bd=v<5?dm:Math.min(110,v*v/8.5*Math.sqrt(k))/Math.pow(A,.6),sd=Math.random()*50;
    this.wear(h,.35+Math.min(.6,v*.03),.25+v*.04);if(v<2.2)return {s:0,lost:[],glass:0,dm:0};this.crush+=s;
    /* the bending itself may take two or three pictures, what breaks is known at once */const H=h.clone(),D0=d.clone();this.jobs.push([this.core,H,D0,s,r,Math.abs(h.z)>1?.66:.32,null,sd]);if(h.z>.6)this.jobs.push([this.engine,H,D0,s*.6,r,.34,null,sd]);
    const out={s,dm,lost:[],wheel:null,glass:0};
    for(const p of this.panels){if(p.st===2)continue;const D=p.c.distanceTo(h);const b=p.s.bb,q=Math.hypot(Math.max(b.min.x-h.x,0,h.x-b.max.x),Math.max(b.min.y-h.y,0,h.y-b.max.y)*.6,Math.max(b.min.z-h.z,0,h.z-b.max.z));this.jobs.push([p.s,H,D0,s*1.1,r,.75,null,sd]);
      const near=clamp(1-q/.95,0,1);if(near>0){p.hp-=bd*(1.5*near+.15)*(p.k==='ex'?.6:1);if(p.hp<=0&&p.st===0&&v>5){if(LIGHT.test(p.k)||p.hp<-p.max*.5)out.lost.push(this.detach(p));else{p.st=1;p.t=0}}else if(p.st===1&&bd*near>7)out.lost.push(this.detach(p))}
      else if(D<2.4&&bd>40){p.hp-=bd*.12;if(p.hp<=0&&p.st===0){p.st=1;p.t=0}}}
    for(const w of this.wins){if(!w.on)continue;this.jobs.push([w.s,H,D0,s*.5,r*1.2,.12]);const D=w.c.distanceTo(h),near=clamp(1.75-D*.8,0,1.3);if(dm>1.6&&near>.05||dm>30){w.hp-=bd*.6*(near*.95+.12);w.s.open();const a=w.s.p.dmg,am=clamp(1-w.hp/22,0,.75);for(let i=0;i<a.length;i++){a[i]=Math.max(a[i],am)}w.s.mesh.geometry.attributes.aDmg.needsUpdate=true;if(w.hp<=0){w.on=false;w.s.mesh.visible=false;out.glass++;this.onGlass?.(w)}}}
    for(const w of this.wheels){if(!w.on)continue;const D=Math.hypot(w.x-h.x,w.z-h.z);if(D<1.25){const n=1-D/1.25;w.hp-=dm*(1.9*n+.15)*tk;w.cam=clamp(Math.max(Math.abs(w.cam),(100-w.hp)*.0045)+bd*n*.0022,0,.42)*w.s;w.toe+=(Math.random()-.5)*.012*bd*n;w.toe=clamp(w.toe,-.3,.3);w.dz=clamp(w.dz+d.z*s*n*.6,-.2,.2);w.dx=clamp(w.dx+d.x*s*n*.4,-.1,.1);if(w.hp<38&&!w.flat){this.burst(w);out.flat=w}if(w.hp<=0){w.on=false;out.wheel=w;this.onWheel?.(w)}}}
    const front=clamp((h.z-.2)/1.3,0,1);this.eng=Math.max(0,this.eng-dm*.34*front*tk);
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
  flush(){while(this.jobs.length&&FL.n>0){const [s,...a]=this.jobs.shift();FL.n-=60+(s.hit(...a)?s.p.idx.length/4:0)}
    this.core.flush();this.engine.flush();for(const p of this.panels)p.s.flush();for(const w of this.wins)if(w.on)w.s.flush()}
  pose(steer,v,dt){
    for(const w of this.wheels){if(!w.on){w.g.visible=false;continue}w.spin+=v/w.r*dt;const wob=(1-w.hp/100)*.09*Math.sin(w.spin);w.g.position.set(w.x+w.dx,w.y+w.susp-(w.flat?.0:0),w.z+w.dz);w.g.rotation.set(0,(w.f?steer:0)+w.toe+wob,-w.cam+wob*.6);w.sp.rotation.x=w.s>0?w.spin:-w.spin}
  }
  wheelsLeft(){return this.wheels.filter(w=>w.on).length}
  health(){let s=this.eng*.5;for(const w of this.wheels)s+=Math.max(0,w.hp)*.125;return s}
  /* loose parts still lying on the road keep the paint: the last one gives it back */
  drop(){if(this.gone&&!this.hold&&this.mat){freeMat(this.mat);freeMat(this.gmat);this.mat=this.gmat=null}}
  dispose(){if(this.gone)return;this.gone=true;this.jobs=[];this.core.dispose();this.engine.dispose();for(const p of this.panels)if(p.st<2)p.s.dispose();for(const w of this.wins)w.s.dispose();this.drop()}
}
