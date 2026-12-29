// Garaj: uçağın içinde durduğu kapalı atölye. Kendi sahnesinde çizilir; şehir bu sırada hiç çizilmez.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {Build,solidMat} from './build.js';
import {kisi} from './gemi.js';
export const YER=[-1250,3000,6750];
/* w yarı genişlik, h yükseklik: uçağın boyuna göre kurulur */
function geo(w,h){const b=new Build(),l=w*1.08,Z=[];for(let z=-l;z<=l+.01;z+=l/4)Z.push(z);
  /* duvarlar: altta koyu panel, kırmızı şerit, üstte oluklu sac */
  const duvar=(x,z,ry,L)=>b.at(x,0,z,ry,q=>{q.s('#5b666c',.62,.15,5).box(L,2.6,.3,0,0,-.15);q.s('#b51f27',.4,.1).box(L,.16,.34,0,2.6,-.14);q.s('#8c979b',.55,.35,3).box(L,h-2.76,.3,0,2.76,-.15);q.s('#22292d',.7).box(L,.22,.36,0,0,-.12)});
  duvar(0,-l,0,w*2);duvar(0,l,Math.PI,w*2);duvar(-w,0,Math.PI/2,l*2);duvar(w,0,-Math.PI/2,l*2);
  b.s('#3a444a',.8,.1,5).box(w*2,.3,l*2,0,h,0);
  /* çelik ayak ve makaslar */
  for(const z of Z){for(const s of[-1,1]){b.s('#39444a',.5,.5).box(.16,h,.44,s*(w-.32),0,z).box(.36,h,.1,s*(w-.42),0,z-.2).box(.36,h,.1,s*(w-.42),0,z+.2);b.s('#e0a92f',.55).box(.42,1.1,.5,s*(w-.42),0,z)}
    const y0=h-1.25,n=Math.round(w/1.4);b.s('#4a565c',.5,.5).box(w*2-.6,.14,.2,0,y0,z).box(w*2-.6,.14,.2,0,h-.32,z);for(let i=0;i<n;i++){const x0=-w+.4+i*(w*2-.8)/n,x1=x0+(w-.4)/n;b.tube([[x0,h-.25,z],[x1,y0+.07,z],[x1+(w-.4)/n,h-.25,z]],.05,4)}}
  /* tavan armatürleri: yansımadaki şeritlerle aynı aralıkta */
  const a=h*.9;for(let i=-3;i<=3;i++){const x=i*a;if(Math.abs(x)>w-1)continue;b.s('#20272b',.6,.3).box(.62,.14,l*1.62,x,h-1.42,0);b.s('#f2f7ff',.3,0,0,.30).box(.44,.05,l*1.6,x,h-1.49,0)}
  /* arka duvar: sancak ve sürgülü kapı */
  b.at(0,0,-l+.02,0,q=>{const k=Math.min(1.7,h/6.2);q.s('#c8102e',.75,0,16).box(5.4*k,3.6*k,.05,0,h-1.9-3.6*k,.18);const cy=h-1.9-1.8*k,z=.22,ay=(cx,r,c,zz)=>q.at(cx,cy,zz,0,e=>e.s(c,.75).lathe([[r,0],[.001,0]],40),1,1,1,Math.PI/2);ay(-.9*k,.9*k,'#f6f3ee',z);ay(-.675*k,.72*k,'#c8102e',z+.02);
    q.s('#f6f3ee',.75);const sx=.52*k,R=.45*k,P=[];for(let i=0;i<10;i++){const u=Math.PI+i*Math.PI/5,r=i%2?R*.382:R;P.push([sx+Math.cos(u)*r,cy+Math.sin(u)*r,z+.01])}for(let i=0;i<10;i+=2)q.quad([sx,cy,z+.01],P[(i+9)%10],P[i],P[i+1])});
  /* sol: takım dolapları, tezgâh, pano */
  b.at(-w+.62,0,-l*.30,Math.PI/2,q=>{for(let i=0;i<4;i++){const x=-3+i*1.25;q.s(i%3===1?'#1f2a30':'#a81d25',.34,.25).box(1.18,1.05,.62,x,.12,0);q.s('#c9d0d3',.25,.9);for(let j=0;j<5;j++)q.box(.95,.022,.03,x,.27+j*.18,.33);q.s('#14191c',.6).box(1.1,.12,.5,x,0,0)}q.s('#7a5a3a',.6).box(5.2,.08,.78,-1.12,1.17,.02);q.s('#2b3439',.7).box(5.1,1.5,.06,-1.12,1.55,-.28);q.s('#c6ccd0',.3,.8);for(let i=0;i<13;i++)q.box(.05,.28+(i*7%5)*.09,.03,-3.5+i*.39,1.85-(i*3%4)*.05,-.23);q.s('#e0a92f',.5).box(.34,.22,.24,-2.7,1.25,.05);q.s('#2f6c8f',.4).box(.5,.34,.05,.6,1.25,.1).box(.3,.05,.22,.6,1.25,.12);q.s('#fff3d6',.3,0,0,.8).box(2.6,.05,.12,-1.12,3.1,.1)});
  /* sağ: mühimmat rafı ve lastikler */
  b.at(w-1.1,0,-l*.18,-Math.PI/2,q=>{q.s('#c39a2c',.5,.3);for(const x of[-2.4,0,2.4])for(const z of[-.5,.5])q.box(.09,1.9,.09,x,0,z);for(const y of[.5,1.15,1.8])q.box(4.9,.07,.09,0,y,-.5).box(4.9,.07,.09,0,y,.5);for(const y of[.72,1.37])for(const z of[-.25,.25]){q.s('#e4e6e4',.35,.1);q.tube([[-2.1,y,z],[1.7,y,z]],.105,12);q.s('#3b4b44',.4).tube([[1.7,y,z],[1.95,y,z],[2.15,y,z]],.09,10);q.s('#d9b52c',.5).tube([[-.9,y,z],[-.8,y,z]],.109,12);q.s('#aab2b4',.4,.3);for(const s of[-2.0,.6])q.box(.32,.5,.02,s,y-.25,z).box(.32,.02,.5,s,y-.01,z)}});
  b.s('#17191a',.88);for(const[x,z,n]of[[w-1.3,l*.32,3],[w-1.35,l*.42,2],[-w+1.4,l*.36,3]])for(let i=0;i<n;i++)b.at(x,i*.31+.02,z,i,q=>q.lathe([[.20,0],[.42,.0],[.47,.07],[.47,.23],[.42,.30],[.20,.30],[.18,.15],[.20,0]],24));
  /* merdiven, jeneratör, sandıklar */
  b.at(w*.60,0,-l*.66,-.5,q=>{q.s('#e0a92f',.45,.2);for(const s of[-.42,.42]){q.tube([[s,0,.9],[s,2.5,-.4]],.035,6);q.tube([[s,2.5,-.4],[s,0,-1.1]],.035,6)}q.s('#b9c0c3',.4,.6);for(let i=1;i<8;i++)q.box(.84,.04,.2,0,i*.31,.9-i*.162);q.box(.9,.05,.6,0,2.5,-.6)});
  b.at(-w*.66,0,-l*.70,.4,q=>{q.s('#3f6a52',.5,.2).box(2,1.1,1.1,0,.34,0);q.s('#1a1f22',.7).box(1.5,.5,.04,-.1,.6,.56);q.s('#17191a',.85);for(const x of[-.7,.7])for(const z of[-.5,.5])q.at(x,.22,z,0,e=>e.box(.36,.36,.14,0,-.18,0));q.s('#e0a92f',.5).tube([[1,.5,0],[1.8,.35,0]],.04,6)});
  b.s('#5c6146',.75,0,6);b.at(w*.70,0,l*.60,.3,q=>q.box(1.6,.7,.9,0,0,0).box(1.4,.6,.8,.05,.7,.02));
  /* oturma köşesi ve ekip */
  b.at(-w*.62,0,l*.10,1.9,q=>kisi(q,'#2f5d8c','bel'));b.at(w*.74,0,-l*.74,-.9,q=>kisi(q,'#b5281f','yan'));b.at(-w*.30,0,-l*.80,.2,q=>kisi(q,'#7a3f9a','yuru'));
  return b.geo()}
