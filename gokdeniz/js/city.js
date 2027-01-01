// Şehir: 950 bin gerçek binanın yeri, boyu ve kat sayısı veriden gelir (yer.js); çatı rengi uydu görüntüsünden okunur. Cepheleri dalga fonksiyonu çöküşü (WFC) dizer, pencerelerin içi ışınla izlenen odalardır (interior mapping).
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {HALF,H,hash,rng,clamp,pistte} from './map.js';
const CH=1024,CN=56;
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
function shUnit(){const p=[],k=[];for(const y of[0,1])for(const[x,z]of[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]]){p.push(x,y,z);k.push(0)}p.push(-.5,2,0,.5,2,0);k.push(4,4);const id=[];for(let i=0;i<4;i++){const j=(i+1)%4;id.push(i,j,4+j,i,4+j,4+i)}id.push(4,5,9,4,9,8,6,7,8,6,8,9,5,6,9,7,4,8);return{p:new T.Float32BufferAttribute(p,3),k:new T.Float32BufferAttribute(k,1),id:new T.BufferAttribute(new Uint16Array(id),1)}}
/* uzak kalıp: yalnız kameraya bakan iki duvar ve çatı; hangi yüzlerin baktığını köşe gölgelendiricisi seçer */
function uzUnit(){return{p:new T.Float32BufferAttribute([.5,0,.5,-.5,0,.5,.5,0,-.5, .5,1,.5,-.5,1,.5,.5,1,-.5,-.5,1,-.5, -.5,2,0,.5,2,0],3),k:new T.Float32BufferAttribute([0,0,0,0,0,0,0,4,4],1),id:new T.BufferAttribute(new Uint16Array([1,0,3,1,3,4,0,2,5,0,5,3,4,3,8,4,8,7,5,6,7,5,7,8,3,5,8,6,4,7]),1)}}
/* sıva renkleri; cephe.js de kullanır */
export const PAL=`vec3 pal(float k,float s){int i=int(k*11.99);vec3 P[12]=vec3[12](vec3(.56,.50,.40),vec3(.62,.58,.50),vec3(.50,.42,.31),vec3(.60,.46,.36),vec3(.46,.45,.42),vec3(.66,.64,.60),vec3(.55,.47,.28),vec3(.38,.38,.38),vec3(.50,.33,.25),vec3(.40,.43,.43),vec3(.62,.55,.42),vec3(.54,.52,.49));
  vec3 Q[12]=vec3[12](vec3(.58,.36,.16),vec3(.50,.20,.13),vec3(.62,.52,.36),vec3(.32,.38,.42),vec3(.55,.42,.22),vec3(.60,.50,.44),vec3(.42,.25,.18),vec3(.60,.57,.50),vec3(.36,.40,.30),vec3(.55,.33,.27),vec3(.45,.42,.38),vec3(.64,.46,.30));vec3 c=s>.5?Q[i]:P[i];float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l)*vec3(1.05,1.,.92),c,s>.5?.72:.66)*.94;float h=fract(k*17.31+.19);if(h<.42){int j=int(h/.42*13.99);vec3 R[14]=vec3[14](vec3(.60,.48,.24),vec3(.56,.34,.26),vec3(.36,.46,.53),vec3(.42,.51,.40),vec3(.63,.62,.60),vec3(.27,.28,.30),vec3(.50,.24,.16),vec3(.62,.52,.38),vec3(.30,.40,.42),vec3(.57,.42,.40),vec3(.38,.33,.28),vec3(.62,.58,.44),vec3(.44,.30,.20),vec3(.50,.54,.56));c=R[j];}return c;}
vec3 yal(float k){int i=int(k*7.99);vec3 Y[8]=vec3[8](vec3(.66,.64,.60),vec3(.62,.55,.42),vec3(.36,.10,.065),vec3(.60,.43,.38),vec3(.43,.50,.55),vec3(.56,.42,.23),vec3(.43,.47,.38),vec3(.70,.68,.64));return Y[i];}
`;
const KIR=`/* çatı örtüsü: kiremidin yaşı ve cinsi binadan binaya değişir, ton uydudan gelir */
vec3 kir(float sd,float cl,vec3 q,out bool sac){float l=dot(q,vec3(.3,.6,.1)),red=sat((q.r/max(q.g,.01)-1.10)*3.2),h=fract(sd*.6180+cl),k=fract(sd*.377+cl*2.3);h=clamp(h+(.5-red)*.22,0.,1.);sac=h>.905;
  vec3 c=h<.16?mix(vec3(.340,.170,.098),vec3(.300,.142,.086),k):h<.50?mix(vec3(.238,.128,.086),vec3(.290,.168,.114),k):h<.74?mix(vec3(.158,.100,.074),vec3(.205,.138,.104),k):h<.86?mix(vec3(.190,.160,.132),vec3(.150,.135,.120),k):h<.905?vec3(.105,.105,.110):h<.955?mix(vec3(.150,.052,.044),vec3(.185,.070,.055),k):mix(vec3(.215,.225,.232),vec3(.120,.150,.175),step(.6,k));
  return mix(c*vec3(1.30,1.17,1.10)*clamp(l/.135,.78,1.38),q*vec3(1.30,1.08,.94),.26);}
`;
const VS=`in float face;in vec4 aA,aB,aC;`;
const PLACE=`vec4 A=aA/vec4(32.,32.,64.,10430.378),B=aB/64.;float fr=modelMatrix[1][1],rk=aC.w/255.,gr=smoothstep(0.,.09,fr-rk);vec3 org=modelMatrix[3].xyz;
  float cs=cos(A.w),sn=sin(A.w);vec3 l=position;float hh=B.z*gr,rh=B.w*gr;bool ro=face>3.5;float ov=ro&&rh>.3?.45:0.;
  vec3 q=vec3(l.x*(B.x+ov*2.),l.y>1.5?hh+rh:l.y>.5?hh-ov*rh/max(B.y*.5,.1):aC.x>7.?0.:-3.,l.z*(B.y+ov*2.));if(l.y>1.5)q.x=sign(l.x)*max(B.x-B.y,0.)*.5;
  vec3 P=org+vec3(A.x-64.+q.x*cs-q.z*sn,A.z-120.+q.y,A.y-64.+q.x*sn+q.z*cs);`;
