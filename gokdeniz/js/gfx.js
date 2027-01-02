// Çizim hattı: HDR sahne -> SSAO -> su (SSR) -> hacimli bulut/sis -> parçacık -> ışık huzmesi, bloom, anamorfik mercek, hareket bulanıklığı, ACES.
import * as T from './lib/three.module.min.js';
import {U,pass,run,rt,requality,quality} from './glsl.js';
import {clamp} from './map.js';
/* k: görüntü ölçeği, c: bulut ölçeği, r: şehir yarıçapı */
export const LEVELS={
  dusuk:{name:'Düşük',k:.88,c:.3,cs:20,cl:3,vf:0,ao:0,ms:0,sh:1024,tap:4,r:9500,tree:.35,grid:80,ssr:0,mb:0,det:0,zem:[1024,1024,1024],koru:2600,car:110,mid:0,cep:170,fs:6,ta:0},
  orta:{name:'Orta',k:.82,c:.36,cs:28,cl:4,vf:8,ao:6,ms:0,sh:1024,tap:6,r:12000,tree:.65,grid:128,ssr:14,mb:6,det:1,zem:[2048,2048,2048],koru:5000,car:260,mid:1,cep:320,fs:4,ta:1},
  yuksek:{name:'Yüksek',k:1,c:.36,cs:40,cl:4,vf:12,ao:8,ms:0,sh:2048,tap:9,r:15000,tree:1,grid:128,ssr:22,mb:8,det:1,zem:[2048,2048,2048],koru:7500,car:420,mid:1,cep:480,fs:3,ta:1},
  ultra:{name:'Ultra',k:1,c:.5,cs:60,cl:5,vf:18,ao:12,ms:0,sh:2048,tap:14,r:19000,tree:1.4,grid:192,ssr:36,mb:12,det:1,zem:[4096,2048,2048],koru:11000,car:700,mid:1,cep:700,fs:2,ta:1}};
