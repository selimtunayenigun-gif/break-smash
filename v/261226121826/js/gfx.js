// Drawing: model files, the painted-model material, instance pools, studio light, tilt-shift lens
import * as T from './lib/three.module.js';
export {T};

/* ---------- model files: a .glb container with our own compact layout ---------- */
const files={};
export const progress={now:0,all:1,cb:null};
export function loadModel(name){
  return files[name]??=fetch(`./a/${name}.glb`).then(r=>{if(!r.ok)throw Error(name+' '+r.status);return r.arrayBuffer()}).then(b=>{
    progress.now++;progress.cb?.();
    const d=new DataView(b),jl=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,jl))),off=28+jl,parts={};
    for(const [k,e] of Object.entries(j.extras.parts)){
      const P=new Int16Array(b.slice(off+e.p,off+e.p+e.v*6)),N=new Int8Array(b,off+e.n,e.v*4),M=new Uint8Array(b,off+e.m,e.v*2),q=new Int16Array(e.v*4);
      for(let i=0;i<e.v;i++){q[i*4]=P[i*3];q[i*4+1]=P[i*3+1];q[i*4+2]=P[i*3+2];q[i*4+3]=M[i*2]*256+M[i*2+1]}
      const x=e.w===2?new Uint16Array(b.slice(off+e.x,off+e.x+e.i*2)):new Uint32Array(b.slice(off+e.x,off+e.x+e.i*4));
      parts[k]={q,n:N,i:x,v:e.v,s:e.s||1/8000,b:e.b};
    }
    return {meta:j.extras.meta,parts};
  });
}
export function partGeometry(p){
  const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(p.q,4);
  g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0));g.setAttribute('aMat',new T.InterleavedBufferAttribute(b,1,3));
  g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p.n,4),3,0,true));g.setAttribute('aRnd',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p.n,4),1,3,true));
  g.setIndex(new T.BufferAttribute(p.i,1));g.boundingSphere=new T.Sphere(new T.Vector3(),1e9);return g;
}
/* join several parts of the same scale to one mesh; each may carry an offset matrix */
export function joinParts(list){
  let v=0,n=0;for(const p of list){v+=p.v;n+=p.i.length}
  const q=new Int16Array(v*4),N=new Int8Array(v*4),I=v<65536?new Uint16Array(n):new Uint32Array(n);let a=0,c=0;
  for(const p of list){q.set(p.q,a*4);N.set(p.n,a*4);for(let i=0;i<p.i.length;i++)I[c+i]=p.i[i]+a;a+=p.v;c+=p.i.length}
  return {q,n:N,i:I,v,s:list[0].s};
}

/* ---------- materials ---------- */
export const U={time:{value:0},night:{value:0},lit:{value:0},wet:{value:0},slow:{value:0}};
const V3=(n,k)=>Array.from({length:n},()=>new T[k]());
/* what every material knows about the light of the town */
export const CL={clP:{value:V3(6,'Vector4')},clD:{value:V3(6,'Vector3')},clL:{value:V3(5,'Vector3')},clM:{value:null},clS:{value:330},clN:U.night,clW:U.wet,clI:U.lit,clB:{value:new T.Color(0,0,0)},clA:{value:1},clC:{value:0},clT:U.time,clF:{value:new T.Matrix4()},clFt:{value:null},clFo:{value:0}};
/* the sky as window panes see it */
export const SK={skT:{value:new T.Color('#4d86ab')},skM:{value:new T.Color('#d5dfe0')},skL:{value:new T.Color('#b7a68f')},skS:{value:new T.Color('#ffe9cd')},skD:{value:new T.Vector3(.5,.7,.4)}};
const hex=h=>new T.Color(h);   // sRGB hex -> linear
const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export {NOISE};
/* legs and arms swing in the shader; the figure is 32000 units high */
const WALK=` {vec3 q=position/32000.;float ph=uTime*aWalk.x*7.2+aWalk.y,st=clamp(aWalk.x,0.,1.),sd=q.x>0.?1.:-1.;
 float arm=smoothstep(.095,.115,abs(q.x))*step(.44,q.y)*(1.-smoothstep(.745,.80,q.y)),leg=1.-smoothstep(.40,.50,q.y);
 float a=st*(leg*sin(ph)*.52*sd-arm*sin(ph)*.50*sd),py=mix(.49,.755,arm);float kn=st*leg*max(0.,sin(ph*1.+1.3*sd+(sd>0.?0.:3.14159)))*.0;
 vec2 r=vec2(q.y-py,q.z);float c=cos(a),s=sin(a);if(arm+leg>0.){q.y=py+r.x*c+r.y*s;q.z=r.y*c-r.x*s;}
 q.y+=st*abs(cos(ph))*.012+(1.-st)*sin(uTime*1.7+aWalk.y)*.0022*smoothstep(.45,.8,q.y);transformed=q*32000.;}`;
