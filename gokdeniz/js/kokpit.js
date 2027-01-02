// Kokpit: göz hizasında modellenmiş pano, çalışan gösterge ekranları (uydu haritası, suni ufuk, motor), ön cam çerçevesi ve HUD camı.
// Ölçüler metre, başlangıç noktası pilotun gözü; -z ileri, +y yukarı.
import * as T from './lib/three.module.min.js';
import {mat,mats} from './glsl.js';
import {Build} from './build.js';
import {clamp} from './map.js';
const DAR={w:.50,y:-.205,z:-.60,far:-1.02,drop:.085,mx:[-.215,0,.215],mw:.17,mh:.165,my:-.325,ek:[0,1,2],arch:{w:.505,h:.67,z0:-.93,z1:-.69,r:.021},hud:1,mir:1};
const TIP={hurkus:DAR,hurjet:{...DAR,arch:{w:.515,h:.68,z0:-.98,z1:-.70,r:.024}},f16:{...DAR,arch:null,mir:0,mx:[-.19,.19],mw:.18,mh:.18,ek:[0,2],orta:1,hud:1.15},
  kaan:{...DAR,arch:{w:.54,h:.70,z0:-1.02,z1:-.72,r:.030},mx:[-.262,0,.262],mw:.255,mh:.175,mir:0,tek:1},
  a400m:{w:1.22,y:-.27,z:-.86,far:-1.36,drop:.10,mx:[-.60,-.30,0,.30,.60],mw:.235,mh:.20,my:-.45,ek:[1,0,2,0,1],genis:1,hud:0}};TIP.b747=TIP.a400m;TIP.b2=TIP.a400m;TIP.f22={...TIP.kaan,arch:null};TIP.a10=TIP.hurjet;TIP.sr71={...DAR,arch:{w:.47,h:.50,z0:-.92,z1:-.68,r:.03}};
