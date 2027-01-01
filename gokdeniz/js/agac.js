// Ağaçlar. Yakında yaprak kümeleriyle örülen modeller, uzakta aynı modellerin dört bakış açısından çekilmiş resimleri (impostor): ağaç başına iki üçgen.
// Yerler uydunun bitki değerinden, park, mezarlık ve orman alanlarından ve haritada tek tek işlenmiş ağaçlardan gelir.
import {dilim} from './dilim.js';
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {veg,shore,cover,hash,rng,clamp,smooth,ground,AIRPORTS} from './map.js';
import {half} from './yer.js';
/* pist, apron ve terminal çevresinde ağaç olmaz */
const STAD=[[-2437,-5369,120],[1423,7482,108],[-2148,1728,112],[-21350,-2162,150],[-3997,2466,102],[-17735,-7530,108]];
/* elle dikilen ağaçlar: [x, z, tür, boy, en, yer yüksekliği] */
export const DIKILI=[];
export const pist=(x,z)=>{for(const s of STAD)if(Math.abs(x-s[0])<s[2]&&Math.abs(z-s[1])<s[2]&&Math.hypot(x-s[0],z-s[1])<s[2])return 1;for(const a of AIRPORTS){if(Math.abs(x-a.x)>6500||Math.abs(z-a.z)>6500)continue;const ic=(q,l,w)=>{const c=Math.cos(q.a),s=Math.sin(q.a),dx=x-q.x,dz=z-q.z;return Math.abs(dx*c+dz*s)<l&&Math.abs(-dx*s+dz*c)<w||Math.abs(-dx*s-dz*c)<l&&Math.abs(dx*c-dz*s)<w};if(a.id!=='istanbul'&&ic(a,a.l,a.w))return 1;for(const r of a.runs)if(ic(r,r.l+260,r.w+170))return 1}return 0};
const TC=256,KC=1024,KG=60,COL=8,ROW=4;
/* ---- yaprak dokusu: geniş yaprak, küçük yaprak, çam iğnesi, servi pulu ---- */
function leafTex(){const S=256,W=S*4,cv=[0,1].map(()=>{const c=document.createElement('canvas');c.width=W;c.height=S;return c}),[L,A]=cv.map(c=>c.getContext('2d',{willReadFrequently:true})),R=rng(77);L.fillStyle='#777';L.fillRect(0,0,W,S);A.fillStyle='#000';A.fillRect(0,0,W,S);
  const both=(f,l)=>{for(const[c,s]of[[L,`rgb(${l},${l},${l})`],[A,'#fff']]){c.save();c.fillStyle=c.strokeStyle=s;f(c);c.restore()}},clip=i=>{for(const c of[L,A]){c.save();c.beginPath();c.rect(i*S,0,S,S);c.clip()}},un=()=>{L.restore();A.restore()};
  for(let i=0;i<2;i++){clip(i);const n=i?150:84,a=i?11:19,b=i?5.5:9.5;for(let k=0;k<n;k++){const r=Math.sqrt(R())*S*.40,t=R()*6.28,x=(i+.5)*S+Math.cos(t)*r,y=S/2+Math.sin(t)*r,q=R()*6.28,l=70+k/n*110+R()*70|0,s=.75+R()*.5;both(c=>{c.translate(x,y);c.rotate(q);c.beginPath();c.ellipse(0,0,a*s,b*s,0,0,7);c.fill()},l);L.save();L.translate(x,y);L.rotate(q);L.strokeStyle='rgba(0,0,0,.28)';L.lineWidth=1.2;L.beginPath();L.moveTo(-a*s,0);L.lineTo(a*s,0);L.stroke();L.restore()}un()}
  clip(2);for(let k=0;k<30;k++){const r=Math.sqrt(R())*S*.34,t=R()*6.28,x=2.5*S+Math.cos(t)*r,y=S/2+Math.sin(t)*r,l=80+k*4+R()*50|0;both(c=>{c.lineWidth=2.6;c.lineCap='round';for(let j=0;j<26;j++){const a=j/26*6.28+R()*.2,q=17+R()*17;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);c.stroke()}},l)}un();
  clip(3);for(let k=0;k<230;k++){const r=Math.sqrt(R())*S*.40,t=R()*6.28,x=3.5*S+Math.cos(t)*r,y=S/2+Math.sin(t)*r,l=70+R()*130|0;both(c=>{c.translate(x,y);c.rotate((R()-.5)*1.1);c.beginPath();c.ellipse(0,0,4,13,0,0,7);c.fill()},l)}un();
  const l=L.getImageData(0,0,W,S).data,a=A.getImageData(0,0,W,S).data,o=new Uint8Array(W*S*4);for(let i=0;i<o.length;i+=4){o[i]=o[i+1]=o[i+2]=l[i];o[i+3]=a[i]}
  const t=new T.DataTexture(o,W,S,T.RGBAFormat,T.UnsignedByteType);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
