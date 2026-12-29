// Göktürk: döşenebilir dağ dokusu. Sırtlı (ridged) çoklu fraktal üretir, üstünden yağmur damlaları geçirip hidrolik erozyonla oyar.
// node tools/gokturk_erozyon.mjs gokdeniz/d/erozyon.bin
import{writeFileSync}from'fs';import{gzipSync}from'zlib'
const N=512,H=new Float32Array(N*N);let s=7
const R=()=>{s=Math.imul(s^s>>>15,0x2c1b3c6d);s=Math.imul(s^s>>>12,0x297a2d39);s^=s>>>15;return(s>>>0)/4294967296}
let q=1;const rnd=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296}
const h2=(x,y,k)=>{let a=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2246822519);a=Math.imul(a^a>>>13,1274126177);a^=a>>>16;return(a>>>0)/4294967296}
const grad=(x,y,p,k)=>{const a=h2(((x%p)+p)%p,((y%p)+p)%p,k)*6.283185;return[Math.cos(a),Math.sin(a)]}
const f=t=>t*t*t*(t*(t*6-15)+10)
function noise(x,y,p,k){const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,d=(i,j)=>{const g=grad(X+i,Y+j,p,k);return g[0]*(u-i)+g[1]*(v-j)},U=f(u),V=f(v);
  return((d(0,0)*(1-U)+d(1,0)*U)*(1-V)+(d(0,1)*(1-U)+d(1,1)*U)*V)*1.5}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=.5,p=4,w=1,t=0;for(let o=0;o<7;o++){let n=1-Math.abs(noise(x/N*p,y/N*p,p,o));n*=n;n*=w;w=Math.min(1,Math.max(0,n*1.9));t+=n*a;a*=.5;p*=2}H[y*N+x]=t*60}
const I=(x,y)=>((y%N+N)%N)*N+((x%N+N)%N)
const at=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=H[I(X,Y)],b=H[I(X+1,Y)],c=H[I(X,Y+1)],d=H[I(X+1,Y+1)];return[a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v,(b-a)*(1-v)+(d-c)*v,(c-a)*(1-u)+(d-b)*u]}
const add=(x,y,m)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;H[I(X,Y)]+=m*(1-u)*(1-v);H[I(X+1,Y)]+=m*u*(1-v);H[I(X,Y+1)]+=m*(1-u)*v;H[I(X+1,Y+1)]+=m*u*v}
const DROPS=260000
for(let i=0;i<DROPS;i++){let x=rnd()*N,y=rnd()*N,dx=0,dy=0,v=1,w=1,sed=0
  for(let k=0;k<42;k++){const[h,gx,gy]=at(x,y);dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=Math.hypot(dx,dy);if(l<1e-6)break;dx/=l;dy/=l;const nx=x+dx,ny=y+dy,dh=at(nx,ny)[0]-h
    const cap=Math.max(-dh,.01)*v*w*4;if(sed>cap||dh>0){const m=dh>0?Math.min(dh,sed):(sed-cap)*.28;sed-=m;add(x,y,m)}else{const m=Math.min((cap-sed)*.28,-dh);sed+=m;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)add(x+a,y+b,-m*(a||b?(a&&b?.06:.09):.4))}
    v=Math.sqrt(Math.max(.01,v*v-dh*4));w*=.985;x=nx;y=ny}}
let lo=1e9,hi=-1e9;for(const v of H){lo=Math.min(lo,v);hi=Math.max(hi,v)}
const o=new Uint8Array(N*N);for(let i=0;i<N*N;i++)o[i]=Math.round((H[i]-lo)/(hi-lo)*255)
const p=new Uint8Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const g=(a,b)=>a<0||b<0?0:o[b*N+a];const d=o[y*N+x]-g(x-1,y)-g(x,y-1)+g(x-1,y-1);const e=((d+128)%256+256)%256-128;p[y*N+x]=e>=0?e*2:-e*2-1}
const z=gzipSync(p,{level:9});writeFileSync(process.argv[2],z);console.log('erozyon',lo.toFixed(1),hi.toFixed(1),z.length>>10,'KB')
if(process.argv[3])writeFileSync(process.argv[3],Buffer.concat([Buffer.from(`P5\n${N} ${N}\n255\n`),Buffer.from(o)]))