/* pano, siperlik, yan konsollar, çerçeve */
function govde(o){const b=new Build();b.C=[0,0,0,0];const koyu=()=>b.s('#22262a',.92,0,0),pan=()=>b.s('#343a3e',.72,.05,0),w=o.w;
  koyu().sheet(22,8,(u,v)=>{const x=(u-.5)*2,k=Math.abs(x);return[x*w*(1-.10*v),o.y-o.drop*v-.055*k*k*k+(o.genis?0:.018*Math.exp(-x*x*18)),o.z+(o.far-o.z)*v+.03*k*k]});
  b.tube(Array.from({length:23},(_,i)=>{const x=(i/22-.5)*2,k=Math.abs(x);return[x*w,o.y-.012-.055*k*k*k+(o.genis?0:.018*Math.exp(-x*x*18)),o.z+.004+.03*k*k]}),.014,8);
  const pz=t=>o.z-.018+.055*t,py=t=>o.y-.018-.42*t;pan().sheet(12,4,(u,v)=>{const x=(u-.5)*2;return[x*w,py(v)-.055*Math.abs(x)**3*(1-v),pz(v)+.03*x*x]},{inv:1});
  /* ekran çerçeveleri ve düğmeler */
  const tl=-.138,pt=y=>pz((o.y-.018-y)/.42);if(o.tek)b.at(0,o.my,pt(o.my)+.001,0,q=>q.s('#0c0e10',.35,.2,0).box(.80,o.mh+.035,.012,0,-(o.mh+.035)/2,0),1,1,1,tl);
  o.mx.forEach(x=>{b.at(x,o.my,pt(o.my)+.004,0,q=>{if(!o.tek)q.s('#121517',.5,.1,0).box(o.mw+.034,o.mh+.034,.014,0,-(o.mh+.034)/2,0);if(!o.tek)for(let i=0;i<5;i++)for(const s of[-1,1]){const e=(i-2)*o.mw*.19;q.s('#5a6266',.6,.1,0).box(.012,.007,.006,e,s*(o.mh/2+.009)-.0035,.010);q.box(.007,.012,.006,s*(o.mw/2+.009),e-.006,.010)}},1,1,1,tl)});
  if(o.orta)b.at(0,o.my-.01,pt(o.my)+.006,0,q=>{q.s('#1a1e20',.6,.1,0).box(.12,.19,.014,0,-.095,0);for(let j=0;j<4;j++)for(let i=0;i<3;i++)q.s(j===3&&i===1?'#c9402e':'#737c80',.6,.1,0).box(.024,.02,.008,(i-1)*.034,.05-j*.036,.010)},1,1,1,tl);
  /* uyarı ışıkları ve yuvarlak yedek göstergeler */
  for(const s of[-1,1]){b.at(s*(o.genis?.92:.385),o.my+.03,pt(o.my)+.012,0,q=>{q.s('#0e1012',.4,.3,0).at(0,0,0,0,e=>e.lathe([[0,0],[.036,0],[.036,.006],[.030,.006],[.030,.002],[0,.002]],20),1,1,1,Math.PI/2)},1,1,1,tl);b.at(s*(o.genis?1.0:.40),o.my+.10,pt(o.my+.07)+.012,0,q=>{q.s(s<0?'#ffb02e':'#46d08a',.5,0,4).box(.026,.010,.004)},1,1,1,tl)}
  /* yan konsollar: uçuş yönünde daralan omuz hattı */
  const X=z=>o.genis?1.24-.10*clamp(-z/1.3):.535-.05*clamp(-z/1.0);for(const s of[-1,1]){const f=(u,v)=>{const z=.7-1.66*v*(o.genis?1.2:1),x=X(z),P=[[x+.16,o.y-.06],[x+.03,o.y+.012],[x,o.y],[x-.02,o.y-.05],[x-.015,o.y-.22],[x-.13,o.y-.235],[x-.15,o.y-.7]],i=Math.min(5,Math.floor(u*6)),t=u*6-i;return[s*(P[i][0]+(P[i+1][0]-P[i][0])*t),P[i][1]+(P[i+1][1]-P[i][1])*t,z]};pan().sheet(12,14,f,{inv:s>0?0:1});
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)b.s(i===1&&j?'#b8432f':'#8d9599',.55,.1,0).box(.018,.014,.018,s*(X(0)-.055-j*.035),o.y-.226,-.12-i*.075)}
  koyu().box(o.genis?2.4:1.0,.04,2.2,0,o.y-.78,-.2);
  b.s('#1a1d1f',.9,0,0).box(.50,.95,.10,0,-.80,.30,.86,1);b.s('#23282b',.8,0,0).box(.24,.20,.09,0,.0,.27,.8,1);
  /* ön cam yayı */
  const a=o.arch;if(a){b.s('#1d2124',.62,.25,0);const pts=Array.from({length:29},(_,i)=>{const t=i/28*Math.PI,s=Math.sin(t);return[Math.cos(t)*a.w*(1-.04*s),o.y-.02+Math.pow(s,.82)*a.h,a.z0+(a.z1-a.z0)*Math.pow(s,.9)]});b.tube(pts,a.r,8);b.s('#0f1112',.9,0,0).tube(pts.map(p=>[p[0]*.955,p[1]-.012,p[2]+.012]),a.r*.5,6);
    if(o.mir)for(const t of[-.62,0,.62]){const c=Math.sin(t),s=Math.cos(t);b.at(c*a.w*.86,o.y-.02+Math.pow(s,.82)*a.h*.93,a.z1-.02-(1-s)*.1,0,q=>{q.s('#181b1d',.5,.2,0).box(.115,.042,.014,0,-.021,-.008);q.s('#c9d2d6',.05,1,0).box(.103,.032,.004,0,-.016,.001)},1,1,1,.10,-t*.72)}}
  if(o.genis){b.s('#2a2f32',.7,.1,0);for(const s of[-1,1]){b.tube([[s*.60,o.y-.05,-1.36],[s*.56,.62,-1.02]],.034,8);b.tube([[s*1.20,o.y-.05,-.86],[s*1.06,.62,-.62]],.036,8);b.tube([[s*1.20,o.y-.05,-.20],[s*1.06,.62,-.10]],.036,8)}b.tube([[-1.1,.58,-.62],[-.56,.60,-1.02],[.56,.60,-1.02],[1.1,.58,-.62]],.05,8);b.s('#2f3538',.75,.05,0).box(1.0,.05,.6,0,.60,-.72);for(let i=0;i<8;i++)for(let j=0;j<3;j++)b.s((i*3+j)%7===0?'#46d08a':'#7d868a',.6,.1,(i*3+j)%7===0?4:0).box(.034,.012,.02,(i-3.5)*.095,.592,-.56-j*.1)}
  if(o.hud){const h=o.hud,x=.098*h,z=o.z-.05;b.s('#15181a',.6,.2,0).box(.17*h,.05,.15,0,o.y-.02,z-.05,.9,1);b.s('#1b1f21',.4,.5,0);for(const s of[-1,1])b.tube([[s*x,o.y+.01,z+.01],[s*x,o.y+.12*h,z],[s*x*.96,o.y+.205*h,z-.008]],.0042,6);b.tube(Array.from({length:9},(_,i)=>{const t=i/8*Math.PI;return[Math.cos(t)*x*.96,o.y+.205*h+Math.sin(t)*.012,z-.008]}),.003,5)}
  return b.geo()}