/* ---- ağaç modelleri: boy 1, tepe tacı loblardan, kartlar taç yüzeyine dizilir ---- */
function model(kind,seed,cards,big=1){const R=rng(seed),P=[],N=[],F=[],id=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
  const card=(c,nr,s,tile,lum)=>{n.copy(nr).normalize();v.set(R()-.5,R()-.5,R()-.5).multiplyScalar(1.5).add(n).normalize();a.set(R()-.5,R()-.5,R()-.5).cross(v).normalize();b.crossVectors(v,a);const i=P.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(c.x+(a.x*x+b.x*y)*s,c.y+(a.y*x+b.y*y)*s,c.z+(a.z*x+b.z*y)*s);N.push(n.x,n.y,n.z);F.push((tile+.5+x*.47)/4,.5+y*.47,lum,0)}id.push(i,i+1,i+2,i,i+2,i+3)};
  const limb=(p,q,r0,r1,k=5)=>{const d=q.clone().sub(p).normalize(),u=new T.Vector3(d.y,-d.x,.1).cross(d).normalize(),w=new T.Vector3().crossVectors(d,u),i=P.length/3;for(const[o,r]of[[p,r0],[q,r1]])for(let j=0;j<k;j++){const t=j/k*6.2832,x=u.x*Math.cos(t)+w.x*Math.sin(t),y=u.y*Math.cos(t)+w.y*Math.sin(t),z=u.z*Math.cos(t)+w.z*Math.sin(t);P.push(o.x+x*r,o.y+y*r,o.z+z*r);N.push(x,y,z);F.push(0,0,.5,1)}for(let j=0;j<k;j++){const m=(j+1)%k;id.push(i+j,i+m,i+k+j,i+m,i+k+m,i+k+j)}};
  const V=(x,y,z)=>new T.Vector3(x,y,z),lobes=[];
  if(kind<2){const h0=kind?.24:.30;limb(V(0,0,0),V(.01,h0,0),.030,.022,6);const m=kind?10:12;lobes.push([V(.02,.66,0),V(.19,.24,.19)]);for(let i=0;i<m;i++){const t=i*2.4+R()*.5,y=.38+i/m*.46+R()*.05,r=(.27-.20*Math.pow(Math.max(0,(y-.42)/.46),1.6))*(.75+R()*.45),e=.085+R()*.075;lobes.push([V(Math.cos(t)*r,y,Math.sin(t)*r),V(e*1.1,e*.92,e*1.1)]);limb(V(0,h0-.02,0),V(Math.cos(t)*r*.8,y-.04,Math.sin(t)*r*.8),.014,.005,4)}}
  else if(kind===2){limb(V(0,0,0),V(.02,.66,.01),.026,.017,6);lobes.push([V(0,.80,0),V(.30,.115,.30)]);for(let i=0;i<6;i++){const t=i/6*6.28+R()*.4,r=.21+R()*.07;lobes.push([V(Math.cos(t)*r,.76+R()*.05,Math.sin(t)*r),V(.155,.085,.155)]);limb(V(.015,.58,0),V(Math.cos(t)*r*.9,.74,Math.sin(t)*r*.9),.011,.004,4)}}
  else if(kind===3){limb(V(0,0,0),V(.01,.92,0),.024,.006,6);for(let i=0;i<9;i++){const y=.30+i*.072,w=.23*(1-(y-.24)*1.05)+.02;for(let j=0;j<3;j++){const t=(j/3+i*.21)*6.28+R()*.6;lobes.push([V(Math.cos(t)*w*.62,y+R()*.03,Math.sin(t)*w*.62),V(w*.62,.062,w*.62)])}}}
  else{limb(V(0,0,0),V(0,.12,0),.018,.014,5);for(let i=0;i<9;i++){const y=.12+i*.098,w=.082*Math.sin(Math.min(1,(y+.12)*1.9)*1.45)*Math.pow(Math.max(.04,1.06-y),.42);lobes.push([V((R()-.5)*.012,y,(R()-.5)*.012),V(w,.085,w)])}}
  const wt=lobes.map(l=>l[1].x*l[1].x),sum=wt.reduce((x,y)=>x+y),tile=[0,1,2,2,3][kind],sz=[.082,.074,.058,.052,.036][kind],lo=[.36,.32,.70,.24,.06][kind];let made=0;
  for(let g=0;g<cards*6&&made<cards;g++){let r=R()*sum,i=0;while((r-=wt[i])>0&&i<lobes.length-1)i++;const[c,e]=lobes[i],t=R()*6.28,y=R()*2-1,q=Math.sqrt(1-y*y),d=V(Math.cos(t)*q,y,Math.sin(t)*q),k=.72+R()*.30,p=V(c.x+d.x*e.x*k,c.y+d.y*e.y*k,c.z+d.z*e.z*k);
    let dep=9;for(let j=0;j<lobes.length;j++)if(j!==i){const[c2,e2]=lobes[j];dep=Math.min(dep,Math.hypot((p.x-c2.x)/e2.x,(p.y-c2.y)/e2.y,(p.z-c2.z)/e2.z))}if(dep<.72)continue;made++;
    const up=clamp((p.y-lo)/(1-lo)),nr=V(d.x/e.x,d.y/e.y+(kind===2?5:1.4),d.z/e.z).normalize().multiplyScalar(.75).add(V(p.x,(p.y-lo)*.7,p.z).normalize().multiplyScalar(.45));card(p,nr,sz*big*(.8+R()*.5),tile,clamp(.16+.44*up+.36*(d.y*.5+.5)*Math.min(1,dep))*(.80+R()*.30))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('lf',new T.Float32BufferAttribute(F,4));g.setIndex(id);return g}
