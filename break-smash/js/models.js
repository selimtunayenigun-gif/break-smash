// Model files: decoding, palette baking, cutting a body into real panels
import * as T from './lib/three.module.js';
const files={};
export const progress={now:0,all:0,cb:null};
const lin=h=>new T.Color(h);
/* colour, roughness, metalness for every paint id. Cars and town pieces use two different tables */
const CAR=[['#ffffff',.3,0],['#17181b',.55,0],['#11161c',.05,0],['#e6e8ea',.10,1],['#cfd8dd',.06,.2],['#5a0705',.10,0],['#e58a1a',.2,0],['#0d0e10',.5,0],['#1c1d21',.8,0],['#08080a',.95,0],['#1a1a1c',.88,0],['#b9bec4',.28,.9],['#83878c',.36,.9],['#c4281f',.4,0],['#efeee8',.5,0],['#ffffff',.3,0],['#17181b',.4,0],['#6d7278',.42,.8],['#2a2b30',.85,0],['#ffffff',.4,0],['#9aa0a6',.22,.9],['#6b3a1f',.6,0],['#b59a68',.85,0],['#8e1f26',.95,0]];
const KIT=[['#ffffff',.34],['#e8dcc8',.78],['#efe6d6',.7],['#b4553a',.72],['#22303d',.10],['#5a3626',.5],['#8a5a38',.66],['#2b2d33',.5],['#9aa4ad',.32,.75],['#5f7a3c',.92],['#425a2c',.92],['#5b4030',.85],['#cdbfa6',.82],['#9c8f7d',.85],['#a4563f',.85],['#ffffff',.8],['#f1efe9',.55],['#c62f2a',.42],['#efb52c',.45],['#2f63ad',.45],['#3b7d4c',.5],['#e8762b',.45],['#17181b',.6],['#ff4a7d',.5],['#37c8ff',.5],['#ffd34a',.5],['#e2a83a',.28,.85],['#ffe2ae',.4],['#d9a984',.7],['#a9a7a1',.86],['#cf8fa6',.88],['#2f8d8b',.5],['#e3ab88',.55],['#c98a5e',.55],['#9c6440',.55],['#6e432b',.55],['#1d1719',.5],['#b94c18',.55],['#d9ab55',.55],['#c3c6cc',.5],['#3f5a82',.85],['#a08a64',.85],['#232f4d',.85],['#e9ddc6',.8],['#a4492c',.75],['#66703f',.85],['#633a58',.8],['#eae5da',.6]];
const bake=(tab)=>tab.map(c=>{const k=lin(c[0]);return [k.r,k.g,k.b,c[1],c[2]||0]});
const TC=bake(CAR),TK=bake(KIT);
export function loadModel(name){
  progress.all++;
  return files[name]??=fetch(new URL(`../a/${name}.glb`,import.meta.url)).then(r=>{if(!r.ok)throw Error(name+' '+r.status);return r.arrayBuffer()}).then(b=>{
    const d=new DataView(b),jl=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,jl)));
    progress.now++;progress.cb?.();
    return {meta:j.extras.meta,ex:j.extras.parts,b,off:28+jl,kit:name==='street'||name==='istanbul'};
  });
}
/* raw part -> plain arrays in metres. pro: roughness, metalness, baked light, paint id */
export function raw(m,k){
  const e=m.ex[k];if(!e)return null;
  const s=e.s||1/8000,P=new Int16Array(m.b.slice(m.off+e.p,m.off+e.p+e.v*6)),N=new Int8Array(m.b,m.off+e.n,e.v*4),M=new Uint8Array(m.b,m.off+e.m,e.v*2),tab=m.kit?TK:TC;
  const pos=new Float32Array(e.v*3),nor=new Float32Array(e.v*3),col=new Float32Array(e.v*3),pro=new Float32Array(e.v*4);
  for(let i=0;i<e.v;i++){
    const c=tab[M[i*2]]||tab[1];
    for(let a=0;a<3;a++){pos[i*3+a]=P[i*3+a]*s;nor[i*3+a]=N[i*4+a]/127;col[i*3+a]=c[a]}
    pro[i*4]=c[3];pro[i*4+1]=c[4];pro[i*4+2]=M[i*2+1]/255;pro[i*4+3]=m.kit?(M[i*2]===0?0:M[i*2]===27?15:M[i*2]===17?19:19):M[i*2];
  }
  const x=e.w===2?new Uint16Array(m.b.slice(m.off+e.x,m.off+e.x+e.i*2)):new Uint32Array(m.b.slice(m.off+e.x,m.off+e.x+e.i*4));
  return {pos,nor,col,pro,idx:Uint32Array.from(x)};
}
export function join(list){
  list=list.filter(Boolean);let v=0,n=0;for(const p of list){v+=p.pos.length/3;n+=p.idx.length}
  const o={pos:new Float32Array(v*3),nor:new Float32Array(v*3),col:new Float32Array(v*3),pro:new Float32Array(v*4),idx:new Uint32Array(n)};let a=0,c=0;
  for(const p of list){o.pos.set(p.pos,a*3);o.nor.set(p.nor,a*3);o.col.set(p.col,a*3);o.pro.set(p.pro,a*4);for(let i=0;i<p.idx.length;i++)o.idx[c+i]=p.idx[i]+a;a+=p.pos.length/3;c+=p.idx.length}
  return o;
}
export function xform(p,sx,sy,sz,ox=0,oy=0,oz=0){const o={...p,pos:p.pos.slice(),nor:p.nor.slice()};if(sx*sy*sz<0){o.idx=p.idx.slice();for(let i=0;i<o.idx.length;i+=3){const t=o.idx[i];o.idx[i]=o.idx[i+1];o.idx[i+1]=t}}
  for(let i=0;i<o.pos.length;i+=3){o.pos[i]=o.pos[i]*sx+ox;o.pos[i+1]=o.pos[i+1]*sy+oy;o.pos[i+2]=o.pos[i+2]*sz+oz;if(sx<0)o.nor[i]*=-1;if(sy<0)o.nor[i+1]*=-1;if(sz<0)o.nor[i+2]*=-1}return o}