/* world kit: colour, roughness, metalness, glow for each of the 32 paints */
export const PAINT=['wall','wallb','trim','roof','glass','door','wood','dark','steel','leaf','leafb','trunk','stone','stoned','brick','fabric','white','red','yellow','blue','green','orange','black','neon','neonb','neonc','gold','lamp','sand','concrete','pink','teal','skina','skinb','skinc','skind','hairb','hairr','hairy','hairg','denim','khaki','navy','cream','rust','olive','plum','sole'];
const BASE={wall:['#ffffff',.78],wallb:['#e8dcc8',.78],trim:['#efe6d6',.7],roof:['#b4553a',.72],glass:['#22303d',.10],door:['#5a3626',.5],wood:['#8a5a38',.66],dark:['#2b2d33',.5],steel:['#9aa4ad',.32,.75],leaf:['#6d8449',.92],leafb:['#4d6338',.92],trunk:['#5b4030',.85],stone:['#cdbfa6',.82],stoned:['#9c8f7d',.85],brick:['#a4563f',.85],fabric:['#ffffff',.8],white:['#f1efe9',.55],red:['#c62f2a',.42],yellow:['#efb52c',.45],blue:['#2f63ad',.45],green:['#3b7d4c',.5],orange:['#e8762b',.45],black:['#17181b',.6],neon:['#ff4a7d',.5,0,1],neonb:['#37c8ff',.5,0,1],neonc:['#ffd34a',.5,0,1],gold:['#e2a83a',.28,.85],lamp:['#ffe2ae',.4,0,.9],sand:['#d9a984',.7],concrete:['#a9a7a1',.86],pink:['#cf8fa6',.88],teal:['#2f8d8b',.5],skina:['#e3ab88',.55],skinb:['#c98a5e',.55],skinc:['#9c6440',.55],skind:['#6e432b',.55],hairb:['#1d1719',.5],hairr:['#b94c18',.55],hairy:['#d9ab55',.55],hairg:['#c3c6cc',.5],denim:['#3f5a82',.85],khaki:['#a08a64',.85],navy:['#232f4d',.85],cream:['#e9ddc6',.8],rust:['#a4492c',.75],olive:['#66703f',.85],plum:['#633a58',.8],sole:['#eae5da',.6]};
export function worldMaterial(over={},folk=false){
  const pal=[],prp=[];
  for(const k of PAINT){const b=[...BASE[k]],o=over[k];if(typeof o==='string')b[0]=o;else if(o)o.forEach((v,i)=>b[i]=v);const c=hex(b[0]);pal.push(new T.Vector4(c.r,c.g,c.b,b[1]));prp.push(new T.Vector2(b[2]||0,b[3]||0))}
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1,side:T.FrontSide});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,SK,{uPal:{value:pal},uPrp:{value:prp},uNight:U.night,uLit:U.lit,uTime:U.time});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute float aMat,aRnd;attribute vec3 aTint,aTint2;${folk?'attribute vec2 aWalk;uniform float uTime;':''}uniform vec4 uPal[48];uniform vec2 uPrp[48];varying vec4 vCol;varying vec4 vPr;varying vec3 vWp;flat varying float vId;flat varying float vNear;`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
 float mm=floor(aMat/256.+.001);int mi=int(mm);float ao=(aMat-mm*256.)/255.;vCol=uPal[mi];if(mi==0)vCol.rgb*=aTint;if(mi==15)vCol.rgb*=aTint2;vPr=vec4(uPrp[mi],ao,aRnd*.5+.5);vId=mm;
${folk?WALK:''}
 vNear=position.y>2500.?1.:0.;
 #ifdef USE_INSTANCING
 vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vPr.w=fract(vPr.w*7.13+dot(floor(instanceMatrix[3].xz*3.),vec2(.137,.291)));
 #else
 vWp=(modelMatrix*vec4(position,1.)).xyz;
 #endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vCol;varying vec4 vPr;varying vec3 vWp;flat varying float vId;flat varying float vNear;uniform float uNight,uLit,uTime;uniform vec3 skT,skM,skL,skS,skD;${NOISE}`)
     .replace('#include <color_fragment>',`${folk?'':'float nd=length(vViewPosition);if(nd<4.6&&vWp.y>-90.&&vNear>.5){if((nd-2.2)/2.4<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;}'}float fw=max(length(dFdx(vWp)),length(dFdy(vWp))),fz=smoothstep(.05,.16,fw),brush=mix(vn(vWp*vec3(1.7,.9,1.7)),.5,smoothstep(.18,.6,fw))*.6+mix(vn(vWp*6.1),.5,fz)*.4;bool leafy=vId>8.5&&vId<10.5;float fl=leafy?mix(vn(vWp*9.),.5,smoothstep(.03,.12,fw)):0.;
 vec4 qC=clamp(vCol,0.,1.);float qA=clamp(vPr.z,0.,1.);/* pieces smaller than a pixel would otherwise give values far outside and glitter */
 diffuseColor.rgb=qC.rgb*(leafy?.62+.76*fl:.90+.20*brush)*mix(.66,1.,qA);bool win=vId>3.5&&vId<4.5;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(qC.a+(brush-.5)*.18,.04,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(vPr.x,0.,1.);')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 if(win){float on=step(1.-uLit,vPr.w);{vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix)+(vec3(h31(vec3(vPr.w*91.,1.,2.)),h31(vec3(vPr.w*57.,4.,5.)),h31(vec3(vPr.w*33.,7.,8.)))-.5)*.05),V=normalize(vWp-cameraPosition),Q=reflect(V,wn);float fr=.17+.83*pow(1.-abs(dot(V,wn)),3.);
  vec3 sk=mix(skM,skT,smoothstep(0.,.55,Q.y));float az=atan(Q.x,Q.z)*8.+vWp.x*.02,hz=.06+.20*h31(vec3(floor(az),3.,1.));sk=mix(mix(skL,skM,.25)*.42,sk,smoothstep(hz-.012,hz+.012,Q.y));sk+=skS*(pow(max(dot(Q,skD),0.),24.)*.5+pow(max(dot(Q,skD),0.),mix(700.,60.,fz))*mix(14.,1.2,fz));
  float cu=fract(vPr.w*9.13);vec3 inn=cu>.62?mix(vec3(.60,.55,.47),vec3(.42,.46,.48),fract(cu*31.))*(.55+.45*mix(vn(vWp*vec3(14.,.4,14.)),.5,smoothstep(.02,.07,fw)))*.34:vec3(.035,.032,.030)*(1.+mix(vn(vWp*1.7),.5,fz));totalEmissiveRadiance+=(sk*fr*.80+inn*(1.-fr)*(.15+.85*(1.-uNight))*dot(skM,vec3(.33)))*(1.-on*.8);}vec3 wc=mix(vec3(1.,.62,.26),vec3(1.,.86,.62),fract(vPr.w*17.3));if(fract(vPr.w*5.7)>.86)wc=vec3(.55,.8,1.);totalEmissiveRadiance+=wc*on*(.35+.9*uNight)*(.6+.4*vn(vWp*2.));}
 else if(vPr.y>0.)totalEmissiveRadiance+=qC.rgb*clamp(vPr.y,0.,1.)*mix(.25,3.2,uNight);`)
     .replace('#include <aomap_fragment>','float amb=qA;reflectedLight.indirectDiffuse*=mix(.12,1.,amb);reflectedLight.indirectSpecular*=amb*amb;reflectedLight.directDiffuse*=mix(.7,1.,amb);if(leafy){float tr=max(dot(normalize(vWp-cameraPosition),skD),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*skS*vec3(1.10,1.25,.45)*(.10+.75*tr*tr*tr)*(.35+.65*amb)*(1.-uNight);}');
  };
  m.customProgramCacheKey=()=>folk?'folk':'world';return m;
}
/* ---------- instance pool: many copies of the kit pieces, only the visible ones are sent ---------- */
const _m=new T.Matrix4(),_f=new T.Frustum(),_s=new T.Sphere(),_v=new T.Vector3(),_q=new T.Quaternion(),_e=new T.Euler();
/* only throws a shadow: the simple version of a piece does that job for the detailed one */
export const HID=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false});
export class Pool{
  constructor(model,mat){this.model=model;this.mat=mat;this.types={};this.group=new T.Group();this.group.matrixAutoUpdate=false}
  has(t){return !!this.model.parts[t]}
  type(t){
    if(this.types[t])return this.types[t];const p=this.model.parts[t];if(!p)throw Error('no kit piece '+t);const lo=this.model.parts[t+'~'];
    const b=p.b,c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],r=Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2;
    return this.types[t]={p,lo,c,r,list:[],mesh:null,low:null,name:t};
  }
  add(t,x,y,z,ry=0,sc=1,a=null,b=null){
    const k=this.type(t),o={x,y,z,ry,sc,rx:0,rz:0,a:a||[1,1,1],b:b||[1,1,1],m:new Float32Array(16),on:true,k,cx:0,cy:0,cz:0};this.set(o);k.list.push(o);return o;
  }
  set(o){
    const k=o.k,s=k.p.s*o.sc;_e.set(o.rx,o.ry,o.rz,'YXZ');_q.setFromEuler(_e);_m.compose(_v.set(o.x,o.y,o.z),_q,new T.Vector3(s,s,s));o.m.set(_m.elements);
    const c=_v.set(...k.c).multiplyScalar(o.sc).applyQuaternion(_q);o.cx=o.x+c.x;o.cy=o.y+c.y;o.cz=o.z+c.z;
  }
  _mesh(k,p){
    const n=Math.max(4,k.list.length),g=partGeometry(p);g.setAttribute('aTint',new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('aTint2',new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));if(this.folk)g.setAttribute('aWalk',new T.InstancedBufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage));
    const m=new T.InstancedMesh(g,this.mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.cap=n;this.group.add(m);return m;
  }
  _make(k){for(const m of [k.mesh,k.low])if(m){this.group.remove(m);m.geometry.dispose();m.dispose()}k.mesh=this._mesh(k,k.p);k.low=k.lo?this._mesh(k,k.lo):null;if(k.sh){this.group.remove(k.sh);k.sh.geometry.dispose();k.sh.dispose();k.sh=null}if(k.low&&!this.folk){k.mesh.castShadow=k.low.castShadow=false;const s=k.sh=new T.InstancedMesh(partGeometry(k.lo),HID,k.low.cap);s.instanceMatrix.setUsage(T.DynamicDrawUsage);s.frustumCulled=false;s.castShadow=true;s.count=0;this.group.add(s)}}
  update(cam,fx,fz,near=62,far=420){
    _m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_m);const cx=cam.position.x,cz=cam.position.z;
    for(const t in this.types){
      const k=this.types[t];if(!k.list.length)continue;
      if(!k.mesh||k.mesh.cap<k.list.length)this._make(k);
      const vis=this.folk?95:Math.min(far,30+k.r*75),lod=this.folk?24:50;let n=0,l=0,c0=0;
      for(const o of k.list){
        if(!o.on)continue;const r=k.r*o.sc,dx=o.cx-cx,dz=o.cz-cz,d=Math.sqrt(dx*dx+dz*dz)-r;if(d>vis)continue;
        const ex=o.cx-fx,ez=o.cz-fz;let see=ex*ex+ez*ez<(near+r)*(near+r)*.5&&d<near;_s.center.set(o.cx,o.cy,o.cz);_s.radius=r;if(!see&&!_f.intersectsSphere(_s))continue;
        if(k.sh)k.sh.instanceMatrix.array.set(o.m,c0++*16);const lo=k.low&&d>lod,m=lo?k.low:k.mesh,i=lo?l++:n++;m.instanceMatrix.array.set(o.m,i*16);m.geometry.attributes.aTint.array.set(o.a,i*3);m.geometry.attributes.aTint2.array.set(o.b,i*3);if(this.folk){const w=m.geometry.attributes.aWalk.array;w[i*2]=o.w||0;w[i*2+1]=o.ph||0}
      }
      if(k.sh){k.sh.count=c0;k.sh.visible=c0>0;const a=k.sh.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,c0*16);a.needsUpdate=true}
      for(const [m,c] of [[k.mesh,n],[k.low,l]])if(m){m.count=c;m.visible=c>0;if(c){for(const a of this.folk?[m.instanceMatrix,m.geometry.attributes.aTint,m.geometry.attributes.aTint2,m.geometry.attributes.aWalk]:[m.instanceMatrix,m.geometry.attributes.aTint,m.geometry.attributes.aTint2]){a.clearUpdateRanges();a.addUpdateRange(0,c*a.itemSize);a.needsUpdate=true}}}
    }
  }
  /* everything at once, in the simple version: only for the shadow of the whole town */
  all(){for(const t in this.types){const k=this.types[t];if(!k.list.length)continue;if(!k.mesh||k.mesh.cap<k.list.length){k.mesh&&this.group.remove(k.mesh);k.mesh=null}if(!k.mesh)this._make(k);const m=k.low||k.mesh;let n=0;for(const o of k.list)if(o.on)m.instanceMatrix.array.set(o.m,n++*16);m.count=n;m.visible=n>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.needsUpdate=true;for(const q of [k.mesh,k.sh])if(q&&q!==m)q.visible=false}}
  dispose(){for(const t in this.types)for(const m of [this.types[t].mesh,this.types[t].low,this.types[t].sh])if(m){m.geometry.dispose();m.dispose()}}
}
/* ---------- studio: backdrop, light ---------- */
export function makeStudio(scene,renderer,L){
  // L:{top,mid,low,sun,sunCol,sunPow,sky,bokeh}
  SK.skT.value.copy(hex(L.top));SK.skM.value.copy(hex(L.mid));SK.skL.value.copy(hex(L.low));SK.skS.value.copy(hex(L.sunCol)).multiplyScalar(Math.min(1,(L.sunPow??3)/3));SK.skD.value.set(...L.sun).normalize();
  if(L.town){CL.clB.value.copy(hex(L.sunCol)).multiply(hex(L.bounce||L.low)).multiplyScalar((L.sunPow??3)*SK.skD.value.y*(L.night?0:.42));CL.clC.value=L.cloud||0;CL.clA.value=L.amb??1}
  const u={top:{value:hex(L.top)},mid:{value:hex(L.mid)},low:{value:hex(L.low)},sd:{value:new T.Vector3(...L.sun).normalize()},sc:{value:hex(L.sunCol)},bk:{value:L.bokeh??.0},bc:{value:hex(L.bokehCol||L.sunCol)}};
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform vec3 top,mid,low,sd,sc,bc;uniform float bk;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(mid,top,smoothstep(0.,.62,y));c=mix(c,low,smoothstep(.02,-.35,y));float s=max(0.,dot(n,sd));c+=sc*(pow(s,6.)*.22+pow(s,60.)*.5+smoothstep(.9992,.9997,s)*6.);
 if(bk>0.){vec2 a=vec2(atan(n.x,n.z)*6.,y*9.);for(int k=0;k<2;k++){vec2 g=floor(a),f=fract(a)-.5;float r=h(g+float(k)*17.);vec2 o=vec2(h(g+3.1),h(g+7.7))*.5-.25;float q=.10+.22*h(g+5.);float l=length(f-o);if(r>.60&&y>-.08&&y<.55)c+=mix(sc,bc,h(g+9.))*bk*smoothstep(q,q*.86,l)*(.55+.45*smoothstep(q*.6,q,l))*(1.-smoothstep(.12,.5,y));a=a*1.6+3.7;}}
 gl_FragColor=vec4(c,1.);}`});
  const sky=new T.Mesh(new T.SphereGeometry(1,40,24),mat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const es=new T.Scene(),sk2=new T.Mesh(sky.geometry,mat.clone());sk2.material.vertexShader='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*50.,1.);}';es.add(sk2);
  const soft=(x,y,z,w,h,c,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:hex(c).multiplyScalar(p),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
  soft(0,30,0,34,20,L.soft||'#ffffff',L.softPow??2.4);soft(-30,12,10,10,26,L.top,1.6);  // soft boxes give the paint its long clean highlights
  if(L.town){const q=hex(L.low).lerp(hex(L.mid),.25);for(let i=0;i<26;i++){const a=i/26*6.283,h=3.5+((i*7)%5)*1.5,w=9.5,m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:q.clone().multiplyScalar((L.night?.20:.34)+((i*5)%4)*.07),side:T.DoubleSide}));m.position.set(Math.sin(a)*40,h/2-1,Math.cos(a)*40);m.lookAt(0,h/2-1,0);es.add(m);if(L.night)for(let k=0;k<3;k++){const c=new T.Mesh(new T.PlaneGeometry(1.1,1.5),new T.MeshBasicMaterial({color:hex('#ffc27a').multiplyScalar(2.6),side:T.DoubleSide}));c.position.set(Math.sin(a+(k-1)*.07)*39,.4+((i+k*2)%3)*2,Math.cos(a+(k-1)*.07)*39);c.lookAt(0,c.position.y,0);es.add(c)}}}
  const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(es,.02,.1,200).texture;pm.dispose();scene.environment=env;scene.environmentIntensity=L.env??.8;
  const sun=new T.DirectionalLight(hex(L.sunCol),L.sunPow??3.4);sun.position.set(...L.sun).normalize().multiplyScalar(120);sun.castShadow=true;scene.add(sun,sun.target);
  const hemi=new T.HemisphereLight(hex(L.sky||L.top),hex(L.bounce||L.low),L.hemi??.5);scene.add(hemi);
  scene.fog=new T.Fog(hex(L.fog||L.mid),L.fogNear??150,L.fogFar??620);
  return {sky,sun,hemi,env,u};
}
const _a=new T.Vector3(),_b=new T.Vector3();
export function aimSun(sun,x,y,z,half,size){
  const c=sun.shadow.camera;if(c.right!==half||sun.shadow.mapSize.x!==size){c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=300;c.updateProjectionMatrix();sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2}
  _a.copy(sun.position).sub(sun.target.position).normalize();const t=2*half/size;   // move in whole shadow pixels so that edges do not swim
  const r=_b.set(0,1,0).cross(_a).normalize(),u=new T.Vector3().crossVectors(_a,r),p=new T.Vector3(x,y,z),px=Math.round(p.dot(r)/t)*t,py=Math.round(p.dot(u)/t)*t,pz=p.dot(_a);
  p.set(0,0,0).addScaledVector(r,px).addScaledVector(u,py).addScaledVector(_a,pz);sun.target.position.copy(p);sun.position.copy(p).addScaledVector(_a,150);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
}
/* ---------- lens: tilt-shift blur, bloom, grade ---------- */
const FS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Lens{
  constructor(r){
    this.r=r;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T.Mesh(new T.BufferGeometry(),null);this.quad.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.quad.geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));this.quad.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.quad);
    const H=T.HalfFloatType,o={type:H,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.main=new T.WebGLRenderTarget(4,4,{type:H,samples:4,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.main.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
    this.half=new T.WebGLRenderTarget(4,4,o);this.blur=new T.WebGLRenderTarget(4,4,o);this.ao=new T.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.ao2=new T.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.ray=new T.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.sh={sunV:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color(0,0,0)},air:{value:0},tn:{value:new T.Vector2(1,1)},rt:{value:null},zt:{value:null},ot:{value:null},opx:{value:new T.Vector2()},ok:{value:1}};this.sun=null;this.aoOn=true;this.tidy=new T.WebGLRenderTarget(4,4,o);this.bl=[0,1,2,3].map(()=>new T.WebGLRenderTarget(4,4,o));this.bu=[0,1,2].map(()=>new T.WebGLRenderTarget(4,4,o));
    const sm=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:FS,fragmentShader:f,depthTest:false,depthWrite:false});
    this.k={near:{value:.3},far:{value:900},focus:{value:9},tilt:{value:1},px:{value:new T.Vector2()},asp:{value:1.7},f0:{value:4},f1:{value:46},f2:{value:150},band:{value:1}};
    const COC=`uniform float near,far,f0,f1,f2,tilt,band;float lin(float z){return near*far/(far-z*(far-near));}
