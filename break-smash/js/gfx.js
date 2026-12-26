// Renderer: shared shader pieces, vehicle material, generated surface textures and the post chain
import * as T from './lib/three.module.js';
export {T};
const V2=(x=0,y=0)=>new T.Vector2(x,y),V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

/* the twelve effects, each can be switched off in the graphics menu */
export const FX={noise:1,normal:1,rough:1,ao:1,shadow:1,rain:1,ssr:1,mblur:1,rim:1,fog:1,bloom:1,aces:1};
/* what all materials know about the scene */
export const G={uTime:{value:0},uRimC:{value:new T.Color()},uRimK:{value:1},uSun:{value:V3(.4,.6,.5)},uNight:{value:0},uRain:{value:0},uWet:{value:0},uNoiseK:{value:1},uNormK:{value:1},uRoughK:{value:1},
  uLampS:{value:0},uLampC:{value:new T.Color('#ffb867')},uRoadA:{value:new T.Vector4()},uRoadB:{value:new T.Vector4()},uHalf:{value:8}};

export const NOISE=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
/* the road's centre line is one formula, known to the game and to every shader */
export const ROAD=`uniform vec4 uRoadA,uRoadB;uniform float uHalf;
float roadX(float z){float k=smoothstep(30.,260.,z);return k*(uRoadA.x*sin(z/uRoadA.y+uRoadA.z)-uRoadA.x*sin(uRoadA.z)+uRoadB.x*sin(z/uRoadB.y+uRoadB.z)-uRoadB.x*sin(uRoadB.z));}`;
/* street lamps every 44 m: light pools for every material without real light sources */
const LAMP=`uniform float uLampS;uniform vec3 uLampC;
vec3 lampPool(vec3 p){if(uLampS<=0.)return vec3(0.);float c=floor(p.z/44.+.5),z=c*44.,s=mod(c,2.)<.5?1.:-1.;vec2 d=vec2(p.x-roadX(z)-s*(uHalf-2.2),p.z-z);float a=exp(-dot(d,d)*.011);
 float z2=z+(p.z>z?44.:-44.);vec2 e=vec2(p.x-roadX(z2)+s*(uHalf-2.2),p.z-z2);a+=exp(-dot(e,e)*.011);return uLampC*a*uLampS;}`;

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
  TEX.asphalt=pack(tile(4,32,61,id),3.2,h=>1.1-h*.55);
}

/* ---------- vehicles: paint, dents, bare metal, mud, rain drops, rim light ---------- */
export function vehicleMaterial({paint='#c9402b',glass=false,coat=true,rust=0}={}){
  const u={uPaint:{value:new T.Color(paint)},uHead:{value:1},uTail:{value:.35},uMud:{value:0},uMudC:{value:new T.Color('#5b4128')},uBurn:{value:0},uRust:{value:rust},uFlash:{value:0}};
  const m=new (coat?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color:0xffffff,vertexColors:true,roughness:.4,metalness:0,side:T.DoubleSide,transparent:glass,envMapIntensity:1.1});
  if(coat){m.clearcoat=1;m.clearcoatRoughness=.06}if(glass){m.opacity=.5;m.depthWrite=false}
  m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,G);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPro;attribute float aDmg;varying vec4 vPro;varying float vDmg;varying vec3 vO,vOn,vW;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vPro=aPro;vDmg=aDmg;vO=position;vOn=normal;
#ifdef USE_INSTANCING
vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vW=(modelMatrix*vec4(position,1.)).xyz;
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vPro;varying float vDmg;varying vec3 vO,vOn,vW;uniform vec3 uPaint,uMudC,uRimC,uSun;uniform float uHead,uTail,uMud,uBurn,uRust,uRimK,uTime,uRain,uWet,uNormK,uRoughK,uNoiseK,uNight,uFlash;${NOISE}${ROAD}${LAMP}`)
    .replace('#include <color_fragment>',`int id=int(vPro.w+.5);bool isP=id==0;vec3 bc=vColor.rgb;float ro=vPro.x,me=vPro.y,cc=isP||id==2?1.:0.;if(isP)bc*=uPaint;
 float dm=clamp(vDmg,0.,1.);
