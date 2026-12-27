// Cars that really come apart: panels, glass, wheels, crumpling metal
import {T,G,dressPaint,dressGlass,CALC,NEON,carMat,freeMat,shadeMat,clamp,mix} from './gfx.js';
import {loadModel,raw,join,bytes,geometry,box,cyl,xform} from './models.js';
import {truck,bus,plain,top,melons} from './heavy.js';
import {faces,lite} from './unpack.js';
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
const sheets=new WeakMap();let zero=new Float32Array(4e4);
const boxOf=p=>{const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<p.pos.length;i++){const k=i%3,v=p.pos[i];if(v<a[k])a[k]=v;if(v>b[k])b[k]=v}const min=new T.Vector3(...a),max=new T.Vector3(...b);return {min,max,getCenter:v=>v.copy(min).add(max).multiplyScalar(.5)}};
function sheet(p){let s=sheets.get(p);if(!s){const n=p.pos.length/3;if(zero.length<n*2)zero=new Float32Array(n*3);sheets.set(p,s={p:{...p,dmg:zero.subarray(0,n),wear:zero.subarray(0,n*2)},f:p.f||null,bb:boxOf(p),get g(){return this._g??=geometry(p)}})}return s}
/* triangles that may still be smoothed in this picture: a pile-up is spread over a few of them */
export const FL={n:1e9};
const at=(a,k,n)=>new T.BufferAttribute(a,k,n),wet=a=>a.setUsage(T.DynamicDrawUsage),IX=(n,l)=>n<65536?new Uint16Array(l):new Uint32Array(l);
/* everything on a car is drawn as 'one of one', like the wheels are four of four: a material that jumps between single and repeated things has to look up its program every time */
export const one=(g,m)=>{const o=new T.InstancedMesh(g,m,1);o.boundingSphere=g.boundingSphere;return o};
/* ---------- all pieces of a car in one buffer: one drawing instead of thirty ----------
   the list of triangles holds every piece twice, in full and light (unpack.js, lite) for the distance */
export function bundle(parts,keep){
  const q=join(parts),b=bytes(q),L=[];let v=0,n=0,m=0;for(const p of parts){const l=p.li??=lite(p);L.push({v0:v,v:p.pos.length/3,i0:n,i:p.idx.length,l0:m,l:l.length,li:l,p});v+=p.pos.length/3;n+=p.idx.length;m+=l.length}
  const ix=IX(v,n+m);for(const e of L){for(let i=0;i<e.i;i++)ix[e.i0+i]=e.p.idx[i]+e.v0;for(let i=0;i<e.l;i++)ix[n+e.l0+i]=e.li[i]+e.v0;/* the pieces look into the big buffer, nothing is kept twice */if(!keep){e.p.pos=q.pos.subarray(e.v0*3,(e.v0+e.v)*3);e.p.nor=q.nor.subarray(e.v0*3,(e.v0+e.v)*3);e.p.col=q.col.subarray(e.v0*3,(e.v0+e.v)*3);e.p.pro=q.pro.subarray(e.v0*4,(e.v0+e.v)*4)}}
  const k={L,v,n,m,pos:q.pos,N:b.N,C:b.C,Q:b.Q,ix,col:at(b.C,4,true),pro:at(b.Q,4,true),index:at(ix,1),free:[],use:0};k.g=pair(k,at(q.pos,3),at(b.N,4,true));return k}