float coc(float d,vec2 v){float n=smoothstep(f0,f0*.35,d);if(n>.0)return -clamp(n*tilt,0.,1.);float a=smoothstep(f1,f2,d)*.95;float b=smoothstep(.26,.0,v.y)*.7+smoothstep(.70,1.,v.y)*.5;return clamp((a+b*band)*tilt,0.,1.);}`;
    const AO=`uniform sampler2D ot;uniform vec2 opx;uniform float ok;float aoAt(vec2 v){if(ok<.5)return 1.;return texture2D(ot,v+opx*.5).r;}`;
    this.mAob=sm({t:{value:null},px:{value:new T.Vector2()}},`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){gl_FragColor=vec4((texture2D(t,v+px*vec2(-1.5,-1.5)).r+texture2D(t,v+px*vec2(.5,-1.5)).r+texture2D(t,v+px*vec2(-1.5,.5)).r+texture2D(t,v+px*.5).r)*.25);}`);
    this.mAo=sm({near:this.k.near,far:this.k.far,z:{value:null},px:{value:new T.Vector2()},tn:this.sh.tn},`varying vec2 v;uniform sampler2D z;uniform vec2 px,tn;uniform float near,far;float lin(float z){return near*far/(far-z*(far-near));}vec3 pos(vec2 u){float d=lin(texture2D(z,u).r);return vec3((u*2.-1.)*tn*d,-d);}
