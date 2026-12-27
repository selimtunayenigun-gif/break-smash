// Mountains from ridged fractals, grown trees, a sea made from a wave spectrum, clouds with volume
import {T,G,NOISE,clamp} from './gfx.js';
import {rng} from './land.js';
const half=T.DataUtils.toHalfFloat;

/* ---------- ridged multifractal: folded noise, every octave only strong where the one before was high ---------- */
export function ridged(N=384){
  const r=rng(41),L=[],H=new Float32Array(N*N);for(let o=0;o<8;o++){const n=4<<o,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();L.push(a)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    /* bend the ground plan a little, ridges should not follow the grid */
    const b=Math.sin(y/N*12.566+Math.sin(x/N*6.283)*1.3)*.018,c=Math.sin(x/N*12.566+Math.cos(y/N*6.283)*1.7)*.018;let s=0,w=1,a=.55;
    for(let o=0;o<8;o++){const n=4<<o,u=((x/N+b+1)%1)*n,v=((y/N+c+1)%1)*n,i=u|0,j=v|0;let f=u-i,g=v-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);const l=L[o],i0=i%n,j0=j%n,i1=(i+1)%n,j1=(j+1)%n,p=l[j0*n+i0]+(l[j0*n+i1]-l[j0*n+i0])*f,q=l[j1*n+i0]+(l[j1*n+i1]-l[j1*n+i0])*f;let e=1-Math.abs((p+(q-p)*g)*2-1);e*=e*w;s+=e*a;w=clamp(e*1.9,0,1);a*=.52}
    H[y*N+x]=s}
  let a=1e9,b=-1e9;for(const v of H){a=Math.min(a,v);b=Math.max(b,v)}const d=new Uint16Array(N*N*4),M=(x,y)=>H[((y+N)%N)*N+(x+N)%N];
  /* g: how much the place lies in a gully */
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=(H[i]-a)/(b-a),c=(M(x-2,y)+M(x+2,y)+M(x,y-2)+M(x,y+2)-4*H[i])/(b-a);d[i*4]=half(h);d[i*4+1]=half(clamp(c*5,0,1));d[i*4+2]=half(0);d[i*4+3]=half(1)}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}

/* ---------- trees: a trunk that forks again and again, leaves on the last twigs ---------- */
const lin=c=>{const k=new T.Color(c);return [k.r,k.g,k.b]};
const KINDS={
  t_cinar:{h:1.9,r:.21,fork:4,deep:4,open:.60,len:.74,leaf:['#56702f','#84994a','#3c5423'],bark:'#6a5a48',size:.19,per:9},
  t_erguvan:{h:1.4,r:.14,fork:4,deep:4,open:.66,len:.72,leaf:['#c0688f','#dd9fb8','#a24f78'],bark:'#5a463c',size:.165,per:9},
  t_servi:{h:.7,r:.13,leaf:['#2c4524','#3f5b2e','#1f331b'],bark:'#54432f',size:.19,column:1},
  t_cali:{leaf:['#4d6a2c','#728a40','#374f20'],bark:'#54432f',size:.12,bush:1}};
/* Every leaf has a rank and knows its middle. With the distance the last ones shrink away one by one and the others grow a little (gfx.js TREEV): nothing ever jumps, and a far tree needs only the front part of the list (cut).
   shade: a light copy for the lamp, few leaves, already grown */