#ifdef GLASSY
 float ck=0.;if(dm>.02){vec2 q=vO.xy*vec2(7.)+vO.z*7.;vec2 g=floor(q),f=fract(q);float d1=9.,d2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),c=o+vec2(h21(g+o),h21(g+o+17.))-f;float d=dot(c,c);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  ck=(1.-smoothstep(.0,.05,sqrt(d2)-sqrt(d1)))*smoothstep(.05,.5,dm);}
 diffuseColor.rgb=mix(vec3(.015,.02,.024),vec3(.85),ck);diffuseColor.a=mix(.48,.9,ck)+dm*.1;ro=mix(.05,.6,ck);me=0.;
#else
 float n1=vn(vO*9.),n2=vn(vO*vec3(30.,190.,7.)),n3=vn(vO*38.);
 if(isP&&uRust>0.){float r=smoothstep(.62-.25*uRust,.75,vn(vO*3.1+3.)*.65+n1*.35);bc=mix(bc,vec3(.20,.075,.03)*(.6+n3),r);ro=mix(ro,.95,r);cc*=1.-r;}
 /* scratches first, then primer, then bare torn metal */
 float ke=isP?1.:.45,scr=smoothstep(.60,.70,n2)*smoothstep(.04,.4,dm)*smoothstep(.35,.6,n1)*ke,chip=smoothstep(.56,.60,dm*.40+n1*.52+n3*.16-.10)*step(.01,dm)*ke,bare=smoothstep(.64,.69,dm*.42+n1*.50+n3*.18-.12)*step(.05,dm)*ke;
 if(id!=15&&id!=5){bc=mix(bc,vec3(.32,.31,.30),scr*.7*uNoiseK);bc=mix(bc,vec3(.24,.235,.23),chip*uNoiseK);bc=mix(bc,vec3(.42,.41,.40)*(.55+.5*n3),bare*uNoiseK);ro=mix(ro,.42+.3*n3,max(chip,scr*.6));me=mix(me,.85,bare);cc*=1.-max(chip,scr);}
 else bc=mix(bc,vec3(.05),smoothstep(.25,.6,dm));
 if(!gl_FrontFacing){bc=bc*.18+.012;ro=.85;me=0.;cc=0.;}
 float mh=uMud*(1.25-.9*smoothstep(.15,1.35,vO.y)),mm=smoothstep(.56,.62,mh*.75+vn(vO*5.)*.38+vn(vO*21.)*.22-.12)*step(.001,uMud);
 bc=mix(bc,uMudC*(.6+.6*n3),mm);ro=mix(ro,mix(.95,.35,uWet),mm);me*=1.-mm;cc*=1.-mm;
 bc=mix(bc,vec3(.012)+.05*n3*n3,uBurn);ro=mix(ro,.95,uBurn);me*=1.-uBurn;cc*=1.-uBurn;
 diffuseColor.rgb=bc*mix(.5,1.,vPro.z);
