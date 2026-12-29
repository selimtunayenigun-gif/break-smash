// Gök: Rayleigh + Mie + ozon saçılımı, gerçek güneş yolu, ay, yıldızlar; ışın yürüyüşlü hacimli bulutlar ve hacimli sis.
import * as T from './lib/three.module.min.js';
import {U,mat,pass,run,rt,MAPG} from './glsl.js';
import {clamp,lerp,smooth} from './map.js';
const RG=6360e3,RA=6460e3,BR=[5.802e-6,13.558e-6,33.1e-6],BM=3.996e-6,BO=[.65e-6,1.881e-6,.085e-6];
const ATM=`
const float RG=6360e3,RA=6460e3;const vec3 BR=vec3(5.802e-6,13.558e-6,33.1e-6),BO=vec3(.65e-6,1.881e-6,.085e-6);const float BM=3.996e-6;uniform float uHaze;
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(-1);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 dn(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3));}
vec3 ext(vec3 d){return BR*d.x+vec3(BM*1.11*uHaze*d.y)+BO*d.z;}
vec3 tr(vec3 p,vec3 d){vec2 g=sph(p,d,RG);if(g.x>0.)return vec3(0);float t=sph(p,d,RA).y,s=t/10.;vec3 a=vec3(0);for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;a+=dn(length(p+d*t*f*f)-RG)*2.*f*s;}return exp(-ext(a));}
`;
/* zeminde güneş rengi (JS tarafı, aynı denklem) */
function sunTr(e,haze){const o=[0,RG+60],d=[Math.cos(e),Math.sin(e)],b=o[1]*d[1],h=b*b-(o[1]*o[1]-RA*RA),t=-b+Math.sqrt(h),a=[0,0,0];
  for(let i=0;i<40;i++){const f=(i+.5)/40,s=t*f*f,H=Math.max(0,Math.hypot(d[0]*s,o[1]+d[1]*s)-RG),w=t*2*f/40;a[0]+=Math.exp(-H/8000)*w;a[1]+=Math.exp(-H/1200)*w;a[2]+=Math.max(0,1-Math.abs(H-25e3)/15e3)*w}
  return[0,1,2].map(i=>Math.exp(-(BR[i]*a[0]+BM*1.11*haze*a[1]+BO[i]*a[2])))}
/* İstanbul için güneşin gerçek yolu: 41 derece enlem, yılın günü ve saat */
export function sunAt(hour,day,out=new T.Vector3()){const L=41.05*Math.PI/180,dec=-23.44*Math.PI/180*Math.cos(2*Math.PI*(day+10)/365),ha=(hour-13.05)*15*Math.PI/180; // yaz saati ve boylam düzeltmesi
  const y=Math.sin(L)*Math.sin(dec)+Math.cos(L)*Math.cos(dec)*Math.cos(ha),x=-Math.cos(dec)*Math.sin(ha),n=Math.cos(L)*Math.sin(dec)-Math.sin(L)*Math.cos(dec)*Math.cos(ha);return out.set(x,y,-n).normalize()}
export const WEATHER={
  acik:{name:'Açık',cov:.40,base:1500,top:2700,haze:1,air:1.5e-5,fog:0,wet:0,rain:0,wind:9},
  parcali:{name:'Parçalı bulutlu',cov:.56,base:1300,top:3000,haze:1.4,air:1.8e-5,fog:0,wet:0,rain:0,wind:13},
  sis:{name:'Boğaz sisi',cov:.42,base:1700,top:2700,haze:2.4,air:2.6e-5,fog:9e-4,wet:.15,rain:0,wind:4},
  yagmur:{name:'Yağmurlu',cov:.84,base:1000,top:3200,haze:3,air:1.9e-4,fog:0,wet:1,rain:1,wind:24}};