export const CUT=[1,.62,.4,.25],REACH=.3;
export function tree(kind,shade,seed=5){
  const k=KINDS[kind],r=rng(seed+kind.length*7),Q=[],pos=[],nor=[],col=[],pro=[],idx=[],bark=lin(k.bark),V=(x,y,z)=>new T.Vector3(x,y,z),tips=[];
  const quad=(a,b,c,d,na,nb,nc,nd,co,ao,rk=0,off=null)=>Q.push({v:[[a,na],[b,nb],[c,nc],[d,nd]],co,ao,rk,off});
  const limb=(a,b,ra,rb,n,rk=0)=>{const d=b.clone().sub(a).normalize(),u=V(d.y,-d.x,.13).cross(d).normalize(),w=d.clone().cross(u);for(let i=0;i<n;i++){const q=[i,i+1].map(j=>{const t=j/n*6.2832;return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t))});quad(a.clone().addScaledVector(q[0],ra),a.clone().addScaledVector(q[1],ra),b.clone().addScaledVector(q[1],rb),b.clone().addScaledVector(q[0],rb),q[0],q[1],q[1],q[0],bark,.55,rk,rk?[q[0].clone().multiplyScalar(ra),q[1].clone().multiplyScalar(ra),q[1].clone().multiplyScalar(rb),q[0].clone().multiplyScalar(rb)]:null)}};
  if(k.column){limb(V(0,-.2,0),V(0,1.1,0),k.r,k.r*.8,shade?4:7);const n=1500;for(let i=0;i<n;i++){const t=Math.pow(r(),.85),y=.55+t*6.2,R=.72*Math.pow(Math.sin(Math.min(1,.10+(1-t)*1.05)*1.5708),.8)*(t<.12?.55+t*3.7:1),a=r()*6.283,q=Math.sqrt(.45+.55*r());tips.push({p:V(Math.cos(a)*R*q,y,Math.sin(a)*R*q),n:V(Math.cos(a),.35,Math.sin(a)).normalize(),i:q,up:1})}}
  else if(k.bush){const n=620;for(let c=0;c<4;c++){const o=V((r()-.5)*.9,.32+r()*.22,(r()-.5)*.9),R=.42+r()*.22;for(let i=0;i<n/4;i++){const a=r()*6.283,h=r()*1.5-.5,s=Math.sqrt(Math.max(0,1-h*h)),d=V(Math.cos(a)*s,h,Math.sin(a)*s),q=.7+.3*r();tips.push({p:o.clone().addScaledVector(d,R*q).setY(Math.max(.04,o.y+d.y*R*q)),n:d.clone().add(V(0,.4,0)).normalize(),i:q})}}}
  else{const ends=[],grow=(a,d,len,ra,lv)=>{const b=a.clone().addScaledVector(d,len),rb=ra*.68;if(!shade||lv<2)limb(a,b,ra,rb,shade?4:lv<2?7:lv<3?5:3,lv<2?0:lv<3?.34+r()*.1:.42+r()*.1);if(lv>=k.deep-1){ends.push(b);return}if(lv===k.deep-2)ends.push(b);
        const n=k.fork+(r()<.35&&lv?-1:0),t0=r()*6.283;for(let i=0;i<n;i++){/* the first one goes on upwards */const lead=i===0&&lv<k.deep-1,t=t0+i/n*6.283+(r()-.5)*.7,u=V(d.y,-d.x,.2).cross(d).normalize(),w=d.clone().cross(u),o=lead?.16*r():k.open*(.85+r()*.6),e=d.clone().multiplyScalar(Math.cos(o)).addScaledVector(u,Math.sin(o)*Math.cos(t)).addScaledVector(w,Math.sin(o)*Math.sin(t));e.y+=.16;e.normalize();grow(b,e,len*k.len*(lead?1.05:.8+r()*.3),rb*.8,lv+1)}};
    grow(V(0,-.2,0),V((r()-.5)*.12,1,(r()-.5)*.12).normalize(),k.h,k.r,0);const c=ends.reduce((s,p)=>s.add(p),V()).multiplyScalar(1/ends.length);c.y-=.7;
    const n=2700;for(let i=0;i<n;i++){const e=ends[i%ends.length],a=r()*6.283,h=r()*2-1,s=Math.sqrt(1-h*h),q=Math.cbrt(.15+.85*r()),p=e.clone().add(V(Math.cos(a)*s,h*.85,Math.sin(a)*s).multiplyScalar(q*.80)),o=p.clone().sub(c);tips.push({p,n:o.clone().normalize(),i:clamp(o.length()/2.3,.35,1)})}}
  /* a leaf cluster is a bent diamond; its light comes from the crown's outside, so the crown reads as one soft body */
  for(let i=tips.length-1;i>0;i--){const j=r()*(i+1)|0,t=tips[i];tips[i]=tips[j];tips[j]=t}const all=tips.length,few=shade?Math.round(all*(k.bush?.2:.14)):all,C=k.leaf.map(lin),sz=k.size*Math.sqrt(all/few);tips.length=few;tips.forEach((t,ti)=>{const a=r()*6.283,b=k.up||t.up?1.1+r()*.4:(r()-.5)*1.6,d=V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),w=d.clone().cross(V(r()-.5,r()-.5,r()-.5)).normalize(),s=sz*(.7+r()*.6),m=r(),co=C[m<.5?0:m<.78?1:2].map(v=>v*(.82+r()*.36)),n=t.n,j=()=>n.clone().addScaledVector(V(r()-.5,r()-.5,r()-.5),.55).normalize();
    const O=[d.clone().multiplyScalar(-s),w.clone().multiplyScalar(s*.52),d.clone().multiplyScalar(s*1.05),w.clone().multiplyScalar(-s*.52)];quad(...O.map(o=>o.clone().add(t.p)),j(),j(),j(),j(),co,clamp(.18+.9*Math.pow(t.i,1.7)*(.72+.28*n.y),.15,1),Math.max(.004,ti/all),O)});
  Q.sort((a,b)=>a.rk-b.rk);const lf=[];for(const q of Q){const i=pos.length/3;q.v.forEach(([p,n],j)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(...q.co);pro.push(.8,0,q.ao,q.co===bark?16:19);const o=q.off?.[j];lf.push(o?o.x/REACH:0,o?o.y/REACH:0,o?o.z/REACH:0,q.rk)});idx.push(i,i+1,i+2,i,i+2,i+3)}
  return {pos:Float32Array.from(pos),nor:Float32Array.from(nor),col:Float32Array.from(col),pro:Float32Array.from(pro),idx:Uint32Array.from(idx),lf:shade?null:Int8Array.from(lf,v=>Math.round(clamp(v,-1,1)*127)),cut:CUT.map(c=>Q.filter(q=>q.rk<=c+.008).length*6)};
}

