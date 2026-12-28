// Şehir: semt, ada, parsel sırasıyla üretilir; hiçbir bina dosyadan gelmez. Cepheleri dalga fonksiyonu çöküşü (WFC) dizer, pencerelerin içi ışınla izlenen odalardır (interior mapping).
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {D,DN,DC,HALF,H,shore,cover,roadD,floors,foot,veg,hash,rng,district,clamp,smooth} from './map.js';
const CH=1024,CN=56;
/* gökdelen bölgeleri ve tarihi semtler: x, z, yarıçap, en çok kat */
const TOWER=[[-700,-2700,800,34],[150,-6000,1000,38],[7750,6150,950,36],[-1900,-1200,650,30],[-3500,-250,420,28],[6800,8700,650,28],[13000,17000,700,24],[8700,3200,500,26],[-17400,300,800,22],[2900,6100,450,26],[-9000,6300,400,20]];
const OLD=[[-5600,4600,2700],[-3500,2700,1200],[700,7400,900],[-250,3500,900],[-6900,2000,900],[450,750,500]];
const zone=(L,x,z)=>{let b=0,m=0;for(const t of L){const k=1-Math.hypot(x-t[0],z-t[1])/t[2];if(k>b){b=k;m=t[3]||0}}return[b,m]};
/* ---- WFC: 8x8 karelik cephe parçaları ---- */
function facades(){
  // 0 duvar 1 pencere 2 balkon 3 geniş pencere 4 küçük pencere 5 cumba 6 klimalı pencere 7 kapalı balkon
  const n=8,V=[[0,1,4,6],[0,1,3,4,6,2],[2,7,1],[1,3,6],[0,1,4,6],[5],[0,1,3,4,6],[2,7,3]],Hz=[[0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7],[0,1,3,4,6,2],[0,1,2,3,4,6],[0,1,2,3,6],[0,1,6],[0,1,2,3,4,5,6,7],[0,1,3,4,6,7]];
  const up=V.map((_,i)=>V.reduce((a,l,j)=>(l.includes(i)&&V[i].includes(j)||i===j)?[...a,j]:a,[])),side=Hz.map((_,i)=>Hz.reduce((a,l,j)=>l.includes(i)&&Hz[i].includes(j)?[...a,j]:a,[]));
  const W=[[1,6,3,1,1,0,2,1],[2,8,0,0,2,0,1,0],[1,4,5,2,1,0,2,2],[1,6,1,0,1,4,1,0],[1,3,3,5,1,0,1,3],[3,5,1,0,3,2,2,0],[0,2,6,3,0,0,1,3],[1,7,2,2,1,1,3,1]];
  const out=new Uint8Array(64*64);
  for(let pz=0;pz<64;pz++){const w=W[pz&7];for(let tr=0;tr<40;tr++){const R=rng(pz*997+tr*31+5),c=Array.from({length:64},()=>[...Array(n).keys()].filter(i=>w[i]>0));let ok=1;
      for(let step=0;step<64&&ok;step++){let b=-1,e=99;for(let i=0;i<64;i++)if(c[i].length>1){const s=c[i].length+R()*.5;if(s<e){e=s;b=i}}if(b<0)break;
        let s=0;for(const t of c[b])s+=w[t];let r=R()*s,pick=c[b][0];for(const t of c[b]){r-=w[t];if(r<=0){pick=t;break}}c[b]=[pick];
        const st=[b];while(st.length&&ok){const i=st.pop(),x=i&7,y=i>>3;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx&7,Y=y+dy&7,j=Y*8+X,rule=dx?side:up,al=new Set();for(const t of c[i])for(const u of rule[t])al.add(u);const f=c[j].filter(t=>al.has(t));if(!f.length){ok=0;break}if(f.length<c[j].length){c[j]=f;st.push(j)}}}}
      if(ok||tr===39){for(let i=0;i<64;i++)out[((pz>>3)*8+(i>>3))*64+(pz&7)*8+(i&7)]=c[i][0]??1;break}}}
  const t=new T.DataTexture(out,64,64,T.RedIntegerFormat,T.UnsignedByteType);t.internalFormat='R8UI';t.unpackAlignment=1;t.needsUpdate=true;return t}
