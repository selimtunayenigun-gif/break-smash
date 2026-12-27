// A road tunnel under a mound. In its middle the free ride changes from one ground to the next
import {T,G,NOISE,ROAD,LAMP,smooth} from './gfx.js';
export const TL=74;/* half length */
const HI=6.6;
export class Tunnel{
  constructor(root){
    this.root=root;this.g=new T.BufferGeometry();this.m=new T.Mesh(this.g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tN:G.tN,uTun:G.uTun,uLampS:G.uLampS,uLampC:G.uLampC,uFire:G.uFire,uRoadA:G.uRoadA,uRoadB:G.uRoadB,uHalf:G.uHalf,uDay:{value:new T.Color()}},vertexShader:'attribute vec3 aT;varying vec3 vT,vW;void main(){vT=aT;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      /* aT: metres along the arch, height, end distance. Panels, soot near the crown, two strings of lamps, light from outside near the mouths */
      fragmentShader:`precision highp float;varying vec3 vT,vW;uniform vec3 uDay;${NOISE}${ROAD}${LAMP}void main(){float n=vn2(vec2(vT.x*.9,vW.z*.7)),f=vn2(vec2(vT.x*7.,vW.z*6.)),st=vn2(vec2(vW.z*2.3,vT.y*.18+9.));vec3 c=vec3(.40,.385,.36)*(.55+.5*n+.25*f);
 vec2 pn=vec2(fract(vW.z/5.),vT.y);float j=smoothstep(.0,.006,min(pn.x,1.-pn.x));c*=mix(.35,1.,j);c*=mix(1.,.62,smoothstep(.5,.75,st)*smoothstep(5.,1.,vT.y));if(vT.y<1.15){float s=step(.5,fract(vW.z*.5+vT.y*.5));c=mix(vec3(.62,.50,.05),vec3(.05),s)*(.5+.5*n);}
 float q=1.-exp(-max(0.,vT.z)/7.),y=vT.y/${HI.toFixed(1)};vec3 li=lampPool(vec3(roadX(vW.z),vW.yz))*(.35+.9*y*y)*1.1+uDay*(1.-q)*.55+vec3(.015,.014,.013);vec3 o=c*li;
 float lx=abs(vT.x),z=abs(fract(vW.z/7.)-.5)*7.;if(vT.y>${(HI-1.05).toFixed(2)}&&abs(lx-2.6)<.17&&z<1.1)o=vec3(1.,.78,.5)*7.*smoothstep(1.1,.95,z);
 /* cat's eyes */if(abs(vT.y-1.02)<.07&&abs(fract(vW.z/4.)-.5)<.03)o=vec3(1.6,.9,.1);
 gl_FragColor=vec4(o,1.);}`}));
    /* the concrete: joints between the slabs, water marks from the top, stains */
    const cm=new T.MeshStandardMaterial({color:0xa39d91,roughness:.93});cm.onBeforeCompile=s=>{s.uniforms.tN=G.tN;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aT;varying vec3 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vT;${NOISE}`).replace('#include <color_fragment>',`float n=vn2(vT.xy*.7+vT.z),f=vn2(vT.xy*7.+vT.z*5.),st=vn2(vec2(vT.x*2.6+vT.z,vT.y*.16));vec2 q=vec2(fract(vT.x/2.4+.5),fract(vT.y/1.9+.1)),e=min(q,1.-q)*vec2(2.4,1.9);
 float j=smoothstep(.012,.035,min(e.x,e.y)),bolt=smoothstep(.05,.035,length(e-vec2(.32)));diffuseColor.rgb*=(.62+.42*n+.22*f)*mix(.45,1.,j)*mix(1.,.6,bolt);diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.57,.52),smoothstep(.45,.8,st)*smoothstep(-1.,8.,vT.y));diffuseColor.rgb*=mix(vec3(.55,.50,.42),vec3(1.),smoothstep(-.6,1.3+n,vT.y));`)};
    this.o=new T.Mesh(new T.BufferGeometry(),cm);this.hill=new T.Mesh(new T.BufferGeometry(),null);for(const m of [this.o,this.hill])m.castShadow=m.receiveShadow=true;for(const m of [this.m,this.o,this.hill]){m.frustumCulled=false;m.visible=false;root.add(m)}this.z=null;
    /* daylight that blinds: while the ground behind the far mouth is exchanged one sees only glare there, the picture itself never goes dark */
    this.gl=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uC:{value:new T.Color()},uA:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform vec3 uC;uniform float uA;void main(){gl_FragColor=vec4(uC,uA);}'}));this.gl.frustumCulled=false;this.gl.renderOrder=6;this.gl.visible=false;root.add(this.gl)}
  /* a: how much glare, c: its colour */
  glare(a,c,k){const u=this.gl.material.uniforms;this.gl.visible=a>.002&&this.z!==null;u.uA.value=Math.min(1,a);u.uC.value.lerp(c,k)}
  hide(){this.gl.visible=this.m.visible=this.o.visible=this.hill.visible=false;this.z=null;G.uTun.value.set(0,0,0,0)}
  /* follows the bend and the slope of the road */
  build(W,z0){
    if(this.z===z0&&this.k===W.kind+W.seed)return;this.z=z0;this.k=W.kind+W.seed;const hw=W.half+1.35,N=30,A=18,P=[],Q=[],I=[],S=2*TL/N,arch=i=>{/* walls straight up, then a flat vault */const u=i/A*2-1,a=Math.abs(u);return a>.66?[Math.sign(u)*hw,(1-a)/.34*3.4-.6*(a>.99?1:0),0]:(()=>{const t=a/.66*Math.PI/2;return [Math.sign(u)*hw*Math.sin(t),3.4+(HI-3.4)*Math.cos(t),0]})()};
    const ar=[];let s=0;for(let i=0;i<=A;i++)ar.push(arch(i));const cen=ar[A/2];for(let i=0;i<=A;i++){let d=0;const a=i<A/2?i:A/2,b=i<A/2?A/2:i;for(let k=a;k<b;k++)d+=Math.hypot(ar[k+1][0]-ar[k][0],ar[k+1][1]-ar[k][1]);ar[i][2]=d*(i<A/2?-1:1)}
    for(let j=0;j<=N;j++){const z=z0-TL+j*S,x=W.cx(z),y=W.base(z);for(const [a,b,c] of ar){P.push(x+a,y+b,z);Q.push(c,b,Math.min(z-z0+TL,z0+TL-z))}}for(let j=0;j<N;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,b,a+1,a+1,b,b+1)}
    this.g.setAttribute('position',new T.Float32BufferAttribute(P,3));this.g.setAttribute('aT',new T.Float32BufferAttribute(Q,3));this.g.setIndex(I);
    {const z=z0+TL+.2,x=W.cx(z),y=W.base(z),p=[x,y+2,z],q=[];for(const [a,b] of ar)p.push(x+a*1.01,y+b*1.01,z);for(let i=1;i<=A;i++)q.push(0,i,i+1);q.push(0,A+1,1);this.gl.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));this.gl.geometry.setIndex(q)}
    /* outside: a hill of the very ground around it, which comes down beside the portals */
    const H=[],L=[],X=[],M=26,R=48,h=(a,b)=>{const n=Math.sin(a*12.9898+b*78.233)*43758.5453;return n-Math.floor(n)},w=hw+30,no=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
    for(let j=0;j<=R;j++){const z=z0-TL+j/R*2*TL,x=W.cx(z),y=W.base(z),e=Math.min(j,R-j)/R*2*TL;for(let i=0;i<=M;i++){const u=i/M*2-1,px=Math.sign(u)*Math.pow(Math.abs(u),1.25)*w,a=Math.abs(px),k=smooth(0,Math.max(.01,20*smooth(hw+1.4,hw+7,a)),e+.01),gd=W.raw(x+px,z)-.3,n=no((x+px)*.13,z*.13)*2.2+no((x+px)*.4,z*.4)*.6,dome=(HI+1.6+n*smooth(0,7,e))*smooth(w,hw-1,a),top=gd+(Math.max(0,y+dome-gd))*k;H.push(x+px,i===0||i===M?gd-1:Math.max(gd,top),z);/* no lane marks up here, and no puddles */L.push(Math.sign(u||1)*Math.max(a,W.half+7),50)}}
    for(let j=0;j<R;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i,b=a+M+1;X.push(a,b,a+1,a+1,b,b+1)}const hg=this.hill.geometry;hg.setAttribute('position',new T.Float32BufferAttribute(H,3));hg.setAttribute('aLat',new T.Float32BufferAttribute(L,2));hg.setIndex(X);hg.computeVertexNormals();this.hill.material=W.gm;
    /* a concrete portal at both ends: face, reveal, roof and sides that run back into the hill */
    const V=[],D=[],tri=(a,b,c)=>{for(const p of [a,b,c]){V.push(p[0],p[1],p[2]);D.push(p[3],p[4],p[5])}},quad=(a,b,c,d)=>{tri(a,b,c);tri(c,b,d)};
    for(const [z,d] of [[z0-TL,-1],[z0+TL,1]]){const x=W.cx(z),y=W.base(z),f=z+d*.14,up=HI+2.1,sd=hw+2.7;let la=null;for(let i=0;i<=A;i++){const [px,py]=ar[i],u=Math.abs(px/hw),ex=Math.sign(px)*(hw+2.7),low=i===0||i===A?-1.8:0;let ox,oy;if(i<3||i>A-3){ox=ex;oy=low||py*1.55}else if(i===3||i===A-3){ox=ex;oy=up}else{ox=px/hw*sd;oy=up}
        const q=[[x+px,y+py+low,f,px,py,d],[x+ox,y+oy,f,ox,oy,d],[x+px,y+py+low,z-d*.5,px,py,d],[x+ox,y+oy,z-d*11,ox===ex?ex+11:ox,oy+(ox===ex?0:11),d]];if(la){const F=d<0?quad:(a,b,c,e)=>quad(b,a,e,c);F(la[0],la[1],q[0],q[1]);F(la[1],la[3],q[1],q[3]);F(la[2],la[0],q[2],q[0])}la=q}}
    const og=this.o.geometry;og.setAttribute('position',new T.Float32BufferAttribute(V,3));og.setAttribute('aT',new T.Float32BufferAttribute(D,3));og.computeVertexNormals();
    this.m.visible=this.o.visible=this.hill.visible=true;G.uTun.value.set(z0-TL,z0+TL,hw+.3,1)}
}
