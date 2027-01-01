// Modelleme takımı: kutu, silindir, tornalama, kubbe, boru, sivrilme; Catmull-Clark alt bölümleme. Hepsi tek PBR malzemeyle çizilir.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export class Build{
  constructor(q=1){this.q=q;this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];this.M=new T.Matrix4();this.st=[];this.hits=[];this.hit=0;this.C=[128,128,128,0];this.m4=[200,0,0,0];this._n=new T.Matrix3()}
  /* renk, pürüz, metal, desen, ışıma */
  s(hex,r=.8,m=0,pt=0,glow=0){const c=new T.Color(hex);/* Color doğrusal saklar */const q=v=>Math.round(Math.sqrt(Math.max(0,v))*255);this.C=[q(c.r),q(c.g),q(c.b),Math.round(glow*255)];this.m4=[Math.round(r*255),Math.round(m*255),pt,this.m4[3]];return this}
  seed(v){this.m4[3]=v&255;return this}
  at(x,y,z,ry,f,sx=1,sy=sx,sz=sx,rx=0,rz=0){this.st.push(this.M.clone());const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));this.M.multiply(new T.Matrix4().compose(V(x,y,z),q,V(sx,sy,sz)));if(f){f(this);this.M=this.st.pop()}return this}
  pop(){this.M=this.st.pop();return this}
  v(p,n){const a=V(...p).applyMatrix4(this.M),b=V(...n).applyMatrix3(this._n).normalize();this.p.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.c.push(...this.C);this.m.push(...this.m4);return this.p.length/3-1}
  nm(){this._n.getNormalMatrix(this.M);this.flip=this.M.determinant()<0}
  t(a,b,c){this.flip?this.i.push(a,c,b):this.i.push(a,b,c)}
  quad(a,b,c,d){this.nm();const u=V(...b).sub(V(...a)),w=V(...d).sub(V(...a)),n=u.cross(w).normalize().toArray(),i=this.v(a,n);this.v(b,n);this.v(c,n);this.v(d,n);this.t(i,i+1,i+2);this.t(i,i+2,i+3);return this}
  /* taban merkezi x,y,z; t üst yüz ölçeği */
  box(w,h,d,x=0,y=0,z=0,t=1,tz=t){const a=w/2,b=d/2,A=a*t,B=b*tz,P=[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],[x-A,y+h,z+B],[x+A,y+h,z+B],[x+A,y+h,z-B],[x-A,y+h,z-B]];
    for(const f of[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]])this.quad(...f.map(i=>P[i]));if(this.hit)this.addHit({t:0,x,y,z,a:Math.max(a,A),b:Math.max(b,B),h});return this}
  /* tornalama: [[yarıçap,y],...]; keskin köşede nokta iki kez yazılır */
  lathe(pr,sg=24,x=0,y=0,z=0,o={}){this.nm();sg=Math.max(5,Math.round(sg*this.q));const n=pr.length,a0=o.a0||0,a1=o.a1??Math.PI*2,sq=o.sq||0,base=this.p.length/3;
    for(let j=0;j<n;j++){const a=pr[Math.max(0,j-1)],b=pr[Math.min(n-1,j+1)],me=pr[j];let dr=b[0]-a[0],dy=b[1]-a[1];if(j&&pr[j-1][0]===me[0]&&pr[j-1][1]===me[1]){dr=b[0]-me[0];dy=b[1]-me[1]}else if(j<n-1&&pr[j+1][0]===me[0]&&pr[j+1][1]===me[1]){dr=me[0]-a[0];dy=me[1]-a[1]}const l=Math.hypot(dr,dy)||1;
      for(let i=0;i<=sg;i++){const t=a0+(a1-a0)*i/sg,c=Math.cos(t),s=Math.sin(t);let k=1;if(sq)k=1/Math.max(Math.abs(c),Math.abs(s))**sq;this.v([x+c*me[0]*k,y+me[1],z-s*me[0]*k],[c*dy/l,-dr/l,-s*dy/l])}}
    for(let j=0;j<n-1;j++){if(pr[j][0]===pr[j+1][0]&&pr[j][1]===pr[j+1][1])continue;for(let i=0;i<sg;i++){const a=base+j*(sg+1)+i,b=a+sg+1;this.t(a,a+1,b);this.t(a+1,b+1,b)}}
    if(this.hit){const r=Math.max(...pr.map(q=>q[0])),y0=Math.min(...pr.map(q=>q[1])),y1=Math.max(...pr.map(q=>q[1]));this.addHit({t:1,x,y:y+y0,z,a:o.hr||r,h:y1-y0})}return this}
  cyl(r0,r1,h,sg=16,x=0,y=0,z=0){return this.lathe([[0,0],[r0,0],[r0,0],[r1,h],[r1,h],[0,h]].filter((q,i)=>!(i===5&&r1===0)),sg,x,y,z)}
  dome(r,h,x=0,y=0,z=0,sg=24,k=7,o){k=Math.max(3,Math.round(k*this.q));const p=[];for(let i=0;i<=k;i++){const a=i/k*Math.PI/2;p.push([Math.cos(a)*r,Math.sin(a)*h])}return this.lathe(p,sg,x,y,z,o)}
  /* noktalar boyunca boru */
  tube(pts,r,sg=6,hit){this.nm();const n=pts.length,base=this.p.length/3,up=V(0,1,0);for(let j=0;j<n;j++){const a=V(...pts[Math.max(0,j-1)]),b=V(...pts[Math.min(n-1,j+1)]),d=b.sub(a).normalize(),s=V().crossVectors(Math.abs(d.y)>.95?V(1,0,0):up,d).normalize(),u=V().crossVectors(d,s),R=typeof r==='function'?r(j/(n-1)):r;
      for(let i=0;i<=sg;i++){const t=i/sg*Math.PI*2,q=s.clone().multiplyScalar(Math.cos(t)).addScaledVector(u,Math.sin(t));this.v([pts[j][0]+q.x*R,pts[j][1]+q.y*R,pts[j][2]+q.z*R],q.toArray())}}
    for(let j=0;j<n-1;j++)for(let i=0;i<sg;i++){const a=base+j*(sg+1)+i,b=a+sg+1;this.t(a,a+1,b);this.t(a+1,b+1,b)}
    if(hit)for(let j=0;j<n-1;j++)this.addHit({t:2,p:pts[j],q:pts[j+1],a:hit});return this}
  /* çokgen kalıbı yükselt: pts saat yönünün tersine [x,z] */
  prism(pts,h,y=0,top=1){const n=pts.length;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];this.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0]*top,y+h,b[1]*top],[a[0]*top,y+h,a[1]*top])}this.nm();const c=pts.map(q=>this.v([q[0]*top,y+h,q[1]*top],[0,1,0]));for(let i=1;i<n-1;i++)this.t(c[0],c[i],c[i+1]);
    if(this.hit){const xs=pts.map(q=>q[0]),zs=pts.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);this.addHit({t:0,x:(x0+x1)/2,y,z:(z0+z1)/2,a:(x1-x0)/2,b:(z1-z0)/2,h})}return this}
  /* serbest ızgara yüzey: f(u,v) -> [x,y,z] */
  sheet(nu,nv,f,o={}){this.nm();const base=this.p.length/3,P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(V(...f(i/nu,j/nv)));const g=(i,j)=>P[Math.max(0,Math.min(nv,j))*(nu+1)+Math.max(0,Math.min(nu,i))],w=o.wrap;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=w?g((i+1)>nu?1:i+1,j):g(i+1,j),b=w?g(i-1<0?nu-1:i-1,j):g(i-1,j),n=a.clone().sub(b).cross(g(i,j+1).clone().sub(g(i,j-1)));if(n.lengthSq()<1e-14)n.set(0,1,0);n.normalize();if(o.inv)n.negate();this.v(P[j*(nu+1)+i].toArray(),n.toArray())}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,b=a+nu+1;if(o.inv){this.t(a,b,a+1);this.t(a+1,b,b+1)}else{this.t(a,a+1,b);this.t(a+1,b+1,b)}}return this}
  /* hazır örgü (alt bölümlenmiş) ekle */
  mesh(P,F,smooth=1){this.nm();if(smooth){const N=P.map(()=>V(0,0,0));for(const f of F){const a=V(...P[f[0]]),b=V(...P[f[1]]),c=V(...P[f[2]]),n=b.sub(a).cross(c.sub(a));for(const i of f)N[i].add(n)}const base=this.p.length/3;P.forEach((p,i)=>this.v(p,N[i].normalize().toArray()));for(const f of F)for(let i=1;i<f.length-1;i++)this.t(base+f[0],base+f[i],base+f[i+1])}
    else for(const f of F)if(f.length===4)this.quad(...f.map(i=>P[i]));return this}
  addHit(h){const e=new T.Matrix4().copy(this.M);h.M=e;this.hits.push(h)}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(this.n.map(v=>Math.round(v*127))),3,true));g.setAttribute('col',new T.BufferAttribute(new Uint8Array(this.c),4,true));g.setAttribute('mt',new T.BufferAttribute(new Uint8Array(this.m),4,false));g.setIndex(this.i);g.computeBoundingSphere();return g}
}
/* Catmull-Clark: P köşeler, F dörtgen/çokgen yüzler */
export function subdivide(P,F,n=1){for(;n--;){const fp=F.map(f=>{const s=[0,0,0];for(const i of f)for(let k=0;k<3;k++)s[k]+=P[i][k]/f.length;return s}),E=new Map(),key=(a,b)=>a<b?a*1e5+b:b*1e5+a;F.forEach((f,fi)=>f.forEach((a,i)=>{const b=f[(i+1)%f.length],k=key(a,b);if(!E.has(k))E.set(k,{a,b,f:[]});E.get(k).f.push(fi)}));
    const Q=P.map(()=>null),nv=P.length,out=[],vF=P.map(()=>[]),vE=P.map(()=>[]);F.forEach((f,i)=>f.forEach(v=>vF[v].push(i)));let id=nv+F.length;for(const e of E.values()){vE[e.a].push(e);vE[e.b].push(e);e.id=id++;const bd=e.f.length<2;e.p=[0,1,2].map(k=>bd?(P[e.a][k]+P[e.b][k])/2:(P[e.a][k]+P[e.b][k]+fp[e.f[0]][k]+fp[e.f[1]][k])/4)}
    P.forEach((p,i)=>{const b=vE[i].filter(e=>e.f.length<2);if(b.length){Q[i]=[0,1,2].map(k=>p[k]*.75+b.reduce((s,e)=>s+P[e.a===i?e.b:e.a][k],0)/b.length*.25);return}const m=vF[i].length;Q[i]=[0,1,2].map(k=>{const f=vF[i].reduce((s,j)=>s+fp[j][k],0)/m,r=vE[i].reduce((s,e)=>s+(P[e.a][k]+P[e.b][k])/2,0)/vE[i].length;return(f+2*r+(m-3)*p[k])/m})});
    const NP=[...Q,...fp,...[...E.values()].map(e=>e.p)];F.forEach((f,fi)=>f.forEach((v,i)=>{const a=E.get(key(v,f[(i+1)%f.length])).id,b=E.get(key(v,f[(i+f.length-1)%f.length])).id;out.push([v,a,nv+fi,b])}));P=NP;F=out}return[P,F]}

