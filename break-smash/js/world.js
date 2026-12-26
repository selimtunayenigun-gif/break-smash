// The four grounds, sky, weather and everything beside the road
import {T,G,TEX,NOISE,ROAD,kitMaterial,clamp,mix,smooth} from './gfx.js';
import {loadModel,raw,join,geometry,box,cyl,xform} from './models.js';
/* kinds: half road width, grip (how fast sideways sliding stops), rolling drag, engine use */
export const KIND={
  toprak:{n:'Toprak',half:7,grip:4.6,drag:.045,pull:.94,rail:0,dust:'#a98458'},
  su:{n:'Su',half:7.5,grip:4.2,drag:.05,pull:.94,rail:0,dust:'#b9c6c4'},
  camur:{n:'Çamur',half:7.5,grip:2.7,drag:.10,pull:.9,rail:0,dust:'#4a3420'},
  otoban:{n:'Otoban',half:9,grip:8,drag:.02,pull:1,rail:1,dust:'#b8b8b4'}
};
/* sky: top, middle, horizon; sun: colour, strength, height, side; f: fog amount and height; r rain, w wet, n night, c clouds */
export const SKY={
  gun:{t:'#2f6aa8',m:'#8fb4cc',h:'#d8cdb2',s:'#ffdcae',k:4.6,e:.62,a:.7,f:.0035,fh:9,r:0,w:0,n:0,c:.42,amb:1,exp:.86},
  altin:{t:'#3b5878',m:'#c89a6e',h:'#ffb469',s:'#ff9c4d',k:4.6,e:.17,a:.35,f:.011,fh:8,r:0,w:0,n:0,c:.5,amb:.85,exp:.95},
  kapali:{t:'#6d7c86',m:'#95a1a6',h:'#b9bfbd',s:'#e8ecea',k:1.7,e:.7,a:-.6,f:.010,fh:12,r:.25,w:.6,n:0,c:.95,amb:1.15,exp:1},
  firtina:{t:'#2b363d',m:'#53626a',h:'#7d8987',s:'#c8d4d2',k:1.15,e:.6,a:-.5,f:.016,fh:12,r:1,w:1,n:.15,c:1,amb:1,exp:1.15,bolt:1},
  sis:{t:'#78837f',m:'#98a097',h:'#adb1a3',s:'#fff0cf',k:2,e:.35,a:.4,f:.034,fh:7,r:0,w:.75,n:0,c:.9,amb:1,exp:.95},
  aksam:{t:'#1c2438',m:'#514a5e',h:'#94808a',s:'#ffab80',k:1.6,e:.09,a:.2,f:.013,fh:9,r:.6,w:1,n:.45,c:.75,amb:.75,exp:1.2,lamp:.8},
  gece:{t:'#04070d',m:'#0a121c',h:'#1a2630',s:'#8fb0d8',k:.75,e:.7,a:-.4,f:.012,fh:9,r:.8,w:1,n:1,c:.8,amb:.5,exp:1.5,bolt:.6,lamp:1.5}
};
/* small smooth noise for the ground's shape */
const hs=(x,y)=>{let n=(x|0)*374761393+(y|0)*668265263;n=(n^(n>>>13))*1274126177;return ((n^(n>>>16))>>>0)/4294967295};
export const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hs(i,j),hs(i+1,j),f),mix(hs(i,j+1),hs(i+1,j+1),f),g)};
const rnd=(s)=>{let a=s*2654435761>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}};

