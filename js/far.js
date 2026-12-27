// What makes far things cheap: pictures of the trees instead of trees, and shade that is worked out once and laid on the ground
import {T,clamp,smooth} from './gfx.js';

/* ---------- billboard impostors ---------- */
/* each kind of tree is photographed from eight sides when the game starts: colour and cover in one picture, the direction of the leaves and how deep they lie in the other. A far tree is then two triangles and still takes light, snow and rain */
const SIDES=8,CELL=192;
export class Cards{
  /* geo: name -> geometry */
  constructor(r,geo){this.r=r;this.names=Object.keys(geo);const n=this.names.length,o={type:T.UnsignedByteType,format:T.RGBAFormat,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true};
    this.rows=n;this.a=new T.WebGLRenderTarget(SIDES*CELL,n*CELL,o);this.b=new T.WebGLRenderTarget(SIDES*CELL,n*CELL,o);this.u={tCa:{value:this.a.texture},tCb:{value:this.b.texture},uCn:{value:new T.Vector2(SIDES*CELL,n*CELL)}};this.src=geo;this.geo={};
    this.names.forEach((k,i)=>{const p=geo[k].attributes.position;let R=0,y0=1e9,y1=-1e9;for(let j=0;j<p.count;j++){R=Math.max(R,Math.hypot(p.getX(j),p.getZ(j)));y0=Math.min(y0,p.getY(j));y1=Math.max(y1,p.getY(j))}R*=1.08;const m=(y1-y0)*.05;y0-=m;y1+=m;
      const g=this.geo[k]=new T.BufferGeometry(),f=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',f([-R,y0,0,R,y0,0,R,y1,0,-R,y1,0],3));g.setAttribute('normal',f([0,0,1,0,0,1,0,0,1,0,0,1],3));g.setAttribute('uv',f([0,i/n,1,i/n,1,(i+1)/n,0,(i+1)/n],2));g.setAttribute('color',f(new Array(16).fill(1),4));g.setAttribute('aPro',f(new Array(16).fill(1),4));g.setIndex([0,1,2,0,2,3]);g.boundingSphere=geo[k].boundingSphere?.clone()||null;if(!g.boundingSphere){geo[k].computeBoundingSphere();g.boundingSphere=geo[k].boundingSphere.clone()}g.userData.b=[R,y0,y1,i]});
    this.shoot()}
  shoot(){const r=this.r,S=new T.Scene(),C=new T.Camera(),M=[];
    this.names.forEach((k,i)=>{const [R,y0,y1]=this.geo[k].userData.b,m=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{uB:{value:new T.Vector4(R,y0,y1,i)},uN:{value:this.rows},uK:{value:0}},vertexShader:`attribute vec4 aPro;varying vec4 vPro;varying vec3 vNo,vCo;uniform vec4 uB;uniform float uN;
void main(){vCo=color.rgb;vPro=aPro;vNo=normal;float s=float(gl_InstanceID),a=s*${(6.283185/SIDES).toFixed(6)};vec3 e=vec3(sin(a),0.,cos(a));vec2 p=vec2(dot(position,vec3(e.z,0.,-e.x))/uB.x*.5+.5,(position.y-uB.y)/(uB.z-uB.y));gl_Position=vec4((p+vec2(s,uB.w))/vec2(${SIDES}.,uN)*2.-1.,-dot(position,e)/(uB.x*1.3),1.);}`,
      fragmentShader:'varying vec4 vPro;varying vec3 vNo,vCo;uniform float uK;void main(){gl_FragColor=uK<.5?vec4(vCo,1.):vec4(normalize(vNo)*.5+.5,vPro.z);}'}),q=new T.InstancedMesh(this.src[k],m,SIDES);q.frustumCulled=false;S.add(q);M.push([m,q])});
    const c=r.getClearColor(new T.Color()),ca=r.getClearAlpha(),ac=r.autoClear,rt=r.getRenderTarget(),sm=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setClearColor(0,0);r.autoClear=true;for(const k of [0,1]){for(const [m] of M)m.uniforms.uK.value=k;r.setRenderTarget(k?this.b:this.a);r.render(S,C)}r.setRenderTarget(rt);r.setClearColor(c,ca);r.autoClear=ac;r.shadowMap.autoUpdate=sm;for(const [m,q] of M){m.dispose();q.dispose()}}
}
export const CARDV=`#ifdef CARD
{vec3 c0=normalize(instanceMatrix[0].xyz),c2=normalize(instanceMatrix[2].xyz),e=cameraPosition-instanceMatrix[3].xyz;vec2 o=normalize(vec2(dot(e,c0),dot(e,c2))+vec2(1e-5,0.));transformed=vec3(o.y*position.x,position.y,-o.x*position.x);float a=fract(atan(o.x,o.y)/6.283185+1.)*${SIDES}.,i=floor(a);vCu=vec4((uv.x+i)/${SIDES}.,(uv.x+mod(i+1.,${SIDES}.))/${SIDES}.,uv.y,smoothstep(.3,.7,a-i));vCr=vec3(c0.xz,smoothstep(0.,.65,(length(instanceMatrix[3].xz-cameraPosition.xz)/length(instanceMatrix[0].xyz)-uTl.y)/(uTl.z-uTl.y)));}
#endif`;
/* thin leaves lose themselves in the smaller pictures; what is missing there is given back */
export const CARDF=`{vec2 q=vCu.xz*uCn;float l=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))+1e-6));vec4 a=mix(texture2D(tCa,vCu.xz),texture2D(tCa,vCu.yz),vCu.w),b=mix(texture2D(tCb,vCu.xz),texture2D(tCb,vCu.yz),vCu.w);/* it grows out of its own middle while the leaves in front of it shrink */if(a.a*(1.+l*.24)<mix(1.+l*.24,.5,vCr.z))discard;cCol=a.rgb/a.a;cCol*=cCol;cPro=vec4(.8,0.,b.a/a.a,19.);vec3 n=b.rgb/a.a*2.-1.;cNor=normalize((viewMatrix*vec4(n.x*vCr.x-n.z*vCr.y,n.y,n.x*vCr.y+n.z*vCr.x,0.)).xyz);}`;

