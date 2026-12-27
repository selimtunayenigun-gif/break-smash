// Renderer: shared shader pieces, vehicle material, generated surface textures and the post chain
import * as T from './lib/three.min.js';
export {T};
const V2=(x=0,y=0)=>new T.Vector2(x,y),V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

/* the twelve effects, each can be switched off in the graphics menu */
/* cars whose own movement counts in the motion blur */
const MV=[0,1,2,3,4,5,6,7],JIT=[2,3,4,5,6,7,8,9].map(i=>[2,3].map(b=>{let f=1,r=0,k=i;while(k){f/=b;r+=f*(k%b);k=Math.floor(k/b)}return r-.5}));
export const FX={noise:1,normal:1,rough:1,ao:1,gi:1,shadow:1,rain:1,ssr:1,mblur:1,rim:1,fog:1,bloom:1,aces:1,erode:1,clip:1,splat:1,air:1,ibl:1,rays:1,wfc:1,room:1,pbr:1,ridge:1,sea:1,vapor:1,cloud:1,lens:1,dune:1,bake:1,wind:1,grade:1,occ:1,soft:1,sss:1,planar:1,imp:1,lm:1,trim:1,taa:1,eye:1};
/* what all materials know about the scene */
export const G={uTime:{value:0},/* burning cars: place and strength of the two nearest, they light up everything around them */uFire:{value:[new T.Vector4(),new T.Vector4()]},/* number of the picture: noise that changes every time is averaged away */uFr:{value:0},uTl:{value:new T.Vector4(20,34,46,1.25)},uRimC:{value:new T.Color()},uRimK:{value:1},uSun:{value:V3(.4,.6,.5)},uNight:{value:0},uRain:{value:0},uWet:{value:0},uNoiseK:{value:1},uNormK:{value:1},uRoughK:{value:1},/* light inside of things: 0 off, 1 simple, 2 with the depth the lamp has seen. Shadows: quality, picture widths per metre, depth per metre, how soft the sky is */uSss:{value:1},uSoft:{value:new T.Vector4(0,1/92,1/219,1)},
  uTun:{value:new T.Vector4()},uLampS:{value:0},uLampC:{value:new T.Color('#ffb867')},uRoadA:{value:new T.Vector4()},uRoadB:{value:new T.Vector4()},uHalf:{value:8},uRoom:{value:1},uSplatK:{value:1},tTr:{value:null},uTs:{value:[]},uTrim:{value:1},uSide:{value:0},uSunK:{value:1},uPbr:{value:1},uSnow:{value:0},/* wind marks and cracks, baked pictures, dust on top of things */uWindK:{value:1},uBake:{value:1},uDust:{value:0},uDustC:{value:new T.Color('#b98e58')}};

/* Soft shadows: sharp where a thing touches the ground, wider the further away it is. The lamp's picture only answers "covered or not", so the same spots are asked again for things that are at least 1, 4 and 10 m away.
   The ground under the filter is a tilted plane, not a step: g follows it, otherwise a low sun would shade flat ground */
{const C=T.ShaderChunk,k='shadowmap_pars_fragment',s=C[k],i=s.indexOf('if ( frustumTest ) {',s.indexOf('float getShadow( sampler2DShadow'));
C[k]='uniform vec4 uSoft;uniform float uFr;\n'+s.slice(0,i)+`
/* four neighbouring pixels share what they found: four times the samples for the price of two subtractions. Some chips measure only one row of the four; the other row then keeps its own value */
#define QUAD(v) v-=dFdx(v)*(qm.x-.5)*qf.x;v-=dFdy(v)*(qm.y-.5)*qf.y;
#define SMP(o,m) texture(shadowMap,vec3(shadowCoord.xy+(o),shadowCoord.z+clamp(dot(g,o),-3.*uSoft.z,3.*uSoft.z)-(m)*uSoft.z))
if(uSoft.x>.5){vec3 dx=dFdx(shadowCoord.xyz),dy=dFdy(shadowCoord.xyz);float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)<1e-12?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;
 float ph=interleavedGradientNoise(gl_FragCoord.xy+uFr*5.588)*PI2,s=0.,far=0.,hit=0.,r=1.;int n=uSoft.x>1.5?4:3;float R=.5*uSoft.y;vec2 qm=mod(floor(gl_FragCoord.xy),2.),qf=step(abs(vec2(dFdx(qm.x*qm.y),dFdy(qm.x*qm.y))-qm.yx),vec2(.5));
 if(frustumTest){for(int i=0;i<4;i++){if(i>=n)break;s+=SMP(vogelDiskSample(i,n,ph)*R,.06);}float c=SMP(vec2(0.),.0);if(s+c<=float(n)+.999){hit=1.;
 for(int i=0;i<4;i++){if(i>=n)break;vec2 o=vogelDiskSample(i,n,ph)*R*.8;far+=(1.-SMP(o,1.))*1.2+(1.-SMP(o,4.))*3.2+(1.-SMP(o,10.))*6.;}far/=max(1.,float(n)+1.-s-c);}}
 QUAD(far)QUAD(hit)if(frustumTest&&hit>.01){far/=hit;float w=clamp((.030+.042*far)*uSoft.w,.030,uSoft.x>1.5?.85:.5)*uSoft.y;int m=uSoft.x>1.5?10:7;r=0.;for(int i=0;i<10;i++){if(i>=m)break;r+=SMP(vogelDiskSample(i,m,ph)*w,.03);}r/=float(m);}QUAD(r)return mix(1.,clamp(r,0.,1.),shadowIntensity);}
`+s.slice(i)}
/* Subsurface scattering. w: how far each colour travels under the surface and so comes round the edge into the shade.
   thru: is there sunlight m metres deeper inside? Then the thing is thin here and glows from behind */
const SSS=`uniform float uSss;
vec3 wrapL(float nl,vec3 w){return clamp((vec3(nl)+w)/(1.+w),0.,1.)-max(nl,0.);}
float thru(float m){
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 vec3 c=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;if(uSss>1.5&&c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.){float p=interleavedGradientNoise(gl_FragCoord.xy+uFr*5.588)*PI2;vec2 o=vec2(cos(p),sin(p))*.09*uSoft.y;c.z-=m*uSoft.z;return .5*(texture(directionalShadowMap[0],vec3(c.xy+o,c.z))+texture(directionalShadowMap[0],vec3(c.xy-o,c.z)));}
#endif
 return -1.;}`;
/* Ls towards the sun, Cs its light here (shadow included), C0 the same without shadow, Vs towards the eye; adds to sub */
export const subsurface=(f,body)=>f.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+SSS).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
if(uSss>.5){vec3 Ls=directLight.direction,Vs=normalize(vViewPosition),Cs=directLight.color,C0=directionalLights[0].color,sub=vec3(0.);float nl=dot(normal,Ls);
${body}
reflectedLight.directDiffuse+=sub*RECIPROCAL_PI;}
#endif`);

/* white noise in a picture. x and y hold two neighbouring layers of a 3D lattice, so one filtered look-up gives smooth 3D noise */
{const n=256,r=new Uint8Array(n*n),d=new Uint8Array(n*n*4);let s=1234567;for(let i=0;i<n*n;i++){s=(Math.imul(s,1664525)+1013904223)|0;r[i]=(s>>>16)&255}for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=r[y*n+x];d[i+1]=r[((y+239)&255)*n+((x+37)&255)];d[i+2]=r[((y+91)&255)*n+((x+151)&255)];d[i+3]=255}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;G.tN={value:t}}
export const NOISE=`uniform highp sampler2D tN;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tN,(mod(i,256.)+f+.5)*.00390625,0.).x;}
/* the same for things far away: l says how many cells (as a power of two) fall into one dot of the picture. Then it is their mean that is seen, not one of them by chance: the ground must not boil */
float vnl(vec2 p,float l){if(l>5.)return .5;vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tN,(mod(i,256.)+f+.5)*.00390625,max(l,0.)).x;}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);i=mod(i,256.);vec2 r=textureLod(tN,(mod(i.xy+vec2(37.,239.)*i.z,256.)+f.xy+.5)*.00390625,0.).xy;return mix(r.x,r.y,f.z);}
float fbm2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbml(vec2 p,float l){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vnl(p,l+float(i));p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
#define DOT(P) (.5*log2(max(1e-9,length(dFdx(P))*length(dFdy(P))))+.35)
`;
/* the road's centre line is one formula, known to the game and to every shader */
export const ROAD=`uniform vec4 uRoadA,uRoadB;uniform float uHalf;
float roadX(float z){float k=smoothstep(30.,260.,z);return k*(uRoadA.x*sin(z/uRoadA.y+uRoadA.z)-uRoadA.x*sin(uRoadA.z)+uRoadB.x*sin(z/uRoadB.y+uRoadB.z)-uRoadB.x*sin(uRoadB.z));}`;
/* street lamps every 44 m: light pools for every material without real light sources */
export const LAMP=`uniform float uLampS;uniform vec3 uLampC;uniform vec4 uTun;
/* how deep a point is inside the tunnel; its lamps hang every 7 m */
float tunIn(vec3 p){if(uTun.w<.5||p.z<uTun.x-2.||p.z>uTun.y+2.||abs(p.x-roadX(p.z))>uTun.z)return 0.;return smoothstep(-2.,15.,min(p.z-uTun.x,uTun.y-p.z));}
uniform vec4 uFire[2];
vec3 fireAt(vec3 p){vec3 c=vec3(0.);for(int i=0;i<2;i++)if(uFire[i].w>.01){vec3 d=p-uFire[i].xyz;c+=vec3(1.,.36,.075)*uFire[i].w*2.6/(1.+dot(d,d)*.6);}return c;}
/* the same light on a surface: only the side that looks at the fire gets it */
vec3 fireOn(vec3 p,vec3 n){vec3 c=vec3(0.);if(uFire[0].w<=0.)return c;for(int i=0;i<2;i++)if(uFire[i].w>.01){vec3 d=uFire[i].xyz-p;float l=dot(d,d);c+=vec3(1.,.36,.075)*uFire[i].w*4.2/(1.+l*.6)*max(0.,dot(n,d)/sqrt(l+.01)*.85+.15);}return c;}
vec3 lampPool0(vec3 p){float tn=tunIn(p);if(tn>0.)return vec3(1.,.77,.54)*.86*tn*(.55+.75*pow(.5+.5*cos(p.z*.8976),2.));if(uLampS<=0.)return vec3(0.);float c=floor(p.z/44.+.5),z=c*44.,s=mod(c,2.)<.5?1.:-1.;vec2 d=vec2(p.x-roadX(z)-s*(uHalf-2.2),p.z-z);float a=exp(-dot(d,d)*.011);
 float z2=z+(p.z>z?44.:-44.);vec2 e=vec2(p.x-roadX(z2)+s*(uHalf-2.2),p.z-z2);a+=exp(-dot(e,e)*.011);return uLampC*a*uLampS;}
vec3 lampPool(vec3 p){return lampPool0(p)+(uFire[0].w>0.?fireAt(p):vec3(0.));}`;