const LAT=[-150,-105,-72,-50,-36,-27,-21,-17,-14,-12,-10.4,-9.1,-7.8,-6.4,-5,-3.6,-2.2,-.8,.8,2.2,3.6,5,6.4,7.8,9.1,10.4,12,14,17,21,27,36,50,72,105,150],CL=48,NZ=24,AHEAD=9,BACK=2;
const SKYF=`uniform vec3 cT,cM,cH,cS;uniform float uCl,uNight,uTime,uBolt,uHill;uniform vec3 uSun;
vec3 sky(vec3 d,bool sun){float y=max(d.y,0.);vec3 c=mix(cH,cM,smoothstep(0.,.22,y));c=mix(c,cT,smoothstep(.12,.75,y));float mu=max(0.,dot(d,uSun));c+=cS*(pow(mu,9.)*.22+pow(mu,60.)*.5)*(1.-uCl*.6);
 if(d.y>.01){vec2 p=d.xz/(d.y+.12);float n=fbm2(p*1.25+uTime*.006),n2_=fbm2(p*2.7-uTime*.004+4.);float k=smoothstep(.62-uCl*.42,.86-uCl*.25,n*.72+n2_*.36);vec3 cc=mix(mix(cM,cT,.4)*.62,cH*1.05+cS*.28,smoothstep(.75,.3,n2_+uCl*.18));cc+=uBolt*vec3(.7,.8,1.)*smoothstep(.4,.7,n2_);c=mix(c,cc,k*smoothstep(.01,.16,d.y)*.93);
  if(uNight>.6&&uCl<.7){vec3 q=floor(d*210.);float s=step(.9975,h31(q));c+=s*(1.-k)*h31(q+3.)*.8;}}
 if(sun)c+=cS*smoothstep(.9988,.9996,mu)*(28.-26.*uCl)*(1.-uNight*.8);
 float a=atan(d.x,d.z),r1=.045+.05*fbm2(vec2(a*4.+9.,1.))+.015*fbm2(vec2(a*23.,3.)),r2=.012+.045*fbm2(vec2(a*7.+2.,5.))+.008*fbm2(vec2(a*50.,8.));
 c=mix(c,mix(cH,cT,.42)*.8,(1.-smoothstep(r1-.002,r1+.002,d.y))*.75*uHill);c=mix(c,mix(cH,cT*.5,.5)*.55,(1.-smoothstep(r2-.0015,r2+.0015,d.y))*.75*uHill);return c;}`;

