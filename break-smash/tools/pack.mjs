// Packs a model file for the game: node tools/pack.mjs in.glb out.bin part part ...
// Only the named parts are kept. Triangles stay in order, vertices are renumbered by first use,
// positions are predicted from the neighbouring triangle, the rest is split into byte streams and deflated.
import {readFileSync,writeFileSync} from 'node:fs';import {deflateRawSync} from 'node:zlib';
const [,,src,out,...keep]=process.argv,B=readFileSync(src),jl=B.readUInt32LE(12),J=JSON.parse(B.subarray(20,20+jl)),off=28+jl,ex=J.extras.parts;
const zz=v=>v<0?-v*2-1:v*2,S={i:[],a:[],b:[],n:[],m:[]},parts={};
const Q=4; /* a quarter of the resolution: half a millimetre on a car */
for(const k of keep){const e=ex[k];if(!e){console.error('no part',k);process.exit(1)}
  const at=(o,n)=>B.subarray(off+o,off+o+n),P=at(e.p,e.v*6),N=at(e.n,e.v*4),M=at(e.m,e.v*2),X=at(e.x,e.i*e.w),ix=i=>e.w===2?X.readUInt16LE(i*2):X.readUInt32LE(i*4);
  const map=new Int32Array(e.v).fill(-1),pos=[],nor=[],mat=[],eA=new Int32Array(65536).fill(-1),eB=new Int32Array(65536),eC=new Int32Array(65536),H=(a,b)=>(Math.imul(a,40503)^Math.imul(b,30011))&65535;let hi=0;
  for(let t=0;t<e.i;t+=3){const T=[0,1,2].map(a=>ix(t+a)),L=[];
    for(let a=0;a<3;a++){const o=T[a];if(map[o]<0){map[o]=hi;S.i.push(0);
        /* prediction: parallelogram over the known edge, else the previous vertex */
        let p=hi?pos.slice(hi*3-3,hi*3):[0,0,0],q=hi?hi-1:-1;if(a===2){const h=H(L[1],L[0]),f=eC[h];if(eA[h]===L[1]&&eB[h]===L[0])p=[0,1,2].map(c=>pos[L[0]*3+c]+pos[L[1]*3+c]-pos[f*3+c]);else p=[0,1,2].map(c=>pos[L[1]*3+c])}else if(a===1)p=[0,1,2].map(c=>pos[L[0]*3+c]);q=a?L[a-1]:q;
        for(let c=0;c<3;c++){const v=Math.round(P.readInt16LE(o*6+c*2)/Q),d=zz(v-p[c]);pos.push(v);S.a.push(d&255);S.b.push(d>>8);const n=N.readInt8(o*4+c);nor.push(n);S.n.push((n-(q<0?0:nor[q*3+c]))&255)}
        for(let c=0;c<2;c++){const m=M[o*2+c];mat.push(m);S.m.push((m-(q<0?0:mat[q*2+c]))&255)}hi++}
      else{let d=hi-map[o];/* 1.. */while(d>127){S.i.push(128|d&127);d>>=7}S.i.push(d)}
      L.push(map[o])}
    for(const [a,b,c] of [[0,1,2],[1,2,0],[2,0,1]]){const h=H(L[a],L[b]);eA[h]=L[a];eB[h]=L[b];eC[h]=L[c]}}
  parts[k]={v:hi,i:e.i,s:(e.s||1/8000)*Q}}
const js=Buffer.from(JSON.stringify({meta:J.extras.meta,parts,n:Object.values(S).map(s=>s.length)})),hd=Buffer.alloc(4);hd.writeUInt32LE(js.length);
/* interleaved triples go one plane after the other */
const pl=(s,w)=>{const o=[];for(let c=0;c<w;c++)for(let i=c;i<s.length;i+=w)o.push(s[i]);return Buffer.from(o)};
const raw=Buffer.concat([hd,js,Buffer.from(S.i),pl(S.a,3),pl(S.b,3),pl(S.n,3),pl(S.m,2)]),z=deflateRawSync(raw,{level:9,memLevel:9});writeFileSync(out,z);console.log(src,B.length,'->',z.length);
