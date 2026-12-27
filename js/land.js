// Land and air: eroded height map, clipmap terrain to the horizon, scattered sunlight, buildings put together by wave function collapse
import {T,G,TEX,NOISE,ROAD,clamp,mix,smooth} from './gfx.js';
import {box as box3,join} from './models.js';
const box=(w,h,d,x,y,z,c,ro,me)=>box3(w,h,d,x,y,z,c,ro,me,0,1);
export const rng=s=>{let a=s*2654435761>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}};

/* ---------- hydraulic erosion: rain drops run downhill, dig where fast, drop what they carry where slow ---------- */
const N=256;
export function erode(drops=26000){
  const r=rng(77),H=new Float32Array(N*N),flow=new Float32Array(N*N),sed=new Float32Array(N*N),L=[];for(let o=0;o<6;o++){const n=3<<o,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();L.push(a)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,a=.5,w=1;for(let o=0;o<6;o++){const n=3<<o,u=x/N*n,v=y/N*n,i=u|0,j=v|0;let f=u-i,g=v-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const l=L[o],i1=(i+1)%n,j1=(j+1)%n;let q=mix(mix(l[j*n+i],l[j*n+i1],f),mix(l[j1*n+i],l[j1*n+i1],f),g);q=1-Math.abs(q*2-1);q*=q;s+=q*a*w;w=clamp(q*1.6,0,1);a*=.5}H[y*N+x]=s}
  const raw0=H.slice(),M=N-1,at=(x,y)=>H[(y&M)*N+(x&M)],K=40;const br=[];let bs=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const w=Math.max(0,2.4-Math.hypot(i,j));if(w>0){br.push([i,j,w]);bs+=w}}
  for(let k=0;k<drops;k++){let x=r()*N,y=r()*N,dx=0,dy=0,v=1,w=1,c=0;
    for(let t=0;t<34;t++){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=at(i,j)*K,b=at(i+1,j)*K,d=at(i,j+1)*K,e=at(i+1,j+1)*K,gx=(b-a)*(1-g)+(e-d)*g,gy=(d-a)*(1-f)+(e-b)*f,h=a*(1-f)*(1-g)+b*f*(1-g)+d*(1-f)*g+e*f*g;dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=Math.hypot(dx,dy);if(l<1e-5)break;dx/=l;dy/=l;x+=dx;y+=dy;
      const I=Math.floor(x),J=Math.floor(y),F=x-I,Q=y-J,h2=(at(I,J)*(1-F)*(1-Q)+at(I+1,J)*F*(1-Q)+at(I,J+1)*(1-F)*Q+at(I+1,J+1)*F*Q)*K,dh=h2-h,cap=Math.max(-dh,.01)*v*w*4;flow[(j&M)*N+(i&M)]+=w;
      if(c>cap||dh>0){const q=dh>0?Math.min(dh,c):(c-cap)*.3;c-=q;const p=(X,Y,m)=>{const z=(Y&M)*N+(X&M);H[z]+=q*m/K;sed[z]+=q*m};p(i,j,(1-f)*(1-g));p(i+1,j,f*(1-g));p(i,j+1,(1-f)*g);p(i+1,j+1,f*g)}
      else{const q=Math.min((cap-c)*.3,-dh);c+=q;for(const [X,Y,m] of br)H[((j+Y)&M)*N+((i+X)&M)]-=q*m/bs/K}
      v=Math.sqrt(Math.max(.02,v*v-dh*.6));w*=.985}}
  const norm=A=>{let a=1e9,b=-1e9;for(const v of A){a=Math.min(a,v);b=Math.max(b,v)}for(let i=0;i<A.length;i++)A[i]=(A[i]-a)/(b-a);return A};norm(H);norm(raw0);const pack=(A,on)=>{const d=new Uint16Array(N*N*4),h=T.DataUtils.toHalfFloat;for(let i=0;i<N*N;i++){d[i*4]=h(A[i]);d[i*4+1]=h(on?clamp(Math.log(1+flow[i])/6,0,1):0);d[i*4+2]=h(on?clamp(sed[i]*.6,0,1):0);d[i*4+3]=h(1)}const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
  return {on:{H,t:pack(H,1)},off:{H:raw0,t:pack(raw0,0)}};
}
export const sampleH=(H,u,v)=>{u=u*N-.5;v=v*N-.5;const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,M=N-1,a=(j&M)*N,b=((j+1)&M)*N,c=i&M,d=(i+1)&M;return mix(mix(H[a+c],H[a+d],f),mix(H[b+c],H[b+d],f),g)};
/* dunes: the wind piles sand into long ridges, slow rise, sharp crest, steep fall. Same picture size as the hills, so every shader can use it as it is.
   g: how close to the hard ground between two dunes */