export class Oda{
  constructor(){this.s=new T.Scene();this.sh=new T.Scene();this.s.matrixWorldAutoUpdate=false;this.sh.matrixWorldAutoUpdate=false;this.c={};
    this.fl=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat('out vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',`in vec3 vP;uniform vec4 uOd;uniform vec3 uOo;
void main(){vec3 V=uCam-vP;float ds=length(V);V/=ds;vec2 o=vP.xz-uOo.xz;float px=ds/uRes.y*1.3;vec4 n=texture(uNoise,o/7.),m=texture(uNoise,o/1.3);vec3 N=normalize(vec3((m.r-.5)*.016,1.,(m.g-.5)*.016));
  vec3 a=vec3(.040,.044,.048)*(.82+.36*n.r);float R=.16+.16*n.a+.10*m.a;vec2 j=abs(fract(o/4.+.5)-.5)*4.;a*=1.-.55*smoothstep(.02+px,.006,min(j.x,j.y))*min(1.,.03/px);
  /* orta tabla: çift halka, kenarında ince ışık */
  float r=length(o),Q=uOd.z;a*=mix(1.,1.35,smoothstep(px,-px,r-Q));float h=smoothstep(.05+px,.05-px,abs(r-Q));vec3 em=vec3(1.,.50,.17)*h*1.5*min(1.,.1/px);a=mix(a,vec3(.60,.47,.10),smoothstep(.07+px,.07-px,abs(r-Q-.55))*.8*step(.42,fract(atan(o.y,o.x)*9.55)));
  /* gerçek konumunda tavan şeritlerinin yansıması */
  vec3 d=reflect(-V,N);float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 L=vec3(0);if(d.y>.01){float t=(uOd.y-1.45)/d.y;vec2 q=o+d.xz*t;float e=.10+t*R*.16,p=uOd.y*.9,i=floor(q.x/p+.5),x=abs(q.x-i*p);if(abs(i*p)<uOd.x-1.)L=vec3(3.3,3.5,3.7)*smoothstep(.22+e,.22-e,x)*min(1.,.44/(.44+e*1.2)+.0)*smoothstep(uOd.w*.8+e,uOd.w*.8-e,abs(q.y));}
  vec3 c=a*(ambient(vec3(0,1,0))*(.55+.45*smoothstep(.0,.4,1.-exp(-r*.1)))+uSunC*uSun.y*shadow(vP,vec3(0,1,0)))+em+(L+vec3(.05))*(F*.9+.05);
  float k=clamp(F*1.2+.20,0.,.66)*(1.-R*.9);O=vec4(c/(1.-k),1.-k);}`,{u:{uOd:{value:new T.Vector4()},uOo:{value:new T.Vector3(...YER)}},transparent:true,depthWrite:true}));this.fl.frustumCulled=false;this.fl.renderOrder=9;this.s.add(this.fl);this.ay=new T.Group();this.ay.matrixWorldAutoUpdate=false;this.s.add(this.ay)}
  /* odayı uçağa göre kur, uçağı ortaya koy; aynadaki eşi zeminin altına çizilir */
  koy(p,low,s){const big=Math.max(s.x,s.z),k=Math.ceil(big/6)*6,w=Math.max(16,k*1.25),h=Math.max(8.4,s.y+4.4);const key=k+'|'+Math.round(h);if(this.m)this.m.visible=false;let m=this.c[key];if(!m){m=this.c[key]=new T.Mesh(geo(w,h),solidMat);m.frustumCulled=false;m.position.set(...YER);m.updateMatrixWorld(true);this.s.add(m)}m.visible=true;this.m=m;this.w=w;this.h=h;this.l=w*1.08;this.fl.material.uniforms.uOd.value.set(w,h,big*.5+1.2,this.l);this.fl.position.set(...YER);this.fl.scale.set(w*2,1,this.l*2);this.fl.updateMatrixWorld(true);
    p.g.position.set(YER[0],YER[1]-low,YER[2]);p.g.rotation.set(0,0,0);p.g.updateMatrixWorld(true);this.ay.clear();const F=new T.Matrix4().makeScale(1,-1,1);F.elements[13]=YER[1]*2;for(const e of p.ms){const q=new T.Mesh(e.geometry,e.material);q.frustumCulled=false;q.matrixAutoUpdate=q.matrixWorldAutoUpdate=false;q.matrixWorld.multiplyMatrices(F,e.matrixWorld);q.onBeforeRender=e.onBeforeRender;q.visible=e.visible;this.ay.add(q)}}
  /* gök modeli her karede yazdığı ışığı burada atölye ışığına çevirir */
  isik(){U.uSun.value.set(.30,.90,.32).normalize();U.uSunC.value.set(1.25,1.22,1.16);U.uLamp.value=.8;U.uNight.value=0;U.uWet.value=0;U.uFlash.value.w=0}
}