#endif`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(.5,ro,uRoughK),.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=me;')
    .replace('#include <normal_fragment_maps>',`#ifndef GLASSY
 {float e=.02;float k=dm*uNormK;vec3 bump=vec3(0.);if(k>.01){vec3 q=vO*8.;float c=vn(q);bump+=(vec3(vn(q+vec3(.2,0,0)),vn(q+vec3(0,.2,0)),vn(q+vec3(0,0,.2)))-c)*2.6*k;q=vO*27.;c=vn(q);bump+=(vec3(vn(q+vec3(.25,0,0)),vn(q+vec3(0,.25,0)),vn(q+vec3(0,0,.25)))-c)*1.1*k;}
 if(uWet>.3&&vOn.y>.2&&uNormK>.5){vec3 q=vO*vec3(46.,46.,46.);float c=vn(q);bump+=(vec3(vn(q+vec3(.3,0,0)),0.,vn(q+vec3(0,0,.3)))-vec3(c,0.,c))*.5*smoothstep(.55,.8,c)*uWet;}
 normal=normalize(normal-(viewMatrix*vec4(bump,0.)).xyz);}
#endif`)
    .replace('#include <emissivemap_fragment>',`
#ifndef GLASSY
 {float ok=1.-smoothstep(.22,.5,dm);if(id==15)totalEmissiveRadiance+=vec3(1.,.94,.82)*uHead*ok*(.5+3.*uNight);if(id==5)totalEmissiveRadiance+=vec3(1.,.035,.015)*uTail*ok*(1.+1.6*uNight);if(id==6)totalEmissiveRadiance+=vec3(1.,.35,.02)*.15*ok;
 totalEmissiveRadiance+=vec3(1.,.25,.05)*uBurn*smoothstep(.62,.8,vn(vO*6.+uTime*.4))*.6*max(0.,uFlash);}
#endif
 {vec3 vv=normalize(vViewPosition);float f=pow(1.-clamp(abs(dot(normalize(normal),vv)),0.,1.),3.2);float up=.45+.55*clamp((vec4(normalize(normal),0.)*viewMatrix).y*.6+.5,0.,1.);totalEmissiveRadiance+=uRimC*f*up*uRimK*(1.-uBurn*.7);}
 totalEmissiveRadiance+=diffuseColor.rgb*lampPool(vW)*.55;`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=cc;
#endif`)
    .replace('#include <aomap_fragment>','{float amb=mix(.35,1.,vPro.z);reflectedLight.indirectDiffuse*=amb;reflectedLight.indirectSpecular*=amb;}');
    if(glass)s.fragmentShader='#define GLASSY\n'+s.fragmentShader;
  };
  m.customProgramCacheKey=()=>'veh'+(glass?'g':'')+(coat?'c':'');return m;
}
/* town pieces, trees, props: instanced */
export function kitMaterial({leaf=false}={}){
  const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.8,side:leaf?T.DoubleSide:T.FrontSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPro;varying vec4 vPro;varying vec3 vW;uniform float uTime;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vPro=aPro;
#ifdef USE_INSTANCING
vec4 w4=modelMatrix*instanceMatrix*vec4(position,1.);
#else
vec4 w4=modelMatrix*vec4(position,1.);
#endif
vW=w4.xyz;
#ifdef LEAFY
transformed.x+=sin(uTime*1.7+vW.x*.4+vW.z*.3)*.012*position.y*step(1.,position.y);
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vPro;varying vec3 vW;uniform vec3 uRimC;uniform float uRimK,uWet,uNight,uNoiseK,uRoughK,uNormK;${NOISE}${ROAD}${LAMP}`)
    .replace('#include <color_fragment>',`float b1=vn(vW*2.3),b2=vn(vW*11.);
#ifdef LEAFY
 diffuseColor.rgb*=vColor.rgb*mix(1.,.45+1.1*b2,uNoiseK)*mix(1.,.8+.4*b1,uNoiseK);
#else
 diffuseColor.rgb*=vColor.rgb*mix(1.,.72+.36*b1+.16*b2,uNoiseK);
#endif
 diffuseColor.rgb*=mix(.55,1.,vPro.z)*mix(1.,.62,uWet);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(.8,vPro.x+(b1-.5)*.25-uWet*.28,uRoughK),.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vPro.y;')
    .replace('#include <normal_fragment_maps>',`if(uNormK>.5){vec3 q=vW*7.;float c=vn(q);vec3 bp=(vec3(vn(q+vec3(.2,0,0)),vn(q+vec3(0,.2,0)),vn(q+vec3(0,0,.2)))-c)*1.6;normal=normalize(normal-(viewMatrix*vec4(bp,0.)).xyz);}`)
    .replace('#include <emissivemap_fragment>',`if(vPro.w>14.5&&vPro.w<15.5)totalEmissiveRadiance+=vec3(1.,.72,.38)*(.2+5.*uNight);
 {float f=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),3.);totalEmissiveRadiance+=uRimC*f*uRimK*.35;}totalEmissiveRadiance+=diffuseColor.rgb*lampPool(vW)*.55;`);
    if(leaf){s.vertexShader='#define LEAFY\n'+s.vertexShader;s.fragmentShader='#define LEAFY\n'+s.fragmentShader}
  };
  m.customProgramCacheKey=()=>'kit'+leaf;return m;
}