const VS=`in vec4 col,mt;
#ifdef INST
in vec4 iA,iB;
#endif
out vec3 vP,vN,vO,vM;out vec4 vC;flat out vec4 vT;flat out float vS;
void main(){vec3 p=position,n=normal;vO=p;vM=n;vS=0.;mat4 M=modelMatrix;
#ifndef INST
  /* köprü halatı, askısı ve kulesi uzakta bir pikselin altına inmez: kesik kesik noktalara dönüşmez, kilometrelerce öteden seçilir */
  if(mt.z>20.5&&mt.z<23.5){float d=distance((M*vec4(p,1.)).xyz,uCam),h=mt.z<21.5?.62:mt.z<22.5?.13:2.6,e=mt.z<21.5?9.:mt.z<22.5?.45:7.;p+=n*clamp(d/uRes.y*(mt.z>22.5?.95:.72)-h,0.,e);}
#endif
#ifdef INST
  float c=cos(iA.w),s=sin(iA.w);p*=iB.x;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz;n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vO=position*iB.x;vS=iB.y;
#endif
  vec4 w=M*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(M)*n);vC=vec4(col.rgb*col.rgb,col.a);vT=mt;
#ifdef INST
  gl_Position=projectionMatrix*viewMatrix*w;
#else
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
#endif
}`;
const FS=`in vec3 vP,vN,vO,vM;in vec4 vC;flat in vec4 vT;flat in float vS;uniform float uGlow,uSelf;
float cr(float x,float p,float w,float a){float f=abs(fract(x/p+.5)-.5)*p;return smoothstep(w+a,max(w-a,0.),f);}
void main(){vec3 P=vP,N=normalize(vN),V=uCam-P;float ds=length(V);V/=ds;float px=ds/uRes.y*1.3;int pt=int(vT.z+.5);vec3 a=vC.rgb,em=vec3(0);float R=vT.x/255.,m=vT.y/255.,ao=1.;vec3 an=abs(vM);
  vec2 uv=an.y>.75?vO.xz:an.x>an.z?vec2(vO.z,vO.y):vec2(vO.x,vO.y);vec4 ns=texture(uNoise,uv/17.+vO.y*.013),nl=texture(uNoise,(vO.xz+vO.y)/83.);float k=smoothstep(.6,.12,px),wall=step(an.y,.6);a*=pt==22?.97+.06*ns.r:(.86+.28*ns.r)*(pt==0||pt==4||pt==8?1.:.74);float sd=vT.w+vS*199.;
  float yk=smoothstep(45.,12.,ds);
  if(pt==0&&yk>0.&&m<.45&&uOda<.5){/* düz yüzey: ince kir, akıntı, hafif dalga; oyuncak gibi pürüzsüz durmasın */vec4 z1=texture(uNoise,uv*.43+.17),z2=texture(uNoise,vec2(uv.x*1.9,uv.y*.11));float kr=smoothstep(.48,.78,z1.a)*.13+wall*smoothstep(.55,.82,z2.r)*.12;a*=1.-kr*yk*.62;R=clamp(R+(z1.r-.5)*.16*yk,.05,1.);N=normalize(N+(vec3(z1.g-.5,z1.b-.5,z1.r-.5))*.012*yk);}
  if(pt==20){/* çim: iki boy tutam, kuru uç, basılmış yer */vec4 g0=texture(uNoise,vO.xz*2.3),g1=texture(uNoise,vO.xz*.71+.3),g2=texture(uNoise,vO.xz*.13);float t=g0.g*.65+g1.r*.45;a*=mix(1.,.34+1.15*t,k*.8+.2);a=mix(a,vec3(.155,.135,.052)*(.6+.7*t),smoothstep(.50,.78,g2.a*.7+g1.a*.4)*.55);a=mix(a,vec3(.085,.062,.038),smoothstep(.70,.80,g2.r*.6+g1.b*.45)*.5);N=normalize(N+vec3(g0.r-.5,0.,g0.a-.5)*.9*k);ao=mix(1.,.55+.6*t,k);R=.93;}
  else if(pt==22){/* kumaş ve temiz boya: ince dokuma, hafif ton */vec4 g0=texture(uNoise,uv*1.7),g1=texture(uNoise,uv*9.);a*=1.-yk*(.10*(g1.g-.3)+.05*(g0.a-.5));N=normalize(N+(vec3(g1.r,g1.b,g1.a)-.5)*.05*yk);}
  else if(pt==21){/* budanmış yeşillik: yaprak kümeleri, aralarda gölge */vec2 q=vec2(atan(vO.x*.0+vM.x,vM.z)*1.1,vO.y);vec4 g0=texture(uNoise,q*1.45+vO.xz*.21),g1=texture(uNoise,q*.42);float t=g0.g*.6+g0.r*.3+g1.a*.2;a*=.30+1.35*smoothstep(.25,.85,t);a=mix(a,a*vec3(1.5,1.25,.7),smoothstep(.55,.8,g1.r)*.5);N=normalize(N+(vec3(g0.r,g0.a,g0.b)-.5)*1.5*k);ao=.45+.6*smoothstep(.3,.7,t);R=.9;}
  if(pt==1||pt==7){float h=.55;float rw=floor(uv.y/h);float l=max(cr(uv.y,h,.02,px),cr(uv.x+mod(rw,2.)*.6,1.2,.02,px)*(1.-cr(uv.y,h,.02,px)));a*=1.-l*.38*k;a*=mix(1.,.82+.36*hash2(ivec2(int(rw)+500,int(floor((uv.x+mod(rw,2.)*.6)/1.2))+500),3),k);{vec4 q1=texture(uNoise,uv*.9),q2=texture(uNoise,uv*.17);a*=mix(1.,(.87+.25*q1.g)*(1.-.20*smoothstep(.5,.75,q2.a)),k);N=normalize(N+vec3(q1.r-.5,q1.b-.5+l*.3,q1.a-.5)*.30*k);a=mix(a,vec3(.10,.115,.055),k*wall*smoothstep(.58,.80,q2.r+q1.r*.15)*.35);}if(pt==7)a=mix(a,vec3(.36,.15,.09),step(.62,fract(uv.y/3.2))*.75*wall);}
  else if(pt==2&&wall>.5){vec2 g=vec2(uv.x/4.2,uv.y/5.);vec2 f=fract(g);vec2 q=(f-vec2(.5,.45))*vec2(4.2,5.);float ar=max(abs(q.x)-.72,q.y>.9?length(vec2(q.x,q.y-.9))-.72:-q.y-1.25);float w=smoothstep(px,-px,ar),fr=smoothstep(.3+px,.3-px,ar)-w;a=mix(a,a*1.18,fr*k);a=mix(a,vec3(.03,.04,.05),w);R=mix(R,.15,w);float h=hash2(ivec2(floor(g))+300,int(sd));em=vec3(1.,.68,.36)*w*uLamp*.8*step(h,.55);}
  else if(pt==3){a*=.62+.4*nl.r;R=.62;m=.12;a=mix(a,vec3(.27,.30,.29),smoothstep(.55,.8,ns.a)*.35);}
  else if(pt==4&&wall>.5){vec2 g=vec2(uv.x/1.55,uv.y/3.9),f=fract(g);ivec2 id=ivec2(floor(g))+900;float fr=max(smoothstep(.04+px*.4,.04-px*.4,min(f.x,1.-f.x)*1.55),smoothstep(.35+px*.5,.35-px*.5,f.y*3.9));fr=mix(.2,fr,smoothstep(1.3,.3,px));vec3 gl=a;a=mix(gl*.55,mix(vec3(.5),gl,.35),fr);R=mix(.07,.4,fr);m=mix(.72,.35,fr);N=normalize(N+(vec3(hash2(id,3),hash2(id,4),hash2(id,5))-.5)*.018);float l=hash2(ivec2(id.x/3,id.y),int(sd));em=mix(vec3(1.,.78,.5),vec3(.75,.88,1.),step(.8,fract(l*13.)))*step(l,.36)*uLamp*mix(.30,(1.-fr)*.38,smoothstep(2.,.5,px));}
  else if(pt==9&&wall>.5){vec2 g=vec2(uv.x/3.4,uv.y/3.1),f=fract(g);ivec2 id=ivec2(floor(g))+900;vec2 q=(f-vec2(.5,.5))*vec2(3.4,3.1);float w=smoothstep(px*.6,-px*.6,max(abs(q.x)-1.1,abs(q.y)-.85));float sl=smoothstep(.16+px,.16-px,f.y*3.1);w=mix(.28,w,k);a=mix(a,a*1.2,sl*k);a=mix(a,vec3(.035,.05,.065),w);R=mix(R,.09,w);float l=hash2(id,int(sd));em=vec3(1.,.72,.42)*step(l,.38)*uLamp*w*mix(.5,.35,k);}
  else if(pt==8){float x=vO.x;a=vec3(.055,.056,.06)*(.8+.4*ns.g);float ln=cr(x,3.6,.08,px*.5)*step(.5,fract(vO.z/12.));a=mix(a,vec3(.6),ln*.8*k);
      float ln2=floor(x/3.6),dir=x>0.?1.:-1.;float z=vO.z*dir+uTime*(17.+hash2(ivec2(int(ln2)+50,3),1)*9.),c=floor(z/17.);float h=hash2(ivec2(int(ln2)+50,int(c)+90000),7);vec2 q=vec2(fract(x/3.6)*3.6-1.8,(fract(z/17.)-.5)*17.);float car=step(h,.55)*smoothstep(px,-px,max(abs(q.x)-.9,abs(q.y)-2.2));vec3 cc=h<.2?vec3(.62):h<.34?vec3(.04):h<.44?vec3(.35,.04,.03):vec3(.12,.18,.32);a=mix(a,cc,car*step(an.x,.5));R=mix(R,.3,car);
      em=uLamp*car*(q.y*1.>0.?vec3(1.,.9,.7):vec3(1.,.06,.02))*3.;em+=uLamp*vec3(1.,.62,.28)*.05;}
  else if(pt==5){float l=max(cr(uv.y,4.,.03,px),cr(uv.x,3.,.03,px));a*=1.-l*.25*k;a*=1.-.22*smoothstep(.5,.8,ns.a);vec2 kb=floor(uv/vec2(3.,4.)+.5);vec4 q1=texture(uNoise,uv*.61);a*=mix(1.,(.88+.22*hash2(ivec2(kb)+700,4))*(.80+.4*q1.g),k);R=clamp(R+(q1.r-.5)*.25,.1,1.);N=normalize(N+vec3(q1.r-.5,q1.b-.5,q1.a-.5)*.10*k);}
  else if(pt==6){float l=cr(an.y>.75?uv.x:uv.y,.22,.012,px);a*=1.-l*.5*k;a*=.8+.4*texture(uNoise,uv*vec2(.02,.4)).g;{/* tahta tahta ton farkı, damar, dökülen boya, bindirme payı */float ty=an.y>.75?uv.x:uv.y,tx=an.y>.75?uv.y:uv.x,ti=floor(ty/.22),tf=fract(ty/.22),bo=floor(tx/2.6+hash2(ivec2(int(ti)+900,2),1)*3.),h=hash2(ivec2(int(ti)+900,int(bo)+900),5);vec4 q1=texture(uNoise,vec2(tx*.16+h*7.,ty*2.1)),q2=texture(uNoise,uv*.37+h);a*=mix(1.,.84+.30*h,k);a*=mix(1.,.80+.42*q1.g,yk);a=mix(a,vec3(.215,.175,.135)*(.6+.8*q1.r),yk*wall*smoothstep(.69,.76,q2.a*.62+q1.a*.42)*.65);a*=1.-smoothstep(.45,1.,tf)*.16*k;N=normalize(N+vec3(0.,wall*(tf-.5)*-.16,0.)*k+vec3(q1.r-.5,q1.a-.5,q1.b-.5)*.16*yk);R=clamp(R+.10+(q1.r-.5)*.3,.2,1.);}}
  else if(pt==10&&wall>.5){vec2 g=vec2(uv.x/2.3,(uv.y-.6)/3.3),f=fract(g);vec2 q=(f-vec2(.5,.46))*vec2(2.3,3.3);float w=smoothstep(px*.6,-px*.6,max(abs(q.x)-.52,abs(q.y)-1.02)),fr=smoothstep(px*.6,-px*.6,max(abs(q.x)-.72,abs(q.y)-1.22))-w;a*=1.-.22*cr(uv.y,.24,.015,px)*k;a=mix(a,vec3(.62),fr*mix(.4,1.,k));a=mix(a,vec3(.03,.04,.05),w*mix(.7,1.,k));R=mix(R,.12,w);float h=hash2(ivec2(floor(g))+300,int(sd));em=vec3(1.,.70,.38)*w*uLamp*.7*step(h,.5);}
  else if(pt==11){vec2 d=normalize(vM.xz+vec2(1e-4)),t=vec2(-d.y,d.x);float u=dot(vO.xz,t),s=dot(vO.xz,d);a*=mix(1.,.70+.42*abs(sin(u*9.)),k)*mix(1.,.84+.22*fract(s*2.4),k)*(.72+.5*ns.a);N=normalize(N+vec3(t.x,0.,t.y)*cos(u*9.)*.22*k);R=.86;}
  else if(pt==13){ /* tribün: koltuk sıraları ve kıpırdayan seyirci; vurulunca boşalır */
    vec3 ko=mix(a,a*.6,step(.5,fract(vO.y*1.25))*k);vec2 g=vec2(atan(vO.z,vO.x)*length(vO.xz)*.0+atan(vO.z,vO.x)*floor(length(vO.xz)/9.)*9./.62,vO.y*1.6);ivec2 id=ivec2(floor(g))+2000;float h=hash2(id,2),h2=hash2(id,5);vec2 f=fract(g);f.y-=.10*step(.6,h2)*abs(sin(uTime*(3.+3.*h)+h2*20.));
    vec3 t=h2<.46?a*1.7+.03:h2<.66?vec3(.62,.60,.56):h2<.8?vec3(.03,.033,.04):h2<.9?vec3(.30,.05,.04):vec3(.10,.17,.30);float bd=smoothstep(.40,.34,abs(f.x-.5)+max(0.,f.y-.45)*.8)*step(f.y,.62)*step(.06,f.y),hd=smoothstep(.17,.13,length((f-vec2(.5,.74))*vec2(1.,1.25)));vec3 s=mix(mix(ko,t,bd),vec3(.36,.22,.15),hd);
    float dl=step(h,.86)*(1.-smoothstep(.02,.25,scar(vP)));a=mix(ko,mix(t*.62+ko*.25+vec3(.05,.03,.02),s,smoothstep(.30,.06,px)),dl);R=.9;em=a*(.16+.30*uLamp);}
  else if(pt==14){ivec3 id=ivec3(floor(vO/vec3(2.5,2.6,12.4)))+400;float h=hash2(id.xy+id.z*31,int(vT.w));a=(.5+.5*cos(6.283*(h*3.+vec3(0,.33,.67))));a=mix(vec3(dot(a,vec3(.33))),a,.55)*.30+.02;float l=max(cr(uv.x,an.x>an.z?12.4:2.5,.05,px),cr(uv.y,2.6,.05,px));a*=1.-l*.7*k;a*=.85+.15*sin((an.x>an.z?vO.z:vO.x)*18.)*k;}
  else if(pt==15){a=mix(vec3(.06,.13,.03),vec3(.09,.18,.045),step(.5,fract(vO.z/11.)));float l=max(cr(vO.x,68.,.08,px)*step(abs(vO.z),52.5),max(cr(vO.z,105.,.08,px)*step(abs(vO.x),34.),smoothstep(.1+px,.1-px,abs(length(vO.xz)-9.15))));l=max(l,smoothstep(.1+px,.1-px,abs(vO.z))*step(abs(vO.x),34.));a=mix(a,vec3(.7),l);em=a*(.42+.55*uLamp);}
  else if(pt==16){ /* kumaş: kırışık ve dokuma */ vec3 q=vO*vec3(5.,3.2,5.);float w0=texture(uNoise,q.xy+q.z*.6).r,w1=texture(uNoise,q.xy+q.z*.6+vec2(.03,0)).r,w2=texture(uNoise,q.xy+q.z*.6+vec2(0,.03)).r;N=normalize(N+vec3(w1-w0,w2-w0,w1-w2)*1.6*k);a*=.70+.55*w0;a*=1.-.18*step(.5,fract((vO.y+vO.x)*260.))*smoothstep(.002,.0006,px);R=.95;ao*=.72+.4*w0;}
  else if(pt==17){ /* ten */ float n=texture(uNoise,vO.xy*7.+vO.z*5.).r;a*=.86+.26*n;a=mix(a,a*vec3(1.18,.82,.78),smoothstep(.5,.8,texture(uNoise,vO.zy*3.).a)*.5);R=.46+.15*n;em+=a*uSunC*.05*sat(.4-dot(N,uSun))*sat(.6+dot(N,uSun));}
  else if(pt==19){ /* saç: tel tel */ float n=texture(uNoise,vec2(atan(vO.x,vO.z+.02)*2.6,vO.y*.9)).r,n2=texture(uNoise,vec2(atan(vO.x,vO.z+.02)*9.,vO.y*1.6)).a;a*=.45+1.1*n*n2*1.7;N=normalize(N+vec3(n2-.5,0.,n-.5)*.9);R=.5;}
  else if(pt==18){ /* kaymaz güverte: iz, yağ, lastik */ float l=max(cr(uv.y,9.,.035,px),cr(uv.x,3.,.025,px));a*=.80+.34*ns.a;a*=1.-l*.30*k;a*=1.-.40*smoothstep(.55,.85,texture(uNoise,uv*vec2(.31,.021)).r);a=mix(a,a*.55,smoothstep(.66,.8,nl.g)*.6);R=mix(.95,.6,smoothstep(.62,.8,nl.a));N=normalize(N+vec3(ns.g-.5,0.,ns.b-.5)*.10);}
  /* anıt aydınlatması: aşağıdan vuran sıcak ışık */
  if(uLamp>.001&&pt>=1&&pt<=3){float up=.55+.45*sat(.35-N.y);em+=a*vec3(1.,.70,.36)*uLamp*(pt==3?.26:.62)*up*(.62+.76*ns.b);}
  em+=vC.a*vC.rgb*uLamp*uGlow;
  {float s=scar(P);a*=1.-s*.93;em*=1.-s;R=mix(R,1.,s);m*=1.-s;}
  R=mix(R,R*.5,uWet*smoothstep(.3,.9,N.y));if(!gl_FrontFacing)N=-N;
  float sh=shadow(P,N)*cloudSh(P);O=vec4(air(lit(P,N,V,a,R,m,ao,sh)+em,P),uSelf);}`;