export class Sky{
  constructor(R){this.R=R;this.hour=18.6;this.day=172;this.w={...WEATHER.acik};this.sun=new T.Vector3();this.moon=new T.Vector3();this.dirty=1;this.wind=new T.Vector2(3000,1500);this.fr=0;
    this.lut=rt(256,128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping});U.uSky.value=this.lut.texture;
    this.u={uS:{value:this.sun},uMoon:{value:this.moon},uMI:{value:0},uHaze:{value:1},uGrey:{value:0}};
    this.pL=pass(ATM+`uniform vec3 uS,uMoon;uniform float uMI,uGrey;
vec3 sc(vec3 o,vec3 d,vec3 s,float I){vec2 g=sph(o,d,RG);float t=g.x>0.?g.x:sph(o,d,RA).y;vec3 L=vec3(0),a=vec3(0);float mu=dot(d,s);
  float pr=3./(16.*PI)*(1.+mu*mu),gg=.8,pm=3./(8.*PI)*(1.-gg*gg)*(1.+mu*mu)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));float pv=0.;
  for(int i=0;i<28;i++){float f=(float(i)+.5)/28.;f*=f;float e=t*pow((float(i)+1.)/28.,2.),dt=e-pv;pv=e;vec3 p=o+d*t*f;vec3 q=dn(length(p)-RG);vec3 st=ext(q)*dt;vec3 T0=exp(-ext(a)-st*.5);a+=q*dt;
    vec3 k=tr(p,s);float up=dot(normalize(p),s);vec3 ms=(BR*q.x+BM*uHaze*q.y)*vec3(.055,.06,.07)*smoothstep(-.14,.25,up);L+=T0*dt*(k*(BR*q.x*pr+BM*uHaze*q.y*pm)+ms);}
  L*=I;if(g.x>0.){vec3 p=o+d*t;float nl=max(dot(normalize(p),s),0.);L+=exp(-ext(a))*(tr(p*1.00001,s)*nl*I/PI+I*.02*smoothstep(-.1,.3,s.y))*vec3(.13,.13,.12);}return L;}
void main(){float a=(vUv.x-.5)*2.*PI,v=vUv.y*2.-1.,e=sign(v)*v*v*PI*.5;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),o=vec3(0,RG+250.,0);
  vec3 c=sc(o,d,uS,20.);if(uMI>0.)c+=sc(o,d,uMoon,20.*uMI);
  c+=uNight*(vec3(.0016,.0025,.0052)+vec3(.030,.017,.008)*exp(-abs(d.y)*9.)*.55);
  float g=dot(c,vec3(.3,.5,.2));vec3 gr=vec3(.92,.98,1.06)*mix(g,.34*max(uS.y+.12,0.)*3.+.004*uNight,.90)*(d.y<0.?.45:.75+.35*d.y);c=mix(c,gr,uGrey);O=vec4(max(c,0.),1);}`,{u:this.u});
    /* gök kubbesi: ekranı kaplar, en uzak derinlikte */
    const dome=mat(`out vec3 vD;uniform mat4 uInv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;vec4 q=uInv*vec4(p,1.,1.);vD=q.xyz/q.w-uCam;gl_Position=vec4(p,1.,1.);}`,
`in vec3 vD;uniform vec3 uS,uMoon,uDisc;uniform float uMI,uStar;uniform mat3 uRot;
void main(){vec3 d=normalize(vD),c=skyL(vec3(d.x,max(d.y,.0015),d.z),0.);
  /* dünyanın kenarından ufka kadar: puslu deniz/kara devamı */
  if(d.y<.0005){vec3 g=ambient(vec3(0,1,0))*vec3(.05,.07,.08)+skyL(normalize(vec3(d.x,.05,d.z)),3.)*.35;c=mix(c,air(g,uCam+d*min(uCam.y/max(-d.y,1e-5),4e5)),smoothstep(.0005,-.0015,d.y));}
  float m=dot(d,uS);c+=uDisc*(smoothstep(.99996,.999985,m)*260.+pow(max(m,0.),3000.)*2.);
  float k=dot(d,uMoon);if(k>.9995){vec3 x=normalize(cross(uMoon,vec3(0,1,0))),y=cross(x,uMoon);vec2 q=vec2(dot(d,x),dot(d,y))/.0165;float r=dot(q,q);if(r<1.){vec3 n=normalize(q.x*x+q.y*y-uMoon*sqrt(1.-r));float l=sat(dot(n,normalize(uS+uMoon*-.25))*1.3+.1);float s=texture(uNoise,q*.23+.3).r;c+=vec3(1.,.96,.88)*(l*.9+.02)*(.45+.75*s)*(.05+uStar*.5)*smoothstep(1.,.9,r);}}
  c+=vec3(.5,.6,.8)*pow(max(k,0.),900.)*uMI*2.;
  if(uStar>0.&&d.y>-.02){vec3 q=uRot*d;for(int o=0;o<2;o++){float g=o==0?90.:170.;vec3 a=abs(q);vec2 uv=a.x>a.y&&a.x>a.z?q.yz/q.x:a.y>a.z?q.xz/q.y+3.:q.xy/q.z+6.;vec2 p=uv*g,i=floor(p);float h=hash2(ivec2(i)+400,o);if(h>.86){vec2 o2=vec2(hash2(ivec2(i)+400,o+7),hash2(ivec2(i)+400,o+9))*.7+.15;float r=length(fract(p)-o2),b=pow((h-.86)/.14,5.);float tw=.75+.25*sin(uTime*(3.+h*9.)+h*99.);c+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.),fract(h*71.))*uStar*tw*(b*.55+.02)*smoothstep(.13,.02,r)*sat(d.y*6.);}}
    float mw=exp(-pow(dot(q,normalize(vec3(.4,.75,.5)))*4.2,2.)),n=texture(uNoise,q.xz*.7+q.y*.4).r;c+=vec3(.55,.6,.8)*mw*(n*n*1.6)*.011*uStar*sat(d.y*4.);}
  O=vec4(c*uDim,1.);}`,{u:{...this.u,uInv:{value:new T.Matrix4()},uDisc:{value:new T.Vector3()},uStar:{value:0},uRot:{value:new T.Matrix3()}},depthWrite:false,depthFunc:T.LessEqualDepth});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));this.dome=new T.Mesh(g,dome);this.dome.frustumCulled=false;this.dome.renderOrder=1e6;
    this.noise();this.clouds()}
  /* üç boyutlu Perlin-Worley gürültüsü + hava haritası + döşenebilir ayrıntı dokusu, hepsi açılışta ekran kartında çizilir */
  noise(){const R=this.R,n=64;const t=this.n3=new T.WebGL3DRenderTarget(n,n,n,{type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:false});Object.assign(t.texture,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,wrapR:T.RepeatWrapping});
    const NS=`uniform float uZ;vec3 h3(ivec3 p,int P){p=((p%P)+P)%P;return vec3(hash1(uvec3(p)),hash1(uvec3(p)+77u),hash1(uvec3(p)+191u));}
float wor(vec3 p,int P){p*=float(P);ivec3 i=ivec3(floor(p));vec3 f=fract(p);float d=1.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 o=vec3(x,y,z),r=o+h3(i+ivec3(x,y,z),P)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float per(vec3 p,int P){p*=float(P);ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=normalize(h3(i+o,P)*2.-1.);vec3 w=mix(1.-u,u,vec3(o));r+=w.x*w.y*w.z*dot(g,f-vec3(o));}return r;}
float fbm(vec3 p,int P){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*per(p,P);P*=2;a*=.5;}return r;}`;
    const p=pass(NS+`void main(){vec3 q=vec3(vUv,uZ);float w=wor(q,4)*.625+wor(q,8)*.25+wor(q,16)*.125,pr=fbm(q,4)*1.1+.5;float pw=sat((pr-(w-1.)*-1.*.55)/(1.-.55*(1.-w)));pw=mix(pr,w,.55);
  float hi=wor(q,8)*.6+wor(q,16)*.28+wor(q,24)*.12;O=vec4(sat(pw*1.35-.12),hi,sat(fbm(q,6)*1.2+.5),wor(q,3));}`,{u:{uZ:{value:0}}});
    for(let i=0;i<n;i++){p.u.uZ.value=(i+.5)/n;run(R,p,t,i)}U.uN3.value=t.texture;
    const w=rt(512,512,{type:T.UnsignedByteType,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    run(R,pass(NS+`void main(){vec3 q=vec3(vUv,.37);float a=fbm(q,3)*1.1+.5,b=wor(q,7),c=wor(q,15);O=vec4(sat(a*.62+b*.30+c*.14-.02),b,c,1);}`,{u:{uZ:{value:0}}}),w);U.uWeather.value=w.texture;
    /* ayrıntı: R fbm, G ince tane, B hücre, A leke */
    const d=rt(512,512,{type:T.UnsignedByteType,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:8});
    run(R,pass(NS+`void main(){vec3 q=vec3(vUv,.71);O=vec4(fbm(q,5)*1.15+.5,fbm(q+.3,40)*1.2+.5,wor(q,26),fbm(q+.6,14)*1.2+.5);}`,{u:{uZ:{value:0}}}),d);U.uNoise.value=d.texture}
  clouds(){
    this.pC=pass(MAPG+`uniform sampler2D tDepth,tMask,tHist;uniform highp sampler3D uN3;uniform mat4 uInv,uPrev;uniform vec3 uFwd;uniform float uJit,uKeep;
float dens(vec3 p,bool det){float h=(p.y-uCloud.y)/(uCloud.z-uCloud.y);if(h<=0.||h>=1.)return 0.;float cv=cloudCov(p.xz);if(cv<=.01)return 0.;
  float top=mix(.22,1.,cv),pf=smoothstep(0.,.07,h)*(1.-smoothstep(top*.45,top,h));vec3 q=(p+vec3(uWind.x,-uTime*1.5,uWind.y))/3900.;float b=textureLod(uN3,q,0.).r;
  float d=sat((b-(1.-sqrt(cv)*pf))/max(sqrt(cv)*pf,.05));if(det&&d>0.){float w=textureLod(uN3,q*5.7+vec3(0,uTime*.004,0),0.).g;d=sat((d-(1.-w)*.42*(1.-d*.6))/(1.-.25));}return d;}
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
void main(){vec4 q=uInv*vec4(vUv*2.-1.,1.,1.);vec3 r=normalize(q.xyz/q.w-uCam);float dz=texture(tDepth,vUv).r,ms=texture(tMask,vUv).a;
  float mx=(dz>=1.||ms<.5)?1e6:uNF.x*uNF.y/(uNF.y-dz*(uNF.y-uNF.x))/max(dot(r,uFwd),.05);
  if(r.y<0.&&ms<.5)mx=min(mx,uCam.y/-r.y);if(dz>=1.&&r.y<0.)mx=min(mx,uCam.y/-r.y);
  float a=(uCloud.y-uCam.y)/r.y,b=(uCloud.z-uCam.y)/r.y,t0=max(min(a,b),0.),t1=min(max(a,b),mx);if(abs(r.y)<1e-4){t0=0.;t1=uCam.y>uCloud.y&&uCam.y<uCloud.z?mx:0.;}t1=min(t1,t0+26000.);
  float j=fract(ign(gl_FragCoord.xy)+uJit),Tr=1.,md=0.,mw=0.;vec3 L=vec3(0);
  float mu=dot(r,uSun),ph=mix(hg(mu,.78),hg(mu,-.18),.42),ph2=mix(hg(mu,.4),hg(mu,-.1),.5),ph3=.0796;
  if(t1>t0&&t0<60000.){float t=t0+j*(40.+t0*.02);vec3 up=skyL(vec3(.01,1,0),4.),lo=skyL(normalize(vec3(uSun.x,.25,uSun.z)),4.)*.6;
    for(int i=0;i<CSTEP;i++){if(t>t1||Tr<.02)break;vec3 p=uCam+r*t;float dt=38.+t*.022;float d=dens(p,true);if(d>.002){
        float o=0.,s=45.;vec3 l=p;for(int k=0;k<CLIT;k++){l+=uSun*s;o+=dens(l,k<2)*s;s*=1.9;}
        float h=(p.y-uCloud.y)/(uCloud.z-uCloud.y),x=d*.040,od=o*.040;vec3 li=uSunC*PI*(ph*exp(-od)+ph2*.55*exp(-od*.32)+ph3*.42*exp(-od*.09))*(1.-exp(-(od+x*40.)*1.6)*.35);
        li+=mix(lo*.55,up*1.15,sat(h*1.1+.15))*(.55+.45*h);if(uFlash.w>0.)li+=vec3(1,.6,.3)*uFlash.w*.05/(1.+dot(uFlash.xyz-p,uFlash.xyz-p)*1e-4);
        float a2=1.-exp(-x*dt);L+=Tr*a2*li;md+=t*Tr*a2;mw+=Tr*a2;Tr*=1.-a2;t+=dt;}else t+=dt*1.9;}}
  if(mw>.001){float dm=md/mw;vec3 P=uCam+r*dm;L=air(L/(1.-Tr+1e-4),P)*(1.-Tr);float f=smoothstep(42000.,20000.,dm);L*=f;Tr=mix(1.,Tr,f);}
#if VFOG>0
  if(uAir.z>0.){float lim=min(mx,5200.),S=lim/float(VFOG),Tf=1.;vec3 F=vec3(0),am=skyL(vec3(.01,1,0),5.),sc=uSunC*PI*(hg(mu,.55)*.7+.03);
    for(int i=0;i<VFOG;i++){float f=(float(i)+j)/float(VFOG),t=lim*f*f,dt=2.*f*S;vec3 p=uCam+r*t;/* sis tavanı yumuşak biter: ufukta çizgi oluşmasın */if(p.y>640.&&r.y>0.)break;float n=textureLod(uN3,(p+vec3(uWind.x*2.,0,uWind.y*2.))/vec3(900.,420.,900.),0.).b;
      float d=uAir.z*exp(-max(p.y,0.)/uAir.w)*smoothstep(.28,.72,n)*2.4*smoothstep(640.,300.,p.y);float a2=1.-exp(-d*dt);F+=Tf*a2*(am+sc*shadow(p,vec3(0)));Tf*=1.-a2;}
    L=F+L*Tf;Tr*=Tf;}
#endif
  vec4 c=vec4(L,1.-Tr);if(uKeep>0.){float tm=clamp(((uCloud.y+uCloud.z)*.5-uCam.y)/(abs(r.y)<1e-3?1e-3:r.y),0.,20000.);if(tm<=0.)tm=3000.;vec4 h=uPrev*vec4(uCam+r*tm,1.);vec2 v=h.xy/h.w*.5+.5;
    if(h.w>0.&&all(greaterThan(v,vec2(.002)))&&all(lessThan(v,vec2(.998)))){vec4 o=texture(tHist,v);c=mix(c,o,uKeep*exp(-abs(o.a-c.a)*1.5));}}
  O=c;}`,{u:{tDepth:{value:null},tMask:{value:null},tHist:{value:null},uN3:U.uN3,uGround:U.uGround,uHeight:U.uHeight,uSat:U.uSat,uShore:U.uShore,uInv:{value:new T.Matrix4()},uPrev:{value:new T.Matrix4()},uFwd:{value:new T.Vector3()},uJit:{value:0},uKeep:{value:0}},def:{CSTEP:36,CLIT:4,VFOG:12}})}
  size(w,h){this.a?.dispose();this.b?.dispose();this.a=rt(w,h);this.b=rt(w,h);this.hist=0}
  drawClouds(cam,depth,mask){const u=this.pC.u,R=this.R;u.tDepth.value=depth;u.tMask.value=mask;u.tHist.value=this.a.texture;u.uInv.value.copy(this.inv);u.uFwd.value.set(0,0,-1).transformDirection(cam.matrixWorld);u.uJit.value=(this.fr++*.61803)%1;u.uKeep.value=this.hist?.86:0;run(R,this.pC,this.b);
    [this.a,this.b]=[this.b,this.a];this.hist=1;u.uPrev.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);return this.a.texture}
  set(h,d){this.hour=((h%24)+24)%24;this.day=d??this.day;this.dirty=1}
  weather(k,now){this.key=k;this.to=WEATHER[k];if(now){Object.assign(this.w,this.to);this.dirty=1;this.hist=0}}
  tick(dt,cam){const w=this.w,to=this.to;if(to&&w!==to){let ch=0;for(const k in to)if(typeof to[k]==='number'){const o=w[k];w[k]=lerp(w[k],to[k],Math.min(1,dt*.5));if(Math.abs(o-w[k])>1e-3*Math.abs(to[k]||1))ch=1}if(ch)this.dirty=1}
    this.wind.x+=w.wind*dt*1.4;this.wind.y+=w.wind*dt*.6;U.uWind.value.copy(this.wind);
    if(this.dirty){this.dirty=0;sunAt(this.hour,this.day,this.sun);const phase=((this.day+3)%29.5)/29.5;sunAt(this.hour-phase*24+24,this.day+90,this.moon);if(this.moon.y<.12){this.moon.y=.12+this.moon.y*.1;this.moon.normalize()}
      const e=Math.asin(this.sun.y),night=1-smooth(-.16,.03,this.sun.y),tr=sunTr(Math.max(e,-.012),w.haze),k=smooth(-.05,.02,this.sun.y),grey=smooth(.6,.85,w.cov);this.night=night;
      const mI=.0042*smooth(-.08,-.16,this.sun.y)*(1-grey*.7);const useMoon=this.sun.y<-.06;U.uSun.value.copy(useMoon?this.moon:this.sun);if(!useMoon&&U.uSun.value.y<.012){U.uSun.value.y=.012;U.uSun.value.normalize()}
      const I=6.4*k*(1-grey*.88);if(useMoon)U.uSunC.value.set(.62,.8,1.15).multiplyScalar(4*mI);else U.uSunC.value.set(tr[0]*I,tr[1]*I,tr[2]*I);
      this.dome.material.uniforms.uDisc.value.set(...tr).multiplyScalar(k*(1-grey));this.dome.material.uniforms.uStar.value=smooth(.6,1,night)*(1-grey);
      this.u.uMI.value=mI*(useMoon?1:0);this.u.uHaze.value=w.haze;this.u.uGrey.value=grey;U.uNight.value=night;U.uWet.value=w.wet;U.uCloud.value.set(w.cov,w.base,w.top,0);U.uAir.value.set(w.air,1400,w.fog*.35,95);
      const a=(this.hour/24+this.day/365)*Math.PI*2;this.dome.material.uniforms.uRot.value.setFromMatrix4(new T.Matrix4().makeRotationAxis(new T.Vector3(0,Math.sin(.716),-Math.cos(.716)),a));
      /* pozlama: gözün ışığa alışması */
      this.exp=lerp(lerp(.40,.78,smooth(.44,.03,this.sun.y)),13,Math.pow(smooth(.06,-.17,this.sun.y),1.75))*(1+grey*.75);if(Math.abs(this.exp/(this.exp0||1e-9)-1)>.012||this.key!==this.key0&&!this.to){this.hist=0}this.exp0=this.exp;this.key0=this.key;U.uLamp.value=Math.max(night,.55*smooth(.05,-.04,this.sun.y))*1.9/this.exp;run(this.R,this.pL,this.lut)}
    this.inv=(this.inv||new T.Matrix4()).multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);this.dome.material.uniforms.uInv.value.copy(this.inv)}
}
