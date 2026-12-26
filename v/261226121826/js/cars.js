// The fifteen cars: figures, parts, paint, assembling
import {T,NOISE,U,loadModel,partGeometry,joinParts,worldMaterial,litByCity,HID} from './gfx.js';
/* v top speed m/s, a pull, g grip, d how easily it drifts, m mass, h strength; from = how it is opened */
export const CARS={
  sivri:{n:'Sivri R',k:'Sıcak hatchback',txt:'Devri sever, virajı daha çok sever. İlk araban ve kolay kolay satamayacaksın.',v:41,a:11.6,g:1.00,d:.60,m:.95,h:1.0,price:0,paint:'#d2d0c7',from:'Baştan senin'},
  halk:{n:'Halk 1.4',k:'Eski sedan',txt:'Dededen kalma, motoru yeni. Arkadan itiyor, yan gitmeye bayılıyor.',v:40.5,a:11.9,g:.95,d:.88,m:.95,h:1.0,price:5000,paint:'#d9a441',from:'Galeride'},
  pico:{n:'Pico GT',k:'Küçük hatchback',txt:'Kısa, hafif, turbolu. Dar sokakta herkesi üzer.',v:41,a:12.2,g:.99,d:.45,m:.82,h:.85,price:9000,paint:'#a8432a',from:'1. yarıştan sonra galeride',ch:1},
  turna:{n:'Turna SW',k:'Hızlı steyşın',txt:'Aile arabası sanıyorlar. Dört teker çeker, viraja oturur.',v:43,a:12.7,g:1.03,d:.50,m:1.10,h:1.10,price:14000,paint:'#6e7550',from:'1. yarıştan sonra galeride',ch:1},
  roda:{n:'Roda S',k:'Üstü açık',txt:'Arkadan itiş, dokuz bin devir, tavan yok. Boğazı duyarak geçersin.',v:44,a:13.0,g:1.02,d:.75,m:.85,h:.85,price:18000,paint:'#7d1f1a',from:'2. yarıştan sonra galeride',ch:2,rf:['Açık','Sert tavan']},
  dolmus:{n:'Dolmuş GT',k:'Modifiye minibüs',txt:'On dört koltuk söküldü, yerine motor kondu. Yolda herkes yer açıyor.',v:44,a:13.4,g:.97,d:.65,m:1.30,h:1.35,price:24000,paint:'#e8b31c',from:'2. yarıştan sonra galeride',ch:2},
  kaze:{n:'Kaze RS',k:'90’lar kupesi',txt:'Kenji’nin dağ yolu silahı. Turbosu geç gelir, geldi mi gider.',v:46,a:13.8,g:.98,d:.90,m:1.0,h:.95,price:30000,paint:'#2b4a7d',from:'3. yarıştan sonra galeride',ch:3},
  dag:{n:'Dağlı',k:'Yarış cipi',txt:'Kaldırım, çim, kum fark etmez. Kestirmeden gider.',v:45,a:13.8,g:.94,d:.45,m:1.45,h:1.6,price:34000,paint:'#b5602a',from:'3. yarıştan sonra galeride',ch:3},
  boga:{n:'Boğa 70',k:'Kaslı klasik',txt:'Diego’nun gözbebeği. Gaza basınca arkası önünü geçmek ister.',v:47,a:14.6,g:.90,d:.95,m:1.25,h:1.2,price:38000,paint:'#1f4a40',from:'4. yarıştan sonra galeride',ch:4},
  kasa:{n:'Kasa V8',k:'Alçak kamyonet',txt:'Arkası boş, önü dolu. Gazı kökle, kasa kendi yolunu bulur.',v:48,a:15.4,g:.93,d:.92,m:1.35,h:1.35,price:45000,paint:'#2b4a7d',from:'4. yarıştan sonra galeride',ch:4},
  volt:{n:'Volt E',k:'Elektrikli',txt:'Sessizce yaklaşır. İlk kalkışta kimse yetişemez.',v:48,a:17.5,g:.98,d:.50,m:1.35,h:1.1,price:52000,paint:'#c9ccca',from:'5. yarıştan sonra galeride',ch:5},
  lodos:{n:'Lodos GT',k:'Gran turismo',txt:'Uzun kaput, on iki silindir, uzun nefes.',v:52,a:15.2,g:1.03,d:.70,m:1.15,h:1.05,price:68000,paint:'#23483f',from:'6. yarıştan sonra galeride',ch:6},
  akrep:{n:'Akrep R',k:'Pist arabası',txt:'Elif’in elleriyle hafiflettiği iğne. Virajı kâğıt gibi keser.',v:50,a:17.8,g:1.18,d:.60,m:.72,h:.75,price:84000,paint:'#b5602a',from:'7. yarıştan sonra galeride',ch:7},
  falkon:{n:'Falkon V12',k:'Süper spor',txt:'Pete’in duvarındaki poster. Artık seninki olabilir.',v:57,a:18.6,g:1.12,d:.75,m:1.05,h:.95,price:120000,paint:'#c99a2e',from:'8. yarıştan sonra galeride',ch:8},
  nebula:{n:'Nebula Zero',k:'Hiper spor',txt:'Finali kazanana anahtarını Jane verir.',v:64,a:21.5,g:1.24,d:.70,m:1.0,h:1.1,price:210000,paint:'#5d1426',from:'Finali kazan',ch:9}};
