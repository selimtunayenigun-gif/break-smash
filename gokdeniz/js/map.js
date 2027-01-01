// İstanbul haritası: yükselti, kıyı, bitki, yoğunluk ve uydu görüntüsü. Hem oyun (JS) hem ekran kartı (GLSL) aynı sayıları okur.
import {veri} from './dosya.js';
export const SIZE=56000,HALF=28000,N=2048,CELL=SIZE/N;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
export const hash=(x,y,k=0)=>{let a=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,1274126177))|0;a=Math.imul(a^a>>>13,1274126177);a^=a>>>16;return(a>>>8)/16777216};
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* düz alanlar: pistler ve üsler. x,z merkez; a doğrultu (radyan); l,w yarı boy/en; h yükseklik. Pistlerin yeri ve boyu gerçek. */
const run=(ax,az,bx,bz,w)=>({x:(ax+bx)/2,z:(az+bz)/2,a:Math.atan2(bz-az,bx-ax),l:Math.hypot(bx-ax,bz-az)/2,w});
export const AIRPORTS=[
  {id:'ataturk',name:'Atatürk Havalimanı',x:-16700,z:9350,a:Math.atan2(-1.38,2.31),l:1900,w:420,h:26,runs:[{x:-16478,z:9218,a:Math.atan2(-1289,2170),l:1500,w:30}]},
  {id:'istanbul',name:'İstanbul Havalimanı',x:-22450,z:-24250,a:Math.PI/2-.015,l:2950,w:4250,h:82,runs:[run(-24596,-27081,-24536,-22985,30),run(-24807,-27080,-24747,-22980,23),run(-26299,-27055,-26244,-23306,30),run(-26090,-27060,-26033,-23311,23),run(-22150,-26066,-22106,-23029,30),run(-21226,-22071,-18445,-22118,23)]},
  {id:'sabiha',name:'Sabiha Gökçen',x:24950,z:17800,a:Math.atan2(-.655,1.345),l:2200,w:760,h:88,runs:[run(22936,18033,25625,16723,23),run(23723,18898,26897,17354,30)]},
  {id:'samandira',name:'Samandıra Hava Üssü',x:16456,z:6914,a:Math.PI/2,l:900,w:230,h:128,runs:[{x:16456,z:6914,a:Math.PI/2,l:880,w:22}]}];
/* pistin üstü: yan pay ve uç payı kadar geniş dikdörtgen */
const PIST=AIRPORTS.flatMap(a=>a.runs.map(r=>[r.x,r.z,Math.cos(r.a),Math.sin(r.a),r.l,r.w]));
export const pistte=(x,z,yan=0,uc=0)=>{for(const r of PIST){const dx=x-r[0],dz=z-r[1];if(Math.abs(dx*r[2]+dz*r[3])<r[4]+uc&&Math.abs(-dx*r[3]+dz*r[2])<r[5]+yan)return 1}return 0};
export const FLATS=AIRPORTS.map(a=>({...a,f:500}));

async function bin(name,w,h,wide,onp){
  const raw=await veri(name);onp?.(raw.length);
  const b=raw[0]===31&&raw[1]===139?new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):raw;
  if(!w)return b;
  const o=wide?new Int32Array(w*h):new Uint8Array(w*h),n=w*h;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let v=b[i];if(wide)v|=b[n+i]<<8;v=v&1?-(v+1>>1):v>>1;
    o[i]=v+(x?o[i-1]:0)+(y?o[i-w]:0)-(x&&y?o[i-w-1]:0)}
  return o}