/* ---------- textures made of noise: xy normal, z height, w roughness ---------- */
export const TEX={};
function lattice(n,seed){const a=new Float32Array(n*n);let s=seed*7919+13;for(let i=0;i<a.length;i++){s=(s*1103515245+12345)&0x7fffffff;a[i]=s/0x7fffffff}return a}
export function makeTextures(size=256){
  const N=size,tile=(oct,base,seed,fn)=>{
    const H=new Float32Array(N*N),L=[];for(let o=0;o<oct;o++)L.push(lattice(base<<o,seed+o));
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,a=.5;for(let o=0;o<oct;o++){const n=base<<o,u=x/N*n,v=y/N*n,i=u|0,j=v|0,f=u-i,g=v-j,F=f*f*(3-2*f),Gg=g*g*(3-2*g),l=L[o],i1=(i+1)%n,j1=(j+1)%n;
      s+=a*fn(mix(mix(l[j*n+i],l[j*n+i1],F),mix(l[j1*n+i],l[j1*n+i1],F),Gg),o);a*=.5}H[y*N+x]=s}
    return H};
  const pack=(H,str,rough)=>{const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=H[i],dx=(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N])*str,dy=(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x])*str,l=Math.hypot(dx,dy,1);
      d[i*4]=(-dx/l*.5+.5)*255;d[i*4+1]=(-dy/l*.5+.5)*255;d[i*4+2]=clamp(h,0,1)*255;d[i*4+3]=clamp(rough(h),0,1)*255}
    const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
  const id=v=>v,ridge=v=>1-Math.abs(v*2-1);
  /* dirt with pebbles */
  const dirt=tile(6,4,1,id),peb=lattice(40,99);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*40,v=y/N*40;let b=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=(Math.floor(u)+i+40)%40,cy=(Math.floor(v)+j+40)%40,r=peb[cy*40+cx];if(r<.6)continue;const px=Math.floor(u)+i+.2+.6*peb[(cy*17+cx*3)%1600],py=Math.floor(v)+j+.2+.6*peb[(cy*5+cx*29)%1600],R=(r-.45)*.9,q=1-((u-px)**2+(v-py)**2)/(R*R);if(q>b)b=q}dirt[y*N+x]+=Math.sqrt(b)*.16}
  TEX.dirt=pack(dirt,9,h=>1.05-h*.35);
  TEX.grass=pack(tile(5,16,21,(v,o)=>o>1?ridge(v):v),7,h=>.98-h*.2);
  TEX.mud=pack(tile(5,3,41,ridge),11,h=>.75-h*.5);
  {const a=tile(6,3,81,ridge),b=tile(4,8,91,id);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,s=.5+.5*Math.sin((y/N*14+b[i]*2.2)*6.2832);a[i]=a[i]*.75+s*.16+b[i]*.12}TEX.rock=pack(a,8,h=>1.05-h*.3)}
  /* wind marks: long crests that wander, fork and end, gentle on the windward side, steep behind */
  {const a=tile(3,3,101,id),b=tile(3,4,111,id),gr=lattice(N,161),H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,f=((y/N*15+(a[i]-.45)*5.2+.35*Math.sin(x/N*12.566))%1+1)%1,h=f<.68?Math.sin(f/.68*1.5708)**1.4:Math.cos((f-.68)/.32*1.5708)**1.2;H[i]=.12+h*(.35+.75*smooth(.28,.62,b[i]))*.72+(gr[i]-.5)*.05}TEX.sand=pack(H,5.5,h=>1.05-h*.12)}
  /* dried ground: plates with curled edges, deep cracks between them, finer ones inside */
  {const w1=tile(3,6,121,id),w2=tile(3,6,131,id),cr=(u,v,n,l)=>{const X=u*n,Y=v*n,i=Math.floor(X),j=Math.floor(Y);let a=9,b=9,q=0;for(let t=-1;t<2;t++)for(let s=-1;s<2;s++){const c=((j+t+n)%n)*n+(i+s+n)%n,d=Math.hypot(i+s+.1+.8*l[c]-X,j+t+.1+.8*l[(c*31+7)%(n*n)]-Y);if(d<a){b=a;a=d;q=c}else if(d<b)b=d}return [b-a,l[(q*13+5)%(n*n)]]},l1=lattice(8,141),l2=lattice(21,151),H=new Float32Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N+(w1[i]-.45)*.07,v=y/N+(w2[i]-.45)*.07,[e,q]=cr(u,v,8,l1),[f]=cr(u,v,21,l2);H[i]=clamp(.60+q*.12+.16*Math.exp(-e*7)+(w1[i]-.5)*.12-.95*Math.exp(-((e/.055)**2))-.34*Math.exp(-((f/.05)**2))*(q>.35?1:.25),0,1)}TEX.crack=pack(H,6,h=>1.02-h*.12)}
  TEX.asphalt=pack(tile(4,32,61,id),3.2,h=>1.1-h*.55);
}

/* ---------- vehicles: paint, dents, bare metal, mud, rain drops, rim light ---------- */
/* drawings on the paint: they run over all panels because they are laid out on the whole car */
const WRAP=`
vec3 carbon(vec3 p,vec3 n,vec3 f){vec3 a=abs(n);vec2 q=(a.y>.6?p.xz:a.x>.6?p.zy:p.xy)*130.;float s=smoothstep(.25,1.1,max(max(f.x,f.y),f.z)*130.);vec2 c=floor(q);float t=mod(c.x+floor(c.y*.5+.25)*2.+c.y,4.)<2.?1.:0.;vec2 g=fract(q)-.5;float k=mix(.012+.05*t*(1.-1.6*dot(g,g)),.03,s);return vec3(k,k*1.03,k*1.1);}
float ed(float d,float w){return smoothstep(-w,w,d);}
vec3 wrap(vec3 pc,vec3 p,vec3 n,vec3 f){float L=uDim.w-uDim.z,Z=(p.z-uDim.z)/L,Y=p.y/uDim.y,x=abs(p.x),s=0.,wx=f.x+.0015,wy=f.y/uDim.y+.0015,wz=(f.z+f.y)/L+.001;bool sd=abs(n.x)>.55;int k=int(uFin.z+.5);
 if(k==1){if(n.y>.12)s=1.-ed(x-.27,wx);}
 else if(k==2){if(n.y>.12)s=ed(x-.085,wx)*(1.-ed(x-.30,wx));}
 else if(k==3){if(sd){float c=Y-.34-.10*(1.-Z);s=ed(c,wy)*(1.-ed(c-.065,wy));s=max(s,ed(c+.032,wy)*(1.-ed(c+.014,wy)));}}
 else if(k==4){float c=.44+.05*sin(Z*5.5+.6);s=1.-ed(Y-c,wy);float r=ed(Y-c-.012,wy)*(1.-ed(Y-c-.024,wy));s=max(s,r);}
 else if(k==5){vec2 q=(sd||abs(n.z)>.6?vec2(abs(n.z)>.6?p.x:p.z,p.y):p.xz)*9.;vec2 c=floor(q);float e=mod(c.x+c.y,2.),fd=smoothstep(.15,.85,Z+.22*(h21(c+3.)-.5));s=e*step(fd,.62);}
 else if(k==6){float u=(sd?p.y*7.:x*8.5)+1.7,t=vn(vec3(u,p.z*1.1,3.))*.75+vn(vec3(u*2.3,p.z*2.2,9.))*.3,q=Z-.50-.42*(t-.42);s=ed(q,wz*3.+.004);pc=mix(pc,uStrC,s);float s2=ed(q-.055,wz*3.+.004);return mix(pc,mix(uStrC*vec3(1.,.62,.25)+vec3(.28,.12,0.),vec3(1.,.72,.12),ed(q-.16,.05)),s2*.9);}
 else if(k==7){float a=vn(p*3.3+4.),b=vn(p*3.9+21.),w=.02+length(f)*2.;pc=mix(pc,uStrC,ed(a-.54,w));return mix(pc,mix(pc,uStrC,.5)*.45,ed(b-.60,w));}
 else if(k==8){float u=(sd||abs(n.z)>.6)?Z*L+p.y*.75:Z*L+.55+x*.5,c=fract(u*2.6),d=mix(.92,-.12,Z);s=ed(d-c,(f.z+f.y)*2.6+.004)*ed(c,.01);}
 else if(k==9){float g=p.z*2.+sin(p.x*9.+p.y*7.+3.*vn(p*2.6))*.55+vn(p*4.)*1.1;s=ed(abs(fract(g*1.5)-.5)-.27,fwidth(g)*1.5+.01);}
 return mix(pc,uStrC,s);}`;
/* colours come as their roots (models.js, bytes) */
const ROOT=`vColor=vec4(color.rgb*color.rgb,1.);
#ifdef USE_INSTANCING_COLOR
vColor.rgb*=instanceColor.rgb;
#endif`;
export function vehicleMaterial({paint='#c9402b',glass=false,coat=true,rust=0}={}){
  const u={uPaint:{value:new T.Color(paint)},uHead:{value:1},uTail:{value:.35},uMud:{value:0},uMudC:{value:new T.Color('#5b4128')},uBurn:{value:0},uRust:{value:rust},uFlash:{value:0},uPaint2:{value:new T.Color(paint)},uStrC:{value:new T.Color('#f2f0ea')},uFin:{value:new T.Vector3()},uDim:{value:new T.Vector4(.85,1.4,-1.9,1.9)},uRimP:{value:new T.Vector4()},uRimF:{value:new T.Vector2(.28,.9)},uTyr:{value:new T.Vector4()},uTyI:{value:.7},uCal:{value:new T.Color('#c4221a')},uHeadC:{value:new T.Color(1,.94,.82)},uTint:{value:new T.Vector4()}};
  const m=new (coat?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color:0xffffff,vertexColors:true,roughness:.4,metalness:0,side:T.DoubleSide,transparent:glass,envMapIntensity:1.1});
  if(coat){m.clearcoat=1;m.clearcoatRoughness=.06}if(glass){m.opacity=.5;m.depthWrite=false;m.forceSinglePass=true}
  m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,G);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPro;attribute vec3 aDmg;varying vec2 vWear;varying vec4 vPro;varying float vDmg;varying vec3 vO,vOn,vW;`).replace('#include <color_vertex>',ROOT).replace('#include <begin_vertex>',`#include <begin_vertex>
vPro=vec4(aPro.xyz,aPro.w*255.);vDmg=aDmg.x;vWear=aDmg.yz;vO=position;vOn=normal;
#ifdef USE_INSTANCING
vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vW=(modelMatrix*vec4(position,1.)).xyz;
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vPro;varying float vDmg;varying vec2 vWear;varying vec3 vO,vOn,vW;uniform vec3 uPaint,uPaint2,uStrC,uFin,uMudC,uRimC,uSun,uCal,uHeadC;uniform vec4 uDim,uRimP,uTyr,uTint;uniform vec2 uRimF;uniform float uTyI,uHead,uTail,uMud,uBurn,uRust,uRimK,uTime,uRain,uWet,uNormK,uRoughK,uNoiseK,uNight,uFlash,uPbr;${NOISE}${ROAD}${LAMP}${WRAP}vec3 flk;`)
    .replace('#include <color_fragment>',`int id=int(vPro.w+.5);bool isP=id==0;vec3 fO=fwidth(vO),bc=vColor.rgb;/* size of a pixel on the metal: what is finer than that melts together, or it would flicker */float fl=length(fO);float ro=vPro.x,me=vPro.y,cc=isP||id==2?1.:0.;if(isP){vec3 pc=uPaint;
#ifndef GLASSY
 /* chosen in the garage: x = finish (1 matt, 3 satin metal, 4 chrome, 5 carbon), y = pearl (another colour at a flat angle), z = drawing */
 if(uFin.y>0.)pc=mix(uPaint,uPaint2,uFin.y*smoothstep(.15,.85,1.-abs(dot(normalize(vNormal),normalize(vViewPosition)))));
 if(uFin.x>4.5)pc=mix(carbon(vO,vOn,fO),pc*.5,.16);if(uFin.z>0.)pc=wrap(pc,vO,vOn,fO);
 if(uFin.x>.5){if(uFin.x<1.5){cc=0.;ro=.62;}else if(uFin.x<3.5){cc=0.;ro=.36;me=.88;}else if(uFin.x<4.5){cc=0.;ro=.07;me=1.;pc=mix(pc,vec3(.86),.22);}else{ro=.3;cc=.55;}}
#endif
 bc*=pc;}
#ifndef GLASSY
 else if(id==22){bc=carbon(vO,vOn,fO);cc=.6;}else if(id==11&&uRimP.w>0.){bc=uRimP.rgb;ro=uRimF.x;me=uRimF.y;}else if(id==23){bc=uCal;cc=1.;}
 else if(id==10&&uTyr.w>0.){float q=length(vO.yz),u=(q-uTyI)/(1.-uTyI);if(q<1.02&&abs(vO.x)>.085){float w=fO.y*2.+.02;vec2 b=uTyr.w>1.5?vec2(.40,.54):vec2(.10,.50);float s=smoothstep(b.x-w,b.x+w,u)*(1.-smoothstep(b.y-w,b.y+w,u));bc=mix(bc,uTyr.rgb,s*.9);ro=mix(ro,.6,s);}}
#endif
 float dm=clamp(vDmg,0.,1.);
#ifdef GLASSY
 float ck=0.;if(dm>.02){vec2 q=(abs(vOn.x)>.7?vO.zy:vec2(vO.x,vO.y-vO.z*sign(vOn.z)))*9.;vec2 g=floor(q),f=fract(q);float d1=9.,d2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),c=o+vec2(h21(g+o),h21(g+o+17.))-f;float d=dot(c,c);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  float cw=max(.05,fl*11.);ck=(1.-smoothstep(.0,cw,sqrt(d2)-sqrt(d1)))*smoothstep(.05,.5,dm)*min(1.,.075/cw);}
 diffuseColor.rgb=mix(mix(vec3(.015,.02,.024),uTint.rgb,uTint.a),vec3(.85),ck);diffuseColor.a=mix(mix(.48,.95,uTint.a),.9,ck)+dm*.1;ro=mix(.05,.6,ck);me=.9*uTint.a*step(.05,max(uTint.r,uTint.b))*(1.-ck);