/* sütun: tür ve çeşit → atlas sütunu; yakın model sırası aynı */
const KIND=[0,1,2,3,4,0,1,3],SEED=[11,23,5,8,3,41,57,19];
/* türe göre yaprak rengi, uydu rengiyle ve mevsimle karışır */
const LEAF=`uniform vec4 uMev;
vec3 leafC(float col,float s,float hue,vec3 sat3,out float bare){bare=0.;bool pine=col>1.5&&col<4.5||col>6.5;
  vec3 g=pine?(col>3.5&&col<4.5?mix(vec3(.012,.022,.011),vec3(.019,.030,.014),s):mix(vec3(.020,.034,.014),vec3(.034,.047,.018),s)):mix(vec3(.026,.043,.012),vec3(.054,.066,.019),s);
  if(!pine){g=mix(g,vec3(.066,.086,.020),uMev.x*.45*hue);vec3 au=mix(vec3(.16,.105,.015),vec3(.15,.042,.010),fract(s*7.3));g=mix(g,au,uMev.y*smoothstep(.05,.75,hue+uMev.y*.3));bare=uMev.z;g=mix(g,vec3(.060,.048,.034),uMev.z*.85);if(s>.94&&hue>.5)g=mix(g,vec3(.150,.042,.092),uMev.w);}
  return mix(g,sat3*vec3(.92,1.02,.72),.30);}`;
export class Trees{
  constructor(g,yer){this.g=g;this.yer=yer;this.cells=new Map();this.k=1;this.n=0;this.drawn=0;this.todo=null;const leaf=this.leaf=leafTex();this.near=KIND.map((k,i)=>i<5?model(k,SEED[i],[400,410,300,340,210][k],1.04):null);this.atlas(256);
    this.u={uAtl:{value:this.at.texture},uLeaf:{value:leaf},uFar:{value:1500},uNear:{value:120},uKR:{value:5000},uMev:{value:new T.Vector4(0,0,0,0)}};
    const qd=this.qd=new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3),qi=this.qi=new T.BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1);
    const VS=`uniform float uNear,uFar,uKR;
#ifdef KORU
in vec4 iA;
#else
in vec4 iA,iB;
#endif
out vec2 vK;out vec3 vP;flat out vec4 vI;flat out vec3 vR,vU3,vD,vS;flat out vec3 vL;
void main(){
#ifdef KORU
  vec3 o=vec3(modelMatrix[3].x+iA.x/32.,iA.y/64.-120.,modelMatrix[3].z+iA.z/32.);float h=mod(iA.w,256.)/8.,q=floor(iA.w/256.),sd=fract(iA.x*.137+iA.z*.071),wd=1.18,hue=fract(sd*7.7)*(sd>.93?.5:1.),col=q;
  float d0=distance(o,uCam),k=smoothstep(uFar*.80,uFar*.96,d0+sd*uFar*.12)*smoothstep(uKR,uKR*.88,d0)*modelMatrix[1][1];
#else
  vec3 o=modelMatrix[3].xyz+iA.xyz;float h=iA.w,col=floor(iB.x*255.+.5),sd=iB.y,wd=iB.z*2.,hue=iB.w;float d0=distance(o,uCam),k=smoothstep(uFar,uFar*.84,d0+sd*uFar*.12);
#endif
  h*=k;vec3 c=o+vec3(0,h*.5,0);
#ifdef GOLGE
  vec3 D=uSun;
#else
  vec3 D=normalize(uCam-c);
#endif
  vec3 R=normalize(vec3(D.z,0.,-D.x)+vec3(1e-5,0,0)),Y=cross(D,R);float el=clamp((asin(clamp(D.y,-1.,1.))*57.3-4.)/26.,0.,2.999);float sx=abs(col-4.)<.5?.30:1.;vec2 l=position.xy*vec2(sx,1.);
  vec3 P=c+(R*l.x*wd+Y*l.y)*h*1.25;vK=l+.5;vP=P;vR=R;vU3=Y;vD=D;vI=vec4(col,floor(el),fract(el),sd);float ds=distance(c,uCam);vL=vec3(clamp(log2(256.*ds*1.155/max(uRes.y*h*1.25,.01))-1.25,0.,4.),hue,smoothstep(uNear*.80,uNear,ds));vS=satl(o.xz,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
#ifndef GOLGE
  vec4 z=projectionMatrix*viewMatrix*vec4(P+D*h*.32,1.);gl_Position.z=z.z/z.w*gl_Position.w;
#endif
  #ifdef GOLGE
  vL.z=1.;
#endif
  if(k<=.01||vL.z<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
    const FS=`uniform sampler2D uAtl;in vec2 vK;in vec3 vP;flat in vec4 vI;flat in vec3 vR,vU3,vD,vS;flat in vec3 vL;