void main(){vec3 p=pos(v);float d=-p.z;if(d>110.){gl_FragColor=vec4(1.);return;}vec3 a=pos(v+vec2(px.x,0.))-p,b=p-pos(v-vec2(px.x,0.)),e=pos(v+vec2(0.,px.y))-p,f=p-pos(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f));
 ivec2 g=ivec2(gl_FragCoord.xy)&3;float an=float((g.x*5+g.y*7)&15)/16.*6.2832,R=.75,rr=min(R/(d*tn.y)*.5,.12),o=0.;for(int i=0;i<9;i++){float k=(float(i)+.5+float((g.x+g.y*3)&3)*.22)/9.6;float t=an+float(i)*2.39996;vec2 u=v+vec2(cos(t)*tn.y/tn.x,sin(t))*rr*k;vec3 q=pos(u)-p;float l2=dot(q,q);o+=max(0.,dot(q,n)/sqrt(l2+1e-4)-.10)*smoothstep(R*R*1.7,0.,l2);}
 float ao=clamp(1.-o/9.*2.1,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(60.,110.,d)));}`);
    this.mRay=sm({z:{value:null},sp:{value:new T.Vector2()},asp:this.k.asp},`varying vec2 v;uniform sampler2D z;uniform vec2 sp;uniform float asp;void main(){vec2 d=(sp-v)*.92;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5),o=0.;for(int i=0;i<16;i++){vec2 u=v+d*(float(i)+n)/16.;vec2 q=(u-sp)*vec2(asp,1.);o+=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?.35*exp(-dot(q,q)*3.):step(.99999,texture2D(z,u).r)*exp(-dot(q,q)*3.);}gl_FragColor=vec4(o/16.);}`);
    this.mHalf=sm({...this.k,ot:this.sh.ot,opx:this.sh.opx,ok:this.sh.ok,t:{value:null},z:{value:null}},`${COC}${AO}varying vec2 v;uniform sampler2D t,z;uniform vec2 px;void main(){vec3 c=vec3(0);float w=0.,cc=coc(lin(texture2D(z,v).r),v);for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)-.5)*px;vec3 s=min(texture2D(t,v+o).rgb,vec3(14.));float k=1./(1.+max(s.r,max(s.g,s.b))*.25);c+=s*k;w+=k;}gl_FragColor=vec4(c/w*aoAt(v),cc);}`);
    this.mBlur=sm({t:{value:null},px:{value:new T.Vector2()},R:{value:9}},`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float R;void main(){vec4 c=texture2D(t,v);float ca=abs(c.a);vec3 s=c.rgb;float w=1.,nr=0.;ivec2 g=ivec2(gl_FragCoord.xy)&3;float a=float((g.x*5+g.y*7)&15)/16.*2.39996;
 for(int i=1;i<32;i++){float f=sqrt(float(i)/31.);a+=2.39996;vec2 o=vec2(cos(a),sin(a))*f*R;vec4 q=texture2D(t,v+o*px);float e=q.a<0.?-q.a:min(q.a,ca);   // things in front may smear over sharp ones, things behind may not
  float k=smoothstep(f-.16,f+.08,e);s+=q.rgb*k;w+=k;if(q.a<0.)nr+=k;}
 gl_FragColor=vec4(s/w,smoothstep(.0,.55,nr/31.*1.6));}`);
    this.mTidy=sm({t:{value:null},px:{value:new T.Vector2()}},`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){gl_FragColor=(texture2D(t,v+px*vec2(-1.5,-1.5))+texture2D(t,v+px*vec2(.5,-1.5))+texture2D(t,v+px*vec2(-1.5,.5))+texture2D(t,v+px*.5))*.25;}`);
    this.mDown=sm({t:{value:null},px:{value:new T.Vector2()},first:{value:0}},`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(t,v).rgb;float w0=1./(1.+max(c.r,max(c.g,c.b))*first);c*=w0*.25;float ws=w0*.25;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.)*px;vec3 q=texture2D(t,v+o).rgb;float k=.1875/(1.+max(q.r,max(q.g,q.b))*first);c+=q*k;ws+=k;}c/=ws;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.2,l);}gl_FragColor=vec4(c,1.);}`);
    this.mUp=sm({t:{value:null},b:{value:null},px:{value:new T.Vector2()}},`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=0;i<9;i++){vec2 o=vec2(i%3-1,i/3-1);c+=texture2D(t,v+o*px).rgb*(o.x==0.?2.:1.)*(o.y==0.?2.:1.)/16.;}gl_FragColor=vec4(c+texture2D(b,v).rgb,1.);}`);
    this.g={t:{value:null},h:{value:null},b:{value:null},bloom:{value:.55},exp:{value:1},sat:{value:1.12},warm:{value:new T.Vector3(1,1,1)},vig:{value:.34},speed:{value:0},hurt:{value:0},gray:{value:0},flash:{value:0},time:U.time,asp:{value:1.7},px:{value:new T.Vector2()},fade:{value:0},...this.sh,...this.k,px:{value:new T.Vector2()},asp:{value:1.7}};
    this.mOut=sm(this.g,`${COC}${AO}varying vec2 v;uniform vec3 sunV,sunC;uniform vec2 tn;uniform float air;uniform sampler2D rt,zt;uniform sampler2D t,h,b;uniform vec3 warm;uniform vec2 px;uniform float bloom,exp,sat,vig,speed,hurt,gray,flash,time,asp,fade;