#else
 float n1=vn(vO*9.),n2=vn(vO*vec3(30.,190.,7.)),n3=mix(vn(vO*38.),.5,smoothstep(.4,1.2,fl*38.)),ew=min(.12,fl*3.);
 if(isP&&uRust>0.){float r=smoothstep(.80-.16*uRust,.86,vn(vO*2.3+3.)*.45+n1*.35+n3*.2+.12*smoothstep(.6,.3,vO.y));bc=mix(bc,vec3(.20,.075,.03)*(.6+n3),r);ro=mix(ro,.95,r);cc*=1.-r;}
 /* scratches first, then primer, then bare torn metal */
 float ke=isP?1.:.45,scr=mix(smoothstep(.60,.70,n2),.2,smoothstep(.5,1.5,dot(fO,vec3(30.,190.,7.))))*smoothstep(.04,.4,dm)*smoothstep(.35,.6,n1)*ke,chip=smoothstep(.56-ew,.60+ew,dm*.40+n1*.52+n3*.16-.10)*step(.01,dm)*ke,bare=smoothstep(.64-ew,.69+ew,dm*.42+n1*.50+n3*.18-.12)*step(.05,dm)*ke;
 if(id!=15&&id!=5){bc=mix(bc,vec3(.32,.31,.30),scr*.7*uNoiseK);bc=mix(bc,vec3(.24,.235,.23),chip*uNoiseK);bc=mix(bc,vec3(.42,.41,.40)*(.55+.5*n3),bare*uNoiseK);ro=mix(ro,.42+.3*n3,max(chip,scr*.6));me=mix(me,.85,bare);cc*=1.-max(chip,scr);}
 else bc=mix(bc,vec3(.05),smoothstep(.25,.6,dm));
 /* rubbed paint: thin lines that follow the touch, deeper ones show bare metal */
 float sw=clamp(vWear.x,0.,1.);if(sw>.01&&(isP||id==1||id==7)){vec3 q=abs(vOn.y)>.7?vO.xzy:vO;float a1=vn(vec3(q.x*3.,q.y*150.+q.z*3.,q.z*1.6)),a2=vn(vec3(q.x*3.+9.,q.y*62.-q.z*2.,q.z*2.3)),br=vn(vec3(q.x*2.,q.y*7.,q.z*3.1));float f1=smoothstep(.80-.22*sw,.86-.18*sw,a1)*smoothstep(.55-.45*sw,.75-.4*sw,br),f2=smoothstep(.86-.16*sw,.90-.14*sw,a2)*smoothstep(.62-.4*sw,.8-.35*sw,br);f1*=1.-.75*smoothstep(.5,1.5,fO.y*150.);f2*=1.-.7*smoothstep(.5,1.5,fO.y*62.);bc=mix(bc,mix(bc,vec3(.62),.62),f1*.85);bc=mix(bc,vec3(.33,.33,.34),f2);ro=mix(ro,.5,max(f1,f2));me=mix(me,.7,f2*.8);cc*=1.-max(f1,f2);}
 /* metal flakes under the lacquer: each one tilted its own way, gone where the eye cannot split them */
 flk=vec3(0.);if(isP&&uPbr>.5&&uRust<.5&&uFin.x<4.5){float pw=length(fO)*260.,fd=1.-smoothstep(.5,1.6,pw);me=mix(me,.42,cc);ro=mix(ro,.34,cc);if(fd>0.){vec3 q=floor(vO*260.);flk=(vec3(h31(q),h31(q+7.),h31(q+13.))-.5)*.42*fd*cc;}}
 /* soot and burnt paint only where the fire is */
 float so=clamp(vWear.y,0.,1.);if(so>.01){float e=smoothstep(.35,.62,so+(n1-.5)*.55+(n3-.5)*.2);bc=mix(bc,bc*vec3(.42,.30,.22),smoothstep(.05,.4,so)*.8);bc=mix(bc,vec3(.014,.012,.011)+.045*n3*n3,e);bc=mix(bc,vec3(.21,.20,.19),e*smoothstep(.62,.75,n1)*.5);ro=mix(ro,.95,e);me*=1.-e;cc*=1.-smoothstep(.1,.4,so);}
 if(!gl_FrontFacing){bc=bc*.18+.012;ro=.85;me=0.;cc=0.;}
 float mh=uMud*(1.25-.9*smoothstep(.15,1.35,vO.y)),mm=smoothstep(.56,.62,mh*.75+vn(vO*5.)*.38+vn(vO*21.)*.22-.12)*step(.001,uMud);
 bc=mix(bc,uMudC*(.6+.6*n3),mm);ro=mix(ro,mix(.95,.35,uWet),mm);me*=1.-mm;cc*=1.-mm;
 /* burnt: the fire eats its way back from the engine. Soot first, then blistered paint, steel gone blue and brown, pale ash where it can settle */
 if(uBurn>.003){float b0=vn(vO*3.1),b1=vn(vO*9.7+3.),b2=vn(vO*31.),bu=smoothstep(0.,.42,uBurn*2.1-.62+vO.z*.17-b0*.62-(b1-.5)*.25);
  vec3 q=mix(vec3(.011,.010,.010),vec3(.035,.032,.031),b2);float st=isP?smoothstep(.50,.66,b1*.6+b0*.4+(b2-.5)*.2):0.;q=mix(q,mix(vec3(.105,.060,.036),vec3(.060,.064,.074),smoothstep(.35,.65,b0))*(.65+.7*b2),st);
  q=mix(q,vec3(.23,.215,.20)*(.7+.6*b2),smoothstep(.25,.9,vOn.y)*smoothstep(.45,.75,b1*.5+b2*.5)*.62);bc=mix(bc,q,bu);ro=mix(ro,mix(.96,.62,st),bu);me*=1.-bu*(1.-.55*st);cc*=1.-smoothstep(0.,.35,bu);}
 diffuseColor.rgb=bc*mix(.5,1.,vPro.z);
#endif`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(.5,ro,uRoughK),.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=me;')
    .replace('#include <normal_fragment_maps>',`#ifndef GLASSY
 {float e=.02;float k=dm*uNormK;vec3 bump=vec3(0.);if(k>.01){vec3 q=vO*8.;float c=vn(q);bump+=(vec3(vn(q+vec3(.2,0,0)),vn(q+vec3(0,.2,0)),vn(q+vec3(0,0,.2)))-c)*2.6*k*(1.-.8*smoothstep(.5,1.5,fl*8.));q=vO*27.;c=vn(q);bump+=(vec3(vn(q+vec3(.25,0,0)),vn(q+vec3(0,.25,0)),vn(q+vec3(0,0,.25)))-c)*1.1*k*(1.-smoothstep(.4,1.2,fl*27.));}
 if(uWet>.3&&vOn.y>.2&&uNormK>.5){vec3 q=vO*vec3(46.,46.,46.);float c=vn(q);bump+=(vec3(vn(q+vec3(.3,0,0)),0.,vn(q+vec3(0,0,.3)))-vec3(c,0.,c))*.5*smoothstep(.55,.8,c)*uWet;}
 normal=normalize(normal-(viewMatrix*vec4(bump-flk,0.)).xyz);vec3 dn=fwidth(normal);roughnessFactor=sqrt(min(1.,roughnessFactor*roughnessFactor+min(.4*dot(dn,dn),.2)));}
#endif`)
    .replace('#include <emissivemap_fragment>',`
#ifndef GLASSY
 {float ok=1.-smoothstep(.22,.5,dm);if(id==15)totalEmissiveRadiance+=uHeadC*uHead*ok*(.5+3.*uNight);if(id==5)totalEmissiveRadiance+=vec3(1.,.035,.015)*uTail*ok*(1.+1.6*uNight);if(id==6)totalEmissiveRadiance+=vec3(1.,.35,.02)*.15*ok;if(id==30||id==31)totalEmissiveRadiance+=bc*6.*ok*step(.5,fract(uTime*2.2+(id==30?0.:.5)))*step(.01,uHead);
 if(uFlash>.01&&uBurn>.1){/* embers: here and there something still glows, and breathes with the wind */float g=smoothstep(.50,.78,vn(vO*2.1+vec3(0.,uTime*.12,0.)+7.)),w=vn(vO*8.),k=vn(vO*24.+w*4.)*.6+vn(vO*61.-w*5.)*.4;k=smoothstep(.54,.80,k)*(.3+.7*vn(vO*5.+uTime*1.4));totalEmissiveRadiance+=vec3(1.,.17,.022)*uBurn*g*(k*1.1+.035)*uFlash;}}
#endif
 {vec3 vv=normalize(vViewPosition);float f=pow(1.-clamp(abs(dot(normalize(normal),vv)),0.,1.),3.2);float up=.45+.55*clamp((vec4(normalize(normal),0.)*viewMatrix).y*.6+.5,0.,1.);totalEmissiveRadiance+=uRimC*f*up*uRimK*(1.-uBurn*.7);}
 totalEmissiveRadiance+=diffuseColor.rgb*(lampPool0(vW)+fireOn(vW,(vec4(normalize(normal),0.)*viewMatrix).xyz))*.55;`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=cc;
#endif`)
    .replace('#include <aomap_fragment>','{float amb=mix(.35,1.,vPro.z);reflectedLight.indirectDiffuse*=amb;reflectedLight.indirectSpecular*=amb;float tn=1.-.93*tunIn(vW);reflectedLight.directDiffuse*=tn;reflectedLight.directSpecular*=tn;reflectedLight.indirectDiffuse*=tn;reflectedLight.indirectSpecular*=mix(.25,1.,tn);}');
    s.fragmentShader=subsurface(s.fragmentShader,`
#ifndef GLASSY
 /* lamp glass is dyed plastic: sunlight that goes in on one side comes out on the other */
 if(id==5||id==6)sub+=(id==5?vec3(.85,.03,.02):vec3(.95,.34,.03))*(wrapL(nl,vec3(.9))*Cs+C0*max(thru(.3),0.)*.35);
#endif`);
    if(glass)s.fragmentShader='#define GLASSY\n'+s.fragmentShader;
  };
  m.customProgramCacheKey=()=>'veh'+(glass?'g':'')+(coat?'c':'');return m;
}
/* car paint is used again and again: preparing a new material costs a phone several milliseconds */
const spare={};
export function carMat(o={}){const {paint='#c0392b',glass=false,coat=true,rust=0}=o,k=(glass?2:0)+(coat?1:0),m=spare[k]?.pop();if(!m){const n=vehicleMaterial(o);n.userData.k=k;return n}const u=m.userData.u;u.uPaint.value.set(paint);u.uHead.value=1;u.uTail.value=.35;u.uMud.value=u.uBurn.value=u.uFlash.value=0;u.uMudC.value.set('#5b4128');u.uRust.value=rust;u.uFin.value.set(0,0,0);u.uRimP.value.w=u.uTyr.value.w=u.uTint.value.w=0;u.uTyI.value=.7;u.uHeadC.value.setRGB(1,.94,.82);return m}
/* colours of the body shop: [name, hex, roughness, metal] */
export const RIMC=[['Fabrika'],['Siyah','#0b0c0e',.22,.35],['Beyaz','#e8e8e4',.3,0],['Altın','#c08a2c',.24,1],['Bronz','#7a4a22',.32,.95],['Krom','#e6e9ec',.05,1],['Antrasit','#3a3e44',.3,.8],['Kırmızı','#b3121a',.25,.2],['Mavi','#1857c4',.25,.3],['Yeşil','#57b018',.3,.1],['Pembe','#e0408f',.3,.1],['Turuncu','#e8590c',.28,.1]];
export const TYRC=[['Siyah'],['Beyaz yanak','#dcdad2',1],['Beyaz çizgi','#dcdad2',2],['Kırmızı çizgi','#c4121a',2],['Sarı çizgi','#e8b50a',2],['Mavi çizgi','#1f6fd6',2],['Yeşil çizgi','#57b018',2]];
export const CALC=[['Fabrika'],['Kırmızı','#c4121a'],['Sarı','#efb80c'],['Mavi','#1857c4'],['Yeşil','#57b018'],['Turuncu','#e8590c'],['Beyaz','#e8e8e4'],['Siyah','#0b0c0e']];
export const HEADC=[['Fabrika'],['Buz mavisi','#8fc4ff'],['Sarı','#ffc21a'],['Mavi','#2f6bff'],['Kırmızı','#ff2a1a'],['Yeşil','#3dff5a'],['Mor','#a04bff']];
export const TINT=[['Fabrika'],['Koyu','#030405',.55],['Kapkara','#020203',1],['Mavi ayna','#15509c',.85],['Altın ayna','#b0681a',.85],['Mor ayna','#5a2490',.85],['Yeşil ayna','#1c7a50',.85]];
export const NEON=[['Yok'],['Mavi','#1a5cff'],['Kırmızı','#ff1420'],['Yeşil','#1cff3a'],['Mor','#8a1cff'],['Pembe','#ff1c9a'],['Turuncu','#ff6a0a'],['Beyaz','#cfe0ff'],['Turkuaz','#0ae0d0']];
/* the player's own choice: c colour, f finish (0 gloss, 1 matt, 2 pearl, 3 satin metal, 4 chrome, 5 carbon), s drawing, c2 its colour, then rims, tyres, brakes, lamps */
export function dressPaint(u,look,base,rust,M){const L=look||{};u.uPaint.value.set(L.c||base);const h=u.uPaint.value.getHSL({});u.uPaint2.value.setHSL((h.h+.30)%1,clamp(h.s*1.1+.25,0,1),clamp(h.l*1.15+.08,.12,.6));u.uStrC.value.set(L.c2||(h.l>.42?'#15161a':'#f2f0ea'));u.uFin.value.set(L.f===2?0:L.f||0,L.f===2?1:0,L.s||0);u.uRust.value=L.c||L.f?0:rust;if(M)u.uDim.value.set(M.W,M.H,M.L[0],M.L[1]);
  const v=(q,a,w)=>q.set(tmpC.set(a).r,tmpC.g,tmpC.b,w),r=RIMC[L.wc||0],t=TYRC[L.tc||0];if(r?.[1]){v(u.uRimP.value,r[1],1);u.uRimF.value.set(r[2],r[3])}else u.uRimP.value.w=0;if(t?.[1])v(u.uTyr.value,t[1],t[2]);else u.uTyr.value.w=0;if(CALC[L.bc]?.[1])u.uCal.value.set(CALC[L.bc][1]);if(HEADC[L.hl]?.[1])u.uHeadC.value.set(HEADC[L.hl][1]);else u.uHeadC.value.setRGB(1,.94,.82)}