/* ---------- sea: JONSWAP spectrum, moved in time and turned into waves by an inverse Fourier transform ---------- */
const N=64,LEN=46;
export class Sea{
  constructor(){
    const S=this.S=new Float32Array(N*N*4),W=this.w=new Float32Array(N*N),r=rng(9),gs=()=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.2832*r()),wind=9.5,g=9.81,fp=g/wind*.92,wd=.7;
    const h0=(kx,kz)=>{const k=Math.hypot(kx,kz);if(k<1e-4)return 0;const w=Math.sqrt(g*k),s=w<=fp?.07:.09,gm=Math.pow(3.3,Math.exp(-((w-fp)**2)/(2*s*s*fp*fp))),J=.0081*g*g/Math.pow(w,5)*Math.exp(-1.25*Math.pow(fp/w,4))*gm,c=Math.cos(Math.atan2(kz,kx)-wd),D=c>0?c*c*.6366:c*c*.05,dk=6.2832/LEN;return Math.sqrt(J*D*(g/(2*w))/k*dk*dk*2)*Math.exp(-k*k*.02)};
    const K=i=>(i<N/2?i:i-N)*6.2832/LEN,A=new Float32Array(N*N*2);this.kx=new Float32Array(N*N);this.kz=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,a=h0(K(x),K(y))*.7071;A[i*2]=gs()*a;A[i*2+1]=gs()*a;W[i]=Math.sqrt(g*Math.hypot(K(x),K(y)));this.kx[i]=K(x);this.kz[i]=K(y)}
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=((N-y)%N)*N+(N-x)%N;S[i*4]=A[i*2];S[i*4+1]=A[i*2+1];S[i*4+2]=A[j*2];S[i*4+3]=-A[j*2+1]}
    this.d=new Uint16Array(N*N*4);this.t=new T.DataTexture(this.d,N,N,T.RGBAFormat,T.HalfFloatType);this.t.wrapS=this.t.wrapT=T.RepeatWrapping;this.t.magFilter=T.LinearFilter;this.t.minFilter=T.LinearMipmapLinearFilter;this.t.generateMipmaps=true;this.t.anisotropy=8;
    /* two real fields fit into one complex transform: (height, foam) and (slope x, slope z) */
    this.a=new Float32Array(N*N*2);this.b=new Float32Array(N*N*2);this.c=new Float32Array(N);this.s=new Float32Array(N);for(let i=0;i<N;i++){this.c[i]=Math.cos(6.2832*i/N);this.s[i]=Math.sin(6.2832*i/N)}this.rev=Array.from({length:N},(_,i)=>{let q=0;for(let b=0;b<6;b++)q|=((i>>b)&1)<<(5-b);return q});this.step(0);
  }
  fft(D,o,st){const {c,s,rev}=this;for(let i=0;i<N;i++){const j=rev[i];if(j>i){const p=(o+i*st)*2,q=(o+j*st)*2;let t=D[p];D[p]=D[q];D[q]=t;t=D[p+1];D[p+1]=D[q+1];D[q+1]=t}}
    for(let m=2;m<=N;m*=2){const h=m/2,e=N/m;for(let i=0;i<N;i+=m)for(let j=0;j<h;j++){const p=(o+(i+j)*st)*2,q=(o+(i+j+h)*st)*2,a=c[j*e],b=s[j*e],x=D[q]*a-D[q+1]*b,y=D[q]*b+D[q+1]*a;D[q]=D[p]-x;D[q+1]=D[p+1]-y;D[p]+=x;D[p+1]+=y}}}
  /* half2: the second half of the work follows with the next picture, so no single one has to wait for all of it */
  step(t,half2){const {S,w,kx,kz,a,b}=this;for(let i=0;i<N*N;i++){const c=Math.cos(w[i]*t),s=Math.sin(w[i]*t),x=S[i*4],y=S[i*4+1],u=S[i*4+2],v=S[i*4+3],re=x*c-y*s+u*c+v*s,im=x*s+y*c-u*s+v*c;a[i*2]=re;a[i*2+1]=im;
      /* i*kx*h + i*(i*kz*h) */b[i*2]=-kx[i]*im-kz[i]*re;b[i*2+1]=kx[i]*re-kz[i]*im}
    this.fft2(a);if(half2)this.due=1;else this.rest()}
  fft2(D){for(let y=0;y<N;y++)this.fft(D,y*N,1);for(let x=0;x<N;x++)this.fft(D,x,N)}
  rest(){const {a,b,d}=this;this.due=0;this.fft2(b);
    for(let i=0;i<N*N;i++){d[i*4]=half(a[i*2]);d[i*4+1]=half(b[i*2]);d[i*4+2]=half(b[i*2+1]);d[i*4+3]=half(clamp(Math.hypot(b[i*2],b[i*2+1])*1.6-.35+a[i*2]*.5,0,1))}this.t.needsUpdate=true}
  update(t,every=.03){if(this.due)return this.rest();if(t-(this.last??-9)<every&&t>=this.last)return;this.last=t;this.step(t,1)}
}
export const SEAY=-7.5,SEALEN=LEN;
/* a net that is fine near the camera and reaches the horizon; the land is dry because it lies higher */
export function seaMesh(sea,u){
  const R=[0];for(let i=1;i<=46;i++)R.push(3*i*Math.pow(1.118,i));const S=72,p=[],ix=[];for(const q of R)for(let i=0;i<S;i++){const a=i/S*6.2832;p.push(Math.cos(a)*q,0,Math.sin(a)*q)}for(let j=0;j<R.length-1;j++)for(let i=0;i<S;i++){const a=j*S+i,b=j*S+(i+1)%S,c=a+S,d=b+S;ix.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.07,envMapIntensity:1.15});m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,u,{tSea:{value:sea.t}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D tSea;varying vec3 vW;varying float vH;').replace('#include <begin_vertex>',`vec3 transformed=position;{vec3 w=(modelMatrix*vec4(position,1.)).xyz;float d=length(position.xz),k=1.-smoothstep(90.,420.,d);vH=(textureLod(tSea,w.xz/${LEN}.,0.).r+.6*textureLod(tSea,w.zx/${LEN*3.7}+.3,0.).r)*k;transformed.y+=vH;vW=w+vec3(0.,vH,0.);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tSea;varying vec3 vW;varying float vH;uniform float uTime,uSide,uNoiseK,uRoughK;uniform vec3 uSun;${NOISE}uniform vec4 uRoadA,uRoadB;float roadX2(float z){float k=smoothstep(30.,260.,z);return k*(uRoadA.x*sin(z/uRoadA.y+uRoadA.z)-uRoadA.x*sin(uRoadA.z)+uRoadB.x*sin(z/uRoadB.y+uRoadB.z)-uRoadB.x*sin(uRoadB.z));}vec3 gN;float gF;`)
    .replace('#include <color_fragment>',`float D=length(vViewPosition);vec4 a=texture2D(tSea,vW.xz/${LEN}.),b=texture2D(tSea,vW.zx/${LEN*3.7}+.3),c=texture2D(tSea,vW.xz/${LEN*.23}+uTime*.013);float fa=1.-smoothstep(60.,900.,D);vec2 n=a.yz+b.zy*.55+c.yz*.35*fa;n*=mix(.25,.8,fa);gN=normalize(vec3(-n.x,1.,-n.y));/* a wave never mirrors the ground: rays that would go down graze the horizon instead */{vec3 I=normalize(vW-cameraPosition),R=reflect(I,gN);if(R.y<.10){R.y=.10*exp((R.y-.10)*2.);gN=normalize(normalize(R)-I);}}
 float sh=(vW.x-roadX2(vW.z))*uSide,surf=1.-smoothstep(0.,1.,abs(sh-47.-2.2*sin(uTime*.55+vW.z*.03)-3.*vn2(vW.xz*.09))/2.6);float fo=vn2(vW.xz*1.7+uTime*.2)*.5+vn2(vW.xz*5.1)*.5;gF=clamp(smoothstep(.45,1.,a.w+b.w*.4+(fo-.5)*.5)*fa+surf*smoothstep(.3,.6,fo),0.,1.);
 vec3 deep=vec3(.006,.035,.050),shal=vec3(.045,.17,.165);float sl=smoothstep(95.,44.,sh);vec3 c0=mix(deep,shal,sl*.8+.12*smoothstep(-.2,.7,vH));/* light through the thin crest */c0+=vec3(.02,.12,.10)*smoothstep(.1,.8,vH)*pow(max(0.,dot(normalize((vec4(vViewPosition,0.)*viewMatrix).xyz*vec3(-1.,0.,-1.)),uSun)),2.);diffuseColor.rgb=mix(c0,vec3(.62,.66,.66),gF*.85);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07+.16*smoothstep(80.,1200.,length(vViewPosition)),.75,gF)*uRoughK+(1.-uRoughK)*.4;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
    .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-(1.-gF)*.8;')};
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=false;o.position.y=SEAY;return o;
}

/* ---------- clouds: a layer of density, rays marched through it, light marched towards the sun. Drawn once into a round sky map ---------- */
export class Clouds{
  constructor(r){this.r=r;this.u={tN:G.tN,uSun:G.uSun,uCl:{value:.4},uS:{value:new T.Color()},uA:{value:new T.Color()},uB:{value:new T.Color()},uSeed:{value:0},uHz:{value:new T.Color()}};
    this.m=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:this.u,defines:{ST:36},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;uniform vec3 uSun,uS,uA,uB,uHz;uniform float uCl,uSeed;${NOISE}
float base(vec3 p){return vn(p)*.55+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.13;}
float dens(vec3 p,float h,bool fine){float g=smoothstep(0.,.16,h)*smoothstep(1.,.35+.35*uCl,h);vec3 q=p*vec3(.62,.95,.62)+vec3(uSeed,0.,uSeed*1.7);float cov=vn2(p.xz*.21+uSeed*3.)*.55+vn2(p.xz*.47+uSeed)*.25;float d=base(q)+cov*.55-(1.07-uCl*.62);d=d*g;if(fine&&d>0.)d-=(1.-smoothstep(0.,.25,d))*.16*(vn(p*7.)*.65+vn(p*15.)*.35);return clamp(d*3.4,0.,1.);}
void main(){float r2=dot(v,v);if(r2>1.12){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 d=normalize(vec3(2.*v.x,max(1.-r2,.012),2.*v.y));
 /* the layer lies on a ball, so it sinks behind the horizon */
 float R=90.,b=R*d.y,t0=-b+sqrt(b*b+2.*R*3.+9.),t1=-b+sqrt(b*b+2.*R*5.4+29.16);float dt=(t1-t0)/float(ST),t=t0+dt*h21(gl_FragCoord.xy),T=1.;vec3 c=vec3(0.);float mu=dot(d,uSun),hg=mix((1.-.3)/pow(1.09-.6*mu,1.5)*.55,.12/pow(1.6-1.56*max(mu,0.),1.5),.35);float far=0.,fw=0.;
 vec3 L=normalize(vec3(uSun.x,max(uSun.y,.22),uSun.z));
 for(int i=0;i<ST;i++){vec3 p=d*t;float h=(length(p+vec3(0.,R,0.))-R-3.)/2.4,x=dens(p,h,true);if(x>.002){float s=0.;for(int j=1;j<5;j++){vec3 q=p+L*float(j*j)*.085;s+=dens(q,h+L.y*float(j*j)*.085/2.4,j<2)*float(j)*.17;}
   float be=exp(-s*7.)*.8+exp(-s*1.7)*.22,po=1.-exp(-x*9.-.25);vec3 li=uS*(be*po*(hg+.22))+mix(uB,uA,clamp(h*1.2,0.,1.))*(.55+.45*h);float a=1.-exp(-x*dt*7.5);c+=T*a*li;far+=T*a*t;fw+=T*a;T*=1.-a;if(T<.02)break;}t+=dt;}
 far=fw>0.?far/fw:40.;float fog=1.-exp(-max(0.,far-5.)*.055);c=mix(c,uHz*(1.-T),fog);float e=smoothstep(.0,.05,d.y);gl_FragColor=vec4(c*e,mix(1.,T,e));}`});
    this.q=new T.Mesh(new T.BufferGeometry(),this.m);this.q.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);this.c=new T.Camera();this.none=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);this.none.needsUpdate=true}
  get t(){return this.rt?.texture||this.none}
  tone(S,q,seed){const u=this.u,st=[22,30,40][q],N=Math.min(1,Math.max(0,(S.n-.45)/.5)),d=(a,b)=>a+(b-a)*N;if(this.m.defines.ST!==st){this.m.defines.ST=st;this.m.needsUpdate=true}u.uCl.value=S.c;u.uSeed.value=(seed*3.7)%17;u.uS.value.set(S.s).multiplyScalar(d(1.15*Math.min(1.5,S.k/2.6)*(1-S.c*.35),.34*Math.min(1,S.k)));u.uA.value.set(S.t).lerp(new T.Color(S.m),.65).multiplyScalar(d(1.05-S.c*.25,.9));u.uB.value.set(S.m).lerp(new T.Color(S.t),.5).multiplyScalar(d(.62-S.c*.22,.45));u.uHz.value.set(S.h).lerp(new T.Color(S.m),.3)}
  /* a sky that changes: the next picture is painted a thin strip at a time and then laid over the old one little by little. True when it is done */
  flow(S,q,seed){const a=this.rt,n=a?.width,ST=64,FA=70;if(!a)return false;const f=this.fl??={k:-1};if(this.b?.width!==n){this.b?.dispose();this.b=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false});f.k=-1}
    const r=this.r,ac=r.autoClear;r.autoClear=false;if(++f.k===0)this.tone(S,q,seed);if(f.k<ST){this.b.scissorTest=true;this.b.scissor.set(0,n/ST*f.k,n,n/ST);r.setRenderTarget(this.b);r.render(this.s,this.c)}
    else{const m=this.mix??=new T.ShaderMaterial({transparent:true,/* custom blending with a constant: colour and see-through part alike */blending:5,blendSrc:213,blendDst:214,blendAlpha:1,depthTest:false,depthWrite:false,uniforms:{t:{value:null}},vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}'});m.uniforms.t.value=this.b.texture;m.blendAlpha=1/(ST+FA-f.k);this.q.material=m;r.setRenderTarget(a);r.render(this.s,this.c);this.q.material=this.m}
    r.setRenderTarget(null);r.autoClear=ac;if(f.k>=ST+FA-1){f.k=-1;this.key=null;return true}return false}
  draw(S,q,seed){const n=[640,896,1280][q],k=[S,q,seed].map(x=>typeof x==='object'?S.t+S.c:x).join();if(this.key===k)return;this.key=k;if(this.rt?.width!==n){this.rt?.dispose();this.rt=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false})}
    this.tone(S,q,seed);this.fl=null;
    const r=this.r,a=r.autoClear;r.autoClear=false;r.setRenderTarget(this.rt);/* in strips, so that a phone's driver never waits too long */this.rt.scissorTest=true;for(let i=0;i<8;i++){this.rt.scissor.set(0,n/8*i,n,n/8);r.setRenderTarget(this.rt);r.render(this.s,this.c)}this.rt.scissorTest=false;r.setRenderTarget(null);r.autoClear=a}
}
/* lookup for sky(): same round map */
export const CLOUDF=`uniform sampler2D tCld;uniform float uCldK;vec4 cloudMap(vec3 d,float t){float s=sin(t),c=cos(t);d.xz=mat2(c,s,-s,c)*d.xz;return texture2D(tCld,d.xz/(1.+max(d.y,0.))*.5+.5);}`;