export class World{
  constructor(scene,R){
    this.scene=scene;this.R=R;this.root=new T.Group();scene.add(this.root);
    const su=this.su={cT:{value:new T.Color()},cM:{value:new T.Color()},cH:{value:new T.Color()},cS:{value:new T.Color()},uCl:{value:0},uNight:G.uNight,uTime:G.uTime,uBolt:{value:0},uSun:G.uSun,uHill:{value:1},uSunD:{value:1}};
    this.sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:`precision highp float;varying vec3 vD;uniform float uSunD;${NOISE}${SKYF}void main(){gl_FragColor=vec4(sky(normalize(vD),uSunD>.5),1.);}`}));this.sky.frustumCulled=false;this.sky.renderOrder=-10;scene.add(this.sky);
    this.envS=new T.Scene();this.envM=new T.Mesh(new T.SphereGeometry(50,40,24),new T.ShaderMaterial({side:T.BackSide,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec3 vD;${NOISE}${SKYF}void main(){vec3 d=normalize(vD);vec3 c=d.y>-.02?sky(vec3(d.x,max(d.y,.004),d.z),false):mix(cH,vec3(.10,.085,.07),.72)*.5;gl_FragColor=vec4(c,1.);}`}));this.envS.add(this.envM);this.pm=new T.PMREMGenerator(R.r);
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=true;const c=this.sun.shadow.camera;c.left=-26;c.right=26;c.top=34;c.bottom=-26;c.near=1;c.far=160;this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.05;this.sun.shadow.radius=3.2;scene.add(this.sun,this.sun.target);
    this.hemi=new T.HemisphereLight('#fff','#655',.4);scene.add(this.hemi);
    this.head=new T.SpotLight('#ffe9c4',0,75,.52,.65,1.35);scene.add(this.head,this.head.target);
    this.chunks=new Map();this.pool=[];this.wpool=[];this.gm=this.groundMat();this.wm=this.waterMat();this.kind='toprak';this.water=null;
  }
  async load(){
    const [s,i]=await Promise.all([loadModel('street'),loadModel('istanbul')]);this.st=s;this.is=i;this.geo={};
    const g=(k,p)=>this.geo[k]=geometry(p),kit=this.kit=kitMaterial(),leaf=this.leaf=kitMaterial({leaf:true});
    /* own shapes: rock, hay, fence, rail, sign, lamp, pole */
    const rock=()=>{const b=new T.IcosahedronGeometry(1,3),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.5*n2(x*1.7+5,z*1.7+y*2.1)+.12*n2(x*6+9,z*6+y*7);p.setXYZ(i,x*k,Math.max(-.3,y*k*.8),z*k)}b.computeVertexNormals();const n=p.count,col=new Float32Array(n*3),pro=new Float32Array(n*4);for(let i=0;i<n;i++){const s=.22+.06*n2(p.getX(i)*5,p.getZ(i)*5);col.set([s*1.1,s,s*.86],i*3);pro.set([.92,0,.6+.4*clamp(p.getY(i)+.4,0,1),19],i*4)}return {pos:Float32Array.from(p.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from({length:n},(_,i)=>i)}};
    g('kaya',rock());g('saman',join([cyl(.75,1.3,0,.75,0,'#b99648',.95,0,'x',20),cyl(.76,.05,.3,.75,0,'#7d6330',.95,0,'x',20),cyl(.76,.05,-.3,.75,0,'#7d6330',.95,0,'x',20)]));
    g('cit',join([box(.13,1.2,.13,0,.6,-2,'#6d5238',.9),box(.13,1.25,.13,0,.6,0,'#755a3e',.9),box(.05,.16,4,.07,.95,0,'#80664a',.9),box(.05,.16,4,.07,.52,0,'#775c40',.9)]));
    g('ray',join([box(.07,.17,4.02,0,.66,0,'#a9b0b4',.38,.8),box(.05,.05,4.02,-.05,.66,0,'#7f868a',.4,.8),box(.09,.8,.12,.09,.36,-1.9,'#8a9195',.5,.7)]));
    g('direk',join([cyl(.09,8,0,4,0,'#767c80',.45,.7),box(2.6,.09,.11,-1.2,7.95,0,'#767c80',.45,.7),{...box(.75,.09,.24,-2.35,7.88,0,'#ffe2ae',.4)}]));{const p=this.geo.direk.attributes.aPro,P=this.geo.direk.attributes.position;for(let i=0;i<p.count;i++)if(P.getX(i)<-1.96&&P.getY(i)<7.95)p.setW(i,15)}
    g('tabela',join([cyl(.16,7.4,-10.4,3.7,0,'#858b8f',.4,.7),cyl(.16,7.4,10.4,3.7,0,'#858b8f',.4,.7),box(21,.22,.3,0,7.2,0,'#858b8f',.4,.7),box(21,.22,.3,0,6.2,0,'#858b8f',.4,.7),box(5.4,2.5,.12,-4,6.8,-.25,'#0d5a36',.45),box(5.4,2.5,.12,4,6.8,-.25,'#0d5a36',.45),box(4.4,.22,.04,-4,7.3,-.33,'#e8ece8',.5),box(3.2,.22,.04,-4.5,6.7,-.33,'#e8ece8',.5),box(4.4,.22,.04,4,7.3,-.33,'#e8ece8',.5),box(2.6,.22,.04,3.3,6.7,-.33,'#e8ece8',.5)]));
    g('telgraf',join([cyl(.13,7.5,0,3.7,0,'#54402e',.95,0),box(1.9,.12,.12,0,6.8,0,'#54402e',.95),box(1.3,.12,.12,0,6.2,0,'#54402e',.95)]));
    g('rampa',join([box(4.6,.10,7.4,0,.86,0,'#8d6a42',.85,0,-.245),box(.2,1.7,.2,-2.1,.8,3.2,'#5f4529',.9),box(.2,1.7,.2,2.1,.8,3.2,'#5f4529',.9),box(4.5,.14,.14,0,1.2,3.2,'#5f4529',.9),box(.35,.012,7.4,-1.8,.925,0,'#e8b820',.6,0,-.245),box(.35,.012,7.4,1.8,.925,0,'#e8b820',.6,0,-.245)]));
    g('kapi',join([cyl(.14,6.2,-1,3.1,0,'#1c1d20',.5,.4),cyl(.14,6.2,1,3.1,0,'#1c1d20',.5,.4)]));
    for(const k of ['p_koni','p_kutu','p_varil','p_bariyer','p_lastik'])g(k,raw(s,k));
    for(const k of ['t_cinar','t_servi','t_cali','t_erguvan','b_apt','b_cumba','b_ahsap','b_dukkan'])g(k,raw(i,k)),g(k+'~',raw(i,k+'~')||raw(i,k));
    this.inst={};const mk=(k,n,m=kit,sh=true)=>{const im=new T.InstancedMesh(this.geo[k],m,n);im.count=0;im.castShadow=sh;im.receiveShadow=true;im.frustumCulled=false;this.root.add(im);this.inst[k]=im};
    for(const k of ['t_cinar','t_servi','t_erguvan']){mk(k,14,leaf);mk(k+'~',70,leaf,false)}mk('t_cali',16,leaf);mk('t_cali~',120,leaf,false);for(const k of ['b_apt','b_cumba','b_ahsap','b_dukkan'])mk(k+'~',26,kit,false);
    mk('kaya',70);mk('cit',90);mk('ray',260);mk('direk',14);mk('tabela',4);mk('telgraf',20);mk('rampa',4);this.items=[];
  }
  /* ---- shape of the land ---- */
  cx(z){const a=G.uRoadA.value,b=G.uRoadB.value,k=smooth(30,260,z);return k*(a.x*Math.sin(z/a.y+a.z)-a.x*Math.sin(a.z)+b.x*Math.sin(z/b.y+b.z)-b.x*Math.sin(b.z))}
  slope(z){return (this.cx(z+1)-this.cx(z-1))*.5}
  base(z){const k=smooth(40,200,z);switch(this.kind){
    case 'su':{const d=n2(z*.012,3)*.7+n2(z*.03,9)*.3;return k*(-.88*smooth(.42,.72,d)*this.deep+.30*smooth(.42,.2,d))-.10}
    case 'otoban':return k*(3.2*Math.sin(z/210)+1.2*Math.sin(z/83));
    case 'camur':return k*(1.6*Math.sin(z/96)+.7*Math.sin(z/41));
    default:return k*(2.4*Math.sin(z/110)+1.1*Math.sin(z/47)+1.15*Math.pow(Math.max(0,Math.sin(z/31+1)),6))}}
  h(x,z){
    const l=x-this.cx(z),a=Math.abs(l),H=this.half;let y=this.base(z);const o=smooth(H-.5,H+3,a);
    if(this.kind==='toprak')y+=(n2(x*.42,z*.30)-.5)*.16+(n2(x*1.3,z*.9)-.5)*.05-.07*Math.exp(-Math.pow((a-1.5)/.5,2));
    else if(this.kind==='camur')y+=(n2(x*.5,z*.24)-.5)*.34+(n2(x*1.4,z*1.1)-.5)*.10-.16*Math.exp(-Math.pow((a-1.6)/.6,2))-.16*Math.exp(-Math.pow((l-4.4)/.6,2));
    else if(this.kind==='su')y+=(n2(x*.3,z*.2)-.5)*.16;
    else return y-(1-0)*.55*smooth(H+1.2,H+5,a)+smooth(H+8,H+60,a)*(n2(x*.02,z*.02)*9-1.5);
    if(o>0){const b=smooth(H,H+22,a);y+=-.35*Math.exp(-Math.pow((a-H-2)/1.4,2))+b*(this.kind==='su'?2.6:1.8)+smooth(H+4,H+70,a)*(n2(x*.022+4,z*.022)*13-1.5)+o*(n2(x*.3,z*.3)-.5)*.5}
    return y;
  }
  set(kind,skyKey,seed=1){
    this.kind=kind;const K=KIND[kind],S=SKY[skyKey];this.K=K;this.S=S;this.skyKey=skyKey;this.half=K.half;G.uHalf.value=K.half;this.deep=1;this.water=kind==='su'?-.32:null;this.seed=seed;
    if(kind==='otoban'){G.uRoadA.value.set(70,330,seed,0);G.uRoadB.value.set(9,120,seed*2,0)}else{G.uRoadA.value.set(34,150,seed,0);G.uRoadB.value.set(8,63,seed*2,0)}
    const su=this.su;su.cT.value.set(S.t);su.cM.value.set(S.m);su.cH.value.set(S.h);su.cS.value.set(S.s);su.uCl.value=S.c;G.uNight.value=S.n;G.uWet.value=S.w;G.uRain.value=S.r;const el=S.e;G.uSun.value.set(Math.sin(S.a)*Math.cos(el),Math.sin(el),Math.cos(S.a)*Math.cos(el)).normalize();
    this.sun.color.set(S.s);this.sun.intensity=S.k;this.hemi.color.set(S.m);this.hemi.groundColor.set(kind==='otoban'?'#56564f':'#5a4a38');this.hemi.intensity=.55*S.amb;
    const f=this.R.fogU;f.uFogC.value.set(S.h).lerp(new T.Color(S.m),.35).multiplyScalar(S.n>.8?.9:.92);f.uSunC.value.set(S.s).multiplyScalar(S.n>.8?.05:.16*Math.min(2,S.k)*.6);f.uDen.value=S.f;f.uFogH.value=S.fh;this.R.fU.uExp.value=S.exp;G.uLampS.value=kind==='otoban'?(S.lamp||0):0;
    G.uRimC.value.set(S.s).lerp(new T.Color(S.m),.45).multiplyScalar(S.n>.8?.55:S.n>.3?.55:.38);
    this.env?.dispose();this.env=this.pm.fromScene(this.envS,0,1,100);this.scene.environment=this.env.texture;this.scene.environmentIntensity=S.amb*(S.n>.8?1.5:.95);
    for(const m of [this.gm]){m.defines=m.defines||{};m.defines.KIND=['toprak','su','camur','otoban'].indexOf(kind);m.needsUpdate=true}
    for(const c of this.chunks.values()){this.drop(c)}this.chunks.clear();this.items=[];this.props=[];this.bolt=0;this.nextBolt=5;this.boltCb=null;this.lastI=-1e9;
  }
  drop(c){c.m.visible=false;this.pool.push(c.m);if(c.w){c.w.visible=false;this.wpool.push(c.w)}}
  grid(water){const n=LAT.length*(NZ+1),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aLat',new T.BufferAttribute(new Float32Array(n*2),2));const ix=[];for(let j=0;j<NZ;j++)for(let i=0;i<LAT.length-1;i++){const a=j*LAT.length+i,b=a+1,c=a+LAT.length,d=c+1;ix.push(a,c,b,b,c,d)}g.setIndex(ix);const m=new T.Mesh(g,water?this.wm:this.gm);m.receiveShadow=true;m.frustumCulled=true;this.root.add(m);return m}
  fill(m,k,water){
    const p=m.geometry.attributes.position.array,n=m.geometry.attributes.normal.array,l=m.geometry.attributes.aLat.array;let q=0;
    for(let j=0;j<=NZ;j++){const z=k*CL+j*CL/NZ,c=this.cx(z);for(let i=0;i<LAT.length;i++){const x=c+LAT[i],y=this.h(x,z);p[q*3]=x;p[q*3+1]=water?this.water:y;p[q*3+2]=z;l[q*2]=LAT[i];l[q*2+1]=water?this.water-y:y;
      if(water){n[q*3+1]=1;n[q*3]=n[q*3+2]=0}else{const e=.7,a=this.h(x-e,z)-this.h(x+e,z),b=this.h(x,z-e)-this.h(x,z+e),L=Math.hypot(a,2*e,b);n[q*3]=a/L;n[q*3+1]=2*e/L;n[q*3+2]=b/L}q++}}
    for(const a of ['position','normal','aLat'])m.geometry.attributes[a].needsUpdate=true;m.geometry.computeBoundingSphere();m.visible=true;
  }
  /* build what is ahead, forget what is behind; one new chunk per call while driving */
  stream(z,all){
    const k0=Math.floor(z/CL);for(const [k,c] of this.chunks)if(k<k0-BACK||k>k0+AHEAD+1){this.drop(c);this.chunks.delete(k)}
    for(let k=k0-BACK;k<=k0+AHEAD;k++){if(this.chunks.has(k))continue;const m=this.pool.pop()||this.grid(false);m.material=this.gm;this.fill(m,k,false);const c={m};if(this.water!==null){c.w=this.wpool.pop()||this.grid(true);this.fill(c.w,k,true)}this.chunks.set(k,c);this.scatter(k);if(!all)break}
    if(this.items.length&&this.items[0].z<(k0-BACK)*CL)this.items=this.items.filter(i=>i.z>=(k0-BACK)*CL);
    if(Math.abs(z-this.lastI)>9||all){this.lastI=z;this.instances(z)}
  }
  scatter(k){
    const r=rnd(k*31+this.seed*977+7),z0=k*CL,H=this.half,put=(t,l,z,s=1,ry=r()*6.28,o={})=>{const x=this.cx(z)+l;this.items.push({t,x,y:this.h(x,z)+(o.dy||0),z,s,ry,l,hp:1,...o})};
    if(this.kind==='otoban'){
      for(let i=0;i<CL/4;i++)for(const s of [1,-1]){const z=z0+i*4+2,yaw=Math.atan(this.slope(z));put('ray',s*(H+.55),z,1,yaw+(s>0?0:Math.PI),{rail:s})}
      for(let z=Math.ceil(z0/44)*44;z<z0+CL;z+=44){const s=Math.round(z/44)%2===0?1:-1;put('direk',s*(H+1.3),z,1,Math.atan(this.slope(z))+(s>0?0:Math.PI),{solid:.35})}
      if(k%8===5)put('tabela',0,z0+20,1,Math.atan(this.slope(z0+20)));
      for(let i=0;i<3;i++){const s=r()<.5?1:-1;put(['b_apt','b_cumba','b_apt','b_dukkan'][r()*4|0],s*(34+r()*46),z0+r()*CL,1.1+r()*.9,s>0?-Math.PI/2:Math.PI/2)}
      for(let i=0;i<5;i++){const s=r()<.5?1:-1;put(r()<.5?'t_servi':'t_cinar',s*(15+r()*50),z0+r()*CL,.9+r()*.7)}
      for(let i=0;i<6;i++){const s=r()<.5?1:-1;put('t_cali',s*(13+r()*30),z0+r()*CL,.8+r()*.8)}
    }else{
      const mud=this.kind==='camur',su=this.kind==='su';
      for(let i=0;i<(mud?7:6);i++){const s=r()<.5?1:-1,d=H+3.5+Math.pow(r(),1.5)*60;put(r()<.3?'t_servi':r()<.12?'t_erguvan':'t_cinar',s*d,z0+r()*CL,.85+r()*.8,undefined,{solid:.5})}
      for(let i=0;i<10;i++){const s=r()<.5?1:-1;put('t_cali',s*(H+1.5+r()*34),z0+r()*CL,.6+r()*.9)}
      for(let i=0;i<5;i++){const s=r()<.5?1:-1,sc=.35+r()*r()*1.7;put('kaya',s*(H+1.6+r()*30),z0+r()*CL,sc,undefined,{solid:sc>.65?sc*.85:0,dy:-.12*sc})}
      if(!su&&n2(k*.7,this.seed)>.42){const s=n2(k*.2,this.seed+5)>.5?1:-1;for(let i=0;i<CL/4;i++){const z=z0+i*4+2;put('cit',s*(H+1.9),z,1,Math.atan(this.slope(z)),{brk:1})}}
      if(k%1===0){put('telgraf',-(H+5.2),z0+12,1,Math.atan(this.slope(z0+12)),{solid:.3})}
      if(su&&k%3===1)put('b_ahsap',(r()<.5?1:-1)*(24+r()*14),z0+r()*CL,1,r()*6.28,{dy:-1.4});
      if(!su&&k%5===2)put('b_ahsap',(r()<.5?1:-1)*(26+r()*24),z0+r()*CL,1.05,r()*6.28);
      if(k>4&&k%9===4&&!su)put('rampa',(r()-.5)*7,z0+30,1,Math.atan(this.slope(z0+30)),{ramp:1});
    }
  }
  instances(z){
    const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3();for(const k in this.inst)this.inst[k].count=0;
    for(const i of this.items){if(i.gone)continue;let t=i.t;if(!this.inst[t]||(this.inst[t+'~']&&(Math.abs(i.z-z-14)>32||Math.abs(i.l)>30||this.R.q<1||this.inst[t].count>=this.inst[t].instanceMatrix.count)))t+='~';const im=this.inst[t]||this.inst[i.t];if(!im||im.count>=im.instanceMatrix.count)continue;e.set(i.tip?i.tip:0,i.ry,0);q.setFromEuler(e);p.set(i.x,i.y,i.z);s.setScalar(i.s);im.setMatrixAt(im.count++,m.compose(p,q,s))}
    for(const k in this.inst)this.inst[k].instanceMatrix.needsUpdate=true;
  }
  update(dt,cam,focus){
    this.sky.position.copy(cam.position);const S=this.sun,t=focus;const sx=52/this.sun.shadow.mapSize.x;const px=Math.round((t.x)/sx)*sx,pz=Math.round((t.z+6)/sx)*sx;S.target.position.set(px,t.y,pz);S.position.copy(S.target.position).addScaledVector(G.uSun.value.y<.2?new T.Vector3(G.uSun.value.x,.2,G.uSun.value.z).normalize():G.uSun.value,80);
    if(this.S.bolt){this.nextBolt-=dt;if(this.nextBolt<0){this.nextBolt=6+Math.random()*12;this.bolt=1;this.boltCb?.()}this.bolt=Math.max(0,this.bolt-dt*2.4);const b=this.bolt*(.5+.5*Math.sin(this.bolt*40));this.su.uBolt.value=b*1.6*this.S.bolt;this.hemi.intensity=.55*this.S.amb+b*3.2*this.S.bolt}else this.su.uBolt.value=0;
  }
  /* ---- materials ---- */
  groundMat(){
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1});this.gu={tA:{value:TEX.dirt},tG:{value:TEX.grass},tM:{value:TEX.mud},tS:{value:TEX.asphalt}};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,this.gu);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aLat;varying vec3 vW;varying vec2 vL;varying vec3 vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vL=aLat;vN=normal;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vL;varying vec3 vN;uniform sampler2D tA,tG,tM,tS;uniform float uTime,uNight,uRain,uWet,uNormK,uRoughK,uNoiseK,uLampS;uniform vec3 uLampC;${NOISE}${ROAD}
vec3 lampPool(vec3 p){if(uLampS<=0.)return vec3(0.);float c=floor(p.z/44.+.5),z=c*44.,s=mod(c,2.)<.5?1.:-1.;vec2 d=vec2(p.x-roadX(z)-s*(uHalf-2.2),p.z-z);float a=exp(-dot(d,d)*.011);float z2=z+(p.z>z?44.:-44.);vec2 e=vec2(p.x-roadX(z2)+s*(uHalf-2.2),p.z-z2);a+=exp(-dot(e,e)*.011);return uLampC*a*uLampS;}
vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.1:3.3)+float(k)*7.7,i=floor(q),f=fract(q)-.5;float h=h21(i),t=fract(uTime*(1.1+h)+h*9.);vec2 c=(vec2(h21(i+3.),h21(i+7.))-.5)*.5;vec2 d=f-c;float l=length(d);float w=sin((l-t*.5)*46.)*smoothstep(.13,.0,abs(l-t*.42))*(1.-t);r+=d/(l+.01)*w;}return r;}
float gR;vec3 gN;`)
      .replace('#include <color_fragment>',`float lat=vL.x,al=abs(lat);vec2 P=vW.xz;float big=fbm2(P*.045),med=vn2(P*.31),fine=vn2(P*2.7);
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
#elif KIND==2
 a1=texture2D(tM,P*.21);a2=texture2D(tA,P*.41);rut=max(exp(-pow((al-1.6)/.6,2.)),exp(-pow((lat-4.4)/.6,2.)));rc=mix(vec3(.155,.093,.05),vec3(.075,.045,.026),a1.z*1.1)*(.62+.6*a2.z);rc=mix(rc,rc*.7,rut);pud=smoothstep(.50,.62,big*.45+med*.35+rut*.24+(1.-a1.z)*.12);
#else
 a1=texture2D(tS,P*.55);a2=texture2D(tS,P*.06);rc=mix(vec3(.050,.050,.053),vec3(.082,.081,.079),a2.z)*(.62+.72*a1.z);
 {float ck=abs(vn2(P*vec2(.9,.35)+vn2(P*2.)*.6)-.5);rc*=mix(.45,1.,smoothstep(.0,.012,ck+.6*smoothstep(.5,.3,big)));float lane=mod(al,4.1);float wear=smoothstep(.22,.5,fine*.6+a1.z*.5);vec3 pt=vec3(.62,.62,.58);float w=.075;
  float ed=smoothstep(w+.02,w,abs(al-8.45)),mid=smoothstep(w+.02,w,abs(al-.16)),ds=smoothstep(w+.02,w,abs(al-4.2))*step(fract(vW.z/9.),.42);rc=mix(rc,pt,max(ed,ds)*wear*.9);rc=mix(rc,vec3(.66,.45,.06),mid*wear*.9);rc*=1.-.22*exp(-pow((mod(al,4.2)-1.2)/.45,2.))-.22*exp(-pow((mod(al,4.2)-3.)/.45,2.));}
 pud=smoothstep(.56,.70,big*.62+med*.42)*uWet;edge=uHalf+1.6+(fine-.5)*.5;
#endif
 float road=1.-smoothstep(edge-.5,edge+.5,al+(g1.z-.5)*1.2);
#if KIND==3
 vec3 off=mix(vec3(.17,.155,.13)*(.5+texture2D(tA,P*.4).z),grass,smoothstep(uHalf+3.,uHalf+5.,al+med*2.));
#else
 vec3 off=mix(soil*(.45+.8*texture2D(tA,P*.25).z),grass,smoothstep(.30,.52,g1.z*.45+med*.55+smoothstep(uHalf,uHalf+5.,al)*.3));
 off=mix(off,vec3(.20,.18,.155)*(.5+g2.z),smoothstep(.80,.62,vN.y));
#endif
 vec4 tx=mix(texture2D(tG,P*.31),a1,road);vec4 ty=mix(g2,a2,road);vec3 bc=mix(off,rc,road);bc=mix(mix(off,rc,road)*.0+mix(vec3(.17,.155,.07),vec3(.23,.17,.11),road),bc,uNoiseK);
 pud*=road*.98+.02;float wet=uWet*(1.-pud);bc*=mix(1.,.58,uWet*.9);bc=mix(bc,bc*.42,pud);
 vec2 nn=(tx.xy*2.-1.)*(1.-far*.7)+(ty.xy*2.-1.)*.55;
#if KIND==2
 nn*=1.35;
#endif
 nn*=1.-pud*.985;nn*=uNormK;if(uRain>.05&&far<.4)nn+=ripple(P)*(.10*pud+.02*wet)*uRain*uNormK;if(pud>.05)nn+=(vec2(vn2(P*3.+uTime*.7),vn2(P*3.+9.-uTime*.6))-.5)*.030*pud;
 gN=normalize(normalize(vN)+vec3(nn.x,0.,nn.y));float ro=mix(tx.w,1.,.15);
#if KIND==3
 ro=mix(.82,.30+.25*a1.z,uWet*road);
#elif KIND==2
 ro=mix(ro,.32+.35*a1.z,road*max(uWet,.55));
#else
 ro=mix(ro,ro*.62,uWet);
#endif
 ro=mix(ro,.035,pud);gR=clamp(mix(.85,ro,uRoughK),.03,1.);
#if KIND==3
 float refl=max(pud,uWet*road*.62);
#else
 float refl=max(pud*.95,uWet*road*.18);
#endif
 diffuseColor.rgb=bc;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*lampPool(vW)*1.3;')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-refl*uRoughK;');
    };return m;
  }
  waterMat(){
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.05});this.wu={tM:{value:TEX.mud},uTrail:{value:Array.from({length:12},()=>new T.Vector4(0,-999,0,0))}};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,this.wu);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aLat;varying vec3 vW;varying vec2 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vL=aLat;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vL;uniform sampler2D tM;uniform float uTime,uRain,uNormK,uRoughK;uniform vec4 uTrail[12];${NOISE}
vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.7:2.9)+float(k)*7.7,i=floor(q),f=fract(q)-.5;float h=h21(i),t=fract(uTime*(1.1+h)+h*9.);vec2 c=(vec2(h21(i+3.),h21(i+7.))-.5)*.5;vec2 d=f-c;float l=length(d);r+=d/(l+.01)*sin((l-t*.5)*46.)*smoothstep(.13,.0,abs(l-t*.42))*(1.-t);}return r;}
vec3 gN;float gF;`)
      .replace('#include <color_fragment>',`float dep=vL.y;if(dep<-.25)discard;vec2 P=vW.xz;float far=smoothstep(20.,120.,length(vViewPosition));vec2 n=(texture2D(tM,P*.11+vec2(uTime*.021,uTime*.05)).xy+texture2D(tM,P*.063-vec2(uTime*.03,-uTime*.018)).xy-1.);n+=(texture2D(tM,P*.33+vec2(-uTime*.05,uTime*.06)).xy*2.-1.)*.35*(1.-far);n*=.13*uNormK*(1.-far*.6);
 float wake=0.;for(int i=0;i<12;i++){vec4 t=uTrail[i];if(t.w<=0.)continue;vec2 d=P-t.xy;float l=length(d),R=.9+(1.-t.w)*4.2;wake+=smoothstep(.75,.0,abs(l-R)/ (.35+(1.-t.w)*.9))*t.w*t.z;n+=d/(l+.1)*sin((l-R)*5.)*exp(-abs(l-R)*1.4)*.10*t.w*t.z*uNormK;}
 if(uRain>.05&&far<.5)n+=ripple(P)*.13*uRain*uNormK;gN=normalize(vec3(n.x,1.,n.y));
 float fo=vn2(P*2.3+uTime*.25)*.5+vn2(P*6.1-uTime*.3)*.5;float foam=smoothstep(.10,.0,dep+(fo-.5)*.12)*.55+smoothstep(.35,.9,wake*(.45+fo));float slick=smoothstep(.62,.75,fbm2(P*.35+vec2(uTime*.05,uTime*.12)));gF=clamp(foam,0.,1.);
 vec3 c=mix(vec3(.115,.085,.052),vec3(.030,.034,.026),smoothstep(0.,1.1,dep));c=mix(c,c*1.5+.01,slick*.35);c=mix(c,vec3(.50,.49,.44)*(.55+.6*fo),gF*.8);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.06,.7,gF)*uRoughK+(1.-uRoughK)*.4;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-(1.-gF)*.96;');
    };m.polygonOffset=true;m.polygonOffsetFactor=-1;return m;
  }
}
