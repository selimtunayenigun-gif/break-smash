// Makes the game's car files: node tools/bake.mjs in.glb out.bin id
// The car is cut into real panels here, once, so that phones only have to unpack it. Needs the npm package meshoptimizer
// (npm i --no-save meshoptimizer, or MESHOPT=/path/to/meshoptimizer/index.js).
import {readFileSync,writeFileSync} from 'node:fs';import {deflateRawSync} from 'node:zlib';
import {join} from '../js/models.js';import {arrays as raw} from '../js/unpack.js';
const {MeshoptSimplifier:MS}=await import(process.env.MESHOPT||'meshoptimizer');await MS.ready;
/* doors: [front edge, rear edge] in metres along the car, sill height; lid: [front edge, half width, lowest]; rf: which roof load; belt: only for cars without side glass */
const CUT={
  halk:{rf:'rf0',doors:[[.72,-.11],[-.13,-.70]],sill:.33,lid:[-1.40,.64,.66]},
  dolmus:{rf:'rf0',doors:[[.71,.18],[.16,-.72]],sill:.33,lid:[-1.72,.66,.6]},
  boga:{doors:[[.46,-.52]],sill:.32,lid:[-1.44,.62,.66]},
  kasa:{doors:[[.67,-.22]],sill:.38,lid:[-1.86,.66,.5]},
  volt:{doors:[[.79,-.14],[-.16,-.70]],sill:.32,lid:[-1.46,.60,.7]},
  dag:{rf:'rf0',doors:[[.70,-.26],[-.28,-.80]],sill:.52,lid:[-1.70,.62,.7]},
  sivri:{doors:[[.61,-.46]],sill:.30,lid:[-1.44,.60,.55]},
  pico:{doors:[[.57,-.42]],sill:.31,lid:[-1.34,.58,.52]},
  turna:{rf:'rf0',doors:[[.67,-.19],[-.21,-.78]],sill:.29,lid:[-1.66,.62,.52]},
  roda:{rf:'rf1',doors:[[.53,-.48]],sill:.30,lid:[-1.10,.56,.60],belt:.80},
  kaze:{doors:[[.57,-.48]],sill:.29,lid:[-1.32,.62,.62]},
  lodos:{doors:[[.41,-.60]],sill:.30,lid:[-1.32,.62,.66]},
  akrep:{doors:[[.51,-.35]],sill:.27,lid:[-1.02,.54,.64]},
  falkon:{doors:[[.73,-.40]],sill:.25,lid:[-1.20,.58,.66]},
  nebula:{doors:[[.79,-.43]],sill:.24,lid:[-1.24,.58,.68]}
};
const [,,src,out,id,KEEP='.55']=process.argv,c=CUT[id],B=readFileSync(src),jl=B.readUInt32LE(12),J=JSON.parse(B.subarray(20,20+jl)),off=28+jl,ex=J.extras.parts,M=J.extras.meta,W=M.W;
/* cut a mesh with a convex set of planes [nx,ny,nz,d] (inside: n·p>=d). Triangles are really split, so the edges are clean */
function cut(p,planes,want=()=>true){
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
function islands(p){
  const n=p.pos.length/3,key=new Map(),f=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(p.pos[i*3]*500)+','+Math.round(p.pos[i*3+1]*500)+','+Math.round(p.pos[i*3+2]*500);if(key.has(k))f[i]=key.get(k);else{key.set(k,i);f[i]=i}}
  const F=i=>{while(f[i]!==i){f[i]=f[f[i]];i=f[i]}return i};for(let t=0;t<p.idx.length;t+=3){const a=F(p.idx[t]);f[F(p.idx[t+1])]=a;f[F(p.idx[t+2])]=a}
  const G=new Map();for(let t=0;t<p.idx.length;t+=3){const r=F(p.idx[t]);if(!G.has(r))G.set(r,[]);G.get(r).push(p.idx[t],p.idx[t+1],p.idx[t+2])}
  return [...G.values()].map(ix=>{const map=new Map(),o={pos:[],nor:[],col:[],pro:[],idx:new Uint32Array(ix.length)};ix.forEach((i,k)=>{let r=map.get(i);if(r===undefined){r=map.size;map.set(i,r);for(let c=0;c<3;c++){o.pos.push(p.pos[i*3+c]);o.nor.push(p.nor[i*3+c]);o.col.push(p.col[i*3+c])}for(let c=0;c<4;c++)o.pro.push(p.pro[i*4+c])}o.idx[k]=r});for(const k of ['pos','nor','col','pro'])o[k]=Float32Array.from(o[k]);return o});
}
/* glb part -> what raw() of the game expects */
const part=k=>{const e=ex[k];if(!e)return null;const o={v:e.v,i:e.i,s:e.s||1/8000,pos:new Int16Array(e.v*3),nor:new Int8Array(e.v*3),mat:new Uint8Array(e.v*2),idx:new Uint32Array(e.i)};for(let i=0;i<e.v;i++){for(let a=0;a<3;a++){o.pos[i*3+a]=B.readInt16LE(off+e.p+i*6+a*2);o.nor[i*3+a]=B.readInt8(off+e.n+i*4+a)}o.mat[i*2]=B[off+e.m+i*2];o.mat[i*2+1]=B[off+e.m+i*2+1]}for(let i=0;i<e.i;i++)o.idx[i]=e.w===2?B.readUInt16LE(off+e.x+i*2):B.readUInt32LE(off+e.x+i*4);return raw({kit:false,ex:{[k]:o}},k)};
/* same place, same paint, nearly the same normal: one vertex */
function weld(p){const n=p.pos.length/3,at=new Map(),to=new Uint32Array(n),L=[];for(let i=0;i<n;i++){const k=Math.round(p.pos[i*3]*2000)+','+Math.round(p.pos[i*3+1]*2000)+','+Math.round(p.pos[i*3+2]*2000)+','+p.pro[i*4+3];let l=at.get(k);if(!l)at.set(k,l=[]);let j=l.find(q=>p.nor[q*3]*p.nor[i*3]+p.nor[q*3+1]*p.nor[i*3+1]+p.nor[q*3+2]*p.nor[i*3+2]>.94&&Math.abs(p.pro[q*4+2]-p.pro[i*4+2])<.12);if(j===undefined){l.push(j=i);L.push(i)}to[i]=j}const ix=[];for(let t=0;t<p.idx.length;t+=3){const a=to[p.idx[t]],b=to[p.idx[t+1]],d=to[p.idx[t+2]];if(a!==b&&b!==d&&a!==d)ix.push(a,b,d)}return pick(p,ix)}
function pick(p,ix){const map=new Map(),o={pos:[],nor:[],col:[],pro:[],idx:new Uint32Array(ix.length)};for(let k=0;k<ix.length;k++){const i=ix[k];let r=map.get(i);if(r===undefined){r=map.size;map.set(i,r);for(let a=0;a<3;a++){o.pos.push(p.pos[i*3+a]);o.nor.push(p.nor[i*3+a]);o.col.push(p.col[i*3+a])}for(let a=0;a<4;a++)o.pro.push(p.pro[i*4+a])}o.idx[k]=r}for(const k of ['pos','nor','col','pro'])o[k]=Float32Array.from(o[k]);return o}
/* fewer triangles, evenly spread: sheet metal needs points everywhere to fold */
function lean(p,k,err=+(process.env.ERR||.006),even=true){p=weld(p);const n=p.pos.length/3,at=new Float32Array(n*5);for(let i=0;i<n;i++){at.set([p.nor[i*3],p.nor[i*3+1],p.nor[i*3+2],p.pro[i*4+3]*.5,p.pro[i*4+2]],i*5)}
  const want=Math.floor(p.idx.length*k/3)*3,[ix]=MS.simplifyWithAttributes(p.idx,p.pos,3,at,5,[.035,.035,.035,1,.02],null,want,err,['ErrorAbsolute',...(even?['LockBorder','Regularize']:['Prune'])]);return pick(p,ix)}