export function geometry(p){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p.pos,3));g.setAttribute('normal',new T.BufferAttribute(p.nor,3));g.setAttribute('color',new T.BufferAttribute(p.col,3));g.setAttribute('aPro',new T.BufferAttribute(p.pro,4));
  if(p.wear)g.setAttribute('aWear',new T.BufferAttribute(p.wear,2));if(p.dmg)g.setAttribute('aDmg',new T.BufferAttribute(p.dmg,1));
  g.setIndex(new T.BufferAttribute(p.pos.length/3<65536?Uint16Array.from(p.idx):p.idx,1));g.computeBoundingSphere();return g;
}
/* box with the same attributes, for engine blocks, seats and frames */
export function box(w,h,d,x,y,z,color,ro=.7,me=0,ry=0,seg=3){
  const b=new T.BoxGeometry(w,h,d,seg,Math.min(2,seg),seg);if(ry)b.rotateX(ry);b.translate(x,y,z);const n=b.attributes.position.count,c=lin(color),col=new Float32Array(n*3),pro=new Float32Array(n*4);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,.75,19],i*4)}
  return {pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
export function cyl(r,h,x,y,z,color,ro=.5,me=.8,axis='y',seg=14){
  const b=new T.CylinderGeometry(r,r,h,seg,2);if(axis==='x')b.rotateZ(Math.PI/2);if(axis==='z')b.rotateX(Math.PI/2);b.translate(x,y,z);const n=b.attributes.position.count,c=lin(color),col=new Float32Array(n*3),pro=new Float32Array(n*4);
  for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,.8,19],i*4)}
  return {pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
/* cut a mesh with a convex set of planes [nx,ny,nz,d] (inside: n·p>=d). Triangles are really split, so the edges are clean */
export function cut(p,planes,want=()=>true){
  const V=[];const n0=p.pos.length/3;for(let i=0;i<n0;i++)V.push(null);
  const pos=[...p.pos],nor=[...p.nor],col=[...p.col],pro=[...p.pro],ins=[],out=[],edge=new Map();
  const D=(i,q)=>pos[i*3]*q[0]+pos[i*3+1]*q[1]+pos[i*3+2]*q[2]-q[3];
  const mid=(a,b,t,q)=>{const k=(a<b?a+'_'+b:b+'_'+a)+'_'+q;let r=edge.get(k);if(r!==undefined)return r;r=pos.length/3;
    for(let c=0;c<3;c++){pos.push(pos[a*3+c]+(pos[b*3+c]-pos[a*3+c])*t);nor.push(nor[a*3+c]+(nor[b*3+c]-nor[a*3+c])*t);col.push(col[a*3+c])}
    for(let c=0;c<4;c++)pro.push(c===3?pro[a*4+3]:pro[a*4+c]+(pro[b*4+c]-pro[a*4+c])*t);edge.set(k,r);return r};
  for(let t=0;t<p.idx.length;t+=3){
    let poly=[p.idx[t],p.idx[t+1],p.idx[t+2]];
    if(!want(poly,pos,nor,pro)){out.push(...poly);continue}
    const rest=[];
    for(let q=0;q<planes.length&&poly.length;q++){
      const a=[],b=[],pl=planes[q],d=poly.map(i=>D(i,pl));
      for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,I=poly[i],J=poly[j];
        if(d[i]>=0)a.push(I);else b.push(I);
        if((d[i]>=0)!==(d[j]>=0)){const m=I<J?mid(I,J,d[i]/(d[i]-d[j]),q):mid(J,I,d[j]/(d[j]-d[i]),q);a.push(m);b.push(m)}}
      if(b.length>2)rest.push(b);poly=a;
    }
    if(poly.length>2){for(let i=1;i<poly.length-1;i++)ins.push(poly[0],poly[i],poly[i+1]);for(const r of rest)for(let i=1;i<r.length-1;i++)out.push(r[0],r[i],r[i+1])}
    else out.push(p.idx[t],p.idx[t+1],p.idx[t+2]);
  }
  const pack=ix=>{const map=new Map(),o={pos:[],nor:[],col:[],pro:[],idx:new Uint32Array(ix.length)};ix.forEach((i,k)=>{let r=map.get(i);if(r===undefined){r=map.size;map.set(i,r);for(let c=0;c<3;c++){o.pos.push(pos[i*3+c]);o.nor.push(nor[i*3+c]);o.col.push(col[i*3+c])}for(let c=0;c<4;c++)o.pro.push(pro[i*4+c])}o.idx[k]=r});for(const k of ['pos','nor','col','pro'])o[k]=Float32Array.from(o[k]);return o};
  return [pack(ins),pack(out)];
}
/* loose pieces of a mesh: used to find the single windows */
export function islands(p){
  const n=p.pos.length/3,key=new Map(),f=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(p.pos[i*3]*500)+','+Math.round(p.pos[i*3+1]*500)+','+Math.round(p.pos[i*3+2]*500);if(key.has(k))f[i]=key.get(k);else{key.set(k,i);f[i]=i}}
  const F=i=>{while(f[i]!==i){f[i]=f[f[i]];i=f[i]}return i};for(let t=0;t<p.idx.length;t+=3){const a=F(p.idx[t]);f[F(p.idx[t+1])]=a;f[F(p.idx[t+2])]=a}
  const G=new Map();for(let t=0;t<p.idx.length;t+=3){const r=F(p.idx[t]);if(!G.has(r))G.set(r,[]);G.get(r).push(p.idx[t],p.idx[t+1],p.idx[t+2])}
  return [...G.values()].map(ix=>{const map=new Map(),o={pos:[],nor:[],col:[],pro:[],idx:new Uint32Array(ix.length)};ix.forEach((i,k)=>{let r=map.get(i);if(r===undefined){r=map.size;map.set(i,r);for(let c=0;c<3;c++){o.pos.push(p.pos[i*3+c]);o.nor.push(p.nor[i*3+c]);o.col.push(p.col[i*3+c])}for(let c=0;c<4;c++)o.pro.push(p.pro[i*4+c])}o.idx[k]=r});for(const k of ['pos','nor','col','pro'])o[k]=Float32Array.from(o[k]);return o});
}