vec3 film(vec3 x){x*=.82;vec3 a=x*(x*2.51+.03),c=x*(x*2.43+.59)+.14;return clamp(a/c,0.,1.);}
void main(){vec2 c=v-.5;float r=dot(c*vec2(asp,1.),c*vec2(asp,1.));vec4 B=texture2D(h,v);vec3 s=texture2D(t,v).rgb*aoAt(v);s=min(s,vec3(30.));
 float own=0.;for(int i=0;i<4;i++)own+=abs(coc(lin(texture2D(zt,v+(vec2(i&1,i>>1)-.5)*px).r),v))*.25;vec3 o=mix(s,B.rgb,max(smoothstep(.03,.26,own),smoothstep(.04,.30,B.a)));
 if(speed>.01){vec3 q=vec3(0);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=0;i<7;i++){float f=(float(i)+n)/7.;q+=min(texture2D(h,.5+c*(1.-f*.11*speed)).rgb,vec3(30.));}o=mix(o,q/7.,smoothstep(.10,.55,r)*min(1.,speed*1.3));}
 if(air>.001){float zz=texture2D(zt,v).r,d=near*far/(far-zz*(far-near));vec3 rd=normalize(vec3((v*2.-1.)*tn,-1.));float c0=max(dot(rd,sunV),0.);float fg=1.-exp2(-min(d,420.)*.0079);o+=sunC*air*(fg*(pow(c0,5.)*.30+pow(c0,1.6)*.05)*(zz>.99999?.45:1.)+texture2D(rt,v).r*.42);}
 o+=texture2D(b,v).rgb*bloom;o*=exp*warm;o*=1.-vig*smoothstep(.12,.95,r);
 o=film(o);float l=dot(o,vec3(.2126,.7152,.0722));o=mix(o,o*vec3(.90,.99,1.13),(1.-smoothstep(.0,.42,l))*.55);o=mix(vec3(l),o,sat*(1.-gray*.75));o=mix(o,o*o*(3.-2.*o),.22);o=mix(o,vec3(.55,.03,.02),hurt*smoothstep(.12,.7,r));o+=flash;o=mix(o,vec3(.035,.03,.04),fade);
 o=pow(max(o,0.),vec3(1./2.2));o+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.98,78.23)))*43758.5)-.5)/170.;gl_FragColor=vec4(o,1.);}`);
    this.on=true;
  }
  size(w,h,q=1,ms=4){
    this.w=w;this.h=h;if(this.main.samples!==ms){this.main.samples=ms}
    this.main.setSize(w,h);const a=w>>1,b=h>>1;this.half.setSize(a,b);this.blur.setSize(a,b);this.tidy.setSize(a,b);this.mTidy.uniforms.px.value.set(1/a,1/b);this.ao.setSize(a,b);this.ao2.setSize(a,b);this.mAob.uniforms.px.value.set(1/a,1/b);this.ray.setSize(Math.max(2,a>>2),Math.max(2,b>>2));this.mAo.uniforms.px.value.set(1/a,1/b);this.sh.opx.value.set(1/a,1/b);let x=a>>1,y=b>>1;for(let i=0;i<4;i++){this.bl[i].setSize(Math.max(2,x),Math.max(2,y));if(i<3)this.bu[i].setSize(Math.max(2,x),Math.max(2,y));x>>=1;y>>=1}
    this.k.px.value.set(1/w,1/h);this.mBlur.uniforms.px.value.set(1/a,1/b);this.R=h/1080*13;this.g.asp.value=w/h;this.g.px.value.set(1/w,1/h);
  }
  pass(m,to){this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(scene,cam){
    const r=this.r;r.setRenderTarget(this.main);r.render(scene,cam);this.k.near.value=cam.near;this.k.far.value=cam.far;const z=this.main.depthTexture,q=this.sh,th=Math.tan(cam.fov*Math.PI/360);q.tn.value.set(th*cam.aspect,th);q.zt.value=z;q.ok.value=this.aoOn?1:0;
    if(this.aoOn){this.mAo.uniforms.z.value=z;this.pass(this.mAo,this.ao);this.mAob.uniforms.t.value=this.ao.texture;this.pass(this.mAob,this.ao2);q.ot.value=this.ao2.texture}
    q.air.value=0;if(this.sun){const d=q.sunV.value.copy(this.sun.d).transformDirection(cam.matrixWorldInverse);q.air.value=this.sun.k;q.sunC.value.copy(this.sun.c);const fr=Math.min(1,Math.max(0,(-d.z-.05)*3));if(fr>0){this.mRay.uniforms.z.value=z;this.mRay.uniforms.sp.value.set(.5+.5*d.x/-d.z/q.tn.value.x,.5+.5*d.y/-d.z/q.tn.value.y);this.pass(this.mRay,this.ray)}else{r.setRenderTarget(this.ray);r.clear()}q.rt.value=this.ray.texture}
    this.mHalf.uniforms.t.value=this.main.texture;this.mHalf.uniforms.z.value=this.main.depthTexture;this.pass(this.mHalf,this.half);
    this.mBlur.uniforms.t.value=this.half.texture;this.mBlur.uniforms.R.value=this.R;this.pass(this.mBlur,this.blur);this.mTidy.uniforms.t.value=this.blur.texture;this.pass(this.mTidy,this.tidy);
    let src=this.tidy;for(let i=0;i<4;i++){this.mDown.uniforms.t.value=src.texture;this.mDown.uniforms.px.value.set(1/src.width,1/src.height);this.mDown.uniforms.first.value=i?0:1;this.pass(this.mDown,this.bl[i]);src=this.bl[i]}
    for(let i=2;i>=0;i--){this.mUp.uniforms.t.value=src.texture;this.mUp.uniforms.b.value=this.bl[i].texture;this.mUp.uniforms.px.value.set(1/src.width,1/src.height);this.pass(this.mUp,this.bu[i]);src=this.bu[i]}
    this.g.t.value=this.main.texture;this.g.h.value=this.tidy.texture;this.g.b.value=src.texture;this.pass(this.mOut,null);
  }
}
/* ---------- light of the city: headlights, brake lights, lamps, soft contact shadows, a shadow for the whole town ---------- */
const FAR=`uniform mat4 clF;uniform highp sampler2D clFt;uniform float clFo;
float farSun(vec3 p,vec3 n){vec3 c=(clF*vec4(p+n*.55,1.)).xyz;if(clFo<.5||c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;vec2 q=c.xy*2048.-.5,f=fract(q);q=(floor(q)+.5)/2048.;float z=c.z-.0011,e=1./2048.;
 vec4 d=step(vec4(z),vec4(texture2D(clFt,q).r,texture2D(clFt,q+vec2(e,0.)).r,texture2D(clFt,q+vec2(0.,e)).r,texture2D(clFt,q+e).r));return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);}`;
export function litByCity(m,road=true){
  const car=road==='car',R=road===true,old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);Object.assign(s.uniforms,CL);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vCl;${car?'varying float vSun;'+FAR:''}`).replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvCl=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvCl=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'+(car?'\nvSun=farSun(vec3(vCl.x,vCl.y+.35,vCl.z),vec3(0.,1.,0.));':''));
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCl;uniform vec4 clP[6];uniform vec3 clD[6];uniform vec3 clL[5];uniform sampler2D clM;uniform float clS,clN,clW,clI,clC,clT,clA;uniform vec3 clB;${car?'varying float vSun;':''}${FAR}
vec3 cityLight(vec3 p,vec3 n,vec4 lm){vec3 o=vec3(0.);
 if(clN>.05){float dy=p.y-lm.g*64.;o+=vec3(1.,.70,.40)*lm.r*5.0*exp(-dy*dy*.045)*(.55+.45*abs(n.y));${R?'o+=vec3(1.,.72,.42)*lm.b*lm.b*(.35+.65*smoothstep(.35,.65,vn2(p.xz*.16)))*clI*1.9;':''}
  ${car?'':`float hd=0.;for(int i=0;i<${R?6:2};i++){vec3 r=p-clP[i].xyz;vec2 d=clD[i].xy;float f=dot(r.xz,d),l=r.x*d.y-r.z*d.x;if(f>1.6&&f<75.){float w=.75+f*.23,a=max(abs(l)-.45,0.),h=(r.y-.35)/(.9+f*.15);float b=exp(-a*a/(w*w))*smoothstep(1.7,5.,f)*exp(-f*.052)*exp(-h*h);b*=n.y>.7?1.:.35+.65*max(0.,-dot(n.xz,d));hd+=b*clP[i].w;}
   else if(f<-1.2){float q=(f+2.2)*(f+2.2)*.55+l*l*.40+r.y*r.y*.5;o+=vec3(1.,.05,.02)*exp(-q)*(.25+1.1*clD[i].z)*clP[i].w;}}
   o+=vec3(1.,.90,.72)*7.4*(1.-exp(-hd*.90));/* many headlights together do not burn the road white */`}
  o*=clN;}
 return o;}