export function dunes(){
  const r=rng(41),L=[3,5,9,18].map(n=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();return [n,a]}),no=(o,u,v)=>{const [n,l]=L[o],x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=((j%n)+n)%n*n,b=(((j+1)%n)+n)%n*n,c=((i%n)+n)%n,d=(((i+1)%n)+n)%n;return mix(mix(l[a+c],l[a+d],f),mix(l[b+c],l[b+d],f),g)};
  const wave=p=>{const t=((p%1)+1)%1;return t<.72?Math.pow(Math.sin(t/.72*1.5708),1.5):1-smooth(0,1,(t-.72)/.28)},H=new Float32Array(N*N),K=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N,v=(y+.5)/N,w=no(0,u,v)*1.5+no(1,u+.3,v)*.7+no(2,u,v+.4)*.2,a=.30+.85*smooth(.2,.75,no(1,u+.6,v+.1)*.7+no(0,u,v+.5)*.3),b=wave(5*u+2*v+w),c=wave(9*u-7*v+w*1.6+no(2,u,v)*.6);H[y*N+x]=b*a+c*.20*(1-.5*b)+no(0,u+.5,v)*.35;K[y*N+x]=smooth(.30,.06,b)*smooth(.55,.25,c*.5+a*.3)}
  let lo=1e9,hi=-1e9;for(const q of H){lo=Math.min(lo,q);hi=Math.max(hi,q)}const d=new Uint16Array(N*N*4),h=T.DataUtils.toHalfFloat;for(let i=0;i<N*N;i++){H[i]=(H[i]-lo)/(hi-lo);d[i*4]=h(H[i]);d[i*4+1]=h(K[i]);d[i*4+2]=h(0);d[i*4+3]=h(1)}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return {H,t};
}
/* both the game and the shader use these numbers */
export const HILL=620,HILLH=17,MOUNT=3600;

/* ---------- Rayleigh and Mie scattering, worked out once per level on the processor ---------- */
const RE=6360,RA=6420,BR=[.0058,.0135,.0331],BM=.0042,HR=8,HM=1.2,OZ=[.00065,.00188,.00008];
const hit=(y,mu,R)=>{const b=y*mu,d=b*b-y*y+R*R;return -b+Math.sqrt(Math.max(0,d))};
function depth(y,mu,n=6){const L=hit(y,mu,RA)/n;let r=0,m=0,o=0;for(let i=0;i<n;i++){const t=(i+.5)*L,h=Math.sqrt(y*y+t*t+2*y*mu*t)-RE;if(h<0)return null;r+=Math.exp(-h/HR)*L;m+=Math.exp(-h/HM)*L;o+=Math.max(0,1-Math.abs(h-25)/15)*L}return [r,m,o]}
const trans=(d,k=1)=>BR.map((b,i)=>Math.exp(-(b*d[0]+BM*k*1.1*d[1]+OZ[i]*d[2])));
export function sunlight(sinE,haze=1){const d=depth(RE+.2,Math.max(.03,sinE));return trans(d,haze)}
function scatter(dx,dy,dz,S,haze){const y=RE+.2,mu=dy,L=Math.min(hit(y,mu,RA),dy<.02?260:900),n=14,dt=L/n,c=dx*S.x+dy*S.y+dz*S.z,pr=3/(16*Math.PI)*(1+c*c),g=.76,pm=3/(8*Math.PI)*((1-g*g)*(1+c*c))/((2+g*g)*Math.pow(1+g*g-2*g*c,1.5));let r=0,m=0,o=0;const O=[0,0,0];
  for(let i=0;i<n;i++){const t=(i+.5)*dt,R=Math.sqrt(y*y+t*t+2*y*mu*t),h=R-RE,a=Math.exp(-h/HR)*dt,b=Math.exp(-h/HM)*dt;r+=a;m+=b;o+=Math.max(0,1-Math.abs(h-25)/15)*dt;const ms=(y*S.y+t*c)/R,d=depth(R,ms,5);if(!d)continue;for(let k=0;k<3;k++){const T0=Math.exp(-(BR[k]*(r+d[0])+BM*haze*1.1*(m+d[1])+OZ[k]*(o+d[2])));O[k]+=T0*(BR[k]*a*pr+BM*haze*b*pm)+(BR[k]*a*.035+BM*haze*b*.02)*Math.exp(-(BR[k]*r+BM*haze*m))}}return O}