export const ORDER=Object.keys(CARS).filter(k=>!CARS[k].npc);
/* the garage starts with a car that already looks the part */
export const FIRST=()=>({...DEF(),sp:1,rim:1,p2:'#a8261c',eng:0});
export const RIMS=['Çelik','Beşli','Çift kol','Örgü','Derin','Türbin','Bıçak','Yıldız','Arazi','Turbofan'];
export const SLOTS={fb:['Ön tampon',['Fabrika','Sokak','Pist','Canavar'],[0,900,2600,5200]],rb:['Arka tampon',['Fabrika','Sokak','Difüzör','Canavar'],[0,800,2400,4800]],hd:['Kaput',['Fabrika','Kepçe','Karbon','Kompresör'],[0,1100,2800,6000]],sk:['Marşpiyel',['Yok','İnce','Pist','Kanat'],[0,600,1500,3000]],sp:['Spoiler',['Yok','Dudak','Pist','GT kanat','Çift kat'],[0,700,1900,4200,6500]],fd:['Çamurluk',['Fabrika','Geniş, cıvatalı'],[0,4500]],ex:['Egzoz',['Tek','Çift','Dörtlü','Titanyum'],[0,700,1800,3600]],rf:['Tavan',['Standart','Kepçe','Işık barı'],[0,900,1400]],cg:['Koruma kiti',['Yok','Boğa demiri','Koçbaşı','Dikenli zırh'],[0,2200,5200,9800]]};
export const PAINTS=['#e6e5e0','#b9bcbb','#6c7278','#23262b','#7d1f1a','#a8432a','#b5602a','#c99a2e','#6e7550','#23483f','#1d6f70','#5b7f9c','#2b4a7d','#1c2747','#5d1426','#d9c9a8'];
export const FINISH=['Parlak','Metalik','Mat','Sedef','Krom','Altın'];
export const LIVERY=['Düz','Çift şerit','Yan şerit','Çift renk','Damalı','Çapraz','Alev çizgisi'];
export const DEF=()=>({fb:0,rb:0,hd:0,sk:0,sp:0,fd:0,ex:0,rf:0,cg:0,rim:-1,rc:'#b9bec4',cc:'#c4281f',paint:null,p2:'#17181b',fin:0,liv:0,neon:null,tint:.55,eng:0,tyr:0,nit:0,arm:0});
const C=h=>new T.Color(h);
/* id order of the car paints */
const CP=[['#ffffff',.3,0],['#17181b',.55,0],['#11161c',.05,0],['#e6e8ea',.10,1],['#cfd8dd',.06,.2],['#5a0705',.10,0],['#e58a1a',.2,0],['#0d0e10',.5,0],['#1c1d21',.8,0],['#08080a',.95,0],['#1a1a1c',.88,0],['#b9bec4',.28,.9],['#83878c',.36,.9],['#c4281f',.4,0],['#efeee8',.5,0],['#ffffff',.3,0],['#17181b',.4,0],['#6d7278',.42,.8],['#2a2b30',.85,0],['#ffffff',.4,0],['#9aa0a6',.22,.9],['#6b3a1f',.6,0],['#b59a68',.85,0],['#8e1f26',.95,0]];
export function carMaterial(glass=false){
  const u={uPaint:{value:C('#ffffff')},uP2:{value:C('#17181b')},uRim:{value:C('#b9bec4')},uCal:{value:C('#c4281f')},uFin:{value:new T.Vector4(.30,0,0,0)},uLiv:{value:0},uTail:{value:.25},uHead:{value:.8},uNeon:{value:new T.Vector4(0,0,0,0)},uHurt:{value:0},uShield:{value:0},uSoot:{value:0},uNight:U.night,uTime:U.time,uCP:{value:CP.map(c=>{const k=C(c[0]);return new T.Vector4(k.r,k.g,k.b,c[1])})},uCM:{value:CP.map(c=>c[2])}};
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.3,metalness:0,clearcoat:glass?0:1,clearcoatRoughness:.05,transparent:glass,opacity:glass?.86:1,envMapIntensity:glass?1.5:1.15});m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aMat;uniform vec4 uCP[24];uniform float uCM[24];varying vec4 vCol;varying vec2 vPr;varying vec3 vO;varying vec3 vOn;flat varying float vId;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat mm=floor(aMat/256.+.001);int mi=int(mm);vCol=uCP[mi];vPr=vec2(uCM[mi],(aMat-mm*256.)/255.);vId=mm;vO=position/8000.;vOn=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vCol;varying vec2 vPr;varying vec3 vO;varying vec3 vOn;flat varying float vId;uniform vec3 uPaint,uP2,uRim,uCal;uniform vec4 uFin,uNeon;uniform float uLiv,uTail,uHead,uHurt,uNight,uTime,uShield,uSoot;${NOISE}`)
     .replace('#include <color_fragment>',`int id=int(vId+.5);bool isP=id==0;vec4 qC=clamp(vCol,0.,1.);vec2 qP=clamp(vPr,0.,1.);vec3 bc=qC.rgb;float ro=qC.a,me=qP.x,cc=isP?1.:0.;
 if(isP){vec3 p=uPaint;float k=0.;vec2 e=vec2(fwidth(vO.x)+.001,fwidth(vO.z)+.001);
  if(uLiv>.5&&uLiv<1.5)k=smoothstep(.09-e.x,.09+e.x,abs(vO.x))*(1.-smoothstep(.27-e.x,.27+e.x,abs(vO.x)))*step(.3,vO.y);
  else if(uLiv>1.5&&uLiv<2.5){float ey=fwidth(vO.y)+.001,h=.52+vO.z*.03;k=smoothstep(h-.055-ey,h-.055,vO.y)*(1.-smoothstep(h+.055,h+.055+ey,vO.y))*step(.45,abs(vO.x))+smoothstep(h+.085-ey,h+.085,vO.y)*(1.-smoothstep(h+.105,h+.105+ey,vO.y))*step(.45,abs(vO.x));}
  else if(uLiv>2.5&&uLiv<3.5){float ey=fwidth(vO.y)+.001;k=1.-smoothstep(.60,.60+ey,vO.y);}
  else if(uLiv>3.5&&uLiv<4.5){vec2 q=floor(vec2(vO.z,abs(vOn.y)>.6?vO.x:vO.y)/.16);k=mod(q.x+q.y,2.)*smoothstep(.1,-.9,vO.z);}
  else if(uLiv>4.5&&uLiv<5.5){float q=vO.z*.9+vO.y*1.2+.2;k=smoothstep(0.,.012,q)*(1.-smoothstep(.34,.352,q))+smoothstep(.42,.432,q)*(1.-smoothstep(.50,.512,q));}
  else if(uLiv>5.5){float q=vO.y-.55-.10*sin(vO.z*7.+1.)-.07*sin(vO.z*15.)+vO.z*.16;k=(1.-smoothstep(0.,.012,q))*step(.35,abs(vO.x));}
  p=mix(p,uP2,clamp(k,0.,1.));ro=uFin.x;me=uFin.y;cc=uFin.z>.5?0.:1.;
  if(uFin.w>.5){vec3 vv=normalize(vViewPosition);float f=pow(1.-abs(dot(normalize(vNormal),vv)),1.6);p=mix(p,p.brg*.8+vec3(.12,.10,.2),f*.8);}
  if(uFin.y>.3&&uFin.y<.95)p*=.92+.22*h31(floor(vO*420.));bc=p;}
 else if(id==11)bc=uRim;else if(id==13)bc=uCal;else if(id==16)bc=uP2;
 float dirt=uSoot*smoothstep(.75,.2,vO.y)*vn(vO*7.);bc=mix(bc,vec3(.10,.085,.07),dirt*.6);if(uHurt>.01&&isP){float sc=smoothstep(.60,.66,vn(vO*vec3(16.,150.,3.5)))*smoothstep(.35,.62,vn(vO*3.1+4.))*smoothstep(1.05,.35,vO.y);bc=mix(bc,bc*.35+.03,sc*uHurt*.85);}
 diffuseColor.rgb=bc*mix(.45,1.,qP.y);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(ro+dirt*.4,.03,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=me;')
     .replace('#include <emissivemap_fragment>',`if(id==15)totalEmissiveRadiance+=vec3(1.,.95,.84)*uHead*(1.2+2.6*uNight);if(id==5){float q=fract(vO.y/.040),w=fwidth(vO.y)/.040,ln=mix(smoothstep(.5+w,.5-w,abs(q-.5)*1.9),.55,smoothstep(.25,.7,w));totalEmissiveRadiance+=vec3(1.,.045,.02)*(uTail*(1.+uNight)*(.12+1.35*ln)+max(0.,uTail-1.)*.5);}if(id==6)totalEmissiveRadiance+=vec3(1.,.4,.03)*.12;
 if(uShield>0.){vec3 vv=normalize(vViewPosition);float f=pow(1.-abs(dot(normalize(vNormal),vv)),2.);totalEmissiveRadiance+=uNeon.rgb*uShield*(f*2.5+.12);}`)
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=max(cc,id==2?1.:0.);\n#endif')
     .replace('#include <aomap_fragment>','float amb=qP.y;reflectedLight.indirectDiffuse*=amb;reflectedLight.indirectSpecular*=mix(.25,1.,amb)*amb;reflectedLight.directDiffuse*=mix(.6,1.,amb);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=smoothstep(.15,.8,amb);\n#endif');
  };
  m.customProgramCacheKey=()=>glass?'carglass':'car';return litByCity(m,'car');
}
let wheelM=null;
let folkM=null,folkMat=null;
/* an open car needs somebody at the wheel */
const SEAT={roda:[.36,-.30,.06]};
export async function loadCar(id){wheelM??=await loadModel('wheels');if(SEAT[id]&&!folkM){folkM=await loadModel('insan');folkMat=litByCity(worldMaterial({},true),false)}return loadModel(id)}
export const carLoaded=id=>!!cache[id];const cache={},geo={};
const G=(key,f)=>geo[key]??=f();
export class CarModel{
  constructor(id,model,cfg){this.id=id;this.model=model;cache[id]=model;this.root=new T.Group();this.body=new T.Group();this.root.add(this.body);this.mat=carMaterial();this.gmat=carMaterial(true);this.u=this.mat.userData.u;this.mesh=new T.Mesh(new T.BufferGeometry(),this.mat);this.glass=new T.Mesh(partGeometry(model.parts.glass),this.gmat);for(const m of [this.mesh,this.glass])m.scale.setScalar(1/8000);this.glass.renderOrder=2;this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.body.add(this.mesh,this.glass);
    this.low=new T.Mesh(G(id+'lod',()=>partGeometry(model.parts.lod)),this.mat);this.low.scale.setScalar(1/8000);this.low.castShadow=true;this.low.visible=false;this.body.add(this.low);this.shd=new T.Mesh(this.low.geometry,HID);this.shd.scale.setScalar(1/8000);this.shd.visible=false;this.shd.castShadow=true;this.body.add(this.shd);
    const W=model.meta.wh;this.wheels=[];for(const f of ['F','R'])for(const s of [1,-1]){const g=new T.Group(),sp=new T.Group(),r=W[f][1],w=r*(model.meta.tw||1);g.userData={x:s*model.meta.track,z:W[f][0],r,s,f:f==='F'};g.add(sp);const sc=(m)=>{m.scale.set(w/8000,r/8000,r/8000);m.castShadow=true;return m};
      sp.rim=sc(new T.Mesh(new T.BufferGeometry(),this.mat));sp.add(sp.rim);sp.low=sc(new T.Mesh(G('wlod',()=>partGeometry(wheelM.parts.lod)),this.mat));sp.low.visible=false;sp.add(sp.low);g.brk=sc(new T.Mesh(G('brk',()=>partGeometry(joinParts([wheelM.parts.brake,wheelM.parts.caliper]))),this.mat));g.brk.castShadow=false;g.add(g.brk);if(s<0){sp.rotation.y=Math.PI;g.brk.rotation.y=Math.PI}g.spin=sp;this.root.add(g);this.wheels.push(g)}
    if(SEAT[id]&&folkM){const P=folkM.parts.sur_frank,m=this.man=new T.Mesh(G('man',()=>partGeometry(P)),folkMat);m.scale.setScalar(P.s);m.position.set(...SEAT[id]);m.castShadow=true;m.visible=false;this.body.add(m)}
    this.roll=0;this.set(cfg||DEF())}
  /* who drives: the player is Frank */
  driver(me){if(!me){this.mesh.castShadow=false;this.shd.visible=true;this.far=true;for(const w of this.wheels)w.spin.rim.castShadow=false}if(!this.man)return;const P=folkM.parts[me?'sur_frank':'sur_diger'];this.man.geometry=G(me?'man':'man2',()=>partGeometry(P));this.man.scale.setScalar(P.s);this.man.visible=true}
  set(cfg){
    this.cfg=cfg;const P=this.model.parts,l=[P.base];for(const k of ['fb','rb','hd','fd','ex'])l.push(P[k+(cfg[k]||0)]);for(const k of ['sk','sp','cg'])if(cfg[k])l.push(P[k+cfg[k]]);if(P['rf'+(cfg.rf||0)])l.push(P['rf'+(cfg.rf||0)]);
    this.mesh.geometry.dispose();this.mesh.geometry=partGeometry(joinParts(l.filter(Boolean)));const KIND=['steel','five','twin','mesh','deep','turbine','blade','star','offroad','turbofan'];const ri=cfg.rim>=0?cfg.rim:Math.max(0,KIND.indexOf(this.model.meta.rim));
    const g=G('rim'+ri,()=>partGeometry(joinParts([wheelM.parts.tyre,wheelM.parts['rim'+ri]])));const wide=cfg.fd?.055:0;for(const w of this.wheels){w.spin.rim.geometry=g;w.position.set(w.userData.x+w.userData.s*wide,w.userData.r,w.userData.z)}
    this.paint(cfg);
  }
  paint(cfg){const u=this.u;u.uPaint.value.set(cfg.paint||CARS[this.id].paint);u.uP2.value.set(cfg.p2);u.uRim.value.set(cfg.rc);u.uCal.value.set(cfg.cc);u.uLiv.value=cfg.liv||0;const f=cfg.fin||0;u.uFin.value.set([.34,.30,.62,.26,.08,.18][f],[0,.55,0,.25,1,1][f],f===2?1:0,f===3?1:0);if(f===4)u.uPaint.value.set('#e9ecef');if(f===5)u.uPaint.value.set('#e0a02c');this.gmat.opacity=.62+.36*(cfg.tint??.5);if(cfg.neon){const c=C(cfg.neon);u.uNeon.value.set(c.r,c.g,c.b,1)}else u.uNeon.value.set(.2,.7,1,0)}
  /* steer angle, wheel spin, body lean, suspension offsets */
  pose(st,spin,pitch,roll,susp,heave=0){
    this.body.rotation.set(pitch,0,roll);this.body.position.y=heave;this.roll+=spin;
    for(let i=0;i<4;i++){const w=this.wheels[i],d=w.userData;w.rotation.y=d.f?st:0;w.position.y=d.r+(susp?susp[i]:0);w.spin.rotation.x=d.s>0?this.roll/d.r:-this.roll/d.r}
  }
  lod(l){if(l===this._l)return;this._l=l;this.mesh.visible=this.glass.visible=!l;if(this.man)this.man.userData.on=!l;this.low.visible=!!l;if(this.far)this.shd.visible=!l;for(const w of this.wheels){w.spin.rim.visible=w.brk.visible=!l;w.spin.low.visible=!!l}}
  dispose(){this.mesh.geometry.dispose();this.mat.dispose();this.gmat.dispose()}
}
