// İstanbul planı: yükselti, kıyı, bitki, yoğunluk. Hem oyun (JS) hem ekran kartı (GLSL) aynı sayıları okur.
export const SIZE=56000,HALF=28000,N=2048,CELL=SIZE/N;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
export const hash=(x,y,k=0)=>{let a=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,1274126177))|0;a=Math.imul(a^a>>>13,1274126177);a^=a>>>16;return(a>>>8)/16777216};
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* düz alanlar: pistler ve üsler. x,z merkez; a doğrultu (radyan); l,w yarı boy/en; h yükseklik */
export const AIRPORTS=[
  {id:'ataturk',name:'Atatürk Havalimanı',x:-16700,z:9350,a:Math.atan2(-1.38,2.31),l:1900,w:420,h:26,runs:[{x:-16478,z:9218,a:Math.atan2(-1289,2170),l:1500,w:30}]},
  {id:'istanbul',name:'İstanbul Havalimanı',x:-25250,z:-24600,a:Math.PI/2-.015,l:2100,w:1500,h:72,runs:[{x:-24690,z:-24600,a:Math.PI/2-.015,l:1875,w:30},{x:-26160,z:-24600,a:Math.PI/2-.015,l:1875,w:30}]},
  {id:'sabiha',name:'Sabiha Gökçen',x:24400,z:17900,a:Math.atan2(-.655,1.345),l:1800,w:700,h:88,runs:[{x:24280,z:17378,a:Math.atan2(-.655,1.345),l:1500,w:22},{x:24700,z:18420,a:Math.atan2(-.655,1.345),l:1700,w:30}]},
  {id:'samandira',name:'Samandıra Hava Üssü',x:16456,z:6914,a:Math.PI/2,l:900,w:230,h:128,runs:[{x:16456,z:6914,a:Math.PI/2,l:880,w:22}]}];
export const FLATS=AIRPORTS.map(a=>({...a,f:500}));

async function bin(name,w,h,wide,onp){
  const r=await fetch(new URL(`../d/${name}.bin`,import.meta.url));if(!r.ok)throw Error(name+' '+r.status);
  const raw=new Uint8Array(await r.arrayBuffer());onp?.(raw.length);
  const b=raw[0]===31&&raw[1]===139?new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):raw;
  if(!w)return b;
  const o=wide?new Int32Array(w*h):new Uint8Array(w*h),n=w*h;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let v=b[i];if(wide)v|=b[n+i]<<8;v=v&1?-(v+1>>1):v>>1;
    o[i]=v+(x?o[i-1]:0)+(y?o[i-w]:0)-(x&&y?o[i-w-1]:0)}
  return o}

export const M={H:null,G:null,U:null,roads:null,ero:null};
export async function loadMap(onp){
  const [yu,ki,bi,yo,du,ka,ta,er,rb]=await Promise.all([bin('yukselti',1024,1024,1,onp),bin('kiyi',N,N,0,onp),bin('bitki',1024,1024,0,onp),bin('yolalan',N,N,0,onp),bin('doluluk',512,512,0,onp),bin('kat',512,512,0,onp),bin('taban',512,512,0,onp),bin('erozyon',512,512,0,onp),bin('yollar',0,0,0,onp)]);
  M.ero=er;
  /* zemin dokusu: R kıyı mesafesi, G bitki, B bina doluluğu, A ana yola uzaklık */
  const G=new Uint8Array(N*N*4),H=new Float32Array(N*N);
  const bil=(a,n,x,y)=>{x=clamp(x,0,n-1.001);y=clamp(y,0,n-1.001);const X=x|0,Y=y|0,u=x-X,v=y-Y,i=Y*n+X;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+n]*(1-u)+a[i+n+1]*u)*v};
  /* kübik B-spline ile iki kat büyütme */
  const up=new Float32Array(N*1024);const w0=[.0703125,.7421875-.0625,.2421875+.0078125,.0];
  const cub=(p0,p1,p2,p3,t)=>p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
  for(let y=0;y<1024;y++){const r=y*1024;for(let x=0;x<N;x++){const f=(x+.5)/2-.5,i=Math.floor(f),t=f-i,g=k=>yu[r+clamp(i+k,0,1023)];up[y*N+x]=cub(g(-1),g(0),g(1),g(2),t)}}
  for(let y=0;y<N;y++){const f=(y+.5)/2-.5,i=Math.floor(f),t=f-i,r=[-1,0,1,2].map(k=>clamp(i+k,0,1023)*N);
    for(let x=0;x<N;x++){const j=y*N+x;let h=cub(up[r[0]+x],up[r[1]+x],up[r[2]+x],up[r[3]+x],t)*.25;
      const sd=(ki[j]-100)*2.5,vg=bil(bi,1024,(x+.5)/2-.5,(y+.5)/2-.5)/15;
      const cv=bil(du,512,(x+.5)/4-.5,(y+.5)/4-.5)/63;
      if(sd>0)h=-Math.min(42,sd*.32);
      else{const d=-sd,e=er[(y&511)*512+(x&511)]/255;h+=(e-.42)*46*vg*(1-clamp(cv*3))*smooth(80,400,d);h=Math.max(1.6,h);h=Math.max(h*smooth(0,38+h*1.3,d),Math.min(d*.22,1.9))}
      H[j]=h;G[j*4]=ki[j]+28;G[j*4+1]=vg*255;G[j*4+2]=cv*255;G[j*4+3]=yo[j]*12}}
  for(const f of FLATS){const c=Math.cos(f.a),s=Math.sin(f.a),R=Math.hypot(f.l,f.w)+f.f,x0=Math.max(0,((f.x-R+HALF)/CELL)|0),x1=Math.min(N-1,((f.x+R+HALF)/CELL)|0),y0=Math.max(0,((f.z-R+HALF)/CELL)|0),y1=Math.min(N-1,((f.z+R+HALF)/CELL)|0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=(x+.5)*CELL-HALF-f.x,dz=(y+.5)*CELL-HALF-f.z,u=Math.abs(dx*c+dz*s)-f.l,v=Math.abs(-dx*s+dz*c)-f.w,d=Math.hypot(Math.max(u,0),Math.max(v,0)),k=1-smooth(0,f.f,d),j=y*N+x;
      if(k>0){H[j]=lerp(H[j],f.h,k);if(d<=90){G[j*4+2]=0;G[j*4]=Math.min(G[j*4],108);G[j*4+1]=Math.min(G[j*4+1],70);G[j*4+3]=240}}}}
  M.H=H;M.G=G;M.kat=ka;M.taban=ta;M.dol=du;
  /* yollar: değişken uzunluklu farklar */
  {const o=[];let p=0;const vi=()=>{let v=0,s=0,b;do{b=rb[p++];v|=(b&127)<<s;s+=7}while(b&128);return v&1?-(v+1>>1):v>>1};
    for(let n=vi();n--;){const c=vi(),m=vi();let x=0,z=0;const q=[];for(let i=0;i<m;i++){x+=vi();z+=vi();q.push([x*2,z*2])}o.push({c,q})}M.roads=o}
  return M}