export class Gfx{
  constructor(cv){this.fr=new T.Frustum();this.fm=new T.Matrix4();this.sp=new T.Sphere();
    const R=this.R=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,stencil:false,depth:false,powerPreference:'high-performance'});
    R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.autoClear=false;R.info.autoReset=false;R.setPixelRatio(1);this.cv=cv;this.scale=1;
    this.cam=new T.PerspectiveCamera(60,1,1.5,90000);this.solid=new T.Scene();this.water=new T.Scene();this.fx=new T.Scene();this.shA=new T.Scene();
    for(const s of [this.solid,this.water,this.fx,this.shA])s.matrixWorldAutoUpdate=false;
    this.fade=0;this.hurt=0;this.gee=0;this.speed=0;this.shF=0;
    const S=x=>({value:x});
    /* ortam kapanması yarım çözünürlükte hesaplanır, kopyalarken derinliğe bakarak yumuşatılır */
    this.pAO=pass(`uniform sampler2D tM,tD;uniform mat4 uInv;uniform vec2 uFull;
float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec3 wp(vec2 u,float d){vec4 q=uInv*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
void main(){O=vec4(1);ivec2 p=ivec2(gl_FragCoord.xy)*2;vec2 e=1./uFull,uv=(vec2(p)+.5)*e;float d=texelFetch(tD,p,0).r;if(d>=1.)return;float z=ld(d);if(z>900.)return;
  vec3 P=wp(uv,d);float d1=texture(tD,uv+vec2(e.x,0)).r,d2=texture(tD,uv-vec2(e.x,0)).r,d3=texture(tD,uv+vec2(0,e.y)).r,d4=texture(tD,uv-vec2(0,e.y)).r;
  vec3 dx=abs(d1-d)<abs(d2-d)?wp(uv+vec2(e.x,0),d1)-P:P-wp(uv-vec2(e.x,0),d2),dy=abs(d3-d)<abs(d4-d)?wp(uv+vec2(0,e.y),d3)-P:P-wp(uv-vec2(0,e.y),d4);vec3 N=normalize(cross(dx,dy));
  float R=min(texelFetch(tM,p,0).a<.5?.9:mix(2.5,9.,sat(z/400.)),z*.16),rs=min(R/z*uFull.y*.85,uFull.y*.12),o=0.,a=ign(gl_FragCoord.xy)*6.283;if(rs<2.)return;
  for(int i=0;i<AO;i++){float f=(float(i)+.5)/float(AO),b=a+f*14.;vec2 u=uv+vec2(cos(b),sin(b))*f*rs*e;float s=texture(tD,u).r;vec3 v=wp(u,s)-P;float l=dot(v,v);o+=max(dot(v,N)/sqrt(l+1e-4)-.12-z*.0006,0.)*sat(1.-l/(R*R));}
  O=vec4(mix(1.,1.-sat(o/float(AO)*2.3),smoothstep(900.,500.,z)*.85));}`,{u:{tM:S(),tD:S(),uInv:S(new T.Matrix4()),uFull:S(new T.Vector2(1,1))},def:{AO:8}});
    this.pCopy=pass(`uniform sampler2D tC,tD,tA;
float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(tC,p,0);float d=texelFetch(tD,p,0).r;
#if AO>0
  if(d<1.){float z=ld(d);if(z<900.){vec2 e=1./uRes;float s=0.,w=1e-4;for(int i=0;i<4;i++){vec2 u=vUv+vec2(i&1,i>>1)*e*4.-e*2.;float k=exp(-abs(ld(texture(tD,u).r)-z)/(z*.02+.02))+1e-3;s+=texture(tA,u).r*k;w+=k;}c.rgb*=s/w;}}
#endif
  O=c;gl_FragDepth=d;}`,{u:{tC:S(),tD:S(),tA:S()},def:{AO:8},depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth});
    this.pMix=pass(`uniform sampler2D tL,tD,tM;uniform vec2 uLo;float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(texelFetch(tM,p,0).a<.5){O=vec4(0);return;}float z=ld(texelFetch(tD,p,0).r);vec2 q=vUv*uLo-.5,f=fract(q),b=floor(q);vec4 s=vec4(0);float w=0.;
  for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),u=(b+o+.5)/uLo;float zi=ld(texture(tD,u).r),k=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)+.01;k/=.02+abs(zi-z)/z;s+=textureLod(tL,u,0.)*k;w+=k;}vec4 r=s/w;if(z>uNF.y*.35){/* gökte bulutu 9 örnekle yumuşat: kare kare görünmesin */vec4 t=vec4(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)t+=textureLod(tL,vUv+vec2(x,y)*.85/uLo,0.)*(x==0?2.:1.)*(y==0?2.:1.);r=t/16.;}O=r;}`,
      {u:{tL:S(),tD:S(),tM:S(),uLo:S(new T.Vector2())},transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
    this.pDown=pass(`uniform sampler2D tC;uniform vec2 uPx;uniform float uTh;vec3 g(vec2 o){return min(texture(tC,vUv+o*uPx).rgb,vec3(400.));}
void main(){vec3 c=g(vec2(0))*.25+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,2))+g(vec2(0,-2)))*.0625;if(uTh>0.){c*=uDim;float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh*.6,uTh*2.2,l);c/=1.+l*.012;}O=vec4(c,1);}`,{u:{tC:S(),uPx:S(new T.Vector2()),uTh:S(0)}});
    this.pUp=pass(`uniform sampler2D tC;uniform vec2 uPx;uniform float uK;void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(tC,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.);O=vec4(c/16.*uK,1);}`,{u:{tC:S(),uPx:S(new T.Vector2()),uK:S(1)},transparent:true,blending:T.AdditiveBlending});
    /* yerel pozlama: ekranın 64x32'lik parlaklık haritası; gölgede kalan şehir açılır, gök patlamaz */
    this.pLm=pass(`uniform sampler2D tC;uniform float uK;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=log2(dot(min(texture(tC,vUv+(vec2(x,y)-1.5)*vec2(1./256.,1./128.)).rgb,vec3(120.)),vec3(.3,.59,.11))+1e-4);O=vec4(s/16.,0,0,uK);}`,{u:{tC:S(),uK:S(1)},transparent:true,blending:T.NormalBlending});this.Lm=rt(64,32,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    this.pStr=pass(`uniform sampler2D tC;uniform float uPx;void main(){vec3 c=vec3(0);float w=0.;for(int i=-4;i<5;i++){float k=exp(-float(i*i)*.09);c+=texture(tC,vUv+vec2(float(i)*uPx,0)).rgb*k;w+=k;}O=vec4(c/w,1);}`,{u:{tC:S(),uPx:S(0)}});
    this.pRay=pass(`uniform sampler2D tD,tL;uniform vec2 uSP;uniform float uK,uAsp;void main(){vec2 d=(uSP-vUv)/30.;float s=0.,k=1.;vec2 u=vUv+d*ign0(gl_FragCoord.xy);for(int i=0;i<30;i++){vec2 e=(u-uSP)*vec2(uAsp,1.);float v=step(1.,texture(tD,u).r)*(1.-texture(tL,u).a);s+=v*k*exp(-dot(e,e)*7.);k*=.958;u+=d;}O=vec4(s/16.*uK);}`,{u:{tD:S(),tL:S(),uSP:S(new T.Vector2()),uK:S(0),uAsp:S(1)}});
    /* zamansal birleştirme: her kare yarım piksel kaydırılıp öncekilerle harmanlanır. Geçmiş, komşu renklerin dağılımına kırpılır: iz bırakmaz */
    this.pTA=pass(`uniform sampler2D tC,tH,tD,tM;uniform mat4 uRe,uInv,uRR;uniform vec2 uJ;uniform float uK;
vec3 tn(vec3 c){c=min(c*uDim,vec3(400.));return c/(1.+max(c.r,max(c.g,c.b)));}vec3 tu(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),2e-3)/uDim;}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r*.5-c.b*.5,dot(c,vec3(-.25,.5,-.25)));}vec3 cy(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=ivec2(uRes)-1;vec3 m1=vec3(0),m2=vec3(0),cc=vec3(0),mn=vec3(9.),xx=vec3(-9.);float dn=2.,ws=0.;vec3 cr=vec3(0);ivec2 bo=ivec2(0);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),mx);vec3 c=yc(tn(texelFetch(tC,q,0).rgb));if(any(isnan(c)))c=vec3(0);m1+=c;m2+=c*c;mn=min(mn,c);xx=max(xx,c);float d=texelFetch(tD,q,0).r;if(d<dn){dn=d;bo=ivec2(x,y);}vec2 o=vec2(x,y)-uJ;float w=exp(-dot(o,o)*2.1);cr+=c*w;ws+=w;}
  cc=cr/ws;m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.));vec2 u=vUv;bool oz=texelFetch(tM,p,0).a<.5;vec2 h=u;
  if(!oz){/* matrisler kameraya göre: büyük dünya sayıları yuvarlanıp kenarı tırtıklamasın */vec4 nd=vec4(vec3(u+vec2(bo)/uRes,min(dn,.999999))*2.-1.,1.),k=uRR*nd,q=uInv*nd;vec3 r=q.xyz/q.w;if(uCam.y>.2&&uCam.y+r.y<0.)k=uRe*vec4(r*(-uCam.y/r.y),1.);h=k.xy/k.w*.5+.5-vec2(bo)/uRes;if(k.w<=0.)h=vec2(-1);}
  if(uK<=0.||any(lessThan(h,vec2(0)))||any(greaterThan(h,vec2(1)))){O=vec4(tu(max(cy(cc),0.)),1);return;}
  /* geçmişi keskin süzgeçle oku */
  vec2 S=uRes,P=h*S,c0=floor(P-.5)+.5,f=P-c0,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,e=1./S,t0=(c0-1.)*e,t3=(c0+2.)*e,t12=(c0+w2/w12)*e;
  vec3 A=tn(texture(tH,vec2(t12.x,t0.y)).rgb),B=tn(texture(tH,vec2(t0.x,t12.y)).rgb),C=tn(texture(tH,t12).rgb),D=tn(texture(tH,vec2(t3.x,t12.y)).rgb),E=tn(texture(tH,vec2(t12.x,t3.y)).rgb);float a=w12.x*w0.y,b=w0.x*w12.y,m=w12.x*w12.y,d=w3.x*w12.y,g=w12.x*w3.y;vec3 H=yc(max((A*a+B*b+C*m+D*d+E*g)/(a+b+m+d+g),0.));
  float v=length((h-u)*S);/* hareket büyüdükçe geçmişe daha az güven */float gm=mix(1.35,.95,sat(v/12.));vec3 lo=max(mn,m1-sg*gm),hi=min(xx,m1+sg*gm),ct=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,dl=H-ct,ad=abs(dl/ex);float ma=max(ad.x,max(ad.y,ad.z));if(ma>1.)H=ct+dl/ma;
  float k=mix(uK,.80,sat(v/40.));if(oz)k=min(k,.80);vec2 fr=abs(fract(P)-.5);O=vec4(tu(clamp(cy(mix(cc,H,k)),0.,.998)),1);if(any(isnan(O)))O=vec4(0,0,0,1);}`,{u:{tC:S(),tH:S(),tD:S(),tM:S(),uRe:S(new T.Matrix4()),uInv:S(new T.Matrix4()),uRR:S(new T.Matrix4()),uJ:S(new T.Vector2()),uK:S(0)}});
    this.pEnd=pass(`uniform sampler2D tC,tB,tS,tR,tD,tM,tL,tLm;uniform mat4 uRe;uniform vec2 uSP;uniform vec4 uP,uP2;uniform vec3 uRay;uniform float uIc,uGr,uExp,uMB,uRain,uAsp,uHot;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return sat(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b));}
vec3 tn1(vec3 c){c=min(max(c,0.),vec3(400.));return sqrt(c/(1.+max(c.r,max(c.g,c.b))));}
vec3 ghost(vec2 u,float s,float r,vec3 c){vec2 g=(vUv-.5)*vec2(uAsp,1.)+(u-.5)*vec2(uAsp,1.)*s;float d=length(g*vec2(.62,1.));return c*smoothstep(r,r*.82,d)*(.35+.65*smoothstep(r*.55,r,d));}
void main(){vec2 u=vUv;
  if(uRain>0.&&texture(tM,vUv).a>.5){for(int k=0;k<2;k++){float s=k==0?9.:19.;vec2 g=vec2(u.x*uAsp,u.y)*s;g.y+=uTime*(k==0?.25:.5);ivec2 i=ivec2(floor(g))+90;float h=hash2(i,k+3),t=fract(uTime*.35*(.5+h)+h*7.);vec2 c=vec2(.5)+(vec2(h,fract(h*17.))-.5)*.6,p=fract(g)-c;float r=(.09+.16*fract(h*31.))*(1.-t);float l=length(p*vec2(1.,.75));if(h>.72&&l<r)u+=p*(1.-l/r)*-.12*uRain;}}
  vec2 c=u-.5;float r2=dot(c,c);vec3 col;vec2 px=1./uRes;
  float mk=texture(tM,u).a;vec2 mv=vec2(0);
  if(uMB>0.&&mk>.5){float d=texture(tD,u).r;vec4 q=uRe*vec4(vec3(u,min(d,.99999))*2.-1.,1.);vec2 o=q.xy/q.w*.5+.5;mv=(u-o)*uMB;float l=length(mv);mv*=min(1.,.045/max(l,1e-5));}
#if MB>0
  if(dot(mv,mv)>1e-7){vec3 s=vec3(0);float w=0.,j=ign0(gl_FragCoord.xy)-.5;for(int i=0;i<MB;i++){vec2 v=u+mv*((float(i)+j+.5)/float(MB)-.5);float m=step(.5,texture(tM,v).a)+.001;s+=min(textureLod(tC,v,0.).rgb,vec3(60.))*m;w+=m;}col=s/w;}else
#endif
#if TA>0
  {/* uyarlanır keskinlik, algısal uzayda: kenar yumuşaklığı bozulmaz */
    #define TN(o) (tn1(texture(tC,u+px*o).rgb*uExp))
    vec3 a=tn1(texture(tC,u).rgb*uExp),A=TN(vec2(0,-1)),B=TN(vec2(-1,0)),C=TN(vec2(1,0)),D=TN(vec2(0,1)),n=min(a,min(min(A,B),min(C,D))),x=max(a,max(max(A,B),max(C,D)));vec3 am=sqrt(sat(min(n,1.-x)/max(x,1e-3)));float w=-min(am.r,min(am.g,am.b))*.155;a=clamp((a+(A+B+C+D)*w)/(1.+4.*w),0.,.996);a*=a;col=a/max(1.-max(a.r,max(a.g,a.b)),4e-3)/uExp;}
#else
  {vec3 a=texture(tC,u).rgb;
    /* FXAA */
    vec3 L=vec3(.3,.59,.11);float k=uExp;
#define LM(v) (dot(min(v,vec3(30.)),L)*k/(1.+dot(min(v,vec3(30.)),L)*k))
    vec3 A=texture(tC,u+px*vec2(-1,-1)).rgb,B=texture(tC,u+px*vec2(1,-1)).rgb,C=texture(tC,u+px*vec2(-1,1)).rgb,D=texture(tC,u+px*vec2(1,1)).rgb;float la=LM(A),lb=LM(B),lc=LM(C),ld=LM(D),lm=LM(a),mn=min(lm,min(min(la,lb),min(lc,ld))),mxx=max(lm,max(max(la,lb),max(lc,ld)));
    if(mxx-mn>.04){vec2 dr=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float rd=max((la+lb+lc+ld)*.03125,.0078);dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+rd),-8.,8.)*px;vec3 e=.5*(min(texture(tC,u+dr*-.1667).rgb,vec3(60.))+min(texture(tC,u+dr*.1667).rgb,vec3(60.))),f=e*.5+.25*(min(texture(tC,u-dr*.5).rgb,vec3(60.))+min(texture(tC,u+dr*.5).rgb,vec3(60.)));float lf=LM(f);a=lf<mn||lf>mxx?e:f;}
    /* keskinlik: komşuların aralığından taşmadan */
    vec3 av=(A+B+C+D)*.25;a=clamp(a+(a-av)*.55,min(a,min(min(A,B),min(C,D))),max(a,max(max(A,B),max(C,D))));col=a;}
#endif
  col*=uDim;
  float ca=r2*.006;vec3 bl=vec3(texture(tB,u+c*ca).r,texture(tB,u).g,texture(tB,u-c*ca).b);col=mix(col,bl,.045)+bl*.05;
  col+=texture(tS,u).rgb*vec3(.35,.62,1.25)*.075;
  col+=uRay*texture(tR,u).r;
  if(uHot>0.){vec3 s=uRay*uHot;vec3 g=ghost(uSP,.45,.055,vec3(.5,.9,.6))+ghost(uSP,.9,.10,vec3(.35,.5,1.))+ghost(uSP,-.35,.03,vec3(1.,.6,.3))+ghost(uSP,1.5,.17,vec3(.4,.3,.7))*.6;vec2 e=(vUv-uSP)*vec2(uAsp,1.);g+=vec3(.4,.7,1.4)*exp(-abs(e.y)*150.)*exp(-abs(e.x)*1.7)*1.3;col+=s*g*.05;}
  {vec2 e=vec2(.75/64.,.75/32.);float l=(textureLod(tLm,u+e,1.).r+textureLod(tLm,u-e,1.).r+textureLod(tLm,u+vec2(e.x,-e.y),1.).r+textureLod(tLm,u+vec2(-e.x,e.y),1.).r)*.25,m=textureLod(tLm,vec2(.5),6.).r;/* kokpitte kapalı: koyu çerçevenin çevresindeki gök hale gibi parlamasın */col*=exp2(clamp((m-l)*.36,-.26,.95)*uIc);}
  col*=uExp;
  float vg=1.-r2*(.55+uP.z*1.6);col*=vg;
  col=aces(col*1.55);
  col=pow(col,vec3(1./2.2));{/* renk: gün batımında ışıklar amber, gölgeler mora çalar; gündüz hafif sıcak ve canlı */float l=dot(col,vec3(.3,.59,.11)),g=uP2.x;{/* gerçek kamera gibi: çok doygun renkler kısılır, mavi gök ve yeşil sakinleşir */float mxc=max(col.r,max(col.g,col.b)),mnc=min(col.r,min(col.g,col.b)),sa=(mxc-mnc)/max(mxc,.02);col=mix(vec3(l),col,(.98-.26*smoothstep(.35,.95,sa)*(1.-.45*g))*(1.-uP.z*.9));}vec3 hi=mix(vec3(1.025,1.,.965),vec3(1.10,1.00,.86),g),lo=mix(vec3(1.),vec3(1.03,.97,1.06),g);col=max(col,0.)*mix(lo,hi,smoothstep(.10,.75,l));}
  col=mix(col,col*col*(3.-2.*col),.30);
  if(uP.w>0.){float g=dot(col,vec3(.34,.54,.12));vec3 q=mix(vec3(g)*vec3(1.02,1.,.97),col,.10+.35*smoothstep(.25,.6,col.r-col.b));q=mix(q,q*q*(3.-2.*q),.5)*(.92-1.05*r2);col=mix(col,q,uP.w);}
  col=mix(col,vec3(.75,.04,.02),uP.y*smoothstep(.08,.5,r2)*.85);
  col=mix(col,vec3(.03,.035,.05),smoothstep(.06,.34,r2)*uP.z*.9);
  col+=(ign(gl_FragCoord.xy+fract(uTime)*61.)-.5)*uGr;O=vec4(col*(1.-uP.x),1.);}`,{u:{tC:S(),tB:S(),tS:S(),tR:S(),tD:S(),tM:S(),tL:S(),tLm:S(),uIc:S(1),uRe:S(new T.Matrix4()),uSP:S(new T.Vector2()),uP:S(new T.Vector4()),uP2:S(new T.Vector4()),uRay:S(new T.Vector3()),uExp:S(1),uMB:S(0),uGr:S(.018),uRain:S(0),uAsp:S(1),uHot:S(0)},def:{MB:8,TA:0}});
    /* ekrana büyütme: Catmull-Rom süzgeci ve uyarlanır keskinlik; düşük çözünürlükte bile kenarlar net kalır */
    this.pUst=pass(`uniform sampler2D tC;uniform vec2 uS;void main(){vec2 p=vUv*uS,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,e=1./uS,t0=(c-1.)*e,t3=(c+2.)*e,t12=(c+w2/w12)*e;
  vec3 A=texture(tC,vec2(t12.x,t0.y)).rgb,B=texture(tC,vec2(t0.x,t12.y)).rgb,C=texture(tC,t12).rgb,D=texture(tC,vec2(t3.x,t12.y)).rgb,E=texture(tC,vec2(t12.x,t3.y)).rgb;float a=w12.x*w0.y,b=w0.x*w12.y,m=w12.x*w12.y,d=w3.x*w12.y,g=w12.x*w3.y;vec3 r=(A*a+B*b+C*m+D*d+E*g)/(a+b+m+d+g);
  vec3 av=(A+B+D+E)*.25,mn=min(C,min(min(A,B),min(D,E))),mx=max(C,max(max(A,B),max(D,E)));vec3 k=min(mn,1.-mx)/max(mx,.02);float s=sqrt(clamp(min(k.r,min(k.g,k.b)),0.,1.));r+=(r-av)*(.18+.45*s);r=clamp(r,mn-.02,mx+.02);r+=(ign(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.016;O=vec4(r,1.);}`,{u:{tC:S(),uS:S(new T.Vector2())}});
    this.lc=[new T.OrthographicCamera(-1,1,1,-1,0,1),new T.OrthographicCamera(-1,1,1,-1,0,1),new T.OrthographicCamera(-1,1,1,-1,0,1)];this.pv=new T.Matrix4();
    this.level('orta')}
  level(k){const q=this.q=LEVELS[k];this.key=k;requality({SHTAP:q.tap,SSR:q.ssr,DET:q.det});
    const d=(p,o)=>{Object.assign(p.m.userData.def,o);p.m.defines={...p.m.defines,...o};p.m.needsUpdate=true};d(this.pCopy,{AO:q.ao});if(q.ao)d(this.pAO,{AO:q.ao});d(this.pEnd,{MB:q.mb,TA:q.ta});if(this.sky)d(this.sky.pC,{CSTEP:q.cs,CLIT:q.cl,VFOG:q.vf});
    for(const s of this.sm||[])s.dispose();this.sm=(q.mid?[0,1,2]:[0,1]).map(()=>{const t=new T.WebGLRenderTarget(q.sh,q.sh,{depthBuffer:true,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});t.depthTexture=new T.DepthTexture(q.sh,q.sh,T.UnsignedIntType);t.depthTexture.compareFunction=T.LessEqualCompare;t.depthTexture.minFilter=t.depthTexture.magFilter=T.LinearFilter;this.R.setRenderTarget(t);this.R.clear(true,true,false);return t});this.R.setRenderTarget(null);
    U.uSh0.value=this.sm[0].depthTexture;U.uSh1.value=this.sm[1].depthTexture;U.uSh2.value=(this.sm[2]||this.sm[1]).depthTexture;U.uMid.value=0;this.shF=0;this.w=0;this.resize()}
  setSky(s){this.sky=s;this.solid.add(s.dome);const q=this.q;Object.assign(s.pC.m.userData.def,{CSTEP:q.cs,CLIT:q.cl,VFOG:q.vf});s.pC.m.defines={...s.pC.m.defines,...s.pC.m.userData.def};s.pC.m.needsUpdate=true;this.w=0;this.resize()}
  resize(){const W=this.cv.clientWidth||innerWidth,H=this.cv.clientHeight||innerHeight,q=this.q,dpr=devicePixelRatio||1,/* küçük ve sık ekranda (telefon) sınır yoğunluk değil toplam piksel: 1,25 milyon */mx=this.maxDpr||Math.max(1.6,Math.min(2.5,Math.sqrt(1.25e6/(W*H))/q.k));let k=Math.min(dpr,mx)*q.k*this.scale;k=Math.min(k,Math.sqrt((q.k>=1?3.2e6:1.9e6)/(W*H)));const w=Math.max(160,Math.round(W*k)),h=Math.max(90,Math.round(H*k));if(w===this.w&&h===this.h)return;this.w=w;this.h=h;
    {/* tuval ekranın gerçek çözünürlüğünde kalır, sahne daha küçük çizilip büyütülür */const kc=Math.min(devicePixelRatio||1,2.6),kb=Math.min(kc,Math.sqrt(2.1e6/(W*H)));let cw=Math.max(w,Math.round(W*kb)),ch=Math.max(h,Math.round(H*kb));if(cw<w*1.04){cw=w;ch=h}this.R.setSize(cw,ch,false);this.E?.dispose();this.E=cw>w?rt(w,h,{type:T.UnsignedByteType}):null}this.cam.aspect=W/H;this.th=0;for(const t of [this.A,this.B,this.G,this.Ao,...(this.H||[]),...(this.b||[]),...(this.st||[])])t?.dispose();
    this.A=rt(w,h,{depthBuffer:true,samples:q.ms});this.A.depthTexture=new T.DepthTexture(w,h,T.FloatType);this.B=rt(w,h,{depthBuffer:true});this.H=q.ta?[rt(w,h),rt(w,h)]:null;
    this.b=[];for(let i=1,a=w>>1,c=h>>1;i<7&&a>6&&c>6;i++,a>>=1,c>>=1)this.b.push(rt(a,c));const s=this.b[2]||this.b[this.b.length-1];this.st=[rt(s.width,s.height),rt(s.width,s.height)];this.G=rt(w>>2,h>>2);this.Ao=new T.WebGLRenderTarget(w>>1,h>>1,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
    this.sky?.size(Math.round(w*q.c),Math.round(h*q.c));U.uRes.value.set(w,h)}
  /* küre kameranın gördüğü yerde mi (uzak gölge düşürenleri elemek için) */
  sees(x,y,z,r){this.sp.center.set(x,y,z);this.sp.radius=r;return this.fr.intersectsSphere(this.sp)}
  /* gölge: 0 yakın (uçak ve çevresi), 1 uzak (şehir) */
  shadows(focus){const on=U.uSunC.value.y>.002;U.uShOn.value=on?1:0;if(!on)return;const R=this.R,S=U.uSun.value;
    /* ağır iki kademe hiç aynı kareye düşmez: iş karelere eşit dağılır, düzenli takılma olmaz */const hf=this.hafif,P=hf?8:4,F=this.shF,kes=F<4||this.cut;for(let i=0;i<this.sm.length;i++){if(i===1&&!kes&&F%P)continue;if(i===2&&!kes&&F%P!==P/2)continue;const r=i===2?820:i?(hf?2400:3600):this.near||190,c=this.lc[i],n=this.q.sh,f=focus.clone();if(i===1)f.y=60;else if(i===2){const w=this.fw=this.fw||new T.Vector3();w.set(0,0,-1).transformDirection(this.cam.matrixWorld);f.copy(this.cam.position).addScaledVector(w.setY(0).normalize(),560);f.y=60}
      c.up.set(0,1,0);if(Math.abs(S.y)>.98)c.up.set(1,0,0);c.position.copy(f).addScaledVector(S,i?9000:2500);c.lookAt(f);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
      /* harita ızgarasına oturt: gölge kenarı uçarken titremesin */
      const e=c.matrixWorld.elements,t=2*r/n,X=f.x*e[0]+f.y*e[1]+f.z*e[2],Y=f.x*e[4]+f.y*e[5]+f.z*e[6],ox=X-Math.round(X/t)*t,oy=Y-Math.round(Y/t)*t;
      c.left=-r-ox;c.right=r-ox;c.bottom=-r-oy;c.top=r-oy;c.near=i?500:200;c.far=i?18000:5000;c.updateProjectionMatrix();
      const m=(i===2?U.uShM2:i?U.uShM1:U.uShM0).value;m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      this.onShadow?.(i,f,r);c.layers.set(i?2:1);if(i===2){c.layers.enable(3);U.uMid.value=1}R.setRenderTarget(this.sm[i]);R.clear(true,true,false);R.render(this.oda?this.oda.sh:this.shA,c);if(this.oda)break}
    this.shF++}
  render(dt,focus){const R=this.R,c=this.cam,q=this.q,sky=this.sky;c.updateProjectionMatrix();c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();U.uCam.value.setFromMatrixPosition(c.matrixWorld);U.uNF.value.set(c.near,c.far);R.info.reset();
    /* piksel altı kaydırma (Halton 2,3) */
    const ta=q.ta,pe=c.projectionMatrix.elements;let jx=0,jy=0;(this.p0=this.p0||new T.Matrix4()).copy(c.projectionMatrix);(this.vp=this.vp||new T.Matrix4()).multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);if(ta){const hl=(i,b)=>{let f=1,r=0;while(i){f/=b;r+=f*(i%b);i=i/b|0}return r},n=this.ji=((this.ji||0)%16)+1;jx=hl(n,2)-.5;jy=hl(n,3)-.5;pe[8]-=2*jx/this.w;pe[9]-=2*jy/this.h;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();U.uFr.value=n}else U.uFr.value=0;
    sky.tick(dt,c);const od=this.oda;U.uOda.value=od?1:0;if(od)od.isik();this.fr.setFromProjectionMatrix(this.fm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));this.shadows(focus);
    R.setRenderTarget(this.A);R.setClearColor(0,1);R.clear(true,true,false);R.render(od?od.s:this.solid,c);
    const A=this.A.texture,D=this.A.depthTexture;let u=this.pAO.u;if(q.ao){u.tM.value=A;u.tD.value=D;u.uInv.value.copy(sky.inv);u.uFull.value.set(this.w,this.h);run(R,this.pAO,this.Ao)}u=this.pCopy.u;u.tC.value=A;u.tD.value=D;u.tA.value=this.Ao.texture;R.setRenderTarget(this.B);R.clear(true,true,false);R.render(this.pCopy.s,c);
    let L=null;if(!od){this.onWater?.(A,D);R.render(this.water,c);
    L=sky.drawClouds(c,D,A);u=this.pMix.u;u.tL.value=L;u.tD.value=D;u.tM.value=A;u.uLo.value.set(L.image.width,L.image.height);run(R,this.pMix,this.B)}
    this.onFx?.(D);R.setRenderTarget(this.B);R.render(this.fx,c);
    let Bt=this.B.texture;if(ta){const[h0,h1]=this.H,t=this.pTA.u;t.tC.value=Bt;t.tH.value=h0.texture;t.tD.value=D;t.tM.value=A;{const M=this.tm=this.tm||new T.Matrix4(),v=c.matrixWorldInverse,cx=U.uCam.value;M.copy(v);M.elements[12]=M.elements[13]=M.elements[14]=0;t.uInv.value.copy(this.p0).multiply(M).invert();t.uRe.value.copy(this.pv).multiply(M.makeTranslation(cx.x,cx.y,cx.z));t.uRR.value.copy(t.uRe.value).multiply(t.uInv.value);if(this.vpS&&this.vpS.equals(this.vp)&&this.pv.equals(this.vp))t.uRR.value.identity();(this.vpS=this.vpS||new T.Matrix4()).copy(this.vp)}t.uJ.value.set(jx,jy);t.uK.value=this.th&&!this.cut&&(this.od0===!!od)?.92:0;run(R,this.pTA,h1);this.H=[h1,h0];this.th=1;this.od0=!!od;Bt=h1.texture;c.projectionMatrix.copy(this.p0);c.projectionMatrixInverse.copy(this.p0).invert()}
    this.pLm.u.tC.value=Bt;this.pLm.u.uK.value=this.cut||!this.lm1?1:clamp(dt*5,.02,1);this.lm1=1;run(R,this.pLm,this.Lm);
    /* bloom zinciri */
    const b=this.b,dn=this.pDown,ex=od?1.45:sky.exp*(this.expK||1);dn.u.uTh.value=.9/ex;let src=Bt,sw=this.w,sh=this.h;for(const t of b){dn.u.tC.value=src;dn.u.uPx.value.set(1/sw,1/sh);run(R,dn,t);dn.u.uTh.value=0;src=t.texture;sw=t.width;sh=t.height}
    const st=this.st,s=this.pStr;if(this.ek!==false){s.u.tC.value=(b[2]||b[b.length-1]).texture;const w0=1/st[0].width;s.u.uPx.value=w0;run(R,s,st[0]);s.u.tC.value=st[0].texture;s.u.uPx.value=w0*4;run(R,s,st[1]);s.u.tC.value=st[1].texture;s.u.uPx.value=w0*12;run(R,s,st[0]);}
    for(let i=b.length-1;i>0;i--){this.pUp.u.tC.value=b[i].texture;this.pUp.u.uPx.value.set(1/b[i].width,1/b[i].height);this.pUp.u.uK.value=.85;run(R,this.pUp,b[i-1])}
    /* ışık huzmeleri */
    const sp=U.uSun.value.clone().multiplyScalar(5e4).add(U.uCam.value).project(c),front=U.uSun.value.dot(new T.Vector3(0,0,-1).transformDirection(c.matrixWorld))>0,vis=front&&!od?clamp(1.6-Math.max(Math.abs(sp.x),Math.abs(sp.y))):0;const e=this.pEnd.u;e.uSP.value.set(sp.x*.5+.5,sp.y*.5+.5);
    const p=this.pRay;p.u.tD.value=D;p.u.tL.value=L;p.u.uSP.value.copy(e.uSP.value);p.u.uK.value=vis;p.u.uAsp.value=c.aspect;if(this.ek!==false&&!od)run(R,p,this.G);
    e.uIc.value=this.ic?0:1;e.uRay.value.copy(U.uSunC.value).multiplyScalar(od?0:.16);e.tC.value=Bt;e.tB.value=b[0].texture;e.tS.value=st[0].texture;e.tR.value=this.G.texture;e.tD.value=D;e.tM.value=A;e.tLm.value=this.Lm.texture;e.uExp.value=ex;e.uAsp.value=c.aspect;
    {const y=U.uSun.value.y;e.uP2.value.x=clamp((.34-y)/.26)*clamp((y+.10)/.10)}e.uHot.value=vis*(this.sunVis??1);e.uP.value.set(this.fade,this.hurt,this.gee,this.gri||0);e.uRain.value=this.lensRain||0;
    e.uRe.value.multiplyMatrices(this.pv,this.vi=(this.vi||new T.Matrix4()).copy(this.vp).invert());e.uMB.value=dt>0&&!this.cut?clamp(.012/dt,.2,1):0;this.cut=0;e.uGr.value=this.E?0:.018;run(R,this.pEnd,this.E||null);if(this.E){this.pUst.u.tC.value=this.E.texture;this.pUst.u.uS.value.set(this.w,this.h);run(R,this.pUst,null)}this.pv.copy(this.vp)}
}