/* dükkân tabelaları: 32 satır, tek kanal gibi kullanılır */
const TAB=['ECZANE','FIRIN','MARKET','KASAP','MANAV','BERBER','KEBAP SALONU','PASTANE','KIRTASİYE','ÇAY EVİ','BALIKÇI','KUYUMCU','TERZİ','LOKANTA','ÇİÇEKÇİ','HIRDAVAT','KURU TEMİZLEME','OPTİK','KİTAPÇI','BÖREKÇİ','TUHAFİYE','EMLAK','KAHVEHANE','KÖFTECİ','AKTAR','ELEKTRİK','ZÜCCACİYE','DÖNER','AYAKKABI TAMİRİ','SİMİTÇİ','TATLICI','BÜFE'];
function tabela(){const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,512,1024);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';TAB.forEach((t,i)=>{x.font=(i%3?'800':'600')+' 25px '+(i%4===1?'Georgia,serif':'Archivo,Arial,sans-serif');const w=x.measureText(t).width,k=Math.min(1.35,470/w*.9);x.save();x.translate(256,i*32+17);x.scale(Math.max(k,.7),1);x.fillText(t,0,0);x.restore()});const q=new T.CanvasTexture(c);q.flipY=false;q.generateMipmaps=true;q.minFilter=T.LinearMipmapLinearFilter;q.anisotropy=8;return q}
export class City{
  constructor(g,yer){this.g=g;this.yer=yer;this.ch=new Map();this.cyl=new Map();this.u=unit();this.us=shUnit();this.uf3=uzUnit();this.holes=[];this.mosques=[];this.R=7500;this.shade=1;this.total=0;this.drawn=0;this.uz=2000;this.yk=2000;
    this.uf={uFac:{value:facades()},uDet:{value:480},uTab:{value:tabela()},uIc:{value:260}};
    this.m=mat(VS+`invariant gl_Position;out vec3 vP,vN;out vec4 vQ;flat out vec4 vB;flat out vec4 vC;flat out float vF,vR;flat out vec2 vAx;flat out vec3 vRc;
void main(){${PLACE}
  float f=mod(face,4.);bool lw=f<.5||(f>1.5&&f<2.5);float W=lw?B.x:B.y;vec3 n;if(ro){float hr=B.w>.3?B.w:0.;n=lw?vec3(0.,B.y*.5,hr*(f<1.?1.:-1.)):vec3(hr*(f<2.?1.:-1.),B.y*.5,0.);n=normalize(n);}else n=lw?vec3(0,0,f<1.?1.:-1.):vec3(f<2.?1.:-1.,0,0);
  float u=f<.5?l.x+.5:f<1.5?.5-l.z:f<2.5?.5-l.x:l.z+.5;vQ=vec4(u*W,q.y,W,q.x);if(ro)vQ=vec4(q.x,q.z,W,q.y);
  vN=vec3(n.x*cs-n.z*sn,n.y,n.x*sn+n.z*cs);vP=P;vB=vec4(B.xy,hh,B.w);vC=aC;vF=face;vR=modelMatrix[0][0];vAx=vec2(cs,sn);vRc=ro?satl(org.xz+vec2(A.x-64.,A.y-64.),0.):vec3(0);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
`in vec3 vP,vN;in vec4 vQ;flat in vec4 vB;flat in vec4 vC;flat in float vF,vR;flat in vec2 vAx;flat in vec3 vRc;uniform highp usampler2D uFac;uniform sampler2D uTab;uniform float uDet,uIc;
float bx(vec2 p,vec2 c,vec2 s,float a){vec2 d=abs(p-c)-s;return smoothstep(a,-a,max(d.x,d.y));}
${PAL}${KIR}void main(){vec3 P=vP,N=normalize(vN),V=uCam-P;float ds=length(V);V/=ds;float px=ds/uRes.y*1.35;int st=int(vC.x+.5);bool cik=st>7;st&=7;float sd=vC.y,cl=fract(vC.z/255.*7.31+sd*.137);vec4 ns=texture(uNoise,P.xz/23.+P.y/19.);
  vec3 a;float R=.86,m=0.,ao=1.;vec3 em=vec3(0);float hist=st==1?1.:0.;vec3 base=(st==6?yal(cl):pal(cl,hist))*(.90+.30*fract(sd*.713));base*=mix(1.,.80,smoothstep(.36,.62,dot(base,vec3(.3,.6,.1))));
  if(vF>3.5){ /* çatı */
    if(vB.w>.3){float s=vF<4.5||(vF>5.5&&vF<6.5)?vQ.y:vQ.x,t=vF<4.5||(vF>5.5&&vF<6.5)?vQ.x:vQ.y;float w=smoothstep(.5,.1,px),up=sat((vQ.w-vB.z)/max(vB.w,.1));bool sac;a=kir(sd,cl,vRc,sac)*(.72+.42*ns.a+.14*ns.r);
      /* mahya ve saçak: sırtta açık kapak kiremidi, altta oluk */
      a*=1.+.20*smoothstep(.93-px*.1,.985,up)*step(.5,1.-float(sac))-.30*smoothstep(.05+px*.05,.0,up);
      if(sac){float e=abs(fract(t/.55)-.5)*.55;a*=mix(1.,1.-.32*smoothstep(.05,.02,e),w);R=.55;m=.25;}
      else{a*=mix(1.,.72+.4*abs(sin(t*9.)),w)*mix(1.,.8+.25*fract(s*2.4),w);a=mix(a,vec3(.085,.075,.062),smoothstep(.62,.80,ns.b*.6+ns.r*.5)*.35);N=normalize(N+vec3(vAx.x,0,vAx.y)*cos(t*9.)*.22*w);}
      if(st==3){a=(vB.x>26.?satc(P.xz):vRc)*1.12*(.85+.3*ns.r);a*=mix(1.,.86+.14*step(.5,fract(t*1.1)),w);R=.5;m=.15;}}
    else{float e=min(vB.x*.5-abs(vQ.x),vB.y*.5-abs(vQ.y));{vec3 q=vB.x>30.&&vB.y>22.?satc(P.xz):vRc;float l=dot(q,vec3(.3,.6,.1));float u=fract(sd*.618+cl*1.7);vec3 b=u<.36?mix(vec3(.250,.240,.222),vec3(.345,.335,.312),fract(sd*.29)):u<.54?vec3(.390,.392,.392):u<.70?vec3(.125,.124,.126):u<.79?vec3(.115,.160,.125):u<.89?vec3(.235,.125,.092):vec3(.300,.262,.205);a=mix(b*clamp(l/.16,.7,1.35),q*1.10,vB.x>30.?.80:.30)*(.70+.52*ns.r);
      /* su birikintisi izi, membran ekleri */
      float jn=smoothstep(.06+px*.5,.06-px*.5,abs(fract(vQ.x/2.1+sd)-.5)*2.1)*smoothstep(.5,.15,px);a*=1.-.14*jn;a*=1.-.30*smoothstep(.58,.74,ns.a);}float k=smoothstep(.35+px,.35-px,e);a=mix(a,base*.95,k);ao=mix(.72+.28*smoothstep(0.,2.,e),1.,k);
      vec2 g=vQ.xy/3.1+sd;ivec2 c=ivec2(floor(g))+300;float h=hash2(c,int(sd));if(h>.90&&e>1.6){float b=bx(fract(g),vec2(.5),vec2(.24,.17),px*.3);a=mix(a,h>.955?vec3(.035,.050,.090):vec3(.34),b*.8*smoothstep(1.6,.5,px));R=mix(R,h>.955?.15:.6,b);}if(st==2)a*=.7;}
  }else{ /* cephe */
    float y=vQ.y,W=vQ.z,fh=st==2?3.7:3.05,gy=st==2||cik?0.:3.5;vec2 uv;float nb=max(1.,floor(W/(st==2?1.6:st==3?5.:3.05)+.5)),bw=W/nb;float bay=floor(vQ.x/bw),fl=floor((y-gy)/fh);uv=vec2(fract(vQ.x/bw)*bw,y-gy-fl*fh);
    float top=vB.z-y;vec3 T=vec3(N.z,0,-N.x);float gl=0.,k=smoothstep(2.3,.55,px);float lit0=hash2(ivec2(int(bay)+int(vF)*37,int(fl)+50),int(sd)+int(P.x*.02)*0);float on=step(lit0,mix(.16,.42,fract(sd*.37)))*uLamp;vec3 warm=mix(vec3(1.,.66,.34),vec3(.95,.88,.72),fract(lit0*31.));
    a=base*(.9+.18*ns.a);float yy=cik?y+3.5:y;a*=mix(.80,1.,smoothstep(0.,7.,yy))*(1.-.16*smoothstep(.50,.75,ns.r)*smoothstep(7.,0.,top));if(st!=2){float ak=texture(uNoise,vec2(vQ.x*.42+sd,y*.030)).r,ak2=texture(uNoise,vec2(vQ.x*1.7+sd,y*.09)).a;float es0=fract(sd*.713);a*=1.-(.03+.12*es0)*smoothstep(.50,.80,ak)-.06*es0*smoothstep(.55,.8,ak2);a=mix(a,a*vec3(.80,.78,.74),smoothstep(3.2,.2,yy)*.7);}ao*=mix(.50,1.,smoothstep(0.,17.,yy));
    if(st==2){ /* giydirme cam */
      float dil=fract(sd*.291+.13);vec3 tc=mix(mix(vec3(.090,.150,.190),vec3(.250,.290,.315),fract(sd*.17)),vec3(.230,.210,.175),step(.88,fract(sd*.61))),fc2=dil<.30?mix(vec3(.30),vec3(.50),fract(sd*.53)):dil<.55?vec3(.60,.59,.56):dil<.80?mix(vec3(.56,.52,.45),vec3(.62,.61,.59),fract(sd*.53)):vec3(.10,.105,.11);
      /* 0 yalın cam, 1 yatay bantlı, 2 dikey ayaklı, 3 koyu ızgara */
      float mu=smoothstep(.09+px*.5,.09-px*.5,min(uv.x,bw-uv.x)),sp=smoothstep(.28+px*.5,.28-px*.5,uv.y),ay=mod(bay,3.)<.5?smoothstep(.62+px*.5,.62-px*.5,abs(uv.x-bw*.5)):0.,bt=smoothstep(1.35+px*.5,1.35-px*.5,uv.y);
      float fr=dil<.30?max(mu,sp):dil<.55?max(bt,mu*.35):dil<.80?max(ay,sp*.7):max(mu,sp),av=dil<.30?.17:dil<.55?.40:dil<.80?.34:.22;fr=mix(av,fr,smoothstep(1.5,.35,px));
      float mk=smoothstep(2.6+px*.4,2.6-px*.4,abs(mod(y+9.,58.)-29.))*step(60.,vB.z)*step(8.,top),tac=smoothstep(5.2+px*.4,5.2-px*.4,top)*step(40.,vB.z);fr=max(fr,mk*.9);if(tac>0.)fr=mix(fr,dil<.5?.75:.30,tac);
      a=mix(tc,fc2,fr);if(mk>0.)a=mix(a,vec3(.12),mk*.6);R=mix(.09,.45,fr);m=mix(.65,.3,fr);N=normalize(N+(vec3(hash2(ivec2(int(bay),int(fl)),3),hash2(ivec2(int(bay),int(fl)),4),hash2(ivec2(int(bay),int(fl)),5))-.5)*.022*smoothstep(900.,120.,ds));R=mix(R,.30,smoothstep(250.,1500.,ds)*(1.-fr));em=warm*on*(1.-fr)*.30;gl=0.;
    }else if(st==3){float b=bx(uv,vec2(bw*.5,fh*.6),vec2(bw*.42,.5),px*.5)*step(.5,fract(fl*.5+.25));a=mix(base*.8+.08,vec3(.05,.07,.09),b*k);R=mix(.7,.2,b*k);a*=.92+.08*step(.5,fract(vQ.x*1.6));em=warm*on*b*.1;
    }else{
      ivec2 pt=ivec2(int(sd)&7,(int(sd)>>3)&7)*8;uint t=texelFetch(uFac,pt+ivec2(int(bay)&7,int(max(fl,0.))&7),0).r;if((st==1||st==6)&&t==2u)t=1u;if(W<4.5)t=t==0u?0u:4u;if(!cik&&gy+(fl+1.)*fh>vB.z+.3)t=0u;/* çatı altındaki artık şeride pencere konmaz */
      vec2 c=vec2(bw*.5,1.62),s=st==6?vec2(.55,.98):vec2(.62,.78);float pg=fract(sd*.823+cl*1.9),pg2=fract(pg*5.7);if(t==1u&&st!=1&&st!=6&&(int(sd)&3)!=1)s=vec2(mix(.46,min(.98,bw*.40),pg),mix(.64,.94,pg2));if(t==3u||t==7u)s=vec2(bw*.40,.80);if(t==4u)s=vec2(.32,.42);if(t==2u){s=vec2(.95,1.08);c.y=1.2;}if(t==5u){s=vec2(bw*.36,.95);c.y=1.55;}
      bool shop=y<gy&&st<5&&(st==1||fract(sd*.291)>.38);/* yokuşta toprağın altında kalan göze dükkân ya da pencere konmaz */if(y<gy&&!cik&&ds<900.){float gz=hgt(P.xz+T.xz*(bw*.5-uv.x)+N.xz*.5)-(P.y-y);if(gz>.9){shop=false;if(gz>1.35)t=0u;}}if(shop){uv.y=y;c=vec2(bw*.5,1.45);s=st==4?vec2(.8,1.0):vec2(bw*.44,1.3);t=9u;}
      /* pencere derinliği: göze göre kaydırılan niş */
      vec3 vt=vec3(dot(V,T),V.y,max(dot(V,N),.12));vec2 of=vt.xy/vt.z*.18*k;float op=t==0u?0.:bx(uv,c,s,px*.5);vec2 u2=uv-of;float in2=t==0u?0.:bx(u2,c,s,px*.5);
      float cor=smoothstep(.22+px,.22-px,abs(uv.y-.02))*(st==1?1.:.35);a=mix(a,mix(base*1.12,vec3(.52,.49,.44),.4)*(.82+.28*ns.a),cor*.55*k);
      if((st==1||st==6)&&op<.5){float sur=bx(uv,c+vec2(0,.05),s+vec2(.16,.2),px*.5);a=mix(a,mix(base*1.22,vec3(.52,.49,.43),.45)*(.80+.3*ns.a),sur*.62*k);}
      if(st>=5){a*=mix(1.,.80+.25*step(.12,fract(y*4.5)),k);}
      /* kaplama: iki renkli mantolama, kat kuşağı, cam mozaik, tuğla, taş zemin kat, ahşap görünümlü pano */
      if(st!=1&&st!=6){float tz=fract(sd*.457+cl*3.17),tk=fract(tz*23.1);vec3 ik=tk<.25?vec3(.17,.17,.18):tk<.45?vec3(.28,.15,.10):tk<.62?vec3(.62,.60,.56):tk<.80?base*.52:mix(base,vec3(.60,.50,.34),.6);float yn2=abs(uv.x-bw*.5);
        if(tz<.24){float sr=step(.5,fract((bay+floor(sd*.13))*.5));float pn=sr*step(0.,y-gy)*smoothstep(-px*.5,px*.5,bw*.5-.16-yn2);a=mix(a,ik*(.88+.2*ns.a),pn*.92);}
        else if(tz<.38){float bd=smoothstep(.62+px*.5,.62-px*.5,uv.y)*step(0.,y-gy);a=mix(a,ik*(.9+.2*ns.a),bd*.85);}
        else if(tz<.50){vec2 mz=vec2(vQ.x,y)/.10;float mk=smoothstep(.06,.02,px);float mh=hash2(ivec2(floor(mz))+4000,5);vec3 mc=mix(ik,base,.45);a=mix(a,mix(mc,mc*(.72+.62*mh),mk)*mix(1.,1.-.35*max(step(.88,fract(mz.x)),step(.88,fract(mz.y))),mk),step(0.,y-gy)*.9);R=.38;}
        else if(tz<.60){vec2 tq=vec2(vQ.x/.24+.5*mod(floor(y/.085),2.),y/.085);float tm=smoothstep(.06,.015,px),td=max(smoothstep(.42,.48,abs(fract(tq.x)-.5)),smoothstep(.36,.46,abs(fract(tq.y)-.5)));vec3 tu=mix(vec3(.25,.115,.075),vec3(.34,.20,.13),tk);tu*=mix(1.,.78+.44*hash2(ivec2(floor(tq))+900,4),tm);a=mix(tu,vec3(.30,.28,.25),td*tm*.8)*(.88+.22*ns.a);}
        else if(tz<.70){float pn=step(abs(yn2-bw*.5),.34)*step(0.,y-gy);vec3 ah=mix(vec3(.24,.13,.07),vec3(.33,.20,.11),hash2(ivec2(int(floor(y/.14))+700,int(bay)),3));a=mix(a,ah*mix(1.,1.-.45*step(.9,fract(y/.14)),smoothstep(.06,.02,px)),pn*.9);}
        if(y<gy&&!cik&&fract(tz*9.3)>.45){vec2 tg=vec2(vQ.x/.9+.5*mod(floor(y/.45),2.),y/.45);float tm=smoothstep(.10,.03,px);vec3 ts=mix(vec3(.33,.30,.26),vec3(.46,.44,.41),tk)*mix(1.,.86+.26*hash2(ivec2(floor(tg))+300,6),tm);ts*=1.-.40*tm*max(step(.96,fract(tg.x)),step(.93,fract(tg.y)));a=ts;}}
      if(t==5u){a=mix(a,base*vec3(1.2,1.1,1.)*.9,.6);ao*=mix(1.,.8,smoothstep(.25,0.,min(uv.x,bw-uv.x))*k);}
      /* yakın plan sıva: denizlik altı akıntı izi, çatlak, dökülüp altından tuğla görünen yer, taneli yüzey */
      {float yk=smoothstep(.07,.015,px)*(1.-op),dk=smoothstep(.24,.06,px)*(1.-op);if(dk>0.){float ey=c.y-s.y-uv.y,ax=texture(uNoise,vec2(vQ.x*2.3+sd*.7,y*.045)).r,yn=t==0u?0.:smoothstep(s.x+.10,s.x-.05,abs(uv.x-c.x))*smoothstep(-.02,.05,ey)*smoothstep(1.7,.05,ey);a*=1.-dk*yn*smoothstep(.36,.72,ax)*(.08+.26*fract(sd*.713));
        vec4 b1=texture(uNoise,vec2(vQ.x,y)/3.7+sd*.13),b2=texture(uNoise,vec2(vQ.x,y)/.83);float es=fract(sd*.713);a*=1.-dk*.10*smoothstep(.45,.75,b1.a)*smoothstep(6.,.5,y+4.*es);a=mix(a,mix(base*1.05,vec3(.42,.41,.39),.25),dk*smoothstep(.80,.815,b1.r)*step(.55,es)*.45);
        float cz=abs(b1.r-.5+(b2.r-.5)*.08);a*=1.-yk*.55*smoothstep(.0055,.0012,cz)*step(.35,es);
        float dok=smoothstep(.72,.735,b1.g*.35+b1.a*.62+.06*b2.r)*step(.72,es);if(dok>0.&&st!=6){vec2 q=vec2(vQ.x/.24+.5*mod(floor(y/.085),2.),y/.085);float dz=max(smoothstep(.42,.48,abs(fract(q.x)-.5)),smoothstep(.36,.46,abs(fract(q.y)-.5)));vec3 tu=mix(vec3(.235,.115,.075),vec3(.30,.165,.11),hash2(ivec2(floor(q))+900,4));a=mix(a,mix(tu,vec3(.27,.25,.22),dz*smoothstep(.05,.015,px)),dok*dk*.9);ao*=1.-.25*dok*dk;}
        if(yk>0.){vec2 e=vec2(.006,0);vec2 bq=vec2(vQ.x,y)/.83;vec2 gd=vec2(texture(uNoise,bq+e).g-b2.g,texture(uNoise,bq+e.yx).g-b2.g)*yk*.42;N=normalize(N-T*gd.x-vec3(0,gd.y,0));a*=mix(1.,.84+.32*b2.g,yk);}}}
      gl=op*in2;ao*=mix(1.,.45,op*(1.-in2)*k);
      vec2 w=(u2-c)/s;float cur=hash2(ivec2(int(bay)+9,int(fl)+90),int(sd)+3);
      vec3 gc=vec3(.035,.045,.055);
#if DET>0
      if(ds<uIc&&gl>.01){ /* ışınla izlenen oda */
        vec3 rd=vec3(-vt.x,-vt.y,vt.z);rd=normalize(vec3(-dot(V,T),-V.y,max(dot(V,N),.02)));vec3 ro=vec3(u2.x,u2.y,0.),bs=vec3(bw,fh,4.2);vec3 tt=(mix(vec3(0),bs,step(0.,rd))-ro)/(rd+1e-5);float th=min(tt.x,min(tt.y,tt.z));vec3 h=ro+rd*th;
        float hs=hash2(ivec2(int(bay)+70,int(fl)+31),int(sd)+8);vec3 wl=mix(vec3(.55,.48,.38),mix(vec3(.45,.5,.45),vec3(.6,.42,.33),fract(hs*9.)),hs);vec3 rc=th==tt.z?wl*(.55+.45*step(.3,abs(h.x/bs.x-.5+hs*.3)*step(1.,h.y)*step(h.y,2.1))):th==tt.y?(rd.y<0.?vec3(.22,.13,.07):vec3(.6)):wl*.75;if(th!=tt.y&&h.y<1.&&fract(hs*5.+h.x*.4)>.45)rc*=mix(vec3(.4,.2,.15),vec3(.3,.35,.4),fract(hs*3.));
        float inl=mix(.055,.0,h.z/bs.z*.5);
         if(t==9u&&st!=4){ /* vitrin: raflar, sıra sıra mal, tavan lambası */
           int ii=int(bay)*3+int(sd);wl=mix(vec3(.62,.58,.50),vec3(.70,.70,.68),hs);rc=th==tt.y?(rd.y<0.?vec3(.32,.29,.25)*(.8+.4*step(0.,(fract(h.x/.6)-.5)*(fract(h.z/.6)-.5))):vec3(.75)):wl;
           vec2 rf=vec2(th==tt.z?h.x:h.z,h.y);if(th!=tt.y&&h.y<2.25){float ra=fract(rf.y/.45),e=smoothstep(.07,.03,ra);vec2 g=vec2(rf.x/.17,rf.y/.45);float q=hash2(ivec2(floor(g))+60,ii);float mk=fract(q*13.7);vec3 mc=mk<.22?vec3(.72,.68,.58):mk<.38?vec3(.46,.10,.07):mk<.52?vec3(.30,.20,.11):mk<.64?vec3(.62,.47,.16):mk<.76?vec3(.13,.19,.29):mk<.88?vec3(.17,.26,.13):vec3(.12);mc*=.75+.5*fract(q*41.);float bo=step(ra,.30+.52*fract(q*17.))*step(.09,ra)*step(abs(fract(g.x)-.5),.40);rc=mix(vec3(.12,.10,.085),mix(mc,vec3(.62,.58,.52),.42),bo);rc=mix(rc,vec3(.55,.50,.44),e);}
           if(th==tt.y&&rd.y>0.)rc+=5.*step(abs(h.x/bs.x-.5),.10);inl=.10;
           /* öndeki alçak teşhir tezgâhı */float zt=.55/max(rd.z,.02),yt=ro.y+rd.y*zt;if(yt<.95&&zt<th){float xx=ro.x+rd.x*zt,q=hash2(ivec2(int(floor(xx/.24))+60,3),ii);rc=yt>.62?mix(vec3(.50,.16,.07),mix(vec3(.55,.42,.14),vec3(.22,.32,.10),fract(q*5.)),fract(q*3.))*step(yt,.70+.25*fract(q*9.)):vec3(.34,.29,.24);inl=.13;}
           em+=rc*mix(.045,.075*step(.42,hash2(ivec2(int(bay),9),int(sd))),uLamp)*gl;}
         gc=rc*inl*(.4+uSunC.g*.25);em+=(t==9u?0.:1.)*warm*rc*on*1.0*(1.3-h.z/bs.z*.6)*gl;gc=mix(gc,vec3(.52,.50,.46)*.35,step(cur,.38)*step(.25,abs(w.x+(cur-.2)*.8)));}
      else
#endif
      {gc=mix(gc,vec3(.20,.19,.175),step(cur,.38)*.6);em=warm*on*gl*.42;}
      float fr=gl*(1.-bx(u2,c,s-vec2(.07,.08),px*.5)*(1.-smoothstep(.05+px*.5,.05-px*.5,abs(u2.x-c.x))));float fh2=fract(sd*.569+cl*2.3);vec3 fc=st==1?vec3(.30,.19,.11):fh2<.50?vec3(.62):fh2<.68?vec3(.20,.115,.07):fh2<.88?vec3(.075,.08,.085):vec3(.34,.22,.12);if(st==6)a=mix(a,vec3(.66),.0);
      if(shop&&st!=4){float tyz=0.,sg=bx(uv,vec2(bw*.5,3.05),vec2(bw*.46,.27),px*.5);vec3 sc=.5+.5*cos(6.28*(hash2(ivec2(int(bay),7),int(sd))+vec3(0.,.33,.67)));{float q=hash2(ivec2(int(bay),11),int(sd))*7.99;sc=q<1.?vec3(.62,.07,.06):q<2.?vec3(.86,.85,.80):q<3.?vec3(.09,.10,.12):q<4.?vec3(.10,.20,.38):q<5.?vec3(.82,.79,.70):q<6.?vec3(.11,.27,.17):q<7.?vec3(.38,.10,.09):vec3(.72,.55,.20);sc*=.78+.35*ns.a;}{float ti=floor(hash2(ivec2(int(bay),13),int(sd))*31.99),wt=min(bw*.44,2.05);vec2 tu=vec2((uv.x-bw*.5)/wt*.5+.5,(3.05-uv.y)/.52+.5);float tx=step(abs(tu.x-.5),.5)*step(abs(tu.y-.5),.49)*texture(uTab,vec2(tu.x,(ti+clamp(tu.y,.04,.96))/32.)).r;vec3 zc=sc*.36;tyz=tx;a=mix(a,mix(zc,dot(sc,vec3(.3,.6,.1))>.6?vec3(.045,.05,.10):vec3(.78),tx),sg*k);}float op=step(.42,hash2(ivec2(int(bay),9),int(sd)));{/* ışıklı tabela: renkli zemin, parlak yazı */float ko=step(.6,dot(sc,vec3(.3,.6,.1)));em+=mix(mix(sc*.10+.004,vec3(1.,.90,.72)*.12,ko),mix(vec3(1.,.93,.80)*.62,vec3(.004,.004,.01),ko),tyz)*sg*uLamp*op;}em+=gl*uLamp*mix(vec3(1.,.70,.40),vec3(.85,.88,.9),step(.8,fract(sd*.77)))*mix(.03,.30,op)*(ds<uIc?.16:1.);}
      a=mix(a,gc,gl);a=mix(a,fc,fr*k);R=mix(R,.07,gl*(1.-fr));
      if(t==2u||t==7u){float b=step(uv.y,1.02);float rl=t==7u?1.:max(smoothstep(.03+px*.4,.03-px*.4,abs(fract(uv.x/.13)-.5)*.13),smoothstep(.05+px,.05-px,abs(uv.y-1.)));rl=mix(.4,rl,smoothstep(.12,.03,px));float yk=smoothstep(uDet*.86,uDet,ds);b*=t==2u?yk:1.;a=mix(a,t==7u?base*1.1:vec3(.10),b*rl*k*.9);float sl=smoothstep(.11+px,.11-px,abs(uv.y));a=mix(a,vec3(.55,.53,.5),sl*k);ao*=mix(1.,.62,smoothstep(.9,0.,fh-uv.y)*k);gl*=1.-b*rl;em*=1.-b*rl*.8;}
      if(t==6u){float b=bx(uv,vec2(bw*.5+.2,.42),vec2(.42,.28),px*.5);a=mix(a,vec3(.60),b*k);gl*=1.-b;}
      /* uzaktan: pencere ortalaması */
      if(k<1.){float av=t==0u?0.:s.x*s.y*4./(bw*fh);vec3 fa=mix(base*.96,vec3(.085,.10,.12),clamp(av,.14,.34));fa*=mix(1.,.80+.34*smoothstep(.12,.34,abs(uv.y/fh-.5)),smoothstep(7.,2.2,px));a=mix(fa,a,k);em=mix(warm*uLamp*.13*(.18+2.4*step(lit0,.34)),em,k);R=mix(.62,R,k);}
      if(top<.35&&vB.w<.3)a=mix(a,vec3(.6,.57,.52),.5);}
  }
  {float s=scar(P);a*=1.-s*.94;em*=1.-s;R=mix(R,1.,s);m*=1.-s;}
  R=mix(R,R*.45,uWet*smoothstep(.4,.9,N.y));a*=1.-uWet*.22;
  float sh=shadow(P,N)*cloudSh(P);vec3 c=lit(P,N,V,a,R,m,ao,sh)+em*1.15*step(.02,uLamp);
  c=mix(vec3(.010,.013,.018)*(1.-.93*uNight+uSunC.g*.6),c,vR);
  O=vec4(air(c,P),1.);}`,{map:1,u:this.uf});
    /* uzak şehir: kaplama okumadan, ortalama cephe rengiyle; ufka kadar bina bunun sayesinde ucuz */
    this.mu=mat(VS+PAL+KIR+`out vec3 vP;flat out vec3 vW,vT;flat out vec2 vO;out float vY;flat out float vH,vR;
void main(){${PLACE.replace('vec3 l=position;','vec3 l=position;{vec2 e=uCam.xz-org.xz-vec2(A.x-64.,A.y-64.);l.x*=e.x*cs+e.y*sn<0.?-1.:1.;l.z*=-e.x*sn+e.y*cs<0.?-1.:1.;}')}
  int st=int(aC.x+.5)&7;float sd=aC.y,cl=fract(aC.z/255.*7.31+sd*.137),hist=st==1?1.:0.;vec3 base=(st==6?yal(cl):pal(cl,hist))*(.90+.30*fract(sd*.713)),q2=satl(org.xz+vec2(A.x-64.,A.y-64.),0.);bool sac;
  float dil=fract(sd*.291+.13);vec3 tc=mix(mix(vec3(.090,.150,.190),vec3(.250,.290,.315),fract(sd*.17)),vec3(.230,.210,.175),step(.88,fract(sd*.61))),fc2=dil<.30?mix(vec3(.30),vec3(.50),fract(sd*.53)):dil<.55?vec3(.60,.59,.56):dil<.80?mix(vec3(.56,.52,.45),vec3(.62,.61,.59),fract(sd*.53)):vec3(.10,.105,.11);
  vW=st==2?mix(tc,fc2,dil<.30?.17:dil<.55?.40:dil<.80?.34:.22):st==3?base*.80+.06:mix(base*.96,vec3(.085,.10,.12),st==1?.20:.27);
  float l2=dot(q2,vec3(.3,.6,.1));vT=B.w>.3?kir(sd,cl,q2,sac)*1.02:st==3?q2*1.12:mix(mix(vec3(.25,.24,.222),vec3(.345,.335,.312),fract(sd*.29))*clamp(l2/.16,.7,1.35),q2*1.1,B.x>30.?.80:.30)*.95;
  vO=vec2(st==2?1.:0.,sd);vP=P;vY=q.y;vH=hh;vR=modelMatrix[0][0];gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
`in vec3 vP;flat in vec3 vW,vT;flat in vec2 vO;in float vY;flat in float vH,vR;
void main(){vec3 P=vP,V=uCam-P;float ds=length(V);V/=ds;vec3 N=normalize(cross(dFdx(P),dFdy(P)));if(dot(N,V)<0.)N=-N;float px=ds/uRes.y*1.35;bool tp=N.y>.25;vec3 a=tp?vT:vW;float ao=1.;
  if(!tp){ao=mix(.42,1.,smoothstep(0.,19.,vY));/* kat çizgileri çözünürlük yettikçe */float f=abs(fract((vY-3.5)/3.05)-.5);a*=mix(1.,.72+.56*smoothstep(.12,.34,f),smoothstep(5.5,1.8,px));a*=mix(.80,1.,smoothstep(0.,7.,vY));}
  a*=1.-uWet*.22;float nl=max(dot(N,uSun),0.),cs=cloudSh(P);vec3 c=a*(uSunC*nl*cs+ambient(N)*ao);
  if(vO.x>.5&&!tp){float f=.04+.96*pow(1.-max(dot(N,V),0.),5.);c+=skyL(reflect(-V,N),2.5)*f*.6;}
  if(uLamp>.02&&!tp)c+=vec3(1.,.68,.38)*uLamp*.13*(.18+1.1*fract(vO.y*.37))*.55;
  c=mix(vec3(.010,.013,.018)*(1.-.93*uNight+uSunC.g*.6),c,vR);O=vec4(air(c,P),1.);}`,{map:1,side:T.DoubleSide});
    this.mz=mat(VS+`invariant gl_Position;void main(){${PLACE}gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,'void main(){O=vec4(1);}',{colorWrite:false});
    this.ms=mat(VS+`void main(){${PLACE}gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(gr<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,'void main(){O=vec4(1);}',{colorWrite:false,side:T.DoubleSide});
    this.sph=new T.Sphere();this.fru=new T.Frustum();this.pm=new T.Matrix4()}
  /* bir parça şehir kur: konum, boy ve kat gerçek; önem sırası küçük olan uzaktan da görünür */
  /* parça parça üretim: her yield'de süre dolduysa kalan iş sonraki kareye kalır */
  make(ci,cj){const g=this.gen(ci,cj);let r;do r=g.next();while(!r.done);return r.value}
  *gen(ci,cj,uzak=0){const x0=ci*CH-HALF,z0=cj*CH-HALF,A=[],mos=[],k=(cj>>2)*14+(ci>>2),t=this.yer.get(k);let ymax=0;
    const near=(x,z,r)=>{for(const h of this.holes)if((x-h[0])**2+(z-h[1])**2<(h[2]+r)**2)return 1;return 0};
    if(t){const q=(cj&3)*4+(ci&3);
      for(let i=t.off[q],e=t.off[q+1];i<e;i++){if(!(i&31))yield;const lx=(t.xl[i]|t.xh[i]<<8)*.5,lz=(t.zl[i]|t.zh[i]<<8)*.5,x=x0+lx,z=z0+lz;let w=2*Math.exp(t.w[i]*.0195),d=2*Math.exp(t.d[i]*.0195),rot=t.rot[i]/256*Math.PI/2;const m=Math.min(w,d);if(w*d<16||near(x,z,m*.3)||pistte(x,z,12+Math.max(w,d)*.5,130+Math.max(w,d)*.5))continue;
        const c=Math.cos(rot),s=Math.sin(rot),a=w/2,b=d/2,st=t.st[i]&7,L=t.lev[i],lev=L<=180?L/3:60+(L-180)*.6,r=hash(i,k,3),sd=(hash(i,k,5)*255)|0;
        const y=Math.max(.3,Math.min(H(x,z),H(x+c*a-s*b,z+s*a+c*b),H(x+c*a+s*b,z+s*a-c*b),H(x-c*a-s*b,z-s*a+c*b),H(x-c*a+s*b,z-s*a-c*b)));
        const h=st===2?lev*3.7:st===3?lev*3.05+3:lev*3.05+3.9,rh=t.st[i]&8?clamp(m*.28,1.3,3.4)*(.8+r*.4):st===3&&r<.5&&h<22?Math.min(m*.07,2.6):0;
        const put=(X,Z,Y,w,d,h,rh,st,sd,im)=>{let q=rot;if(w<d){const t=w;w=d;d=t;q+=Math.PI/2}A.push([X,Z,Y,q,w,d,h,rh,st,sd,im])};put(lx,lz,y,w,d,h,rh,st,sd,w*d*(4+h));if(y+h>ymax)ymax=y+h;
        /* çatı katı, asansör kulesi, klima dairesi */
        if(!uzak&&!rh&&h>9&&m>9&&st!==3&&r>.3){const e=st===2?.5:.26+r*.12,u=(hash(i,k,6)-.5)*w*.4,v=(hash(i,k,7)-.5)*d*.3;put(lx+u*c-v*s,lz+u*s+v*c,y+h,w*e,d*e,st===2?5.6:2.7,0,st===2?3:0,sd,w*d*1.4)}}
      const X0=(ci&3)*CH,Z0=(cj&3)*CH;for(const m of t.mos){if(m[0]<X0||m[1]<Z0||m[0]>=X0+CH||m[1]>=Z0+CH)continue;const x=t.x+m[0],z=t.z+m[1];if(near(x,z,8))continue;const r=m[3]*.5,y=Math.max(.3,Math.min(H(x,z),H(x+r,z),H(x-r,z),H(x,z+r),H(x,z-r)));mos.push([x,y,z,Math.PI/2-m[2],clamp(m[3]/21,.45,1.9),hash(m[0]|0,m[1]|0,8)])}}
    /* 2 m'lik doluluk ızgarası: hangi yüz sokağa açık; açık yüze Boğaz kentinin alışık olduğu üst kat çıkması */
    if(!uzak){const G=this.occ||(this.occ=new Uint16Array(512*512));G.fill(0);const N0=A.length;yield;for(let i=0;i<N0;i++){const e=A[i];if(!(i&63))yield;if(e[6]<4)continue;const c=Math.cos(e[3]),s=Math.sin(e[3]),a=e[4]/2,b=e[5]/2,X=Math.abs(a*c)+Math.abs(b*s),Z=Math.abs(a*s)+Math.abs(b*c),x0=Math.max(0,(e[0]-X)>>1),x1=Math.min(511,(e[0]+X)>>1),z0=Math.max(0,(e[1]-Z)>>1),z1=Math.min(511,(e[1]+Z)>>1);for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const dx=x*2+1-e[0],dz=z*2+1-e[1];if(Math.abs(dx*c+dz*s)<a+.4&&Math.abs(-dx*s+dz*c)<b+.4)G[z*512+x]=i+1}}
      for(let i=0;i<N0;i++){if(!(i&63))yield;const e=A[i],c=Math.cos(e[3]),s=Math.sin(e[3]),a=e[4]/2,b=e[5]/2;let op=0,fr=[];for(let f=0;f<4;f++){let ok=1;const W=f&1?b:a,E=f&1?a:b;for(const u of[-.7,0,.7])for(const o of[1.9,3.6]){const v=u*W,q=E+o,lx=f===0?v:f===1?q:f===2?-v:-q,lz=f===0?q:f===1?-v:f===2?-q:v,X=(e[0]+lx*c-lz*s)>>1,Z=(e[1]+lx*s+lz*c)>>1;if(X<0||Z<0||X>511||Z>511)continue;const g=G[Z*512+X];if(g&&g!==i+1)ok=0}if(ok){op|=1<<f;fr.push(f)}}e[11]=op;
        const st=e[8],h=e[6];if(st>1||h<9||h>34||!fr.length||e[7]&&st===1&&e[9]%3===0)continue;if((e[9]*37&255)>150)continue;const f=fr[e[9]%fr.length],W=f&1?e[5]:e[4],E=(f&1?e[4]:e[5])/2;if(W<6.5||W>30)continue;const nb=Math.floor(W/3.05+.5),nn=Math.max(2,Math.round(nb*(.55+(e[9]&3)*.13))),w=nn*W/nb,o=1.1,lx=f===0?0:f===1?E+.25:f===2?0:-E-.25,lz=f===0?E+.25:f===1?0:f===2?-E-.25:0,H2=h-3.5-(e[7]?.45:0);
        e[11]|=16|f<<5;const L=w,D=o*2-.5+.0;let q=e[3]+[0,-Math.PI/2,Math.PI,Math.PI/2][f];A.push([e[0]+lx*c-lz*s,e[1]+lx*s+lz*c,e[2]+3.5,q,L,D,H2,0,st|8,e[9],e[10]*.8,1,e[12]=hash(e[0]*8|0,e[1]*8|0,3)*255])}}
    for(let i=0;i<A.length;i++)if(A[i][12]==null)A[i][12]=hash(A[i][0]*8|0,A[i][1]*8|0,3)*255;
    yield;A.sort((a,b)=>b[10]-a[10]);yield;const n=A.length,op=new Uint8Array(n),a=new Uint16Array(n*4),b=new Uint16Array(n*4),c=new Uint8Array(n*4);
    for(let i=0;i<n;i++){if(!(i&511))yield;const e=A[i],j=i*4;op[i]=e[11]||0;a[j]=clamp(e[0]+64,0,2047)*32;a[j+1]=clamp(e[1]+64,0,2047)*32;a[j+2]=(e[2]+120)*64;a[j+3]=(((e[3]/(2*Math.PI))%1+1)%1)*65535;b[j]=Math.min(e[4],1000)*64;b[j+1]=Math.min(e[5],1000)*64;b[j+2]=Math.min(e[6],1000)*64;b[j+3]=e[7]*64;c[j]=e[8];c[j+1]=e[9];c[j+2]=e[12];c[j+3]=i/n*255}
    yield;const o2={ci,cj,x:x0,z:z0,n,a,b,c,op,rv:0,mos,top:ymax,uzak};
    if(n){const mk=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',this.u.p);g.setAttribute('face',this.u.k);g.setIndex(this.idx||(this.idx=new T.BufferAttribute(new Uint16Array(this.u.id),1)));return g},g=mk(),ga=new T.InstancedBufferAttribute(a,4),gb=new T.InstancedBufferAttribute(b,4),gc=new T.InstancedBufferAttribute(c,4);
      g.setAttribute('aA',ga);g.setAttribute('aB',gb);g.setAttribute('aC',gc);g.instanceCount=n;const g2=new T.InstancedBufferGeometry();g2.setAttribute('position',this.us.p);g2.setAttribute('face',this.us.k);g2.setIndex(this.us.id);g2.setAttribute('aA',ga);g2.setAttribute('aB',gb);g2.setAttribute('aC',gc);
      const g3=new T.InstancedBufferGeometry();g3.setAttribute('position',this.uf3.p);g3.setAttribute('face',this.uf3.k);g3.setIndex(this.uf3.id);g3.setAttribute('aA',ga);g3.setAttribute('aB',gb);g3.setAttribute('aC',gc);const me=o2.me=new T.Mesh(g,this.m),sh=o2.sh=new T.Mesh(g2,this.ms);for(const q of[me,sh]){q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorld.identity();q.matrixWorld.elements[12]=x0;q.matrixWorld.elements[14]=z0;q.visible=false}sh.layers.enable(1);sh.layers.enable(2);const mf=o2.mf=new T.Mesh(g3,this.mu),mz=o2.mz=uzak?null:new T.Mesh(g,this.mz);for(const q of[mf,mz])if(q){q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorld=me.matrixWorld;q.visible=false;this.g.solid.add(q)}if(mz)mz.renderOrder=-5;this.g.solid.add(me);this.g.shA.add(sh)}
    this.total+=n;return o2}
  drop(k){const c=this.ch.get(k);if(c.me){this.g.solid.remove(c.me,c.mf);if(c.mz)this.g.solid.remove(c.mz);this.g.shA.remove(c.sh);c.me.geometry.dispose();c.mf.geometry.dispose();c.sh.geometry.dispose()}this.total-=c.n;this.ch.delete(k);this.dirtyM=1}
  /* yakından uzağa üret; bütçe: bu karede en çok kaç parça */
  stream(x,z,budget=1,ms=6){const cx=Math.floor((x+HALF)/CH),cz=Math.floor((z+HALF)/CH),r=Math.ceil(this.R/CH)+1;if(cx!==this.cx||cz!==this.cz||!this.todo){this.cx=cx;this.cz=cz;this.todo=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=cx+i,b=cz+j;if(a<0||b<0||a>=CN||b>=CN)continue;const d=Math.hypot(i,j)*CH;const v=this.ch.get(b*CN+a),uz=d>this.yk+CH*2.2?1:0;if(d<this.R+CH&&(!v||v.uzak&&!uz)&&this.cur?.k!==b*CN+a)this.todo.push([d+(v?2500:0),a,b,uz])}this.todo.sort((a,b)=>b[0]-a[0]);
      for(const[k,c]of this.ch)if(Math.hypot(c.ci-cx,c.cj-cz)*CH>this.R+CH*2.5)this.drop(k)}
    const t=performance.now(),T=this.todo;let i=T.length-1;while(budget>0){if(!this.cur){for(;i>=0;i--){const[,a,b]=T[i];if(this.yer.ok((b>>2)*14+(a>>2)))break}if(i<0)break;const[,a,b,uz]=T[i];T.splice(i--,1);this.cur={k:b*CN+a,g:this.gen(a,b,uz)}}let r;do r=this.cur.g.next();while(!r.done&&performance.now()-t<ms);if(!r.done)break;{const e=this.ch.get(this.cur.k);if(e){r.value.rv=e.rv;this.drop(this.cur.k)}}this.ch.set(this.cur.k,r.value);this.cur=null;this.dirtyM=1;budget--;if(performance.now()-t>ms)break}return T.length+(this.cur?1:0)}
  /* bakılan taraf ayrıntılı çizilir, arkada kalan yalnızca gölgesini bırakır */
  tick(dt,cam){this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fru.setFromProjectionMatrix(this.pm);const C=U.uCam.value;let dr=0;this.vis=0;
    for(const c of this.ch.values()){if(!c.me)continue;const X=c.x+CH/2,Z=c.z+CH/2,d=Math.max(0,Math.hypot(X-C.x,Z-C.z)-CH*.6);this.sph.center.set(X,c.top*.5,Z);this.sph.radius=760+c.top*.5;const see=d<this.R&&this.fru.intersectsSphere(this.sph);
      if(see||!this.shade)c.rv=this.shade?clamp(c.rv+dt*2.2):1;const f=clamp(1.55-d/this.R*1.25)*Math.min(1,(this.uz*1.7/Math.max(d,1))**.8+.02),fr=f>=1?1.2:f;{const on=see&&f>0,uz=c.uzak||d>this.uz;c.me.visible=on&&!uz;c.mf.visible=on&&uz;if(c.mz)c.mz.visible=on&&d<420}if(see){const e=c.me.matrixWorld.elements;const fq=fr*(c.rv<1?c.rv*(2-c.rv):1);e[0]=1;e[5]=fq;{const n=Math.max(1,Math.ceil(c.n*Math.min(1,fq)));if(c.mf.visible)c.mf.geometry.instanceCount=n;else c.me.geometry.instanceCount=n;dr+=n}this.vis++}}
    this.drawn=dr}
  /* uzak gölge haritasına yalnız görüş alanına gölgesi düşebilecek parçalar girer */
  shadowSet(i,f,r){for(const c of this.ch.values()){if(!c.sh)continue;const X=c.x+CH/2,Z=c.z+CH/2,d=Math.hypot(X-f.x,Z-f.z);let on=d<(i?r+CH*.6:r*1.2+CH*.75);if(on&&i&&d>1500){this.sph.center.set(X,c.top*.5,Z);this.sph.radius=1150;on=this.fru.intersectsSphere(this.sph)}c.sh.visible=on;if(on){const hf=this.g.hafif,fr=i===1?(d<1600?(hf?.5:.62):hf?.3:.40):1.2;c.sh.matrixWorld.elements[5]=fr;c.sh.geometry.instanceCount=Math.max(1,Math.ceil(c.n*Math.min(1,fr)))}}}
  /* çarpışma: p noktası r yarıçapla bir binanın içinde mi; en yakın duvara uzaklığı da verir */
  hit(x,y,z,r=0,o={}){o.d=1e9;const i0=Math.floor((x+HALF-60)/CH),i1=Math.floor((x+HALF+60)/CH),j0=Math.floor((z+HALF-60)/CH),j1=Math.floor((z+HALF+60)/CH);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=this.ch.get(j*CN+i);if(!c||y>c.top+60)continue;const a=c.a,b=c.b,X=(x-c.x+64)*32,Z=(z-c.z+64)*32;
      for(let k=0,n=c.n*4;k<n;k+=4){const dx=X-a[k],dz=Z-a[k+1];if(dx>1900||dx<-1900||dz>1900||dz<-1900)continue;const w=b[k]/128,d=b[k+1]/128,rr=w+d+60,ex=dx/32,ez=dz/32;if(ex*ex+ez*ez>rr*rr)continue;
        const t=a[k+3]/65535*Math.PI*2,cs=Math.cos(t),sn=Math.sin(t),u=Math.abs(ex*cs+ez*sn)-w,v=Math.abs(-ex*sn+ez*cs)-d,h=y-(a[k+2]/64-120+(b[k+2]+b[k+3]*.5)/64),q=Math.max(u,v,h),dist=q>0?Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(h,0)):q;if(dist<o.d){o.d=dist;o.h=h}}}
    this.anit?.hit(x,y,z,r,o);
    /* mahalle camisi: gövde, kubbe, minare */
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=this.ch.get(j*CN+i);if(c)for(const m of c.mos){const X=x-m[0],Z=z-m[2],k=m[4];if(X*X+Z*Z>1600*k*k)continue;const cs=Math.cos(m[3]),sn=Math.sin(m[3]),u=(X*cs-Z*sn)/k,v=(X*sn+Z*cs)/k,h=(y-m[1])/k,R=Math.hypot(u,v),mn=Math.min(Math.hypot(u-11.6,v+10),m[5]<.34?Math.hypot(u+11.6,v+10):99);for(const[a,b]of[[Math.max(Math.abs(u),Math.abs(v))-10,h-11.8],[R-5.6,h-19],[mn-1.2,h-34]]){const q=a>0||b>0?Math.hypot(Math.max(a,0),Math.max(b,0)):Math.max(a,b);if(q*k<o.d){o.d=q*k;o.h=b*k}}}}
    /* depo, direk, su kulesi */
    const L=this.cyl.get(this.yer.at(x,z));if(L)for(const q of L){const d=Math.max(Math.hypot(x-q[0],z-q[1])-q[2],y-q[3]);if(d<o.d){o.d=d;o.h=y-q[3]}}
    return o.d<r}
}
