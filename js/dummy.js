// The crash test dummy that waves on the opening screen: a skin over nineteen bones (tools/manken.py), moved here joint by joint
import {T,clamp,mix,smooth} from './gfx.js';
import {loadGlb,bakedMaterial} from './glb.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),SKIN=n=>`attribute vec3 aBone;uniform mat4 uB[${n}];`,PULL='mat4 bM=uB[int(aBone.x+.5)]*(1.-aBone.z/255.)+uB[int(aBone.y+.5)]*(aBone.z/255.);';
const ease=t=>t*t*(3-2*t),E=new T.Euler(0,0,0,'YXZ'),M=new T.Matrix4(),Q=new T.Quaternion(),ONE=V(1,1,1),P=V();
export class Dummy{
  static load(){return loadGlb(new URL('../a/manken.glb',import.meta.url)).then(f=>new Dummy(f))}
  constructor(f){
    const [,bones]=Object.entries(f.extra).find(e=>e[1]?.bones);this.B=bones.bones.map(([n,p,x,y,z])=>({n,p,o:/kol|^el|parmak/.test(n)?'ZXY':'YXZ',h:V(x,y,z),r:V(),t:V(),w:new T.Matrix4()}));this.I=Object.fromEntries(this.B.map((b,i)=>[b.n,i]));const n=this.B.length,U={uB:{value:this.B.map(()=>new T.Matrix4())}};this.U=U;
    const m=bakedMaterial(f),old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SKIN(n)).replace('#include <beginnormal_vertex>',PULL+'vec3 objectNormal=mat3(bM)*normal;').replace('#include <begin_vertex>','vec3 transformed=(bM*vec4(position*2.,1.)).xyz;').replace('vec4(position,1.)','vec4(transformed,1.)').replace('vec4(position,1.)','vec4(transformed,1.)')};m.customProgramCacheKey=()=>'manken';
    const o=this.m=new T.Mesh(f.geo.manken,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.visible=false;
    o.customDepthMaterial=new T.ShaderMaterial({uniforms:U,vertexShader:SKIN(n)+'void main(){'+PULL+'gl_Position=projectionMatrix*modelViewMatrix*bM*vec4(position*2.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});this.t=0;this.yaw=null;this.lx=this.ly=0}
  /* turn of a joint in degrees: x nods forward, y turns to its left, z raises the left side outwards */
  set(n,x,y,z){this.B[this.I[n]].r.set(x,y,z).multiplyScalar(Math.PI/180)}
  /* eye: where the player looks from. The arm comes up, waves, rests and starts again; everything else keeps breathing */
  pose(dt,x,y,z,eye){
    this.t+=dt;const t=this.t,s=Math.sin,CY=7.4,c=(t+.0)%CY,up=ease(clamp((c-.35)/.75,0,1))*(1-ease(clamp((c-5.2)/.95,0,1))),wv=smooth(.75,1.25,c)*(1-smooth(4.7,5.2,c)),ph=(c-.8)*8.4,sw=s(ph)*wv,la=s(ph-.75)*wv,br=s(t*1.75),sl=s(t*.55),want=Math.atan2(eye.x-x,eye.z-z);
    this.yaw=this.yaw===null?want:this.yaw+(want-this.yaw)*(1-Math.exp(-1.6*dt));const o=this.m;o.position.set(x,y,z);o.rotation.y=this.yaw-.10;o.updateMatrix();
    /* the head follows the eye before the body does, and looks away for a moment now and then */
    const away=smooth(5.7,6.1,c)*(1-smooth(6.8,7.2,c)),d=V(eye.x-x,0,eye.z-z).length(),hy=clamp((want-this.yaw+.10)*57,-50,50)+away*(Math.floor(t/CY)%2?34:-30),hx=-Math.atan2(eye.y-y-1.62,d)*57+away*6;this.lx+=(hx-this.lx)*(1-Math.exp(-7*dt));this.ly+=(hy-this.ly)*(1-Math.exp(-7*dt));
    const hip=sl*.022-.012*up,lean=hip*57/.9;const R=this.B[0];R.t.set(hip,-.006+.0025*br,0);this.set('kalca',0,sl*2,-sl*1.6);
    this.set('bel',1.2+br*.5,0,sl*1.4+up*2);this.set('gogus',-1.6-br*1.1,-sl*2.5+up*4,sl*.8+up*3+sw*1.2);this.set('boyun',2+br*.4,this.ly*.35,-sl*.5-up*3);this.set('kafa',this.lx-2,this.ly*.65,-up*6-sw*2+s(t*.8)*1.2);
    /* the waving arm, then the one that hangs and swings a little behind the body */
    this.set('ustkolL',mix(4,-8,up),mix(0,-12,up),mix(5+sl,97+sw*3+br,up));this.set('onkolL',mix(-14,-10,up),mix(0,-78,up),mix(0,74+sw*21,up));this.set('elL',mix(-4,-2,up),0,mix(0,4+la*19,up));this.set('parmakL',mix(-14,3,up),0,mix(0,la*7,up));
    this.set('ustkolR',5+s(t*.55-.5)*1.5+sw,0,-6+sl*1.2-br*.6);this.set('onkolR',-17-br*1.2-sw*2,0,3);this.set('elR',-5,0,2);this.set('parmakR',-20+s(t*.9)*4,0,0);
    /* the feet stay where they are while the hips move above them */
    for(const k of ['L','R']){this.set('uyluk'+k,-1.4,-sl*2+(k==='L'?5:-5),-lean+sl*1.6+(k==='L'?2:-2));this.set('baldir'+k,2.6,0,0);this.set('ayak'+k,-1.2,0,lean-sl*0+(k==='L'?-2:2))}
    const W=this.U.uB.value;this.B.forEach((b,i)=>{E.set(b.r.x,b.r.y,b.r.z,b.o);Q.setFromEuler(E);const p=b.p<0?null:this.B[b.p];P.copy(b.h);if(p)P.sub(p.h);P.add(b.t);b.w.compose(P,Q,ONE);if(p)b.w.premultiply(p.w);W[i].multiplyMatrices(b.w,M.makeTranslation(-b.h.x,-b.h.y,-b.h.z))})}
}
