// Bütün malzemelerin paylaştığı ışık modeli: GGX, gökyüzünden IBL, iki kademeli yumuşak gölge, bulut gölgesi, hava perspektifi.
import * as T from './lib/three.module.min.js';
import {SIZE} from './map.js';
export const U={
  uSun:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Vector3(3,3,3)},uCam:{value:new T.Vector3()},uTime:{value:0},uNight:{value:0},uLamp:{value:0},uWet:{value:0},
  uSky:{value:null},uAir:{value:new T.Vector4(2e-5,1300,0,120)},uSh0:{value:null},uSh1:{value:null},uSh2:{value:null},uShM2:{value:new T.Matrix4()},uMid:{value:0},uShM0:{value:new T.Matrix4()},uShM1:{value:new T.Matrix4()},uShOn:{value:1},
  uWeather:{value:null},uCloud:{value:new T.Vector4(.45,1400,3000,0)},uWind:{value:new T.Vector2()},uGround:{value:null},uHeight:{value:null},uSat:{value:null},uShore:{value:null},uNoise:{value:null},uN3:{value:null},
  uRes:{value:new T.Vector2(1,1)},uNF:{value:new T.Vector2(1.5,90000)},uFlash:{value:new T.Vector4(0,0,0,0)},uFlC:{value:new T.Vector3(1,.55,.2)},uDim:{value:1},uSc:{value:Array.from({length:10},()=>new T.Vector4())},uScN:{value:0},uRz:{value:new T.Vector4(0,0,0,0)},uOda:{value:0},uFr:{value:0}};