/* full and light version over the same corners */
function pair(k,pos,nor,dw){const g=[0,1].map(()=>{const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',nor);g.setAttribute('color',k.col);g.setAttribute('aPro',k.pro);if(dw)g.setAttribute('aDmg',dw);g.setIndex(k.index);return g});g[0].setDrawRange(0,k.n);g[1].setDrawRange(k.n,k.m);g[0].computeBoundingSphere();g[0].boundingSphere.radius+=.4;g[1].boundingSphere=g[0].boundingSphere;return g}
/* the shared buffers must survive */
const drop=g=>{for(const q of g){for(const a of ['color','aPro'])q.deleteAttribute(a);q.setIndex(null);q.dispose()}};
export function unbundle(k){k.dead=true;if(!k.use)for(const g of [k.g,...k.free.map(o=>o.g)])for(const q of g)q.dispose()}
class Bundle{
  constructor(k,mat){this.k=k;k.use++;this.far=0;this.o=null;this.on=new Uint8Array(k.L.length).fill(1);this.mesh=one(k.g[0],mat);this.mesh.receiveShadow=true}
  /* 1: light version */
  lod(f){if(f!==this.far){this.far=f;this.mesh.geometry=(this.o||this.k).g[f]}}
  /* buffers of its own, from the first dent on. Used again by the next wreck of the same model */
  open(){if(this.o)return this.o;const k=this.k;let o=k.free.pop();if(o){o.pos.set(k.pos);o.N.set(k.N);o.W.fill(0);o.dmg.fill(0);o.wear.fill(0);for(const a of [o.aP,o.aN,o.aW]){a.clearUpdateRanges();a.addUpdateRange(0,a.array.length);a.needsUpdate=true}}
    else{o={pos:k.pos.slice(),N:k.N.slice(),W:new Uint8Array(k.v*4),dmg:new Float32Array(k.v),wear:new Float32Array(k.v*2),ix:null};o.aP=wet(at(o.pos,3));o.aN=wet(at(o.N,4,true));o.aW=wet(at(o.W,4,true));o.g=pair(k,o.aP,o.aN,o.aW)}
    this.o=o;this.mesh.geometry=o.g[this.far];return o}
  view(i,p){const o=this.open(),{v0,v}=this.k.L[i],e=v0+v;return {...p,pos:o.pos.subarray(v0*3,e*3),N:o.N.subarray(v0*4,e*4),W:o.W.subarray(v0*4,e*4),dmg:o.dmg.subarray(v0,e),wear:o.wear.subarray(v0*2,e*2)}}
  /* this piece has changed: b bent, else only scratched */
  up(i,b){const o=this.o,{v0,v}=this.k.L[i];for(const [a,n] of b?[[o.aP,3],[o.aN,4],[o.aW,4]]:[[o.aW,4]]){if(a.updateRanges.length>60){a.clearUpdateRanges();a.addUpdateRange(0,a.array.length)}else a.addUpdateRange(v0*n,v*n);a.needsUpdate=true}}
  /* a piece that hangs loose, is gone or broken leaves the list */
  show(i,v){v=v?1:0;if(this.on[i]===v)return;this.on[i]=v;const k=this.k,o=this.open();if(!o.ix)o.ix=wet(at(new k.ix.constructor(k.ix.length),1));const X=o.ix.array;let n=0,m=0;k.L.forEach((e,j)=>{if(!this.on[j])return;X.set(k.ix.subarray(e.i0,e.i0+e.i),n);n+=e.i;X.set(k.ix.subarray(k.n+e.l0,k.n+e.l0+e.l),k.n+m);m+=e.l});o.ix.needsUpdate=true;o.g[0].setIndex(o.ix);o.g[1].setIndex(o.ix);o.g[0].setDrawRange(0,n);o.g[1].setDrawRange(k.n,m);this.mesh.visible=n>0}
  mend(){const o=this.o,k=this.k;this.on.fill(1);this.mesh.visible=true;if(!o)return;this.o=null;this.mesh.geometry=k.g[this.far];o.g[0].setIndex(k.index);o.g[1].setIndex(k.index);o.g[0].setDrawRange(0,k.n);o.g[1].setDrawRange(k.n,k.m);if(k.free.length<3&&!k.dead)k.free.push(o);else drop(o.g)}
  dispose(){this.mend();this.mesh.dispose();if(--this.k.use===0&&this.k.dead)unbundle(this.k)}
}
/* one piece of sheet metal: alone, or a part of a bundle until it comes off. It gets points of its own with the first dent */
export class Shell{
  constructor(p,mat,o={}){
    const s=this.s=sheet(p);this.p=s.p;this.o=p.pos;this.n0=p.nor;this.soft=o.soft||1;this.bb=s.bb;this.touched=this.own=this.rub=false;this.mat=mat;this.dark=!!o.noShadow;
    if(o.bt){this.bt=o.bt;this.i=o.i;this.mesh=null}else this.skin(s.g)
  }
  skin(g){this.mesh=one(g,this.mat);this.mesh.castShadow=!this.dark;this.mesh.receiveShadow=true}
  open(){if(this.own)return;this.own=true;if(this.bt){this.p=this.bt.view(this.i,this.s.p);return}const a=this.s.p,b=this.s.g,n=a.pos.length/3,p=this.p={...a,pos:a.pos.slice(),N:b.attributes.normal.array.slice(),W:new Uint8Array(n*4),dmg:new Float32Array(n),wear:new Float32Array(n*2)},g=new T.BufferGeometry();g.setAttribute('color',b.attributes.color);g.setAttribute('aPro',b.attributes.aPro);this.clothe(g,p);g.setIndex(b.index);g.boundingSphere=b.boundingSphere.clone();g.boundingSphere.radius+=.5;this.mesh.geometry=g;this.mesh.boundingSphere=g.boundingSphere}
  clothe(g,p){g.setAttribute('position',at(p.pos,3));g.setAttribute('normal',at(p.N,4,true));g.setAttribute('aDmg',at(p.W,4,true))}
  /* out of the bundle: a thing of its own from now on */
  cut(){const b=this.bt;if(!b)return;this.flush(1);const q=b.view(this.i,this.s.p),{v0,v}=b.k.L[this.i],p={...q};for(const k of ['pos','N','W','dmg','wear'])p[k]=q[k].slice();b.show(this.i,false);const g=new T.BufferGeometry();g.setAttribute('color',at(b.k.C.slice(v0*4,(v0+v)*4),4,true));g.setAttribute('aPro',at(b.k.Q.slice(v0*4,(v0+v)*4),4,true));this.clothe(g,p);g.setIndex(at(IX(v,0).constructor.from(p.idx),1));g.computeBoundingSphere();g.boundingSphere.radius+=.3;this.bt=null;this.p=p;this.own=true;this.skin(g)}
  show(v){if(this.bt)this.bt.show(this.i,v);else this.mesh.visible=v}
  /* the shared buffers must survive */
  free(){if(!this.own||this.bt)return;const g=this.mesh.geometry;if(this.s._g&&g.attributes.color===this.s._g.attributes.color){g.deleteAttribute('color');g.deleteAttribute('aPro');g.setIndex(null)}g.dispose();this.own=false}
  /* as good as new */
  mend(){this.free();this.own=this.touched=this.rub=false;this.p=this.s.p;if(!this.bt)this.mesh.geometry=this.s.g}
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
  scrape(h,r,a,c=0,max=.9){let {pos,wear}=this.p;const b=this.bb;if(h.x<b.min.x-r||h.x>b.max.x+r||h.z<b.min.z-r*1.5||h.z>b.max.z+r*1.5)return;let any=false;for(let i=0,j=c;i<pos.length;i+=3,j+=2){if(wear[j]>=max)continue;const x=pos[i]-h.x,y=(pos[i+1]-h.y)*(c?.7:1.7),z=(pos[i+2]-h.z)*(c?1:.7),l=(x*x+y*y+z*z)/(r*r);if(l<1){if(!any&&!this.own){this.open();({pos,wear}=this.p)}wear[j]=Math.min(max,wear[j]+a*(1-l));any=true}}if(any)this.rub=true}
  flush(all){
    const bent=this.touched&&(all||FL.n>0);if(!bent&&!this.rub)return;const p=this.p;
    if(bent){this.touched=false;FL.n-=p.idx.length/3;const f=faces(p.pos,p.idx),a=this.s.f??=faces(this.o,p.idx),N=p.N,n=this.n0;
      for(let i=0,j=0;i<n.length;i+=3,j+=4){const x=n[i]+f[i]-a[i],y=n[i+1]+f[i+1]-a[i+1],z=n[i+2]+f[i+2]-a[i+2],l=127/(Math.sqrt(x*x+y*y+z*z)||1);N[j]=Math.round(x*l);N[j+1]=Math.round(y*l);N[j+2]=Math.round(z*l)}}
    this.rub=false;{const W=p.W,d=p.dmg,w=p.wear;for(let i=0,j=0;i<d.length;i++,j+=4){W[j]=d[i]*255+.5;W[j+1]=w[i*2]*255+.5;W[j+2]=w[i*2+1]*255+.5}}
    if(this.bt)this.bt.up(this.i,bent);else{const g=this.mesh.geometry.attributes;g.aDmg.needsUpdate=true;if(bent)g.position.needsUpdate=g.normal.needsUpdate=true}
  }
  dispose(){this.free();this.mesh?.dispose()}
}

/* prepared pieces of a car are kept. Files come ready cut (tools/bake.mjs) */
const prep={};let lodWheel=null;
const solid=d=>Object.keys(d.P).filter(k=>k!=='engine'&&d.P[k]?.idx.length);
/* paint and glass of a model, each as one buffer */
export function packs(d,keep){d.keys=solid(d);d.paintB=bundle([d.body,d.P.engine,...d.keys.map(k=>d.P[k])],keep);d.glassB=bundle(d.glass,keep)}
export const loadCar=id=>prep[id]??=make(id).catch(e=>{delete prep[id];throw e});
export const known=id=>made[id];
const made={};
async function make(id){
  const c=CARS[id]||NPC[id],w=await loadModel('wheels'),tyre=raw(w,'tyre'),wl=raw(w,'lod'),dress=d=>{const W=d.M.wh,wh=[];for(const f of ['F','R'])for(const s of [1,-1])wh.push(xform(wl,W[f][1]*(d.M.tw||1)*s,W[f][1],W[f][1],s*d.M.track,W[f][1],W[f][0]));
    d.flat=join([d.lod,d.P.roof,d.load,...wh]);const few=d.farLod||d.lod;d.far=geometry(join([few,c.top?d.P.roof:null,...wh]));d.wg=[geometry(join([d.tyre,d.rim])),geometry(d.rim)];d.wl=lodWheel??=geometry(wl);
    /* the shadow comes from the light model: one drawing instead of thirty */const g=d.shade=new T.BufferGeometry(),q=join([d.lod,c.top||d.load?d.P.roof||d.load:null]);g.setAttribute('position',new T.BufferAttribute(q.pos,3));g.setIndex(new T.BufferAttribute(q.pos.length/3<65536?Uint16Array.from(q.idx):q.idx,1));g.computeBoundingSphere();packs(d);return made[id]=d};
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

const V=()=>new T.Vector3(),WM=new T.Matrix4(),WS=new T.Vector3();
const HINGE={hood:b=>[0,b.max.y,b.min.z],lid:b=>[0,b.max.y,b.max.z],bumpF:b=>[b.max.x*.8,(b.min.y+b.max.y)/2,b.max.z-.3],bumpR:b=>[b.min.x*.8,(b.min.y+b.max.y)/2,b.min.z+.3],door:b=>[(b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,b.max.z],fend:b=>[(b.min.x+b.max.x)/2,b.max.y,b.min.z]},HP={hood:60,lid:55,bumpF:42,bumpR:42,door:50,fend:65,roof:30,ex:35,wing:40,skirt:42,arcF:46,arcR:46},LIGHT=/^(fend|roof|ex|wing|skirt|arc)/;
/* a car with chosen parts is put together once and kept for a while */
const own=[];export async function fitted(d,look,far){if(!look||!GEO.some(s=>look[s]))return d;const k=(far?'u':'')+d.id+GEO.map(s=>look[s]||0).join();let e=own.find(e=>e.k===k);if(e){own.splice(own.indexOf(e),1);own.push(e);return e.d}e={k,d:kit(d,look,await loadModel('wheels'),far)};if(e.d.fresh)packs(e.d,true);own.push(e);if(own.length>9){const o=own.shift().d;for(const g of o.geo)g.dispose();for(const p of o.piece)sheets.get(p)?._g?.dispose();if(o.fresh){unbundle(o.paintB);unbundle(o.glassB)}}return e.d}
/* light under the car */
const glowG=new T.BufferGeometry();glowG.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,0,-.5,-.5,0,.5,.5,0,.5,.5,0,-.5]),3));glowG.setIndex([0,1,2,0,2,3]);
function glow(M,c){const w=M.W+.85,l=(M.L[1]-M.L[0])/2+.8,m=new T.Mesh(glowG,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uC:{value:new T.Color(c)},uNight:G.uNight,uB:{value:new T.Vector4(w,l,M.W-.12,(M.L[1]-M.L[0])/2-.15)},uOn:{value:1}},vertexShader:'varying vec2 v;uniform vec4 uB;void main(){v=position.xz*2.*uB.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*2.*uB.x,position.y,position.z*2.*uB.y,1.);}',fragmentShader:'precision highp float;varying vec2 v;uniform vec4 uB;uniform vec3 uC;uniform float uNight,uOn;void main(){vec2 q=abs(v)-uB.zw;float d=length(max(q,0.))+min(max(q.x,q.y),0.),e=1.-smoothstep(.45,.93,max(abs(v.x)-uB.z,abs(v.y)-uB.w)+.0);float g=exp(-max(d,0.)*4.2)*e*(1.-.35*exp(min(d,0.)*3.)*0.);gl_FragColor=vec4((uC+.06)*g*uOn*mix(.75,2.6,uNight),1.);}'}));m.position.y=.045;m.renderOrder=2;m.frustumCulled=false;return m}
export class Car{
  /* o.lean: the shadow is cast by the light model instead of every single piece */
  constructor(d,o={}){
    this.d=d;this.id=d.id;this.root=new T.Group();this.body=new T.Group();this.root.add(this.body);this.body.position.y=d.lift||0;const c=d.c;this.lean=!!o.lean;this.hold=0;this.gone=false;
    this.mat=carMat({paint:o.paint||c.paint,rust:o.rust??c.rust});this.gmat=carMat({glass:true});this.u=this.mat.userData.u;this.repaint(o.look);this.u.uTyI.value=d.inner||.7;
    if(d.under){const m=this.um=one(sheet(d.under).g,this.mat);m.castShadow=true;this.root.add(m)}
    if(this.lean){const m=this.sm=one(d.shade,shadeMat());m.castShadow=true;this.body.add(m)}
    /* one drawing for the paint, one for the glass, one for the wheels */
    this.bat=new Bundle(d.paintB,this.mat);this.bat.mesh.castShadow=!this.lean;this.bag=new Bundle(d.glassB,this.gmat);this.bag.mesh.renderOrder=3;this.body.add(this.bat.mesh,this.bag.mesh);
    this.core=new Shell(d.body,this.mat,{bt:this.bat,i:0});this.engine=new Shell(d.P.engine,this.mat,{bt:this.bat,i:1});this.panels=d.keys.map((k,i)=>this.panel(k,i+2));this.wins=d.glass.map((g,i)=>({s:new Shell(g,this.gmat,{bt:this.bag,i,noShadow:true}),c:new T.Vector3(...g.c),hp:22,side:g.side,on:true}));this.wheels=[];
    {const w=this.wt=this.set4(d.wg[0],this.mat);w.castShadow=!this.lean;w.receiveShadow=true;if(this.lean){const s=this.ws=this.set4(d.wl,shadeMat());s.castShadow=true;s.instanceMatrix=w.instanceMatrix}this.wr=null}
    const W=d.M.wh;for(const f of ['F','R'])for(const s of [1,-1]){const r=W[f][1],g=new T.Group();g.position.set(s*d.M.track,r,W[f][0]);this.root.add(g);const w={g,x:s*d.M.track,y:r,z:W[f][0],r,s,f:f==='F',hp:100,on:true,flat:false,cam:0,toe:0,dx:0,dz:0,susp:0,spin:0};this.wheel(w);this.wheels.push(w)}this.rims();
    this.L=[d.M.L[0],d.M.L[1]];this.half=new T.Vector3(d.M.W,d.M.H/2,(d.M.L[1]-d.M.L[0])/2);
    this.eng=100;this.soft=1;this.armor=o.armor||c.arm;this.crush=0;this.jobs=[];this.onPart=null;this.onGlass=null;this.root.updateMatrixWorld(true);
  }
  repaint(look){dressPaint(this.u,look,this.d.c.paint,this.d.c.rust,this.d.M);dressGlass(this.gmat.userData.u,look);const n=NEON[look?.nl||0]?.[1];if(this.neon){this.root.remove(this.neon);this.neon.material.dispose();this.neon=null}if(n)this.root.add(this.neon=glow(this.d.M,n));const c=!!CALC[look?.bc||0]?.[1];if(c!==!!this.cal){this.cal=c;for(const w of this.wheels||[])this.brake(w)}}
  brake(w){if(w.cal){w.g.remove(w.cal);w.cal.dispose();w.cal=null}if(!this.cal)return;const m=w.cal=one(caliper(),this.mat),r=w.r;m.scale.set(w.s*r*(this.d.M.tw||1)*.9,r,r*(w.f?-1:1));m.castShadow=false;w.g.add(m)}
  /* four wheels in one drawing */
  set4(g,m){const w=new T.InstancedMesh(g,m,4);w.boundingSphere=this.bat.k.g[0].boundingSphere.clone();w.boundingSphere.radius+=.5;w.boundingSphere.center.y+=this.d.lift||0;this.root.add(w);return w}
  rims(){let n=0,k=0;const tw=this.d.M.tw||1;for(const w of this.wheels){if(!w.on)continue;w.g.updateMatrix();w.sp.updateMatrix();WM.multiplyMatrices(w.g.matrix,w.sp.matrix).scale(WS.set(w.r*tw,w.r,w.r));if(w.flat){if(!this.wr){this.wr=this.set4(this.d.wg[1],this.mat);this.wr.receiveShadow=true;this.wr.castShadow=!this.lean}this.wr.setMatrixAt(k++,WM)}else this.wt.setMatrixAt(n++,WM)}
    this.wt.count=n;this.wt.visible=n>0;this.wt.instanceMatrix.needsUpdate=true;if(this.ws){this.ws.count=n;this.ws.visible=n>0}if(this.wr){this.wr.count=k;this.wr.visible=k>0;this.wr.instanceMatrix.needsUpdate=true}}
  /* light versions in the distance: d metres from the eye, a..b where wheels and body change */
  view(d,a,b){const w=d>a*(this.wfar?.9:1),f=d>b*(this.bat.far?.92:1)?1:0;if(w!==!!this.wfar){this.wfar=w;this.wt.geometry=w?this.d.wl:this.d.wg[0]}this.bat.lod(f);this.bag.lod(f)}
  panel(k,i){const q=k.replace(/\d?[LR]$/,''),t=k.startsWith('bump')?k:q,s=new Shell(this.d.P[k],this.mat,{soft:k==='ex'?.4:1.05,noShadow:this.lean,bt:this.bat,i}),b=this.d.P[k].hb||s.bb,c=b.getCenter(V()),piv=HINGE[t]?new T.Vector3(...HINGE[t](b)):c.clone(),hp=HP[t]||35;return {k,i,name:NAMES[t]||k,s,g:null,piv,c,hp,max:hp,st:0,t:0,a:0,va:0}}
  /* only a piece that has come loose is drawn by itself, on its hinge */
  hang(p){if(p.g)return;p.s.cut();const g=p.g=new T.Group();g.position.copy(p.piv);p.s.mesh.position.copy(p.piv).negate();g.add(p.s.mesh);this.body.add(g)}
  loosen(p){this.hang(p);p.st=1;p.t=0}
  wheel(w){const sp=w.sp=new T.Group();if(w.s<0)sp.rotation.y=Math.PI;w.g.add(sp);w.g.visible=true;this.brake(w)}
  /* a wheel that rolls away on its own */
  spare(w){const m=one(this.d.wg[w.flat?1:0],this.mat);m.scale.set(w.r*(this.d.M.tw||1),w.r,w.r);m.castShadow=m.receiveShadow=true;w.sp.add(m);return m}
  /* the tyre is gone, the rim stays */
  burst(w){w.flat=true;this.rims()}
  /* repair on the road: everything is back in its place */
  repair(k=1){this.jobs=[];this.bat.mend();this.bag.mend();this.core.mend();this.engine.mend();this.panels=this.panels.map(p=>{if(p.st){if(p.st===1){this.body.remove(p.g);p.s.free()}return this.panel(p.k,p.i)}p.s.mend();p.hp=p.max;return p});for(const w of this.wins){w.on=true;w.hp=22;w.s.mend()}
    for(const w of this.wheels){if(!w.on)this.wheel(w);w.on=true;w.flat=false;w.hp=100;w.cam=w.toe=w.dx=w.dz=0}this.rims();this.eng=Math.min(100,this.eng+(100-this.eng)*k);this.crush=0;this.root.updateMatrixWorld(true)}
  /* h, d in the car's own space; v closing speed in m/s; k how heavy the other side is. returns what happened */
  smash(h,d,v,k=1,w=1){
    /* energy grows with the square of the speed: a touch scratches, a knock dents, a real crash folds the car */
    /* looks and life are two things: tk only says how much of it the engine and the wheels feel */const A=this.armor,tk=this.soft*Math.pow(A,.3),e=v*Math.sqrt(k),s=(e<4?e*.003:Math.min(.6,.012+(e-4)*.027))/Math.pow(A,.4)*(w<.6?1.35:1),r=(.32+Math.min(1.05,v*.036))*w,dm=Math.min(42,v*v/19*k)/A,bd=v<5?dm:Math.min(110,v*v/8.5*Math.sqrt(k))/Math.pow(A,.6),sd=Math.random()*50;
    this.wear(h,.35+Math.min(.6,v*.03),.25+v*.04);if(v<2.2)return {s:0,lost:[],glass:0,dm:0};this.crush+=s;
    /* the bending itself may take two or three pictures, what breaks is known at once */const H=h.clone(),D0=d.clone();this.jobs.push([this.core,H,D0,s,r,Math.abs(h.z)>1?.66:.32,null,sd]);if(h.z>.6)this.jobs.push([this.engine,H,D0,s*.6,r,.34,null,sd]);
    const out={s,dm,lost:[],wheel:null,glass:0};
    for(const p of this.panels){if(p.st===2)continue;const D=p.c.distanceTo(h);const b=p.s.bb,q=Math.hypot(Math.max(b.min.x-h.x,0,h.x-b.max.x),Math.max(b.min.y-h.y,0,h.y-b.max.y)*.6,Math.max(b.min.z-h.z,0,h.z-b.max.z));this.jobs.push([p.s,H,D0,s*1.1,r,.75,null,sd]);
      const near=clamp(1-q/.95,0,1);if(near>0){p.hp-=bd*(1.5*near+.15)*(p.k==='ex'?.6:1);if(p.hp<=0&&p.st===0&&v>5){if(LIGHT.test(p.k)||p.hp<-p.max*.5)out.lost.push(this.detach(p));else this.loosen(p)}else if(p.st===1&&bd*near>7)out.lost.push(this.detach(p))}
      else if(D<2.4&&bd>40){p.hp-=bd*.12;if(p.hp<=0&&p.st===0)this.loosen(p)}}
    for(const w of this.wins){if(!w.on)continue;this.jobs.push([w.s,H,D0,s*.5,r*1.2,.12]);const D=w.c.distanceTo(h),near=clamp(1.75-D*.8,0,1.3);if(dm>1.6&&near>.05||dm>30){w.hp-=bd*.6*(near*.95+.12);w.s.open();const a=w.s.p.dmg,am=clamp(1-w.hp/22,0,.75);for(let i=0;i<a.length;i++){a[i]=Math.max(a[i],am)}w.s.rub=true;if(w.hp<=0){w.on=false;w.s.show(false);out.glass++;this.onGlass?.(w)}}}
    for(const w of this.wheels){if(!w.on)continue;const D=Math.hypot(w.x-h.x,w.z-h.z);if(D<1.25){const n=1-D/1.25;w.hp-=dm*(1.9*n+.15)*tk;w.cam=clamp(Math.max(Math.abs(w.cam),(100-w.hp)*.0045)+bd*n*.0022,0,.42)*w.s;w.toe+=(Math.random()-.5)*.012*bd*n;w.toe=clamp(w.toe,-.3,.3);w.dz=clamp(w.dz+d.z*s*n*.6,-.2,.2);w.dx=clamp(w.dx+d.x*s*n*.4,-.1,.1);if(w.hp<38&&!w.flat){this.burst(w);out.flat=w}if(w.hp<=0){w.on=false;out.wheel=w;this.onWheel?.(w)}}}this.rims();
    const front=clamp((h.z-.2)/1.3,0,1);this.eng=Math.max(0,this.eng-dm*.34*front*tk);
    return out;
  }
  shells(){return [this.core,...this.panels.filter(p=>p.st<2).map(p=>p.s)]}
  wear(h,r,a,c=0,max=.9){for(const s of this.shells())s.scrape(h,r,a,c,max);if(c)this.engine.scrape(h,r,a,c,max)}
  detach(p){this.hang(p);p.st=2;this.onPart?.(p);return p}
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
    this.rims();
  }
  wheelsLeft(){return this.wheels.filter(w=>w.on).length}
  health(){let s=this.eng*.5;for(const w of this.wheels)s+=Math.max(0,w.hp)*.125;return s}
  /* loose parts still lying on the road keep the paint: the last one gives it back */
  drop(){if(this.gone&&!this.hold&&this.mat){freeMat(this.mat);freeMat(this.gmat);this.mat=this.gmat=null}}
  dispose(){if(this.gone)return;this.gone=true;this.jobs=[];for(const p of this.panels)if(p.st===1)p.s.dispose();this.bat.dispose();this.bag.dispose();for(const w of [this.wt,this.ws,this.wr,this.um,this.sm,...this.wheels.map(w=>w.cal)])w?.dispose();this.drop()}
}