const LW=48,LH=24;
export class Air{
  constructor(){this.d=new Uint16Array(LW*LH*4);this.t=new T.DataTexture(this.d,LW,LH,T.RGBAFormat,T.HalfFloatType);this.t.magFilter=this.t.minFilter=T.LinearFilter;this.t.wrapS=T.ClampToEdgeWrapping;this.t.wrapT=T.ClampToEdgeWrapping;this.keep={}}
  /* while driving: a new table grows a few columns at a time */
  drift(S,haze){const J=this.job;if(!this.hor)return this.set(S,Math.round(haze));if(!J){if(this.jy!==undefined&&Math.abs(S.y-this.jy)<.004&&Math.abs(haze-this.jh)<.12)return;const sy=Math.max(.01,S.y);this.jy=S.y;this.jh=haze;this.job={i:0,s:{x:0,y:sy,z:Math.sqrt(1-sy*sy)},haze,d:new Uint16Array(LW*LH*4),A:[0,0,0]};return}
    for(let n=0;n<2&&J.i<LW;n++)this.col(J.d,J.A,J.i++,J.s,J.haze);if(J.i>=LW){this.d.set(J.d);this.t.needsUpdate=true;this.hor.setRGB(...J.A);this.job=null}}
  col(d,A,i,s,haze){const h=T.DataUtils.toHalfFloat,a=(i/(LW-1))*Math.PI;for(let j=0;j<LH;j++){const v=j/(LH-1),y=Math.max(.004,v*v),q=Math.sqrt(1-y*y),c=scatter(Math.sin(a)*q,y,Math.cos(a)*q,s,haze);for(let e=0;e<3;e++){d[(j*LW+i)*4+e]=h(Math.min(60,c[e]*22));if(j===4)A[e]+=c[e]*22/LW}d[(j*LW+i)*4+3]=h(1)}}
  /* u: angle away from the sun (mirror image, so half is enough), v: height, finer near the horizon */
  set(S,haze){const key=S.y.toFixed(3)+haze;let k=this.keep[key];if(!k){const d=new Uint16Array(LW*LH*4),A=[0,0,0],sy=S.y,sh=Math.sqrt(1-sy*sy),s={x:0,y:sy,z:sh};for(let i=0;i<LW;i++)this.col(d,A,i,s,haze);k=this.keep[key]={d,A}}this.d.set(k.d);this.t.needsUpdate=true;this.hor=new T.Color(...k.A)}
}
/* sky(): scattered light under the painted clouds */
export const AIRF=`uniform sampler2D tAir;uniform float uAirK;
vec3 airSky(vec3 d,vec3 S){vec2 a=normalize(d.xz+1e-5),s=normalize(S.xz+1e-5);return texture2D(tAir,vec2((acos(clamp(dot(a,s),-1.,1.))/3.14159265)*(47./48.)+.5/48.,sqrt(clamp(d.y,0.,1.))*(23./24.)+.5/24.)).rgb;}`;

