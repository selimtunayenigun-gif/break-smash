// Unpacks model files. Runs in a worker, so that loading a car never holds up a picture
const lin=c=>c<.04045?c*.0773993808:Math.pow(c*.9478672986+.0521327014,2.4);
/* colour, roughness, metalness for every paint id. Cars and town pieces use two different tables */
const CAR=[['#ffffff',.3,0],['#17181b',.55,0],['#11161c',.05,0],['#e6e8ea',.10,1],['#cfd8dd',.06,.2],['#5a0705',.10,0],['#e58a1a',.2,0],['#0d0e10',.5,0],['#1c1d21',.8,0],['#08080a',.95,0],['#1a1a1c',.88,0],['#b9bec4',.28,.9],['#83878c',.36,.9],['#c4281f',.4,0],['#efeee8',.5,0],['#ffffff',.3,0],['#17181b',.4,0],['#6d7278',.42,.8],['#2a2b30',.85,0],['#ffffff',.4,0],['#9aa0a6',.22,.9],['#6b3a1f',.6,0],['#b59a68',.85,0],['#8e1f26',.95,0]];
const KIT=[['#ffffff',.34],['#e8dcc8',.78],['#efe6d6',.7],['#b4553a',.72],['#22303d',.10],['#5a3626',.5],['#8a5a38',.66],['#2b2d33',.5],['#9aa4ad',.32,.75],['#5f7a3c',.92],['#425a2c',.92],['#5b4030',.85],['#cdbfa6',.82],['#9c8f7d',.85],['#a4563f',.85],['#ffffff',.8],['#f1efe9',.55],['#c62f2a',.42],['#efb52c',.45],['#2f63ad',.45],['#3b7d4c',.5],['#e8762b',.45],['#17181b',.6],['#ff4a7d',.5],['#37c8ff',.5],['#ffd34a',.5],['#e2a83a',.28,.85],['#ffe2ae',.4],['#d9a984',.7],['#a9a7a1',.86],['#cf8fa6',.88],['#2f8d8b',.5],['#e3ab88',.55],['#c98a5e',.55],['#9c6440',.55],['#6e432b',.55],['#1d1719',.5],['#b94c18',.55],['#d9ab55',.55],['#c3c6cc',.5],['#3f5a82',.85],['#a08a64',.85],['#232f4d',.85],['#e9ddc6',.8],['#a4492c',.75],['#66703f',.85],['#633a58',.8],['#eae5da',.6]];
const bake=(tab)=>tab.map(c=>{const k=[1,3,5].map(i=>lin(parseInt(c[0].slice(i,i+2),16)/255));return [...k,c[1],c[2]||0]});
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
/* packed part -> plain arrays in metres. pro: roughness, metalness, baked light, paint id */
export function arrays(m,k){
  const e=m.ex[k];if(!e)return null;
  const s=e.s,P=e.pos,N=e.nor,M=e.mat,tab=m.kit?TK:TC,pos=new Float32Array(e.v*3),nor=new Float32Array(e.v*3),col=new Float32Array(e.v*3),pro=new Float32Array(e.v*4);
  for(let i=0;i<e.v;i++){
    /* clear glass over a rear lamp is red here, or the car seems to drive backwards */if(!m.kit&&M[i*2]===4&&P[i*3+2]*s<-1)M[i*2]=5;const c=tab[M[i*2]]||tab[1];
    for(let a=0;a<3;a++){pos[i*3+a]=P[i*3+a]*s;nor[i*3+a]=N[i*3+a]/127;col[i*3+a]=c[a]}
    pro[i*4]=c[3];pro[i*4+1]=c[4];pro[i*4+2]=M[i*2+1]/255;pro[i*4+3]=m.kit?(M[i*2]===0?0:M[i*2]===27?15:M[i*2]===17?19:19):M[i*2];
  }
  return {pos,nor,col,pro,idx:Uint32Array.from(e.idx)};
}
/* the whole file: every part as plain arrays */
/* smooth normals of the bare shape: what bending changes is measured against them */
export function faces(pos,idx){const f=new Float32Array(pos.length);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1,X=x/l,Y=y/l,Z=z/l;f[a]+=X;f[a+1]+=Y;f[a+2]+=Z;f[b]+=X;f[b+1]+=Y;f[b+2]+=Z;f[c]+=X;f[c+1]+=Y;f[c+2]+=Z}
  for(let i=0;i<f.length;i+=3){const l=Math.sqrt(f[i]*f[i]+f[i+1]*f[i+1]+f[i+2]*f[i+2])||1;f[i]/=l;f[i+1]/=l;f[i+2]/=l}return f}
