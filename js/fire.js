// Flames with a body. A ray is followed step by step through a box around the fire; what burns there is noise that rises, thins out and tears apart
import {T,G,NOISE,clamp} from './gfx.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),FN=3;
let geo=null;
/* drawn over the finished picture, haze and smoke included; what stands in front is known from the depth of the scene */
const flame=U=>new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,premultipliedAlpha:true,side:T.BackSide,
  uniforms:{tDepth:U.tDepth,uRes:U.uRes,tN:G.tN,uTime:G.uTime,uFr:G.uFr,uA:{value:V()},uZ:{value:V()},uB:{value:V()},uL:{value:V()},uX:{value:V(1,0,0)},uP:{value:new T.Vector4(1,1,1,0)},uNS:{value:14},uSmo:{value:V(.02,.02,.02)}},
  vertexShader:'uniform vec3 uA,uZ;varying vec3 vW;varying vec4 vZ;void main(){vW=mix(uA,uZ,position);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);vZ=vec4(projectionMatrix[2].zw,projectionMatrix[3].zw);}',
  /* uB foot, uL how far the wind has carried the tip, uX the car's right side, uP height, radius, strength, seed */
  fragmentShader:`precision highp float;varying vec3 vW;varying vec4 vZ;uniform sampler2D tDepth;uniform vec2 uRes;uniform vec3 uA,uZ,uB,uL,uX,uSmo;uniform vec4 uP;uniform float uTime,uFr;uniform int uNS;${NOISE}
vec3 hot(float t){vec3 c=mix(vec3(.60,.05,.004),vec3(2.5,.50,.035),smoothstep(.05,.45,t));return mix(c,vec3(4.2,1.85,.33),smoothstep(.42,1.05,t));}
void main(){vec3 o=cameraPosition,r=normalize(vW-o),i0=(uA-o)/r,i1=(uZ-o)/r,a=min(i0,i1),b=max(i0,i1);float t0=max(max(a.x,a.y),max(a.z,.05)),t1=min(b.x,min(b.y,b.z));
 t1=min(t1,vZ.z/(texture2D(tDepth,gl_FragCoord.xy/uRes).x*2.-1.+vZ.x)/max(.05,dot(r,-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z))));if(t1<=t0)discard;
 float dt=(t1-t0)/float(uNS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(uFr,32.),vec2(.06711056,.00583715)))),t=t0+dt*j,T=1.;vec3 c=vec3(0.);
 for(int i=0;i<24;i++){if(i>=uNS||T<.03)break;vec3 p=o+r*t-uB;float h=p.y/uP.x;t+=dt;if(h<-.12||h>1.)continue;float k=max(h,0.);vec3 w=p-uL*k*sqrt(k);vec2 q=vec2(dot(w.xz,uX.xz),dot(w.xz,vec2(-uX.z,uX.x)));
  float R=uP.y*(1.05-.5*k),d0=length(q/vec2(1.28,1.))/R;if(d0>1.5)continue;
  vec3 s=vec3(w.x*2.1,p.y*1.15-uTime*2.7,w.z*2.1)+uP.w;float n=vn(s);vec3 s2=vec3(w.x*4.9,p.y*2.3-uTime*5.4,w.z*4.9)+uP.w*1.7+n*1.3;float m=vn(s2);
  if(uNS>10){float f=vn(s2*vec3(2.3,1.9,2.3)-vec3(0.,uTime*3.,0.));m=m*.68+f*.32;}
  float e=n*.58+m*.42,d=1.-d0-(e-.27)*(.9+2.6*k)-k*k*.7,x=smoothstep(0.,.34,d)*smoothstep(-.12,.02,h)*smoothstep(1.,.8,h);
  if(x>0.){/* thin burning sheets, not a cloud */float sh=1.-abs(2.*m-1.);sh*=sh;float y=x*(.10+1.15*sh*sh),al=y*dt*uP.z*2./uP.y;c+=T*al*hot(x*(1.12-.8*k)*(.45+.75*sh));T*=exp(-al*.55);}
  /* soot: where the flame ends the smoke begins */
  float so=smoothstep(.40,.95,h)*smoothstep(1.,.86,h)*smoothstep(0.,.5,1.22-d0-(e-.3)*1.7);if(so>0.){float al=1.-exp(-so*dt*3.2*uP.z);c+=T*al*(uSmo+vec3(.62,.12,.012)*(1.-h)*.9);T*=1.-al;}}
 if(T>.997)discard;gl_FragColor=vec4(c,1.-T);}`});
export class Flames{
  constructor(R){this.scene=new T.Scene();this.scene.matrixWorldAutoUpdate=false;R.over=this.scene;if(!geo){geo=new T.BoxGeometry(1,1,1);geo.translate(.5,.5,.5)}this.M=Array.from({length:FN},()=>{const m=new T.Mesh(geo,flame(R.U));m.frustumCulled=false;m.visible=false;this.scene.add(m);return m});this.t=0;this.max=2}
  quality(q){for(const m of this.M)m.material.uniforms.uNS.value=[14,18,24][q];this.max=[1,2,3][q]}
  /* L: fires, the most important first. p foot, v speed, x right side of the car, k strength 0..1.3, s seed */
  set(L,dt,smoke){this.t+=dt;const n=Math.min(this.max,L.length);for(let i=0;i<FN;i++){const m=this.M[i],f=i<n?L[i]:null;if(!f||f.k<.03){m.visible=false;continue}const u=m.material.uniforms,sp=Math.hypot(f.v.x,f.v.z),b=clamp(sp/30,0,1),H=(f.w||1)*(1.15+1.35*Math.min(1.2,f.k))*(1-.24*b),R=(f.w||1)*(.50+.26*Math.min(1.3,f.k)),q=Math.min(2.4,sp*.12)/Math.max(sp,.01);
      u.uB.value.copy(f.p);const l=u.uL.value.set(-f.v.x*q+Math.sin(this.t*1.3+f.s)*.12,0,-f.v.z*q+Math.cos(this.t*1.1+f.s)*.12);u.uX.value.copy(f.x);u.uP.value.set(H,R,Math.min(1.25,.35+f.k),f.s*9.7);u.uSmo.value.copy(smoke);const w=R*1.75;u.uA.value.set(f.p.x+Math.min(0,l.x)-w,f.p.y-H*.12,f.p.z+Math.min(0,l.z)-w);u.uZ.value.set(f.p.x+Math.max(0,l.x)+w,f.p.y+H,f.p.z+Math.max(0,l.z)+w);m.visible=true}
    /* the two strongest light up what is around them, trembling */
    this.scene.visible=L.length>0;for(let i=0;i<2;i++){const f=L[i],v=G.uFire.value[i];if(!f){v.w=0;continue}const a=this.t+f.s*7;v.set(f.p.x-f.v.x*.03,f.p.y+.75,f.p.z-f.v.z*.03,f.k*(.55+.45*G.uNight.value)*(1+.16*Math.sin(a*11)+.13*Math.sin(a*17.3+1)+.10*Math.sin(a*29)))}}
}