/* örnekleme */
export function H(x,z){const f=clamp((x+HALF)/CELL-.5,0,N-1.001),g=clamp((z+HALF)/CELL-.5,0,N-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=Y*N+X,a=M.H;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+N]*(1-u)+a[i+N+1]*u)*v}
const ch=(x,z,k)=>{const f=clamp((x+HALF)/CELL-.5,0,N-1.001),g=clamp((z+HALF)/CELL-.5,0,N-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=(Y*N+X)*4+k,a=M.G,r=N*4;return(a[i]*(1-u)+a[i+4]*u)*(1-v)+(a[i+r]*(1-u)+a[i+r+4]*u)*v};
export const shore=(x,z)=>(ch(x,z,0)-128)*2.5;            // >0 deniz
export const veg=(x,z)=>ch(x,z,1)/255,cover=(x,z)=>ch(x,z,2)/255,roadD=(x,z)=>ch(x,z,3)/2;
const lo=(a,x,z)=>{const n=512,f=clamp((x+HALF)/SIZE*n-.5,0,n-1.001),g=clamp((z+HALF)/SIZE*n-.5,0,n-1.001),X=f|0,Y=g|0,u=f-X,v=g-Y,i=Y*n+X;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+n]*(1-u)+a[i+n+1]*u)*v};
export const floors=(x,z)=>lo(M.kat,x,z)/4,foot=(x,z)=>lo(M.taban,x,z);
export function slope(x,z,o=[0,0,0]){const e=20,a=H(x-e,z)-H(x+e,z),b=H(x,z-e)-H(x,z+e),l=Math.hypot(a,2*e,b);o[0]=a/l;o[1]=2*e/l;o[2]=b/l;return o}
export const ground=(x,z)=>Math.max(0,H(x,z));

/* semtler: Voronoi hücreleri. Her semtin sokak açısı, ada boyu ve kıvrımı ayrı; tablo ekran kartına da gider */
export const DC=1100,DN=54,D=new Float32Array(DN*DN*8);
export function districts(){
  for(let j=0;j<DN;j++)for(let i=0;i<DN;i++){const x=(i+.5+(hash(i,j,1)-.5)*.86)*DC-DN*DC/2,z=(j+.5+(hash(i,j,2)-.5)*.86)*DC-DN*DC/2;
    let gx=0,gz=0;for(let k=0;k<8;k++){const a=k*.785,c=Math.cos(a),s=Math.sin(a),h=ground(x+c*300,z+s*300)+Math.max(-shore(x+c*300,z+s*300),-200)*.12;gx+=c*h;gz+=s*h}
    const g=Math.hypot(gx,gz),a=g>12?Math.atan2(gz,gx)+Math.PI/2:hash(i,j,3)*Math.PI,fl=floors(x,z),ft=foot(x,z),plan=ft>22||fl>8?1:0;
    const bu=plan?105+hash(i,j,4)*60:62+hash(i,j,4)*52,bv=plan?66+hash(i,j,5)*22:43+hash(i,j,5)*12,o=(j*DN+i)*8;
    D[o]=x;D[o+1]=z;D[o+2]=Math.cos(a);D[o+3]=Math.sin(a);D[o+4]=bu;D[o+5]=bv;D[o+6]=plan?0:6+hash(i,j,6)*12;D[o+7]=plan?5.5:3.6+hash(i,j,7)*1.2}}
export const warp=(x,z,A)=>[x+A*Math.sin(z/83+x/310),z+A*Math.sin(x/97-z/270)];
/* noktanın semti: en yakın iki çekirdek ve sınıra uzaklık */
export function district(x,z,o){const I=Math.floor(x/DC+DN/2),J=Math.floor(z/DC+DN/2);let b=1e18,c=1e18,bi=-1,ci=-1;
  for(let j=J-1;j<=J+1;j++)for(let i=I-1;i<=I+1;i++){if(i<0||j<0||i>=DN||j>=DN)continue;const k=(j*DN+i)*8,d=(D[k]-x)**2+(D[k+1]-z)**2;if(d<b){c=b;ci=bi;b=d;bi=k}else if(d<c){c=d;ci=k}}
  o.k=bi;o.e=ci<0?999:(c-b)/(2*Math.hypot(D[ci]-D[bi],D[ci+1]-D[bi+1]));return o}