/* ---------- geometry clipmap: rings of the same grid, each twice as coarse, always centred on the camera ---------- */
const CN=64,SEC=24;
export class Clip{
  constructor(root,land,levels=6){
    this.u={tMo:{value:null},tE:{value:null},tG:{value:TEX.grass},tA:{value:TEX.dirt},tR:{value:TEX.rock},uOff:{value:new T.Vector4()},uWave:{value:new T.Vector4()},uK:{value:new T.Vector4(1,0,-.5,0)},uSpan:{value:new T.Vector2()},uTone:{value:new T.Color(1,1,1)},uSplat:{value:1},uSand:{value:0},tW:{value:TEX.sand}};
    const pos=[],i0=[],i1=[];for(let j=0;j<=CN;j++)for(let i=0;i<=CN;i++)pos.push(i-CN/2,0,j-CN/2);const q=CN/4-2;for(let j=0;j<CN;j++)for(let i=0;i<CN;i++){const a=j*(CN+1)+i,t=[a,a+CN+1,a+1,a+1,a+CN+1,a+CN+2];i0.push(...t);const x=i-CN/2+.5,z=j-CN/2+.5;if(Math.abs(x)>q||Math.abs(z)>q)i1.push(...t)}
    const P=new T.BufferAttribute(new Float32Array(pos),3),Nn=new T.BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3);this.m=[];this.mat=this.material();
    /* a ring is cut like a cake: only the pieces in front of the eye are drawn. The list goes round twice, so that any run of pieces is one stretch */
    let ring=null;{const a=Array.from({length:SEC},()=>[]);for(let t=0;t<i1.length;t+=6){const i=i1[t],x=i%(CN+1)-CN/2+.5,z=Math.floor(i/(CN+1))-CN/2+.5;a[Math.floor((Math.atan2(x,z)/6.28319+1)%1*SEC)].push(...i1.slice(t,t+6))}this.at=[0];i1.length=0;for(let r=0;r<2;r++)for(const q of a){i1.push(...q);this.at.push(i1.length)}}
    for(let l=0;l<levels;l++){const g=new T.BufferGeometry();g.setAttribute('position',P);g.setAttribute('normal',Nn);g.setIndex(l?ring??=new T.BufferAttribute(Uint16Array.from(i1),1):i0);const m=new T.Mesh(g,this.mat);m.frustumCulled=false;m.renderOrder=2;const s=6*(1<<l);m.scale.set(s,1,s);m.userData.s=s;root.add(m);this.m.push(m)}
  }
  show(v){for(const m of this.m)m.visible=!!v}
  /* f: where the eye looks, tx ty: how wide and high */
  view(fx,fy,fz,tx,ty){const c=Math.hypot(fx,fz),d=c-ty*Math.abs(fy),w=d>.15?Math.atan(tx/d)+.24:9;let a=0,n=SEC;if(w<2.6){const m=Math.atan2(fx,fz)/6.28319*SEC,h=w/6.28319*SEC;a=Math.floor(m-h);n=Math.min(SEC,Math.floor(m+h)+1-a);a=(a%SEC+SEC)%SEC}for(let l=1;l<this.m.length;l++)this.m[l].geometry.setDrawRange(this.at[a],this.at[a+n]-this.at[a])}
  move(x,z){for(const m of this.m){const s=m.userData.s*2;m.position.set(Math.round(x/s)*s,0,Math.round(z/s)*s)}}
  material(){
    const H=`uniform sampler2D tE,tMo;uniform float uSide;
float shore(float s){return smoothstep(uHalf+14.,uHalf+50.,s*uSide);}
uniform vec4 uOff,uWave,uK;uniform vec2 uSpan;
float baseY(float z){return smoothstep(40.,200.,z)*(uWave.x*sin(z/uWave.y)+uWave.z*sin(z/uWave.w));}
float landY(vec2 p,float lod){float a=abs(p.x-roadX(p.y));float h=baseY(p.y)*(1.-smoothstep(200.,900.,a)*.7)+uK.y+smoothstep(uHalf+8.,uHalf+70.,a)*(textureLod(tE,p/${HILL}.+uOff.xy,lod).r*${HILLH}.-3.);float k=shore(p.x-roadX(p.y));if(k>=1.)return -14.;vec4 q=textureLod(tMo,p/${MOUNT}.+uOff.zw,lod);float e=q.r;return mix(h,-14.,k)+(1.-k)*smoothstep(170.,1500.,a)*(e*e*uK.x+20.*e);}`;
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.95});m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;varying float vA;${ROAD}${H}`).replace('#include <begin_vertex>',`vec3 transformed=position;{vec3 w=(modelMatrix*vec4(position,1.)).xyz;float cs=modelMatrix[0].x;
 /* the outer edge of each ring slides onto the coarser grid outside it, so there are no cracks */
 vec2 r=max(abs(position.xz)-${CN/2-8}.,0.);float mo=clamp(max(r.x,r.y)/6.,0.,1.);vec2 od=mod(position.xz+${CN}.,2.);float y=landY(w.xz,0.);if(mo>0.){float y2=.5*(landY(w.xz-od*cs,0.)+landY(w.xz+od*cs,0.));y=mix(y,y2,mo);}
 float a=abs(w.x-roadX(w.z));vA=a;float in_=(1.-smoothstep(112.,146.,a))*smoothstep(uSpan.x,uSpan.x+20.,w.z)*(1.-smoothstep(uSpan.y-30.,uSpan.y-6.,w.z));y-=in_*30.+(1.-smoothstep(30.,60.,a))*.6;transformed.y=y;vW=vec3(w.x,y,w.z);}`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;varying float vA;uniform sampler2D tG,tA,tR,tW;uniform vec3 uTone;uniform float uWet,uNormK,uSplat,uSnow,uSand,uWindK;${NOISE}${ROAD}${H}vec3 gN;`)
      .replace('#include <color_fragment>',`vec2 P=vW.xz;float D=length(vViewPosition),e=max(5.,D*.010),ld=log2(max(1.,D/900.));float h0=landY(P,ld),hx=2.*(landY(P+vec2(e,0.),ld)-h0),hz=2.*(landY(P+vec2(0.,e),ld)-h0);float bo=1.+.9*smoothstep(400.,1200.,vA);gN=normalize(vec3(-hx*bo,2.*e,-hz*bo));
 vec4 E1=texture2D(tE,P/${HILL}.+uOff.xy),E2=texture2D(tMo,P/${MOUNT}.+uOff.zw);float mt=smoothstep(250.,1200.,vA);vec2 fs=mix(E1.gb,E2.gb,mt);
 float fp=DOT(P);float big=fbml(P*.012,fp-6.4),near=exp(-D*.004);vec4 g=mix(texture2D(tG,P*.021),texture2D(tG,P*.2),near),a=texture2D(tA,P*.034),rx=texture2D(tR,vW.zy*.012),rz=texture2D(tR,vW.xy*.012);vec4 rk=mix(rz,rx,smoothstep(.35,.65,abs(gN.x)/(abs(gN.x)+abs(gN.z)+.001)));
 /* splat weights: steep = rock, gullies = gravel, flats = grass and fields, slopes = woods */
 float sl=1.-gN.y;vec4 w=vec4(1.,smoothstep(.45,.62,big+fs.y*.3)*(1.-mt*.6),smoothstep(.10,.30,sl+mt*.05)*1.6,smoothstep(.45,.8,fs.x)*.9);w=pow(w*(.35+vec4(g.z,a.z,rk.z,a.z)),vec4(3.));w/=dot(w,vec4(1.));if(uSplat<.5)w=vec4(1.,0.,0.,0.);
 float wood=smoothstep(.50,.58,fbml(P*.02+4.,fp-5.6)+.16*vnl(P*.12,fp-3.)-.05)*(1.-smoothstep(.22,.4,sl))*smoothstep(90.,200.,vA)*uSplat*(1.-uSand);
 vec3 c=w.x*mix(vec3(.10,.125,.040),vec3(.225,.20,.085),smoothstep(.3,.7,big))*(.5+1.*g.z)+w.y*vec3(.27,.20,.115)*(.5+.8*a.z)+w.z*mix(vec3(.17,.155,.14),vec3(.30,.275,.245),rk.z)*(.6+.6*rk.z)+w.w*vec3(.30,.275,.235)*(.5+.8*a.z);
 c=mix(c,vec3(.028,.050,.020)*(.5+1.2*vnl(P*.35,fp-1.5)),wood);/* snow lies on what is high and not too steep */{float sn=smoothstep(185.,285.,vW.y+big*60.-sl*150.+fs.x*40.)*smoothstep(400.,1100.,vA)*(1.-uSand);c=mix(c,vec3(.74,.78,.84)*(.8+.3*rk.z),sn);}if(uSide!=0.)c=mix(c,vec3(.40,.32,.21)*(.6+.6*a.z),smoothstep(-5.2,-6.6,vW.y+(big-.5)*1.6));c=mix(c,vec3(.26,.18,.11),(1.-smoothstep(uHalf-1.,uHalf+2.,vA))*(1.-uK.w));c=mix(c,vec3(.07,.07,.072),(1.-smoothstep(uHalf-1.,uHalf+2.,vA))*uK.w);
 /* winter: white fields, dark woods with snow between the trees, bare rock on steep faces */if(uSnow>0.){float sn=1.-smoothstep(.30,.62,sl+rk.z*.12)*.8;sn*=1.-wood*.62;c=mix(c,vec3(.70,.745,.80)*(.86+.2*g.z)*mix(1.,.93,big),sn*uSnow);}
 /* desert: sand up to the horizon, hard ground in the hollows, bare rock where the far mountains are steep */
 if(uSand>0.){vec3 sd=mix(vec3(.47,.315,.165),vec3(.60,.425,.24),big);vec4 wv=texture2D(tW,mat2(.8,.6,-.6,.8)*P*.031+.3);sd*=mix(1.,.80+.36*wv.z,uWindK*near);sd=mix(sd,vec3(.44,.345,.24)*(.8+.3*a.z),E1.g*(1.-mt));float ro=smoothstep(.07,.20,sl+rk.z*.05)*mt;sd=mix(sd,mix(vec3(.23,.145,.095),vec3(.38,.25,.16),rk.z),ro);c=mix(sd,vec3(.31,.215,.13),1.-smoothstep(uHalf-1.,uHalf+2.,vA));w=vec4(1.-ro,0.,ro,0.);g.xy=mix(vec2(.5),wv.xy,near*uWindK);}
 vec2 nn=(w.x*(g.xy*2.-1.)*.5+w.y*(a.xy*2.-1.)*.5+w.z*(rk.xy*2.-1.)*1.3)*uNormK;gN=normalize(gN+vec3(nn.x,0.,nn.y)*.7);diffuseColor.rgb=c*uTone*mix(1.,.72,uWet);`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};return m}
}