vec4 at(float r,float l){return textureLod(uAtl,(vec2(vI.x,r)+clamp(vK,.012,.988))/vec2(8.,4.),l);}
`;
    this.mi=(koru)=>mat(VS,FS+LEAF+`void main(){vec4 s=mix(at(vI.y,vL.x),at(vI.y+1.,vL.x),vI.z);s.a-=(texture(uNoise,(vP.xz+vP.y*vec2(.6,-.8))*.23).g-.42)*.75*smoothstep(1.,.55,s.a);float bare;vec3 g=leafC(vI.x,vI.w,vL.y,vS,bare);if(s.a<mix(.42,.80,bare)||vL.z<ign(gl_FragCoord.xy))discard;s.rgb/=s.a;vec2 n=s.rg*2.-1.;vec3 N=normalize(vR*n.x+vU3*n.y+vD*sqrt(sat(1.-dot(n,n))));vec3 P=vP,V=uCam-P;float ds=length(V);V/=ds;
  /* yaprak kümesi: resmin çözünürlüğünden ince benek */float yn=texture(uNoise,(P.xz+P.y*vec2(.7,-.6))*.31).r,yn2=texture(uNoise,(P.zy+P.x*.4)*.11).a;vec3 a=g*(.26+1.75*pow(s.b,1.7))*(.62+.80*yn)*(.80+.40*yn2);a=mix(a,a*vec3(1.22,1.02,.70),smoothstep(.45,.8,yn2)*.6);N=normalize(N+vec3(yn-.5,yn2-.5,.5-yn)*.55);float sh=shadow(P+uSun*4.,N)*cloudSh(P);float tr=pow(sat(dot(-V,uSun)),3.)*.42+.05;vec3 c=lit(P,N,V,a,.92,0.,mix(.35,1.,s.b),sh)+a*vec3(1.05,1.02,.45)*uSunC*tr*sh*(.4+s.b);O=vec4(air(c,P),1.);}`,{map:1,u:this.u,def:koru?{KORU:1}:{},side:T.DoubleSide});
    this.m=this.mi(0);this.mk=this.mi(1);this.ms=mat(VS,FS+`void main(){if(mix(at(vI.y,1.),at(vI.y+1.,1.),vI.z).a<.5)discard;O=vec4(1);}`,{map:1,u:this.u,def:{GOLGE:1},colorWrite:false,side:T.DoubleSide});
    /* yakın ağaçlar */
    const VN=`uniform float uNear;in vec4 lf,iA,iB;out vec3 vP,vN;out vec4 vF;flat out vec4 vI;flat out vec3 vS;void main(){float t=iB.y*6.2832*3.,c=cos(t),s=sin(t),h=iA.w;vec3 p=position*vec3(iB.z*2.,1.,iB.z*2.);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)*h;float w=position.y*position.y;p.x+=sin(uTime*1.3+iA.x*.07+iA.z*.05+position.y*2.)*w*.30*(1.+uCloud.w)+sin(uTime*4.1+position.x*31.+iA.x)*.05*(1.-lf.w);p.z+=cos(uTime*1.7+iA.z*.09)*w*.2;if(uRz.w>.01){/* alçak uçağın rüzgârı ağacı yatırır */vec3 rv=iA.xyz+vec3(0.,h*.6,0.)-uRz.xyz;float rk=uRz.w*exp(-length(rv)/34.)*w;p.xz+=normalize(rv.xz+.01)*rk*h*(.20+.10*sin(uTime*13.+iA.x+p.y))+vec2(sin(uTime*23.+position.x*40.),cos(uTime*21.+position.z*40.))*rk*.22*(1.-lf.w);p.y-=rk*h*.05;}
  vP=iA.xyz+p;vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);vF=lf;vI=vec4(iB.x*255.,iB.y,iB.w,smoothstep(uNear*1.02,uNear*.82,distance(iA.xyz+vec3(0,h*.5,0),uCam)));vS=satl(iA.xz,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(vI.w<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
    this.mn=mat(VN,`uniform sampler2D uLeaf;in vec3 vP,vN;in vec4 vF;flat in vec4 vI;flat in vec3 vS;`+LEAF+`void main(){float bare;vec3 g=leafC(floor(vI.x+.5),vI.y,vI.z,vS,bare);if(vI.w<1.&&vI.w<=1.-ign(gl_FragCoord.xy))discard;vec4 t=texture(uLeaf,vF.xy);bool wood=vF.w>.5;if(!wood&&(t.a<.42||bare>.02&&fract(vF.z*91.7)<bare*.72))discard;vec3 P=vP,V=uCam-P,N=normalize(vN);float ds=length(V);V/=ds;vec3 a=wood?vec3(.085,.066,.048)*(.7+.5*texture(uNoise,P.xy*.9).r):g*(.30+2.05*pow(vF.z*(.30+1.05*t.r),1.7));
  float sh=shadow(P+uSun*(wood?.2:1.2),N)*cloudSh(P),tr=wood?0.:pow(sat(dot(-V,uSun)),3.)*.45+.05;vec3 c=lit(P,N,V,a,.72,0.,wood?.7:mix(.42,1.,vF.z),sh)+a*vec3(1.05,1.02,.45)*uSunC*tr*sh*(.4+vF.z);O=vec4(air(c,P),1.);}`,{map:1,u:this.u,side:T.DoubleSide});
    this.nmax=420;this.ns=[];for(let k=0;k<5;k++){const s=this.near[k],ig=new T.InstancedBufferGeometry();ig.index=s.index;for(const a in s.attributes)ig.setAttribute(a,s.attributes[a]);const A=new T.InstancedBufferAttribute(new Float32Array(this.nmax*4),4).setUsage(T.DynamicDrawUsage),B=new T.InstancedBufferAttribute(new Uint8Array(this.nmax*4),4,true).setUsage(T.DynamicDrawUsage);ig.setAttribute('iA',A);ig.setAttribute('iB',B);ig.instanceCount=0;const m=new T.Mesh(ig,this.mn);m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;g.solid.add(m);this.ns.push({ig,A,B,m})}
    this.sph=new T.Sphere();this.fru=new T.Frustum();this.pm=new T.Matrix4()}
  /* modellerin dört bakış açısından resmi: RG yön, B parlaklık, A örtü */
  atlas(S){const R=this.g.R,t=this.at=new T.WebGLRenderTarget(COL*S,ROW*S,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}),s=new T.Scene();s.matrixWorldAutoUpdate=false;
    const m=mat(`in vec4 lf;out vec3 vN;out vec4 vF;void main(){float c=cos(modelMatrix[2][2]),s=sin(modelMatrix[2][2]);vec3 p=position-vec3(0,.5,0);vec3 q=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);vN=vec3(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c);vF=lf;gl_Position=vec4((modelMatrix[0][0]+.5+q.x*.8)/8.*2.-1.,(modelMatrix[1][1]+.5+q.y*.8)/4.*2.-1.,-q.z*.7,1.);}`,
      `uniform sampler2D uLeaf;in vec3 vN;in vec4 vF;void main(){vec4 t=texture(uLeaf,vF.xy);if(vF.w<.5&&t.a<.45)discard;vec3 N=normalize(vN);O=vec4(N.xy*.5+.5,vF.w>.5?.20:sat(vF.z*(.22+1.12*t.r)),1.);}`,{u:{uLeaf:{value:this.leaf}},side:T.DoubleSide});
    const geo=[];for(let c=0;c<COL;c++){const g=geo[c]=model(KIND[c],SEED[c],[560,600,460,500,300][KIND[c]]);for(let r=0;r<ROW;r++){const q=new T.Mesh(g,m);q.frustumCulled=false;q.matrixAutoUpdate=false;const e=q.matrixWorld.identity().elements;e[0]=c;e[5]=r;e[10]=(4+r*26)/57.2958;s.add(q)}}
    R.setRenderTarget(t);R.setClearColor(0,0);R.clear(true,true,false);R.render(s,new T.Camera());R.setRenderTarget(null);for(const g of geo)g.dispose()}
  /* mevsim: x ilkbahar tazeliği, y sonbahar, z kış, w erguvan */
  season(d){const b=(a,b,c,e)=>smooth(a,b,d)*(1-smooth(c,e,d));this.u.uMev.value.set(b(85,110,135,170),b(275,305,325,345),d>330?smooth(330,350,d):1-smooth(66,96,d),b(98,108,132,148))}
  /* karenin içinden geçen yol parçaları: ağaç yola dikilmez */
  yollar(x0,z0){const O=[];for(const k of new Set([this.yer.at(x0+1,z0+1),this.yer.at(x0+TC-1,z0+1),this.yer.at(x0+1,z0+TC-1),this.yer.at(x0+TC-1,z0+TC-1)])){const t=this.yer.get(k);if(!t)continue;if(!t.yb)dilim(this.hazir(t),1);
      const X=x0-t.x-12,Z=z0-t.z-12,S=TC+24;t.roads.forEach((r,i)=>{const b=t.yb,k=r.c&15;if(k>7||r.c&32||b[i*4]>X+S||b[i*4+1]<X||b[i*4+2]>Z+S||b[i*4+3]<Z)return;const w=half(r.c)+(k===7?-.6:.45),p=r.p;for(let q=0;q+3<p.length;q+=2){if(Math.min(p[q],p[q+2])>X+S||Math.max(p[q],p[q+2])<X||Math.min(p[q+1],p[q+3])>Z+S||Math.max(p[q+1],p[q+3])<Z)continue;O.push(p[q]+t.x,p[q+1]+t.z,p[q+2]-p[q],p[q+3]-p[q+1],w*w)}})}return O}
  cell(i,j){const x0=i*TC,z0=j*TC,YL=this.yollar(x0,z0),A=[],B=[],R=rng(i*7919+j*104729),yr=this.yer,sk=this.skip;let tmp=0,y0=0;
    /* Boğaz yamaçları: fıstık çamı ve erguvan */
    const cx=x0+128,cz=z0+128,sd=shore(cx,cz),bog=cx>-3500&&cx<9000&&cz>-15000&&cz<4500&&sd>-900,pb=hash(Math.floor(x0/420),Math.floor(z0/420),4)<(cz>15000||cx>14000&&cz>9000?.8:.20);
    const push=(x,z,c,h,w)=>{if(pist(x,z))return;for(let q=0;q<YL.length;q+=5){const X=x-YL[q],Z=z-YL[q+1],a=YL[q+2],b=YL[q+3],t=clamp((X*a+Z*b)/(a*a+b*b||1)),u=X-a*t,v=Z-b*t;if(u*u+v*v<YL[q+4])return}if(sk&&Math.hypot(x-sk[0],z-sk[1])<sk[2])return;const y=ground(x,z)-.25;y0+=y;A.push(x-x0,y,z-z0,h);const q=R(),e=R();B.push(c,q*255,clamp(w*127.5,0,255),(q>.93&&!bog?e*.5:e)*255)},pick=(t,r)=>t===0?(r<.5?0:5):t===1?(r<.5?1:6):t===3?(r<.5?3:7):t;
    for(const[a,b]of[[1,1],[TC-1,1],[1,TC-1],[TC-1,TC-1]])if(!yr.ok(yr.at(x0+a,z0+b)))tmp=1;
    for(let n=0;n<560;n++){const x=x0+R()*TC,z=z0+R()*TC,t=R(),r=R(),q=R(),v=veg(x,z);if(v<.02&&t>.10)continue;const oc=yr.occAt(x,z);if(oc&3)continue;const a=oc>>2;if(a===3||a===5||a===10||a===11||a===13||a===15)continue;if(shore(x,z)>-5)continue;const cv=cover(x,z);
      const p=a===4?.62:a===1?Math.max(.36,v):a===6?.12:a===2?Math.max(.10,smooth(.10,.8,v)*.6):Math.max(smooth(.14,.78,v)*(cv>.06?.62:1),smooth(.03,.16,cv)*(.055+.62*v));if(t>p)continue;if(a===4){r<.72?push(x,z,4,9+q*8,1):push(x,z,pick(q<.5?0:1,r*3%1),7+q*5,1);continue}
      if(cv>.07||v>.62){const c=r<(pb?.62:.07)?3:r<(pb?.7:bog?.24:.10)?2:r<.72?0:1;push(x,z,pick(c,q),c===2?11+q*6:9+q*8,c>1?1:1.05+q*.3);continue}
      const c=r<(pb?.55:.08)?3:r<(bog?.22:.12)?2:r<.55?0:1;push(x,z,pick(c,q),6.5+q*7.5,.85+q*.35)}
    for(const k of new Set([yr.at(x0+1,z0+1),yr.at(x0+TC-1,z0+1),yr.at(x0+1,z0+TC-1),yr.at(x0+TC-1,z0+TC-1)])){const t=yr.get(k);if(!t)continue;if(!t.tr)dilim(this.hazir(t),1);const l=t.tr.get(i*1e4+j);if(l)for(let n=0;n<l.length;n+=2)push(l[n],l[n+1],pick(R()*2|0,R()),6+R()*6,.9+R()*.3)}
    for(const[x,z,c,h,w,y]of DIKILI)if(x>=x0&&x<x0+TC&&z>=z0&&z<z0+TC){const Y=(y??ground(x,z))-.25;y0+=Y;A.push(x-x0,Y,z-z0,h);B.push(c,(x*37&255),clamp(w*127.5,0,255),40)}
    const n=A.length/4,o={i,j,x:x0,z:z0,n,tmp,y:n?y0/n:0};if(!n)return o;o.A=new Float32Array(A);o.B=new Uint8Array(B);const g=new T.InstancedBufferGeometry();g.setAttribute('position',this.qd);g.setIndex(this.qi);g.setAttribute('iA',new T.InstancedBufferAttribute(o.A,4));g.setAttribute('iB',new T.InstancedBufferAttribute(o.B,4,true));g.instanceCount=n;
    o.m=new T.Mesh(g,this.m);o.s=new T.Mesh(g,this.ms);for(const q of[o.m,o.s]){q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorld.identity();q.matrixWorld.elements[12]=x0;q.matrixWorld.elements[14]=z0;q.visible=false}o.s.layers.enable(1);o.s.layers.enable(3);o.s.layers.enable(2);this.g.solid.add(o.m);this.g.shA.add(o.s);return o}
  /* sokak ağaçları: uydunun yeşil gördüğü caddelerde iki yanda, 9-13 m arayla */
  *sokak(t,tr){const oc=this.yer.occ(t);let i0=0;for(const{c,p}of t.roads){const k=c&15;i0++;if(!(i0&31))yield;if(k<2||k>5||c&32)continue;const n=p.length/2,o=half(c)+1.9,q=.55+hash(i0,t.k,9)*.75,st=8.5+hash(i0,t.k,8)*4.5;let r=3;for(let i=0;i<n-1;i++){const x0=p[i*2],z0=p[i*2+1],dx=p[i*2+2]-x0,dz=p[i*2+3]-z0,l=Math.hypot(dx,dz);if(l<.5)continue;for(;r<l;r+=st){const x=x0+dx*r/l,z=z0+dz*r/l;if(x<2||z<2||x>4093||z>4093)continue;const v=veg(t.x+x,t.z+z);if(v<.05)continue;const pr=smooth(.03,.34,v)*q*(k<5?1:.62);
          for(const s of[-1,1]){if(hash(x*7+s*3|0,z*7|0,6)>pr)continue;const X=x-dz/l*o*s,Z=z+dx/l*o*s;if(X<0||Z<0||X>=4096||Z>=4096||oc[(Z/4|0)*1024+(X/4|0)]&1)continue;const e=Math.floor((t.x+X)/TC)*1e4+Math.floor((t.z+Z)/TC);let L=tr.get(e);if(!L)tr.set(e,L=[]);L.push(t.x+X,t.z+Z)}}r-=l}}}
  /* mahallenin ağaç hazırlığı: doluluk ızgarası, yol kutuları, sokak ağaçları; dilim dilim */
  *hazir(t){if(!t.occ){const j=t.oj||=this.yer.occK(t);while(!t.occ&&!j.next().done)yield}
    if(!t.yb){const y=new Float32Array(t.roads.length*4);let i=0;for(const{p}of t.roads){if(!(i&255))yield;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<p.length;q+=2){a=Math.min(a,p[q]);b=Math.max(b,p[q]);c=Math.min(c,p[q+1]);d=Math.max(d,p[q+1])}y.set([a,b,c,d],i++*4)}t.yb=y}
    if(!t.tr){const m=new Map();for(const q of t.pts)if(q[0]===4){const x=t.x+q[1],z=t.z+q[2],e=Math.floor(x/TC)*1e4+Math.floor(z/TC);let l=m.get(e);if(!l)m.set(e,l=[]);l.push(x,z)}yield*this.sokak(t,m);t.tr=m}}
  /* gövdeye çarpma: r yarıçaplı cisim bir ağaç gövdesine değiyor mu */
  hit(x,y,z,r){for(let j=Math.floor((z-1)/TC);j<=Math.floor((z+1)/TC);j++)for(let i=Math.floor((x-1)/TC);i<=Math.floor((x+1)/TC);i++){const c=this.cells.get(i*1e4+j);if(!c?.n)continue;const A=c.A,X=x-c.x,Z=z-c.z;for(let q=0;q<A.length;q+=4){const dx=A[q]-X;if(dx>1||dx<-1)continue;const dz=A[q+2]-Z,h=A[q+3],e=r+.12+h*.012;if(dx*dx+dz*dz<e*e&&y>A[q+1]-1&&y<A[q+1]+h*.45)return 1}}return 0}
  /* karenin değdiği mahalleler hazır mı; değilse bütçe kadar ilerletir */
  hzr(x,z){for(const a of[1,TC-1])for(const b of[1,TC-1]){const t=this.yer.get(this.yer.at(x+a,z+b));if(!t||t.tr&&t.yb)continue;if(!dilim(t.hj||=this.hazir(t)))return 0;t.hj=null}return 1}
  drop(k){const c=this.cells.get(k);if(c?.m){this.g.solid.remove(c.m);this.g.shA.remove(c.s);c.m.geometry.dispose()}this.cells.delete(k)}
  tick(C,cam,all){const R=this.u.uFar.value=700+1000*this.k,N=this.u.uNear.value=this.k<.4?0.01:60+80*this.k,ci=Math.floor(C.x/TC),cj=Math.floor(C.z/TC),key=ci*1e4+cj,n=Math.ceil(R/TC)+1;
    if(key!==this.key||this.rv!==this.yer.rev||R!==this.R0||all){if(this.rv!==this.yer.rev)for(const[k,c]of[...this.cells])if(c.tmp)this.drop(k);this.key=key;this.rv=this.yer.rev;this.R0=R;this.todo=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const d=Math.hypot(i,j)*TC;if(d<R+TC&&!this.cells.has((ci+i)*1e4+cj+j))this.todo.push([d,ci+i,cj+j])}this.todo.sort((a,b)=>b[0]-a[0]);for(const[k,c]of[...this.cells])if(Math.hypot(c.i-ci,c.j-cj)*TC>R+TC*3)this.drop(k);this.nk=0}
    if(this.todo?.length){const t=performance.now();while(this.todo.length&&(all||performance.now()-t<2.2)){const[,i,j]=this.todo[this.todo.length-1];if(!all&&!this.hzr(i*TC,j*TC))break;this.todo.pop();this.cells.set(i*1e4+j,this.cell(i,j));this.nk=0}}
    this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fru.setFromProjectionMatrix(this.pm);let dr=0;this.n=0;for(const c of this.cells.values()){this.n+=c.n;if(!c.m)continue;const d=Math.hypot(c.x+128-C.x,c.z+128-C.z);this.sph.center.set(c.x+128,c.y+6,c.z+128);this.sph.radius=205;c.m.visible=d<R+190&&this.fru.intersectsSphere(this.sph);if(c.m.visible)dr+=c.n}this.drawn=dr;
    /* yakın modeller: kamera 12 m kaydıkça yeniden seçilir */
    if(N<1){for(const s of this.ns)s.m.visible=false;return}if(this.nk&&Math.hypot(C.x-this.nx,C.y-this.ny,C.z-this.nz)<12)return;this.nk=1;this.nx=C.x;this.ny=C.y;this.nz=C.z;const cnt=[0,0,0,0,0],r=N+16;
    for(let j=Math.floor((C.z-r)/TC);j<=Math.floor((C.z+r)/TC);j++)for(let i=Math.floor((C.x-r)/TC);i<=Math.floor((C.x+r)/TC);i++){const c=this.cells.get(i*1e4+j);if(!c?.n)continue;for(let q=0;q<c.n*4;q+=4){const x=c.x+c.A[q],y=c.A[q+1],z=c.z+c.A[q+2];if((x-C.x)**2+(y+5-C.y)**2+(z-C.z)**2>r*r)continue;const l=c.B[q],k=KIND[l],s=this.ns[k];if(cnt[k]>=this.nmax)continue;const e=cnt[k]++*4;s.A.array[e]=x;s.A.array[e+1]=y;s.A.array[e+2]=z;s.A.array[e+3]=c.A[q+3];for(let b=0;b<4;b++)s.B.array[e+b]=c.B[q+b]}}
    this.ns.forEach((s,k)=>{s.ig.instanceCount=cnt[k];s.m.visible=cnt[k]>0;for(const a of[s.A,s.B]){a.clearUpdateRanges();a.addUpdateRange(0,cnt[k]*4);a.needsUpdate=true}});this.nn=cnt}
  shadowSet(i,f,r){for(const c of this.cells.values())if(c.s)c.s.visible=Math.hypot(c.x+128-f.x,c.z+128-f.z)<(i?Math.min(r,this.R0):r*1.3)+190}
}
/* ---- uzak orman: tek ağaçların bittiği yerden ufka kadar aynı resimlerle sürer ---- */
export class Koru{
  constructor(g,yer,trees){this.g=g;this.yer=yer;this.tr=trees;this.live=new Map();this.R=5000;this.u=trees.u;this.sph=new T.Sphere();this.fru=new T.Frustum();this.pm=new T.Matrix4()}
  *make(ci,cj){const x0=ci*KC-28000,z0=cj*KC-28000,R=rng(ci*7919+cj*7717),t=this.yer.get(this.yer.at(x0+1,z0+1)),L=[],st=KC/KG;if(!t)return{x:x0,z:z0,n:0,ci,cj};if(!t.occ){const oj=t.oj||=this.yer.occK(t);while(!t.occ&&!oj.next().done)yield}const oc=this.yer.occ(t);
    for(let j=0;j<KG;j++){yield;for(let i=0;i<KG;i++){const x=x0+(i+.1+R()*.8)*st,z=z0+(j+.1+R()*.8)*st,r=R(),e=R(),v=veg(x,z),cv=cover(x,z);if(v<.28&&(cv<.05||r>.32))continue;if(pist(x,z))continue;const q=oc[((z-t.z)/4|0)*1024+((x-t.x)/4|0)];if(q&3)continue;const a=q>>2;if(a===3||a===5||a===10||a===11||a===13||a===14||a===15)continue;const p=a===4?.55:cv>.07?smooth(.28,.58,v):a===1?smooth(.25,.6,v)*.9:Math.max(smooth(.40,.9,v)*.7,smooth(.03,.16,cv)*(.045+.55*v));if(r>p||shore(x,z)>-9)continue;
      const pb=hash(Math.floor(x/420),Math.floor(z/420),4)<(z>15000||x>14000&&z>9000?.8:.20),c=a===4&&e<.7?4:e<(pb?.62:.08)?(e*50|0)%2?3:7:[0,1,5,6][(e*97|0)%4];L.push(x-x0,ground(x,z)-1,z-z0,(Math.min(255,(c===4?13:cv>.07?14+R()*6:9+R()*5)*8)|0)+c*256)}}
    yield;const n=L.length/4,o={x:x0,z:z0,n,ci,cj};if(!n)return o;const ix=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=R()*(i+1)|0,k=ix[i];ix[i]=ix[j];ix[j]=k}const A=new Uint16Array(n*4);ix.forEach((k,i)=>{A[i*4]=L[k*4]*32;A[i*4+1]=(L[k*4+1]+120)*64;A[i*4+2]=L[k*4+2]*32;A[i*4+3]=L[k*4+3]});
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',this.tr.qd);g.setIndex(this.tr.qi);g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));const m=o.m=new T.Mesh(g,this.tr.mk);m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorld.identity();m.matrixWorld.elements[12]=x0;m.matrixWorld.elements[14]=z0;this.g.solid.add(m);let y=0;for(let i=0;i<n;i++)y+=L[i*4+1];o.y=y/n;return o}
  drop(k,o){if(o.m){this.g.solid.remove(o.m);o.m.geometry.dispose()}this.live.delete(k)}
  tick(C,cam,all){const R=this.R,F=this.u.uFar.value;this.u.uKR.value=R;const cx=Math.floor((C.x+28000)/KC),cz=Math.floor((C.z+28000)/KC),r=Math.ceil(R/KC);let b=all?1e9:1;if(this.is){const J=this.is;if(!this.yer.ok(J.t))this.is=null;else{const q=dilim(J.g,all);if(q){this.is=null;this.live.set(J.k,q.v)}else b=0}}if(R>0)for(let q=0;q<=r&&b>0;q++)for(let j=-q;j<=q&&b>0;j++)for(let i=-q;i<=q&&b>0;i++){if(Math.max(Math.abs(i),Math.abs(j))!==q)continue;const a=cx+i,c=cz+j;if(a<0||c<0||a>=56||c>=56||Math.hypot(i,j)*KC>R+KC)continue;const k=c*56+a,t=(c>>2)*14+(a>>2);if(this.live.has(k)||!this.yer.ok(t))continue;const g=this.make(a,c);if(all)this.live.set(k,dilim(g,1).v);else{this.is={k,t,g};b=0}}
    this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fru.setFromProjectionMatrix(this.pm);this.drawn=0;for(const[k,o]of this.live){const d=Math.hypot(o.x+KC/2-C.x,o.z+KC/2-C.z);if(d>R+KC*3||R<=0){this.drop(k,o);continue}if(!o.m)continue;this.sph.center.set(o.x+KC/2,o.y,o.z+KC/2);this.sph.radius=800;const e=Math.max(0,d-KC*.7),on=e<R&&d+740>F*.8&&this.fru.intersectsSphere(this.sph);o.m.visible=on;if(on){const f=clamp(1.3-e/R*1.05,.35,1);o.m.geometry.instanceCount=Math.ceil(o.n*f);o.m.matrixWorld.elements[5]=1/Math.sqrt(f);this.drawn+=o.m.geometry.instanceCount}}}
}
