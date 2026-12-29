// Deniz: JONSWAP dalga spektrumundan seçilen dalgalar ekran kartında toplanır; ekran uzayı yansıma, sığlık rengi, köpük, gemi izi.
import * as T from './lib/three.module.min.js';
import {U,mat,pass,run,rt} from './glsl.js';
import {rng} from './map.js';
const NW=40;
/* JONSWAP: rüzgâr hızı u (m/s), rüzgâr alma mesafesi f (m) */
function spectrum(L,lo,hi,u,seed,hs,dir=.6){const R=rng(seed),g=9.81,F=40000,wp=22*(g*g/(u*F))**(1/3),al=.076*(u*u/(F*g))**.22,W=[];let e=0;
  while(W.length<NW){const a=dir+(R()+R()+R()-1.5)*2.1,m=lo+(hi-lo)*R()**1.6,nx=Math.round(Math.cos(a)*m),nz=Math.round(Math.sin(a)*m),n=Math.hypot(nx,nz);if(n<lo*.8)continue;const k=2*Math.PI*n/L,w=Math.sqrt(g*k),s=w<wp?.07:.09,r=Math.exp(-((w-wp)**2)/(2*s*s*wp*wp)),S=al*g*g/w**5*Math.exp(-1.25*(wp/w)**4)*3.3**r,d=Math.max(.05,Math.cos(a-dir))**2,A=Math.sqrt(2*S*d*(g/(2*w))*(2*Math.PI/L));W.push(new T.Vector4(nx,nz,A,w));e+=A*A/2}
  const q=hs/(4*Math.sqrt(e));for(const w of W)w.z*=q;return W}