/* fewer triangles over the same corners. Corners at one spot count as one point and move together, so no gap opens along a seam; points in a small cell become the one nearest to its middle. c: inside a surface, e: along seams, b: along open edges. Dents stay where they are, whatever is drawn */
export function lite(p,c=.13,e=.1,b=.06){
  const {pos,nor,pro,idx}=p,n=pos.length/3,at=new Uint32Array(n),W=[],key=new Map();
  for(let i=0;i<n;i++){const k=(Math.round(pos[i*3]*5e3)+3e4)*4294967296/16+(Math.round(pos[i*3+1]*5e3)+3e4)*65536+(Math.round(pos[i*3+2]*5e3)+3e4);const s=k+'';let q=key.get(s);if(q===undefined){key.set(s,q=W.length);W.push([i])}else W[q].push(i);at[i]=q}
  const m=W.length,ed=new Map();for(let t=0;t<idx.length;t+=3)for(let j=0;j<3;j++){const x=at[idx[t+j]],y=at[idx[t+(j+1)%3]];if(x===y)continue;const k=x<y?x*m+y:y*m+x;ed.set(k,(ed.get(k)||0)+1)}
  const open=new Uint8Array(m);for(const [k,v] of ed)if(v===1){open[Math.floor(k/m)]=1;open[k%m]=1}
  const side=i=>{const X=nor[i*3],Y=nor[i*3+1],Z=nor[i*3+2],u=Math.abs(X),v=Math.abs(Y),w=Math.abs(Z);return (v>=u&&v>=w?(Y>0?0:1):u>=w?(X>0?2:3):(Z>0?4:5))*32+(pro[i*4+3]&31)};
  const best=new Uint32Array(m),D=new Float64Array(m).fill(1e9),cl=new Map(),of=new Int32Array(m);
  for(let q=0;q<m;q++){const w=W[q],i=w[0]*3,s=w.length>1,r=open[q]?b:s?e:c;of[q]=q;if(!r){best[q]=q;D[q]=-1;continue}const x=Math.floor(pos[i]/r+.5),y=Math.floor(pos[i+1]/r+.5),z=Math.floor(pos[i+2]/r+.5),k=[open[q],x,y,z,...w.map(side).sort((a,b)=>a-b)].join();let f=cl.get(k);if(f===undefined)cl.set(k,f=q);of[q]=f;const d=(pos[i]/r-x)**2+(pos[i+1]/r-y)**2+(pos[i+2]/r-z)**2;if(d<D[f]){D[f]=d;best[f]=q}}
  const to=new Uint32Array(n);for(let i=0;i<n;i++){const w=W[best[of[at[i]]]];if(w.length===1){to[i]=w[0];continue}const s=side(i);let B=w[0],bd=-9;for(const j of w){const d=nor[i*3]*nor[j*3]+nor[i*3+1]*nor[j*3+1]+nor[i*3+2]*nor[j*3+2]+(side(j)===s?4:0);if(d>bd){bd=d;B=j}}to[i]=B}
  const o=[],seen=new Set();for(let t=0;t<idx.length;t+=3){const a=to[idx[t]],b=to[idx[t+1]],d=to[idx[t+2]],A=at[a],B=at[b],E=at[d];if(A===B||B===E||A===E)continue;const m=Math.min(a,b,d),k=m===a?a+','+b+','+d:m===b?b+','+d+','+a:d+','+a+','+b;if(seen.has(k))continue;seen.add(k);o.push(a,b,d)}
  return Uint32Array.from(o)}
export async function decode(buf,kit){const j=unpack(await unzip(buf)),m={ex:j.parts,kit},P={};for(const k in j.parts){P[k]=arrays(m,k);if(!kit&&k!=='lod'&&k!=='far'){P[k].f=faces(P[k].pos,P[k].idx);P[k].li=lite(P[k])}}return {meta:j.meta,P}}
if(typeof WorkerGlobalScope!=='undefined')onmessage=async e=>{const {n,url,kit}=e.data;try{const r=await fetch(url);if(!r.ok)throw Error(r.status);const d=await decode(await r.arrayBuffer(),kit),t=[];for(const k in d.P)for(const a in d.P[k])t.push(d.P[k][a].buffer);postMessage({n,d},t)}catch(x){postMessage({n,e:String(x.message||x)})}};
