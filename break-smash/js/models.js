// Model files: decoding, palette baking, cutting a body into real panels
import * as T from './lib/three.min.js';
const files={};
export const progress={now:0,all:0,cb:null};
const lin=h=>new T.Color(h);
/* colour, roughness, metalness for every paint id. Cars and town pieces use two different tables */
const CAR=[['#ffffff',.3,0],['#17181b',.55,0],['#11161c',.05,0],['#e6e8ea',.10,1],['#cfd8dd',.06,.2],['#5a0705',.10,0],['#e58a1a',.2,0],['#0d0e10',.5,0],['#1c1d21',.8,0],['#08080a',.95,0],['#1a1a1c',.88,0],['#b9bec4',.28,.9],['#83878c',.36,.9],['#c4281f',.4,0],['#efeee8',.5,0],['#ffffff',.3,0],['#17181b',.4,0],['#6d7278',.42,.8],['#2a2b30',.85,0],['#ffffff',.4,0],['#9aa0a6',.22,.9],['#6b3a1f',.6,0],['#b59a68',.85,0],['#8e1f26',.95,0]];
const KIT=[['#ffffff',.34],['#e8dcc8',.78],['#efe6d6',.7],['#b4553a',.72],['#22303d',.10],['#5a3626',.5],['#8a5a38',.66],['#2b2d33',.5],['#9aa4ad',.32,.75],['#5f7a3c',.92],['#425a2c',.92],['#5b4030',.85],['#cdbfa6',.82],['#9c8f7d',.85],['#a4563f',.85],['#ffffff',.8],['#f1efe9',.55],['#c62f2a',.42],['#efb52c',.45],['#2f63ad',.45],['#3b7d4c',.5],['#e8762b',.45],['#17181b',.6],['#ff4a7d',.5],['#37c8ff',.5],['#ffd34a',.5],['#e2a83a',.28,.85],['#ffe2ae',.4],['#d9a984',.7],['#a9a7a1',.86],['#cf8fa6',.88],['#2f8d8b',.5],['#e3ab88',.55],['#c98a5e',.55],['#9c6440',.55],['#6e432b',.55],['#1d1719',.5],['#b94c18',.55],['#d9ab55',.55],['#c3c6cc',.5],['#3f5a82',.85],['#a08a64',.85],['#232f4d',.85],['#e9ddc6',.8],['#a4492c',.75],['#66703f',.85],['#633a58',.8],['#eae5da',.6]];
const bake=(tab)=>tab.map(c=>{const k=lin(c[0]);return [k.r,k.g,k.b,c[1],c[2]||0]});
const TC=bake(CAR),TK=bake(KIT);
/* old phones without DecompressionStream */
function inflate(src){
  let p=0,b=0,n=0,o=new Uint8Array(1<<20),w=0;const bits=k=>{while(n<k){b|=src[p++]<<n;n+=8}const v=b&((1<<k)-1);b>>>=k;n-=k;return v},room=k=>{if(w+k>o.length){const t=new Uint8Array(Math.max(o.length*2,w+k));t.set(o);o=t}};
  const tree=l=>{const c=new Uint16Array(16),f=new Uint16Array(16),s=new Uint16Array(l.length);for(const x of l)if(x)c[x]++;for(let i=1;i<16;i++)f[i]=f[i-1]+c[i-1];l.forEach((x,i)=>{if(x)s[f[x]++]=i});return {c,s}},sym=t=>{let code=0,first=0,ix=0;for(let i=1;i<16;i++){code|=bits(1);const c=t.c[i];if(code-c<first)return t.s[ix+code-first];ix+=c;first=(first+c)<<1;code<<=1}throw Error('inflate')};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  for(let end=0;!end;){end=bits(1);const ty=bits(2);if(!ty){b=n=0;const k=src[p]|src[p+1]<<8;p+=4;room(k);o.set(src.subarray(p,p+k),w);p+=k;w+=k;continue}
    let L,D;if(ty===1){L=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));D=tree(Array(30).fill(5))}else{const a=bits(5)+257,d=bits(5)+1,c=bits(4)+4,q=Array(19).fill(0);for(let i=0;i<c;i++)q[OR[i]]=bits(3);const t=tree(q),l=[];while(l.length<a+d){const s=sym(t);if(s<16)l.push(s);else{const v=s===16?l[l.length-1]:0;let k=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(k--)l.push(v)}}L=tree(l.slice(0,a));D=tree(l.slice(a))}
    for(;;){const s=sym(L);if(s<256){room(1);o[w++]=s}else if(s===256)break;else{const k=LB[s-257]+bits(LE[s-257]),d=sym(D),q=DB[d]+bits(d<2?0:(d>>1)-1);room(k);for(let i=0;i<k;i++,w++)o[w]=o[w-q]}}}
  return o.subarray(0,w);
}
const unzip=async b=>{try{return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}catch{return inflate(new Uint8Array(b))}};
export const _inflate=inflate;
/* the opposite of tools/pack.mjs */
function unpack(u){
  const jl=u[0]|u[1]<<8|u[2]<<16|u[3]<<24,J=JSON.parse(new TextDecoder().decode(u.subarray(4,4+jl))),[ni,na,,nn,nm]=J.n,I=4+jl,A=I+ni,B=A+na,N=B+na,M=N+nn,a3=na/3,n3=nn/3,m2=nm/2;let ip=I,g=0;const eA=new Int32Array(65536),eB=new Int32Array(65536),eC=new Int32Array(65536),L=[0,0,0];
  for(const k in J.parts){const e=J.parts[k],pos=e.pos=new Int16Array(e.v*3),nor=e.nor=new Int8Array(e.v*3),mat=e.mat=new Uint8Array(e.v*2),idx=e.idx=new Uint32Array(e.i);let hi=0;eA.fill(-1);
    for(let t=0;t<e.i;t+=3){
      for(let a=0;a<3;a++){let c=u[ip++];if(c){let d=c&127,s=7;while(c&128){c=u[ip++];d|=(c&127)<<s;s+=7}L[a]=hi-d}else{
          let x=0,y=0,z=0,q=hi-1;if(a===0){if(hi){x=pos[q*3];y=pos[q*3+1];z=pos[q*3+2]}}else{q=L[a-1];x=pos[q*3];y=pos[q*3+1];z=pos[q*3+2];if(a===2){const h=(Math.imul(L[1],40503)^Math.imul(L[0],30011))&65535;if(eA[h]===L[1]&&eB[h]===L[0]){const o=L[0]*3,f=eC[h]*3;x+=pos[o]-pos[f];y+=pos[o+1]-pos[f+1];z+=pos[o+2]-pos[f+2]}}}
          const un=c=>{const v=u[A+a3*c+g]|u[B+a3*c+g]<<8;return v&1?-(v+1)/2:v/2},w=hi*3,o=q*3;pos[w]=x+un(0);pos[w+1]=y+un(1);pos[w+2]=z+un(2);for(let c=0;c<3;c++)nor[w+c]=(q<0?0:nor[o+c])+u[N+n3*c+g];for(let c=0;c<2;c++)mat[hi*2+c]=(q<0?0:mat[q*2+c])+u[M+m2*c+g];g++;L[a]=hi++}
        idx[t+a]=L[a]}
      for(let a=0;a<3;a++){const p=L[a],q=L[(a+1)%3],h=(Math.imul(p,40503)^Math.imul(q,30011))&65535;eA[h]=p;eB[h]=q;eC[h]=L[(a+2)%3]}}}
  return J;
}
export function loadModel(name){
  if(files[name])return files[name];progress.all++;
  return files[name]=fetch(new URL(`../a/${name}.bin`,import.meta.url)).then(r=>{if(!r.ok)throw Error(name+' '+r.status);return r.arrayBuffer()}).then(unzip).then(u=>{
    const j=unpack(u);progress.now++;progress.cb?.();return {meta:j.meta,ex:j.parts,kit:name==='street'||name==='istanbul'}});
}
/* packed part -> plain arrays in metres. pro: roughness, metalness, baked light, paint id */
export function raw(m,k){
  const e=m.ex[k];if(!e)return null;
  const s=e.s,P=e.pos,N=e.nor,M=e.mat,tab=m.kit?TK:TC,pos=new Float32Array(e.v*3),nor=new Float32Array(e.v*3),col=new Float32Array(e.v*3),pro=new Float32Array(e.v*4);
  for(let i=0;i<e.v;i++){
    const c=tab[M[i*2]]||tab[1];
    for(let a=0;a<3;a++){pos[i*3+a]=P[i*3+a]*s;nor[i*3+a]=N[i*3+a]/127;col[i*3+a]=c[a]}
    pro[i*4]=c[3];pro[i*4+1]=c[4];pro[i*4+2]=M[i*2+1]/255;pro[i*4+3]=m.kit?(M[i*2]===0?0:M[i*2]===27?15:M[i*2]===17?19:19):M[i*2];
  }
  return {pos,nor,col,pro,idx:Uint32Array.from(e.idx)};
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