/* ---- bina kalıbı: duvarlar + kırma çatı ---- */
function unit(){const p=[],k=[],id=[];const q=(a,b,c,d,f)=>{const i=p.length/3;for(const v of[a,b,c,d]){p.push(...v)}k.push(...Array(4).fill(f).flat());id.push(i,i+1,i+2,i,i+2,i+3)};
  // k: yüz (0 +z,1 +x,2 -z,3 -x, 4..7 çatı)
  q([-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5],0);q([.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5],1);q([.5,0,-.5],[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5],2);q([-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5],3);
  q([-.5,1,.5],[.5,1,.5],[.5,2,0],[-.5,2,0],4);q([.5,1,-.5],[-.5,1,-.5],[-.5,2,0],[.5,2,0],6);
  let i=p.length/3;p.push(.5,1,.5,.5,1,-.5,.5,2,0);k.push(5,5,5);id.push(i,i+1,i+2);i+=3;p.push(-.5,1,-.5,-.5,1,.5,-.5,2,0);k.push(7,7,7);id.push(i,i+1,i+2);
  return{p:new T.Float32BufferAttribute(p,3),k:new T.Float32BufferAttribute(k,1),id}}
const VS=`in float face;in vec4 aA,aB,aC;`;
const PLACE=`vec4 A=aA/vec4(32.,32.,64.,10430.378),B=aB/64.;float fr=modelMatrix[1][1],rk=aC.w/255.,gr=smoothstep(0.,.09,fr-rk);vec3 org=modelMatrix[3].xyz;
  float cs=cos(A.w),sn=sin(A.w);vec3 l=position;float hh=B.z*gr,rh=B.w*gr;bool ro=face>3.5;float ov=ro&&rh>.3?.45:0.;
  vec3 q=vec3(l.x*(B.x+ov*2.),l.y>1.5?hh+rh:l.y>.5?hh-ov*rh/max(B.y*.5,.1):-3.,l.z*(B.y+ov*2.));if(l.y>1.5)q.x=sign(l.x)*max(B.x-B.y,0.)*.5;
  vec3 P=org+vec3(A.x-64.+q.x*cs-q.z*sn,A.z-120.+q.y,A.y-64.+q.x*sn+q.z*cs);`;