const VS=`in vec4 col,mt;out vec3 vP,vN,vO;out vec4 vC;flat out vec4 vT;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vO=position;vC=vec4(col.rgb*col.rgb,col.a);vT=mt;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS=`in vec3 vP,vN,vO;in vec4 vC;flat in vec4 vT;uniform float uE;
void main(){vec3 P=vP,N=normalize(vN),V=normalize(uCam-P);if(!gl_FrontFacing)N=-N;int k=int(vT.z+.5);vec3 a=vC.rgb,em=vec3(0);float R=vT.x/255.,m=vT.y/255.;
  float n=texture(uNoise,vO.xz*7.+vO.y*5.).r,n2=texture(uNoise,vO.xy*1.3+vO.z).a;a*=.74+.42*n+.14*n2;R=clamp(R+(n-.5)*.2,.05,1.);float ao=mix(.30,1.,smoothstep(-.62,-.18,vO.y));
  if(k==4)em=vC.rgb*uE*mix(.16,.22,uNight);
  /* ekranların pano üstüne ve pilotun çevresine düşen ışığı */
  em+=a*vec3(.35,.75,.80)*uE*uNight*.035*smoothstep(-.16,-.36,vO.y)*smoothstep(.55,.0,abs(vO.x)-.2);
  float sh=shadow(P,N)*cloudSh(P);O=vec4(lit(P,N,V,a,R,m,ao,sh)+em,0.);}`;
const SVS=`out vec2 vU;out vec3 vP,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
/* gösterge ekranları */
const SFS=`in vec2 vU;in vec3 vP,vN;uniform int uK;uniform vec4 uPl,uAt,uGa;uniform float uE,uEn;
float hat(float d,float w,float px){return smoothstep(w+px,w-px,abs(d));}
float seg(float a,float lo,float hi){return step(lo,a)*step(a,hi);}
vec3 saat(vec2 q,float f,vec3 col,float px){float r=length(q),a=atan(q.x,q.y)/PI;vec3 c=vec3(0);float g=seg(a,-.75,.75);c+=vec3(.10,.16,.17)*hat(r-.86,.07,px)*g;c+=col*hat(r-.86,.07,px)*seg(a,-.75,-.75+1.5*f);float t=abs(fract((a+.75)*6.6667)-.5);c+=vec3(.75)*hat(r-.70,.05,px)*smoothstep(.46,.5,t)*g;vec2 d=vec2(sin((-.75+1.5*f)*PI),cos((-.75+1.5*f)*PI));float l=abs(q.x*d.y-q.y*d.x);c=mix(c,vec3(.96),smoothstep(.025+px,.025-px,l)*step(0.,dot(q,d))*step(r,.66));c=mix(c,vec3(.5),smoothstep(.09,.07,r));return c;}
void main(){vec2 p=(vU*2.-1.)*vec2(uEn,1.);float px=max(fwidth(p.y),.002)*.9;vec3 c=vec3(.006,.014,.017);
  if(uK==0){float S=2300.,sy=sin(uPl.z),cy=cos(uPl.z);vec2 o=p-vec2(0,-.36),w=uPl.xy+vec2(cy,-sy)*o.x*S+vec2(-sy,-cy)*o.y*S;vec3 m=satl(w,1.);float s=shr(w);m=mix(pow(m*1.7,vec3(1.15)),vec3(.010,.065,.095),smoothstep(-9.,9.,s));m+=vec3(.30,.55,.55)*smoothstep(20.,0.,abs(s))*.55;c=m;float e=length(o);c=mix(c,vec3(.45,.95,.88),(hat(e-.5,.004,px)+hat(e-1.,.004,px))*.55);float a=atan(o.x,o.y)/PI;c=mix(c,vec3(.45,.95,.88),hat(e-1.03,.03,px)*smoothstep(.44,.5,abs(fract((a-uPl.z/PI)*18.)-.5))*.8);
    c=mix(c,vec3(1.,.85,.4),hat(o.x,.004,px)*step(.1,o.y)*step(fract(o.y*7.),.55)*.6);float t=max(abs(o.x)*1.7+o.y*.8-.045,-o.y-.05-abs(o.x)*.0);c=mix(c,vec3(1.,.97,.88),smoothstep(px,-px,t));}
  else if(uK==1){float b=-uAt.y,cs=cos(b),sn=sin(b);vec2 q=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);float h=q.y*.55+uAt.x;c=h>0.?mix(vec3(.06,.26,.58),vec3(.015,.08,.27),sat(h*1.4)):mix(vec3(.30,.16,.06),vec3(.09,.045,.018),sat(-h*1.4));c=mix(c,vec3(.95),hat(h,.004,px*.6));float st=.1745,i=floor(h/st+.5),l=h-i*st;c=mix(c,vec3(.92),hat(l,.0025,px*.6)*step(abs(q.x),i==0.?2.:mod(i,2.)==0.?.30:.17)*step(.5,abs(i))*.85);
    float r=length(p),a=atan(p.x,p.y);c=mix(c,vec3(.95),hat(r-.88,.035,px)*step(abs(a),1.06)*smoothstep(.40,.47,abs(fract(a/.2618)-.5)));vec2 k=vec2(q.x,q.y);float tr=max(abs(k.x)*1.5+(k.y-.84),-(k.y-.74));c=mix(c,vec3(1.,.85,.25),smoothstep(px,-px,tr));
    float w=max(abs(abs(p.x)-.34)-.13,abs(p.y)-.016);w=min(w,length(p)-.022);w=min(w,max(abs(abs(p.x)-.21)-.013,abs(p.y+.03)-.035));c=mix(c,vec3(1.,.80,.20),smoothstep(px,-px,w));}
  else{float e=max(uEn,1.);vec2 g=vec2(p.x/e,p.y);float s=.40*min(e,1.15);c+=saat((p-vec2(-.48*e,.40))/s,uAt.w,uGa.y>.5?vec3(1.,.42,.12):vec3(.35,.90,.55),px/s);c+=saat((p-vec2(.48*e,.40))/s,sat(uAt.z),vec3(.45,.85,.95),px/s);
    for(int i=0;i<3;i++){float y=-.30-float(i)*.21,f=i==0?uGa.x:i==1?uGa.z:sat(abs(uGa.w)/9.);vec3 k=i==0?(uGa.x<.3?vec3(1.,.25,.18):vec3(.85,.90,.86)):i==1?vec3(1.,.72,.25):vec3(.45,.85,.95);float b=smoothstep(px,-px,abs(p.y-y)-.05);c+=k*b*(step(g.x,-.80+1.6*f)*.85+.10)*step(abs(g.x),.80)*(.75+.25*step(.12,fract((g.x+.8)*12.5)));}}
  float ed=max(abs(p.x)-uEn,abs(p.y)-1.);c*=smoothstep(0.,-.05,ed)*(.93+.07*sin(vU.y*520.));
  vec3 N=normalize(vN),V=normalize(uCam-vP);O=vec4(c*uE*mix(.62,.115,uNight)+skyL(reflect(-V,N),3.5)*.018,0.);}`;
