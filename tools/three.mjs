// Builds js/lib/three.min.js: only what the game uses of three.js (tree shaking), and without the parts that no import can reveal:
// headsets, saving to files, picking with a ray, and shader pieces for things that never occur here (bones, fog, glass that bends light, ...).
//   mkdir x && cd x && npm i three@0.188.0 esbuild && node ../tools/three.mjs ../js/lib/three.min.js
import {createRequire} from 'node:module';import {readFile,writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {gzipSync} from 'node:zlib';
const need=createRequire(process.cwd()+'/x.js'),{build}=await import(pathToFileURL(need.resolve('esbuild')).href),out=process.argv[2]||'three.min.js';
const USE='AdditiveBlending,BackSide,BoxGeometry,BufferAttribute,BufferGeometry,Camera,CanvasTexture,ClampToEdgeWrapping,Color,CylinderGeometry,DataTexture,DataUtils,DepthTexture,DirectionalLight,DoubleSide,DynamicDrawUsage,Euler,Float32BufferAttribute,FrontSide,Group,HalfFloatType,HemisphereLight,IcosahedronGeometry,InstancedBufferAttribute,InstancedBufferGeometry,InstancedMesh,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,MeshPhysicalMaterial,MeshStandardMaterial,NoToneMapping,NormalBlending,PCFShadowMap,PMREMGenerator,PerspectiveCamera,Quaternion,RGBAFormat,RepeatWrapping,SRGBColorSpace,Scene,ShaderChunk,ShaderMaterial,SphereGeometry,SpotLight,TetrahedronGeometry,UnsignedByteType,UnsignedIntType,Vector2,Vector3,Vector4,WebGLRenderTarget,WebGLRenderer';
/* shader pieces that are empty anyway without their switch */
const NO=/^(alphahash|alphamap|batching|bumpmap|clipping_planes|displacementmap|fog|gradientmap|iridescence|lightmap|lights_(lambert|phong|toon)|logdepthbuf|map_particle|morph|skin|tonemapping|transmission)/,LIB=/^(meshlambert|meshmatcap|meshnormal|meshphong|meshtoon|points|sprite|linedashed|shadow|distance|equirect|backgroundCube|background)\.glsl/;
const NEVER='USE_IRIDESCENCE USE_SHEEN USE_ANISOTROPY USE_DISPERSION USE_TRANSMISSION USE_SKINNING USE_BATCHING USE_BATCHING_COLOR USE_MORPHTARGETS USE_MORPHCOLORS USE_LOGARITHMIC_DEPTH_BUFFER USE_ALPHAHASH USE_ALPHAMAP USE_BUMPMAP USE_DISPLACEMENTMAP USE_LIGHTMAP USE_FOG USE_IRIDESCENCEMAP USE_IRIDESCENCE_THICKNESSMAP USE_SHEEN_COLORMAP USE_SHEEN_ROUGHNESSMAP USE_ANISOTROPYMAP USE_TRANSMISSIONMAP USE_THICKNESSMAP USE_SPECULAR_COLORMAP USE_SPECULAR_INTENSITYMAP USE_CLEARCOATMAP USE_CLEARCOAT_ROUGHNESSMAP USE_CLEARCOAT_NORMALMAP'.split(' ');
/* a small preprocessor: blocks behind a switch that is never on */
function strip(s){const L=s.split('\n'),o=[],st=[];for(const l of L){const t=l.trim();let m;const off=()=>st.some(x=>x.off);
  if(m=/^#\s*(ifdef|ifndef)\s+(\w+)/.exec(t)){const n=NEVER.includes(m[2]);if(n)st.push({own:1,off:m[1]==='ifdef'});else{if(!off())o.push(l);st.push({own:0,off:false})}continue}
  if(/^#\s*if\b/.test(t)){if(!off())o.push(l);st.push({own:0,off:false});continue}
  const top=st[st.length-1];if(/^#\s*else\b/.test(t)&&top.own){top.off=!top.off;continue}if(/^#\s*elif\b/.test(t)&&top.own)throw Error('elif '+t);
  if(/^#\s*endif/.test(t)){st.pop();if(!top.own&&!off())o.push(l);continue}if(!off())o.push(l)}
  if(st.length)throw Error('open block');return o.join('\n')}
const tidy=s=>s.replace(/\r/g,'').replace(/[ \t]*\/\/.*\n/g,'\n').replace(/[ \t]*\/\*[^]*?\*\//g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{2,}/g,'\n');
/* a method that nobody calls */
function cut(s,name){for(;;){const m=new RegExp('^\\t(?:static )?'+name+'\\([^)]*\\) \\{','m').exec(s);if(!m)return s;let i=m.index+m[0].length,d=1;for(;d;i++){const c=s[i];if(c==='{')d++;else if(c==='}')d--}s=s.slice(0,m.index)+s.slice(i)}}
const XR='export class WebXRManager{constructor(){this.enabled=false;this.isPresenting=false;this.cameraAutoUpdate=true}addEventListener(){}removeEventListener(){}setAnimationLoop(){}dispose(){}getEnvironmentBlendMode(){}hasDepthSensing(){return false}}';
const plug={name:'trim',setup(b){
  b.onLoad({filter:/three[\\/]src[\\/].*\.js$/},async({path})=>{let s=await readFile(path,'utf8');const n=path.split(/[\\/]/).pop();
    if(n==='WebXRManager.js')return {contents:XR};
    if(n.endsWith('.glsl.js')){const chunk=/ShaderChunk[\\/]/.test(path);if(chunk&&NO.test(n))return {contents:'export default ``;'};if(!chunk&&LIB.test(n))return {contents:'export const vertex=``,fragment=``;'};
      return {contents:s.replace(/`([^`]*)`/g,(_,g)=>'`'+strip(tidy(g))+'`')}}
    for(const k of ['toJSON','fromJSON','raycast'])s=cut(s,k);return {contents:s}})}};
const r=await build({stdin:{contents:`export {${USE}} from 'three/src/Three.js'`,resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,write:false,legalComments:'none',plugins:[plug],metafile:true});
const t='/**\n * @license\n * Copyright 2010-2026 Three.js Authors\n * SPDX-License-Identifier: MIT\n */'+r.outputFiles[0].text;await writeFile(out,t);console.log(out,t.length,'bytes, packed',gzipSync(t,{level:9}).length);
if(process.argv[3])console.log(Object.entries(Object.values(r.metafile.outputs)[0].inputs).map(([k,v])=>[k.replace(/.*three\/src\//,''),v.bytesInOutput]).sort((a,b)=>b[1]-a[1]).slice(0,60).map(a=>a.join(' ')).join(' | '));