${R?`/* the dark under a car: the closer the body, the darker */
float under(vec3 p){float o=1.;for(int i=0;i<6;i++){vec3 r=p-clP[i].xyz;if(dot(r.xz,r.xz)<14.&&abs(r.y)<4.){vec2 d=clD[i].xy;float f=dot(r.xz,d),l=r.x*d.y-r.z*d.x,h=max(0.,-r.y-.1);vec2 q=max(abs(vec2(l,f))-vec2(.55,1.62),0.);o*=1.-.88*exp(-dot(q,q)*4.2/(1.+h*4.))*exp(-h*1.6)*clP[i].w;}}return o;}
float strk(vec3 p,vec3 R,vec3 L,float s){vec2 q=L.xz-p.xz,h=R.xz;float k=length(h);h/=max(k,1e-4);float t=dot(q,h);if(t<.0)return 0.;float a=(q.x*h.y-q.y*h.x)/(s+t*.012),y=(p.y+R.y/max(k,.02)*t-L.y)/(.45+t*.16);return exp(-a*a-y*y)/(1.+t*.05);}
vec3 wetLight(vec3 p,vec3 n,float k){vec3 o=vec3(0.),V=normalize(p-cameraPosition),R=reflect(V,normalize(n+vec3(sin(p.x*7.+p.z*3.),0.,sin(p.z*6.-p.x*4.))*.012));if(R.y<.0)return o;
 for(int i=0;i<4;i++){vec2 d=clD[i].xy;vec3 c=clP[i].xyz+vec3(-d.x*2.,.72,-d.y*2.),x=vec3(d.y,0.,-d.x)*.62;o+=vec3(1.,.06,.03)*(strk(p,R,c+x,.17)+strk(p,R,c-x,.17))*(.30+1.5*clD[i].z)*clP[i].w;}
 if(clN>.05)for(int i=0;i<5;i++)o+=vec3(1.,.74,.42)*strk(p,R,clL[i],.22)*1.5*clN;return o*k;}`:''}`).replace('vec3 cityLight(','float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}\nvec3 cityLight(')
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 wn=inverseTransformDirection(normal,viewMatrix);vec4 lm=texture2D(clM,(vCl.xz+clS)/(2.*clS));
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 {vec2 e=abs(vDirectionalShadowCoord[0].xy-.5)*2.;float k=smoothstep(.86,.98,max(e.x,e.y));if(k>0.){float s=mix(1.,farSun(vCl,wn),k);reflectedLight.directDiffuse*=s;reflectedLight.directSpecular*=s;}}
#endif
${R?` float gy=vCl.y-lm.g*64.,on=smoothstep(3.,1.2,abs(gy)),oc=(1.-.60*lm.b*on)*(1.-.62*lm.a*on),uc=under(vCl);reflectedLight.indirectDiffuse*=oc*uc;reflectedLight.indirectSpecular*=oc*uc*uc;reflectedLight.directDiffuse*=mix(1.,oc,.30)*mix(1.,uc,.75);reflectedLight.directSpecular*=uc;`:''}
 if(clC>.0){float cs=1.-clC*smoothstep(.64,.84,vn2(vCl.xz*.013+clT*vec2(.021,.013)));reflectedLight.directDiffuse*=cs;reflectedLight.directSpecular*=cs;}/* clouds drift over the town */
${car?'':' reflectedLight.indirectDiffuse*=clA;reflectedLight.indirectSpecular*=clA;'}
${R||car?'':` float hg=max(0.,vCl.y-lm.g*64.),sd=1.-abs(wn.y),ft=exp(-hg*2.4)*sd;reflectedLight.indirectDiffuse*=mix(1.,mix(.74,1.14,smoothstep(0.,10.,hg)),sd)*(1.-.42*ft);reflectedLight.directDiffuse*=1.-.22*ft;
 {float dc=length(vCl-cameraPosition),k=exp(-hg*.20)*smoothstep(150.,110.,dc)*(sd*.5+max(0.,-wn.y)*.9);if(k>.02&&clB.r>.001)reflectedLight.indirectDiffuse+=diffuseColor.rgb*clB*k*farSun(vec3(vCl.x+wn.x*2.4,lm.g*64.+.2,vCl.z+wn.z*2.4),vec3(0.,1.,0.));}/* a sunny street shines back up the walls */`}
${car?' float sh=mix(.52,1.,vSun);reflectedLight.indirectSpecular*=sh;reflectedLight.indirectDiffuse*=mix(.80,1.,vSun);':''}
 reflectedLight.directDiffuse+=diffuseColor.rgb*cityLight(vCl,wn,lm);${R?'float wk=clW*smoothstep(.75,.25,roughnessFactor);if(wk>.02)reflectedLight.directSpecular+=wetLight(vCl,wn,wk);':''}
${car?` if(clN>.05){vec3 V=normalize(vCl-cameraPosition),Q=reflect(V,wn);for(int i=0;i<5;i++){vec3 l=clL[i]-vCl;float d=length(l);reflectedLight.directSpecular+=vec3(1.,.76,.46)*pow(max(dot(Q,l/d),0.),260.)*9.*clN*smoothstep(34.,8.,d);}}`:''}}`)};
  const key=m.customProgramCacheKey?.call(m)||'';const id=(m.userData.k??=key.length>40?'g'+(litByCity.n=(litByCity.n||0)+1):key);m.customProgramCacheKey=()=>'cl'+road+id;return m;
}
/* a small picture of the ground: red = lamp light, green = height, blue = closeness of house walls, alpha = things standing there */
export function cityMap(lamps,boxes,things,S,h){
  const N=1024,d=new Uint8Array(N*N*4),k=N/(2*S),each=(x,z,r,f)=>{for(let j=Math.max(0,Math.floor((z-r+S)*k));j<=Math.min(N-1,(z+r+S)*k);j++)for(let i=Math.max(0,Math.floor((x-r+S)*k));i<=Math.min(N-1,(x+r+S)*k);i++)f((i+.5)/k-S-x,(j+.5)/k-S-z,(j*N+i)*4)};
  for(let j=0;j<N;j+=2)for(let i=0;i<N;i+=2){const v=clampB(h((i+1)/k-S,(j+1)/k-S)*4);for(const o of [j*N+i,j*N+i+1,j*N+N+i,j*N+N+i+1])d[o*4+1]=v}
  for(const [x,z] of lamps)each(x,z,11,(a,b,o)=>{const q=Math.hypot(a,b)/11;if(q<1)d[o]=Math.min(255,d[o]+(1-q*q)**3*150)});
  for(const [x,z,hx,hz,ry] of boxes){const c=Math.cos(ry),s=Math.sin(ry);each(x,z,Math.hypot(hx,hz)+5,(a,b,o)=>{const l=Math.max(0,Math.abs(a*c-b*s)-hx),f=Math.max(0,Math.abs(a*s+b*c)-hz),v=255*Math.exp(-Math.hypot(l,f)/1.55);if(v>d[o+2])d[o+2]=v})}
  for(const [x,z,r] of things)each(x,z,r+1.6,(a,b,o)=>{const v=235*Math.exp(-((Math.max(0,Math.hypot(a,b)-r*.6)/.62)**2));if(v>d[o+3])d[o+3]=v});
  CL.clM.value?.dispose();const t=CL.clM.value=new T.DataTexture(d,N,N);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;CL.clS.value=S;return t;
}
const clampB=v=>v<0?0:v>255?255:v;
/* one picture from the sun of the whole town, made once: streets far away keep their shadows */
let farRT=null;const farMat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
export function farShadow(renderer,scene,sun,S,y0=-8,y1=62){
  farRT??=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048,T.UnsignedIntType),generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const L=new T.Vector3(...sun).normalize(),cam=new T.OrthographicCamera(-1,1,1,-1,1,2);cam.position.copy(L).multiplyScalar(900);cam.lookAt(0,0,0);cam.updateMatrixWorld();const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9],p=new T.Vector3();
  for(const x of [-S,S])for(const y of [y0,y1])for(const z of [-S,S]){p.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);['x','y','z'].forEach((k,i)=>{a[i]=Math.min(a[i],p[k]);b[i]=Math.max(b[i],p[k])})}
  Object.assign(cam,{left:a[0],right:b[0],bottom:a[1],top:b[1],near:-b[2]-5,far:-a[2]+5});cam.updateProjectionMatrix();
  const old=scene.overrideMaterial,au=renderer.shadowMap.needsUpdate;scene.overrideMaterial=farMat;renderer.shadowMap.needsUpdate=false;CL.clFo.value=0;CL.clFt.value=null;const t=renderer.getRenderTarget();renderer.setRenderTarget(farRT);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(t);scene.overrideMaterial=old;renderer.shadowMap.needsUpdate=au;
  CL.clF.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);CL.clFt.value=farRT.depthTexture;CL.clFo.value=1;
}
