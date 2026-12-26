// glTF: the rocks and rusty things modelled and baked in Blender (tools/blend.py)
import {T,G,NOISE,ROAD,LAMP} from './gfx.js';
const AT={POSITION:['position',3],NORMAL:['normal',3],TEXCOORD_0:['uv',2]},KIND={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NUM={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
/* older Safari knows no options here, still older ones not even the function */
async function bitmap(f){try{return await createImageBitmap(f,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch{}try{return await createImageBitmap(f)}catch{}const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}return i}
/* a binary glTF file: a list of things in words, then one block of numbers and pictures */
export async function loadGlb(url){
  const r=await fetch(url);if(!r.ok)throw Error('glb '+r.status);const b=await r.arrayBuffer(),d=new DataView(b);if(d.getUint32(0,true)!==0x46546C67)throw Error('glb');
  const n=d.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),at=28+n,view=i=>{const v=J.bufferViews[i];return [at+(v.byteOffset||0),v.byteLength]};
  const read=i=>{const a=J.accessors[i],[o]=view(a.bufferView),p=o+(a.byteOffset||0),C=KIND[a.componentType],c=a.count*NUM[a.type];return new C(b.slice(p,p+c*C.BYTES_PER_ELEMENT))};
  const geo={};for(const m of J.nodes){if(m.mesh===undefined)continue;const p=J.meshes[m.mesh].primitives[0],g=new T.BufferGeometry();for(const k in AT)if(p.attributes[k]!==undefined)g.setAttribute(AT[k][0],new T.BufferAttribute(read(p.attributes[k]),AT[k][1]));g.setIndex(new T.BufferAttribute(read(p.indices),1));g.computeBoundingSphere();geo[m.name]=g}
  const M=J.materials[0],P=M.pbrMetallicRoughness,pic=async(t,srgb)=>{const x=J.textures[t.index],i=J.images[x.extensions?.EXT_texture_webp?.source??x.source],[o,l]=view(i.bufferView),q=await bitmap(new Blob([new Uint8Array(b,o,l)],{type:i.mimeType})),e=new T.CanvasTexture(q);e.flipY=false;e.wrapS=e.wrapT=T.RepeatWrapping;e.minFilter=T.LinearMipmapLinearFilter;e.generateMipmaps=true;e.anisotropy=4;if(srgb)e.colorSpace=T.SRGBColorSpace;return e};
  const [map,normalMap,orm]=await Promise.all([pic(P.baseColorTexture,true),pic(M.normalTexture),pic(P.metallicRoughnessTexture)]);return {geo,map,normalMap,orm};
}
/* the baked pictures, plus what the place does to things: rain, snow and dust on top, light of the street lamps */
export function bakedMaterial({map,normalMap,orm}){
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
 totalEmissiveRadiance+=diffuseColor.rgb*lampPool(vW)*.55;`)};
  m.customProgramCacheKey=()=>'baked';return m;
}