let body=join([part('base')]);if(id==='dag')for(let i=1;i<body.pos.length;i+=3)if(body.pos[i]<.36&&Math.abs(body.pos[i+1])<1.2)body.pos[i]+=.17;
const glass=islands(part('glass')),P={},span=(g,k)=>{let a=1e9,b=-1e9;for(let i=k;i<g.pos.length;i+=3){a=Math.min(a,g.pos[i]);b=Math.max(b,g.pos[i])}return [a,b]};
const side=glass.filter(g=>{const [a,b]=span(g,0);return b-a<.6}),belt=c.belt??Math.min(...side.map(g=>span(g,1)[0]))-.025;
const X=(i,p)=>Math.abs(p[i*3]),outer=(poly,p)=>poly.every(i=>X(i,p)>W-.24);
for(const s of [1,-1])c.doors.forEach((d,i)=>{const [a,b]=cut(body,[[s,0,0,W-.24],[0,0,-1,-d[0]],[0,0,1,d[1]],[0,1,0,c.sill],[0,-1,0,-belt]],outer);P[`door${i}${s>0?'L':'R'}`]=a;body=b});
{const [z,hw,y]=c.lid,[a,b]=cut(body,[[0,0,-1,-z],[1,0,0,-hw],[-1,0,0,-hw],[0,1,0,y]],(q,p)=>q.every(i=>p[i*3+2]<z+.08));P.lid=a;body=b}
for(const s of [1,-1]){const z=c.doors[0][0]+.02,[a,b]=cut(body,[[s,0,0,W-.26],[0,0,1,z],[0,1,0,.30],[0,-1,0,-belt-.05]],(q,p,n,pr)=>q.every(i=>X(i,p)>W-.32&&p[i*3+2]>z-.05&&[0,3,4,6,15].includes(pr[i*4+3])));P['fend'+(s>0?'L':'R')]=a;body=b}
P.hood=part('hd0');P.bumpF=part('fb0');P.bumpR=part('rb0');if(c.rf)P.roof=part(c.rf);if(M.ex&&ex.ex0)P.ex=part('ex0');P.body=body;
const cnt=p=>p.idx.length/3+'/'+p.pos.length/3;let a0=0,a1=0,v0=0,v1=0;for(const k in P){a0+=P[k].idx.length/3;v0+=P[k].pos.length/3;P[k]=lean(P[k],+KEEP);a1+=P[k].idx.length/3;v1+=P[k].pos.length/3}
glass.forEach((g,i)=>P['gl'+i]=weld(g));const lod=part('lod');P.lod=lean(lod,.62,.012,false);P.far=lean(lod,.12,.09,false);
console.log(id,'tri',a0,'->',a1,'vert',v0,'->',v1,'glass',glass.map(cnt).join(' '),'lod',cnt(lod),cnt(P.lod),'far',cnt(P.far));
/* ---- packing: triangles stay in order, vertices are numbered by first use, positions predicted from the neighbouring triangle, byte streams, deflate ---- */
const zz=v=>v<0?-v*2-1:v*2,S={i:[],a:[],b:[],n:[],m:[]},parts={},U=1/2000;
for(const k in P){const p=P[k],n=p.pos.length/3;if(!p.idx.length)continue;
  const map=new Int32Array(n).fill(-1),pos=[],nor=[],mat=[],eA=new Int32Array(65536).fill(-1),eB=new Int32Array(65536),eC=new Int32Array(65536),H=(a,b)=>(Math.imul(a,40503)^Math.imul(b,30011))&65535;let hi=0;
  for(let t=0;t<p.idx.length;t+=3){const L=[];
    for(let a=0;a<3;a++){const o=p.idx[t+a];if(map[o]<0){map[o]=hi;S.i.push(0);
        let q=hi?hi-1:-1,g=hi?pos.slice(hi*3-3,hi*3):[0,0,0];if(a===2){const h=H(L[1],L[0]),f=eC[h];if(eA[h]===L[1]&&eB[h]===L[0])g=[0,1,2].map(c=>pos[L[0]*3+c]+pos[L[1]*3+c]-pos[f*3+c]);else g=[0,1,2].map(c=>pos[L[1]*3+c])}else if(a===1)g=[0,1,2].map(c=>pos[L[0]*3+c]);q=a?L[a-1]:q;
        for(let c=0;c<3;c++){const v=Math.round(p.pos[o*3+c]/U),d=zz(v-g[c]);pos.push(v);S.a.push(d&255);S.b.push(d>>8);const N=Math.max(-127,Math.min(127,Math.round(p.nor[o*3+c]*127)));nor.push(N);S.n.push((N-(q<0?0:nor[q*3+c]))&255)}
        for(let c=0;c<2;c++){const m=c?Math.round(p.pro[o*4+2]*255):p.pro[o*4+3];mat.push(m);S.m.push((m-(q<0?0:mat[q*2+c]))&255)}hi++}
      else{let d=hi-map[o];while(d>127){S.i.push(128|d&127);d>>=7}S.i.push(d)}
      L.push(map[o])}
    for(const [a,b,d] of [[0,1,2],[1,2,0],[2,0,1]]){const h=H(L[a],L[b]);eA[h]=L[a];eB[h]=L[b];eC[h]=L[d]}}
  parts[k]={v:hi,i:p.idx.length,s:U}}
const js=Buffer.from(JSON.stringify({meta:{...M,belt},parts,n:Object.values(S).map(s=>s.length)})),hd=Buffer.alloc(4);hd.writeUInt32LE(js.length);
const pl=(s,w)=>{const o=[];for(let c=0;c<w;c++)for(let i=c;i<s.length;i+=w)o.push(s[i]);return Buffer.from(o)};
const z=deflateRawSync(Buffer.concat([hd,js,Buffer.from(S.i),pl(S.a,3),pl(S.b,3),pl(S.n,3),pl(S.m,2)]),{level:9,memLevel:9});writeFileSync(out,z);console.log(out,z.length);