export function dressGlass(u,look){const t=TINT[look?.wt||0];if(t?.[1]){tmpC.set(t[1]);u.uTint.value.set(tmpC.r,tmpC.g,tmpC.b,t[2])}else u.uTint.value.w=0}
const tmpC=new T.Color();
export const freeMat=m=>{const l=spare[m.userData.k]??=[];if(!l.includes(m))l.push(m)};
/* seen by the lamp only, never by the camera: switched on between the two (World.shadows) */
const shd=[];export const shadeMat=(both=0)=>shd[both]??=Object.assign(new T.MeshStandardMaterial({side:both?T.DoubleSide:T.FrontSide}),{visible:false}),shadeOn=v=>{for(const m of shd)if(m)m.visible=v};
/* town pieces, trees, props: instanced */
/* trees: how a leaf shrinks and grows with the distance. uTl: up to where all leaves are there, from where to where the picture (far.js) takes over, at most this part of the leaves */
const TREEV=`#if defined( TREE ) && defined( USE_INSTANCING )
{float d=length(instanceMatrix[3].xz-cameraPosition.xz)/length(instanceMatrix[0].xyz),F=max(min(1.25*min(1.,uTl.x*uTl.x/(d*d+.01)),uTl.w),.25),k=smoothstep(0.,1.,(F-aLf.w)/(.2*F));if(aPro.w*255.>17.5)k*=max(1.,1./sqrt(.9*F))*(1.-smoothstep(.35,1.,(d-uTl.y)/(uTl.z-uTl.y)));transformed+=aLf.xyz*(.3*(k-1.));}
#endif`;
export function kitMaterial({leaf=false,card=null,tree=false}={}){
  const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.8,side:leaf?T.DoubleSide:T.FrontSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,card?.u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPro;varying vec4 vPro;varying vec3 vW;uniform float uTime;
#if defined( TREE ) || defined( CARD )
uniform vec4 uTl;
#endif
#ifdef TREE
attribute vec4 aLf;
#endif
#ifndef LEAFY
varying vec3 vRp,vRd,vRn;varying float vRs;
#endif`).replace('#include <color_vertex>',ROOT).replace('#include <begin_vertex>',`#include <begin_vertex>
${card?.v||''}
${tree?TREEV:''}
vPro=vec4(aPro.xyz,aPro.w*255.);
#ifdef USE_INSTANCING
vec4 w4=modelMatrix*instanceMatrix*vec4(transformed,1.);
#else
vec4 w4=modelMatrix*vec4(position,1.);
#endif
vW=w4.xyz;
#ifndef LEAFY
{mat4 mm=modelMatrix;
#ifdef USE_INSTANCING
mm=mm*instanceMatrix;
#endif
vRp=position;vRn=normal;vRd=transpose(mat3(mm))*(w4.xyz-cameraPosition);vRs=fract(dot(mm[3].xz,vec2(.137,.291)));}
#endif
#ifdef LEAFY
transformed.x+=sin(uTime*1.7+vW.x*.4+vW.z*.3)*.012*position.y*step(1.,position.y);
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vPro;varying vec3 vW;uniform vec3 uRimC,uSun;uniform float uSnow,uSunK, uRimK,uWet,uNight,uNoiseK,uRoughK,uNormK,uRoom;${NOISE}${ROAD}${LAMP}
#ifndef LEAFY
varying vec3 vRp,vRd,vRn;varying float vRs;uniform sampler2D tTr;uniform vec2 uTs[8];uniform float uTrim;
/* the strip of the trim sheet that belongs to this surface (far.js); q: where on it, in metres */
vec4 trim(int k,out vec2 q){vec3 a=abs(vRn);if(a.y>max(a.x,a.z))q=a.x>a.z?vec2(vRp.z,vRn.x>0.?-vRp.x:vRp.x):vec2(vRp.x,vRn.z>0.?-vRp.z:vRp.z);else q=a.x>a.z?vRp.zy:vRp.xy;if(k==9){q=q.yx;k=3;}
 vec2 u=q/uTs[k-1],x=dFdx(u)*vec2(1.,.109375),y=dFdy(u)*vec2(1.,.109375);float m=sqrt(length(x*vec2(512.,1024.))*length(y*vec2(512.,1024.))),c=min(1.,6./max(max(abs(x.y),abs(y.y))*1024.,1e-4));vec4 t=textureGrad(tTr,vec2(u.x,(float(k-1)+(8.+fract(u.y)*112.)/128.)/8.),x*c,y*c);return mix(t,vec4(.5,.5,.58,.5),smoothstep(4.,14.,m));}
/* a room behind the pane: the eye ray is followed to the walls of a box, no geometry needed */
vec3 room(out float lit){vec3 n=normalize(vRn);bool ax=abs(n.x)>.5;vec3 d=normalize(vRd);vec2 p=vec2(ax?vRp.z:vRp.x,vRp.y),q=vec2(ax?d.z:d.x,d.y);float dw=max(.02,-dot(d,n));q/=dw;
 vec2 S=vec2(3.,3.),c=floor(p/S+vec2(ax?.5*mod(1.,2.):0.,0.)*0.),f=p-c*S;float id=h31(vec3(c,floor(vRs*97.)+(ax?7.:0.)+sign(n.x+n.z)*3.)),R=3.4+id;
 vec2 t2=(mix(vec2(0.),S,step(0.,q))-f)/(abs(q)+1e-4)*sign(q);t2=abs(t2);float t=min(R,min(t2.x,t2.y));vec2 h=f+q*t;float z=t/R;vec3 wall=mix(vec3(.50,.44,.36),mix(vec3(.36,.44,.48),vec3(.56,.50,.42),step(.6,id)),step(.3,id)),col;
 if(t==t2.y)col=q.y>0.?vec3(.62)*(1.+1.5*smoothstep(.5,.0,length(vec2(h.x-1.5,(z-.5)*R)))):mix(vec3(.24,.15,.09),vec3(.33,.12,.09),step(.75,abs(h.x-1.5)<1.?1.:0.)*step(.4,id))*(.8+.3*step(.5,fract(h.x*2.5)));
 else if(t==t2.x)col=wall*.85;else{col=wall;vec2 u=h-vec2(1.5+(id-.5),1.7);if(abs(u.x)<.45&&abs(u.y)<.32)col=mix(vec3(.2,.3,.36),vec3(.6,.4,.2),fract(id*7.));if(h.y<.95&&abs(h.x-1.4)<.95)col=mix(vec3(.30,.12,.09),vec3(.12,.18,.24),step(.5,fract(id*13.)))*(.6+.4*step(.5,h.y));}
 /* a piece of furniture half way in */
 {float tm=R*(.45+.2*fract(id*5.));vec2 m=f+q*tm;if(tm<t&&m.y<.75+.5*fract(id*3.)&&abs(m.x-(.7+1.6*fract(id*17.)))<.42)col=mix(vec3(.16,.10,.06),vec3(.28,.26,.22),fract(id*11.)),z=tm/R;}
 col*=mix(1.05,.42,z);float cu=fract(id*23.);if(cu>.45){float e=abs(f.x-1.5),o=.25+.55*fract(id*31.);if(e>o)col=mix(vec3(.62,.57,.47),vec3(.45,.24,.20),step(.8,cu))*(.75+.25*sin(f.x*42.));}
 lit=step(.42,fract(id*41.));return col;}
#endif`)
    .replace('#include <color_fragment>',`float b1=vn(vW*2.3),b2=vn(vW*11.);
#ifdef LEAFY
 diffuseColor.rgb*=vColor.rgb*mix(1.,.45+1.1*b2,uNoiseK)*mix(1.,.8+.4*b1,uNoiseK);
#else
 int tk=int(vPro.w+.5);if(tk>9||uTrim<.5)tk=0;vec4 tt=vec4(.5);vec2 tq=vec2(0.);if(tk>0){tt=trim(tk,tq);vec3 c=vColor.rgb*(.42+tt.z);if(tk==2)c=mix(vec3(.40,.38,.35)*(.6+.5*b2),c,smoothstep(.16,.36,tt.z));diffuseColor.rgb*=c*mix(1.,.80+.40*b1,uNoiseK);}
 else diffuseColor.rgb*=vColor.rgb*mix(1.,.72+.36*b1+.16*b2,uNoiseK);
#endif
 diffuseColor.rgb*=mix(.55,1.,vPro.z)*mix(1.,.62,uWet);
 /* snow lies on whatever looks up */
 if(uSnow>0.){float up=(vec4(normalize(vNormal),0.)*viewMatrix).y;
#ifdef LEAFY
 up=up*.8+.25;
#endif
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.745,.80)*mix(.6,1.,vPro.z),smoothstep(.25,.62,up+(b2-.5)*.55+(b1-.5)*.3)*uSnow);}`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(mix(.8,vPro.x+(vPro.w>20.5?0.:(b1-.5)*.25-uWet*.28),uRoughK),.05,1.);
#ifndef LEAFY
roughnessFactor=clamp(roughnessFactor+(tt.w-.5)*.6,.05,1.);
#endif`).replace('#include <metalnessmap_fragment>','float metalnessFactor=vPro.y;')
    .replace('#include <normal_fragment_maps>',`
#ifdef LEAFY
 normal=normalize(vNormal);/* leaves are lit as one crown, not as single plates */
#endif
#ifndef LEAFY
/* the strip leans the light: which way it runs on the screen is read from its own coordinates */
if(tk>0){if(uNormK>.5){vec2 g=tt.xy*2.-1.;vec3 e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition),p1=cross(e1,normal),p0=cross(normal,e0);vec2 s0=dFdx(tq),s1=dFdy(tq);vec3 X=p1*s0.x+p0*s1.x,Y=p1*s0.y+p0*s1.y;float d=max(dot(X,X),dot(Y,Y));if(d>0.)normal=normalize(normal*sqrt(max(0.,1.-dot(g,g)))+(X*g.x+Y*g.y)*inversesqrt(d));}}else
#endif
if(uNormK>.5&&vPro.w<20.5){vec3 q=vW*7.;float c=vn(q);vec3 bp=(vec3(vn(q+vec3(.2,0,0)),vn(q+vec3(0,.2,0)),vn(q+vec3(0,0,.2)))-c)*1.6;normal=normalize(normal-(viewMatrix*vec4(bp,0.)).xyz);}`)
    .replace('#include <emissivemap_fragment>',`if(vPro.w>14.5&&vPro.w<15.5)totalEmissiveRadiance+=vec3(1.,.72,.38)*(.2+5.*uNight);
#ifndef LEAFY
 if(vPro.w>20.5&&uRoom>.5){float lt;vec3 rc=room(lt);float fv=1.-pow(1.-clamp(dot(normalize(vRn),-normalize(vRd)),0.,1.),4.);totalEmissiveRadiance+=rc*fv*mix(vec3(.30,.32,.34),vec3(1.25,.80,.42)*lt+vec3(.012,.016,.03),smoothstep(.2,.7,uNight));}
#endif
 {float f=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),3.);totalEmissiveRadiance+=uRimC*f*uRimK*.35;}
 totalEmissiveRadiance+=diffuseColor.rgb*(lampPool0(vW)+fireOn(vW,(vec4(normalize(normal),0.)*viewMatrix).xyz))*.55;`);
    s.fragmentShader=subsurface(s.fragmentShader,`
#ifdef LEAFY
 /* leaves: green light from behind, less of it the more crown lies between here and the sun */
 if(vPro.w>18.5){/* not the bark */float b=pow(clamp(dot(Vs,-normalize(Ls+normal*.3)),0.,1.),3.),t=thru(.5);t=t<0.?.62:t*.55+thru(2.2)*.45;sub+=diffuseColor.rgb*vec3(1.30,1.28,.42)*C0*t*(.13+.95*b)*mix(.6,1.,vPro.z);}
#else
 float hay=step(abs(vPro.w-17.),.5),cl=step(abs(vPro.w-18.),.5);
 if(hay>.5){float b=pow(clamp(dot(Vs,-Ls),0.,1.),4.);sub+=diffuseColor.rgb*(wrapL(nl,vec3(.34,.24,.09))*Cs+vec3(1.3,.95,.4)*C0*max(0.,thru(.35))*(.10+.8*b));}
 if(cl>.5){/* cloth is thin everywhere: the sun shines right through */sub+=diffuseColor.rgb*C0*max(thru(.12),0.)*max(-nl,0.)*.75;}
#endif
 if(uSnow>0.)sub+=diffuseColor.rgb*wrapL(nl,vec3(.10,.22,.42))*Cs*uSnow*smoothstep(.25,.62,(vec4(normal,0.)*viewMatrix).y);`);
    if(leaf){s.vertexShader='#define LEAFY\n'+(tree?'#define TREE\n':'')+s.vertexShader;s.fragmentShader='#define LEAFY\n'+s.fragmentShader}
    /* a picture of a tree: what a corner would tell is read from the picture */
    if(card){const j=s.fragmentShader.indexOf('void main()'),b=s.fragmentShader.slice(j).replace(/vColor\.rgb/g,'cCol').replace(/vPro/g,'cPro').replace(/vNormal/g,'cNor').replace('{','{'+card.f);s.vertexShader='#define CARD\nvarying vec4 vCu;varying vec3 vCr;\n'+s.vertexShader;s.fragmentShader='varying vec4 vCu;varying vec3 vCr;uniform sampler2D tCa,tCb;uniform vec2 uCn;vec3 cCol,cNor;vec4 cPro;\n'+s.fragmentShader.slice(0,j)+b}
  };
  m.customProgramCacheKey=()=>'kit'+leaf+!!card+tree;return m;
}