export class City{
  constructor(g){this.g=g;this.ch=new Map();this.u=unit();this.holes=[];this.mosques=[];this.R=7500;this.shade=1;this.total=0;this.drawn=0;
    this.uf={uFac:{value:facades()},uDist2:{value:0}};
    this.m=mat(VS+`out vec3 vP,vN;out vec4 vQ;flat out vec4 vB;flat out vec4 vC;flat out float vF,vR;flat out vec2 vAx;
void main(){${PLACE}
  float f=mod(face,4.);bool lw=f<.5||(f>1.5&&f<2.5);float W=lw?B.x:B.y;vec3 n;if(ro){float hr=B.w>.3?B.w:0.;n=lw?vec3(0.,B.y*.5,hr*(f<1.?1.:-1.)):vec3(hr*(f<2.?1.:-1.),B.y*.5,0.);n=normalize(n);}else n=lw?vec3(0,0,f<1.?1.:-1.):vec3(f<2.?1.:-1.,0,0);
  float u=f<.5?l.x+.5:f<1.5?.5-l.z:f<2.5?.5-l.x:l.z+.5;vQ=vec4(u*W,q.y,W,q.x);if(ro)vQ=vec4(q.x,q.z,W,q.y);
  vN=vec3(n.x*cs-n.z*sn,n.y,n.x*sn+n.z*cs);vP=P;vB=vec4(B.xy,hh,B.w);vC=aC;vF=face;vR=modelMatrix[0][0];vAx=vec2(cs,sn);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
`in vec3 vP,vN;in vec4 vQ;flat in vec4 vB;flat in vec4 vC;flat in float vF,vR;flat in vec2 vAx;uniform highp usampler2D uFac;
float bx(vec2 p,vec2 c,vec2 s,float a){vec2 d=abs(p-c)-s;return smoothstep(a,-a,max(d.x,d.y));}
vec3 pal(float k,float s){int i=int(k*11.99);vec3 P[12]=vec3[12](vec3(.56,.50,.40),vec3(.62,.58,.50),vec3(.50,.42,.31),vec3(.60,.46,.36),vec3(.46,.45,.42),vec3(.66,.64,.60),vec3(.55,.47,.28),vec3(.38,.38,.38),vec3(.50,.33,.25),vec3(.40,.43,.43),vec3(.62,.55,.42),vec3(.54,.52,.49));
  vec3 Q[12]=vec3[12](vec3(.58,.36,.16),vec3(.50,.20,.13),vec3(.62,.52,.36),vec3(.32,.38,.42),vec3(.55,.42,.22),vec3(.60,.50,.44),vec3(.42,.25,.18),vec3(.60,.57,.50),vec3(.36,.40,.30),vec3(.55,.33,.27),vec3(.45,.42,.38),vec3(.64,.46,.30));return s>.5?Q[i]:P[i];}
void main(){vec3 P=vP,N=normalize(vN),V=uCam-P;float ds=length(V);V/=ds;float px=ds/uRes.y*1.35;int st=int(vC.x+.5);float sd=vC.y,cl=fract(vC.z/255.*7.31+sd*.137);vec4 ns=texture(uNoise,P.xz/23.+P.y/19.);
  vec3 a;float R=.86,m=0.,ao=1.;vec3 em=vec3(0);float hist=st==1?1.:0.;vec3 base=pal(cl,hist)*(.62+.34*fract(sd*.713));
  if(vF>3.5){ /* çatı */
    if(vB.w>.3){float s=vF<4.5||(vF>5.5&&vF<6.5)?vQ.y:vQ.x,t=vF<4.5||(vF>5.5&&vF<6.5)?vQ.x:vQ.y;float w=smoothstep(.5,.1,px);a=mix(vec3(.235,.088,.052),vec3(.36,.165,.10),fract(sd*.377))*(.70+.5*ns.a);a*=mix(1.,.72+.4*abs(sin(t*9.)),w)*mix(1.,.8+.25*fract(s*2.4),w);N=normalize(N+vec3(vAx.x,0,vAx.y)*cos(t*9.)*.22*w);
      if(st==3){a=mix(vec3(.30,.33,.36),vec3(.45,.45,.44),fract(sd*.21))*(.85+.2*ns.r);R=.45;m=.5;}}
    else{float e=min(vB.x*.5-abs(vQ.x),vB.y*.5-abs(vQ.y));a=mix(vec3(.27,.26,.25),vec3(.47,.45,.42),fract(sd*.29))*(.7+.55*ns.r);float k=smoothstep(.35+px,.35-px,e);a=mix(a,base*.95,k);ao=mix(.72+.28*smoothstep(0.,2.,e),1.,k);
      vec2 g=vQ.xy/3.1+sd;ivec2 c=ivec2(floor(g))+300;float h=hash2(c,int(sd));if(h>.80&&e>1.6){float b=bx(fract(g),vec2(.5),vec2(.26,.2),px*.3);a=mix(a,h>.93?vec3(.03,.045,.09):vec3(.58),b*.9);R=mix(R,h>.93?.12:.6,b);}if(st==2)a*=.7;}
  }else{ /* cephe */
    float y=vQ.y,W=vQ.z,fh=st==2?3.7:3.05,gy=st==2?0.:3.5;vec2 uv;float nb=max(1.,floor(W/(st==2?1.6:st==3?5.:3.05)+.5)),bw=W/nb;float bay=floor(vQ.x/bw),fl=floor((y-gy)/fh);uv=vec2(fract(vQ.x/bw)*bw,y-gy-fl*fh);
    float top=vB.z-y;vec3 T=vec3(N.z,0,-N.x);float gl=0.,k=smoothstep(1.7,.35,px);float lit0=hash2(ivec2(int(bay)+int(vF)*37,int(fl)+50),int(sd)+int(P.x*.02)*0);float on=step(lit0,mix(.16,.42,fract(sd*.37)))*uLamp;vec3 warm=mix(vec3(1.,.66,.34),vec3(.95,.88,.72),fract(lit0*31.));
    a=base*(.9+.18*ns.a);a*=mix(.72,1.,smoothstep(0.,7.,y))*(1.-.28*smoothstep(.55,.75,ns.r)*smoothstep(7.,0.,top));
    if(st==2){ /* giydirme cam */
      vec3 tc=mix(mix(vec3(.05,.085,.105),vec3(.16,.17,.17),fract(sd*.17)),vec3(.20,.17,.13),step(.8,fract(sd*.61)));float fr=max(smoothstep(.09+px*.5,.09-px*.5,min(uv.x,bw-uv.x)),smoothstep(.28+px*.5,.28-px*.5,uv.y));fr=mix(.17,fr,smoothstep(1.2,.3,px));a=mix(tc,mix(vec3(.34),vec3(.62,.62,.60),fract(sd*.53)),fr);R=mix(.09,.45,fr);m=mix(.65,.3,fr);N=normalize(N+(vec3(hash2(ivec2(int(bay),int(fl)),3),hash2(ivec2(int(bay),int(fl)),4),hash2(ivec2(int(bay),int(fl)),5))-.5)*.022);em=warm*on*(1.-fr)*.30;gl=0.;
    }else if(st==3){float b=bx(uv,vec2(bw*.5,fh*.6),vec2(bw*.42,.5),px*.5)*step(.5,fract(fl*.5+.25));a=mix(base*.8+.08,vec3(.05,.07,.09),b*k);R=mix(.7,.2,b*k);a*=.92+.08*step(.5,fract(vQ.x*1.6));em=warm*on*b*.1;
    }else{
      ivec2 pt=ivec2(int(sd)&7,(int(sd)>>3)&7)*8;uint t=texelFetch(uFac,pt+ivec2(int(bay)&7,int(max(fl,0.))&7),0).r;if(st==1&&t==2u)t=1u;if(W<4.5)t=t==0u?0u:4u;
      vec2 c=vec2(bw*.5,1.62),s=vec2(.62,.78);if(t==3u||t==7u)s=vec2(bw*.40,.80);if(t==4u)s=vec2(.32,.42);if(t==2u){s=vec2(.95,1.08);c.y=1.2;}if(t==5u){s=vec2(bw*.36,.95);c.y=1.55;}
      bool shop=y<gy;if(shop){uv.y=y;c=vec2(bw*.5,1.45);s=st==4?vec2(.8,1.0):vec2(bw*.44,1.3);t=9u;}
      /* pencere derinliği: göze göre kaydırılan niş */
      vec3 vt=vec3(dot(V,T),V.y,max(dot(V,N),.12));vec2 of=vt.xy/vt.z*.18*k;float op=t==0u?0.:bx(uv,c,s,px*.5);vec2 u2=uv-of;float in2=t==0u?0.:bx(u2,c,s,px*.5);
      float cor=smoothstep(.22+px,.22-px,abs(uv.y-.02))*(st==1?1.:.35);a=mix(a,mix(base*1.15,vec3(.66,.62,.55),.5),cor*.6*k);
      if(st==1&&op<.5){float sur=bx(uv,c+vec2(0,.05),s+vec2(.16,.2),px*.5);a=mix(a,vec3(.68,.63,.54),sur*.85*k);}
      if(st==5){a*=mix(1.,.80+.25*step(.12,fract(y*4.5)),k);}
      if(t==5u){a=mix(a,base*vec3(1.2,1.1,1.)*.9,.6);ao*=mix(1.,.8,smoothstep(.25,0.,min(uv.x,bw-uv.x))*k);}
      gl=op*in2;ao*=mix(1.,.45,op*(1.-in2)*k);
      vec2 w=(u2-c)/s;float cur=hash2(ivec2(int(bay)+9,int(fl)+90),int(sd)+3);
      vec3 gc=vec3(.035,.045,.055);
#if DET>0
      if(ds<260.&&gl>.01){ /* ışınla izlenen oda */
        vec3 rd=vec3(-vt.x,-vt.y,vt.z);rd=normalize(vec3(-dot(V,T),-V.y,max(dot(V,N),.02)));vec3 ro=vec3(u2.x,u2.y,0.),bs=vec3(bw,fh,4.2);vec3 tt=(mix(vec3(0),bs,step(0.,rd))-ro)/(rd+1e-5);float th=min(tt.x,min(tt.y,tt.z));vec3 h=ro+rd*th;
        float hs=hash2(ivec2(int(bay)+70,int(fl)+31),int(sd)+8);vec3 wl=mix(vec3(.55,.48,.38),mix(vec3(.45,.5,.45),vec3(.6,.42,.33),fract(hs*9.)),hs);vec3 rc=th==tt.z?wl*(.55+.45*step(.3,abs(h.x/bs.x-.5+hs*.3)*step(1.,h.y)*step(h.y,2.1))):th==tt.y?(rd.y<0.?vec3(.22,.13,.07):vec3(.6)):wl*.75;if(th!=tt.y&&h.y<1.&&fract(hs*5.+h.x*.4)>.45)rc*=mix(vec3(.4,.2,.15),vec3(.3,.35,.4),fract(hs*3.));
        float inl=mix(.055,.0,h.z/bs.z*.5);gc=rc*inl*(.4+uSunC.g*.25);em=warm*rc*on*1.0*(1.3-h.z/bs.z*.6)*gl;gc=mix(gc,vec3(.52,.50,.46)*.35,step(cur,.38)*step(.25,abs(w.x+(cur-.2)*.8)));}
      else
#endif
      {gc=mix(gc,vec3(.20,.19,.175),step(cur,.38)*.6);em=warm*on*gl*.42;}
      float fr=gl*(1.-bx(u2,c,s-vec2(.07,.08),px*.5)*(1.-smoothstep(.05+px*.5,.05-px*.5,abs(u2.x-c.x))));vec3 fc=st==1?vec3(.30,.19,.11):vec3(.62);
      if(shop&&st!=4){float sg=bx(uv,vec2(bw*.5,3.05),vec2(bw*.46,.27),px*.5);vec3 sc=.5+.5*cos(6.28*(hash2(ivec2(int(bay),7),int(sd))+vec3(0.,.33,.67)));a=mix(a,mix(vec3(.4),sc*.55,.75),sg*k);em+=sc*sg*uLamp*.75;em+=gl*uLamp*vec3(1.,.8,.55)*.5;}
      a=mix(a,gc,gl);a=mix(a,fc,fr*k);R=mix(R,.07,gl*(1.-fr));
      if(t==2u||t==7u){float b=step(uv.y,1.02);float rl=t==7u?1.:max(smoothstep(.03+px*.4,.03-px*.4,abs(fract(uv.x/.13)-.5)*.13),smoothstep(.05+px,.05-px,abs(uv.y-1.)));rl=mix(.4,rl,smoothstep(.12,.03,px));a=mix(a,t==7u?base*1.1:vec3(.10),b*rl*k*.9);float sl=smoothstep(.11+px,.11-px,abs(uv.y));a=mix(a,vec3(.55,.53,.5),sl*k);ao*=mix(1.,.62,smoothstep(.9,0.,fh-uv.y)*k);gl*=1.-b*rl;em*=1.-b*rl*.8;}
      if(t==6u){float b=bx(uv,vec2(bw*.5+.2,.42),vec2(.42,.28),px*.5);a=mix(a,vec3(.60),b*k);gl*=1.-b;}
      /* uzaktan: pencere ortalaması */
      if(k<1.){float av=t==0u?0.:s.x*s.y*4./(bw*fh);vec3 fa=mix(base*.92,vec3(.10,.115,.13),.26);a=mix(fa,a,k);em=mix(warm*uLamp*.085*(.35+1.3*step(lit0,.5)),em,k);R=mix(.62,R,k);}
      if(top<.35&&vB.w<.3)a=mix(a,vec3(.6,.57,.52),.5);}
  }
  R=mix(R,R*.45,uWet*smoothstep(.4,.9,N.y));a*=1.-uWet*.22;
  float sh=shadow(P,N)*cloudSh(P);vec3 c=lit(P,N,V,a,R,m,ao,sh)+em*1.15*step(.02,uLamp);
  c=mix(vec3(.010,.013,.018)*(1.+uSunC.g*.6),c,vR);
  O=vec4(air(c,P),1.);}`,{u:this.uf});
    this.ms=mat(VS+`void main(){${PLACE}gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,'void main(){O=vec4(1);}',{colorWrite:false,side:T.DoubleSide});
    this.sph=new T.Sphere();this.fru=new T.Frustum();this.pm=new T.Matrix4()}
  /* bir parça şehir üret */
  make(ci,cj){const x0=ci*CH-HALF,z0=cj*CH-HALF,A=[],mos=[],trees=[],dd={},o={};let ymax=0;
    const near=(x,z,r)=>{for(const h of this.holes)if((x-h[0])**2+(z-h[1])**2<(h[2]+r)**2)return 1;return 0};
    const put=(x,z,rot,w,d,h,rh,style,sd,rank,y)=>{if(w<d){const t=w;w=d;d=t;rot+=Math.PI/2}A.push([x-x0,z-z0,y,rot,w,d,h,rh,style,sd,rank]);if(y+h>ymax)ymax=y+h};
    const I0=Math.floor(x0/DC+DN/2)-1,J0=Math.floor(z0/DC+DN/2)-1;
    for(let dj=J0;dj<=J0+3;dj++)for(let di=I0;di<=I0+3;di++){if(di<0||dj<0||di>=DN||dj>=DN)continue;const k=(dj*DN+di)*8,sx=D[k],sz=D[k+1],c=D[k+2],s=D[k+3],bu=D[k+4],bv=D[k+5],am=D[k+6],hw=D[k+7];
      const world=(u,v,o)=>{const px=sx+u*c-v*s,pz=sz+u*s+v*c;let x=px,z=pz;if(am)for(let i=0;i<3;i++){const X=px-am*Math.sin(z/83+x/310);z=pz-am*Math.sin(x/97-z/270);x=X}o[0]=x;o[1]=z;return o};
      let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const dx=x0+a*CH-sx,dz=z0+b*CH-sz,u=dx*c+dz*s,v=-dx*s+dz*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      u0=Math.max(u0,-1500);u1=Math.min(u1,1500);v0=Math.max(v0,-1500);v1=Math.min(v1,1500);const p=[0,0],q=[0,0];
      for(let j=Math.floor(v0/bv)-1;j<=v1/bv+1;j++){const off=(((j%2)+2)%2)*.5*bu;for(let i=Math.floor((u0+off)/bu)-1;i<=(u1+off)/bu+1;i++){
          const U0=i*bu-off,V0=j*bv;world(U0+bu/2,V0+bv/2,p);const X=p[0],Z=p[1];if(X<x0||Z<z0||X>=x0+CH||Z>=z0+CH)continue;const cv=cover(X,Z);if(cv<.045)continue;district(X,Z,dd);if(dd.k!==k||shore(X,Z)>10)continue;
          const hb=hash(i+di*131,j+dj*131,9),Rn=rng((hb*1e9)|0),fl=floors(X,Z),ft=foot(X,Z),[tw,mx]=zone(TOWER,X,Z),old=zone(OLD,X,Z)[0];
          const ok=(x,z,r)=>{district(x,z,o);return o.k===k&&o.e>hw+r*.8+2&&shore(x,z)<-7-r*.6&&roadD(x,z)>11+r*.7&&!near(x,z,r)};
          const base=(x,z,r)=>Math.min(H(x,z),H(x+r,z),H(x-r,z),H(x,z+r),H(x,z-r));
          if(hb<.055){for(let n=0;n<10;n++){world(U0+hw+3+Rn()*(bu-2*hw-6),V0+hw+3+Rn()*(bv-2*hw-6),q);if(ok(q[0],q[1],2))trees.push([q[0],q[1],hash(q[0]|0,q[1]|0,5)])}continue}
          if(hb<.085+(old>0?.02:0)&&cv>.12&&ok(X,Z,15)){const y=base(X,Z,14),sc=(old>0?.85:.7)+Rn()*.5;mos.push([X,y,Z,2.42+(Rn()-.5)*.25,sc,Rn()]);for(let n=0;n<4;n++){world(U0+hw+3+Rn()*8,V0+hw+3+Rn()*(bv-2*hw-6),q);if(ok(q[0],q[1],2))trees.push([q[0],q[1],.9])}continue}
          const fill=clamp(cv*3.1,0,1);
          const lot=(u,v,w,d,flr,rh,st,rk)=>{world(u,v,q);const x=q[0],z=q[1],r=Math.hypot(w,d)*.5;if(!ok(x,z,r*.72))return 0;const a=q[0],b=q[1];world(u+3,v,q);const rot=Math.atan2(q[1]-b,q[0]-a),y=base(a,b,r*.7),h=st===2?flr*3.7:st===3?flr*3.05+3:flr*3.05+3.5+.4;put(a,b,rot,w,d,h,rh,st,(Rn()*255)|0,rk,y);
            if(rh<.3&&st!==3&&w>9){const e=st===2?.5:.28;world(u+(Rn()-.5)*w*.4,v+(Rn()-.5)*d*.3,q);put(q[0],q[1],rot,w*e,d*e,2.6+(st===2?3:0),0,st===2?3:0,(Rn()*255)|0,.55+Rn()*.4,y+h)}return 1};
          if(tw>.12&&Rn()<tw*.62){const n=Rn()<.35?2:1;for(let m=0;m<n;m++){const w=24+Rn()*18,d=22+Rn()*12;lot(U0+bu*(n===1?.5:m?.75:.25),V0+bv*.5,Math.min(w,bu/n-2*hw-4),Math.min(d,bv-2*hw-4),Math.round(9+(mx-9)*tw*Rn()**.7+4),0,2,0)}continue}
          if(ft>27&&fl<7&&old<=0||ft>40){const n=Math.max(1,Math.round((bu-2*hw)/46));for(let m=0;m<n;m++)if(Rn()<fill+.2){const w=(bu-2*hw-8)/n-6;lot(U0+hw+4+(m+.5)*(w+6),V0+bv/2,w,bv-2*hw-10-Rn()*8,1+Rn()*3|0,Rn()<.6?2+Rn()*2:0,3,.1+Rn()*.5)}continue}
          if((fl>7.6||bu>100&&fl>6.5)&&old<=0){const n=Math.max(2,Math.floor((bu-2*hw)/30));for(let m=0;m<n*(bv>60?2:1);m++){if(Rn()>fill*.9+.2)continue;const f=clamp(Math.round(fl*(.8+Rn()*.75)),5,19);lot(U0+hw+15+(m%n)*30+(Rn()-.5)*6,V0+bv*(bv>60?(m<n?.27:.73):.36+.28*(m&1)),17+Rn()*7,14+Rn()*4,f,Rn()<.25?2.5:0,4,Rn()*.6)}
            for(let n=0;n<7;n++){world(U0+hw+3+Rn()*(bu-2*hw-6),V0+hw+3+Rn()*(bv-2*hw-6),q);trees.push([q[0],q[1],Rn()])}continue}
          if(cv<.17&&old<=0){const n=1+(Rn()*3.2|0);for(let m=0;m<n*2;m++)if(Rn()<fill*1.7)lot(U0+hw+9+Rn()*(bu-2*hw-18),V0+bv*(m&1?.72:.28),10+Rn()*6,8+Rn()*4,2+(Rn()*2|0),2+Rn()*1.4,5,Rn());for(let n=0;n<6;n++){world(U0+hw+3+Rn()*(bu-2*hw-6),V0+hw+3+Rn()*(bv-2*hw-6),q);trees.push([q[0],q[1],Rn()])}continue}
          /* bitişik nizam: adanın iki yüzünde sıra evler */
          const his=old>.05,dep=Math.min((bv-2*hw)/2-1.5,his?11+Rn()*3:12+Rn()*3),gap=his||cv>.3?0:Rn()<.5?0:3+Rn()*3;
          for(let sd=0;sd<2;sd++){let u=U0+hw+1.6;const e=U0+bu-hw-1.6;while(u<e-6){const w=Math.min(e-u,his?6.5+Rn()*6:10+Rn()*8);if(w<6)break;if(Rn()<fill*.75+.27){const f=clamp(Math.round((his?3.7:Math.min(fl,7))*(.72+Rn()*.62)),2,9),d=dep*(.88+Rn()*.12);lot(u+w/2,sd?V0+bv-hw-1.6-d/2:V0+hw+1.6+d/2,w-.05,d,f,Rn()<(his?.62:.5)?1.7+Rn()*1.3:0,his?1:0,.05+Rn()*.95)}u+=w+gap}}
        }}}
    /* seyrek yerleşim sırası: rütbe küçük olan uzaktan da görünür */
    A.sort((a,b)=>a[10]-b[10]);const n=A.length,a=new Uint16Array(n*4),b=new Uint16Array(n*4),c=new Uint8Array(n*4);
    for(let i=0;i<n;i++){const e=A[i],j=i*4;a[j]=clamp(e[0]+64,0,2047)*32;a[j+1]=clamp(e[1]+64,0,2047)*32;a[j+2]=(e[2]+120)*64;a[j+3]=(((e[3]/(2*Math.PI))%1+1)%1)*65535;b[j]=Math.min(e[4],1000)*64;b[j+1]=e[5]*64;b[j+2]=e[6]*64;b[j+3]=e[7]*64;c[j]=e[8];c[j+1]=e[9];c[j+2]=hash(i,ci,cj)*255;c[j+3]=e[10]*255}
    const o2={ci,cj,x:x0,z:z0,n,a,b,c,rv:0,mos,trees,top:ymax};
    if(n){const mk=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',this.u.p);g.setAttribute('face',this.u.k);g.setIndex(this.idx||(this.idx=new T.BufferAttribute(new Uint16Array(this.u.id),1)));return g},g=mk(),ga=new T.InstancedBufferAttribute(a,4),gb=new T.InstancedBufferAttribute(b,4),gc=new T.InstancedBufferAttribute(c,4);
      g.setAttribute('aA',ga);g.setAttribute('aB',gb);g.setAttribute('aC',gc);g.instanceCount=n;const g2=mk();g2.setAttribute('aA',ga);g2.setAttribute('aB',gb);g2.setAttribute('aC',gc);
      const me=o2.me=new T.Mesh(g,this.m),sh=o2.sh=new T.Mesh(g2,this.ms);for(const q of[me,sh]){q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorld.identity();q.matrixWorld.elements[12]=x0;q.matrixWorld.elements[14]=z0;q.visible=false}sh.layers.enable(1);sh.layers.enable(2);this.g.solid.add(me);this.g.shA.add(sh)}
    this.total+=n;return o2}
  drop(k){const c=this.ch.get(k);if(c.me){this.g.solid.remove(c.me);this.g.shA.remove(c.sh);c.me.geometry.dispose();c.sh.geometry.dispose()}this.total-=c.n;this.ch.delete(k);this.dirtyM=1}
  /* yakından uzağa üret; bütçe: bu karede en çok kaç parça */
  stream(x,z,budget=1,ms=6){const cx=Math.floor((x+HALF)/CH),cz=Math.floor((z+HALF)/CH),r=Math.ceil(this.R/CH)+1;if(cx!==this.cx||cz!==this.cz||!this.todo){this.cx=cx;this.cz=cz;this.todo=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=cx+i,b=cz+j;if(a<0||b<0||a>=CN||b>=CN)continue;const d=Math.hypot(i,j)*CH;if(d<this.R+CH&&!this.ch.has(b*CN+a))this.todo.push([d,a,b])}this.todo.sort((a,b)=>b[0]-a[0]);
      for(const[k,c]of this.ch)if(Math.hypot(c.ci-cx,c.cj-cz)*CH>this.R+CH*2.5)this.drop(k)}
    const t=performance.now();while(this.todo.length&&budget-->0){const[,a,b]=this.todo.pop();const c=this.make(a,b);this.ch.set(b*CN+a,c);this.dirtyM=1;if(performance.now()-t>ms)break}return this.todo.length}
  /* bakılan taraf ayrıntılı çizilir, arkada kalan yalnızca gölgesini bırakır */
  tick(dt,cam){this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fru.setFromProjectionMatrix(this.pm);const C=U.uCam.value;let dr=0;this.vis=0;
    for(const c of this.ch.values()){if(!c.me)continue;const X=c.x+CH/2,Z=c.z+CH/2,d=Math.max(0,Math.hypot(X-C.x,Z-C.z)-CH*.6);this.sph.center.set(X,c.top*.5,Z);this.sph.radius=760+c.top*.5;const see=d<this.R&&this.fru.intersectsSphere(this.sph);
      c.rv=this.shade?clamp(c.rv+(see?dt*3.2:-dt*1.4)):1;const f=clamp(1.55-d/this.R*1.25),fr=f>=1?1.2:f;c.me.visible=see&&f>0;if(see){const e=c.me.matrixWorld.elements;e[0]=c.rv;e[5]=fr;c.me.geometry.instanceCount=Math.max(1,Math.ceil(c.n*Math.min(1,fr)));dr+=c.me.geometry.instanceCount;this.vis++}}
    this.drawn=dr}
  shadowSet(i,f,r){for(const c of this.ch.values()){if(!c.sh)continue;const d=Math.hypot(c.x+CH/2-f.x,c.z+CH/2-f.z);const on=d<r*1.35+CH*.75;c.sh.visible=on;if(on){const fr=i?.62:1.2;c.sh.matrixWorld.elements[5]=fr;c.sh.geometry.instanceCount=Math.max(1,Math.ceil(c.n*Math.min(1,fr)))}}}
  /* çarpışma: p noktası r yarıçapla bir binanın içinde mi; en yakın duvara uzaklığı da verir */
  hit(x,y,z,r=0,o={}){o.d=1e9;const i0=Math.floor((x+HALF-60)/CH),i1=Math.floor((x+HALF+60)/CH),j0=Math.floor((z+HALF-60)/CH),j1=Math.floor((z+HALF+60)/CH);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=this.ch.get(j*CN+i);if(!c||y>c.top+60)continue;const a=c.a,b=c.b,X=(x-c.x+64)*32,Z=(z-c.z+64)*32;
      for(let k=0,n=c.n*4;k<n;k+=4){const dx=X-a[k],dz=Z-a[k+1];if(dx>1900||dx<-1900||dz>1900||dz<-1900)continue;const w=b[k]/128,d=b[k+1]/128,rr=w+d+60,ex=dx/32,ez=dz/32;if(ex*ex+ez*ez>rr*rr)continue;
        const t=a[k+3]/65535*Math.PI*2,cs=Math.cos(t),sn=Math.sin(t),u=Math.abs(ex*cs+ez*sn)-w,v=Math.abs(-ex*sn+ez*cs)-d,h=y-(a[k+2]/64-120+(b[k+2]+b[k+3]*.5)/64),q=Math.max(u,v,h),dist=q>0?Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(h,0)):q;if(dist<o.d){o.d=dist;o.h=h}}}
    return o.d<r}
}