/* ---------- baked light ---------- */
/* a picture of the ground beside the road, 304 m wide and 576 m long; it comes round again, as the pieces of ground do. r: how much sun trees, houses and rocks take away, g: how much sky */
const W=256,H=768,LW=304,LL=576;
export class GroundLight{
  constructor(){this.d=new Uint8Array(W*H*4);const t=this.t=new T.DataTexture(this.d,W,H,T.RGBAFormat,T.UnsignedByteType);t.wrapT=T.RepeatWrapping;t.wrapS=T.ClampToEdgeWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;this.a=new Float32Array(W*64);this.b=new Float32Array(W*64)}
  /* k: which piece, size: how big a thing is {t: [radius, bottom, top, dark, contact]} */
  bake(k,CL,items,size,cx,sun){const n=H/LL*CL,A=this.a.fill(1),B=this.b.fill(1),px=LW/W,ps=LL/H,z0=k*CL,sy=Math.max(.2,sun.y),m=Math.hypot(sun.x,sy,sun.z),dx=-sun.x/sy,dz=-sun.z/sy;const C=this.c??=new Float32Array(64);for(let j=0;j<n;j++)C[j]=cx(z0+(j+.5)*ps);
    /* the shade of a thing is a stripe that begins at its foot and gets softer on its way */
    const stripe=(I,x0,z,ex,ez,r,soft,dark)=>{const L2=ex*ex+ez*ez||1e-6,q=r+soft,a=Math.min(z,z+ez)-q,b=Math.max(z,z+ez)+q,j0=Math.max(0,Math.floor((a-z0)/ps-.5)),j1=Math.min(n-1,Math.ceil((b-z0)/ps));if(j0>j1)return;const u0=Math.min(x0,x0+ex)-q,u1=Math.max(x0,x0+ex)+q;
      for(let j=j0;j<=j1;j++){const o=C[j]-LW/2,pz=z0+(j+.5)*ps-z,i0=Math.max(0,Math.floor((u0-o)/px-.5)),i1=Math.min(W-1,Math.ceil((u1-o)/px));for(let i=i0;i<=i1;i++){const x=o+(i+.5)*px-x0,t=clamp((x*ex+pz*ez)/L2,0,1),f=soft*(.35+.65*t),d=Math.hypot(x-ex*t,pz-ez*t);if(d<r+f)I[j*W+i]*=1-dark*(1-smooth(r-f,r+f,d))}}};
    for(const i of items){if(i.gone||i.t==='_'||i.z<z0-50||i.z>z0+CL+50)continue;const s=size(i.t);if(!s)continue;const [r,y0,y1,dark,con]=s,R=r*i.s,h0=y0*i.s,h1=Math.min(y1*i.s,28);if(dark)stripe(A,i.x+dx*h0,i.z+dz*h0,dx*(h1-h0),dz*(h1-h0),R*.92,.5+h1*.10,dark);if(con)stripe(B,i.x,i.z,0,0,R*(y0?.55:.95),R*.55+.5,con)}
    const j0=((k*n)%H+H)%H,d=this.d;for(let q=0;q<n*W;q++){const p=(j0*W+q)*4;d[p]=255*(1-A[q]);d[p+1]=255*(1-B[q])}for(let j=0;j<n;j++)this.t.addUpdateRange((j0+j)*W*4,W*4);this.t.needsUpdate=true}
}
/* the lamp's own picture is sharper: the baked one takes over where that ends */
export const LMF=`{vec4 lm=texture2D(tLm,vec2(vL.x/${LW}.+.5,vW.z/${LL}.))*uLm*smoothstep(151.,140.,abs(vL.x));float w=1.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 vec3 c=abs(vDirectionalShadowCoord[0].xyz-.5)*2.;w=receiveShadow?smoothstep(.80,.97,max(c.x,max(c.y,c.z))):1.;
#endif
 lmS=1.-lm.r*w;lmA=1.-lm.g;}`;

