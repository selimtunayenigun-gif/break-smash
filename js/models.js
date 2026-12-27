// Model files and small shapes
import * as T from './lib/three.min.js';
const files={};
export const progress={now:0,all:0,cb:null};
const lin=h=>new T.Color(h);
/* a worker unpacks the file; where that does not work it is done here */
let W=null,wait={};try{W=new Worker(new URL('./unpack.js',import.meta.url),{type:'module'});W.onmessage=e=>{const {n,d,e:x}=e.data,w=wait[n];delete wait[n];x?w?.[1](Error(n+' '+x)):w?.[0](d)};W.onerror=()=>{W=null;for(const n in wait){const w=wait[n];delete wait[n];here(n).then(...w)}}}catch{}
const at=n=>new URL(`../a/${n}.bin`,import.meta.url).href,kit=n=>n==='street'||n==='istanbul',here=async n=>{const {decode}=await import('./unpack.js'),r=await fetch(at(n));if(!r.ok)throw Error(n+' '+r.status);return decode(await r.arrayBuffer(),kit(n))};
export function loadModel(name){
  if(files[name])return files[name];progress.all++;
  return files[name]=(W?new Promise((a,b)=>{wait[name]=[a,b];W.postMessage({n:name,url:at(name),kit:kit(name)})}):here(name)).then(d=>{progress.now++;progress.cb?.();return d},e=>{delete files[name];throw e});
}
/* the arrays belong to the file and are shared: copy before changing them */
export const raw=(m,k)=>m.P[k]||null;
export function join(list){
  list=list.filter(Boolean);let v=0,n=0;for(const p of list){v+=p.pos.length/3;n+=p.idx.length}
  const o={pos:new Float32Array(v*3),nor:new Float32Array(v*3),col:new Float32Array(v*3),pro:new Float32Array(v*4),idx:new Uint32Array(n)};let a=0,c=0;
  for(const p of list){o.pos.set(p.pos,a*3);o.nor.set(p.nor,a*3);o.col.set(p.col,a*3);o.pro.set(p.pro,a*4);for(let i=0;i<p.idx.length;i++)o.idx[c+i]=p.idx[i]+a;a+=p.pos.length/3;c+=p.idx.length}
  return o;
}
export function xform(p,sx,sy,sz,ox=0,oy=0,oz=0){const o={...p,f:null,pos:p.pos.slice(),nor:p.nor.slice()};if(sx*sy*sz<0)for(const k of ['idx','li'])if(p[k]){const x=o[k]=p[k].slice();for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t}}
  for(let i=0;i<o.pos.length;i+=3){o.pos[i]=o.pos[i]*sx+ox;o.pos[i+1]=o.pos[i+1]*sy+oy;o.pos[i+2]=o.pos[i+2]*sz+oz;if(sx<0)o.nor[i]*=-1;if(sy<0)o.nor[i+1]*=-1;if(sz<0)o.nor[i+2]*=-1}return o}
/* on the graphics card a corner takes 24 bytes, not 52: light, colour and paint fit into bytes. Colour is kept as its root, the dark ones need the finer steps (gfx.js squares it again) */
export function bytes(p){const n=p.pos.length/3,N=new Int8Array(n*4),C=new Uint8Array(n*4),Q=new Uint8Array(n*4),b=v=>v>=1?255:v>0?v*255+.5|0:0;
  for(let i=0,a=0,c=0;i<n;i++,a+=3,c+=4){N[c]=Math.round(p.nor[a]*127);N[c+1]=Math.round(p.nor[a+1]*127);N[c+2]=Math.round(p.nor[a+2]*127);C[c]=b(Math.sqrt(p.col[a]));C[c+1]=b(Math.sqrt(p.col[a+1]));C[c+2]=b(Math.sqrt(p.col[a+2]));C[c+3]=255;Q[c]=b(p.pro[c]);Q[c+1]=b(p.pro[c+1]);Q[c+2]=b(p.pro[c+2]);Q[c+3]=p.pro[c+3]}return {N,C,Q}}
export function geometry(p){
  const g=new T.BufferGeometry(),q=bytes(p);g.setAttribute('position',new T.BufferAttribute(p.pos,3));g.setAttribute('normal',new T.BufferAttribute(q.N,4,true));g.setAttribute('color',new T.BufferAttribute(q.C,4,true));g.setAttribute('aPro',new T.BufferAttribute(q.Q,4,true));if(p.lf)g.setAttribute('aLf',new T.BufferAttribute(p.lf,4,true));
  g.setIndex(new T.BufferAttribute(p.pos.length/3<65536?Uint16Array.from(p.idx):p.idx,1));g.computeBoundingSphere();return g;
}
/* box with the same attributes, for engine blocks, seats and frames */
export function box(w,h,d,x,y,z,color,ro=.7,me=0,ry=0,seg=3){
  const b=new T.BoxGeometry(w,h,d,seg,Math.min(2,seg),seg);if(ry)b.rotateX(ry);b.translate(x,y,z);const n=b.attributes.position.count,c=lin(color),col=new Float32Array(n*3),pro=new Float32Array(n*4);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,.75,19],i*4)}
  return {pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
export function cyl(r,h,x,y,z,color,ro=.5,me=.8,axis='y',seg=14,hs=2){
  const b=new T.CylinderGeometry(r,r,h,seg,hs);if(axis==='x')b.rotateZ(Math.PI/2);if(axis==='z')b.rotateX(Math.PI/2);b.translate(x,y,z);const n=b.attributes.position.count,c=lin(color),col=new Float32Array(n*3),pro=new Float32Array(n*4);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,.8,19],i*4)}
  return {pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