/* çırpıntı: dalga boyları logaritmik dağılır, her boy eğime eşit katkı verir (Cox-Munk); sr toplam eğim */
function cirpinti(L,lo,hi,sr,seed,dir=.6,yay=2.6){const R=rng(seed),W=[];while(W.length<NW){const a=dir+(R()+R()+R()-1.5)*yay,m=lo*(hi/lo)**((W.length+R())/NW),nx=Math.round(Math.cos(a)*m),nz=Math.round(Math.sin(a)*m),n=Math.hypot(nx,nz);if(n<lo*.7)continue;const k=2*Math.PI*n/L;W.push(new T.Vector4(nx,nz,sr*Math.sqrt(2/NW)/k*(.7+.6*R()),Math.sqrt(9.81*k+7.4e-5*k*k*k)))}return W}
export class Water{
  constructor(g){this.g=g;const R=g.R;this.L=[340,43];
    const wv={uW0:{value:spectrum(340,3,24,9,5,.62)},uW1:{value:cirpinti(43,3,30,.085,9,.6,2.2)},uW2:{value:cirpinti(7.3,2,34,.115,13,.9)}};
    const o={wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:8};this.tD=rt(128,128,o);this.tN=rt(256,256,o);this.tR=rt(256,256,o);
    const SUM=`uniform vec4 uW0[${NW}],uW1[${NW}];`;
    /* çırpıntı: 7 m'lik kare; eğim, yükseklik ve tepe sıkışması */
    this.pR=pass(`uniform vec4 uW2[${NW}];void main(){vec4 n=vec4(0);for(int i=0;i<${NW};i++){vec4 w=uW2[i];float a=6.2831853*dot(w.xy,vUv)-w.w*uTime+float(i)*3.1,k=6.2831853/7.3*length(w.xy);n.xy+=w.xy*(6.2831853/7.3)*w.z*cos(a);n.z+=w.z*sin(a);n.w+=k*w.z*sin(a);}O=n;}`,{u:wv});
    this.pD=pass(SUM+`void main(){vec3 d=vec3(0);float J=0.;for(int i=0;i<${NW};i++){vec4 w=uW0[i];float a=6.2831853*dot(w.xy,vUv)-w.w*uTime+float(i)*2.4;float c=cos(a),s=sin(a);vec2 k=normalize(w.xy);d.y+=w.z*s;d.xz+=k*w.z*c*.9;J+=length(w.xy)*6.2831853/340.*w.z*s;}O=vec4(d,J);}`,{u:wv});
    this.pN=pass(SUM+`void main(){vec4 n=vec4(0);for(int i=0;i<${NW};i++){vec4 w=uW0[i];n.xy+=w.xy*(6.2831853/340.)*w.z*cos(6.2831853*dot(w.xy,vUv)-w.w*uTime+float(i)*2.4);w=uW1[i];n.zw+=w.xy*(6.2831853/43.)*w.z*cos(6.2831853*dot(w.xy,vUv)-w.w*uTime+float(i)*1.7);}O=n;}`,{u:wv});
    this.u={tC:{value:null},tDp:{value:null},tW:{value:this.tD.texture},tN:{value:this.tN.texture},tR:{value:this.tR.texture},uAmp:{value:1},uVP:{value:new T.Matrix4()},uFwd:{value:new T.Vector3()},uShip:{value:Array.from({length:14},()=>new T.Vector4(0,0,0,0))},uGround:U.uGround,uHeight:U.uHeight,uSat:U.uSat,uShore:U.uShore,uRainy:{value:0}};
    this.m=mat(`uniform sampler2D tW,tR;uniform float uAmp;out vec3 vP;out vec2 vG;void main(){float r=position.x;vec2 d=vec2(cos(position.z),sin(position.z));vec2 p=uCam.xz+d*r;vG=p;vec4 w=textureLod(tW,p/340.,0.)*smoothstep(2600.,500.,r)*uAmp;{float kn=smoothstep(90.,15.,r)*uAmp;if(kn>0.){vec4 q=textureLod(tR,p/7.3,0.),q3=textureLod(tR,mat2(.309,-.951,.951,.309)*p/17.9-uTime*vec2(.012,.02),0.);w.y+=(q.z+q3.z*2.4)*kn*.8;}}w*=mix(.35,1.,smoothstep(0.,-1.,0.)+smoothstep(6000.,14000.,abs(p.y+4000.)));vP=vec3(p.x+w.x,w.y-.25*smoothstep(3000.,9000.,r),p.y+w.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
`in vec3 vP;in vec2 vG;uniform sampler2D tC,tDp,tW,tN,tR;uniform float uAmp,uRainy;uniform mat4 uVP;uniform vec3 uFwd;uniform vec4 uShip[14];
float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){vec3 P=vP,V=uCam-P;float ds=length(V);V/=ds;vec2 p=vG,sc=gl_FragCoord.xy/uRes;vec4 G=grd(p);float sd=shr(p);vec4 big=texture(uNoise,(p+uTime*vec2(1.7,.8))/1700.),mid=texture(uNoise,(p-uTime*vec2(1.1,-.6))/260.);
  float open=mix(.50,1.,smoothstep(20.,240.,sd))*(.62+.62*big.r)*uAmp;vec4 n=texture(tN,p/340.),n2=texture(tN,p/43.);float cl0=smoothstep(-17500.,-15500.,p.y)*(1.-smoothstep(4700.,7800.,p.y));
  /* çırpıntı üç ayrı açı ve ölçekte üst üste: karo tekrarı görünmez. Uzakta mip ortalar, kaybolan eğim pürüzlülüğe eklenir */
  mat2 r1=mat2(.819,.574,-.574,.819),r2=mat2(.309,-.951,.951,.309);vec4 a1=texture(tR,p/7.3+n2.zw*.10),a2=texture(tR,r1*p/3.1+uTime*vec2(.05,.03)),a3=texture(tR,r2*p/17.9-uTime*vec2(.012,.02));
  float puf=.45+.95*smoothstep(.30,.70,mid.r*.6+big.a*.4);/* rüzgâr yamaları: kimi yer ayna, kimi yer pürüzlü */
  vec2 kc=(a1.xy*.80+(a2.xy*r1)*.55*smoothstep(160.,30.,ds)+(a3.xy*r2)*.75)*puf;
  vec2 s=(n.xy*mix(1.,.55,cl0)+n2.zw*.95*mix(.30,1.,smoothstep(4500.,300.,ds))+kc*mix(.25,1.,smoothstep(1500.,120.,ds)))*open;
  float kay=smoothstep(60.,1300.,ds);
  float foam=0.;vec2 ws=vec2(0);
  for(int i=0;i<14;i++){vec4 S=uShip[i];if(S.w==0.)continue;vec2 q=p-S.xy;float ln=abs(S.w);if(dot(q,q)>ln*ln*140.)continue;vec2 f=vec2(cos(S.z),sin(S.z));float a=-dot(q,f),b=dot(q,vec2(-f.y,f.x));float bk=a+ln*.5;if(bk<0.)continue;float age=bk/(ln*5.5);if(age>1.)continue;float wd=ln*.09+bk*.05;foam+=smoothstep(wd,wd*.3,abs(b))*(1.-age)*(1.-age)*(.35+.8*mid.g)*.42;float ar=abs(abs(b)-ln*.08-bk*.30);foam+=smoothstep(ln*.05+bk*.03,0.,ar)*exp(-age*4.)*.35*mid.g;ws+=vec2(-f.y,f.x)*sign(b)*sin(ar*.55)*exp(-ar*.12)*exp(-age*3.)*.22;}
  s+=ws;if(uRainy>0.&&ds<160.){vec2 g=p*1.6;ivec2 i=ivec2(floor(g));float h=hash2(i+30000,2),t=fract(uTime*1.3+h*5.);vec2 q=fract(g)-.5;float r=length(q);s+=q/max(r,.05)*sin((r-t*.5)*50.)*smoothstep(.12,0.,abs(r-t*.5))*(1.-t)*.7*uRainy*smoothstep(160.,60.,ds);}
  vec3 N=normalize(vec3(-s.x,1.,-s.y));if(dot(N,V)<.02)N=normalize(N+V*(.03-dot(N,V)));float nv=max(dot(N,V),.02);float va=smoothstep(60.,4000.,ds);float R=mix(mix(.045,.13,kay),.22,va)+uWet*.03;
  float F=.02+.98*pow(1.-nv,5.)/(1.+R*3.2);F=min(F,.86);
  vec3 r=reflect(-V,N);r.y=abs(r.y)+.004;r=normalize(r);vec3 ref=skyL(r,1.+R*7.);{float t=(uCloud.y+400.-P.y)/max(r.y,.04);float cv=cloudCov(P.xz+r.xz*t);vec3 cc=uSunC*.23+skyL(vec3(.01,1,0),4.)*.75;ref=mix(ref,mix(cc,cc*.35,cv),cv*cv*.72*smoothstep(.02,.22,r.y));}
#if SSR>0
  /* yansıma: büyüyen adımlarla ilerle, yüzeyin arkasına geçince ikiye bölerek kesin noktayı bul */
  {vec3 rs=reflect(-V,normalize(mix(N,vec3(0,1,0),mix(.74,.965,smoothstep(40.,900.,ds)))));rs.y=abs(rs.y)+.002;float s0=max(ds*.02,1.2),gr=pow(9000./s0,1./float(SSR)),t=s0*mix(.7+.6*ign(gl_FragCoord.xy),1.,smoothstep(60.,400.,ds)),lo=0.;vec4 h0=uVP*vec4(P,1.),dh=uVP*vec4(rs,0.);
  for(int i=0;i<SSR;i++){vec4 h=h0+dh*t;if(h.w<=0.)break;vec2 u=h.xy/h.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float dz=h.w-ld(texture(tDp,u).r);
    if(dz>0.){float a=lo,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;h=h0+dh*m;dz=h.w-ld(texture(tDp,h.xy/h.w*.5+.5).r);if(dz>0.)b=m;else a=m;}
      h=h0+dh*b;u=h.xy/h.w*.5+.5;dz=h.w-ld(texture(tDp,u).r);if(dz<(b-a)*3.+2.+b*.03){float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*smoothstep(1.,.93,u.y);ref=mix(ref,min(textureLod(tC,u,0.).rgb,vec3(30.)),e*.9);break;}}
    lo=t;t*=gr;}}
#endif
  float sh=shadow(P,vec3(0,1,0))*cloudSh(P);
  /* sığlık: dipten yansıyan turkuaz */
  float dep=max(sd,0.)*.32;vec3 amb=ambient(vec3(0,1,0)),sun=uSunC*max(uSun.y,0.)*sh;vec3 li=(amb+sun*.85);float bos=smoothstep(-20500.,-15000.,p.y)*smoothstep(3500.,1500.,p.y),calm=smoothstep(-17500.,-15500.,p.y)*(1.-.75*smoothstep(4700.,6800.,p.y));
  vec3 deep=mix(vec3(.0052,.0225,.0340),vec3(.0068,.0355,.0410),bos),shl=vec3(.026,.098,.092);vec3 bd=mix(deep,shl,exp(-dep*.16)*mix(.85,.22,calm))*(.85+.4*big.a);
  /* tepeden süzülen ışık: güneşe bakan ince dalga sırtları yeşile çalar */
  float ty=texture(tW,p/340.).y*1.1+(a1.z*4.+a3.z*7.)*puf*.5;bd+=vec3(.010,.052,.042)*sat(ty+.18)*(.35+.9*pow(sat(dot(-V,uSun)*.5+.5),3.))*(.35+.65*pow(sat(1.-V.y),1.5))*smoothstep(900.,60.,ds)*sh;bd*=1.+.55*smoothstep(500.,30.,ds)*clamp(ty,-.6,.8);bd=mix(bd,vec3(dot(bd,vec3(.3,.5,.2)))*vec3(.90,1.02,1.05),uWet*.62);vec3 c=bd*li;
  if(ds<900.&&dep<9.){vec2 u=sc+s*.02*min(1.,dep*.4);float z=ld(texture(tDp,u).r),w=ld(gl_FragCoord.z);if(z>w){float th=(z-w);vec3 b=textureLod(tC,u,0.).rgb;c=mix(c,b,exp(-th*vec3(.42,.19,.17)*(1.+2.6*calm))*smoothstep(900.,500.,ds));}}
  c=mix(c,ref,F);
  vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),nl=max(dot(N,uSun),0.);float a=R*R,k=(R+1.)*(R+1.)/8.;c+=uSunC*PI*nl*sh*min(ggx(nh,a)/((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.),60.)*(.02+.98*pow(1.-max(dot(V,H),0.),5.));
  /* köpük: kıyı, tepe kırılması; ağ ağ dağılan ince iplikler */
  vec4 f1=texture(uNoise,p/5.3+s*.25+uTime*.004),f2=texture(uNoise,p/1.9-s*.2);float ag=smoothstep(.16,.02,abs(f1.r-.5)+abs(f2.a-.5)*.35)*.75+smoothstep(.55,.85,f1.b*.6+f2.g*.5)*.6;ag=mix(.55,ag,smoothstep(260.,40.,ds));
  float j=texture(tW,p/340.).w*open;float kr=smoothstep(.17,.36,j+mid.r*.12-.04+a3.w*.10*puf)*smoothstep(.40,.72,mid.g+n2.z*.3);foam+=kr*1.1;
  float w1=sin(sd*.55-uTime*1.1+mid.r*7.)*.5+.5;foam+=smoothstep(10.,0.,sd)*smoothstep(.40,.95,w1*.6+mid.g*.55)*step(-3.,sd)*mix(1.,.16,calm);
  foam=sat(foam);foam=foam*mix(ag,1.,foam*foam)*(.7+.4*f2.b);c=mix(c,vec3(.70,.74,.75)*(amb+sun),sat(foam)*.88);
  /* suya karışmış hava: köpüğün çevresi açık turkuaz */
  c+=uLamp*vec3(1.,.55,.22)*.004*smoothstep(500.,0.,sd)*G.b*(1.-F);
  O=vec4(air(c,P),1.);}`,{map:1,u:this.u,def:{SSR:14}});
    const A=200,B=130,ps=[],id=[];for(let j=0;j<=B;j++){const r=j===0?0:1.2*Math.pow(62000/1.2,j/B);for(let i=0;i<=A;i++)ps.push(r,0,i/A*Math.PI*2)}for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;id.push(a,a+1,b,a+1,b+1,b)}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(ps,3));ge.setIndex(id);this.me=new T.Mesh(ge,this.m);this.me.frustumCulled=false;g.water.add(this.me);this.m.side=T.DoubleSide;
    g.onWater=(c,d)=>{this.u.tC.value=c;this.u.tDp.value=d;this.u.uVP.value.multiplyMatrices(g.cam.projectionMatrix,g.cam.matrixWorldInverse)}}
  tick(){run(this.g.R,this.pD,this.tD);run(this.g.R,this.pN,this.tN);run(this.g.R,this.pR,this.tR)}
}