/* ---------- wave function collapse ---------- */
/* cells w x h; tiles have a weight; ok(a,b,dir) says whether b may stand right of (0) or above (1) a */
export function wfc(w,h,tiles,ok,allow,rand,wrap=false){
  const n=tiles.length;for(let tries=0;tries<40;tries++){const cell=Array.from({length:w*h},(_,i)=>tiles.map((t,k)=>allow(k,i%w,Math.floor(i/w)))),left=c=>c.reduce((s,v)=>s+(v?1:0),0);let bad=false;
    const spread=q=>{while(q.length&&!bad){const i=q.pop(),x=i%w,y=Math.floor(i/w);for(const [dx,dy,dir,rev] of [[1,0,0,0],[-1,0,0,1],[0,1,1,0],[0,-1,1,1]]){let X=x+dx,Y=y+dy;if(wrap)X=(X+w)%w;if(X<0||X>=w||Y<0||Y>=h)continue;const j=Y*w+X,C=cell[j];let ch=false;for(let b=0;b<n;b++){if(!C[b])continue;let any=false;for(let a=0;a<n&&!any;a++)any=cell[i][a]&&(rev?ok(b,a,dir):ok(a,b,dir));if(!any){C[b]=false;ch=true}}if(ch){if(!left(C)){bad=true;break}q.push(j)}}}};
    spread([...cell.keys()]);
    while(!bad){let best=null,be=1e9;cell.forEach((c,i)=>{if(left(c)<2)return;let s=0,l=0;tiles.forEach((t,k)=>{if(c[k]){s+=t.w;l+=t.w*Math.log(t.w)}});const e=Math.log(s)-l/s+rand()*.01;if(e<be){be=e;best=i}});if(best===null)break;let s=0;tiles.forEach((t,k)=>{if(cell[best][k])s+=t.w});let r=rand()*s,p=-1;for(let k=0;k<n;k++)if(cell[best][k]){p=k;r-=tiles[k].w;if(r<=0)break}cell[best]=cell[best].map((_,k)=>k===p);spread([best])}
    if(!bad)return cell.map(c=>tiles[c.indexOf(true)].k)}
  return null}
