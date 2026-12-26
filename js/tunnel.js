// A road tunnel under a mound. In its middle the free ride changes from one ground to the next
import {T,G,NOISE,ROAD,LAMP,smooth} from './gfx.js';
export const TL=74;/* half length */
const HI=6.6;
export class Tunnel{
  constructor(root){
    this.root=root;this.g=new T.BufferGeometry();this.m=new T.Mesh(this.g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tN:G.tN,uTun:G.uTun,uLampS:G.uLampS,uLampC:G.uLampC,uRoadA:G.uRoadA,uRoadB:G.uRoadB,uHalf:G.uHalf,uDay:{value:new T.Color()}},vertexShader:'attribute vec3 aT;varying vec3 vT,vW;void main(){vT=aT;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      /* aT: metres along the arch, height, end distance. Panels, soot near the crown, two strings of lamps, light from outside near the mouths */
      fragmentShader:`precision highp float;varying vec3 vT,vW;uniform vec3 uDay;${NOISE}${ROAD}${LAMP}void main(){float n=vn2(vec2(vT.x*.9,vW.z*.7)),f=vn2(vec2(vT.x*7.,vW.z*6.)),st=vn2(vec2(vW.z*2.3,vT.y*.18+9.));vec3 c=vec3(.40,.385,.36)*(.55+.5*n+.25*f);
 vec2 pn=vec2(fract(vW.z/5.),vT.y);float j=smoothstep(.0,.006,min(pn.x,1.-pn.x));c*=mix(.35,1.,j);c*=mix(1.,.62,smoothstep(.5,.75,st)*smoothstep(5.,1.,vT.y));if(vT.y<1.15){float s=step(.5,fract(vW.z*.5+vT.y*.5));c=mix(vec3(.62,.50,.05),vec3(.05),s)*(.5+.5*n);}
 float q=1.-exp(-max(0.,vT.z)/7.),y=vT.y/${HI.toFixed(1)};vec3 li=lampPool(vec3(roadX(vW.z),vW.yz))*(.35+.9*y*y)*1.1+uDay*(1.-q)*.55+vec3(.015,.014,.013);vec3 o=c*li;
 float lx=abs(vT.x),z=abs(fract(vW.z/7.)-.5)*7.;if(vT.y>${(HI-1.05).toFixed(2)}&&abs(lx-2.6)<.17&&z<1.1)o=vec3(1.,.78,.5)*7.*smoothstep(1.1,.95,z);
 /* cat's eyes */if(abs(vT.y-1.02)<.07&&abs(fract(vW.z/4.)-.5)<.03)o=vec3(1.6,.9,.1);
 gl_FragColor=vec4(o,1.);}`}));
    this.o=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}));this.o.castShadow=this.o.receiveShadow=true;for(const m of [this.m,this.o]){m.frustumCulled=false;m.visible=false;root.add(m)}this.z=null}
  hide(){this.m.visible=this.o.visible=false;this.z=null;G.uTun.value.set(0,0,0,0)}
  /* follows the bend and the slope of the road */
  build(W,z0){
    if(this.z===z0&&this.k===W.kind+W.seed)return;this.z=z0;this.k=W.kind+W.seed;const hw=W.half+1.35,N=30,A=18,P=[],Q=[],I=[],S=2*TL/N,arch=i=>{/* walls straight up, then a flat vault */const u=i/A*2-1,a=Math.abs(u);return a>.66?[Math.sign(u)*hw,(1-a)/.34*3.4-.6*(a>.99?1:0),0]:(()=>{const t=a/.66*Math.PI/2;return [Math.sign(u)*hw*Math.sin(t),3.4+(HI-3.4)*Math.cos(t),0]})()};
    const ar=[];let s=0;for(let i=0;i<=A;i++)ar.push(arch(i));const cen=ar[A/2];for(let i=0;i<=A;i++){let d=0;const a=i<A/2?i:A/2,b=i<A/2?A/2:i;for(let k=a;k<b;k++)d+=Math.hypot(ar[k+1][0]-ar[k][0],ar[k+1][1]-ar[k][1]);ar[i][2]=d*(i<A/2?-1:1)}
    for(let j=0;j<=N;j++){const z=z0-TL+j*S,x=W.cx(z),y=W.base(z);for(const [a,b,c] of ar){P.push(x+a,y+b,z);Q.push(c,b,Math.min(z-z0+TL,z0+TL-z))}}for(let j=0;j<N;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,b,a+1,a+1,b,b+1)}
    this.g.setAttribute('position',new T.Float32BufferAttribute(P,3));this.g.setAttribute('aT',new T.Float32BufferAttribute(Q,3));this.g.setIndex(I);
    /* outside: a mound of the local ground, and a concrete face at both ends */
    const V=[],C=[],E=[],M=14,col=new T.Color({toprak:'#6d6a3a',su:'#4f5530',camur:'#4a3f28',otoban:'#66683c',kar:'#dfe6ee',col:'#c79c63'}[W.kind]),con=new T.Color('#8f8a80'),h=(a,b)=>{const n=Math.sin(a*12.9898+b*78.233)*43758.5453;return n-Math.floor(n)},put=(x,y,z,c,k)=>{V.push(x,y,z);C.push(c.r*k,c.g*k,c.b*k);return V.length/3-1};
    let last=null;for(let j=0;j<=N;j++){const z=z0-TL+j*S,x=W.cx(z),y=W.base(z),row=[];for(let i=0;i<=M;i++){const u=i/M*2-1,w=hw+22,px=u*w,e=Math.cos(u*Math.PI/2),in_=smooth(0,2,Math.min(j,N-j)),top=y+(HI+1.5+1.2*in_)*Math.pow(e,.55)+(h(i,j)-.5)*.9*in_*e,gd=W.raw(x+px,z)-.4;row.push(put(x+px,i===0||i===M?gd-1:Math.max(gd,top),z,col,.75+.5*h(i+3,j+7)))}if(last)for(let i=0;i<M;i++)E.push(last[i],row[i],last[i+1],last[i+1],row[i],row[i+1]);last=row}
    for(const [z,d] of [[z0-TL,-1],[z0+TL,1]]){const x=W.cx(z),y=W.base(z),zz=z+d*.12;let a=null;for(let i=0;i<=A;i++){const [px,py]=ar[i],u=px/hw,o=[px*1.0+Math.sign(px||1)*(Math.abs(u)>.98?2.6:Math.abs(u)*2.6),Math.abs(u)>.98?Math.min(py*1.55,HI+1.9):HI+1.9],n=put(x+px,y+py-(i===0||i===A?1:0),zz,con,.8+.2*h(i,1)),m=put(x+o[0],y+o[1]-(i===0||i===A?1.6:0),zz,con,.8+.2*h(i,2)),k=put(x+o[0],y+o[1]-(i===0||i===A?1.6:0),z-d*1.6,con,.7);if(a)E.push(a[0],n,a[1],a[1],n,m,a[1],m,a[2],a[2],m,k);a=[n,m,k]}}
    this.o.geometry.setAttribute('position',new T.Float32BufferAttribute(V,3));this.o.geometry.setAttribute('color',new T.Float32BufferAttribute(C,3));this.o.geometry.setIndex(E);this.o.geometry.computeVertexNormals();
    this.m.visible=this.o.visible=true;G.uTun.value.set(z0-TL,z0+TL,hw+.3,1)}
}