const G={uGlow:{value:6},uSelf:{value:1}};
export const solidMat=mat(VS,FS,{u:G,side:T.DoubleSide}),instMat=mat(VS,FS,{u:G,def:{INST:1},side:T.DoubleSide});
export const shSolid=mat('void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','void main(){O=vec4(1);}',{colorWrite:false,side:T.DoubleSide});
export const shInst=mat('in vec4 iA,iB;void main(){float c=cos(iA.w),s=sin(iA.w);vec3 p=position*iB.x;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}','void main(){O=vec4(1);}',{colorWrite:false,side:T.DoubleSide});
/* çarpışma listesi: dünya konumunda bir nokta/küre hangi katıya değiyor */
export function hitTest(L,x,y,z,r,o){for(const h of L){if(h.R!==undefined){const dx=x-h.cx,dz=z-h.cz;if(dx*dx+dz*dz>(h.R+r+90)**2)continue}
    let d;if(h.t===2){const a=h.A,b=h.B,ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*ux+(y-a.y)*uy+(z-a.z)*uz)/(ux*ux+uy*uy+uz*uz)));d=Math.hypot(x-a.x-ux*t,y-a.y-uy*t,z-a.z-uz*t)-h.a}
    else{const e=h.I,X=e[0]*x+e[4]*y+e[8]*z+e[12]-h.x,Y=e[1]*x+e[5]*y+e[9]*z+e[13]-h.y,Z=e[2]*x+e[6]*y+e[10]*z+e[14]-h.z,v=Math.max(-Y,Y-h.h);const u=h.t?Math.hypot(X,Z)-h.a:Math.max(Math.abs(X)-h.a,Math.abs(Z)-h.b);d=u>0||v>0?Math.hypot(Math.max(u,0),Math.max(v,0)):Math.max(u,v)}
    if(d<o.d){o.d=d;o.h=h}}return o.d<r}
export function bakeHits(L,mw){for(const h of L){const M=new T.Matrix4().multiplyMatrices(mw,h.M);if(h.t===2){h.A=new T.Vector3(...h.p).applyMatrix4(M);h.B=new T.Vector3(...h.q).applyMatrix4(M);h.cx=(h.A.x+h.B.x)/2;h.cz=(h.A.z+h.B.z)/2;h.R=h.A.distanceTo(h.B)/2+h.a}else{const c=new T.Vector3(h.x,h.y,h.z).applyMatrix4(M);h.cx=c.x;h.cz=c.z;h.R=Math.hypot(h.a,h.b||h.a)*Math.max(1,M.getMaxScaleOnAxis());h.I=M.clone().invert().elements}delete h.M}return L}