const FT=[{k:'win',w:5},{k:'balc',w:3},{k:'wall',w:1.2},{k:'ac',w:1},{k:'stair',w:.8},{k:'door',w:1},{k:'shop',w:2},{k:'low',w:1.4}],UP={win:1,balc:1,wall:1,ac:1,stair:1};
const okF=(a,b,d)=>{const A=FT[a].k,B=FT[b].k;if(d===0){if(A==='wall'&&B==='wall')return false;if(A==='stair'&&B==='stair')return false;if(A==='door'&&B==='door')return false;if(A==='balc'&&B==='balc')return false;return true}
  if(A==='door')return B==='stair';if(B==='stair')return A==='stair'||A==='door';if(A==='stair')return B==='stair';if(A==='shop')return B==='win'||B==='ac'||B==='balc';if(A==='balc'||B==='balc')return A===B||A==='low'||A==='shop'||A==='win'||B==='win';return true};
/* a building: nx,nz modules of 3 m, floors of 3 m */
export function building(nx,nz,nf,seed,pal,shops,pitched,lite=false){
  const r=rng(seed),w=2*(nx+nz),M=3,g=wfc(w,nf,FT,okF,(k,x,y)=>y===0?!UP[FT[k].k]&&(shops||FT[k].k!=='shop')||(FT[k].k==='wall'&&nf===1):!!UP[FT[k].k],r,true)||Array.from({length:w*nf},(_,i)=>i<w?'low':'win');
  const id=(p,k)=>{for(let i=3;i<p.pro.length;i+=4)p.pro[i]=k;return p};/* strips of the trim sheet: bricks or plaster, stone at the foot */
  const W=nx*M,D=nz*M,H=nf*M,wl=pal[0]==='#c98f73'?2:1,P=[id(box(W,H+3.4,D,0,H/2-1.7,0,pal[0],.92),wl),id(box(W+.14,.9,D+.14,0,.1,0,pal[2],.95),8)];for(let f=1;f<nf;f++)if(!pitched)P.push(id(box(W+.12,.10,D+.12,0,f*M,0,pal[1],.9),7));
  if(pitched){const e=new T.BufferGeometry(),h=2.1,a=W/2+.5,b=D/2+.5,v=[[-a,H,-b],[a,H,-b],[a,H,b],[-a,H,b],[-a+b*.8,H+h,0],[a-b*.8,H+h,0]],F=[[3,2,5],[3,5,4],[1,0,4],[1,4,5],[0,3,4],[2,1,5],[0,1,2],[0,2,3]],p=[];for(const f of F)for(const i of f)p.push(...v[i]);e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.computeVertexNormals();const n=p.length/3,c=new T.Color('#9a4428'),col=new Float32Array(n*3),pro=new Float32Array(n*4);for(let i=0;i<n;i++){col.set([c.r,c.g,c.b],i*3);pro.set([.9,0,.95,4],i*4)}P.push({pos:Float32Array.from(p),nor:Float32Array.from(e.attributes.normal.array),col,pro,idx:Uint32Array.from({length:n},(_,i)=>i)},id(box(.7,1.6,.7,W*.2,H+1.7,-.6,'#8a5a44',.95),2))}
  else{P.push(id(box(W+.3,.25,D+.3,0,H+.1,0,pal[1],.9),7));for(const s of [1,-1])P.push(box(W+.3,.6,.18,0,H+.45,s*(D/2+.06),pal[0],.9),box(.18,.6,D+.3,s*(W/2+.06),H+.45,0,pal[0],.9));P.push(id(box(2.6,2.2,2.6,W*.15,H+1.2,0,pal[1],.9),7));for(let i=0;i<3;i++)P.push(box(.9,.7,.9,-W*.3+i*1.3,H+.7,D*.25*(i%2?1:-1),i%2?'#c9ccd0':'#4a6a8a',.5,.3))}
  const face=(x,f,k)=>{/* local frame of one wall module */let c,ax;if(x<nx){c=[-W/2+1.5+x*M,D/2];ax=0}else if(x<nx+nz){c=[W/2,D/2-1.5-(x-nx)*M];ax=1}else if(x<2*nx+nz){c=[W/2-1.5-(x-nx-nz)*M,-D/2];ax=2}else{c=[-W/2,-D/2+1.5+(x-2*nx-nz)*M];ax=3}
    const n=[[0,1],[1,0],[0,-1],[-1,0]][ax],t=[[1,0],[0,-1],[-1,0],[0,1]][ax],B=(w,h,d,u,y,o,col,ro=.7,me=0,id=19)=>{if(lite&&(w<.1&&d<.13||h<.1&&d<.25))return;const X=c[0]+t[0]*u+n[0]*o,Z=c[1]+t[1]*u+n[1]*o,b=box(ax%2?d:w,h,ax%2?w:d,X,f*M+y,Z,col,ro,me);if(id!==19)for(let i=3;i<b.pro.length;i+=4)b.pro[i]=id;P.push(b)};
    const gl=(w,h,u,y)=>{const X=u=>[c[0]+t[0]*u+n[0]*.03,c[1]+t[1]*u+n[1]*.03],a=X(u-w/2),b=X(u+w/2),y0=f*M+y-h/2,y1=y0+h;P.push({pos:Float32Array.from([a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y1,a[1]]),nor:Float32Array.from([n,n,n,n].flatMap(q=>[q[0],0,q[1]])),col:new Float32Array(12).fill(.02),pro:Float32Array.from([.06,0,1,21,.06,0,1,21,.06,0,1,21,.06,0,1,21]),idx:Uint32Array.from([0,1,2,0,2,3])})};
    const fr=(w,h,u,y,c2='#e6e3da')=>{gl(w,h,u,y);B(w+.16,.08,.12,u,y+h/2+.04,.05,c2);B(w+.26,.09,.2,u,y-h/2-.04,.08,c2);for(const s of [1,-1])B(.08,h,.12,u+s*(w/2+.04),y,.05,c2);B(.05,h,.07,u,y,.05,c2)};
    if(k==='win'||k==='ac'||k==='low')fr(1.35,k==='low'?1.2:1.45,0,1.6);if(k==='ac')B(.8,.55,.34,.95,.75,.2,'#d5d8d8',.5);if(k==='low')for(let i=-2;i<3;i++)B(.03,1.2,.03,i*.26,1.6,.16,'#2a2c2e',.5,.6);
    if(k==='balc'){fr(1.8,2.05,0,1.2);B(2.7,.14,1.15,0,.05,.57,pal[1],.9,0,7);B(2.7,.07,.07,0,1.05,1.1,'#33363a',.5,.6);for(const s of [1,-1])B(.07,.07,1.1,s*1.32,1.05,.56,'#33363a',.5,.6);for(let i=0;i<9;i++)B(.03,.95,.03,-1.3+i*.325,.57,1.1,'#33363a',.5,.6)}
    if(k==='stair')fr(.7,1.9,0,1.5,pal[1]);if(k==='door'){B(1.3,2.3,.10,0,1.15,.05,'#5a3522',.6,0,9);B(.4,1.1,.04,0,1.5,.11,'#11151a',.1);B(2,.14,1,0,2.55,.5,pal[1],.9)}
    if(k==='shop'){gl(2.6,2.0,0,1.15);B(2.8,.12,.14,0,.1,.06,'#3a3d40');B(2.9,.55,.16,0,2.48,.1,['#a8321f','#1f5a8a','#2f7a4a','#d09a1c'][Math.floor(r()*4)],.5);B(2.9,.06,1.1,0,2.2,.55,['#c23a2a','#e2ddd0','#2f6f9f'][Math.floor(r()*3)],.8,0,18)}};
  for(let f=0;f<nf;f++)for(let x=0;x<w;x++)face(x,f,g[f*w+x]);return join(P)}
/* what stands on each lot beside the motorway: bands away from the road (up), along the road (right) */
const LT=[{k:'kule',w:2},{k:'blok',w:3},{k:'dukkan',w:2},{k:'park',w:2.2},{k:'yol',w:1.1}];
const okL=(a,b,d)=>{const A=LT[a].k,B=LT[b].k;if(d===1)return (A==='yol')===(B==='yol')&&!(A==='kule'&&B==='dukkan');if(A==='yol'&&B==='yol')return false;if(A==='kule'&&B==='kule')return false;return true};
export const lots=(seed,n=3)=>wfc(n,2,LT,okL,(k,x,y)=>!(LT[k].k==='dukkan'&&y>0),rng(seed));
