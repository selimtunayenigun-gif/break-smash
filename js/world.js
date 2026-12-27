// The six grounds, sky, weather and everything beside the road
import {T,G,TEX,NOISE,ROAD,LAMP,kitMaterial,shadeMat,shadeOn,subsurface,clamp,mix,smooth} from './gfx.js';
import {erode,dunes,sampleH,HILL,HILLH,Air,AIRF,sunlight,Clip,building,lots} from './land.js';
import {FX} from './gfx.js';
import {Trim,Cards,CARDV,CARDF,GroundLight,LMF} from './far.js';
import {ridged,tree,CUT,Sea,seaMesh,SEAY,Clouds,CLOUDF} from './nature.js';
import {Tunnel,TL} from './tunnel.js';
import {overlap} from './phys.js';
import {loadGlb,bakedMaterial,roundTips} from './glb.js';
import {loadModel,raw,join,geometry,box as plate,cyl as pipe,xform} from './models.js';
/* kinds: half road width, grip (how fast sideways sliding stops), rolling drag, engine use */
export const KIND={
  toprak:{n:'Toprak',half:7,grip:4.6,mu:0.82,drag:.045,pull:.94,rail:0,dust:'#a98458'},
  su:{n:'Su',half:7.5,grip:4.2,mu:0.78,drag:.05,pull:.94,rail:0,dust:'#b9c6c4'},
  camur:{n:'Çamur',half:7.5,grip:2.7,mu:0.66,drag:.10,pull:.9,rail:0,dust:'#4a3420'},
  kar:{n:'Kar',half:7.5,grip:3.3,mu:0.6,drag:.05,pull:.95,rail:0,dust:'#eef3f7'},
  otoban:{n:'Otoban',half:9,grip:8,mu:1.08,drag:.02,pull:1,rail:1,dust:'#b8b8b4'},
  col:{n:'Çöl',half:7.5,grip:3.9,mu:0.74,drag:.055,pull:.95,rail:0,dust:'#bd9f78'}
};
/* sky: top, middle, horizon; sun: colour, strength, height, side; f: fog amount and height; r rain, w wet, n night, c clouds */
export const SKY={
  gun:{t:'#2f6aa8',m:'#8fb4cc',h:'#d8cdb2',s:'#ffdcae',k:4.6,e:.72,a:.7,f:.0006,fh:9,r:0,w:0,n:0,c:.34,amb:1.05,exp:1.0},
  altin:{t:'#3b5878',m:'#a9a7a4',h:'#efcda6',s:'#ffc796',k:4.6,e:.21,a:.75,f:.0018,fh:8,r:0,w:0,n:0,c:.4,amb:1.05,exp:1.08},
  kapali:{t:'#54789a',m:'#93aebd',h:'#cfd8d8',s:'#fff1d8',k:3.1,e:.75,a:-.6,f:.0014,fh:12,r:.2,w:.6,n:0,c:.68,amb:1.15,exp:1.08},
  firtina:{t:'#4c6272',m:'#8297a2',h:'#b4c0c2',s:'#f0f2ec',k:2.4,e:.7,a:-.5,f:.0022,fh:12,r:.8,w:1,n:.1,c:.9,amb:1.2,exp:1.25,bolt:1},
  sis:{t:'#78837f',m:'#98a097',h:'#adb1a3',s:'#fff0cf',k:3,e:.42,a:.9,f:.0038,fh:7,r:0,w:.75,n:0,c:.6,amb:1.15,exp:1.05},
  ayaz:{t:'#2c62a4',m:'#8fb2d2',h:'#e6e2da',s:'#ffdcb4',k:3.3,e:.38,a:.8,f:.0009,fh:9,r:0,w:0,n:0,c:.3,amb:.95,exp:.84,snow:.12},
  karli:{t:'#7f93a5',m:'#adbbc6',h:'#d5dde2',s:'#fff2df',k:2.1,e:.6,a:-.6,f:.0026,fh:14,r:0,w:0,n:0,c:.78,amb:1.0,exp:.9,snow:.6},
  tipi:{t:'#8b98a3',m:'#a9b4bc',h:'#c4ccd1',s:'#f4f4f0',k:1.5,e:.7,a:.5,f:.0072,fh:16,r:0,w:0,n:0,c:.95,amb:1.05,exp:.95,snow:1},
  kargece:{t:'#0b1526',m:'#1c2c42',h:'#3d4e60',s:'#b4cdf0',k:1.5,e:.8,a:-.4,f:.0030,fh:10,r:0,w:0,n:1,c:.55,amb:.8,exp:1.45,snow:.55},
  safak:{t:'#33507c',m:'#a48f98',h:'#f0b893',s:'#ffb788',k:3.6,e:.2,a:-.7,f:.0024,fh:8,r:0,w:.25,n:.12,c:.45,amb:1.0,exp:1.12},
  colgun:{t:'#2f69a6',m:'#9fb7c8',h:'#ead6b4',s:'#ffe0b0',k:4.7,e:.52,a:.75,f:.0008,fh:10,r:0,w:0,n:0,c:.16,amb:1.05,exp:.92},
  colaltin:{t:'#35557c',m:'#b3a79a',h:'#f3c48e',s:'#ffbe82',k:4.7,e:.17,a:.62,f:.0016,fh:9,r:0,w:0,n:0,c:.22,amb:1.0,exp:1.0},
  kumfirtina:{t:'#94744e',m:'#b28d60',h:'#c6a071',s:'#ffd9a0',k:2.0,e:.5,a:.5,f:.0105,fh:20,r:0,w:0,n:0,c:.9,amb:1.05,exp:.98,snow:1},
  colaksam:{t:'#26304f',m:'#80606a',h:'#ee9a63',s:'#ff9455',k:3.3,e:.085,a:-.55,f:.0022,fh:9,r:0,w:0,n:.16,c:.34,amb:1.0,exp:1.18},
  colgece:{t:'#0a1428',m:'#1b2b47',h:'#40526a',s:'#b7cdf2',k:1.7,e:.72,a:.6,f:.0015,fh:9,r:0,w:0,n:1,c:.12,amb:.85,exp:1.6},
  aksam:{t:'#1c2438',m:'#514a5e',h:'#94808a',s:'#ffab80',k:1.6,e:.2,a:.7,f:.0035,fh:9,r:.5,w:1,n:.4,c:.6,amb:1.05,exp:1.35,lamp:.6},
  gece:{t:'#0a1322',m:'#1a2a3e',h:'#38495a',s:'#a9c4ea',k:1.7,e:.8,a:-.4,f:.0030,fh:9,r:.6,w:1,n:1,c:.6,amb:.95,exp:1.75,bolt:.6,lamp:1.25}
};
/* small smooth noise for the ground's shape */
const hs=(x,y)=>{let n=(x|0)*374761393+(y|0)*668265263;n=(n^(n>>>13))*1274126177;return ((n^(n>>>16))>>>0)/4294967295};
export const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hs(i,j),hs(i+1,j),f),mix(hs(i,j+1),hs(i+1,j+1),f),g)};
const rnd=(s)=>{let a=s*2654435761>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}};

const OC=[.3,.5,.68,.82,.93];
const LAT=(()=>{const a=[];for(let i=0;i<=14;i++)a.push(i*.65);a.push(9.9,11,12.4,14,16,18.5,21.5,25,30,36,44,54,68,86,112,150,158);return [...a.slice(1).reverse().map(v=>-v),...a]})(),CL=48,NZ=24,AHEAD=9,BACK=2;
const SKYF=`${CLOUDF}
uniform vec3 cT,cM,cH,cS;uniform float uCl,uNight,uTime,uBolt,uHill;uniform vec3 uSun;
${AIRF}
vec3 sky(vec3 d,bool sun){float y=max(d.y,0.);vec3 c=mix(cH,cM,smoothstep(0.,.22,y));c=mix(c,cT,smoothstep(.12,.75,y));vec3 ai=airSky(d,uSun);c=mix(c,ai/(1.+ai*.22),uAirK);float mu=max(0.,dot(d,uSun));c+=cS*(pow(mu,9.)*.22+pow(mu,60.)*.5)*(1.-uCl*.6);float thru=1.;
 if(uCldK>.5){if(d.y>0.){vec4 q=cloudMap(d,uTime*.0016);if(uNight>.6){vec3 i=floor(d*210.);float s=step(.9975,h31(i));c+=s*h31(i+3.)*.8;}c=c*q.a+q.rgb+uBolt*vec3(.5,.6,.75)*(1.-q.a);thru=q.a;}}
 else if(d.y>.01){vec2 p=d.xz/(d.y+.12);float n=fbm2(p*1.25+uTime*.006),n2_=fbm2(p*2.7-uTime*.004+4.);float k=smoothstep(.62-uCl*.42,.86-uCl*.25,n*.72+n2_*.36);vec3 cc=mix(mix(cM,cT,.4)*.62,cH*1.05+cS*.28,smoothstep(.75,.3,n2_+uCl*.18));cc+=uBolt*vec3(.7,.8,1.)*smoothstep(.4,.7,n2_);c=mix(c,cc,k*smoothstep(.01,.16,d.y)*.93);
  /* stars: round points of different size and colour, thinner near the horizon */
  if(uNight>.45&&uCl<.5){vec3 a=abs(d);vec3 f=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,sign(d.x)):a.y>a.z?vec3(d.xz/a.y,2.*sign(d.y)):vec3(d.xy/a.z,3.*sign(d.z));float px=length(fwidth(d))*.42;vec3 q=vec3(floor(f.xy*64.),f.z);vec2 w=fract(f.xy*64.)-.5-(vec2(h31(q+5.),h31(q+9.))-.5)*.7;float b=h31(q),m=pow(h31(q+3.),7.),r=max(px,.0007+.0007*m)*64.;c+=step(.55,b)*smoothstep(r,r*.25,length(w))*(.05+1.5*m)*mix(vec3(1.,.82,.62),vec3(.72,.84,1.),h31(q+11.))*(1.-k)*smoothstep(.45,.9,uNight);}}
 if(sun)c+=cS*smoothstep(.9988,.9996,mu)*(28.-26.*uCl*(1.-uCldK*.5))*(1.-uNight*.8)*thru*thru;
 float a=atan(d.x,d.z),r1=.045+.05*fbm2(vec2(a*4.+9.,1.))+.015*fbm2(vec2(a*23.,3.)),r2=.012+.045*fbm2(vec2(a*7.+2.,5.))+.008*fbm2(vec2(a*50.,8.));
 c=mix(c,mix(cH,cT,.42)*.8,(1.-smoothstep(r1-.002,r1+.002,d.y))*.75*uHill);c=mix(c,mix(cH,cT*.5,.5)*.55,(1.-smoothstep(r2-.0015,r2+.0015,d.y))*.75*uHill);return c;}`;