export const HEAD=`
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;
#define PI 3.14159265
uniform vec3 uSun,uSunC,uCam,uFlC;uniform float uTime,uNight,uLamp,uWet,uShOn,uDim;uniform sampler2D uSky,uWeather,uNoise;uniform vec4 uAir,uCloud,uFlash;uniform vec2 uWind,uRes,uNF;
uniform sampler2DShadow uSh0,uSh1,uSh2;uniform mat4 uShM0,uShM1,uShM2;uniform float uMid;
uniform vec4 uSc[10];uniform int uScN;uniform vec4 uRz;uniform float uOda,uFr;
float sat(float x){return clamp(x,0.,1.);}vec3 sat(vec3 x){return clamp(x,0.,1.);}
float hash1(uvec3 p){uint a=p.x*374761393u+p.y*668265263u+p.z*1274126177u;a=(a^(a>>13))*1274126177u;a^=a>>16;return float(a>>8)/16777216.;}
float hash2(ivec2 p,int k){return hash1(uvec3(uint(p.x),uint(p.y),uint(k)));}
/* uFr: zamansal birleştirme açıkken her karede başka desen */
float ign0(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float ign(vec2 p){p+=uFr*5.588238;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))/1.5707963;return vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(e)*sqrt(abs(e)));}
/* atölye: tavanda şerit lambalar, yanlarda kırmızı ve soğuk dolgu */
vec3 atolye(vec3 d,float l){float e=.015+l*l*.035;vec3 c=mix(vec3(.07,.078,.086),vec3(.21,.225,.24),smoothstep(-.4,.9,d.y));if(d.y>.03){vec2 q=d.xz/d.y;float x=abs(fract(q.x/.9+.5)-.5)*.9,w=.05;c+=vec3(3.6,3.8,4.)*mix(smoothstep(w+e,w-e,x)*min(1.,.10/(.10+e)),.11,smoothstep(2.,4.5,l))*smoothstep(2.6+e,2.6-e,abs(q.x))*smoothstep(1.7+e*2.,1.7-e*2.,abs(q.y))*smoothstep(.03,.2,d.y);}
  float b=smoothstep(.10+e,.02,abs(d.y-.16));c+=b*(vec3(1.5,.22,.16)*smoothstep(.25,.95,d.x)+vec3(.25,.55,.80)*smoothstep(.25,.95,-d.x));return c;}
vec3 skyL(vec3 d,float l){if(uOda>.5)return atolye(d,l);return textureLod(uSky,skyUV(d),l).rgb;}
vec3 ambient(vec3 n){vec3 g=mix(skyL(vec3(n.x*.3,n.y,n.z*.3)+vec3(1e-3,0,0),5.),skyL(vec3(.01,1.,0.),5.),.35)*vec3(2.35,1.95,1.42);g=mix(g,vec3(dot(g,vec3(.25,.6,.15)))*vec3(1.06,1.,.92),.55)*(uOda>.5?.50:1.25*(1.-.58*uLamp));return g*mix(.82,1.,n.y*.5+.5)+uSunC*max(uSun.y,0.)*vec3(.150,.122,.090)*(.5-.5*n.y);}
/* asfalt: p dünya, lx şerit ortasından, z yol boyu, e kenara uzaklık, px piksel boyu; b.w pürüz */
vec4 asfalt(vec2 p,float lx,float z,float e,float px,float ky){vec4 a=texture(uNoise,p/19.),b=texture(uNoise,p/170.),d=texture(uNoise,p/2.3);float yk=smoothstep(.55,.08,px),or=smoothstep(1.6,.3,px);
  vec3 c=mix(vec3(.050,.051,.055),vec3(.098,.096,.092),b.r*.75+b.a*.35);c*=.78+.40*a.g;c*=mix(1.,.62+.76*d.g,yk);
  /* tekerlek izi ve ortadaki yağ şeridi */
  float iz=exp(-pow((abs(lx)-.82)/.30,2.)),yg=exp(-lx*lx/.10);c*=1.-or*(.20*iz+.26*yg*smoothstep(.35,.7,a.r));
  /* yama: farklı yaşta dikdörtgen kaplama, kenarında bitüm dikişi */
  float g=floor(z/13.);float h=hash2(ivec2(int(g)+7000,int(ky)+90),3);if(h<.30){float y0=(fract(h*37.)*.5+.1)*13.,L=2.+fract(h*91.)*5.5,q=abs(fract(z/13.)*13.-y0-L*.5)-L*.5,w=1.1+fract(h*53.)*.7,r=max(q,abs(lx)-w),m=smoothstep(px*.6,-px*.6,r);c=mix(c,c*(h<.17?.58:1.42),m*or);c*=1.-.45*or*smoothstep(.07+px*.5,.0,abs(r));}
  /* çatlak: gürültünün eş yükselti çizgisi, ziftle doldurulmuş */
#ifdef FS
  {float f1=a.r-.5+(d.r-.5)*.10,f2=texture(uNoise,p/47.+.3).a-.5+(d.b-.5)*.05;vec2 e=vec2(.12,0);float g1=length(vec2(texture(uNoise,(p+e)/19.).r-a.r,texture(uNoise,(p+e.yx)/19.).r-a.r))/.12,g2=length(vec2(texture(uNoise,(p+e)/47.+.3).a-texture(uNoise,p/47.+.3).a,texture(uNoise,(p+e.yx)/47.+.3).a-texture(uNoise,p/47.+.3).a))/.12;
   float w=.016+px*.45,k1=abs(f1)/max(g1,.012),k2=abs(f2)/max(g2,.006);c*=1.-.62*yk*smoothstep(.55,.72,b.g+.12)*min(1.,.045/w)*max(smoothstep(w,w*.3,k1),smoothstep(w,w*.3,k2)*.8);}
#endif
  /* kenarda toz ve çakıl */
  c=mix(c,vec3(.185,.160,.125)*(.7+.6*a.a),smoothstep(1.1,.0,e+(a.b-.5)*1.3)*.62);return vec4(c,.90-.16*iz*or-.2*yg*or);}
float cloudCov(vec2 p){vec2 q=(p+uWind)/26000.;float a=textureLod(uWeather,q,0.).r;return sat((a-(1.-uCloud.x))/max(uCloud.x*.55,.08));}
float cloudSh(vec3 P){if(uOda>.5)return 1.;vec2 q=P.xz+uSun.xz/max(uSun.y,.12)*(uCloud.y+500.-P.y);float c=cloudCov(q);return P.y>uCloud.z?1.:1.-c*c*(3.-2.*c)*.86*smoothstep(.02,.25,uSun.y);}
/* çarpma yeri: is ve kırık cephe; w=yarıçap */
float scar(vec3 P){float s=0.;if(uScN>0)for(int i=0;i<10;i++)if(uSc[i].w>0.){vec3 d=P-uSc[i].xyz;d.y*=d.y>0.?.45:1.1;float l=length(d);if(l<uSc[i].w*2.5)s=max(s,smoothstep(1.7,.25,l/uSc[i].w+(texture(uNoise,(P.xz*.33+P.y*.5)/uSc[i].w).r-.5)*1.5));}return s;}
#ifdef FS
float shTap(sampler2DShadow t,vec3 q,float r){float s=0.,a=ign(gl_FragCoord.xy)*6.2831;
  for(int i=0;i<SHTAP;i++){float k=sqrt((float(i)+.5)/float(SHTAP))*r;float b=a+float(i)*2.399963;s+=texture(t,vec3(q.xy+vec2(cos(b),sin(b))*k,q.z));}return s/float(SHTAP);}
float shadow(vec3 P,vec3 N){if(uShOn<.5)return 1.;vec3 q=(uShM0*vec4(P+N*.35,1.)).xyz;vec3 e=abs(q-.5);
  if(max(e.x,max(e.y,e.z))<.485)return shTap(uSh0,q-vec3(0,0,.0006),1.6/1024.);
  if(uMid>.5){q=(uShM2*vec4(P+N*1.1,1.)).xyz;e=abs(q-.5);if(max(e.x,max(e.y,e.z))<.488)return shTap(uSh2,q-vec3(0,0,.0004),1.5/2048.);}
  q=(uShM1*vec4(P+N*3.,1.)).xyz;e=abs(q-.5);float m=max(e.x,e.y);if(m>.495||e.z>.495)return 1.;
  return mix(shTap(uSh1,q-vec3(0,0,.0012),1.4/1024.),1.,smoothstep(.4,.495,m));}
#endif
/* sokakta yansıyan çevre: ufkun altında asfalt, üstünde bina sırası, onun üstünde gök */
vec3 sokak(vec3 P,vec3 R,float r){vec3 g=skyL(R,r*5.5);if(uOda>.5)return g;float az=atan(R.z,R.x)*.95+(P.x+P.z)*.011,h=.10+.42*textureLod(uNoise,vec2(az*.31,.37),2.).r,e=.02+r*.45;
  vec3 am=ambient(vec3(R.x*.6,.35,R.z*.6)),d=vec3(R.x,0.,R.z);float gn=sat(dot(normalize(-d+1e-4),uSun)*1.2);vec2 w=vec2(az*9.,R.y*22.);float pn=smoothstep(.30,.24,abs(fract(w.x)-.5))*smoothstep(.34,.26,abs(fract(w.y)-.5));
  vec3 b=(am*.26+uSunC*gn*.17)*mix(vec3(1.05,.97,.86),vec3(.85,.86,.88),fract(h*37.))*mix(1.,.80,pn*smoothstep(.35,.0,r));b+=uLamp*vec3(1.,.66,.34)*(.022+.13*pn*smoothstep(.40,.0,r)*step(.62,hash2(ivec2(floor(w))+600,3)));
  vec3 y=(ambient(vec3(0,1,0))*.10+uSunC*max(uSun.y,0.)*.075)*cloudSh(P)+uLamp*vec3(1.,.62,.3)*.03;vec3 c=mix(b,g,smoothstep(h-e,h+e,R.y));return mix(y,c,smoothstep(-.03-e,.02+e*.3,R.y));}
vec3 fres(float r,float nv,vec3 f0){vec4 c=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;vec2 k=vec2(-1.04,1.04)*a+c.zw;return f0*k.x+k.y;}
float ggx(float nh,float a){a*=a;float d=nh*nh*(a-1.)+1.;return a/(PI*d*d);}
#ifdef SOKAK
#define CEV(P,R,r) sokak(P,R,r)
#else
#define CEV(P,R,r) skyL(R,r*5.5)
#endif
/* P konum, N normal, V göze doğru, alb renk, r pürüz, m metal, ao kapanma, sh gölge */
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 alb,float r,float m,float ao,float sh){
  r=clamp(r,.045,1.);float nv=max(dot(N,V),1e-3),nl=max(dot(N,uSun),0.);vec3 H=normalize(V+uSun),f0=mix(vec3(.04),alb,m);
  float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=r*r,k=(r+1.)*(r+1.)/8.;
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);
  vec3 dif=alb*(1.-m),c=(dif*(1.-F)/PI+min(ggx(nh,a)*G,40.)*F)*uSunC*PI*nl*sh;
  vec3 R=reflect(-V,N);
#ifndef SOKAK
  R.y=max(R.y,-.2);
#endif
  c+=dif*ambient(N)*ao+CEV(P,R,r)*fres(r,nv,f0)*mix(ao,1.,.3);
  if(uFlash.w>0.){vec3 l=uFlash.xyz-P;float d=dot(l,l);c+=dif*uFlC*uFlash.w*max(dot(N,l/sqrt(d+1.)),0.)/(1.+d*.0009);}
  return c;}
vec2 airOD(vec3 a,vec3 r,float d){float b=1./uAir.y,t=r.y*d*b,I=uAir.x*exp(-max(a.y,0.)*b)*d*(abs(t)<1e-3?1.:(1.-exp(-t))/t);
  b=1./uAir.w;t=r.y*d*b;t=clamp(t,-30.,30.);float F=uAir.z*exp(-max(a.y,0.)*b)*d*(abs(t)<1e-3?1.:(1.-exp(-t))/t);return vec2(I,F);}
vec3 air(vec3 col,vec3 P){if(any(isnan(col))||any(isinf(col)))col=vec3(.1);if(uOda>.5)return col;vec3 v=P-uCam;float d=length(v);vec3 r=v/max(d,.01);vec2 o=airOD(uCam,r,d);vec3 t=exp(-o.x*mix(vec3(.62,1.,1.55),vec3(.94,1.,1.07),sat(uAir.x*6000.-.1))-o.y);{/* ufukta kara ile gök yumuşakça birleşir */float u=max(d-13000.,0.)/17000.;t*=exp(-u*u*1.5);}
  vec3 s=skyL(normalize(vec3(r.x,max(r.y,0.)+.02,r.z)),1.5);return col*t+s*(1.-t)*vec3(.94,.98,1.);}
`;
export const MAPG=`
uniform sampler2D uGround,uHeight,uSat,uShore;
const float SZ=${SIZE}.;
vec2 muv(vec2 p){return p/SZ+.5;}
float hgt(vec2 p){return textureLod(uHeight,muv(p),0.).r;}
vec4 grd(vec2 p){return texture(uGround,muv(p));}
/* kıyıya uzaklık, >0 deniz */
float shr(vec2 p){return (texture(uShore,muv(p)).r*255.-100.)*2.5;}
/* uydudan yüzey yansıtması */
vec3 satc(vec2 p){return texture(uSat,muv(p)).rgb*.5;}
vec3 satl(vec2 p,float l){return textureLod(uSat,muv(p),l).rgb*.5;}
`;
export const FULL=`out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
let Q={SHTAP:8};export const quality=o=>Object.assign(Q,o);
export const mats=new Set();
export function mat(vs,fs,o={}){const {u={},def={},map,...r}=o;const m=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,...u},vertexShader:HEAD+(map?MAPG:'')+vs,fragmentShader:'#define FS\n'+HEAD+(map?MAPG:'')+'layout(location=0) out vec4 O;\n'+fs,defines:{...Q,...def},...r});m.userData.def=def;mats.add(m);return m}
export const requality=o=>{quality(o);for(const m of mats){m.defines={...Q,...m.userData.def};m.needsUpdate=true}};
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));tri.boundingSphere=new T.Sphere(new T.Vector3(),1e9);
export {tri};
export function pass(fs,o={}){const m=mat(FULL,'in vec2 vUv;\n'+fs,{depthTest:false,depthWrite:false,...o}),s=new T.Scene(),q=new T.Mesh(tri,m);q.frustumCulled=false;s.add(q);s.matrixWorldAutoUpdate=false;return {m,s,u:m.uniforms}}
const dummy=new T.Camera();
export const run=(R,p,rt,layer)=>{R.setRenderTarget(rt||null,layer);R.render(p.s,dummy)};
export const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,...o});