export class Kokpit{
  constructor(g,sky){this.g=g;this.sky=sky;this.G={};this.on=0;const v=()=>({value:new T.Vector4()});this.u={uPl:v(),uAt:v(),uGa:v(),uE:{value:1}}}
  mats(){if(this.m)return;this.m=mat(VS,FS,{u:{uE:this.u.uE},side:T.DoubleSide});this.sm=[0,1,2].map(k=>mat(SVS,SFS,{map:1,u:{...this.u,uK:{value:k},uEn:{value:1}}}));this.gm=mat('out vec3 vP,vN;out vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}','in vec3 vP,vN;in vec2 vU;void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float f=pow(1.-max(dot(N,V),0.),4.);O=vec4(mix(vec3(.10,.42,.30)*ambient(N),skyL(reflect(-V,N),2.),.35+.5*f),.055+.25*f);}',{transparent:true,depthWrite:false,side:T.DoubleSide})}
  attach(pl,id){this.detach();const o=TIP[id];this.o=o;this.pl=pl;if(!o)return;this.mats();const geo=this.G[id]||(this.G[id]=govde(o)),q=this.grp=new T.Group(),e=pl.md.eye;q.position.set(e[0],e[1]+.02,e[2]-.12);const add=(g,m)=>{const s=new T.Mesh(g,m);s.frustumCulled=false;q.add(s);return s};add(geo,this.m);const py=o.my,pz=o.z-.018+.055*((o.y-.018-o.my)/.42)+.0125;
    o.mx.forEach((x,i)=>{const s=add(this['p'+o.mw]||(this['p'+o.mw]=new T.PlaneGeometry(o.mw,o.mh)),this.sm[o.ek[i]]);s.position.set(x,py,pz);s.rotation.x=-.138});for(const m of this.sm)m.uniforms.uEn.value=o.mw/o.mh;
    pl.g.add(q);q.visible=false;if(o.hud){const h=o.hud,s=this.gl=new T.Mesh(this.hg||(this.hg=new T.PlaneGeometry(1,1)),this.gm),d=new T.Object3D();d.position.set(0,o.y+.11*h,o.z-.052);d.scale.set(.19*h,.19*h,1);d.rotation.x=.04;q.add(d);s.matrixAutoUpdate=s.matrixWorldAutoUpdate=false;s.matrixWorld=d.matrixWorld;s.frustumCulled=false;s.renderOrder=4;s.visible=false;this.g.fx.add(s)}}
  detach(){if(this.gl){this.g.fx.remove(this.gl);this.gl=null}if(this.grp){this.grp.parent?.remove(this.grp);this.grp=null}this.pl=null}
  show(v){const pl=this.pl;if(!pl)return;v=!!v;if(this.grp)this.grp.visible=v;if(this.gl)this.gl.visible=v;const e=pl.md.eye,q=pl.mat.uniforms.uEye.value;q.set(e[0],e[1],e[2],v&&this.o?(this.o.genis?1.7:.78):0)}
  tick(G){const me=G.me,u=this.u;if(!me||!this.grp?.visible)return;u.uE.value=1/this.sky.exp;u.uPl.value.set(me.p.x,me.p.z,me.yaw,me.p.y);u.uAt.value.set(me.pitch,me.bank,me.V/me.s.max,me.ab?1:me.thr*.9);u.uGa.value.set(clamp(me.hp/me.hpMax),me.ab?1:0,G.mmax?G.mn/G.mmax:1-(G.heat||0),me.G)}
}
/* pervane diski: devir artınca kanatlar yerini yarı saydam bir diske bırakır */
let dm;export function disk(geo,n){dm||=mat('out vec2 vU;out vec3 vP,vN;uniform float uR;void main(){vU=position.xy*2.;vec4 w=modelMatrix*vec4(position.xy*uR*2.,0.,1.);vP=w.xyz;vN=mat3(modelMatrix)*vec3(0,0,1);gl_Position=projectionMatrix*viewMatrix*w;}',`in vec2 vU;in vec3 vP,vN;uniform float uKd,uAn,uNb;void main(){float r=length(vU);if(r>1.)discard;float a=atan(vU.y,vU.x),s=pow(.5+.5*cos(a*uNb-uAn),4.)*.7+pow(.5+.5*cos(a*uNb+uAn*.43+1.),3.)*.4;float al=(.075+.17*s)*smoothstep(.10,.22,r)*smoothstep(1.,.975,r);vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 L=ambient(N)+uSunC*.35;vec3 c=vec3(.030)*L+uSunC*pow(max(dot(reflect(-V,N),uSun),0.),18.)*.12;float t=smoothstep(.028,.012,abs(r-.955));c=mix(c,vec3(.62,.42,.07)*L,t);al=mix(al,.20,t);O=vec4(c,al*uKd*(1.-.55*smoothstep(6.,3.,distance(uCam,vP))));}`,{u:{uR:{value:1},uKd:{value:0},uAn:{value:0},uNb:{value:n}},transparent:true,depthWrite:false,side:T.DoubleSide});const m=dm.clone();for(const k in dm.uniforms)m.uniforms[k]=/^u(R|Kd|An|Nb)$/.test(k)?{value:dm.uniforms[k].value}:dm.uniforms[k];m.uniforms.uNb.value=n;m.userData=dm.userData;mats.add(m);geo.computeBoundingSphere();m.uniforms.uR.value=geo.boundingSphere.radius;return new T.Mesh(kare||(kare=new T.PlaneGeometry(1,1)),m)}
let kare;