/* S: kıyıya uzaklık (4096², 2.5 m basamak, 100 = kıyı çizgisi), G: zemin dokusu, H: yükseklik */
export const SN=4096,M={H:null,G:null,S:null,ero:null,sat:null};
export async function loadMap(onp,big){
  const img=async()=>{const r=await fetch(new URL(`../d/${big?'uydu':'uydu2'}.webp`,import.meta.url));if(!r.ok)throw Error('uydu '+r.status);const b=await r.blob();onp?.(b.size);return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})};
  const [yu,ki,bi,yo,du,er,im]=await Promise.all([bin('yukselti',1024,1024,1,onp),bin('kiyi',SN,SN,0,onp),bin('bitki',N,N,0,onp),bin('yolalan',N,N,0,onp),bin('doluluk',512,512,0,onp),bin('erozyon',512,512,0,onp),img()]);
  M.ero=er;M.S=ki;M.sat=im;
  /* zemin dokusu: R kıyı mesafesi (kaba), G bitki, B bina doluluğu, A ana yola uzaklık */
  const G=new Uint8Array(N*N*4),H=new Float32Array(N*N);
  const bil=(a,n,x,y)=>{x=clamp(x,0,n-1.001);y=clamp(y,0,n-1.001);const X=x|0,Y=y|0,u=x-X,v=y-Y,i=Y*n+X;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+n]*(1-u)+a[i+n+1]*u)*v};
  /* kübik eğriyle iki kat büyütme */
  const up=new Float32Array(N*1024);
  const cub=(p0,p1,p2,p3,t)=>p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
  for(let y=0;y<1024;y++){const r=y*1024;for(let x=0;x<N;x++){const f=(x+.5)/2-.5,i=Math.floor(f),t=f-i,g=k=>yu[r+clamp(i+k,0,1023)];up[y*N+x]=cub(g(-1),g(0),g(1),g(2),t)}}
  for(let y=0;y<N;y++){const f=(y+.5)/2-.5,i=Math.floor(f),t=f-i,r=[-1,0,1,2].map(k=>clamp(i+k,0,1023)*N);
    for(let x=0;x<N;x++){const j=y*N+x,q=y*2*SN+x*2;let h=cub(up[r[0]+x],up[r[1]+x],up[r[2]+x],up[r[3]+x],t)*.25;
      const s=(ki[q]+ki[q+1]+ki[q+SN]+ki[q+SN+1])*.25,sd=(s-100)*2.5,vg=bi[j]/15;
      const cv=bil(du,512,(x+.5)/4-.5,(y+.5)/4-.5)/63;
      if(sd>0)h=-Math.min(42,sd*.32);
      else{const d=-sd,e=er[(y&511)*512+(x&511)]/255;h+=(e-.42)*34*vg*(1-clamp(cv*3))*smooth(80,400,d);h=Math.max(1.6,h);h=Math.max(h*smooth(0,38+h*1.3,d),Math.min(d*.22,1.9))}
      H[j]=h;G[j*4]=s+28;G[j*4+1]=vg*255;G[j*4+2]=cv*255;G[j*4+3]=yo[j]*12}}
  for(const f of FLATS){const c=Math.cos(f.a),s=Math.sin(f.a),R=Math.hypot(f.l,f.w)+f.f,x0=Math.max(0,((f.x-R+HALF)/CELL)|0),x1=Math.min(N-1,((f.x+R+HALF)/CELL)|0),y0=Math.max(0,((f.z-R+HALF)/CELL)|0),y1=Math.min(N-1,((f.z+R+HALF)/CELL)|0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const j=y*N+x;if(G[j*4]>128)continue;const dx=(x+.5)*CELL-HALF-f.x,dz=(y+.5)*CELL-HALF-f.z,u=Math.abs(dx*c+dz*s)-f.l,v=Math.abs(-dx*s+dz*c)-f.w,d=Math.hypot(Math.max(u,0),Math.max(v,0)),k=(1-smooth(0,f.f,d))*smooth(0,260,(128-G[j*4])*2.5);
      if(k>0)H[j]=lerp(H[j],f.h,k)}}
  M.H=H;M.G=G;
  return M}

/* örnekleme */
export function H(x,z){const f=clamp((x+HALF)/CELL-.5,0,N-1.001),g=clamp((z+HALF)/CELL-.5,0,N-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=Y*N+X,a=M.H;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+N]*(1-u)+a[i+N+1]*u)*v}
const ch=(x,z,k)=>{const f=clamp((x+HALF)/CELL-.5,0,N-1.001),g=clamp((z+HALF)/CELL-.5,0,N-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=(Y*N+X)*4+k,a=M.G,r=N*4;return(a[i]*(1-u)+a[i+4]*u)*(1-v)+(a[i+r]*(1-u)+a[i+r+4]*u)*v};
export const shore=(x,z)=>{const f=clamp((x+HALF)/SIZE*SN-.5,0,SN-1.001),g=clamp((z+HALF)/SIZE*SN-.5,0,SN-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=Y*SN+X,a=M.S;return((a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+SN]*(1-u)+a[i+SN+1]*u)*v-100)*2.5}; // >0 deniz
export const veg=(x,z)=>ch(x,z,1)/255,cover=(x,z)=>ch(x,z,2)/255,roadD=(x,z)=>ch(x,z,3)/2;
export function slope(x,z,o=[0,0,0]){const e=20,a=H(x-e,z)-H(x+e,z),b=H(x,z-e)-H(x,z+e),l=Math.hypot(a,2*e,b);o[0]=a/l;o[1]=2*e/l;o[2]=b/l;return o}
export const ground=(x,z)=>Math.max(0,H(x,z));
