// glTF: the rocks and rusty things modelled and baked in Blender (tools/blend.py)
import {T,G,NOISE,ROAD,LAMP,subsurface} from './gfx.js';
const AT={POSITION:['position',3],NORMAL:['normal',3],TEXCOORD_0:['uv',2],_BONE:['aBone',3]},KIND={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NUM={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
/* older Safari knows no options here, still older ones not even the function */
async function bitmap(f){try{return await createImageBitmap(f,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch{}try{return await createImageBitmap(f)}catch{}const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}return i}
/* a binary glTF file: a list of things in words, then one block of numbers and pictures */
export async function loadGlb(url){
  const r=await fetch(url);if(!r.ok)throw Error('glb '+r.status);const b=await r.arrayBuffer(),d=new DataView(b);if(d.getUint32(0,true)!==0x46546C67)throw Error('glb');
  const n=d.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),at=28+n,view=i=>{const v=J.bufferViews[i];return [at+(v.byteOffset||0),v.byteLength]};
  const read=i=>{const a=J.accessors[i],[o]=view(a.bufferView),p=o+(a.byteOffset||0),C=KIND[a.componentType],c=a.count*NUM[a.type];return new C(b.slice(p,p+c*C.BYTES_PER_ELEMENT))};
  const geo={},extra={};for(const m of J.nodes){extra[m.name]=m.extras;if(m.mesh===undefined)continue;const p=J.meshes[m.mesh].primitives[0],g=new T.BufferGeometry();for(const k in AT)if(p.attributes[k]!==undefined)g.setAttribute(AT[k][0],new T.BufferAttribute(read(p.attributes[k]),AT[k][1],!!J.accessors[p.attributes[k]].normalized));g.setIndex(new T.BufferAttribute(read(p.indices),1));g.computeBoundingSphere();geo[m.name]=g}
  const M=J.materials[0],P=M.pbrMetallicRoughness,pic=async(t,srgb)=>{const x=J.textures[t.index],i=J.images[x.extensions?.EXT_texture_webp?.source??x.source],[o,l]=view(i.bufferView),q=await bitmap(new Blob([new Uint8Array(b,o,l)],{type:i.mimeType})),e=new T.CanvasTexture(q);e.flipY=false;e.wrapS=e.wrapT=T.RepeatWrapping;e.minFilter=T.LinearMipmapLinearFilter;e.generateMipmaps=true;e.anisotropy=4;if(srgb)e.colorSpace=T.SRGBColorSpace;return e};
  const [map,normalMap,orm]=await Promise.all([pic(P.baseColorTexture,true),pic(M.normalTexture),pic(P.metallicRoughnessTexture)]);return {geo,map,normalMap,orm,extra};
}
/* the baked pictures, plus what the place does to things: rain, snow and dust on top, light of the street lamps */
export function bakedMaterial({map,normalMap,orm},flesh=false){
  const m=new T.MeshStandardMaterial({color:0xffffff,map,normalMap,aoMap:orm,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,aoMapIntensity:1});m.normalScale.set(1.2,-1.2);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vW=(modelMatrix*vec4(position,1.)).xyz;
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform vec3 uRimC,uDustC;uniform float uSnow,uDust,uRimK,uWet,uBake,uNormK;${NOISE}${ROAD}${LAMP}float cov;`)
    .replace('#include <map_fragment>',`#include <map_fragment>
 if(uBake<.5)diffuseColor.rgb=vec3(.27,.24,.21);
 {float up=(vec4(normalize(vNormal),0.)*viewMatrix).y,b=vn(vW*3.1)*.6+vn(vW*13.)*.4;cov=0.;
 if(uSnow>0.){cov=smoothstep(.30,.60,up+(b-.5)*.7)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.745,.80),cov);}
 else if(uDust>0.){cov=smoothstep(.55,.95,up*.8+(b-.5)*.9)*uDust;diffuseColor.rgb=mix(diffuseColor.rgb,uDustC,cov);}
 diffuseColor.rgb*=mix(1.,.62,uWet);}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(mix(normal,normalize(vNormal),max(cov*.7,1.-uNormK*uBake)));`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(mix(roughnessFactor,.95,cov)*mix(1.,.55,uWet),.05,1.);`)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=(1.-cov)*uBake;')
    .replace('#include <emissivemap_fragment>',`{float f=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),3.);totalEmissiveRadiance+=uRimC*f*uRimK*.25;}
 totalEmissiveRadiance+=diffuseColor.rgb*(lampPool0(vW)+fireOn(vW,(vec4(normalize(normal),0.)*viewMatrix).xyz))*.55;`)};
  {const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=subsurface(s.fragmentShader,flesh?`
 /* skin over flesh: the edge of the shade is red, thin folds glow when the sun stands behind them */
 {float b=pow(clamp(dot(Vs,-normalize(Ls+normal*.35)),0.,1.),2.5);/* metres of meat: no sun comes through the body, it only reddens the hem where the round back turns away from the eye */float hem=pow(clamp(1.-abs(dot(normal,Vs)),0.,1.),3.);sub+=diffuseColor.rgb*wrapL(nl,vec3(.60,.26,.16))*Cs+diffuseColor.rgb*vec3(1.5,.42,.20)*C0*hem*b*.3;}`:`
 /* cactus and other green flesh, snow lying on things; rock and rust let nothing through */
 {float pl=smoothstep(.004,.03,diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*(1.-metalnessFactor),b=pow(clamp(dot(Vs,-normalize(Ls+normal*.3)),0.,1.),3.);if(pl>0.)sub+=pl*diffuseColor.rgb*(wrapL(nl,vec3(.22,.42,.10))*Cs+vec3(1.1,1.5,.3)*C0*max(thru(.22),0.)*(.08+.8*b));if(uSnow>0.)sub+=diffuseColor.rgb*wrapL(nl,vec3(.10,.22,.42))*Cs*cov;}`)}}
  m.customProgramCacheKey=()=>'baked'+flesh;return m;
}
/* the three arms of the cactus end in a long bare cone, painted from the wrong place: make round green tops of them */
export function roundTips(g){
  const p=g.attributes.position.array,u=g.attributes.uv.array,n=g.attributes.normal.array,I=g.index.array,p0=p.slice(),tips=[[0,3.5,0],[.7,2.4,-.02],[-.7,2.6,-.02]],tip=i=>tips.findIndex(t=>Math.hypot(p0[i*3]-t[0],p0[i*3+1]-t[1],p0[i*3+2]-t[2])<.09),low=new Map(),N=p.length/3;
  for(let t=0;t<I.length;t+=3)for(let a=0;a<3;a++)for(let b=0;b<3;b++){const i=I[t+a],j=I[t+b];if(tip(i)<0||tip(j)>=0)continue;const l=low.get(i)||low.set(i,[0,0,0,0,0,0]).get(i);for(let k=0;k<3;k++)l[k]+=p0[j*3+k];l[3]+=u[j*2];l[4]+=u[j*2+1];l[5]++}
  const put=(i,q)=>{for(let k=0;k<3;k++)p[i*3+k]=q[k];u[i*2]=q[3];u[i*2+1]=q[4];const x=n[i*3]*.6,z=n[i*3+2]*.6,l=Math.hypot(x,1,z);n[i*3]=x/l;n[i*3+1]=1/l;n[i*3+2]=z/l},done=new Map();
  /* corners that lie on each other must stay together, whatever triangles they belong to */const at=i=>[0,1,2].map(k=>p0[i*3+k].toFixed(3)).join(),sum={};for(const [i,l] of low){const s=sum[at(i)]??=[0,0,0,0];for(let k=0;k<3;k++)s[k]+=l[k]/l[5];s[3]++}
  for(const [i,l] of low){const m=l.map(v=>v/l[5]),s=sum[at(i)],t=tips[tip(i)];for(let k=0;k<3;k++)m[k]=s[k]/s[3];const r=Math.hypot(m[0]-t[0],m[2]-t[2]);done.set(i,[t[0]+(m[0]-t[0])*.52,m[1]+Math.max(r*.62,.13),t[2]+(m[2]-t[2])*.52,m[3]+(u[i*2]-m[3])*.22,m[4]+(u[i*2+1]-m[4])*.22])}
  /* the lid lies on the rim that came down */
  for(let i=0;i<N;i++)if(tip(i)>=0&&!low.has(i)){let b=null,d=9;for(const [j,q] of done){const e=Math.hypot(p0[i*3]-p0[j*3],p0[i*3+1]-p0[j*3+1],p0[i*3+2]-p0[j*3+2]);if(e<d){d=e;b=q}}if(b)put(i,b)}
  for(const [i,q] of done)put(i,q);return g}
