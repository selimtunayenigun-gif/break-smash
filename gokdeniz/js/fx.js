// Parçacık benzetimi, izler, art yakıcı, ışın izlenen buhar, yağmur, mermi izleri, geçitler.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {Build,solidMat} from './build.js';
import {clamp} from './map.js';
const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;return g};
const ia=(g,k,n,s=4)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*s),s).setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a};
const PRE={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide};
const LD='float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}';
export const TY={smoke:0,fire:1,spark:2,spray:3,flash:4,chunk:5,dust:6};
export class Fx{
  constructor(g){this.g=g;const sc=g.fx,tD={value:null};this.tD=tD;g.onFx=D=>{tD.value=D};this.V=new T.Vector3();this.W=new T.Vector3();
    /* ---- parçacıklar: hareket GPU'da hesaplanır ---- */
    const n=this.n=3200,G=quad();this.i=0;this.pg=G;this.a=[0,1,2,3].map(k=>ia(G,'p'+k,n));this.a[0].array.fill(-1e6);G.instanceCount=n;this.w0=1e9;this.w1=-1;
    const m=mat(`in vec4 p0,p1,p2,p3;out vec2 vU;out vec3 vP;flat out vec4 vA,vC;out float vZ;void main(){float t=uTime-p0.w,q=t/max(p1.w,.01);if(q<0.||q>1.){gl_Position=vec4(2,2,2,1);return;}
  int k=int(p2.z+.5);float dr=k==2||k==5?.5:k==3?.9:2.2,g=k==2?-14.:k==5?-9.8:k==3?-9.8:p3.w;vec3 v=p1.xyz,p=p0.xyz+v*(1.-exp(-dr*t))/dr;p.y+=g*t*t*.5;p.xz+=uCloud.w*vec2(6.,3.)*t*(k==0||k==6?1.:0.);
  float s=mix(p2.x,p2.y,1.-pow(1.-q,k==1?3.:2.));vec3 f=normalize(p-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);float a=p2.w*6.28+t*(p2.w-.5)*(k==5?9.:.7);vec2 c=position.xy;
  if(k==2){vec3 d=v*exp(-dr*t)+vec3(0,g*t,0);float l=length(d);d/=max(l,.01);vec3 w=normalize(cross(f,d));p+=w*c.x*s+d*c.y*(s+l*.022);}else{c=mat2(cos(a),sin(a),-sin(a),cos(a))*c;p+=(r*c.x+u*c.y)*s;}
  vU=position.xy;vP=p;vA=vec4(q,p2.zw,s);vC=p3;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vZ=gl_Position.w;}`,
`in vec2 vU;in vec3 vP;flat in vec4 vA,vC;in float vZ;uniform sampler2D tD;${LD}
void main(){float r=dot(vU,vU);if(r>1.)discard;int k=int(vA.y+.5);float q=vA.x,sd=vA.z;float z=ld(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r)-vZ,sf=sat(z/max(vA.w*.6,.2))*smoothstep(1.,6.,vZ);if(z<0.)discard;
  vec4 n=texture(uNoise,vU*.17+sd*7.+q*.05),n2=texture(uNoise,vU*.42+sd*3.);float d=1.-r;vec3 c;float a;vec3 am=ambient(vec3(0,1,0));
  if(k==2){a=0.;c=vC.rgb*(1.-q)*exp(-vU.x*vU.x*3.)*(1.-vU.y*vU.y)*14./uDim;O=vec4(c*sf,0.);return;}
  if(k==4){c=vC.rgb*exp(-r*5.)*(1.-q)*(1.-q)*60./uDim;O=vec4(c*sf*(1.-r),0.);return;}
  if(k==5){if(abs(vU.x)>.5+n.r*.4||abs(vU.y)>.35+n.g*.4)discard;c=vC.rgb*(am+uSunC*.4);O=vec4(air(c,vP),1.);return;}
  float e=smoothstep(.0,.9,d*1.35+(n.r-.5)*1.5+(n2.g-.5)*.7-q*.55);a=e*(k==3?.6:.85)*pow(1.-q,k==3?1.2:.8)*sf*smoothstep(0.,.05,q);
  if(k==3){/* serpinti: ince damla demetleri */vec4 n3=texture(uNoise,vU*1.1+sd*5.+q*.1);a*=1.35*smoothstep(.44,.66,n3.r*.65+n2.a*.35)*smoothstep(1.,.35,r);}
  vec3 N=normalize(vec3(vU,sqrt(d)));float l=.45+.55*sat(dot(normalize((inverse(viewMatrix)*vec4(N,0.)).xyz),uSun)*.5+.5+(n.g-.5)*.4);c=vC.rgb*(am*1.1+uSunC*l*.75*cloudSh(vP));
  if(k==1){float h=sat((1.-q*1.7)*(.45+n.r*1.1)*(.5+d));vec3 em=mix(vec3(.9,.06,.01),vec3(1.,.55,.14),h)*h*h*34./uDim;c=mix(c,em,smoothstep(.02,.35,h));a=max(a,h*e);}
  c=air(c,vP);O=vec4(c*a,a);}`,{u:{tD},...PRE});
    const M=new T.Mesh(G,m);M.frustumCulled=false;M.matrixAutoUpdate=false;M.renderOrder=20;sc.add(M);
    /* ---- şerit izler ---- */
    const RN=this.RN=30,RP=this.RP=44;this.rib=[];const V=RN*RP*2,rg=new T.BufferGeometry(),f=k=>new T.BufferAttribute(new Float32Array(V*k),k).setUsage(T.DynamicDrawUsage);this.rp=f(3);this.rd=f(3);this.ra=f(4);rg.setAttribute('position',this.rp);rg.setAttribute('dir',this.rd);rg.setAttribute('at',this.ra);const id=[];for(let r=0;r<RN;r++)for(let i=0;i<RP-1;i++){const a=(r*RP+i)*2;id.push(a,a+1,a+2,a+2,a+1,a+3)}rg.setIndex(id);
    for(let r=0;r<RN;r++)this.rib.push({free:1,pts:[],w0:.1,w1:.5,life:1.5,c:[1,1,1],glow:0});
    const rm=mat(`in vec3 dir;in vec4 at;out vec3 vP;out vec4 vA;out vec3 vC;out float vZ;uniform vec4 uRC[${RN}];void main(){int k=gl_VertexID/${RP*2};vec3 v=position-uCam;vec3 w=cross(normalize(v),dir);w/=max(length(w),.05);vec3 p=position+w*at.x*at.y;vP=p;vA=at;vC=uRC[k].rgb;vA.w=uRC[k].w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vZ=gl_Position.w;if(at.z<=0.&&at.y<=0.)gl_Position=vec4(2,2,2,1);}`,
`in vec3 vP;in vec4 vA;in vec3 vC;in float vZ;uniform sampler2D tD;${LD}void main(){float z=ld(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r)-vZ;if(z<0.)discard;float e=1.-vA.x*vA.x,n=texture(uNoise,vP.xz*.05+vP.y*.04).r;float a=vA.z*e*(.55+.9*n)*sat(z/1.5)*smoothstep(2.,9.,vZ);vec3 c=vC*(ambient(vec3(0,1,0))*1.1+uSunC*.6*cloudSh(vP));if(vA.w>.5){O=vec4(vC*a*14./uDim,0.);return;}O=vec4(air(c,vP)*a,a);}`,{u:{tD,uRC:{value:this.rib.map(()=>new T.Vector4())}},...PRE});this.rm=rm;
    const R=new T.Mesh(rg,rm);R.frustumCulled=false;R.matrixAutoUpdate=false;R.renderOrder=18;sc.add(R);
    /* ---- mermi izleri ---- */
    const B=quad();this.bg=B;this.bA=ia(B,'b0',420);this.bB=ia(B,'b1',420);this.bC=ia(B,'b2',420);const bm=mat(`in vec4 b0,b1,b2;out vec2 vU;out vec3 vC;out float vZ;void main(){vec3 d=b1.xyz,v=b0.xyz-uCam,w=normalize(cross(v,d));float ds=length(v),r=max(b0.w,ds*1.1/uRes.y);vec3 p=b0.xyz+w*position.x*r+d*position.y*b1.w;vU=position.xy;vC=b2.rgb*b0.w/r;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vZ=gl_Position.w;}`,
`in vec2 vU;in vec3 vC;in float vZ;uniform sampler2D tD;${LD}void main(){if(ld(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r)<vZ)discard;float a=exp(-vU.x*vU.x*4.)*(.5+.5*vU.y)*(1.-smoothstep(.85,1.,vU.y));O=vec4((vC*a+vec3(1)*pow(a,4.)*.6)*22./uDim,0.);}`,{u:{tD},...PRE});const bM=new T.Mesh(B,bm);bM.frustumCulled=false;bM.matrixAutoUpdate=false;bM.renderOrder=22;sc.add(bM);this.bn=0;
    /* ---- art yakıcı: silindir içinde ışın yürütme ---- */
    const jg=new T.InstancedBufferGeometry(),cy=new T.CylinderGeometry(1,1,1,14,1).rotateX(Math.PI/2).translate(0,0,.5);jg.index=cy.index;jg.setAttribute('position',cy.attributes.position);this.jA=ia(jg,'j0',24);this.jB=ia(jg,'j1',24);this.jg=jg;jg.instanceCount=0;
    const jm=mat(`in vec4 j0,j1;out vec3 vL,vE;flat out float vK,vJ;void main(){vec3 z=j1.xyz,x=normalize(cross(abs(z.y)>.9?vec3(1,0,0):vec3(0,1,0),z)),y=cross(z,x);float r=abs(j1.w)*1.7,l=abs(j1.w)*(5.+9.*j0.w);vJ=j1.w<0.?1.:0.;vec3 o=vec3(position.xy*r,position.z*l);vec3 p=j0.xyz+x*o.x+y*o.y+z*o.z;vec3 e=uCam-j0.xyz;vL=position;vE=vec3(dot(e,x)/r,dot(e,y)/r,dot(e,z)/l);vK=j0.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
`in vec3 vL,vE;flat in float vK,vJ;uniform vec4 uJ;void main(){vec3 d=normalize(vL-vE);float a=dot(d.xy,d.xy),b=dot(vE.xy,d.xy),c=dot(vE.xy,vE.xy)-1.,h=b*b-a*c;if(h<0.)discard;h=sqrt(h);float t0=(-b-h)/a,t1=(-b+h)/a;float z0=(0.-vE.z)/d.z,z1=(1.-vE.z)/d.z;t0=max(max(t0,min(z0,z1)),0.);t1=min(t1,max(z0,z1));if(t1<=t0)discard;
  vec3 s=vec3(0);float dt=(t1-t0)/14.;for(int i=0;i<14;i++){vec3 p=vE+d*(t0+dt*(float(i)+ign(gl_FragCoord.xy+fract(uTime)*37.)));float r=length(p.xy)*1.7,z=p.z;float w=mix(.86,.30,z);float n=texture(uNoise,vec2(z*.35-uTime*2.6,atan(p.x,p.y)*.12)).r;float f=exp(-pow(r/w,2.)*2.6)*pow(1.-z,1.5)*(.7+.7*n);float sh=pow(.5+.5*cos(z*34.-1.2),3.)*exp(-r*r*7.)*(1.-z)*vK;
    s+=(mix(vec3(.20,.24,.9),vec3(1.,.42,.10),sat(z*1.8+r*.35-.1))*f*1.6+vec3(1.,.82,.62)*sh*3.2)*dt;}if(vJ>.5&&uJ.w>.5){float l=dot(s,vec3(.35,.45,.2));s=uJ.rgb*l*1.7+vec3(l*l*.5);}O=vec4(s*vK*vK*26./uDim,0.);}`,{u:{uJ:this.uJ={value:new T.Vector4()}},...PRE,side:T.BackSide,depthTest:true});
    const jM=new T.Mesh(jg,jm);jM.frustumCulled=false;jM.matrixAutoUpdate=false;jM.renderOrder=16;sc.add(jM);this.jn=0;
    /* ---- kanat üstü yoğuşma ve ses duvarı konisi: hacim içinde ışın yürütme ---- */
    this.vm=mat(`out vec3 vL;flat out vec3 vE;uniform mat4 uInvM;void main(){vL=position*2.;vE=(uInvM*vec4(uCam,1.)).xyz*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`in vec3 vL;flat in vec3 vE;uniform float uG,uMa,uDel;uniform vec3 uHalf;uniform sampler2D tD;${LD}
float den(vec3 p){vec3 q=p*uHalf;float ax=abs(p.x),n=texture(uNoise,vec2(q.x*.11,q.z*.045-uTime*3.1)).r,n2=texture(uNoise,vec2(q.z*.21-uTime*6.,q.x*.27+q.y*.3)).a;
  float le=-.42+ax*mix(1.0,.55,uDel);float w=smoothstep(0.,.10,p.z-le)*smoothstep(.75,.05,p.z-le)*smoothstep(1.,.86,ax)*smoothstep(.02,.18,ax);float hh=.16+.30*(p.z-le);float d=w*smoothstep(hh,hh*.2,abs(p.y-.12))*uG*(n*1.5+n2*.6-.62)*2.6;
  float r=length(p.xy*vec2(1.,1.15)),z=p.z-.02,R=.30+.62*sat(z*1.5+.35);float c=smoothstep(.13,.0,abs(r-R)-.02)*smoothstep(-.34,-.12,z)*smoothstep(.55,.12,z);d+=c*uMa*(.4+.9*n)*1.5;return max(d,0.);}
void main(){vec3 d=normalize(vL-vE),iv=1./d,a=(-1.-vE)*iv,b=(1.-vE)*iv,m=min(a,b),x=max(a,b);float t0=max(max(m.x,max(m.y,m.z)),0.),t1=min(x.x,min(x.y,x.z));if(t1<=t0)discard;float A=0.,dt=(t1-t0)/18.;vec3 C=vec3(0);float j=ign(gl_FragCoord.xy+fract(uTime)*61.);
  float zs=ld(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r);vec3 lt=ambient(vec3(0,1,0))*1.25+uSunC*.85;for(int i=0;i<18;i++){vec3 p=vE+d*(t0+dt*(float(i)+j));vec4 cp=projectionMatrix*viewMatrix*(uMW*vec4(p*.5,1.));if(cp.w>zs)break;float k=den(p);if(k>.01){float a=1.-exp(-k*dt*5.);C+=lt*a*(1.-A);A+=a*(1.-A);}if(A>.97)break;}O=vec4(C,A)*.92;}`.replace('uniform vec3 uHalf;','uniform vec3 uHalf;uniform mat4 uMW,projectionMatrix;'),{u:{tD,uG:{value:0},uMa:{value:0},uDel:{value:0},uHalf:{value:new T.Vector3(1,1,1)},uInvM:{value:new T.Matrix4()},uMW:{value:new T.Matrix4()}},...PRE,side:T.BackSide,depthTest:false});
    this.vap=new T.Mesh(new T.BoxGeometry(1,1,1),this.vm);this.vap.frustumCulled=false;this.vap.matrixAutoUpdate=false;this.vap.matrixWorldAutoUpdate=false;this.vap.renderOrder=14;this.vap.visible=false;sc.add(this.vap);
    /* ---- yağmur ---- */
    const rg2=quad();ia(rg2,'r0',6300,3);const ra=rg2.attributes.r0.array;for(let i=0;i<ra.length;i++)ra[i]=Math.random();this.rv={value:new T.Vector3()};
    const rnm=mat(`in vec3 r0;uniform vec3 uVel;out vec2 vU;out float vF;void main(){vec3 b=vec3(46.,34.,46.),fall=vec3(2.,-13.,1.);vec3 c=uCam/b;vec3 p=(fract(r0+fall*uTime/b-c)-.5)*b;vec3 d=(fall-uVel*.6)*.016;float l=length(d);d*=min(1.,1.5/l);vec3 P=uCam+p,w=normalize(cross(p,d));P+=w*position.x*.0125*(1.+length(p)*.055)+d*position.y*.5;vU=position.xy;vF=smoothstep(23.,12.,length(p))*smoothstep(1.2,4.,length(p));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,`in vec2 vU;in float vF;void main(){float a=(1.-vU.x*vU.x)*(1.-vU.y*vU.y)*vF*.15;O=vec4((ambient(vec3(0,1,0))*1.6+uSunC*.4)*a,a*.6);}`,{u:{uVel:this.rv},...PRE});this.rain=new T.Mesh(rg2,rnm);this.rain.frustumCulled=false;this.rain.matrixAutoUpdate=false;this.rain.renderOrder=30;this.rain.visible=false;sc.add(this.rain);this.rg2=rg2;
    /* ---- geçitler ve ışık sütunları ---- */
    this.gm=mat(`out vec3 vP,vN;out vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vP,vN;in vec2 vU;uniform vec4 uCol;void main(){vec3 V=normalize(uCam-vP);float f=pow(1.-abs(dot(vN,V)),1.5);float s=step(.5,fract(vU.x*24.-uTime*.35));vec3 c=uCol.rgb*(.25+f*1.4+s*.55)*uCol.a*7./uDim;float k=exp(-distance(uCam,vP)*.00012);O=vec4(c*k,.35*uCol.a*k);}`,{u:{uCol:{value:new T.Vector4(1,.8,.4,1)}},...PRE});
    this.bm2=mat(`out vec3 vP;out float vH;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vH=position.y+.5;gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vP;in float vH;uniform vec4 uCol;void main(){float a=pow(1.-vH,2.2)*(.6+.4*sin(vH*60.-uTime*3.));float k=exp(-distance(uCam,vP)*.00005);O=vec4(uCol.rgb*a*uCol.a*1.6*k/uDim,0.);}`,{u:{uCol:{value:new T.Vector4(1,.7,.3,1)}},...PRE});
    this.torus=new T.TorusGeometry(1,.028,8,64);this.col=new T.CylinderGeometry(1,1,1,20,1,true);this.marks=[];this.flash=0;
    const mb=new Build();mb.s('#d9dad6',.45,.1).at(0,0,0,0,q=>q.lathe([[.085,-1.5],[.085,1.1],[.05,1.38],[0,1.5]],10),1,1,1,-Math.PI/2);for(let i=0;i<4;i++)mb.at(0,0,0,0,q=>q.box(.02,.34,.4,0,.08,1.25).box(.02,.24,.22,0,.08,-.5),1,1,1,0,i*Math.PI/2);this.mGeo=mb.geo();
    const bb=new Build();bb.s('#5b604d',.6,.1).at(0,0,0,0,q=>q.lathe([[.12,-.9],[.16,-.3],[.16,.6],[0,.95]],12),1,1,1,-Math.PI/2);for(let i=0;i<4;i++)bb.at(0,0,0,0,q=>q.box(.02,.4,.3,0,.08,.75),1,1,1,0,i*Math.PI/2);this.bGeo=bb.geo();
    const cg=new Build();cg.s('#8a6a3f',.85,0,6).box(2.4,2,2.4,0,-1,0);cg.s('#c8102e',.7).box(2.45,.3,2.45,0,-.2,0);this.cGeo=cg.geo();const pg=new Build();pg.s('#e7e2d6',.9).dome(4.6,3.4,0,7,0,20,6);pg.s('#c8102e',.9).lathe([[4.6,6.9],[4.62,7.3]],20);for(let i=0;i<8;i++){const a=i*Math.PI/4;pg.s('#ddd',.8).tube([[0,1,0],[Math.cos(a)*4.5,7,Math.sin(a)*4.5]],.03,3)}this.pGeo=pg.geo()}
  /* tek parçacık */
  p(x,y,z,vx,vy,vz,life,s0,s1,ty,r,g,b,gr=0,dl=0){const i=this.i;this.i=(i+1)%this.n;const o=i*4,[A,B,C,D]=this.a.map(a=>a.array);A[o]=x;A[o+1]=y;A[o+2]=z;A[o+3]=U.uTime.value+dl;B[o]=vx;B[o+1]=vy;B[o+2]=vz;B[o+3]=life;C[o]=s0;C[o+1]=s1;C[o+2]=ty;C[o+3]=Math.random();D[o]=r;D[o+1]=g;D[o+2]=b;D[o+3]=gr;this.w0=Math.min(this.w0,i);this.w1=Math.max(this.w1,i)}
  boom(x,y,z,s=1,vx=0,vy=0,vz=0){const R=()=>Math.random()*2-1,k=this.q||1;this.p(x,y,z,vx,vy,vz,.28,s*4,s*22,4,1,.62,.28);for(let i=0;i<16*k;i++)this.p(x+R()*s*2,y+R()*s*2,z+R()*s*2,vx*.5+R()*26*s**.5,vy*.5+R()*22*s**.5+8,vz*.5+R()*26*s**.5,.7+Math.random()*.9,s*1.6,s*(6+Math.random()*4),1,.05,.045,.04,3);
    for(let i=0;i<12*k;i++)this.p(x+R()*s*3,y+R()*s*3,z+R()*s*3,vx*.3+R()*14*s**.5,R()*8+7,vz*.3+R()*14*s**.5,2.6+Math.random()*2.6,s*3,s*(12+Math.random()*7),0,.045,.042,.04,2.5,.1);for(let i=0;i<26*k;i++)this.p(x,y,z,vx*.6+R()*85,vy*.4+R()*70+25,vz*.6+R()*85,.6+Math.random()*1.1,s*.10,s*.05,2,1,.5+Math.random()*.25,.16);for(let i=0;i<8*k;i++)this.p(x,y,z,vx*.6+R()*40,R()*32+18,vz*.6+R()*40,2+Math.random()*1.5,s*.5,s*.4,5,.03,.03,.03);
    const d=Math.hypot(x-U.uCam.value.x,y-U.uCam.value.y,z-U.uCam.value.z);if(d<4000){U.uFlash.value.set(x,y+4,z,60*s);this.flash=.35}}
  splash(x,z,s=1){const R=()=>Math.random()*2-1;for(let i=0;i<22*s**.3;i++)this.p(x+R()*s,.5,z+R()*s,R()*7*s**.5,6+Math.random()*17*s**.5,R()*7*s**.5,1.1+Math.random()*1.1,s*.8,s*(2+Math.random()*2.4),3,.86,.92,.95)}
  hitFx(x,y,z,n=5){const R=()=>Math.random()*2-1;for(let i=0;i<n;i++)this.p(x,y,z,R()*30,R()*30+8,R()*30,.25+Math.random()*.35,.07,.03,2,1,.7,.3);this.p(x,y,z,0,0,0,.1,.6,1.6,4,1,.7,.35)}
  ribbon(o){const r=this.rib.find(r=>r.free);if(!r)return null;Object.assign(r,{free:0,pts:[],w0:.1,w1:.6,life:1.4,c:[1,1,1],glow:0,dead:0},o);return r}
  push(r,x,y,z,a){if(!r)return;const L=r.pts,l=L[L.length-1],t=U.uTime.value;if(!l&&a<=.01)return;if(L.length>1&&Math.hypot(x-L[L.length-2].x,y-L[L.length-2].y,z-L[L.length-2].z)<(r.gap||5)){l.x=x;l.y=y;l.z=z;l.t=t;l.a=a;return}L.push({x,y,z,a,t});if(L.length>this.RP)L.shift()}
  bullet(x,y,z,dx,dy,dz,w,l,c){const i=this.bn;if(i>=420)return;this.bn++;const o=i*4;this.bA.array.set([x,y,z,w],o);this.bB.array.set([dx,dy,dz,l],o);this.bC.array.set([c[0],c[1],c[2],0],o)}
  /* oyuncunun motor alevi rengi */
  alev(c){this.uJ.value.set(...(c||[0,0,0]),c?1:0)}
  jet(x,y,z,dx,dy,dz,r,k){const i=this.jn;if(i>=24||k<.03)return;this.jn++;this.jA.array.set([x,y,z,k],i*4);this.jB.array.set([dx,dy,dz,r],i*4)}
  vapor(pl,G,Ma,del=0){const v=this.vap;v.visible=(G>.02||Ma>.02)&&this.q>0;if(!v.visible)return;const s=pl.md.size,m=v.matrixWorld.copy(pl.body.matrixWorld).multiply(new T.Matrix4().makeScale(s.x*1.06,s.z*.42,s.z*1.05));const u=this.vm.uniforms;u.uInvM.value.copy(m).invert();u.uMW.value.copy(m);u.uG.value=clamp(G);u.uMa.value=clamp(Ma);u.uDel.value=del;u.uHalf.value.set(s.x*.53,s.z*.21,s.z*.52)}
  gate(x,y,z,ry,r,c=[1,.72,.32],rx=0){const m=this.gm.clone();for(const k in U)m.uniforms[k]=U[k];m.uniforms.uCol={value:new T.Vector4(...c,1)};const e=new T.Mesh(this.torus,m);e.position.set(x,y,z);e.rotation.set(rx,ry,0,'YXZ');e.scale.setScalar(r);e.updateMatrixWorld(true);e.renderOrder=10;this.g.fx.add(e);this.marks.push(e);return e}
  beam(x,y,z,r=14,h=900,c=[1,.6,.25]){const m=this.bm2.clone();for(const k in U)m.uniforms[k]=U[k];m.uniforms.uCol={value:new T.Vector4(...c,1)};const e=new T.Mesh(this.col,m);e.position.set(x,y+h/2,z);e.scale.set(r,h,r);e.updateMatrixWorld(true);e.renderOrder=9;this.g.fx.add(e);this.marks.push(e);return e}
  unmark(e){if(!e)return;this.g.fx.remove(e);e.material.dispose();const i=this.marks.indexOf(e);if(i>=0)this.marks.splice(i,1)}
  clear(){for(const e of[...this.marks])this.unmark(e);for(const r of this.rib)r.free=1,r.pts=[];this.bn=this.jn=0;this.a[0].array.fill(-1e6);this.w0=0;this.w1=this.n-1;this.vap.visible=false}
  begin(){this.bn=0;this.jn=0}
  end(dt,rain,vel){const T0=U.uTime.value;if(this.w1>=0){for(const a of this.a){a.clearUpdateRanges();a.addUpdateRange(this.w0*4,(this.w1-this.w0+1)*4);a.needsUpdate=true}this.w0=1e9;this.w1=-1}
    this.bg.instanceCount=this.bn;this.jg.instanceCount=this.jn;for(const a of[this.bA,this.bB,this.bC,this.jA,this.jB])a.needsUpdate=true;
    if(this.flash>0){this.flash-=dt;U.uFlash.value.w*=Math.exp(-dt*9);if(this.flash<=0)U.uFlash.value.w=0}
    this.rain.visible=rain>.05;this.rg2.instanceCount=Math.round(4600*clamp(rain)*(this.q||1));if(vel)this.rv.value.copy(vel);
    const P=this.rp.array,D=this.rd.array,A=this.ra.array,RP=this.RP;let any=0;this.rib.forEach((r,k)=>{const b=k*RP*2;if(r.free){if(r.cl)return;r.cl=1;for(let i=0;i<RP*2;i++)A[(b+i)*4+1]=A[(b+i)*4+2]=0;any=1;return}r.cl=0;any=1;const L=r.pts;while(L.length&&T0-L[0].t>r.life)L.shift();if(r.dead&&L.length<2){r.free=1}
      this.rm.uniforms.uRC.value[k].set(r.c[0],r.c[1],r.c[2],r.glow);const n=L.length;for(let i=0;i<RP;i++){const q=L[Math.min(i,n-1)],a=L[Math.max(0,Math.min(i-1,n-1))],c=L[Math.min(i+1,n-1)];for(let s=0;s<2;s++){const j=b+i*2+s,o=j*3;if(!q||n<2){A[j*4+1]=A[j*4+2]=0;P[o]=P[o+1]=P[o+2]=0;continue}P[o]=q.x;P[o+1]=q.y;P[o+2]=q.z;let dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z;const l=Math.hypot(dx,dy,dz)||1;D[o]=dx/l;D[o+1]=dy/l;D[o+2]=dz/l;const g=clamp((T0-q.t)/r.life);A[j*4]=s?1:-1;A[j*4+1]=r.w0+(r.w1-r.w0)*g;A[j*4+2]=q.a*(1-g)*(i?1:0)}}});
    if(any){this.rp.needsUpdate=this.rd.needsUpdate=this.ra.needsUpdate=true}}
}