/* ---------- renderer and post chain ---------- */
const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const COMMON=`precision highp float;varying vec2 uv0;uniform sampler2D tCol,tDepth;uniform mat4 uPi,uP,uVi;uniform vec2 uRes;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 vpos(vec2 u,float d){vec4 p=uPi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}`;
const pass=(fs,u,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,...o});
export class Renderer{
  constructor(canvas){
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
    this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFShadowMap;this.r.toneMapping=T.NoToneMapping;this.r.info.autoReset=false;
    this.scale=1;this.q=2;this.quad=new T.Mesh(new T.BufferGeometry(),null);const g=this.quad.geometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));this.quad.frustumCulled=false;
    this.qs=new T.Scene();this.qs.add(this.quad);this.qc=new T.Camera();
    const c=this.U={tCol:{value:null},tDepth:{value:null},uPi:{value:new T.Matrix4()},uP:{value:new T.Matrix4()},uVi:{value:new T.Matrix4()},uRes:{value:V2()}};
    this.prev=new T.Matrix4();this.cur=new T.Matrix4();
    this.fogU={uFogC:{value:new T.Color()},uSunC:{value:new T.Color()},uSun:G.uSun,uDen:{value:.01},uFogH:{value:6},uFogY:{value:0},uTime:G.uTime,uHp:{value:V3()},uHd:{value:V3(0,0,1)},uHk:{value:0},uLampS:G.uLampS,uLampC:G.uLampC,uRoadA:G.uRoadA,uRoadB:G.uRoadB,uHalf:G.uHalf};
    this.mAO=pass(`${COMMON}
void main(){float d=texture2D(tDepth,uv0).x;if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 P=vpos(uv0,d),N=normalize(cross(dFdx(P),dFdy(P)));float R=.75,s=0.,a=ign(gl_FragCoord.xy)*6.2832;float px=clamp(uP[1][1]*R/-P.z*.5,.004,.12);vec2 asp=vec2(uRes.y/uRes.x,1.);
 for(int i=0;i<10;i++){float t=(float(i)+.5)/10.,an=a+t*6.2832*3.;vec2 u=uv0+vec2(cos(an),sin(an))*asp*px*t;vec3 Q=vpos(u,texture2D(tDepth,u).x)-P;float l=dot(Q,Q),f=max(0.,1.-l/(R*R));s+=f*f*max(0.,dot(Q,N)-.012-.0012*-P.z)/(sqrt(l)+.02);}
 float o=clamp(1.-s*.36,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(60.,110.,-P.z)));}`,c);
    this.mSSR=pass(`${COMMON}
void main(){float k=1.-texture2D(tCol,uv0).a;float d=texture2D(tDepth,uv0).x;if(k<.03||d>=.99999){gl_FragColor=vec4(0.);return;}
 vec3 P=vpos(uv0,d),V=normalize(P),up=normalize((vec4(0.,1.,0.,0.)*uVi).xyz),Nd=cross(dFdx(P),dFdy(P));vec3 N=normalize(mix(up,normalize(Nd),step(.8,dot(normalize(Nd),up))*.35));float jt=ign(gl_FragCoord.xy);
 N=normalize(N+(vec3(ign(gl_FragCoord.yx+3.),0.,ign(gl_FragCoord.xy+11.))-.5)*.022);
 vec3 R=reflect(V,N);if(R.z>.7){gl_FragColor=vec4(0.);return;}float t=.12+.25*jt,last=0.;vec4 o=vec4(0.);
 for(int i=0;i<STEPS;i++){vec3 q=P+R*t;vec4 c=uP*vec4(q,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=vpos(u,texture2D(tDepth,u).x).z,df=zz-q.z;
  if(df>0.&&df<.35+t*.16){float a=last,b=t;for(int j=0;j<5;j++){float m=(a+b)*.5;vec3 q2=P+R*m;vec4 c2=uP*vec4(q2,1.);vec2 u2=c2.xy/c2.w*.5+.5;if(vpos(u2,texture2D(tDepth,u2).x).z>q2.z)b=m;else a=m;u=u2;}
   vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);vec4 h=texture2D(tCol,u);o=vec4(min(h.rgb,vec3(12.)),e.x*e.y*(1.-smoothstep(45.,80.,t)));break;}
  last=t;t*=1.+GROW;t+=.05;}
 float fr=mix(.22,1.,pow(1.-clamp(dot(-V,N),0.,1.),2.5));o.a*=k*fr;gl_FragColor=o;}`,c,{defines:{STEPS:26,GROW:.24}});
    this.mFog=pass(`${COMMON}uniform vec3 uFogC,uSunC,uSun,uHp,uHd;uniform float uDen,uFogH,uFogY,uTime,uHk;${NOISE}${ROAD}${LAMP}
void main(){float d=texture2D(tDepth,uv0).x;vec3 P=vpos(uv0,min(d,.99999));float L=length(P);bool sky=d>=.99999;vec3 o=uVi[3].xyz,r=normalize((uVi*vec4(P,0.)).xyz);float cap=min(L,130.),dt=cap/float(FS),t=dt*ign(gl_FragCoord.xy);
 float mu=dot(r,uSun),hg=.25+1.9*pow(max(0.,.5+.5*mu),14.)+.35*max(0.,mu);vec3 sc=vec3(0.);float tr=1.;
 for(int i=0;i<FS;i++){vec3 p=o+r*t;float h=max(0.,p.y-uFogY);float n=vn(p*vec3(.11,.23,.11)+vec3(uTime*.35,0.,uTime*.22));n=.35+1.3*n*n*1.6;float dn=uDen*exp(-h/uFogH)*n;
  vec3 li=uFogC+uSunC*hg;if(uHk>0.){vec3 q=p-uHp;float l=length(q),c=dot(q/l,uHd);li+=vec3(1.,.93,.8)*uHk*smoothstep(.86,.985,c)*18./(6.+l*l*.35);}
  if(uLampS>0.)li+=lampPool(p)*.8*smoothstep(8.5,3.,h);
  float e=exp(-dn*dt);sc+=tr*(1.-e)*li;tr*=e;t+=dt;}
 float rest=sky?260.*exp(-max(0.,r.y)*14.):max(0.,L-130.);float e=exp(-uDen*.8*rest*exp(-max(0.,o.y+r.y*130.-uFogY)/(uFogH*3.)));sc+=tr*(1.-e)*(uFogC+uSunC*hg*.8);tr*=e;gl_FragColor=vec4(sc,tr);}`,{...c,...this.fogU},{defines:{FS:12}});
    this.cU={...c,tAO:{value:null},tSSR:{value:null},tFog:{value:null},uK:{value:V3(1,1,1)},uH:{value:V2()}};
    this.mComp=pass(`${COMMON}uniform sampler2D tAO,tSSR,tFog;uniform vec3 uK;uniform vec2 uH;
float lz(vec2 u){float d=texture2D(tDepth,u).x;return -vpos(u,d).z;}
void main(){vec3 c=texture2D(tCol,uv0).rgb;float z=lz(uv0),ao=0.,w=0.;vec4 s=vec4(0.),f=vec4(0.);
 for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*uH*1.15,u=uv0+o;float k=1./(.04+abs(lz(u)-z)/(z*.05+.05));ao+=k*texture2D(tAO,u).x;s+=k*texture2D(tSSR,u);f+=k*texture2D(tFog,u);w+=k;}
 ao/=w;s/=w;f/=w;float lum=dot(c,vec3(.3,.6,.1));c*=mix(1.,mix(ao,1.,smoothstep(1.,3.5,lum)),uK.x);
 if(uK.y>.5)c=mix(c,s.rgb,clamp(s.a,0.,.95));if(uK.z>.5)c=c*f.a+f.rgb;gl_FragColor=vec4(c,1.);}`,this.cU);
    this.mbU={...c,uPrev:{value:new T.Matrix4()},uCar:{value:new T.Matrix4()},uBox:{value:V3()},uS:{value:1},uZoom:{value:0}};
    this.mMB=pass(`${COMMON}uniform mat4 uPrev,uCar;uniform vec3 uBox;uniform float uS,uZoom;
bool own(vec3 w){vec3 q=abs((uCar*vec4(w,1.)).xyz-vec3(0.,uBox.y+.06,0.));return q.x<uBox.x&&q.y<uBox.y&&q.z<uBox.z;}
void main(){float d=texture2D(tDepth,uv0).x;vec3 P=vpos(uv0,d);vec3 w=(uVi*vec4(P,1.)).xyz;vec4 p=uPrev*vec4(w,1.);vec2 v=(uv0-(p.xy/p.w*.5+.5))*uS;vec2 cc=uv0-vec2(.5,.45);v+=cc*dot(cc,cc)*uZoom;if(own(w))v=vec2(0.);float l=length(v);v*=min(1.,.055/max(l,1e-5));
 vec3 c=texture2D(tCol,uv0).rgb;float n=1.;if(l>.0008){float j=ign(gl_FragCoord.xy)-.5;for(int i=0;i<8;i++){vec2 u=uv0-v*((float(i)+.5+j)/8.);float dd=texture2D(tDepth,u).x;if(own((uVi*vec4(vpos(u,dd),1.)).xyz))continue;c+=min(texture2D(tCol,u).rgb,vec3(20.));n+=1.;}}gl_FragColor=vec4(c/n,1.);}`,this.mbU);
    const bu=this.bU={tCol:{value:null},uPx:{value:V2()},uTh:{value:0},uW:{value:1}};
    const B=`precision highp float;varying vec2 uv0;uniform sampler2D tCol;uniform vec2 uPx;uniform float uTh,uW;`;
    this.mDn=pass(`${B}void main(){vec3 c=texture2D(tCol,uv0).rgb*4.;c+=texture2D(tCol,uv0+uPx).rgb+texture2D(tCol,uv0-uPx).rgb+texture2D(tCol,uv0+vec2(uPx.x,-uPx.y)).rgb+texture2D(tCol,uv0+vec2(-uPx.x,uPx.y)).rgb;c/=8.;if(uTh>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.4,l);}gl_FragColor=vec4(c,1.);}`,bu);
    this.mUp=pass(`${B}void main(){vec2 p=uPx;vec3 c=(texture2D(tCol,uv0+vec2(p.x,0.)).rgb+texture2D(tCol,uv0-vec2(p.x,0.)).rgb+texture2D(tCol,uv0+vec2(0.,p.y)).rgb+texture2D(tCol,uv0-vec2(0.,p.y)).rgb)*2.+texture2D(tCol,uv0+p).rgb+texture2D(tCol,uv0-p).rgb+texture2D(tCol,uv0+vec2(p.x,-p.y)).rgb+texture2D(tCol,uv0+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/12.*uW,1.);}`,bu,{blending:T.AdditiveBlending,transparent:true});
    this.fU={tCol:{value:null},tBl:{value:null},uBl:{value:.5},uExp:{value:1},uAces:{value:1},uTime:G.uTime,uHit:{value:0},uSat:{value:1},uTint:{value:V3(1,1,1)},uDead:{value:0},uPx:{value:V2()},uAA:{value:1}};
    this.mFin=pass(`precision highp float;varying vec2 uv0;uniform sampler2D tCol,tBl;uniform float uBl,uExp,uAces,uTime,uHit,uSat,uDead,uAA;uniform vec3 uTint;uniform vec2 uPx;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
vec3 S(vec2 u){return texture2D(tCol,u).rgb;}
void main(){vec2 c=uv0-.5;vec3 h;if(uHit>.004){float k=uHit*dot(c,c)*.05;h=vec3(S(uv0-c*k).r,S(uv0).g,S(uv0+c*k).b);}else h=S(uv0);
 if(uAA>.5){vec3 L=vec3(.3,.59,.11);vec3 a=S(uv0+vec2(-uPx.x,-uPx.y)*.6),b=S(uv0+vec2(uPx.x,-uPx.y)*.6),d=S(uv0+vec2(-uPx.x,uPx.y)*.6),e=S(uv0+uPx*.6);float la=dot(a,L),lb=dot(b,L),ld=dot(d,L),le=dot(e,L),lm=dot(h,L);la/=1.+la;lb/=1.+lb;ld/=1.+ld;le/=1.+le;lm/=1.+lm;float mn=min(lm,min(min(la,lb),min(ld,le))),mx=max(lm,max(max(la,lb),max(ld,le)));
  if(mx-mn>max(.03,mx*.12)){vec2 g=vec2(-((la+lb)-(ld+le)),(la+ld)-(lb+le));float r=max((la+lb+ld+le)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*uPx;h=.5*(S(uv0-g*.17)+S(uv0+g*.17));}}
 h+=texture2D(tBl,uv0).rgb*uBl;h*=uExp*uTint;float lu=dot(h,vec3(.25,.65,.1));h=max(vec3(0.),mix(vec3(lu),h,uSat*(1.-.55*uDead)));
 h=uAces>.5?aces(h*1.55):clamp(h,0.,1.);h=pow(h,vec3(1./2.2));h*=1.-smoothstep(.25,.95,length(c*vec2(1.05,1.)))*.42;h+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(h,1.);}`,this.fU);
    this.setQuality(2);
  }
  setQuality(q){this.q=q;this.maxPR=[1,1.25,1.75][q];this.mSSR.defines.STEPS=[14,20,28][q];this.mSSR.defines.GROW=[.5,.33,.22][q];this.mSSR.needsUpdate=true;this.mFog.defines.FS=[6,9,14][q];this.mFog.needsUpdate=true;this.size()}
  size(){
    const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,this.maxPR)*this.scale;this.r.setPixelRatio(pr);this.r.setSize(w,h,false);const W=Math.max(2,Math.floor(w*pr)),H=Math.max(2,Math.floor(h*pr));if(this.W===W&&this.H===H&&this.msq===this.q)return;this.W=W;this.H=H;this.msq=this.q;
    for(const k of ['scene','a','b','ao','ssr','fog'])this[k]?.dispose();this.bl?.forEach(x=>x.dispose());
    const O={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false};
    this.scene=new T.WebGLRenderTarget(W,H,{...O,depthBuffer:true,samples:this.q>1?4:0});this.scene.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
    this.a=new T.WebGLRenderTarget(W,H,O);this.b=new T.WebGLRenderTarget(W,H,O);const hw=W>>1,hh=H>>1;this.ao=new T.WebGLRenderTarget(hw,hh,{...O,type:T.UnsignedByteType});this.ssr=new T.WebGLRenderTarget(hw,hh,O);this.fog=new T.WebGLRenderTarget(hw,hh,O);
    this.bl=[];let x=hw,y=hh;for(let i=0;i<5;i++){this.bl.push(new T.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),O));x>>=1;y>>=1}
  }
  draw(mat,to){this.quad.material=mat;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)}
  render(scene,cam,o={}){
    const r=this.r,U=this.U;r.info.reset();cam.updateMatrixWorld();U.uPi.value.copy(cam.projectionMatrixInverse);U.uP.value.copy(cam.projectionMatrix);U.uVi.value.copy(cam.matrixWorld);
    r.autoClear=true;r.setRenderTarget(this.scene);r.render(scene,cam);r.autoClear=false;
    U.tCol.value=this.scene.texture;U.tDepth.value=this.scene.depthTexture;U.uRes.value.set(this.W,this.H);
    if(FX.ao)this.draw(this.mAO,this.ao);if(FX.ssr&&G.uWet.value>.05)this.draw(this.mSSR,this.ssr);if(FX.fog)this.draw(this.mFog,this.fog);
    this.cU.tAO.value=this.ao.texture;this.cU.tSSR.value=this.ssr.texture;this.cU.tFog.value=this.fog.texture;this.cU.uK.value.set(FX.ao,FX.ssr&&G.uWet.value>.05?1:0,FX.fog);this.cU.uH.value.set(1/(this.W>>1),1/(this.H>>1));this.draw(this.mComp,this.a);
    let out=this.a;this.cur.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    if(FX.mblur&&!o.noBlur){U.tCol.value=this.a.texture;this.mbU.uPrev.value.copy(this.has?this.prev:this.cur);this.mbU.uS.value=o.blur??1;this.mbU.uZoom.value=o.zoom||0;if(o.car){this.mbU.uCar.value.copy(o.car.matrixWorld).invert();this.mbU.uBox.value.copy(o.box)}else this.mbU.uBox.value.set(0,0,0);this.draw(this.mMB,this.b);out=this.b}
    this.prev.copy(this.cur);this.has=true;
    if(FX.bloom){const b=this.bl,u=this.bU;let s=out;for(let i=0;i<b.length;i++){u.tCol.value=s.texture;u.uPx.value.set(.5/b[i].width,.5/b[i].height).multiplyScalar(1);u.uTh.value=i?0:.95;this.draw(this.mDn,b[i]);s=b[i]}
      for(let i=b.length-1;i>0;i--){u.tCol.value=b[i].texture;u.uPx.value.set(1/b[i].width,1/b[i].height);u.uW.value=.85;this.draw(this.mUp,b[i-1])}}
    const f=this.fU;f.tCol.value=out.texture;f.tBl.value=this.bl[0].texture;f.uBl.value=FX.bloom?.32:0;f.uAces.value=FX.aces;f.uPx.value.set(1/this.W,1/this.H);f.uAA.value=this.q>1?0:1;this.draw(this.mFin,null);
  }
}