/* ---------- trim sheet ---------- */
/* one picture for every building, fence and sign: eight strips, each goes on for ever sideways. The graphics card paints it when the game starts, so nothing has to be downloaded.
   1 plaster 2 bricks 3 boards 4 roof tiles 5 corrugated iron 6 painted iron 7 concrete 8 blocks of stone (9: boards standing up). xy: which way the surface leans, z: height, w: how rough */
const TS=[[3.4,.75],[2.4,.6],[2.8,.6],[6.4,1.4],[4.6,1],[4.6,1],[4.8,1.2],[3.2,.8]],DEEP=[.007,.012,.008,.050,.024,.003,.007,.022];
export class Trim{
  constructor(r,G){this.r=r;this.t=new T.WebGLRenderTarget(512,1024,{type:T.UnsignedByteType,format:T.RGBAFormat,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,generateMipmaps:true,depthBuffer:false,anisotropy:4});G.tTr.value=this.t.texture;G.uTs.value=TS.map(a=>new T.Vector2(...a));this.shoot()}
  shoot(){const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{S:{value:TS.map((a,i)=>new T.Vector3(...a,DEEP[i]))}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform vec3 S[8];
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pn(vec2 p,vec2 n,float s){p*=n;vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 a=mod(i,n)+s,b=mod(i+1.,n)+s;return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y);}
float fb(vec2 p,vec2 n,float s){return pn(p,n,s)*.5+pn(p,n*2.,s+17.)*.27+pn(p,n*4.,s+31.)*.15+pn(p,n*8.,s+47.)*.08;}
/* stones in rows: x how far inside the stone, yz which one */
vec3 rows(vec2 p,vec2 n,vec2 m){p*=n;float r=floor(p.y);p.x+=.5*mod(r,2.);vec2 f=fract(p),d=min(f,1.-f)*m;return vec3(min(d.x,d.y),mod(floor(p.x),n.x),mod(r,n.y));}
float H(int k,vec2 p){p=fract(p);float a;
 if(k==0){a=fb(p,vec2(26.,6.),3.);return .55+.5*(a-.5)+.10*(pn(p,vec2(170.,38.),5.)-.5);}
 if(k==1){vec3 b=rows(p,vec2(10.,8.),vec2(.24,.075));a=fb(p,vec2(60.,15.),7.);return smoothstep(.0025,.0105,b.x)*(.68+.30*(h2(b.yz+3.)-.5)+.34*(a-.5))+.10*a;}
 if(k==2){float y=p.y*4.,g=min(fract(y),1.-fract(y))*.15;a=fb(vec2(p.x+floor(y)*.37,p.y),vec2(5.,48.),11.);float w=pn(vec2(p.x+floor(y)*.23,p.y),vec2(9.,8.),13.);return smoothstep(.001,.008,g)*(.62+.55*(a-.5)+.22*(w-.5)+.16*(h2(vec2(floor(y),4.))-.5));}
 if(k==3){float r=floor(p.y*4.),x=p.x*32.+.5*mod(r,2.),y=fract(p.y*4.),c=sin(3.14159*fract(x));return clamp(.10+.50*sqrt(c)*smoothstep(0.,.10,y)+.34*(1.-y)*smoothstep(0.,.06,y)+.14*(h2(vec2(mod(floor(x),32.),r))-.5)+.10*(fb(p,vec2(64.,14.),19.)-.5),0.,1.);}
 if(k==4)return .5+.42*sin(p.x*251.3274)+.06*(fb(p,vec2(20.,5.),23.)-.5);
 if(k==5){a=1.-abs(2.*pn(p,vec2(14.,46.),29.)-1.);vec2 q=vec2(fract(p.x*23.)-.5,(fract(p.y+.5)-.5)*5.+(p.y<.5?-.35:.35));return .56+.10*(fb(p,vec2(18.,4.),29.)-.5)-.20*smoothstep(.965,1.,a)+.34*smoothstep(.10,.05,length(q));}
 if(k==6){float x=fract(p.x*2.),g=min(min(x,1.-x)*2.4,min(p.y,1.-p.y)*1.2);a=fb(p,vec2(36.,9.),37.);vec2 q=vec2(fract(p.x*4.)-.5,p.y-.5)*vec2(1.2,1.2);return smoothstep(.004,.012,g)*(.60+.34*(a-.5)-.25*smoothstep(.80,.88,pn(p,vec2(120.,30.),41.))-.4*smoothstep(.030,.022,length(q)));}
 vec3 b=rows(p,vec2(4.,2.),vec2(.8,.4));a=fb(p,vec2(28.,7.),43.);return smoothstep(.004,.024,b.x+.010*(a-.5))*(.60+.20*(h2(b.yz+9.)-.5)+.62*(a-.5))+.05;}
void main(){vec2 p=gl_FragCoord.xy;gl_FragColor=vec4(H(int(p.y/128.),vec2(p.x/512.,(mod(p.y,128.)-8.)/112.)));}`}),
    /* heights first, then how they lean: each spot is worked out only once */
    n=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{S:m.uniforms.S,t:{value:null}},vertexShader:m.vertexShader,fragmentShader:`uniform vec3 S[8];uniform sampler2D t;float a(ivec2 p,int k){return texelFetch(t,ivec2(p.x&511,clamp(p.y,k*128,k*128+127)),0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int k=p.y/128;vec3 s=S[k];float h=a(p,k),x=(a(p+ivec2(1,0),k)-a(p-ivec2(1,0),k))*s.z*256./s.x,y=(a(p+ivec2(0,1),k)-a(p-ivec2(0,1),k))*s.z*56./s.y;vec3 n=normalize(vec3(-x,-y,1.));gl_FragColor=vec4(n.xy*.5+.5,h,clamp(.5+(k==5?.9:.35)*(.56-h),0.,1.));}`}),
    g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const q=new T.Mesh(g,m),S=new T.Scene(),C=new T.Camera(),r=this.r,rt=r.getRenderTarget(),h=new T.WebGLRenderTarget(512,1024,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false});q.frustumCulled=false;S.add(q);r.setRenderTarget(h);r.render(S,C);n.uniforms.t.value=h.texture;q.material=n;r.setRenderTarget(this.t);r.render(S,C);h.dispose();n.dispose();r.setRenderTarget(rt);m.dispose();g.dispose()}
}