export class World{
  constructor(scene,R){
    this.scene=scene;this.R=R;this.tops={};this.oc=0;this.root=new T.Group();scene.add(this.root);
    const su=this.su={tN:G.tN,cT:{value:new T.Color()},cM:{value:new T.Color()},cH:{value:new T.Color()},cS:{value:new T.Color()},uCl:{value:0},uNight:G.uNight,uTime:G.uTime,uBolt:{value:0},uSun:G.uSun,uHill:{value:1},tAir:{value:null},uAirK:{value:1},uSunD:{value:1},uGr:{value:new T.Color()},tCld:{value:null},uCldK:{value:0}};
    this.sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:`precision highp float;varying vec3 vD;uniform float uSunD;${NOISE}${SKYF}void main(){gl_FragColor=vec4(sky(normalize(vD),uSunD>.5),1.);}`}));this.sky.frustumCulled=false;this.sky.renderOrder=4;scene.add(this.sky);
    this.envS=new T.Scene();this.envM=new T.Mesh(new T.SphereGeometry(50,40,24),new T.ShaderMaterial({side:T.BackSide,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec3 vD;uniform vec3 uGr;${NOISE}${SKYF}void main(){vec3 d=normalize(vD);vec3 c=d.y>-.02?sky(vec3(d.x,max(d.y,.004),d.z),false):mix(cH,uGr,.8)*.55;gl_FragColor=vec4(c,1.);}`}));this.envS.add(this.envM);this.pm=new T.PMREMGenerator(R.r);
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=true;const c=this.sun.shadow.camera;c.near=1;c.far=220;/* the light versions of the cars are seen by the lamp only */{const s=this.sun.shadow,f=s.updateMatrices;s.updateMatrices=function(...a){shadeOn(true);f.apply(this,a)};scene.onAfterRender=()=>shadeOn(false)}this.reach(46);this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.05;this.sun.shadow.radius=3.2;scene.add(this.sun,this.sun.target);
    this.hemi=new T.HemisphereLight('#fff','#655',.4);scene.add(this.hemi);
    this.head=new T.SpotLight('#ffe9c4',0,75,.52,.65,1.35);scene.add(this.head,this.head.target);
    this.air=new Air();su.tAir.value=this.air.t;this.ero=erode(R.q>1?34000:20000);this.E=this.ero.on.H;this.ridge=ridged(R.q>0?384:256);this.clip=new Clip(this.root,this.ero);this.sea=new Sea();this.seaM=seaMesh(this.sea,{});this.seaM.visible=false;this.seaM.renderOrder=3;this.seaM.layers.set(1);this.root.add(this.seaM);this.cld=new Clouds(R.r);this.chunks=new Map();this.pool=[];this.wpool=[];this.gpool=[];this.trim=new Trim(R.r,G);this.gl=new GroundLight();this.gm=this.groundMat();this.wm=this.waterMat();this.kind='toprak';this.water=null;
  }
  /* how far the sharp shadows go; a smaller map covers less ground */
  reach(r){this.sr=r;const c=this.sun.shadow.camera;c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.updateProjectionMatrix();G.uSoft.value.y=1/(2*r)}
  /* up to where a tree has all its leaves, from where to where it turns into a picture (gfx.js TREEV) */
  trees(q){{const t=this.sea.t,a=[1,2,4][q];if(t.anisotropy!==a){t.anisotropy=a;t.needsUpdate=true}}const o=FX.imp?0:1e6;G.uTl.value.set([9,14,20][q],[20,27,35][q]+o,[29,38,48][q]+o,q?1.25:.62);this.stale=true}
  /* the flat mirror of the moment: the flood, or (only on strong devices) the wet road ahead of the car */
  mirror(z){const m=this.mir??={n:new T.Vector3(),d:0,water:false};this.R.pU.tSea.value=this.sea.t;this.R.pU.uSeaN.value=FX.normal;if(this.water!==null){m.n.set(0,1,0);m.d=this.water;m.water=true;return m}
    if(this.R.q<2||G.uWet.value<.3||this.kind==='kar'||this.kind==='col'||(this.tz&&this.inTun(z,6)!==null))return null;const a=this.base(z-3),b=this.base(z+15),c=this.base(z+33),s=(c-a)/36;m.n.set(0,1,-s).normalize();m.d=m.n.y*((a+b+c)/3+.0)+m.n.z*(z+15);m.water=false;return m}
  async load(){
    const [s,i,B]=await Promise.all([loadModel('street'),loadModel('istanbul'),loadGlb(new URL('../a/esya.glb',import.meta.url))]);this.st=s;this.is=i;this.geo={};for(const n of ['kaktus','kaktus_far'])if(B.geo[n])roundTips(B.geo[n]);
    /* flat boards need no corners inside: nothing bends here */const box=(w,h,d,x,y,z,c,ro,me,ry)=>plate(w,h,d,x,y,z,c,ro,me,ry,1),cyl=(r,h,x,y,z,c,ro,me,ax,n=10)=>pipe(r,h,x,y,z,c,ro,me,ax,n,1),mat=(p,id)=>{for(let i=3;i<p.pro.length;i+=4)if(p.pro[i]===19)p.pro[i]=id;return p},g=(k,p)=>this.geo[k]=geometry(p),kit=this.kit=kitMaterial(),leaf=this.leaf=kitMaterial({leaf:true,tree:true});
    /* own shapes: hay, fence, rail, sign, lamp, pole */
    g('saman',join([cyl(.75,1.3,0,.75,0,'#b99648',.95,0,'x',20),cyl(.76,.05,.3,.75,0,'#7d6330',.95,0,'x',20),cyl(.76,.05,-.3,.75,0,'#7d6330',.95,0,'x',20)]));{const p=this.geo.saman.attributes.aPro.array;for(let i=3;i<p.length;i+=4)p[i]=17}
    g('cit',join([mat(box(.13,1.2,.13,0,.6,-2,'#6d5238',.9),9),mat(box(.13,1.25,.13,0,.6,0,'#755a3e',.9),9),mat(box(.05,.16,4,.07,.95,0,'#80664a',.9),3),mat(box(.05,.16,4,.07,.52,0,'#775c40',.9),3)]));
    g('ray',mat(join([box(.07,.17,4.02,0,.66,0,'#a9b0b4',.38,.8),box(.05,.05,4.02,-.05,.66,0,'#7f868a',.4,.8),box(.09,.8,.12,.09,.36,-1.9,'#8a9195',.5,.7)]),6));
    g('direk',join([cyl(.09,8,0,4,0,'#767c80',.45,.7),box(2.6,.09,.11,-1.2,7.95,0,'#767c80',.45,.7),{...box(.75,.09,.24,-2.35,7.88,0,'#ffe2ae',.4)}]));{const p=this.geo.direk.attributes.aPro.array,P=this.geo.direk.attributes.position;for(let i=0;i<P.count;i++)if(P.getX(i)<-1.96&&P.getY(i)<7.95)p[i*4+3]=15}
    g('tabela',mat(join([cyl(.16,7.4,-10.4,3.7,0,'#858b8f',.4,.7),cyl(.16,7.4,10.4,3.7,0,'#858b8f',.4,.7),box(21,.22,.3,0,7.2,0,'#858b8f',.4,.7),box(21,.22,.3,0,6.2,0,'#858b8f',.4,.7),box(5.4,2.5,.12,-4,6.8,-.25,'#0d5a36',.45),box(5.4,2.5,.12,4,6.8,-.25,'#0d5a36',.45),box(4.4,.22,.04,-4,7.3,-.33,'#e8ece8',.5),box(3.2,.22,.04,-4.5,6.7,-.33,'#e8ece8',.5),box(4.4,.22,.04,4,7.3,-.33,'#e8ece8',.5),box(2.6,.22,.04,3.3,6.7,-.33,'#e8ece8',.5)]),6));
    g('telgraf',join([mat(cyl(.13,7.5,0,3.7,0,'#54402e',.95,0),9),box(1.9,.12,.12,0,6.8,0,'#54402e',.95),box(1.3,.12,.12,0,6.2,0,'#54402e',.95)]));
    g('rampa',mat(join([box(4.6,.10,7.4,0,.86,0,'#8d6a42',.85,0,-.245),box(.2,1.7,.2,-2.1,.8,3.2,'#5f4529',.9),box(.2,1.7,.2,2.1,.8,3.2,'#5f4529',.9),box(4.5,.14,.14,0,1.2,3.2,'#5f4529',.9),box(.35,.012,7.4,-1.8,.925,0,'#e8b820',.6,0,-.245),box(.35,.012,7.4,1.8,.925,0,'#e8b820',.6,0,-.245)]),3));
    {const pos=[],nor=[],col=[],pro=[],idx=[];for(let i=0;i<9;i++){const a=i*2.4,d=.05+.2*((i*.37)%1),x=Math.cos(a)*d,z=Math.sin(a)*d,h=.26+.24*((i*.61)%1),w=.022,lx=Math.cos(a)*.16,lz=Math.sin(a)*.16,b=i*3;pos.push(x-w*Math.sin(a),0,z+w*Math.cos(a),x+w*Math.sin(a),0,z-w*Math.cos(a),x+lx,h,z+lz);for(let j=0;j<3;j++){nor.push(0,1,0);const q=j===2?1:.45;col.push(.105*q,.145*q,.040*q);pro.push(.9,0,1,19)}idx.push(b,b+1,b+2)}g('ot',{pos:Float32Array.from(pos),nor:Float32Array.from(nor),col:Float32Array.from(col),pro:Float32Array.from(pro),idx:Uint32Array.from(idx)});this.blade=kitMaterial({leaf:true})}
    g('kapi',mat(join([cyl(.14,6.2,-1,3.1,0,'#1c1d20',.5,.4),cyl(.14,6.2,1,3.1,0,'#1c1d20',.5,.4)]),6));
    for(const k of ['p_koni','p_kutu','p_varil','p_bariyer','p_lastik']){const p=raw(s,k);g(k,k==='p_kutu'?mat({...p,pro:p.pro.slice()},3):p)}
    /* modelled and baked in Blender; _far is the light copy for the distance */
    const bake=this.bake=bakedMaterial(B);this.mats={};B.geo.varil.translate(0,.44,0);for(const n in B.geo){const k=n==='varil'?'p_varil':n.replace('_far','~');this.geo[k]=B.geo[n];this.mats[k]=bake}
    for(const k of ['t_cinar','t_servi','t_cali','t_erguvan']){const p=tree(k,false),G0=g(k,p);g(k+'~',tree(k,true));/* the same leaves, only the front part of the list */for(let c=1;c<CUT.length;c++){const G1=this.geo[k+c]=new T.BufferGeometry();for(const a in G0.attributes)G1.setAttribute(a,G0.attributes[a]);G1.setIndex(G0.index);G1.setDrawRange(0,p.cut[c]);G1.boundingSphere=G0.boundingSphere}}
    this.cards=new Cards(this.R.r,Object.fromEntries(['t_cinar','t_servi','t_erguvan','t_cali'].map(k=>[k,this.geo[k]])));const far=kitMaterial({leaf:true,card:{u:this.cards.u,v:CARDV,f:CARDF}});for(const k in this.cards.geo)this.geo[k+'^']=this.cards.geo[k];
    for(const k of ['b_apt','b_cumba','b_ahsap','b_dukkan'])g(k,raw(i,k)),g(k+'~',raw(i,k+'~')||raw(i,k));
    /* every kind of thing twice: once for the eye, once for the lamp. Each list holds only what that one can see (cull) */
    this.inst={};const mk=(k,n,m=kit,sh=true)=>{const mesh=m=>{const im=new T.InstancedMesh(this.geo[k],m,n);im.count=0;im.visible=im.frustumCulled=false;/* too small to be missed in a mirror */if(/^(ray|cit|kaya|t_cali|levha|depo|kemik|tabela|kaktus)/.test(k))im.layers.set(1);this.root.add(im);return im},im=this.inst[k]=m?mesh(m):{count:0,instanceMatrix:{count:0}};im.receiveShadow=true;if(sh){im.sh=mesh(shadeMat(!m||m.side===T.DoubleSide?1:0));im.sh.castShadow=true}};
    for(const k of ['t_cinar','t_servi','t_erguvan','t_cali']){[24,30,50,130].forEach((n,c)=>mk(k+(c||''),n,leaf,false));mk(k+'~',90,null,true)}for(const k in this.cards.geo)mk(k+'^',k==='t_cali'?160:260,far,false);for(const k of ['b_apt','b_cumba','b_ahsap','b_dukkan'])mk(k+'~',26,kit,true);const PA=[['#d8cbb0','#efe9dc','#7d766a'],['#b9a48c','#ded6c8','#6b645a'],['#c98f73','#e9ddcb','#74695f'],['#a9b4b6','#e4e6e3','#666b6d'],['#d9d4c7','#b8b2a5','#77726a']];[['w_kule0',4,3,8,PA[3]],['w_kule1',3,4,7,PA[0]],['w_blok0',4,3,5,PA[2]],['w_blok1',5,3,4,PA[1]],['w_blok2',4,3,6,PA[4]],['w_dukkan0',5,3,2,PA[0],1],['w_dukkan1',4,3,3,PA[2],1],['w_ev0',3,2,2,PA[4],0,1],['w_ev1',4,2,1,PA[0],0,1],['w_ev2',3,3,2,PA[2],0,1]].forEach((b,i)=>{for(const l of [0,1]){const n=b[0]+(l?'~':'');g(n,building(b[1],b[2],b[3],i*7+3,b[4],b[5],b[6],!!l));mk(n,l?24:10,kit,!!l)}});
    for(const k of ['kaya1','kaya2','kaya3','kaktus','kemik','depo']){mk(k,k==='kemik'||k==='depo'?5:26,bake);if(this.geo[k+'~'])mk(k+'~',k==='kemik'||k==='depo'?8:60,bake)}mk('konteyner',12,bake);mk('levha',12,bake);
    mk('cit',90);mk('ray',260);mk('direk',14);mk('tabela',4);mk('telgraf',20);mk('rampa',4);this.items=[];
  }
  /* ---- shape of the land ---- */
  cx(z){const a=G.uRoadA.value,b=G.uRoadB.value,k=smooth(30,260,z);return k*(a.x*Math.sin(z/a.y+a.z)-a.x*Math.sin(a.z)+b.x*Math.sin(z/b.y+b.z)-b.x*Math.sin(b.z))}
  slope(z){return (this.cx(z+1)-this.cx(z-1))*.5}
  base(z){const k=smooth(40,200,z);switch(this.kind){
    case 'su':{const d=n2(z*.012,3)*.7+n2(z*.03,9)*.3;return k*(-.88*smooth(.42,.72,d)*this.deep+.30*smooth(.42,.2,d))-.10}
    case 'otoban':return k*(3.2*Math.sin(z/210)+1.2*Math.sin(z/83));
    case 'camur':return k*(1.6*Math.sin(z/96)+.7*Math.sin(z/41));
    case 'kar':return k*(2.2*Math.sin(z/104)+.9*Math.sin(z/45));
    case 'col':return k*(2.9*Math.sin(z/126)+1.2*Math.sin(z/53));
    default:return k*(2.4*Math.sin(z/110)+1.1*Math.sin(z/47)+0*1)}}
  h(x,z){
    const k=Math.floor(z/CL),c=this.chunks.get(k);if(!c||!c.y)return this.raw(x,z);const n=LAT.length,f=(z-k*CL)/CL*NZ,j=Math.min(NZ-1,Math.floor(f)),t=f-j,l=clamp(x-(c.cx[j]*(1-t)+c.cx[j+1]*t),-157.9,157.9);let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;if(LAT[m]<=l)a=m;else b=m}const u=(l-LAT[a])/(LAT[b]-LAT[a]),Y=c.y,p=j*n+a,q=p+n;
    return u+t<=1?Y[p]+(Y[p+1]-Y[p])*u+(Y[q]-Y[p])*t:Y[q+1]+(Y[q]-Y[q+1])*(1-u)+(Y[p+1]-Y[q+1])*(1-t)}
  ero1(x,z){return sampleH(this.E,x/HILL+this.offs[0],z/HILL+this.offs[1])}
/* the sky as a light source; drawn again when the browser took the graphics memory away */
  light(again){if(again){this.cards?.shoot();this.trim?.shoot();this.lit=0}if(again&&FX.cloud){this.cld.key=null;this.cld.draw(this.S,this.R.q,this.seed);this.su.tCld.value=this.cld.t}this.env?.dispose();this.env=this.pm.fromScene(this.envS,0,1,100);this.scene.environment=this.env.texture}
  raw(x,z,c=this.cx(z),b0=this.base(z)){
    const l=x-c,a=Math.abs(l),H=this.half;let y=b0;const o=smooth(H-.5,H+3,a);
    if(this.kind==='toprak')y+=(n2(x*.42,z*.30)-.5)*.16+(n2(x*1.3,z*.9)-.5)*.05-.07*Math.exp(-Math.pow((a-1.5)/.5,2));
    else if(this.kind==='camur')y+=(n2(x*.5,z*.24)-.5)*.34+(n2(x*1.4,z*1.1)-.5)*.10-.16*Math.exp(-Math.pow((a-1.6)/.6,2))-.16*Math.exp(-Math.pow((l-4.4)/.6,2));
    else if(this.kind==='su')y+=(n2(x*.3,z*.2)-.5)*.16;
    else if(this.kind==='kar')y+=(n2(x*.4,z*.26)-.5)*.14-.09*Math.exp(-Math.pow((a-1.6)/.55,2))+.42*Math.exp(-Math.pow((a-H-1.1)/.9,2))*(.6+.8*n2(x*.7+9,z*.5));
    /* sand: soft waves on the track, tongues blown across it, real dunes right beside it */
    else if(this.kind==='col')y+=(n2(x*.42,z*.30)-.5)*.15-.07*Math.exp(-Math.pow((a-1.6)/.6,2))+.26*smooth(.60,.82,n2(x*.10+3,z*.085))*(.3+.7*smooth(2,H,a));
    else{y+=-.55*smooth(H+1.2,H+5,a)+smooth(H+8,H+70,a)*(this.ero1(x,z)*HILLH-3);return this.side?mix(y,-14,smooth(H+14,H+50,l*this.side)):y}
    if(o>0){const b=smooth(H,H+22,a);y+=-.35*Math.exp(-Math.pow((a-H-2)/1.4,2))+b*(this.kind==='su'?2.6:1.8)+(this.kind==='col'?smooth(H+2,H+36,a):smooth(H+8,H+70,a))*(this.ero1(x,z)*HILLH-3)+o*(n2(x*.3,z*.3)-.5)*.5;
      /* snow drifts have the shape of dunes too */if(this.kind==='kar'&&FX.dune&&a<110)y+=(this.dun??=dunes(),smooth(H+2,H+12,a)*(1-smooth(80,110,a))*2.1*sampleH(this.dun.H,x/210,z/210))}
    return y;
  }
  /* free ride: the sky comes from the clock (day.js) and the road runs through tunnels at the places in tz */
  ride(day){this.free=day;this.tz=day?[]:null;if(!day)this.tun?.hide()}
  /* how far from the middle of the road one can get: guard rails lead into the tunnel, its walls go on from there */
  wall(z){if(!this.tz)return null;for(const c of this.tz){const d=c-TL-z;if(d<62&&z<c+TL)return this.half+.95+(this.K.rail?0:Math.max(0,d-3)*.2)}return null}
  inTun(z,m=0){if(this.tz)for(const c of this.tz)if(Math.abs(z-c)<TL+m)return c;return null}
  tick(dt,z){const D=this.free;D.step(dt);if((this.hT=(this.hT||0)-dt)<=0){this.hT=.12;this.hours(D.sky(this.kind))}
    if(this.cldT>0)this.cldT-=dt;else if(!FX.cloud||this.cld.flow(this.S,this.R.q,this.seed)){this.cldT=FX.cloud?5:9;this.light()}
    const c=this.tz.find(c=>c>z-TL-60&&c<z+470);if(c!==undefined){(this.tun??=new Tunnel(this.root)).build(this,c);const k=(1-this.S.n*.9)*1.6;this.tun.m.material.uniforms.uDay.value.set(this.S.h).multiplyScalar(k)}else if(this.tun?.z!=null)this.tun.hide()}
  set(kind,skyKey,seed=1){
    this.kind=kind;const K=KIND[kind],S=this.free?(this.cld.key=null,this.free.sky(kind)):SKY[skyKey];this.K=K;this.S=S;this.skyKey=skyKey;this.half=K.half;G.uHalf.value=K.half;this.deep=1;this.water=kind==='su'?-.32:null;this.seed=seed;this.offs=[(seed*.371)%1,(seed*.617)%1];const sand=kind==='col',er=sand&&FX.dune?this.dun??=dunes():FX.erode?this.ero.on:this.ero.off,cu=this.clip.u;this.E=er.H;this.gu.tE.value=er.t;this.gu.uEo.value.set(this.offs[0],this.offs[1]);cu.tE.value=er.t;cu.tMo.value=FX.ridge?this.ridge:this.ero.off.t;cu.uSand.value=sand?1:0;const sea=FX.sea&&FX.clip&&kind==='otoban';G.uSide.value=this.side=sea?(Math.sin(S.a)>0?1:-1):0;this.seaM.visible=!!sea;cu.uOff.value.set(this.offs[0],this.offs[1],(seed*.233)%1,(seed*.481)%1);this.wu.uSeaK.value=FX.sea;cu.uWave.value.set(...{otoban:[3.2,210,1.2,83],camur:[1.6,96,.7,41],kar:[2.2,104,.9,45],toprak:[2.4,110,1.1,47],su:[0,100,0,50],col:[2.9,126,1.2,53]}[kind]);cu.uK.value.set(kind==='otoban'?260:sand?190:360,{otoban:-.55,su:2.5}[kind]??1.8,0,kind==='otoban'?1:0);cu.uSplat.value=G.uSplatK.value=FX.splat;cu.uTone.value.set(kind==='su'||kind==='camur'?'#cfd6c4':'#ffffff');G.uRoom.value=FX.room;G.uSnow.value=kind==='kar'?1:0;G.uDust.value=({toprak:.6,camur:.3,otoban:.2,col:.95}[kind]||0)*(1-S.w);G.uDustC.value.set({col:'#c39763',camur:'#7a5e3e'}[kind]||'#a98a5e');this.snow=S.snow||0;
    if(kind==='otoban'){G.uRoadA.value.set(70,330,seed,0);G.uRoadB.value.set(9,120,seed*2,0)}else{G.uRoadA.value.set(34,150,seed,0);G.uRoadB.value.set(8,63,seed*2,0)}
    this.hours(S);const su=this.su;su.uCldK.value=FX.cloud?1:0;if(FX.cloud)this.cld.draw(S,this.R.q,seed);su.tCld.value=this.cld.t;this.light();
    /* every ground keeps its own finished material */this.ground(kind);this.gm=this.gms[kind];
    this.halt();for(const c of this.chunks.values()){this.drop(c)}this.chunks.clear();this.items=[];this.props=[];this.bolt=0;this.nextBolt=5;this.boltCb=null;this.lastI=-1e9;
  }
  ground(kind){this.gms??={};if(!this.gms[kind]){const m=this.gms[kind]=this.gms.n?this.groundMat():this.gm;this.gms.n=1;m.defines={...m.defines,KIND:['toprak','su','camur','otoban','kar','col'].indexOf(kind)};m.needsUpdate=true}return this.gms[kind]}
  /* the next ground gets ready while the car is still far from it */
  prep(kind,cam){this.pq??=new T.Mesh(new T.BufferGeometry(),null);const g=this.pq.geometry;if(!g.attributes.position)for(const [n,k] of [['position',3],['normal',3],['aLat',2]])g.setAttribute(n,new T.Float32BufferAttribute(new Float32Array(3*k),k));this.pq.material=this.ground(kind);this.pq.receiveShadow=true;const r=this.R;if(kind==='col')this.dun??=dunes();if(kind==='su'&&!this.wpool.length){const w=this.grid(true);w.visible=false;this.wpool.push(w)}r.r.setRenderTarget(r.scene);const l=[r.r.compileAsync(this.pq,cam,this.scene)];if(kind==='su'||kind==='otoban'){const w=this.pw??=new T.Mesh(this.pq.geometry,this.wm);w.receiveShadow=true;l.push(r.r.compileAsync(w,cam,this.scene))}r.r.setRenderTarget(null);return Promise.all(l).catch(()=>{})}
  /* everything the hour and the weather decide. The free ride calls it again and again with a sky that slowly changes */
  hours(S){
    this.S=S;this.snow=S.snow||0;G.uDust.value=({toprak:.6,camur:.3,otoban:.2,col:.95}[this.kind]||0)*(1-S.w);
    const su=this.su;su.cT.value.set(S.t);su.cM.value.set(S.m);su.cH.value.set(S.h);su.cS.value.set(S.s);su.uCl.value=S.c;G.uSoft.value.w=1+S.c*.9;G.uNight.value=S.n;G.uWet.value=S.w;G.uRain.value=S.r;const el=S.e;G.uSun.value.set(Math.sin(S.a)*Math.cos(el),Math.sin(el),Math.cos(S.a)*Math.cos(el)).normalize();
    const kind=this.kind,N=smooth(.45,.95,S.n),dk=(a,b)=>a+(b-a)*N,air=FX.air&&(N<1||this.free),haze=1+S.c*2+S.f*160;su.uAirK.value=0;let hor=new T.Color(S.h);if(air){if(this.free)this.air.drift(G.uSun.value,haze);else this.air.set(G.uSun.value,Math.round(haze));su.uAirK.value=clamp(1.15-S.c*.95,.12,.9)*(1-S.n*.6)*(1-N);hor.lerp(this.air.hor.clone().multiplyScalar(.75),su.uAirK.value*.7)}su.uHill.value=FX.clip?0:1;this.clip.show(FX.clip);su.uGr.value.set({toprak:'#3a2a1b',su:'#23271f',camur:'#22190f',otoban:'#232323',kar:'#7d868f',col:'#8a6439'}[kind]);
    this.sun.color.set(S.s);if(air){const t=sunlight(G.uSun.value.y,haze*.4),m=Math.max(...t);this.sun.color.lerp(new T.Color(t[0]/m,t[1]/m,t[2]/m),.45)}this.sun.intensity=S.k;const cu2=this.R.cU,bk=dk(1,.25);cu2.uBeta.value.set(.0058,.0135,.0331).multiplyScalar(FX.air?.020:0);cu2.uAir.value.set(S.m).lerp(hor,.5).multiplyScalar(bk);cu2.uRayC.value.copy(this.sun.color);this.R.rayK=(1-N)*clamp(S.k*.16,0,.6)*(1-S.c*.45);this.hemi.color.set(S.m);this.hemi.groundColor.set({otoban:'#56564f',kar:'#aab4bf',col:'#9a7448'}[kind]||'#5a4a38');this.hemi.intensity=.55*S.amb;
    const f=this.R.fogU;f.uFogC.value.copy(hor).lerp(new T.Color(S.m),.35).multiplyScalar(dk(.92,.9));f.uSunC.value.set(S.s).multiplyScalar(dk(.16*Math.min(2,S.k)*.6,.05*Math.min(1,S.k)));f.uDen.value=S.f;f.uFogH.value=S.fh;this.R.fU.uExp.value=S.exp;/* colour grading by the hour: warm light in the day, more of it when the sun is low, moonlight stays cold */{const low=(1-N)*(1-smooth(.12,.5,S.e)),d=(1-N)*(1-S.c*.6);this.R.fU.uLoC.value.set(.87-.03*low,.965,1.15+.05*low);this.R.fU.uHiC.value.set(1+(.045+.03*low)*d,1+.004*d,1-(.085+.05*low)*d)}G.uLampS.value=kind==='otoban'?(S.lamp||0):0;
    G.uRimC.value.set(S.s).lerp(new T.Color(S.m),.45).multiplyScalar(mix(.38,.55,smooth(.2,.4,S.n)));
    G.uSunK.value=S.k/4.6;this.scene.environmentIntensity=FX.ibl?S.amb*dk(1.05,1.5):0;this.hemi.intensity=this.hemi0=(FX.ibl?.42:1.6)*S.amb;
  }
  drop(c){if(c.g){c.g.visible=false;this.gpool.push(c.g)}c.m.visible=false;this.pool.push(c.m);if(c.w){c.w.visible=false;this.wpool.push(c.w)}}
  grid(water){const n=LAT.length*(NZ+1),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aLat',new T.BufferAttribute(new Float32Array(n*2),2));const ix=[];for(let j=0;j<NZ;j++)for(let i=0;i<LAT.length-1;i++){const a=j*LAT.length+i,b=a+1,c=a+LAT.length,d=c+1;ix.push(a,c,b,b,c,d)}g.setIndex(ix);const m=new T.Mesh(g,water?this.wm:this.gm);if(water)m.layers.set(1);/* what is near goes first and the sky last: nothing is painted that something else covers afterwards */m.renderOrder=water?3:1;m.receiveShadow=true;m.frustumCulled=true;this.root.add(m);return m}
  /* one row of ground */
  row(m,k,j){
    const g=m.geometry.attributes,p=g.position.array,n=g.normal.array,l=g.aLat.array,z=k*CL+j*CL/NZ,e=.7,c=this.cx(z),b=this.base(z),c1=this.cx(z-e),b1=this.base(z-e),c2=this.cx(z+e),b2=this.base(z+e),N=LAT.length;m.Y??=new Float32Array(N*(NZ+1));m.C??=new Float32Array(NZ+1);m.C[j]=c;
    for(let i=0,q=j*N;i<N;i++,q++){const x=c+LAT[i],y=this.raw(x,z,c,b),u=this.raw(x-e,z,c,b)-this.raw(x+e,z,c,b),v=this.raw(x,z-e,c1,b1)-this.raw(x,z+e,c2,b2),L=Math.hypot(u,2*e,v);m.Y[q]=y;p[q*3]=x;p[q*3+1]=Math.abs(LAT[i])>152?y-6:y;p[q*3+2]=z;l[q*2]=LAT[i];l[q*2+1]=y;n[q*3]=u/L;n[q*3+1]=2*e/L;n[q*3+2]=v/L}
  }
  ready(m){for(const a of ['position','normal','aLat'])m.geometry.attributes[a].needsUpdate=true;m.geometry.computeBoundingSphere()}
  /* the water above a finished piece of ground */
  flood(m,s){const p=m.geometry.attributes.position.array,n=m.geometry.attributes.normal.array,l=m.geometry.attributes.aLat.array;p.set(s.geometry.attributes.position.array);l.set(s.geometry.attributes.aLat.array);for(let q=0;q<s.Y.length;q++){p[q*3+1]=this.water;l[q*2+1]=this.water-s.Y[q];n[q*3]=n[q*3+2]=0;n[q*3+1]=1}this.ready(m);m.visible=true}
  step(J){const {k,m}=J,s=J.s++;if(s<=NZ){this.row(m,k,s);return}
    if(s===NZ+1){this.ready(m);const c=J.c={m,y:m.Y,cx:m.C};if(this.water!==null){c.w=this.wpool.pop()||this.grid(true);this.flood(c.w,m)}m.visible=true;this.chunks.set(k,c)}else if(s===NZ+2){this.scatter(k);this.woods(k);this.settle(k);if(FX.lm)for(const q of [k-1,k])if(this.chunks.has(q))this.shade(q)}else{this.grass(J.c,k);this.job=null}}
  /* light and shade that far things leave on the ground, worked out piece by piece */
  shade(k){const sz=this.sz??={};this.gl.bake(k,CL,this.items,t=>sz[t]??=(()=>{const m=/^(t_|b_|w_|kaya|kaktus|konteyner|depo|rampa|telgraf)/.exec(t)?.[1],g=this.geo[t];if(!m||!g)return 0;g.boundingBox||g.computeBoundingBox();const b=g.boundingBox,r=Math.min(b.max.x-b.min.x,b.max.z-b.min.z)/2,h=b.max.y;return t==='t_cinar'||t==='t_erguvan'?[r*.82,h*.45,h*.92,.72,.42]:t==='t_servi'?[r*.8,.5,h*.95,.8,.6]:m==='t_'?[r*.85,0,h*.8,.6,.55]:m==='kaya'?[r*.8,0,h*.8,.7,.55]:m==='kaktus'||m==='telgraf'?[.22,0,h,.5,.3]:[r,0,h,.85,.6]})()||0,z=>this.cx(z),G.uSun.value)}
  halt(){const J=this.job;this.job=null;if(J&&!J.c){J.m.visible=false;this.pool.push(J.m)}}
  /* build what is ahead, forget what is behind. While driving a new piece grows row by row, far away in the haze, so no picture has to wait for it */
  stream(z,all){
    const k0=Math.floor(z/CL);for(const [k,c] of this.chunks)if(k<k0-BACK||k>k0+AHEAD+1){this.drop(c);this.chunks.delete(k)}
    if(this.job&&(this.job.k<k0-BACK||this.job.k>k0+AHEAD+1))this.halt();
    for(;;){if(!this.job){let k=k0-BACK;while(k<=k0+AHEAD&&this.chunks.has(k))k++;if(k>k0+AHEAD)break;const m=this.pool.pop()||this.grid(false);m.material=this.gm;m.visible=false;this.job={k,m,s:0}}
      const J=this.job,now=all||J.k-k0<4,t=performance.now();do this.step(J);while(this.job&&(now||performance.now()-t<.8));if(!now)break}
    if(this.items.length&&this.items[0].z<(k0-BACK)*CL)this.items=this.items.filter(i=>i.z>=(k0-BACK)*CL);
    if(Math.abs(z-this.lastI)>9||all||(this.eye&&this.eye.y>(this.lastY??0)+1)){this.lastI=z;this.instances(z)}
  }
  /* real blades beside the road, denser near it */
  grass(c,k){const N=[200,460,1100][this.R.q]*({kar:.4,col:.14}[this.kind]||1),m=c.g=this.gpool.pop()||(()=>{const g=new T.InstancedMesh(this.geo.ot,this.blade,1100);g.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3300),3);g.receiveShadow=true;g.renderOrder=1;g.frustumCulled=true;g.layers.set(1);this.root.add(g);return g})();const r=rnd(k*77+this.seed*13+5),M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),U=new T.Vector3(0,1,0),H=this.half+(this.kind==='otoban'?4:.6),dry=['toprak','otoban','col'].includes(this.kind);let n=0;
    for(let i=0;i<N;i++){const z=(k+r())*CL,l=(r()<.5?-1:1)*(H+Math.pow(r(),1.7)*30),x=this.cx(z)+l,y=this.h(x,z);if(this.side&&y<-5.4)continue;if(this.tz&&this.inTun(z,2)!==null&&Math.abs(l)<H+24)continue;if(this.water!==null&&y<this.water+.05)continue;const s=.55+r()*.75;P.set(x,y-.03,z);Q.setFromAxisAngle(U,r()*6.28);S.set(s*1.25,s*(.7+r()*.6),s*1.25);m.setMatrixAt(n,M.compose(P,Q,S));const d=dry?r():r()*.35;if(this.kind==='col')m.instanceColor.setXYZ(n,2.6+d*1.6,1.6+d,2+d*1.4);else m.instanceColor.setXYZ(n,mix(.75,1.75,d),mix(.95,1.35,d),mix(.7,.85,d));n++}
    m.count=m.n=n;this.stale=true;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.visible=true}
  scatter(k){
    const r=rnd(k*31+this.seed*977+7),z0=k*CL,H=this.half,put=(t,l,z,s=1,ry=r()*6.28,o={})=>{if(this.tz&&Math.abs(l)<H+34&&this.inTun(z,t==='ray'?-1:9)!==null)return;if(this.side&&l*this.side>H+13)return;const x=this.cx(z)+l;this.items.push({t,x,y:this.h(x,z)+(o.dy||0),z,s,ry,l,hp:1,...o})},rock=()=>'kaya'+(1+(r()*3|0)),
      /* long things stop a car along their whole length: three unseen posts, n apart */
      big=(t,l,z,s,ry,n,w)=>{if(this.side&&l*this.side>H+13)return;put(t,l,z,s,ry,{dy:-.06});for(const e of [-1,0,1])put('_',l+Math.cos(ry)*n*s*e,z-Math.sin(ry)*n*s*e,1,0,{solid:w*s,of:t})},
      /* only in our own lane: nobody comes the other way there. A sign tells of it, and of sharp bends */
      sign=z=>put('levha',-(H+1.25),z,1,Math.atan(this.slope(z))+Math.PI+(r()-.5)*.3,{brk:1,dy:-.05}),
      ramp=()=>{/* never in front of a tunnel */if(this.tz?.some(c=>z0+30>c-TL-190&&z0+30<c+TL+20))return;put('rampa',-(H-2.9)+r()*.6,z0+30,1,Math.atan(this.slope(z0+30)),{ramp:1});sign(z0+4)},
      bend=()=>{if(k>2&&k%3===0&&Math.abs(this.slope(z0+75)-this.slope(z0+15))>.16)sign(z0+10+r()*10)};
    if(this.tz&&!this.K.rail)for(let i=0;i<CL/4;i++){const z=z0+i*4+2,w=this.wall(z);if(w!==null&&this.inTun(z,-1)===null)for(const s of [1,-1])put('ray',s*(w+.12),z,1,Math.atan(this.slope(z)-s*(this.wall(z+3)<w?.2:0))+(s>0?0:Math.PI))}
    if(this.kind==='otoban'){
      for(let i=0;i<CL/4;i++)for(const s of [1,-1]){const z=z0+i*4+2,yaw=Math.atan(this.slope(z));put('ray',s*(H+.55),z,1,yaw+(s>0?0:Math.PI),{rail:s})}
      for(let z=Math.ceil(z0/44)*44;z<z0+CL;z+=44){const s=Math.round(z/44)%2===0?1:-1;put('direk',s*(H+1.3),z,1,Math.atan(this.slope(z))+(s>0?0:Math.PI),{solid:.35})}
      if(k%8===5)put('tabela',0,z0+20,1,Math.atan(this.slope(z0+20)));
      if(FX.wfc)for(const s of [1,-1]){const L=lots(k*13+this.seed*7+(s>0?3:0))||[];L.forEach((t,i)=>{const z=z0+8+(i%3)*16,d=30+Math.floor(i/3)*20,ry=(s>0?-Math.PI/2:Math.PI/2);if(t==='kule')put('w_kule'+(r()*2|0),s*(d+2),z,1,ry);else if(t==='blok')put('w_blok'+(r()*3|0),s*d,z,1,ry);else if(t==='dukkan')put('w_dukkan'+(r()*2|0),s*(d-3),z,1,ry);else if(t==='park')for(let j=0;j<3;j++)put(r()<.6?'t_cinar':'t_servi',s*(d-6+r()*12),z-6+r()*12,.7+r()*.5);else for(const e of [5.5,-5.5])for(let j=0;j<3;j++)put('t_cali',s*(d-7+j*6),z+e,.8+r()*.3)})}
      else for(let i=0;i<3;i++){const s=r()<.5?1:-1;put(['b_apt','b_cumba','b_apt','b_dukkan'][r()*4|0],s*(34+r()*46),z0+r()*CL,1.1+r()*.9,s>0?-Math.PI/2:Math.PI/2)}
      for(let i=0;i<4;i++){const s=r()<.5?1:-1;put(r()<.5?'t_servi':'t_cinar',s*(FX.wfc?14+r()*6:15+r()*50),z0+r()*CL,.9+r()*.7)}
      for(let i=0;i<6;i++){const s=r()<.5?1:-1;put('t_cali',s*(13+r()*30),z0+r()*CL,.8+r()*.8)}
      if(this.side)for(let i=0;i<4;i++){const sc=.5+r()*1.1;put(rock(),this.side*(H+3+sc+r()*7),z0+r()*CL,sc,undefined,{dy:-.12*sc})}
      if(k%6===2)put('konteyner',(this.side?-this.side:k%12===2?1:-1)*(H+7+r()*2),z0+24,1,Math.atan(this.slope(z0+24))+Math.PI/2);
    }else if(this.kind==='col'){
      const thick=.5+.9*n2(k*.23+3,this.seed*1.7);
      for(let i=0;i<Math.round(9*thick);i++){const s=r()<.5?1:-1;put('kaktus',s*(H+2.6+Math.pow(r(),1.4)*62),z0+r()*CL,.7+r()*.65,undefined,{solid:.34,dy:-.05})}
      for(let i=0;i<7;i++){const s=r()<.5?1:-1,sc=.3+r()*r()*2;put(rock(),s*(H+1.6+sc+r()*34),z0+r()*CL,sc,undefined,{solid:sc>.65?sc*.95:0,dy:-.14*sc})}
      for(let i=0;i<2;i++){const s=r()<.5?1:-1;put('t_cali',s*(H+3+r()*30),z0+r()*CL,.4+r()*.4)}
      put('telgraf',H+5.2,z0+12,1,Math.atan(this.slope(z0+12)),{solid:.3});
      if(k%8===5)big('kemik',(k%16===5?1:-1)*(H+6.5+r()*4),z0+10+r()*28,1+r()*.5,r()*6.28,1.7,1.25);
      if(k%6===3)big('konteyner',(r()<.5?1:-1)*(H+7+r()*5),z0+8+r()*30,1,r()*6.28,1.9,1.35);
      if(k%13===7){const s=k%2?1:-1;for(let i=0;i<4;i++)put(FX.wfc?'w_ev'+(r()*3|0):'b_ahsap',s*(H+14+r()*12)*(i%2?-1:1),z0+6+i*11+r()*4,1,(i%2?-1:1)*Math.PI/2+(r()-.5)*.5);put('depo',s*(H+7),z0+24,1,r()*6.28,{solid:1.15})}
      if(k>4&&k%9===4)ramp();else bend();
    }else{
      const mud=this.kind==='camur',su=this.kind==='su',snow=this.kind==='kar',thick=.55+.9*n2(k*.23+3,this.seed*1.7);
      for(let i=0;i<Math.round((mud?7:snow?8:6)*thick);i++){const s=r()<.5?1:-1,d=H+3.5+Math.pow(r(),1.5)*60;put(r()<(snow?.8:.3)?'t_servi':r()<.12?'t_erguvan':'t_cinar',s*d,z0+r()*CL,.85+r()*.8,undefined,{solid:.5})}
      for(let i=0;i<10;i++){const s=r()<.5?1:-1;put('t_cali',s*(H+1.5+r()*34),z0+r()*CL,.6+r()*.9)}
      for(let i=0;i<5;i++){const s=r()<.5?1:-1,sc=.35+r()*r()*1.7;put(rock(),s*(H+1.6+sc+r()*30),z0+r()*CL,sc,undefined,{solid:sc>.65?sc*.95:0,dy:-.14*sc})}
      if(!su&&n2(k*.7,this.seed)>.42){const s=n2(k*.2,this.seed+5)>.5?1:-1;for(let i=0;i<CL/4;i++){const z=z0+i*4+2;put('cit',s*(H+1.9),z,1,Math.atan(this.slope(z)),{brk:1})}}
      if(k%1===0){put('telgraf',-(H+5.2),z0+12,1,Math.atan(this.slope(z0+12)),{solid:.3})}
      const ev=FX.wfc?'w_ev'+(r()*3|0):'b_ahsap';if(su&&k%3===1)put(ev,(r()<.5?1:-1)*(24+r()*14),z0+r()*CL,1,r()*6.28,{dy:FX.wfc?-.2:-1.4});
      if(!su&&k%4===2)put(ev,(r()<.5?1:-1)*(26+r()*24),z0+r()*CL,1.05,r()*6.28);
      if(k%13===7&&FX.wfc)for(let i=0;i<4;i++)put('w_ev'+(r()*3|0),(i%2?1:-1)*(H+11+r()*9),z0+6+i*11+r()*4,1,(i%2?-1:1)*Math.PI/2+(r()-.5)*.5,{dy:su?-.2:0});
      if(k%13===7)put('depo',(k%2?1:-1)*(H+7.5),z0+30,1,r()*6.28,{solid:1.15});
      if(k%10===6)big('konteyner',(r()<.5?1:-1)*(H+7+r()*5),z0+8+r()*30,1,r()*6.28,1.9,1.35);
      if(k>4&&k%9===4&&!su)ramp();else bend();
    }
  }
  /* houses are solid. Their footprint is measured at the foot of the walls: awnings and balconies do not count */
  foot(t){let f=(this.ft??={})[t];if(!f){const p=this.geo[t].attributes.position;f=this.ft[t]={a:9e9,b:-9e9,c:9e9,d:-9e9,h:0};for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);f.h=Math.max(f.h,y);if(y<-.5||y>.8)continue;f.a=Math.min(f.a,x);f.b=Math.max(f.b,x);f.c=Math.min(f.c,z);f.d=Math.max(f.d,z)}}return f}
  /* they keep clear of the road and of each other, and no tree or rock grows through a wall */
  settle(k){const A=this.items,H=this.half,box=i=>{const f=this.foot(i.t),c=Math.cos(i.ry),s=Math.sin(i.ry),u=(f.a+f.b)/2*i.s,v=(f.c+f.d)/2*i.s;return {x:i.x+u*c+v*s,z:i.z-u*s+v*c,yaw:i.ry,hw:(f.b-f.a)/2*i.s,hl:(f.d-f.c)/2*i.s,top:i.y+f.h*i.s}};
    for(const i of A){if(i.home||i.gone||!/^[bw]_/.test(i.t)||i.z<k*CL||i.z>=(k+1)*CL)continue;
      let b=box(i);{const s=Math.sign(i.l),q=i.ry-Math.atan(this.slope(b.z)),e=Math.abs(b.x-this.cx(b.z))-b.hw*Math.abs(Math.cos(q))-b.hl*Math.abs(Math.sin(q))-H-3.4;if(e<0){i.l-=s*e;i.x-=s*e;i.y+=this.h(i.x,i.z)-this.h(i.x+s*e,i.z);b=box(i)}}
      if((this.side&&i.l*this.side>H+13)||A.some(j=>j.home&&Math.abs(j.z-i.z)<24&&overlap(j.home,b))){i.gone=true;continue}
      i.home=b;const c=Math.cos(b.yaw),s=Math.sin(b.yaw);for(const j of A){if(j===i||Math.abs(j.z-b.z)>16||!/^(t_|kaya|kaktus|cit|telgraf|konteyner|depo|kemik|_)/.test(j.t))continue;const x=j.x-b.x,z=j.z-b.z,m=(j.solid||.4)+.5;if(Math.abs(x*c-z*s)<b.hw+m&&Math.abs(x*s+z*c)<b.hl+m)j.gone=true}}}
  /* woods on the hills: where a slow noise is high they stand close together. Only pictures of trees, so many of them cost little */
  woods(k){if(!FX.imp||this.kind==='col')return;const r=rnd(k*53+this.seed*331+19),z0=k*CL,ot=this.kind==='otoban',a=ot?84:66,n=[16,30,46][this.R.q];for(let i=0;i<n;i++){const s=r()<.5?1:-1,l=s*(a+r()*(146-a)),z=z0+r()*CL,x=this.cx(z)+l,q=r(),w=r(),e=r(),f=r();if(s===this.side||n2(x*.017+this.seed*3.1,z*.013+7)*.75+n2(x*.05,z*.05+this.seed)*.25<.40+.22*q||(this.tz&&this.inTun(z,12)!==null))continue;const y=this.h(x,z);if(this.water!==null&&y<this.water+.2)continue;this.items.push({t:w<(this.kind==='kar'?.85:n2(z*.01+3,x*.01+this.seed)>.55?.75:.15)?'t_servi':w>.96?'t_erguvan':'t_cinar',x,y,z,s:.95+e*.8,ry:f*6.28,l,hp:1,solid:.5,o:false,w:1})}}
  /* is a thing covered by a hill (or by the tunnel around the camera), seen from here and from a little further on? */
  hid(i,E){const x=i.x,zz=i.z;if(zz-E.z<this.sr+26||i.t==='_')return false;let h=this.tops[i.t];if(h===undefined){const g=this.geo[i.t];if(!g)return false;g.boundingBox||g.computeBoundingBox();h=this.tops[i.t]=Math.max(g.boundingBox.max.y,0)}/* what is in sight must be well covered before it goes */h=h*i.s+i.y+(i.o===false?1.2:0);return this.covered(x,zz,h,E)}
  covered(x,zz,h,E){if(E.t!==null){const zp=E.t+TL,z1=E.z+20;if(zp-z1<4||zz<zp)return false;const w=this.half+2.5,k=(zz-z1)/(zp-z1),a=this.cx(z1),b=this.cx(zp);return Math.abs(x-(a+(b-a)*k))>w*k+w*(k-1)+6}
    for(let e=0;e<2;e++){const z0=E.z+e*20,x0=e?this.cx(z0)+E.l:E.x,y0=Math.max(E.y,e?this.base(z0)+3.6:-99)+.9;let c=false;for(const f of OC){const px=x0+(x-x0)*f,pz=z0+(zz-z0)*f;if(this.h(px,pz)>y0+(h+.5-y0)*f+.4){c=true;break}}if(!c)return false}return true}
  covered2(x,z,h,E){return z-E.z>this.sr+26&&this.covered(x,z,h,E)}
  from(c){return {x:c.x,y:c.y,z:c.z,l:c.x-this.cx(c.z),t:FX.occ?this.inTun(c.z,-8):null}}
  instances(z){
    {const c=this.eye||{x:this.cx(z),y:this.base(z)+3.5,z:z-6},E=this.from(c);this.oc^=1;this.lastY=c.y;let n=0;for(const i of this.items){if(i.w)continue;/* what is hidden is looked at every time, so that nothing turns up late */if(i.o!==false||(n++&1)===this.oc)i.o=FX.occ?this.hid(i,E):false}}
    /* houses near enough to be driven into */this.homes=this.items.filter(i=>i.home&&!i.gone&&Math.abs(i.z-z)<70);
    this.zi=z;this.stale=true}
  /* where a thing stands and how big it is, worked out once */
  still(i){const o=this.tm??={m:new T.Matrix4(),q:new T.Quaternion(),e:new T.Euler(),p:new T.Vector3(),s:new T.Vector3()},g=this.geo[i.t],b=g.boundingSphere;i.R=(b.center.length()+b.radius)*i.s;i.H=b.center.y*2*i.s;return i.M=new Float32Array(o.m.compose(o.p.set(i.x,i.y,i.z),o.q.setFromEuler(o.e.set(0,i.ry,0)),o.s.setScalar(i.s)).elements)}
  /* only what the eye can see is drawn, only what throws a shadow into its view goes to the lamp. Looked up again when the eye has turned by two degrees or gone four metres; that much is left as a margin */
  cull(cam){
    cam.updateMatrixWorld();const e=cam.matrixWorld.elements,P=cam.projectionMatrix.elements,tx=(1+Math.abs(P[8]))/P[0],ty=(1+Math.abs(P[9]))/P[5],v=this.vw??={x:1e9,z:0,y:0,X:0,Y:0,Z:0,t:0},X=e[12],Y=e[13],Z=e[14],fx=-e[8],fy=-e[9],fz=-e[10];
    if(!this.stale&&fx*v.X+fy*v.Y+fz*v.Z>.9993&&Math.abs(tx-v.t)<.02*tx&&Math.abs(X-v.x)+Math.abs(Z-v.z)<4&&Math.abs(Y-v.y)<2)return;
    this.stale=false;v.x=X;v.y=Y;v.z=Z;v.X=fx;v.Y=fy;v.Z=fz;v.t=tx;const rx=e[0],ry=e[1],rz=e[2],k1=Math.sqrt(1+tx*tx),see=(x,y,z,r)=>{const a=x-X,b=y-Y,c=z-Z,d=a*fx+b*fy+c*fz;return d>-r-4&&Math.abs(a*rx+b*ry+c*rz)<Math.max(0,d)*(tx*1.03+.045)+r*k1+4};
    for(const k in this.inst){const im=this.inst[k];im.count=0;if(im.sh)im.sh.count=0}
    const add=(im,M)=>{if(im&&im.count<im.instanceMatrix.count)im.instanceMatrix.array.set(M,im.count++*16)},z=this.zi,S=G.uSun.value,sy=Math.max(.2,S.y),sn=Math.hypot(S.x,sy,S.z)||1,qx=S.x/sn,qy=sy/sn,qz=S.z/sn,Rq=this.R.q,far=[0,34,52][Rq],zs=z+this.sr*.65,rs=this.sr+12,L=G.uTl.value;
    for(const i of this.items){if(i.gone||i.o||i.t==='_')continue;const M=i.M||this.still(i),r=i.R,I=this.inst,near=Math.abs(i.z-zs)<rs&&Math.abs(i.l)<rs;if(see(i.x,i.y,i.z,r)){
        /* too small to be seen at all */const dx=i.x-X,dz=i.z-Z;if(r*r*7e5<dx*dx+dz*dz)continue;const t=i.t;
        if(t[0]==='t'&&t[1]==='_'){/* leaves and picture overlap for a while. Counted a little nearer and a little further than it is: this list is not made anew for every metre */const d=Math.sqrt(dx*dx+dz*dz),n=(d-4.5)/i.s,F=Math.min(L.w,1.25*Math.min(1,L.x*L.x/Math.max(.01,n*n)));if(!FX.imp||n<L.z){let c=0;if(n>0)while(c<3&&CUT[c+1]>=F)c++;if(F<=.25)c=3;while(c<3&&I[t+(c||'')].count>=I[t+(c||'')].instanceMatrix.count)c++;add(I[t+(c||'')],M)}if(FX.imp&&(d+4.5)/i.s>L.y)add(I[t+'^'],M)}
        else{const w=t[0]==='w',im=I[t]&&(!I[t+'~']||Rq&&Math.abs(i.z-z-14)<(w?far*1.5:far)&&Math.abs(i.l)<(w?70:30)&&I[t].count<I[t].instanceMatrix.count)?I[t]:I[t+'~']||I[t];if(!im)continue;add(im,M)}
        if(near)add((I[t+'~']||I[t])?.sh,M)}
      else if(near){/* out of sight, but is its shadow? */const L=i.H/qy;if(see(i.x-qx*L*.5,i.y+i.H-qy*L*.5,i.z-qz*L*.5,r*.5+L*.25)||see(i.x-qx*L,i.y,i.z-qz*L,r*.5+L*.25))add((I[i.t+'~']||I[i.t])?.sh,M)}}
    for(const k in this.inst)for(const im of [this.inst[k],this.inst[k].sh])if(im&&im.isMesh){const a=im.instanceMatrix;if(im.count){a.clearUpdateRanges();a.addUpdateRange(0,im.count*16);a.needsUpdate=true}im.visible=im.count>0}
    /* blades of grass get thinner with the distance */
    for(const [k,c] of this.chunks)if(c.g){const d=Math.max(0,(k+.5)*CL-Z);c.g.count=Math.round(c.g.n*clamp(1.35-d/170,0,1));c.g.visible=c.g.count>0}
    /* a piece of ground whose eight corners all lie beyond the same edge of the view */
    const k0=Math.floor(Z/CL);for(const [k,c] of this.chunks){c.m.renderOrder=1+clamp(k-k0,0,40)*.01;const x=(c.cx[0]+c.cx[NZ])/2,w=162+Math.abs(c.cx[0]-c.cx[NZ])/2;let o=7;for(let j=0;j<8&&o;j++){const a=x+(j&1?w:-w)-X,b=(j&2?45:-45),q=(j&4?k+1:k)*CL-Z,d=a*fx+b*fy+q*fz,l=a*rx+b*ry+q*rz,m=d*(tx*1.03+.045)+8;if(d>-8)o&=6;if(l<m)o&=5;if(-l<m)o&=3}c.m.visible=!o;if(c.w)c.w.visible=!o}
    this.see=see;this.clip.view(fx,fy,fz,tx,ty);
  }
  update(dt,cam,focus){
    /* the sun wanders in the free ride: one piece of ground after the other gets its shade anew */
    this.gu.uLm.value=FX.lm;if(!FX.lm)this.lit=0;else if((this.free||!this.lit)&&(this.lmT=(this.lmT||0)-dt)<=0&&this.chunks.size){this.lmT=.35;const K=[...this.chunks.keys()];if(!this.lit){this.lit=1;for(const k of K)this.shade(k)}else this.shade(K[this.lmK=((this.lmK||0)+1)%K.length])}
    {let k=Math.floor(focus.z/CL),a=k,b=k;while(this.chunks.has(a-1))a--;while(this.chunks.has(b+1))b++;this.clip.u.uSpan.value.set(a*CL,(b+1)*CL);this.clip.move(cam.position.x,cam.position.z)}
    if(this.side||this.water!==null){this.sea.update(G.uTime.value,this.R.q<2?.055:.03);this.seaM.position.set(Math.round(cam.position.x/3)*3,SEAY,Math.round(cam.position.z/3)*3)}
    this.eye=cam.position;this.sky.position.copy(cam.position);const S=this.sun,t=focus;/* the lamp moves in whole dots of its picture, seen from the lamp; otherwise the edges of all shadows crawl over the ground while driving */const sx=this.sr*2/this.sun.shadow.mapSize.x,L=this.ld??={d:new T.Vector3(),r:new T.Vector3(),u:new T.Vector3(),p:new T.Vector3()},s=G.uSun.value;L.d.set(s.x,Math.max(.2,s.y),s.z).normalize();L.r.set(L.d.z,0,-L.d.x).normalize();L.u.crossVectors(L.d,L.r);L.p.set(t.x,t.y,t.z+this.sr*.65);for(const a of [L.r,L.u]){const k=L.p.dot(a);L.p.addScaledVector(a,Math.round(k/sx)*sx-k)}S.target.position.copy(L.p);S.position.copy(L.p).addScaledVector(L.d,110);
    if(this.S.bolt){this.nextBolt-=dt;if(this.nextBolt<0){this.nextBolt=6+Math.random()*12;this.bolt=1;this.boltCb?.()}this.bolt=Math.max(0,this.bolt-dt*2.4);const b=this.bolt*(.5+.5*Math.sin(this.bolt*40));this.su.uBolt.value=b*1.6*this.S.bolt;this.hemi.intensity=this.hemi0+b*3.2*this.S.bolt}else this.su.uBolt.value=0;
  }
  /* ---- materials ---- */
  groundMat(){
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1});this.gu??={tA:{value:TEX.dirt},tG:{value:TEX.grass},tM:{value:TEX.mud},tS:{value:TEX.asphalt},tR:{value:TEX.rock},tE:{value:null},tW:{value:TEX.sand},tC:{value:TEX.crack},tLm:{value:this.gl.t},uLm:{value:1},uEo:{value:new T.Vector2()}};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,this.gu);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aLat;varying vec3 vW;varying vec2 vL;varying vec3 vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vL=aLat;vN=normal;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vL;varying vec3 vN;uniform sampler2D tA,tG,tM,tS,tR,tE,tW,tC,tLm;uniform float uLm;float lmS,lmA;uniform float uWindK;uniform vec2 uEo;uniform float uSide;uniform float uSplatK;uniform float uTime,uNight,uRain,uWet,uNormK,uRoughK,uNoiseK;${NOISE}${ROAD}
${LAMP}
vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.1:3.3)+float(k)*7.7,i=floor(q),f=fract(q)-.5;float h=h21(i),t=fract(uTime*(1.1+h)+h*9.);vec2 c=(vec2(h21(i+3.),h21(i+7.))-.5)*.5;vec2 d=f-c;float l=length(d);float w=sin((l-t*.5)*46.)*smoothstep(.13,.0,abs(l-t*.42))*(1.-t);r+=d/(l+.01)*w;}return r;}
float gR;vec3 gN;`)
      .replace('#include <color_fragment>',`float lat=vL.x,al=abs(lat);vec2 P=vW.xz;float fp=DOT(P);float big=fbml(P*.045,fp-4.5),med=vnl(P*.31,fp-1.7),fine=vnl(P*2.7,fp+1.4);
 float edge=uHalf+(med-.5)*2.4+(fine-.5)*.8;float far=smoothstep(30.,150.,length(vViewPosition));
 vec4 g1=texture2D(tG,P*.31),g2=texture2D(tG,P*.047);vec3 grass=mix(vec3(.105,.125,.040),vec3(.235,.205,.085),smoothstep(.35,.65,big*.8+g2.z*.35));grass*=.45+1.05*g1.z;
 vec3 soil=vec3(.30,.195,.115);
#if KIND==1
 grass=mix(vec3(.10,.115,.045),vec3(.17,.16,.08),big)*(.45+1.*g1.z);
#endif
 vec4 a1,a2;vec3 rc;float pud=0.,rut=0.;
#if KIND==0
 a1=texture2D(tA,P*.33);a2=texture2D(tA,P*.071);rut=exp(-pow((al-1.5)/.55,2.));rc=mix(vec3(.37,.245,.145),vec3(.24,.15,.085),a2.z*.8+big*.4);rc*=.58+.72*a1.z;rc=mix(rc,rc*.72,rut);rc=mix(rc,grass*1.1,smoothstep(.55,.72,med+g1.z*.25)*smoothstep(1.,.3,al)*.7);pud=smoothstep(.62,.72,big*.6+med*.4+rut*.12)*uWet;
#elif KIND==1
 a1=texture2D(tA,P*.33);a2=texture2D(tM,P*.09);rc=mix(vec3(.18,.13,.085),vec3(.11,.085,.06),a2.z)*(.6+.7*a1.z);pud=smoothstep(.30,.02,vL.y+.32)*uWet;
#elif KIND==4
 /* packed snow with grey, icy wheel tracks */
 a1=texture2D(tA,P*.30);a2=texture2D(tM,P*.08);rut=exp(-pow((al-1.6)/.62,2.));rut=max(rut,exp(-pow((al-4.3)/.6,2.))*.7);rc=mix(vec3(.60,.635,.68),vec3(.74,.775,.82),a1.z);rc=mix(rc,vec3(.36,.375,.40)*(.7+.5*a1.z),rut*smoothstep(.25,.75,med*.6+a2.z*.6));grass=mix(vec3(.72,.765,.82),vec3(.82,.855,.90),g1.z*.6+big*.5);soil=vec3(.62,.655,.70);pud=smoothstep(.60,.74,big*.5+med*.3+rut*.32)*.8;
#elif KIND==5
 /* desert: a hard track, sand blown across it, cracked ground between the dunes */
 a1=texture2D(tA,P*.33);a2=texture2D(tA,P*.071);rut=max(exp(-pow((al-1.6)/.6,2.)),exp(-pow((al-4.6)/.65,2.))*.8);
 float ho=texture2D(tE,P/620.+uEo).g*smoothstep(uHalf+5.,uHalf+24.,al),dri=smoothstep(.47,.62,fbml(P*vec2(.075,.10)+vec2(0.,3.),fp-3.5)+.13*al*al/(uHalf*uHalf));
 vec3 sand=mix(vec3(.47,.315,.165),vec3(.60,.425,.24),big*.8+med*.2)*(.88+.2*fine);
 rc=mix(vec3(.36,.25,.15),vec3(.26,.18,.108),a2.z*.7+big*.3)*(.60+.66*a1.z);rc=mix(rc,rc*.78,rut);rc=mix(rc,sand,dri*(1.-rut*.45));grass=mix(sand,vec3(.44,.345,.24)*(.8+.3*a1.z),ho);soil=sand;
#elif KIND==2
 a1=texture2D(tM,P*.21);a2=texture2D(tA,P*.41);rut=max(exp(-pow((al-1.6)/.6,2.)),exp(-pow((lat-4.4)/.6,2.)));rc=mix(vec3(.155,.093,.05),vec3(.075,.045,.026),a1.z*1.1)*(.62+.6*a2.z);rc=mix(rc,rc*.7,rut);pud=smoothstep(.50,.62,big*.45+med*.35+rut*.24+(1.-a1.z)*.12);
#else
 a1=texture2D(tS,P*.55);a2=texture2D(tS,P*.06);rc=mix(vec3(.050,.050,.053),vec3(.082,.081,.079),a2.z)*(.62+.72*a1.z);
 {/* the cracks go before they are thinner than a dot */float ck=abs(vn2(P*vec2(.9,.35)+vn2(P*2.)*.6)-.5)+.03*smoothstep(-4.4,-2.6,fp);rc*=mix(.45,1.,smoothstep(.0,.012,ck+.6*smoothstep(.5,.3,big)));float lane=mod(al,4.1);float wear=smoothstep(.22,.5,fine*.6+a1.z*.5);vec3 pt=vec3(.62,.62,.58);float w=.075;
  float ed=smoothstep(w+.02,w,abs(al-8.45)),mid=smoothstep(w+.02,w,abs(al-.16)),ds=smoothstep(w+.02,w,abs(al-4.2))*step(fract(vW.z/9.),.42);rc=mix(rc,pt,max(ed,ds)*wear*.9);rc=mix(rc,vec3(.66,.45,.06),mid*wear*.9);rc*=1.-.22*exp(-pow((mod(al,4.2)-1.2)/.45,2.))-.22*exp(-pow((mod(al,4.2)-3.)/.45,2.));}
 pud=smoothstep(.56,.70,big*.62+med*.42)*uWet;edge=uHalf+1.6+(fine-.5)*.5;
#endif
 float road=1.-smoothstep(edge-.5,edge+.5,al+(g1.z-.5)*1.2);
#if KIND==3
 vec3 off=mix(vec3(.17,.155,.13)*(.5+texture2D(tA,P*.4).z),grass,smoothstep(uHalf+3.,uHalf+5.,al+med*2.));
#else
 vec4 so=texture2D(tA,P*.25);
#if KIND==5
 vec3 off=mix(soil,grass,smoothstep(.30,.52,g1.z*.45+med*.55+smoothstep(uHalf,uHalf+5.,al)*.3));
#else
 vec3 off=mix(soil*(.45+.8*so.z),grass,smoothstep(.30,.52,g1.z*.45+med*.55+smoothstep(uHalf,uHalf+5.,al)*.3));
#endif
#endif
 /* splatting: grass, soil, rock and gravel fight by weight times height, so stones poke through grass */
#if KIND==5
 g1=vec4(.5,.5,.5,.97);g2=g1;
#else
 vec4 rk=texture2D(tR,P*.085);if(uSplatK>.5&&al>uHalf-1.){
#if KIND==3
 vec4 so=texture2D(tA,P*.25);
#endif
 vec4 fe=texture2D(tE,P/620.+uEo);float sl=1.-vN.y;vec4 sw=vec4(1.,smoothstep(.55,.75,big*.7+med*.4)*.9,smoothstep(.045,.16,sl+(rk.z-.5)*.05)*1.3,smoothstep(.42,.75,fe.g)*.95);sw=pow(sw*(.3+vec4(g1.z,so.z,rk.z,so.z)),vec4(4.));sw/=dot(sw,vec4(1.));
#if KIND==4
 sw=vec4(.86,.06,.08*0.,0.)+vec4(0.,0.,smoothstep(.10,.22,sl)*.9,0.);sw/=dot(sw,vec4(1.));
#endif
 vec3 mx=sw.x*grass+sw.y*soil*(.45+.8*so.z)+sw.z*mix(vec3(.13,.12,.105),vec3(.30,.275,.24),rk.z)+sw.w*vec3(.27,.245,.205)*(.45+.9*so.z);float kk=smoothstep(uHalf+1.5,uHalf+6.,al);off=mix(off,mx,kk);g1=mix(g1,mat4(g1,so,rk,so)*sw,kk);}
#endif
 float bs=0.;
 if(uSide!=0.){bs=smoothstep(-5.2,-6.4,vW.y+(med-.5)*1.4);off=mix(off,vec3(.44,.35,.23)*(.62+.6*texture2D(tA,P*.4).z)*mix(1.,.45,smoothstep(-6.7,-7.3,vW.y)),bs);}
 vec4 tx=mix(g1,a1,road);vec4 ty=mix(g2,a2,road);vec3 bc=mix(off,rc,road);bc=mix(mix(vec3(.17,.155,.07),vec3(.23,.17,.11),road),bc,uNoiseK);
 /* wind marks in loose ground, cracks where it has dried */
 float wk=0.,ck=0.;
#if KIND==0
 ck=smoothstep(.50,.66,big*.75+med*.3)*(1.-uWet)*mix(.45,.6,road)*smoothstep(uHalf+7.,uHalf+1.,al)*(1.-rut*.8)*(1.-.7*smoothstep(.55,.72,med+g1.z*.25)*smoothstep(1.,.3,al));wk=smoothstep(uHalf-1.4,uHalf+.6,al)*smoothstep(uHalf+4.5,uHalf+1.5,al)*(1.-uWet)*smoothstep(.62,.42,big*.75+med*.3);bc=mix(bc,vec3(.40,.285,.175),wk*.65);
#elif KIND==1
 wk=smoothstep(.55,.10,vL.y+.32)*smoothstep(uHalf-3.,uHalf+.5,al);bc=mix(bc,vec3(.21,.165,.11),wk*.6);
#elif KIND==2
 ck=smoothstep(.42,.60,big*.7+med*.35)*(1.-pud)*(1.-.45*uWet)*smoothstep(uHalf-2.5,uHalf-.5,al)*smoothstep(uHalf+6.,uHalf+2.,al);bc=mix(bc,vec3(.23,.155,.095),ck*.7);
#elif KIND==3
 wk=bs*smoothstep(-7.2,-6.5,vW.y);
#elif KIND==4
 wk=smoothstep(uHalf-.5,uHalf+3.,al)*.62*(1.-smoothstep(.10,.2,1.-vN.y));
#else
 ck=max(ho,(1.-dri)*road*smoothstep(.46,.64,big*.6+med*.45)*(1.-rut*.8)*.8);wk=mix(1.,dri*(1.-rut*.6),road)*(1.-ho)*(1.-smoothstep(.13,.20,1.-vN.y));
#endif
 wk*=uWindK;ck*=uWindK;
#if KIND<4
 wk*=.38;
#endif
const mat2 RW=mat2(.8,.6,-.6,.8);vec4 wv=vec4(.5,.5,.5,1.),cr=wv;if(wk>.01){wv=texture2D(tW,RW*P*.24);
#if KIND==5
 {vec4 w2=texture2D(tW,RW*P*.031+.3);wv=mix(wv,w2,.30+.35*far);}
#endif
 bc*=mix(1.,.80+.36*wv.z,wk);}if(ck>.01){cr=texture2D(tC,P*.29);bc*=mix(1.,.34+.98*cr.z,ck*(1.-far*.6));}
 pud*=road*.98+.02;float wet=uWet*(1.-pud);bc*=mix(1.,.70,uWet*.9);bc=mix(bc,
#if KIND==4
 mix(bc,vec3(.30,.36,.42),.55),
#else
 bc*.42,
#endif
 pud);
 vec2 nn=(tx.xy*2.-1.)*(1.-far*.7)+(ty.xy*2.-1.)*.55;
#if KIND==2
 nn*=.9;
#elif KIND==3
 nn*=.4;
#endif
 {vec2 q=(wv.xy*2.-1.)*RW;nn=mix(nn,q*.85+nn*.25,wk);nn=mix(nn,(cr.xy*2.-1.)*.85+nn*.5,ck);}nn*=1.-pud*.985;nn*=uNormK;if(uRain>.05&&far<.4)nn+=ripple(P)*(.10*pud+.02*wet)*uRain*uNormK;if(pud>.05)nn+=(vec2(vn2(P*3.+uTime*.7),vn2(P*3.+9.-uTime*.6))-.5)*.030*pud;
 gN=normalize(normalize(vN)+vec3(nn.x,0.,nn.y));float ro=mix(tx.w,1.,.15);
#if KIND==3
 ro=mix(.82,.30+.25*a1.z,uWet*road);
#elif KIND==4
 ro=mix(.72,.5,rut*road);
#elif KIND==2
 ro=mix(ro,.32+.35*a1.z,road*max(uWet,.55));
#else
 ro=mix(ro,ro*.62,uWet*road);
#endif
 ro=mix(ro,
#if KIND==4
 .2,
#else
 .075,
#endif
 pud);gR=clamp(mix(.85,ro,uRoughK),.03,1.);
#if KIND==4
 float refl=0.;
#elif KIND==3
 float refl=max(pud,uWet*road*.62);
#else
 float refl=max(pud*.95,uWet*road*.18);
#endif
 diffuseColor.rgb=bc;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(lampPool0(vW)*step(vL.y,49.)+fireOn(vW,gN)*.7)*1.3;').replace('#include <lights_fragment_begin>',LMF+T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=lmS;')).replace('#include <aomap_fragment>','{reflectedLight.indirectDiffuse*=lmA;float tn=1.-.95*tunIn(vW)*step(vL.y,49.);reflectedLight.directDiffuse*=tn;reflectedLight.directSpecular*=tn;reflectedLight.indirectDiffuse*=tn;reflectedLight.indirectSpecular*=tn;}')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-refl*uRoughK;');
      /* snow swallows red first, so its shade begins blue; loose sand lets a little warm light through its ripples */
      s.fragmentShader=subsurface(s.fragmentShader,`
#if KIND==4
 sub+=diffuseColor.rgb*wrapL(nl,vec3(.12,.25,.48))*Cs*1.1*(1.-pud);
#elif KIND==5
 sub+=diffuseColor.rgb*wrapL(nl,vec3(.15,.10,.055))*Cs;
#endif`);
    };return m;
  }
  waterMat(){
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.05});this.wu={tM:{value:TEX.mud},tSea:{value:this.sea.t},uSeaK:{value:1},uTrail:{value:Array.from({length:12},()=>new T.Vector4(0,-999,0,0))}};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,this.wu);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aLat;varying vec3 vW;varying vec2 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vL=aLat;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vL;uniform sampler2D tM,tSea;uniform float uSeaK,uTime,uRain,uNormK,uRoughK;uniform vec4 uTrail[12];${NOISE}
vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.7:2.9)+float(k)*7.7,i=floor(q),f=fract(q)-.5;float h=h21(i),t=fract(uTime*(1.1+h)+h*9.);vec2 c=(vec2(h21(i+3.),h21(i+7.))-.5)*.5;vec2 d=f-c;float l=length(d);r+=d/(l+.01)*sin((l-t*.5)*46.)*smoothstep(.13,.0,abs(l-t*.42))*(1.-t);}return r;}
vec3 gN;float gF;`)
      .replace('#include <color_fragment>',`float dep=vL.y;if(dep<-.25)discard;vec2 P=vW.xz;float far=smoothstep(20.,120.,length(vViewPosition));vec2 n=(texture2D(tM,P*.11+vec2(uTime*.021,uTime*.05)).xy+texture2D(tM,P*.063-vec2(uTime*.03,-uTime*.018)).xy-1.);n+=(texture2D(tM,P*.33+vec2(-uTime*.05,uTime*.06)).xy*2.-1.)*.35*(1.-far);n*=.13;/* the same wave spectrum as the sea, shorter waves in the shallows */if(uSeaK>.5)n=mix(n,(texture2D(tSea,P*.083).yz+texture2D(tSea,P.yx*.21+.4).zy*.8)*.34,.65);n*=uNormK*(1.-far*.6);
 float wake=0.;for(int i=0;i<12;i++){vec4 t=uTrail[i];if(t.w<=0.)continue;vec2 d=P-t.xy;float l=length(d),R=.9+(1.-t.w)*4.2;/* foam fills the whole stretch behind the car and breaks up, no drawn rings */float ed=vn2(P*1.3+t.xy);wake+=(smoothstep(R*(1.05+ed*.5),R*.25,l)*.30+smoothstep(1.,.0,abs(l-R*(.8+ed*.45))/(.5+(1.-t.w)*1.2))*.16)*t.w*t.w*t.z*smoothstep(.25,.75,vn2(P*2.6)*.6+vn2(P*6.3)*.4);n+=d/(l+.1)*sin((l-R)*5.)*exp(-abs(l-R)*1.4)*.10*t.w*t.z*uNormK;}
 if(uRain>.05&&far<.5)n+=ripple(P)*.13*uRain*uNormK;gN=normalize(vec3(n.x,1.,n.y));
 float fo=vn2(P*2.3+uTime*.25)*.5+vn2(P*6.1-uTime*.3)*.5;float foam=smoothstep(.10,.0,dep+(fo-.5)*.12)*.55+smoothstep(.35,.9,wake*(.45+fo));float slick=smoothstep(.62,.75,fbm2(P*.35+vec2(uTime*.05,uTime*.12)));gF=clamp(foam,0.,1.);
 vec3 c=mix(vec3(.115,.085,.052),vec3(.030,.034,.026),smoothstep(0.,1.1,dep));c=mix(c,c*1.5+.01,slick*.35);c=mix(c,vec3(.50,.49,.44)*(.55+.6*fo),gF*.8);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.06,.7,gF)*uRoughK+(1.-uRoughK)*.4;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-(1.-gF)*.96;');
      /* cloudy water is lit from inside, most of all through the steep side of a wave that stands before the sun */
      s.fragmentShader=subsurface(s.fragmentShader,`
 {float b=pow(clamp(dot(Vs,-Ls)*.5+.5,0.,1.),5.),st=length(gN.xz);sub+=(1.-gF)*vec3(.20,.165,.085)*Cs*(.10+b*(.20+3.*st))*smoothstep(0.,.5,dep)+gF*diffuseColor.rgb*wrapL(nl,vec3(.30,.36,.40))*Cs;}`);
    };m.polygonOffset=true;m.polygonOffsetFactor=-1;return m;
  }
}