/* ---------- renderer and post chain ---------- */
const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
/* thin edges sometimes give numbers below zero, far too big or none at all; the glow would spread a single one over the whole screen */
const OKN='float ok1(float x){return x>0.?(x<64.?x:64.):0.;}vec3 ok3(vec3 c){return vec3(ok1(c.r),ok1(c.g),ok1(c.b));}';
const COMMON=`precision highp float;${OKN}varying vec2 uv0;uniform sampler2D tCol,tDepth;uniform mat4 uPi,uP,uVi;uniform vec2 uRes;
uniform float uFr;float ign(vec2 p){return fract(52.9829189*fract(dot(p+uFr*5.588,vec2(.06711056,.00583715))));}
vec3 vpos(vec2 u,float d){vec4 p=uPi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}`;
const pass=(fs,u,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,...o});
export class Renderer{
  constructor(canvas){
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});{const gl=this.r.getContext();gl.hint(gl.FRAGMENT_SHADER_DERIVATIVE_HINT,gl.NICEST)}
    this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFShadowMap;this.r.toneMapping=T.NoToneMapping;this.r.info.autoReset=false;
    this.scale=1;this.q=2;this.rayK=0;this.quad=new T.Mesh(new T.BufferGeometry(),null);const g=this.quad.geometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));this.quad.frustumCulled=false;
    this.qs=new T.Scene();this.qs.add(this.quad);this.qc=new T.Camera();
    const c=this.U={tN:G.tN,uFr:G.uFr,tCol:{value:null},tDepth:{value:null},uPi:{value:new T.Matrix4()},uP:{value:new T.Matrix4()},uVi:{value:new T.Matrix4()},uRes:{value:V2()}};
    this.prev=new T.Matrix4();this.cur=new T.Matrix4();
    this.fogU={uFogC:{value:new T.Color()},uSunC:{value:new T.Color()},uSun:G.uSun,uDen:{value:.01},uFogH:{value:6},uFogY:{value:0},uTime:G.uTime,uHp:{value:V3()},uHd:{value:V3(0,0,1)},uHk:{value:0},uShK:{value:0},tSh:{value:null},uShM:{value:new T.Matrix4()},uTun:G.uTun,uLampS:G.uLampS,uLampC:G.uLampC,uFire:G.uFire,uRoadA:G.uRoadA,uRoadB:G.uRoadB,uHalf:G.uHalf,uVa:{value:[0,1,2].map(()=>new T.Vector4())},uVd:{value:[0,1,2].map(()=>new T.Vector4())}};
    this.mAO=pass(`${COMMON}
void main(){float d=texture2D(tDepth,uv0).x;if(d>=.99999){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 P=vpos(uv0,d),N=normalize(cross(dFdx(P),dFdy(P)));float R=.75,s=0.,a=ign(gl_FragCoord.xy)*6.2832;float px=clamp(uP[1][1]*R/-P.z*.5,.004,.12);vec2 asp=vec2(uRes.y/uRes.x,1.);
 for(int i=0;i<AS;i++){float t=(float(i)+.5)/float(AS),an=a+t*6.2832*3.;vec2 u=uv0+vec2(cos(an),sin(an))*asp*px*t;vec3 Q=vpos(u,texture2D(tDepth,u).x)-P;float l=dot(Q,Q),f=max(0.,1.-l/(R*R));s+=f*f*max(0.,dot(Q,N)-.012-.0012*-P.z)/(sqrt(l)+.02);}
 float o=clamp(1.-s*3.6/float(AS),0.,1.);vec3 gi=vec3(0.);
#ifdef GI
 /* one bounce: what is lit nearby gives its colour to what faces it (ground under a car, a red truck beside a white one) */
 float R2=3.2,p2=clamp(uP[1][1]*R2/-P.z*.5,.008,.34),far=1.-smoothstep(35.,60.,-P.z);if(far>0.)for(int i=0;i<GS;i++){float t=(float(i)+.35+.6*fract(a*.7))/float(GS),an=a*1.7+float(i)*2.39996;vec2 u=uv0+vec2(cos(an),sin(an))*asp*p2*t;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;float dq=texture2D(tDepth,u).x;if(dq>=.99999)continue;vec3 Q=vpos(u,dq)-P;float l=length(Q),f=max(0.,1.-l/R2);vec3 q=min(ok3(texture2D(tCol,u).rgb),vec3(3.));gi+=q*f*max(0.,dot(Q/max(l,.03),N)-.04);}gi*=far*3.3/float(GS);
#endif
 gl_FragColor=vec4(sqrt(gi/(1.+gi)),mix(o,1.,smoothstep(60.,110.,-P.z)));}`,c,{defines:{AS:10,GS:8,GI:1}});
    /* planar reflection: the scene drawn a second time from below the mirror. Where the ground really is flat it wins, the rest is found on the screen */
    this.pU={uPl:{value:new T.Vector4(0,1,0,0)},uPlK:{value:0},uSsr:{value:1},tPl:{value:null},tPlD:{value:null},uPlI:{value:new T.Matrix4()},uPlC:{value:V3()},tSea:{value:null},uTime:G.uTime,uBeta:{value:V3()},uAir:{value:new T.Color()},uSeaN:{value:1}};
    this.mSSR=pass(`${COMMON}uniform vec4 uPl;uniform float uPlK,uSsr,uTime,uSeaN;uniform sampler2D tPl,tPlD,tSea;uniform mat4 uPlI;uniform vec3 uPlC,uBeta,uAir;
${NOISE}
vec4 mirror(vec3 P,float k,float jt){vec3 X=(uVi*vec4(P,1.)).xyz;float z=-P.z,a=smoothstep(.36,.08,abs(dot(X,uPl.xyz)-uPl.w));if(a<.01)return vec4(0.);
 vec2 n=uPlK>1.5?((texture2D(tSea,X.xz*.083).yz+texture2D(tSea,X.zx*.21+.4).zy*.8)*.11+(vec2(vn2(X.xz*2.6+uTime*.9),vn2(X.xz*2.6+31.-uTime*.8))-.5)*.03)*uSeaN:(vec2(vn2(X.xz*2.2),vn2(X.xz*2.2+31.))-.5)*.05;float fz=smoothstep(8.,60.,z);n*=1.-.86*fz;
 vec3 nv=(vec4(n.x,0.,n.y,0.)*uVi).xyz;vec2 u=vec2(1.-uv0.x,uv0.y)+vec2(-nv.x,nv.z*1.6)*.55;/* a rough road draws the picture long, water keeps it whole *//* far waves are too small to see one by one: together they only blur the picture upwards */float r=uPlK>1.5?.002+.022*fz*uSeaN:.05*(1.1-k);vec3 c=vec3(0.);
 for(int i=0;i<3;i++){vec2 q=clamp(u+vec2((jt-.5)*.35,float(i)-1.+(jt-.5))*r,.002,.998);vec3 t=texture2D(tPl,q).rgb;t*=min(1.,3.5/max(.001,max(t.r,max(t.g,t.b))));if(!(dot(t,vec3(1.))<1e5))t=vec3(0.);float d=texture2D(tPlD,q).x;if(d<.99999){vec4 w=uPlI*vec4(vec3(q,d)*2.-1.,1.);vec3 T0=exp(-uBeta*max(0.,min(length(w.xyz/w.w-uPlC),4000.)-z));t=t*T0+uAir*(1.-T0);}c+=t;}
 return vec4(c/3.,a);}
void main(){float k=1.-texture2D(tCol,uv0).a;float d=texture2D(tDepth,uv0).x;if(k<.03||d>=.99999){gl_FragColor=vec4(0.);return;}
 vec3 P=vpos(uv0,d),V=normalize(P),up=normalize((vec4(0.,1.,0.,0.)*uVi).xyz),Nd=cross(dFdx(P),dFdy(P));vec3 N=normalize(mix(up,normalize(Nd),step(.8,dot(normalize(Nd),up))*.35));float jt=ign(gl_FragCoord.xy);
 N=normalize(N+(vec3(ign(gl_FragCoord.yx+3.),0.,ign(gl_FragCoord.xy+11.))-.5)*.022);
 vec3 R=reflect(V,N);if(R.z>.7){gl_FragColor=vec4(0.);return;}vec4 o=vec4(0.),pl=uPlK>.5?mirror(P,k,jt):vec4(0.);float t=.12+.25*jt,last=0.;if(uSsr>.5&&pl.a<.98)
 for(int i=0;i<STEPS;i++){vec3 q=P+R*t;vec4 c=uP*vec4(q,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=vpos(u,texture2D(tDepth,u).x).z,df=zz-q.z;
  if(df>0.&&df<.35+t*.16){float a=last,b=t;for(int j=0;j<5;j++){float m=(a+b)*.5;vec3 q2=P+R*m;vec4 c2=uP*vec4(q2,1.);vec2 u2=c2.xy/c2.w*.5+.5;if(vpos(u2,texture2D(tDepth,u2).x).z>q2.z)b=m;else a=m;u=u2;}
   vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);vec4 h=texture2D(tCol,u);o=vec4(min(ok3(h.rgb),vec3(12.)),e.x*e.y*(1.-smoothstep(45.,80.,t)));break;}
  last=t;t*=1.+GROW;t+=.05;}
 o=mix(o,vec4(pl.rgb,1.),pl.a);float fr=mix(.22,1.,pow(1.-clamp(dot(-V,N),0.,1.),2.5));o.a*=k*fr;gl_FragColor=o;}`,{...c,...this.pU},{defines:{STEPS:26,GROW:.24}});
    this.mFog=pass(`${COMMON}uniform vec3 uFogC,uSunC,uSun,uHp,uHd;uniform float uDen,uFogH,uFogY,uTime,uHk,uShK;uniform vec4 uVa[3],uVd[3];uniform sampler2DShadow tSh;uniform mat4 uShM;${NOISE}
/* does the sun reach this bit of air? the lamp's own picture knows: shafts between trees, houses and in the tunnel's mouth */
vec2 sunAt(vec3 p){if(uShK<=0.)return vec2(1.,0.);vec4 c=uShM*vec4(p,1.);vec2 e=abs(c.xy-.5);float k=smoothstep(.5,.44,max(e.x,e.y))*step(c.z,1.);if(k<=0.)return vec2(1.,0.);float s=texture(tSh,c.xyz);return vec2(mix(1.,s,k),s*k);}${ROAD}${LAMP}
/* steam and smoke with a body: a widening column (A foot and strength, B axis and soot) is marched on its own, in short steps. Its puffs are lit by the sun on one side */
vec4 plume(vec4 A,vec4 B,vec3 o,vec3 r,float L){float len=length(B.xyz);vec3 m=A.xyz+B.xyz*.55-o;float b=dot(m,r),R=len*.5+2.,q=R*R-dot(m,m)+b*b;if(q<=0.)return vec4(0.,0.,0.,1.);q=sqrt(q);float t0=max(.6,b-q),t1=min(L,b+q);if(t1<=t0)return vec4(0.,0.,0.,1.);float dt=(t1-t0)/float(VS),t=t0+dt*ign(gl_FragCoord.xy),T=1.;vec3 c=vec3(0.),ax=B.xyz/len;
 for(int i=0;i<VS;i++,t+=dt){vec3 e=o+r*t-A.xyz;float s=dot(e,ax)/len;if(s<=0.||s>=1.)continue;float w=.30+mix(1.1,1.75,B.w)*pow(s,.7);vec3 u=e-ax*s*len;float l=length(u)/w;if(l>1.5)continue;vec3 f=e*mix(1.5,1.05,B.w)-ax*uTime*mix(2.6,2.9,B.w);float n=vn(f)*.62+vn(f*2.5+4.)*.38;
  float x=smoothstep(0.,mix(.9,.42,B.w),1.05-l-(n-.32)*1.55)*smoothstep(1.,mix(.1,.5,B.w),s)*smoothstep(0.,.07,s)*A.w;if(x<=0.)continue;float a=1.-exp(-x*dt*mix(1.7,5.2,B.w)/(1.+s*.8));
  float lt=clamp(.42+(n-vn(f+uSun*.7))*1.5+.42*dot(u,uSun)/w,0.,1.);
  vec3 li=mix((uFogC*1.05+uSunC*1.4)*(.55+.6*n),uFogC*(.035+.07*lt)+uSunC*.30*lt*lt+vec3(1.,.27,.035)*.42*exp(-s*len*1.15),B.w);c+=T*a*li;T*=1.-a;}return vec4(c,T);}
void main(){float d=texture2D(tDepth,uv0).x;vec3 P=vpos(uv0,min(d,.99999));float L=length(P);bool sky=d>=.99999;vec3 o=uVi[3].xyz,r=normalize((uVi*vec4(P,0.)).xyz);float cap=min(L,130.),jt=ign(gl_FragCoord.xy);
 float mu=dot(r,uSun),hg=.25+1.9*pow(max(0.,.5+.5*mu),14.)+.35*max(0.,mu);vec3 sc=vec3(0.);float tr=1.,fw=uShK*.024*pow(max(0.,.5+.5*mu),9.);
 for(int i=0;i<FS;i++){/* short steps near the eye, long ones far away */float a=(float(i)+jt)/float(FS),t=cap*pow(a,1.7),dt=cap*1.7*pow(a,.7)/float(FS);vec3 p=o+r*t;float h=max(0.,p.y-uFogY);float n=vn(p*vec3(.11,.23,.11)+vec3(uTime*.35,0.,uTime*.22));n=.35+1.3*n*n*1.6;float dn=uDen*exp(-h/uFogH)*n;
  vec2 sk=sunAt(p);float sv=sk.x;vec3 li=uFogC*mix(1.,.72+.28*sv,uShK)+uSunC*hg*mix(1.,1.45,uShK)*sv;if(uHk>0.){vec3 q=p-uHp;float l=length(q),c=dot(q/l,uHd);li+=vec3(1.,.93,.8)*uHk*smoothstep(.86,.985,c)*18./(6.+l*l*.35);}
  if(uLampS>0.||uTun.w>.5){float tn=1.-.95*tunIn(p);li*=tn;}if(uLampS>0.||uTun.w>.5)li+=lampPool0(p)*.35*smoothstep(8.5,3.,h);if(uFire[0].w>0.)li+=fireAt(p)*.22;
  float e=exp(-dn*dt);sc+=tr*(1.-e)*li;/* fine dust that only shows against the light */sc+=tr*uSunC*sk.y*fw*dt*exp(-h*.09);tr*=e;}
 float rest=sky?260.*exp(-max(0.,r.y)*14.):max(0.,L-130.);float e=exp(-uDen*.8*rest*exp(-max(0.,o.y+r.y*130.-uFogY)/(uFogH*3.)));sc+=tr*(1.-e)*(uFogC+uSunC*hg*.8);tr*=e;
#if VS>0
 for(int i=0;i<3;i++)if(uVa[i].w>.01){vec4 v=plume(uVa[i],uVd[i],o,r,L);sc=v.rgb+v.a*sc;tr*=v.a;}
#endif
 gl_FragColor=vec4(sc,tr);}`,{...c,...this.fogU},{defines:{FS:12,VS:8}});
    this.mRay=pass(`${COMMON}uniform vec2 uSp;uniform float uRk;
void main(){vec2 d=(uSp-uv0);float L=length(d*vec2(uRes.x/uRes.y,1.));vec2 st=d/float(RS)*min(1.,1.1/max(L,.001));float j=ign(gl_FragCoord.xy),s=0.,k=1.,w=0.;for(int i=0;i<RS;i++){vec2 u=uv0+st*(float(i)+j);if(u.x<0.||u.x>1.||u.y>1.||u.y<0.){vec2 q=clamp(u,0.,1.);s+=k*step(.99999,texture2D(tDepth,q).x)*.8;w+=k;k*=.94;continue;}float sky=step(.99999,texture2D(tDepth,u).x);vec3 c=texture2D(tCol,u).rgb;s+=k*sky*min(1.6,.35+dot(c,vec3(.3,.5,.2))*.6);w+=k;k*=.94;}
 float own=step(.99999,texture2D(tDepth,uv0).x);s/=w;gl_FragColor=vec4(vec3(s*s*uRk*exp(-L*1.5)*(1.-own*.55)),1.);}`,{...c,uSp:{value:V2()},uRk:{value:0}},{defines:{RS:20}});this.sp=V3();
    this.cU={...c,tRay:{value:null},uRayC:{value:new T.Color()},uRayOn:{value:0},uBeta:{value:V3()},uAir:{value:new T.Color()},tAO:{value:null},tSSR:{value:null},tFog:{value:null},uK:{value:V3(1,1,1)},uH:{value:V2()}};
    this.mComp=pass(`${COMMON}uniform sampler2D tAO,tSSR,tFog,tRay;uniform vec3 uK,uRayC,uBeta,uAir;uniform float uRayOn;uniform vec2 uH;
float lz(vec2 u){float d=texture2D(tDepth,u).x;return -vpos(u,d).z;}
void main(){vec3 c=ok3(texture2D(tCol,uv0).rgb);float z=lz(uv0),ao=0.,w=0.;vec3 gi=vec3(0.);vec4 s=vec4(0.),f=vec4(0.);
#if TAPS==9
 for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*uH*1.15,u=uv0+o;
#else
 /* always the same four places. Chosen by chance they left a chequered pattern on far hills. Near by they lie wide apart and smooth the shade,
    far away they are the four dots of the small picture themselves, each by its nearness: ridges get no seam */
 float fa=step(36.,z);vec2 g0=uv0/uH-.5,g1=floor(g0);g0-=g1;for(int i=0;i<4;i++){vec2 e=vec2(float(i&1),float(i>>1)),u=mix(uv0+(e-.5)*uH*1.7,(g1+e+.5)*uH,fa),b=mix(1.-g0,g0,e);
#endif
 float k=1./(.04+abs(lz(u)-z)/(z*.05+.05));
#if TAPS!=9
 k*=mix(1.,b.x*b.y+.015,fa);
#endif

#ifdef AO
 vec4 q=texture2D(tAO,u);ao+=k*q.a;gi+=k*q.rgb;
#endif
#ifdef SSR
 s+=k*texture2D(tSSR,u);
#endif
 f+=k*texture2D(tFog,u);w+=k;}

#ifdef AO
 ao/=w;gi/=w;gi*=gi;gi/=max(vec3(.05),1.-gi);
#else
 ao=1.;
#endif
 s/=w;f/=w;ao=ao>=0.&&ao<=1.?ao:1.;s=vec4(ok3(s.rgb),min(1.,ok1(s.a)));f=vec4(ok3(f.rgb),f.a>=0.&&f.a<=1.?f.a:1.);float lum=dot(c,vec3(.3,.6,.1));c*=mix(1.,mix(ao,1.,smoothstep(1.,3.5,lum)),uK.x);gi=ok3(gi);c+=gi*mix(vec3(.30),c/(max(c.r,max(c.g,c.b))+.06)*.75,.7);
 if(uK.y>.5)c=mix(c,s.rgb,clamp(s.a,0.,.95));if(z<4900.){vec3 T0=exp(-uBeta*z);c=c*T0+uAir*(1.-T0);}if(uK.z>.5)c=c*f.a+f.rgb;if(uRayOn>.5){vec2 o=uH*1.5;c+=uRayC*(texture2D(tRay,uv0).r*.4+.15*(texture2D(tRay,uv0+o).r+texture2D(tRay,uv0-o).r+texture2D(tRay,uv0+vec2(o.x,-o.y)).r+texture2D(tRay,uv0+vec2(-o.x,o.y)).r));}gl_FragColor=vec4(ok3(c),1.);}`,this.cU,{defines:{TAPS:9,AO:1,SSR:1}});
    this.mbU={...c,uPrev:{value:new T.Matrix4()},uCar:{value:MV.map(()=>new T.Matrix4())},uMv:{value:MV.map(()=>new T.Matrix4())},uBox:{value:MV.map(()=>V3())},uCen:{value:MV.map(()=>new T.Vector4())},uN:{value:0},uS:{value:1},uZoom:{value:0}};
    /* a short, clean trail for the road that rushes by. Cars stay sharp: the pass before has marked them with a negative distance */
    this.mMB=pass(`${COMMON}uniform mat4 uPrev;uniform float uS,uZoom;
void main(){vec4 t=texelFetch(tCol,ivec2(gl_FragCoord.xy),0);vec3 c=ok3(t.rgb);if(t.a<0.){gl_FragColor=vec4(c,1.);return;}float d=texture2D(tDepth,uv0).x;vec3 w=(uVi*vec4(vpos(uv0,d),1.)).xyz;vec4 p=uPrev*vec4(w,1.);vec2 v=(uv0-(p.xy/p.w*.5+.5))*uS;vec2 cc=uv0-vec2(.5,.45);v+=cc*dot(cc,cc)*uZoom;float l=length(v);v*=min(1.,.013/max(l,1e-5));
 float n=1.;if(l>.0007&&p.w>0.){for(int i=0;i<MS;i++){vec4 s=texture2D(tCol,uv0-v*(float(i)+1.)/float(MS));if(s.a<t.a*.5)continue;c+=min(ok3(s.rgb),vec3(20.));n+=1.;}}gl_FragColor=vec4(c/n,1.);}`,this.mbU,{defines:{MS:8}});
    /* every picture is mixed with the ones before it. A point is looked up where it was a moment ago (cars by their own movement), and an old colour
       that no longer fits its neighbours is pulled back to them: fine lines, scratches and splinters stop flickering and nothing leaves a trail */
    this.tU={...c,tHis:{value:null},uPrev:{value:new T.Matrix4()},uCur:{value:new T.Matrix4()},uCar:this.mbU.uCar,uMv:this.mbU.uMv,uBox:this.mbU.uBox,uCen:this.mbU.uCen,uN:this.mbU.uN,uHas:{value:0}};
    this.mTA=pass(`${COMMON}uniform sampler2D tHis;uniform mat4 uPrev,uCur,uCar[8],uMv[8];uniform vec3 uBox[8];uniform vec4 uCen[8];uniform int uN;uniform float uHas;
int own(vec3 w){for(int i=0;i<uN;i++){vec3 k=w-uCen[i].xyz;if(dot(k,k)>uCen[i].w)continue;vec3 q=abs((uCar[i]*vec4(w,1.)).xyz-vec3(0.,uBox[i].y+.06,0.));if(q.x<uBox[i].x&&q.y<uBox[i].y&&q.z<uBox[i].z)return i;}return -1;}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(.002,1.-max(c.r,max(c.g,c.b)));}
vec3 S(vec2 u){return tm(ok3(texture2D(tCol,u).rgb));}vec3 H(vec2 u){return tm(ok3(texture2D(tHis,u).rgb));}
void main(){vec2 px=1./uRes,o=vec2(0.);vec3 c=S(uv0);if(uHas<.5){gl_FragColor=vec4(un(c),-vpos(uv0,texture2D(tDepth,uv0).x).z);return;}
 /* the nearest thing round here says where to look: edges move with what is in front */
 float d=texture2D(tDepth,uv0).x;float d0=d;vec3 a=c,b=c*c,hi=vec3(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;
#ifdef FEW
  if(i*j!=0)continue;
#endif
  vec2 q=vec2(i,j)*px;float e=texture2D(tDepth,uv0+q).x;if(e<d){d=e;o=q;}vec3 s=S(uv0+q);a+=s;b+=s*s;hi=max(hi,s);}
#ifdef FEW
 a/=5.;b/=5.;
#else
 a/=9.;b/=9.;
#endif
 float z0=-vpos(uv0,d0).z;vec3 w=(uVi*vec4(vpos(uv0+o,d),1.)).xyz;int me=own(w);vec4 p=uPrev*(me>=0?uMv[me]*vec4(w,1.):vec4(w,1.)),q=uCur*vec4(w,1.);vec2 v=(q.xy/q.w-p.xy/p.w)*.5,h=uv0-v;
 /* cars are marked with a minus */if(me>=0&&abs(z0+vpos(uv0+o,d).z)<.8)z0=-z0;
 if(p.w<=0.||h.x<0.||h.x>1.||h.y<0.||h.y>1.){gl_FragColor=vec4(un(a),z0);return;}
 /* a single glaring dot on a car is a glint caught by chance */if(me>=0)c=min(c,hi);
 /* was something else in front of it a moment ago? then the old colour says nothing */float was=abs(texelFetch(tHis,ivec2(h*uRes),0).a);if(was<p.w*.86-.6){gl_FragColor=vec4(un(mix(a,c,.45)),z0);return;}
#ifdef FEW
 vec3 x=H(h);
#else
 /* sharp look-up: five bilinear reads make a Catmull-Rom filter */
 vec2 st=h*uRes,t=floor(st-.5)+.5,f=st-t,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w4=w1+w2,t0=(t-1.)*px,t3=(t+2.)*px,t4=(t+w2/w4)*px;
 vec3 x=H(vec2(t4.x,t0.y))*(w4.x*w0.y)+H(vec2(t0.x,t4.y))*(w0.x*w4.y)+H(t4)*(w4.x*w4.y)+H(vec2(t3.x,t4.y))*(w3.x*w4.y)+H(vec2(t4.x,t3.y))*(w4.x*w3.y);x/=w4.x*w0.y+w0.x*w4.y+w4.x*w4.y+w3.x*w4.y+w4.x*w3.y;x=max(x,vec3(0.));
#endif
 float sp=length(v*uRes);vec3 g=sqrt(max(vec3(0.),b-a*a))*mix(2.4,1.1,smoothstep(.3,3.,sp))+.0005+a*.015,r=x-a,k=abs(r)/g;float m=max(k.x,max(k.y,k.z));if(m>1.)x=a+r/m;
 gl_FragColor=vec4(un(mix(x,c,mix(.08,.16,smoothstep(1.,14.,sp)))),z0);}`,this.tU);
    const bu=this.bU={tCol:{value:null},uPx:{value:V2()},uTh:{value:0},uW:{value:1}};
    const B=`precision highp float;${OKN}varying vec2 uv0;uniform sampler2D tCol;uniform vec2 uPx;uniform float uTh,uW;`;
    this.mDn=pass(`${B}void main(){vec3 c=texture2D(tCol,uv0).rgb*4.;c+=texture2D(tCol,uv0+uPx).rgb+texture2D(tCol,uv0-uPx).rgb+texture2D(tCol,uv0+vec2(uPx.x,-uPx.y)).rgb+texture2D(tCol,uv0+vec2(-uPx.x,uPx.y)).rgb;c=ok3(c/8.);if(uTh>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.4,l);}gl_FragColor=vec4(c,1.);}`,bu);
    this.mUp=pass(`${B}void main(){vec2 p=uPx;vec3 c=(texture2D(tCol,uv0+vec2(p.x,0.)).rgb+texture2D(tCol,uv0-vec2(p.x,0.)).rgb+texture2D(tCol,uv0+vec2(0.,p.y)).rgb+texture2D(tCol,uv0-vec2(0.,p.y)).rgb)*2.+texture2D(tCol,uv0+p).rgb+texture2D(tCol,uv0-p).rgb+texture2D(tCol,uv0+vec2(p.x,-p.y)).rgb+texture2D(tCol,uv0+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/12.*uW,1.);}`,bu,{blending:T.AdditiveBlending,transparent:true});
    /* anamorphic lens: bright points are pulled out sideways into thin blue lines */
    this.mSt=pass(`${B}void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.09);vec3 s=texture2D(tCol,uv0+vec2(float(i)*uPx.x,0.)).rgb;if(uTh>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(uTh,uTh*3.,l);s*=min(1.,5./max(l,.001));}c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`,bu);
    this.fU={tSt:{value:null},uAn:{value:0},tCol:{value:null},tBl:{value:null},uBl:{value:.5},uExp:{value:1},tEx:{value:null},uAces:{value:1},uTime:G.uTime,uHit:{value:0},uSat:{value:1},uTint:{value:V3(1,1,1)},uDead:{value:0},uPx:{value:V2()},uAA:{value:1},uSh:{value:.3},uGrade:{value:1},uLoC:{value:V3(.86,.97,1.16)},uHiC:{value:V3(1.055,1.005,.90)}};
    this.mFin=pass(`precision highp float;varying vec2 uv0;uniform sampler2D tCol,tBl,tSt,tEx;uniform float uAn,uBl,uExp,uAces,uTime,uHit,uSat,uDead,uAA,uSh,uGrade;uniform vec3 uTint,uLoC,uHiC;uniform vec2 uPx;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
${OKN}vec3 S(vec2 u){return ok3(texture2D(tCol,u).rgb);}
void main(){vec2 c=uv0-.5;vec3 h;if(uHit>.004){float k=uHit*dot(c,c)*.014;h=vec3(S(uv0-c*k).r,S(uv0).g,S(uv0+c*k).b);}else h=S(uv0);
 if(uAA>.5){vec3 L=vec3(.3,.59,.11);vec3 a=S(uv0+vec2(-uPx.x,-uPx.y)*.6),b=S(uv0+vec2(uPx.x,-uPx.y)*.6),d=S(uv0+vec2(-uPx.x,uPx.y)*.6),e=S(uv0+uPx*.6);float la=dot(a,L),lb=dot(b,L),ld=dot(d,L),le=dot(e,L),lm=dot(h,L);la/=1.+la;lb/=1.+lb;ld/=1.+ld;le/=1.+le;lm/=1.+lm;float mn=min(lm,min(min(la,lb),min(ld,le))),mx=max(lm,max(max(la,lb),max(ld,le)));
  if(mx-mn>max(.03,mx*.12)){vec2 g=vec2(-((la+lb)-(ld+le)),(la+ld)-(lb+le));float r=max((la+lb+ld+le)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*uPx;h=.5*(S(uv0-g*.17)+S(uv0+g*.17));}}
 /* contrast aware sharpening, stronger when the picture is drawn smaller than the screen */
 {vec3 m=h/(1.+h),a=S(uv0+vec2(uPx.x,0.)),b=S(uv0-vec2(uPx.x,0.)),d=S(uv0+vec2(0.,uPx.y)),e=S(uv0-vec2(0.,uPx.y));a/=1.+a;b/=1.+b;d/=1.+d;e/=1.+e;vec3 mn=min(m,min(min(a,b),min(d,e))),mx=max(m,max(max(a,b),max(d,e)));vec3 w=-sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.001)),0.,1.))*.2*uSh;m=clamp((m+w*(a+b+d+e))/(1.+4.*w),0.,.985);h=m/(1.-m);}
 h+=ok3(texture2D(tBl,uv0).rgb)*uBl;if(uAn>0.){vec3 st=texture2D(tSt,uv0).rgb;st*=.5/(.5+max(st.r,max(st.g,st.b)));h+=dot(st,vec3(.3,.5,.2))*vec3(.20,.48,1.)*uAn+st*uAn*.12;}h*=uExp*uTint*texture2D(tEx,vec2(.5)).b;float lu=dot(h,vec3(.25,.65,.1));h=max(vec3(0.),mix(vec3(lu),h,uSat*1.16*(1.-.4*uDead)));
 h=uAces>.5?aces(h*1.55):clamp(h,0.,1.);h=pow(h,vec3(1./2.2));h=mix(h,h*h*(3.-2.*h),.22);
 /* grading: shadows go cool, light goes warm, the middle stays what it is */
 if(uGrade>0.){float y=dot(h,vec3(.25,.65,.1));vec3 g=mix(uLoC,vec3(1.),smoothstep(.0,.46,y));g=mix(g,uHiC,smoothstep(.42,.95,y));h=clamp(h*mix(vec3(1.),g,uGrade)+uGrade*(uLoC-1.)*.05*(1.-smoothstep(0.,.3,y)),0.,1.);}
 h*=1.-smoothstep(.25,.95,length(c*vec2(1.05,1.)))*.16;h+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.008;gl_FragColor=vec4(h,1.);}`,this.fU);
    /* the eye gets used to the light: one point that remembers how bright the picture was a moment ago (r) and in the last half minute (g); b is what that makes of the exposure.
       Dark at first in a tunnel, then one sees; dazzled for a second on the way out */
    this.eU={tCol:{value:null},tOld:{value:null},uE:{value:new T.Vector4(0,0,1,0)}};
    this.mEx=pass(`precision highp float;uniform sampler2D tCol,tOld;uniform vec4 uE;${OKN}
void main(){float s=0.,w=0.;for(int i=0;i<40;i++){vec2 u=vec2(fract(float(i)*.7548777+uE.w),fract(float(i)*.5698403+uE.w*1.7));float k=1.2-length((u-vec2(.5,.42))*vec2(1.2,1.5));k=max(k,.15);s+=k*log(.02+min(dot(ok3(texture2D(tCol,u*.96+.02).rgb),vec3(.25,.65,.1)),12.));w+=k;}
 float l=clamp(s/w,-4.,3.);vec4 o=texture2D(tOld,vec2(.5));vec2 m=uE.z>.5||!(o.r>-9.&&o.r<9.&&o.g>-9.&&o.g<9.)?vec2(l):vec2(mix(o.r,l,uE.x),mix(o.g,l,uE.y));gl_FragColor=vec4(m,clamp(exp((m.g-m.r)*.42),.84,1.36),1.);}`,this.eU);
    this.setQuality(2);
  }
  setQuality(q){this.q=q;/* the sharp look at slanted ground costs half of all the time the ground takes */for(const k in TEX){const t=TEX[k],a=[1,2,4][q];if(t.isTexture&&t.anisotropy!==a){t.anisotropy=a;t.needsUpdate=true}}this.thin=0;this.maxPR=[1.2,1.6,2][q];this.div=[4,3,2][q];/* what a slow device does without */this.no=q?{}:{ao:1,rays:1,mblur:1,lens:1};this.mAO.defines.AS=[6,6,10][q];this.mAO.defines.GS=[4,5,9][q];this.mAO.needsUpdate=true;this.mMB.defines.MS=[4,6,9][q];this.mMB.needsUpdate=true;if(q)delete this.mTA.defines.FEW;else this.mTA.defines.FEW=1;this.mTA.needsUpdate=true;this.mComp.defines.TAPS=q>1?9:4;this.mComp.needsUpdate=true;this.mSSR.defines.STEPS=[14,20,28][q];this.mSSR.defines.GROW=[.5,.33,.22][q];this.mSSR.needsUpdate=true;this.mFog.defines.FS=[6,9,14][q];this.mFog.defines.VS=[5,8,12][q];this.mFog.needsUpdate=true;this.mRay.defines.RS=[10,16,26][q];this.mRay.needsUpdate=true;this.size()}
  size(){
    const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,this.maxPR),cw=Math.floor(w*pr),ch=Math.floor(h*pr);this.dirty=false;/* the canvas keeps its size, only the picture inside follows the speed: resizing a canvas wipes it */if(this.cw!==cw||this.ch!==ch){this.cw=cw;this.ch=ch;this.r.setPixelRatio(pr);this.r.setSize(w,h,false)}/* a tablet has four times the dots of a phone and hardly more strength: there is a limit to how many are painted */const bs=this.scale*Math.min(1,Math.sqrt([.62e6,1.3e6,3.4e6][this.q]/(w*pr*h*pr))),W=Math.max(2,Math.floor(w*pr*bs)),H=Math.max(2,Math.floor(h*pr*bs));if(this.W===W&&this.H===H&&this.msq===this.q+FX.taa*9)return;this.W=W;this.H=H;this.msq=this.q+FX.taa*9;
    for(const k of ['scene','a','b','h0','h1','ao','ssr','fog','ray','pl'])this[k]?.dispose();this.has=false;this.pl=null;this.bl?.forEach(x=>x.dispose());this.st?.forEach(x=>x.dispose());
    const O={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false};
    this.scene=new T.WebGLRenderTarget(W,H,{...O,depthBuffer:true,samples:(FX.taa?[0,0,2]:[0,2,4])[this.q]});this.scene.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
    this.a=new T.WebGLRenderTarget(W,H,O);this.b=new T.WebGLRenderTarget(W,H,O);if(FX.taa){this.h0=new T.WebGLRenderTarget(W,H,O);this.h1=new T.WebGLRenderTarget(W,H,O)}else this.h0=this.h1=null;const hw=Math.max(2,Math.floor(W/this.div)),hh=Math.max(2,Math.floor(H/this.div));this.hw=hw;this.hh=hh;this.ao=new T.WebGLRenderTarget(hw,hh,{...O,type:T.UnsignedByteType});this.ssr=new T.WebGLRenderTarget(hw,hh,O);this.fog=new T.WebGLRenderTarget(hw,hh,O);this.ray=new T.WebGLRenderTarget(hw,hh,O);
    this.bl=[];let x=W>>1,y=H>>1;for(let i=0;i<5;i++){this.bl.push(new T.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),O));x>>=1;y>>=1}if(!this.e0){this.e0=new T.WebGLRenderTarget(1,1,O);this.e1=new T.WebGLRenderTarget(1,1,O);this.eyeT=0}this.st=[0,1].map(()=>new T.WebGLRenderTarget(Math.max(2,W>>4),Math.max(2,H>>2),O));
  }
  /* prepares every step of the picture and everything in the scene for the target it is really drawn to */
  async ready(scene,cam){if(this.dirty||!this.scene)this.size();const r=this.r,m=[this.mRay,this.mAO,this.mSSR,this.mFog,this.mComp,this.mTA,this.mMB,this.mDn,this.mUp,this.mSt,this.mEx];r.setRenderTarget(this.scene);const a=[r.compileAsync(scene,cam)];r.setRenderTarget(this.a);if(this.over)a.push(r.compileAsync(this.over,cam));for(const x of m){this.quad.material=x;a.push(r.compileAsync(this.qs,this.qc))}r.setRenderTarget(null);this.quad.material=this.mFin;a.push(r.compileAsync(this.qs,this.qc));await Promise.all(a)}
  /* the scene once more, seen by an eye below the mirror. Everything under the mirror is cut off by a slanted near plane.
     m: n (upwards) and d of the plane, water or road. Grass, water and dust sit in layer 1, which only the real camera sees */
  reflect(scene,cam,m){
    const r=this.r,c=this.mc??=Object.assign(new T.PerspectiveCamera(),{matrixAutoUpdate:false,matrixWorldAutoUpdate:false}),n=m.n,d=m.d,w=Math.max(2,Math.floor(this.W/(this.q>1?2:3))),h=Math.max(2,Math.floor(this.H/(this.q>1?2:3))),u=this.pU;
    const e=cam.matrixWorld.elements;if(e[12]*n.x+e[13]*n.y+e[14]*n.z-d<.15)return 0;
    if(!this.pl){this.pl=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});this.pl.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);u.tPl.value=this.pl.texture;u.tPlD.value=this.pl.depthTexture}
    /* mirrored, then turned left to right again, so that front faces stay front faces; the picture is read the other way round */
    const M=this.mm??=new T.Matrix4();M.set(1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.z,2*d*n.x,-2*n.x*n.y,1-2*n.y*n.y,-2*n.y*n.z,2*d*n.y,-2*n.x*n.z,-2*n.y*n.z,1-2*n.z*n.z,2*d*n.z,0,0,0,1);
    c.matrixWorld.multiplyMatrices(M,cam.matrixWorld);{const q=c.matrixWorld.elements;q[0]=-q[0];q[1]=-q[1];q[2]=-q[2]}c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.copy(cam.projectionMatrix);
    {const v=c.matrixWorldInverse.elements,nx=v[0]*n.x+v[4]*n.y+v[8]*n.z,ny=v[1]*n.x+v[5]*n.y+v[9]*n.z,nz=v[2]*n.x+v[6]*n.y+v[10]*n.z,dd=-(d-.02)-(nx*v[12]+ny*v[13]+nz*v[14]),p=c.projectionMatrix.elements,qx=(Math.sign(nx)+p[8])/p[0],qy=(Math.sign(ny)+p[9])/p[5],qw=(1+p[10])/p[14],k=2/(nx*qx+ny*qy-nz+dd*qw);p[2]=nx*k;p[6]=ny*k;p[10]=nz*k+1;p[14]=dd*k}
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();u.uPlI.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.uPlC.value.setFromMatrixPosition(c.matrixWorld);u.uPl.value.set(n.x,n.y,n.z,d);u.uBeta.value.copy(this.cU.uBeta.value);u.uAir.value.copy(this.cU.uAir.value);
    const a=r.shadowMap.autoUpdate,b=scene.matrixWorldAutoUpdate;r.shadowMap.autoUpdate=false;scene.matrixWorldAutoUpdate=false;const H=m.hide||[];for(let i=0;i<H.length;i++){if(!H[i].visible)H[i]=null;else H[i].visible=false}r.autoClear=true;r.setRenderTarget(this.pl);r.render(scene,c);r.autoClear=false;for(const x of H)if(x)x.visible=true;r.shadowMap.autoUpdate=a;scene.matrixWorldAutoUpdate=b;return m.water?2:1}
  draw(mat,to){this.quad.material=mat;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)}
  render(scene,cam,o={}){
    const r=this.r,U=this.U;r.info.reset();cam.updateMatrixWorld();if(!!this.h0!==!!FX.taa)this.size();this.cur.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    /* each picture is taken a fraction of a pixel aside; together they hold more than one of them */
    const ta=!!this.h0,pe=cam.projectionMatrix.elements,j8=pe[8],j9=pe[9];if(ta){const n=this.jn=((this.jn||0)+1)%64,J=JIT[n&7];G.uFr.value=n;pe[8]+=J[0]*2/this.W;pe[9]+=J[1]*2/this.H;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();this.eye??=V3(1e6);(this.ep??=V3()).setFromMatrixPosition(cam.matrixWorld);if(this.eye.distanceTo(this.ep)>9)this.has=false;this.eye.copy(this.ep)}else G.uFr.value=0;U.uPi.value.copy(cam.projectionMatrixInverse);U.uP.value.copy(cam.projectionMatrix);U.uVi.value.copy(cam.matrixWorld);
    r.autoClear=true;r.setRenderTarget(this.scene);r.render(scene,cam);r.autoClear=false;
    U.tCol.value=this.scene.texture;U.tDepth.value=this.scene.depthTexture;U.uRes.value.set(this.W,this.H);
    {const s=o.sun?.shadow,m=s?.map?.depthTexture;this.fogU.uShK.value=m&&FX.rays&&o.sun.castShadow?1:0;this.fogU.tSh.value=m||null;if(m)this.fogU.uShM.value.copy(s.matrix)}
    const no=this.no,mir=FX.planar&&this.q>0&&!this.thin&&o.mirror?this.reflect(scene,cam,o.mirror):0,ao=(FX.ao||FX.gi)&&!no.ao,ssr=mir||FX.ssr&&G.uWet.value>.05;this.pU.uPlK.value=mir;this.pU.uSsr.value=FX.ssr;const D=this.mComp.defines;if(!!D.AO!==!!ao||!!D.SSR!==!!ssr){if(ao)D.AO=1;else delete D.AO;if(ssr)D.SSR=1;else delete D.SSR;this.mComp.needsUpdate=true}
    {const g=this.mAO.defines;if(!!g.GI!==!!FX.gi){if(FX.gi)g.GI=1;else delete g.GI;this.mAO.needsUpdate=true}}if(ao)this.draw(this.mAO,this.ao);if(ssr)this.draw(this.mSSR,this.ssr);if(FX.fog)this.draw(this.mFog,this.fog);
    {const p=this.sp.copy(cam.position).addScaledVector(G.uSun.value,1000).project(cam),f=V3(0,0,-1).transformDirection(cam.matrixWorld).dot(G.uSun.value),k=f>.12&&FX.rays&&!no.rays?this.rayK*clamp((f-.12)*4,0,1)*clamp(1.9-Math.max(Math.abs(p.x),Math.abs(p.y))*.8,0,1):0;this.cU.uRayOn.value=k>.01?1:0;if(k>.01){this.mRay.uniforms.uSp.value.set(p.x*.5+.5,p.y*.5+.5);this.mRay.uniforms.uRk.value=k;this.draw(this.mRay,this.ray);this.cU.tRay.value=this.ray.texture}}
    this.cU.tAO.value=this.ao.texture;this.cU.tSSR.value=this.ssr.texture;this.cU.tFog.value=this.fog.texture;this.cU.uK.value.set(ao&&FX.ao?1:0,ssr?1:0,FX.fog);this.cU.uH.value.set(1/this.hw,1/this.hh);this.draw(this.mComp,this.a);if(this.over?.visible)r.render(this.over,cam);
    let out=this.a;if(ta){pe[8]=j8;pe[9]=j9;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
    {const u=this.mbU,L=o.cars||[];u.uN.value=Math.min(L.length,MV.length);L.forEach((c,i)=>{if(i>=MV.length)return;const a=u.uCar.value[i].copy(c.m).invert();u.uBox.value[i].copy(c.box);{const e=c.m.elements,b=c.box;u.uCen.value[i].set(e[12]+e[4]*b.y,e[13]+e[5]*b.y,e[14]+e[6]*b.y,(Math.hypot(b.x,b.y,b.z)+.1)**2)}if(c.was)u.uMv.value[i].multiplyMatrices(c.was,a);else u.uMv.value[i].identity()})}
    if(ta){const t=this.tU;U.tCol.value=this.a.texture;t.tHis.value=this.h0.texture;t.uHas.value=this.has?1:0;t.uPrev.value.copy(this.prev);t.uCur.value.copy(this.cur);this.draw(this.mTA,this.h1);out=this.h1;[this.h0,this.h1]=[this.h1,this.h0]}
    if(FX.mblur&&ta&&!no.mblur&&o.blur!==0){U.tCol.value=out.texture;this.mbU.uPrev.value.copy(this.has?this.prev:this.cur);this.mbU.uS.value=o.blur??1;this.mbU.uZoom.value=o.zoom||0;this.draw(this.mMB,this.b);out=this.b}
    this.prev.copy(this.cur);this.has=true;
    if(FX.bloom){const b=this.bl,u=this.bU;let s=out;for(let i=0;i<b.length;i++){u.tCol.value=s.texture;u.uPx.value.set(.5/b[i].width,.5/b[i].height).multiplyScalar(1);u.uTh.value=i?0:1.9;this.draw(this.mDn,b[i]);s=b[i]}
      if(FX.lens&&!no.lens){const s=this.st;let from=this.bl[1].texture;[1,3.2,9].forEach((k,i)=>{u.tCol.value=from;u.uPx.value.set(k/s[0].width,0);u.uTh.value=i?0:1.3;this.draw(this.mSt,s[i%2]);from=s[i%2].texture});this.fU.tSt.value=from}
      for(let i=b.length-1;i>0;i--){u.tCol.value=b[i].texture;u.uPx.value.set(1/b[i].width,1/b[i].height);u.uW.value=.85;this.draw(this.mUp,b[i-1])}}
    {const t=performance.now(),d=Math.min(.1,(t-(this.eyeT||t))/1000),u=this.eU,E=u.uE.value;E.set(1-Math.exp(-d*1.5),1-Math.exp(-d*.16),!this.eyeT||this.fresh||!FX.eye?1:0,(this.en=((this.en||0)+.382)%1));this.eyeT=t;this.fresh=false;u.tCol.value=out.texture;u.tOld.value=this.e0.texture;this.draw(this.mEx,this.e1);[this.e0,this.e1]=[this.e1,this.e0];this.fU.tEx.value=this.e0.texture}
    const f=this.fU;f.uAn.value=FX.lens&&FX.bloom&&!no.lens?.26:0;f.uTint.value.setScalar(1-(this.black||0));f.tCol.value=out.texture;f.tBl.value=this.bl[0].texture;f.uBl.value=FX.bloom?.2:0;f.uAces.value=FX.aces;f.uGrade.value=FX.grade;f.uPx.value.set(1/this.W,1/this.H);f.uAA.value=this.q>1||ta?0:1;f.uSh.value=clamp(.55+(1-this.scale)*1.2,0,1);this.draw(this.mFin,null);
  }
}
