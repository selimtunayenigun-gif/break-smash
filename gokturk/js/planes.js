// Uçaklar: gerçek ölçülerden kesit kesit modellenir. Gövde eğrisel kesitlerle, kanatlar gerçek kanat profiliyle, kumanda yüzeyleri ayrı ayrı hareketli.
import * as T from './lib/three.module.min.js';
import {U,mat,mats} from './glsl.js';
import {Build,shSolid,subdivide} from './build.js';
import {clamp,rng,smooth} from './map.js';
import {disk} from './kokpit.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
/* desen kodları (mt.z): 0 ana boya, 1 sabit renk, 2 kanopi camı, 3 egzoz metali, 4 lastik, 5 ışık, 6 ikinci boya, 7 pilot kumaşı */
const PT={main:0,fix:1,glass:2,noz:3,tire:4,lamp:5,sec:6,cloth:7};
const cat=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
/* istasyonlar [z, yarı genişlik, üst, alt, en geniş yer, üst köşelilik, alt köşelilik] */
function st(S,z){let i=0;while(i<S.length-2&&z>S[i+1][0])i++;const p=S[Math.max(0,i-1)],a=S[i],b=S[i+1],q=S[Math.min(S.length-1,i+2)],t=clamp((z-a[0])/(b[0]-a[0]));return[1,2,3,4,5,6].map(k=>{const v=cat(p[k]??2,a[k]??2,b[k]??2,q[k]??2,t),lo=Math.min(a[k]??2,b[k]??2),hi=Math.max(a[k]??2,b[k]??2),m=(hi-lo)*.12;return clamp(v,lo-m,hi+m)})}
const pt=(s,a)=>{const c=Math.cos(a),n=Math.sin(a),[w,yt,yb,yc,nt,nb]=s,e=2/(n>=0?nt:nb);return[w*Math.sign(c)*Math.abs(c)**e,yc+(n>=0?yt-yc:yc-yb)*Math.sign(n)*Math.abs(n)**e]};
function hull(b,S,o={}){const z0=S[0][0],z1=S[S.length-1][0],nv=o.nv||56,nu=o.nu||22,zz=v=>{const t=v;return z0+(z1-z0)*(o.nose?t**1.35:t)};
  const mk=(a0,a1)=>b.sheet(nu,nv,(u,v)=>{const s=st(S,zz(v)),p=pt(s,a0+(a1-a0)*u);return[p[0],p[1],zz(v)]});
  if(o.chine){mk(0,Math.PI);mk(Math.PI,Math.PI*2)}else b.sheet(nu*2,nv,(u,v)=>{const s=st(S,zz(v)),p=pt(s,u*Math.PI*2);return[p[0],p[1],zz(v)]},{wrap:1})}
const NACA=x=>5*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1015*x**4);
/* kanat: kesitler [x,y,zHücum,veter,kalınlık,burulma]; c0..c1 veter aralığı */
function foil(b,A,B,c0=0,c1=1,n=9,side=1,cap=[0,0]){const N=n*2,ev=(P,k)=>{const up=k<=n?1:-1,i=k<=n?k/n:(N-k)/n,q=.5-.5*Math.cos(i*Math.PI),x=c0===0?q*c1:c0+(c1-c0)*i,t=NACA(clamp(x))*P[4]*P[3];return[P[0],P[1],P[2]+x*P[3],t*up]};
  const vn=P=>P[5]||[0,1,0];const f=(u,v)=>{const k=Math.round(u*N),a=ev(A,k),c=ev(B,k),na=vn(A),nb=vn(B),m=(i)=>a[i]+(c[i]-a[i])*v,t=m(3),n0=na.map((q,i)=>q+(nb[i]-q)*v);return[side*(m(0)+n0[0]*t),m(1)+n0[1]*t,m(2)+n0[2]*t]};
  // k=0 ve k=N arka/ön uçta birleşir; üst yüz 0..n, alt yüz n..N
  b.sheet(n,1,(u,v)=>f(u*.5,v),{inv:side>0});b.sheet(n,1,(u,v)=>f(1-u*.5,v),{inv:side<0});
  if(c0>0)b.sheet(1,1,(u,v)=>{const a=f(0,v),c=f(1,v);return a.map((q,i)=>q+(c[i]-q)*u)},{inv:side>0});if(c1<1)b.sheet(1,1,(u,v)=>{const a=f(.5,v),c=f(.5,v);const k=n,A1=ev(A,k),B1=ev(B,k);const m=i=>A1[i]+(B1[i]-A1[i])*v,na=vn(A),nb=vn(B),n0=na.map((q,i)=>q+(nb[i]-q)*v),t=m(3)*(1-2*u);return[side*(m(0)+n0[0]*t),m(1)+n0[1]*t,m(2)+n0[2]*t]},{inv:side<0});
  for(const e of[0,1])if(cap[e])b.sheet(n,1,(u,v)=>{const a=f(u*.5,e),c=f(1-u*.5,e);return a.map((q,i)=>q+(c[i]-q)*v)},{inv:(side>0)!==(e>0)})}
const mix=(A,B,t)=>A.map((v,i)=>i===5?v:v+(B[i]-v)*t);
/* çift kanat; flaps: [[v0,v1,oran,ad]] ayrı parça olarak döner */
function wing(b,P,flaps=[],o={}){const parts=[];for(const s of o.one?[1]:[1,-1]){for(let i=0;i<P.length-1;i++){const F=flaps.filter(f=>(f[4]||0)===i).sort((x,y)=>x[0]-y[0]);let v=0;const A=P[i],B=P[i+1];for(const f of F){if(f[0]>v)foil(b,mix(A,B,v),mix(A,B,f[0]),0,1,9,s,[v===0&&i===0,1]);const a=mix(A,B,f[0]),c=mix(A,B,f[1]);foil(b,a,c,0,1-f[2],9,s);
        const h=1-f[2],pa=V(s*a[0],a[1],a[2]+h*a[3]),pb=V(s*c[0],c[1],c[2]+h*c[3]),q=new Build();q.C=[...b.C];q.m4=[...b.m4];q.at(-pa.x,-pa.y,-pa.z,0);foil(q,a,c,h+.004,1,4,s,[1,1]);parts.push({b:q,p:pa,ax:pb.sub(pa).normalize().multiplyScalar(s),n:f[3],s});v=f[1]}
      if(v<1)foil(b,mix(A,B,v),B,0,1,9,s,[v>0,i===P.length-2])}}return parts}
/* bütünüyle dönen kuyruk */
function slab(P,n,ref,paint){const r=[];for(const s of[1,-1]){const q=new Build();q.C=[...ref.C];q.m4=[...ref.m4];const p=V(s*P[0][0],P[0][1],P[0][2]+P[0][3]*.55);q.at(-p.x,-p.y,-p.z,0);foil(q,P[0],P[1],0,1,9,s,[1,1]);r.push({b:q,p,ax:V(1,0,0),n,s})}return r}
/* kesitlerden kutu kanal: hava alıkları */
function duct(b,sec,dark=1){for(const s of[1,-1]){for(let i=0;i<sec.length-1;i++){const[A,za]=[sec[i].p,sec[i].z],[B,zb]=[sec[i+1].p,sec[i+1].z],n=A.length;for(let k=0;k<n;k++){const m=(k+1)%n,az=sec[i].dz||A.map(()=>0),bz=sec[i+1].dz||B.map(()=>0);const f=[[s*A[k][0],A[k][1],za+az[k]],[s*B[k][0],B[k][1],zb+bz[k]],[s*B[m][0],B[m][1],zb+bz[m]],[s*A[m][0],A[m][1],za+az[m]]];b.quad(...(s>0?f:f.reverse()))}}
    if(dark){const c=[...b.C],m=[...b.m4];b.s('#050607',.9,0,PT.fix);const A=sec[0],k=A.p.length,cx=A.p.reduce((q,v)=>q+v[0],0)/k,cy=A.p.reduce((q,v)=>q+v[1],0)/k,az=A.dz||A.p.map(()=>0),f=A.p.map((v,i)=>[s*(cx+(v[0]-cx)*.88),cy+(v[1]-cy)*.88,A.z+az[i]+.02]);if(k===4)b.quad(...(s>0?f:f.slice().reverse()));else{b.nm();const i0=f.map(v=>b.v(v,[0,0,-1]));for(let i=1;i<k-1;i++)b.t(i0[0],i0[i],i0[i+1])}b.C=c;b.m4=m}}}
const paint=(b,k='main',r=.42,m=.12)=>b.s('#9aa3aa',r,m,PT[k]),fix=(b,c,r=.5,m=0)=>b.s(c,r,m,PT.fix);
/* konverjan lüle: yapraklı */
function nozzle(b,x,y,z,r,L,re){b.at(x,y,z,0,q=>{q.s('#4a4643',.38,.9,PT.noz);const n=30;q.sheet(n*2,10,(u,v)=>{const a=-u*Math.PI*2,k=r+(re-r)*Math.pow(v,1.4),w=1+.022*(Math.round(u*n*2)%2?1:-1)*(v>.1?1:0);return[Math.cos(a)*k*w,Math.sin(a)*k*w,v*L]},{wrap:1});q.s('#1a1614',.7,.6,PT.noz);q.sheet(36,6,(u,v)=>{const a=u*Math.PI*2,k=re*.96+(r*.72-re)*v;return[Math.cos(a)*k,Math.sin(a)*k,L-.01-v*L*1.05]},{wrap:1});q.s('#0a0807',.9,.2,PT.noz).sheet(24,1,(u,v)=>{const a=-u*Math.PI*2,k=r*.7*(1-v)+.001;return[Math.cos(a)*k,Math.sin(a)*k,-L*.05]},{wrap:1,inv:1})})}
/* bayrak: ince üçgenlerle, doku kullanmadan keskin */
function flag(b,x,y,z,ry,h,rx=0,rz=0,flip=1){const w=h*1.5;b.at(x,y,z,ry,q=>{q.s('#c8102e',.5,.05,PT.fix);const Q=(P,s)=>q.quad(...(s>0?P:P.slice().reverse()));for(const s of[1]){Q([[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],s);q.s('#f7f6f2',.5,.05,PT.fix);const cx=-w*.5+h*.5,r=h*.25,e=.004;
      const c2=cx+h*.0625,r2=h*.2,n=22,ang=Math.acos(clamp((r*r+.0625*.0625*h*h-r2*r2)/(2*r*.0625*h),-1,1)),a2=Math.PI-Math.acos(clamp((r2*r2+.0625*.0625*h*h-r*r)/(2*r2*.0625*h),-1,1));for(let i=0;i<n;i++){const A=k=>{const a=ang+(2*Math.PI-2*ang)*k/n;return[(cx+Math.cos(a)*r)*1,Math.sin(a)*r,e]},B=k=>{const a=a2+(2*Math.PI-2*a2)*k/n;return[c2+Math.cos(a)*r2,Math.sin(a)*r2,e]};Q([A(i),A(i+1),B(i+1),B(i)],1)}
      const sx=cx+h*.0625-r2+h*.333+h*.125*.3,sr=h*.125;for(let i=0;i<5;i++){const a=Math.PI+i*Math.PI*.4,p=(t,k)=>[sx+Math.cos(t)*sr*k,Math.sin(t)*sr*k,e*1.4];Q([[sx,0,e*1.4],p(a-.628,.382),p(a,1),p(a+.628,.382)],1)}}},flip,1,1,rx,rz)}
const roundel=(b,x,y,z,r,rx,rz=0)=>b.at(x,y,z,0,q=>{for(const[k,c,e]of[[1,'#c8102e',0],[.72,'#f7f6f2',.003],[.44,'#c8102e',.006]]){q.s(c,.5,.05,PT.fix);q.nm();const o=q.v([0,0,e],[0,0,1]);let p=0;for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,j=q.v([Math.cos(a)*r*k,Math.sin(a)*r*k,e],[0,0,1]);if(i)q.t(o,p,j);p=j}}},1,1,1,rx,rz);
/* iniş takımı: amortisör strok yaptıkça kısalır; ayrı parça */
function gear(o){const r=[];for(const g of o){const b=new Build(.9),R=g.r,w=g.w||R*.42,L=g.L;b.s('#c9cdd0',.3,.8,PT.fix).cyl(R*.17,R*.17,L*.72,10,0,-L*.6,0);b.s('#e9ecee',.15,1,PT.fix).cyl(R*.11,R*.11,L*.5,10,0,-L,0);b.s('#8f979c',.4,.7,PT.fix).tube([[0,-L*.45,0],[0,-L*.05,L*.42*(g.z<0?1:-1)]],R*.08,6);
    const n=g.n||1;for(let i=0;i<n;i++)for(const s of g.twin?[-1,1]:[g.side||0]){const x=s*(g.twin?w*.9:w*.75),z=(i-(n-1)/2)*R*2.25;b.at(x,-L,z,0,q=>{q.at(0,0,0,0,e=>{e.s('#15171a',.92,0,PT.tire).lathe([[R*.55,-w/2],[R*.92,-w/2],[R,-w*.28],[R,w*.28],[R*.92,w/2],[R*.55,w/2]],22,0,0,0);e.s('#d6d9db',.35,.8,PT.fix).lathe([[0,-w*.35],[R*.56,-w*.42],[R*.56,w*.42],[0,w*.35]],16)},1,1,1,0,Math.PI/2)})}
    r.push({...g,b})}return r}
const missile=(b,x,y,z,L,r,c='#e7e8e4',tip='#7d8285')=>b.at(x,y,z,0,q=>{q.s(c,.45,.1,PT.fix).at(0,0,0,0,e=>e.lathe([[r,-L*.5],[r,L*.36],[r*.8,L*.42]],12),1,1,1,-Math.PI/2);q.s(tip,.3,.2,PT.fix).at(0,0,0,0,e=>e.lathe([[r*.82,L*.41],[r*.55,L*.47],[0,L*.5]],12),1,1,1,-Math.PI/2);q.s(c,.45,.1,PT.fix);for(let i=0;i<4;i++)q.at(0,0,0,0,e=>{e.box(.012,r*2.6,L*.09,0,r*.8,L*.44);e.box(.012,r*1.9,L*.05,0,r*.8,-L*.24)},1,1,1,0,i*Math.PI/2+Math.PI/4)});
const pylon=(b,x,y,z,h,l)=>{paint(b);b.box(.09,h,l,x,y-h,z,1,1)};
/* pilot ve koltuk */
function pilot(b,x,y,z,s=1){b.at(x,y-.17,z,0,q=>{q.s('#1c1f22',.9,0,PT.fix).box(.42,.78,.12,0,-.45,.34,.8,1);q.s('#4d5240',.95,0,PT.cloth);q.lathe([[.15,-.42],[.21,-.25],[.22,-.05],[.16,.1],[.08,.15]],12,0,0,.1);for(const e of[-1,1])q.tube([[e*.21,.02,.08],[e*.27,-.2,-.04],[e*.18,-.3,-.32]],.055,7);q.s('#e8e8e2',.25,.1,PT.fix).lathe([[.06,-.02],[.14,.03],[.165,.13],[.14,.24],[.07,.3],[0,.31]],16,0,.15,.08);q.s('#0b0d12',.05,.6,PT.fix).at(0,.29,.02,0,e=>e.dome(.15,.1,0,0,0,12,4),1,1,1,-1.35);q.s('#22262a',.6,0,PT.fix).tube([[0,.17,-.09],[0,.05,-.12],[.05,-.12,-.06]],.045,6)},s)}
function canopy(b,z0,z1,w,y0,h,o={}){const n=26,k=o.k||.8;const f=(u,v,e=0)=>{const a=u*Math.PI,t=v,p=Math.pow(Math.sin(Math.PI*Math.pow(t,k)),.72),W=(w+e)*Math.max(p,.02),Hh=(h+e)*Math.max(p,.0);return[Math.cos(a)*W,y0+Math.sin(a)*Hh-.02,z0+(z1-z0)*t]};b.s(o.c||'#2a2417',.04,.0,PT.glass).sheet(18,n,(u,v)=>f(u,v));for(const t of o.fr||[.3]){b.s('#30363b',.5,.4,PT.fix);const P=[];for(let i=0;i<=14;i++)P.push(f(i/14,t,.012));b.tube(P,.026,5)}b.s('#30363b',.5,.4,PT.fix);for(const s of[0,1]){const P=[];for(let i=1;i<n;i++)P.push(f(s,i/n,.012));b.tube(P,.025,5)}}
const lamp=(b,x,y,z,c,r=.07)=>b.s(c,.3,0,PT.lamp,1).lathe([[0,-r],[r,0],[0,r]],8,x,y,z);
const prop=(n,R,w=.2,c='#1b1d20',sw=0)=>{const b=new Build();for(let i=0;i<n;i++)b.at(0,0,0,0,q=>{q.s(c,.45,.2,PT.fix).sheet(2,12,(u,v)=>{const r=.12*R+v*R*.88,ww=w*(.55+1.1*Math.sin(Math.PI*Math.min(1,v*.86+.12)))*(v>.94?.6:1),a=.95-.62*v;return[(u-.5)*ww*Math.cos(a)+sw*v*v*R,r,(u-.5)*ww*Math.sin(a)]});q.s('#e2b21c',.5,0,PT.fix).sheet(1,1,(u,v)=>{const r=R*(.93+v*.06);const a=.34;return[(u-.5)*w*.62*Math.cos(a)+sw*.9*R,r,(u-.5)*w*.62*Math.sin(a)-.006]})},1,1,1,0,i/n*Math.PI*2);return b};

/* ================= UÇAK TANIMLARI ================= */
const DEF={
  kaan(b,o){paint(b);const S=[[-10.5,.02,.03,-.02,0,1.8,1.8],[-9.7,.36,.27,-.24,0,1.7,1.8],[-8.2,.74,.60,-.52,0,1.55,1.8],[-6.6,1.02,.86,-.72,.02,1.5,1.9],[-4.8,1.30,.98,-.86,.08,1.5,2.3],[-3,1.75,1.05,-.96,.16,1.7,3],[-1,2.1,1.10,-1.0,.2,2.1,4],[2,2.2,1.06,-1.0,.2,2.4,4.2],[5,2.12,.95,-.88,.16,2.8,4],[7.4,1.86,.76,-.68,.1,3.2,4],[8.6,1.6,.55,-.52,.05,3.2,3.2]];hull(b,S,{chine:1,nose:1,nv:72});
    paint(b,'sec',.5).sheet(20,10,(u,v)=>{const z=-10.52+v*1.7,s=st(S,Math.max(z,-10.5)),p=pt(s,u*Math.PI*2);return[p[0]*1.004,p[1]*1.004,z]},{wrap:1});paint(b);
    duct(b,[{z:-3.9,p:[[1.28,.42],[1.45,-.78],[2.28,-.62],[2.12,.36]],dz:[.55,.2,-.35,0]},{z:-2.2,p:[[1.2,.62],[1.35,-.9],[2.36,-.78],[2.26,.42]]},{z:.8,p:[[1.1,.7],[1.2,-.98],[2.36,-.92],[2.3,.4]]},{z:4,p:[[1,.6],[1,-.9],[2.12,-.8],[2.1,.3]]}]);
    const W=[[1.75,.22,-2.5,8.3,.050],[7.0,.05,3.05,1.95,.040]];const parts=[...wing(b,W,[[.06,.52,.20,'flap'],[.55,.94,.22,'ail']])];wing(b,[[.95,.12,-6.4,4.4,.018],[1.85,.2,-2.6,.6,.05]]);
    parts.push(...slab([[1.95,.02,6.35,3.7,.045],[4.85,-.02,9.15,1.35,.035]],'elev',b));const vn=[.89,-.45,0];parts.push(...wing(b,[[1.62,.72,4.0,4.1,.05,vn],[2.98,3.42,7.0,1.65,.035,vn]],[[.12,.86,.28,'rud']]));
    for(const s of[-1,1])nozzle(b,s*.84,.0,8.2,.70,1.75,.52);paint(b).box(.5,.18,2.4,0,-.12,7.6,.7,1);
    canopy(b,-7.35,-3.5,.50,.62,.78,{fr:[.36],c:'#3b2c12'});pilot(b,0,1.02,-5.55,.92);fix(b,'#14171a',.8).box(.7,.12,.5,0,.92,-6.42);fix(b,'#9fd8c0',.05).box(.2,.2,.01,0,1.02,-6.36);
    fix(b,'#1a1d20',.12,.5).lathe([[0,-.12],[.13,-.06],[.13,.02]],10,0,.66,-8.0);for(const s of[-1,1]){flag(b,s*2.52,2.05,6.55,s*Math.PI/2,.62,0,0,s>0?-1:1);}
    for(const s of[-1,1]){lamp(b,s*7.02,.05,3.6,s>0?'#19ff5a':'#ff2a20');missile(b,s*4.2,-.42,2.6,3.3,.09);pylon(b,s*4.2,.0,2.6,.34,1.6);missile(b,s*5.7,-.32,3.4,3.0,.08);pylon(b,s*5.7,.0,3.4,.24,1.2)}
    roundel(b,-4.4,.27,2.6,.55,-Math.PI/2);roundel(b,4.4,.27,2.6,.55,-Math.PI/2);
    return{parts,gear:gear([{x:0,y:-.75,z:-5.6,L:1.25,r:.30,twin:1,w:.18},{x:1.5,y:-.8,z:1.6,L:1.25,r:.46,side:1},{x:-1.5,y:-.8,z:1.6,L:1.25,r:.46,side:-1}]),jets:[[-.84,0,9.9,.5],[.84,0,9.9,.5]],guns:[[.95,.35,-4.6]],eye:[0,1.42,-5.75],tips:[[7,.05,4.6],[-7,.05,4.6]],text:[['KAAN',1.5,-.02,-5.3,.42]]}},
  kizilelma(b){paint(b);const S=[[-7.35,.02,.03,-.02,.0,1.8,2],[-6.7,.36,.24,-.17,0,1.6,2.2],[-5.3,.70,.62,-.36,0,1.5,2.6],[-3.6,.94,.98,-.52,.03,1.55,3],[-1.6,1.18,1.08,-.64,.08,1.7,3.6],[1,1.28,1.02,-.68,.1,2,4],[3.6,1.18,.9,-.62,.09,2.4,4],[5.4,.9,.74,-.54,.06,2.4,3.2],[6.3,.68,.62,-.5,.05,2.2,2.4]];hull(b,S,{chine:1,nose:1,nv:66});
    duct(b,[{z:-2.7,p:[[.82,.52],[.86,-.42],[1.42,-.30],[1.34,.40]],dz:[.4,.1,-.25,0]},{z:-1.2,p:[[.8,.62],[.84,-.52],[1.48,-.42],[1.42,.46]]},{z:1.6,p:[[.7,.62],[.7,-.6],[1.42,-.5],[1.36,.4]]},{z:4,p:[[.6,.5],[.6,-.55],[1.1,-.45],[1.08,.3]]}]);
    const parts=[...wing(b,[[1.05,.02,-2.1,7.2,.045],[5.0,-.02,3.95,1.15,.035]],[[.05,.52,.17,'flap'],[.55,.95,.26,'ail']])];parts.push(...slab([[.98,.22,-4.35,2.05,.045],[2.65,.24,-2.75,.75,.035]],'can',b));const vn=[.93,-.37,0];parts.push(...wing(b,[[.98,.58,2.7,3.1,.05,vn],[1.86,2.72,4.75,1.35,.035,vn]],[[.1,.85,.3,'rud']]));
    nozzle(b,0,.05,5.9,.64,1.4,.47);fix(b,'#101316',.06,.6).lathe([[0,-.20],[.17,-.13],[.19,0],[.16,.08]],14,0,-.34,-5.5);fix(b,'#c9cdd0',.3,.8).at(0,.01,-7.3,0,q=>q.lathe([[.022,0],[.012,.9],[0,.92]],6),1,1,1,-Math.PI/2);
    for(const s of[-1,1]){flag(b,s*1.60,1.75,4.62,s*Math.PI/2,.58,0,0,s>0?-1:1);lamp(b,s*5.02,-.02,4.3,s>0?'#19ff5a':'#ff2a20');missile(b,s*2.7,-.40,1.7,2.9,.08);pylon(b,s*2.7,0,1.7,.3,1.4);missile(b,s*3.8,-.34,2.6,2.6,.075);pylon(b,s*3.8,0,2.6,.24,1.1);roundel(b,s*3.0,.2,2.2,.42,-Math.PI/2)}
    return{parts,gear:gear([{x:0,y:-.45,z:-4.0,L:1.05,r:.24,twin:1,w:.14},{x:1.05,y:-.5,z:1.2,L:1.05,r:.36,side:1},{x:-1.05,y:-.5,z:1.2,L:1.05,r:.36,side:-1}]),jets:[[0,.05,7.25,.46]],guns:[[.6,.1,-4.6]],eye:[0,1.0,-4.4],tips:[[5,0,4.6],[-5,0,4.6]],text:[['KIZILELMA',1.02,.0,-3.6,.26]]}},
  hurjet(b){paint(b);const S=[[-6.8,.02,.02,-.03,-.02,2,2],[-6.2,.24,.18,-.24,-.03,2,2],[-4.9,.47,.42,-.46,-.05,2,2],[-3.4,.62,.62,-.62,-.05,2,2.2],[-1.6,.78,.78,-.70,0,2.1,2.8],[.6,.92,.88,-.74,.05,2.4,3],[3,.88,.82,-.70,.05,2.4,3],[5.0,.66,.66,-.58,.03,2.2,2.3],[5.6,.56,.58,-.52,.03,2.1,2.1]];hull(b,S,{nose:1,nv:64});
    duct(b,[{z:-2.35,p:[[.72,.42],[.74,-.50],[1.26,-.40],[1.22,.36]],dz:[.25,.1,-.1,0]},{z:-1,p:[[.66,.5],[.7,-.6],[1.30,-.5],[1.26,.42]]},{z:1.4,p:[[.5,.56],[.5,-.66],[1.18,-.52],[1.12,.42]]},{z:3.8,p:[[.4,.5],[.4,-.6],[.85,-.42],[.82,.32]]}]);
    const parts=[...wing(b,[[1.05,.18,-1.0,3.7,.055],[4.9,.14,1.45,1.2,.042]],[[.05,.5,.22,'flap'],[.53,.95,.24,'ail']])];wing(b,[[.62,.2,-4.0,3.2,.02],[1.12,.2,-1.0,.5,.05]]);parts.push(...slab([[.6,.02,4.25,2.0,.05],[2.65,.0,5.6,.85,.04]],'elev',b));
    parts.push(...wing(b,[[0,.68,2.0,3.5,.05,[1,0,0]],[0,3.45,4.65,1.2,.035,[1,0,0]]],[[.14,.86,.28,'rud']],{one:1}));nozzle(b,0,.03,5.2,.56,1.2,.42);
    canopy(b,-4.9,-.2,.42,.42,.86,{fr:[.24,.56],k:.78,c:'#2a2a20'});pilot(b,0,.88,-3.75,.86);pilot(b,0,1.12,-2.0,.86);
    flag(b,.075,2.35,4.75,Math.PI/2,.72,0,0,-1);flag(b,-.075,2.35,4.75,-Math.PI/2,.72);for(const s of[-1,1]){lamp(b,s*4.95,.14,2,s>0?'#19ff5a':'#ff2a20');missile(b,s*5.0,.1,1.7,2.7,.07);missile(b,s*2.9,-.36,1.0,2.7,.08);pylon(b,s*2.9,.1,1,.38,1.3);roundel(b,s*3.0,.31,1.2,.4,-Math.PI/2)}
    return{parts,gear:gear([{x:0,y:-.55,z:-4.1,L:1.1,r:.23,w:.14},{x:.95,y:-.55,z:.9,L:1.1,r:.34,side:1},{x:-.95,y:-.55,z:.9,L:1.1,r:.34,side:-1}]),jets:[[0,.03,6.35,.4]],guns:[[.5,-.2,-4.4]],eye:[0,1.23,-3.85],tips:[[4.95,.14,2.4],[-4.95,.14,2.4]],text:[['HÜRJET',.72,.02,-3.2,.26]]}},
  f16(b){paint(b);const S=[[-7.5,.02,.02,-.02,-.02,2,2],[-6.8,.24,.19,-.21,-.02,2,2],[-5.4,.46,.42,-.44,-.02,2,2],[-3.7,.60,.62,-.55,0,2,2],[-1.8,.74,.74,-.62,.03,2.1,2.3],[.6,.86,.78,-.72,.05,2.3,2.6],[3.4,.82,.72,-.74,.02,2.2,2.3],[5.4,.62,.62,-.62,0,2,2],[6,.56,.56,-.56,0,2,2]];hull(b,S,{nose:1,nv:64});
    b.sheet(26,16,(u,v)=>{const a=Math.PI+u*Math.PI,z=-2.9+v*6.2,w=.62-.1*v*v,h=(.80-.55*v*v)*(v<.03?.98:1);return[Math.cos(a)*w,-.52+Math.sin(a)*h+v*.05,z]});fix(b,'#050607',.9).sheet(20,1,(u,v)=>{const a=Math.PI+u*Math.PI;return[Math.cos(a)*.57*(1-v),-.56+Math.sin(a)*.72*(1-v)-.12*v,-2.86]},{inv:1});paint(b);
    const parts=[...wing(b,[[.78,.03,-1.3,5.2,.045],[4.72,.0,2.15,1.05,.038]],[[.08,.62,.2,'flap'],[.64,.96,.2,'ail']])];wing(b,[[.5,.05,-4.4,3.6,.018],[.9,.04,-1.2,.5,.045]]);parts.push(...slab([[.72,-.05,4.55,2.7,.045],[2.8,-.12,6.35,.95,.035]],'elev',b));
    parts.push(...wing(b,[[0,.60,1.6,4.6,.05,[1,0,0]],[0,3.62,5.25,1.55,.035,[1,0,0]]],[[.16,.9,.25,'rud']],{one:1}));wing(b,[[.42,-.55,3.9,1.6,.03,[.95,.3,0]],[.72,-1.2,4.4,.8,.03,[.95,.3,0]]]);
    nozzle(b,0,0,5.75,.58,1.45,.43);canopy(b,-5.2,-1.5,.42,.40,.82,{fr:[.70],k:.72,c:'#4a3a18'});pilot(b,0,.88,-3.6,.88);
    flag(b,.09,2.55,5.2,Math.PI/2,.62,0,0,-1);flag(b,-.09,2.55,5.2,-Math.PI/2,.62);for(const s of[-1,1]){lamp(b,s*4.95,.02,2.2,s>0?'#19ff5a':'#ff2a20');missile(b,s*4.86,.0,2.3,3.0,.075);missile(b,s*3.4,-.42,1.6,3.2,.085);pylon(b,s*3.4,-.02,1.6,.36,1.4);b.s('#9aa3aa',.45,.1,PT.main).at(s*1.95,-.72,.9,0,q=>q.lathe([[0,-2.6],[.18,-2.1],[.31,-1],[.31,1],[.16,2.2],[0,2.6]],16),1,1,1,Math.PI/2);pylon(b,s*1.95,0,.9,.5,2);roundel(b,s*3.0,.14,1.4,.45,-Math.PI/2)}
    return{parts,gear:gear([{x:0,y:-1.0,z:-2.0,L:.85,r:.23,w:.15},{x:1.05,y:-.7,z:1.4,L:1.15,r:.35,side:1},{x:-1.05,y:-.7,z:1.4,L:1.15,r:.35,side:-1}]),jets:[[0,0,7.15,.42]],guns:[[-.55,.3,-2.6]],eye:[0,1.24,-3.7],tips:[[4.9,0,3.2],[-4.9,0,3.2]],text:[['TÜRK HAVA KUVVETLERİ',.80,.32,1.6,.17]]}},
  hurkus(b){paint(b);const S=[[-4.95,.34,.30,-.36,-.02,2,2],[-4.2,.44,.40,-.50,-.04,2.1,2.2],[-2.8,.50,.50,-.60,-.05,2.2,2.4],[-1,.55,.62,-.66,-.03,2.2,2.6],[.8,.52,.60,-.62,0,2.2,2.4],[2.6,.36,.44,-.38,.04,2.1,2.1],[4.4,.20,.32,-.08,.12,2,2],[5.5,.05,.26,.10,.18,2,2]];hull(b,S,{nv:56});
    paint(b,'sec').at(0,-.02,-4.95,0,q=>q.lathe([[.30,0],[.28,.25],[.16,.55],[0,.68]],20),1,1,1,-Math.PI/2);fix(b,'#101214',.8).box(.34,.16,.05,0,-.36,-5.0);for(const s of[-1,1])fix(b,'#3a3532',.5,.7).tube([[s*.42,.0,-4.1],[s*.56,-.03,-3.9],[s*.60,-.05,-3.5]],.085,8);
    paint(b);const parts=[...wing(b,[[.35,-.48,-1.35,2.15,.15],[4.98,-.08,-.85,1.15,.12]],[[.1,.52,.24,'flap'],[.55,.95,.24,'ail']])];parts.push(...wing(b,[[.12,.16,3.85,1.35,.10],[1.95,.2,4.2,.85,.09]],[[.08,.96,.36,'elev']]));parts.push(...wing(b,[[0,.26,3.0,2.3,.10,[1,0,0]],[0,2.15,4.35,1.0,.09,[1,0,0]]],[[.08,.95,.38,'rud']],{one:1}));
    canopy(b,-2.7,1.7,.40,.42,.92,{fr:[.22,.55,.75],k:.8,c:'#22282c'});pilot(b,0,.80,-1.45,.88);pilot(b,0,1.02,.25,.88);flag(b,.075,1.4,4.45,Math.PI/2,.55,0,0,-1);flag(b,-.075,1.4,4.45,-Math.PI/2,.55);
    for(const s of[-1,1]){lamp(b,s*5.02,-.08,-.5,s>0?'#19ff5a':'#ff2a20');missile(b,s*2.4,-.78,-.4,1.8,.07,'#6a6f5c','#333');pylon(b,s*2.4,-.3,-.4,.36,.9);roundel(b,s*3.0,-.02,-.3,.38,-Math.PI/2)}
    return{parts,props:[[0,-.02,-5.25,prop(5,1.22,.22)]],gear:gear([{x:0,y:-.5,z:-3.3,L:.95,r:.2,w:.13},{x:1.25,y:-.45,z:.45,L:.98,r:.26,side:1},{x:-1.25,y:-.45,z:.45,L:.98,r:.26,side:-1}]),jets:[],guns:[[1.6,-.45,-1.4],[-1.6,-.45,-1.4]],eye:[0,1.18,-1.55],tips:[[5,-.08,.3],[-5,-.08,.3]],text:[['HÜRKUŞ',.56,.06,-3.2,.24]]}},
  akinci(b){paint(b);const S=[[-6.1,.05,.28,.06,.16,2,2],[-5.7,.42,.62,-.30,.14,2,2],[-4.8,.62,.88,-.52,.14,2,2.2],[-3.4,.66,.88,-.60,.1,2,2.6],[-1,.62,.72,-.60,.06,2.2,3],[2,.52,.62,-.48,.06,2.2,2.8],[4.2,.34,.50,-.22,.1,2,2],[6.0,.10,.36,.02,.16,2,2]];hull(b,S,{nv:60});
    const parts=[...wing(b,[[.4,.52,-1.2,2.1,.15],[2.9,.34,-1.0,1.8,.14],[10,.95,-.3,.75,.12]],[[.1,.62,.24,'flap',1],[.65,.96,.26,'ail',1]])];const vn=[.62,-.78,0];parts.push(...wing(b,[[.18,.34,4.3,1.6,.10,vn],[2.05,1.85,5.2,.85,.09,vn]],[[.1,.94,.36,'rud']]));wing(b,[[0,.05,4.5,1.3,.08,[1,0,0]],[0,-1.05,5.0,.7,.07,[1,0,0]]],[],{one:1});
    for(const s of[-1,1])b.at(s*2.9,.34,-1.35,0,q=>{paint(q);q.lathe([[.12,-1.0],[.30,-.7],[.36,0],[.32,.9],[.14,1.8],[0,2.1]],18,0,0,0);},1,1,1,Math.PI/2);
    fix(b,'#101316',.06,.6).lathe([[0,-.30],[.22,-.2],[.26,0],[.2,.1]],14,0,-.52,-4.6);for(const s of[-1,1]){flag(b,s*1.28,1.24,5.0,s*Math.PI/2,.42,0,s*-.9,s>0?-1:1);lamp(b,s*10,.95,-.1,s>0?'#19ff5a':'#ff2a20');for(const x of[1.6,4.4,5.8]){missile(b,s*x,.42-.62+x*.04,-.4,x<2?3.2:1.9,x<2?.15:.09,'#7d8370','#444');pylon(b,s*x,.44+x*.04,-.4,.42,.9)}roundel(b,s*7,.86,.0,.32,-Math.PI/2)}
    return{parts,props:[[-2.9,.34,-2.4,prop(5,1.15,.2)],[2.9,.34,-2.4,prop(5,1.15,.2)]],gear:gear([{x:0,y:-.45,z:-3.6,L:1.0,r:.24,w:.15},{x:1.25,y:-.2,z:.6,L:1.25,r:.3,side:1},{x:-1.25,y:-.2,z:.6,L:1.25,r:.3,side:-1}]),jets:[],guns:[[0,-.4,-4.8]],eye:[0,1.15,-5],tips:[[10,.95,.3],[-10,.95,.3]],text:[['AKINCI',.62,.12,-2.6,.26]]}},
  anka3(b){paint(b);const S=[[-3.9,.05,.04,-.03,0,1.6,1.6],[-3.3,.62,.30,-.22,0,1.6,2],[-2.0,1.05,.62,-.42,0,1.7,2.4],[-.4,1.35,.80,-.52,0,1.8,2.8],[1.4,1.2,.66,-.44,0,1.8,2.6],[2.8,.8,.34,-.26,0,1.8,2.2],[3.4,.45,.16,-.14,0,1.8,2]];hull(b,S,{chine:1,nose:1,nv:48});
    const parts=[...wing(b,[[.7,.0,-2.9,5.4,.10],[2.6,.0,-.7,2.75,.10],[6.3,.02,2.35,1.35,.085]],[[.08,.5,.22,'flap',1],[.53,.95,.26,'ail',1]])];fix(b,'#07090a',.9).box(.95,.24,.3,0,.60,-1.55,.9);paint(b).box(1.1,.30,2.6,0,.66,-.2,.8,.7);fix(b,'#1b1715',.5,.7).box(.95,.16,.5,0,.08,2.95);
    for(const s of[-1,1]){flag(b,s*2.0,.30,.3,s>0?0:0,.36,-Math.PI/2);lamp(b,s*6.3,.02,2.8,s>0?'#19ff5a':'#ff2a20');missile(b,s*1.9,-.42,.3,2.2,.09,'#7d8370','#444')}
    return{parts,gear:gear([{x:0,y:-.3,z:-2.2,L:.85,r:.2,w:.13},{x:1.1,y:-.3,z:.9,L:.85,r:.27,side:1},{x:-1.1,y:-.3,z:.9,L:.85,r:.27,side:-1}]),jets:[[0,.12,3.4,.3]],guns:[[.5,-.1,-3]],eye:[0,.9,-2.6],tips:[[6.3,0,3],[-6.3,0,3]],text:[]}},
  a400m(b){paint(b);const S=[[-22.6,.1,.0,-.5,-.3,2,2],[-21.9,1.15,.75,-1.35,-.35,2,2],[-20.6,1.95,1.55,-2.05,-.35,2,2.1],[-18.6,2.55,2.45,-2.45,-.2,2.05,2.3],[-16,2.8,2.8,-2.55,0,2.1,2.5],[6,2.8,2.8,-2.55,0,2.1,2.5],[11,2.65,2.85,-1.7,.3,2.1,2.2],[16,1.9,2.8,-.1,1.0,2.1,2],[20,1.0,2.6,1.1,1.7,2,2],[22.4,.25,2.3,1.75,2.0,2,2]];hull(b,S,{nose:1,nv:80,nu:26});
    fix(b,'#0b1014',.04,.4);for(const[z,w,y]of[[-20.75,1.55,1.36],[-20.2,1.75,1.72]])b.sheet(16,1,(u,v)=>{const a=(.10+u*.80)*Math.PI,s=st(S,z+v*.62),p=pt(s,a);return[p[0]*1.006,p[1]*1.006+.004,z+v*.62]});
    paint(b);const parts=[...wing(b,[[1.6,2.85,-4.6,6.7,.15],[8.3,2.62,-3.0,5.0,.14],[21.2,2.15,.1,2.4,.12]],[[.05,.95,.22,'flap',0],[.05,.5,.22,'flap',1],[.56,.95,.24,'ail',1]])];b.box(4.6,1.1,9,0,2.35,-1.2,.7,.85);
    parts.push(...wing(b,[[0,2.5,12.6,8.4,.12,[1,0,0]],[0,9.9,18.4,4.3,.11,[1,0,0]]],[[.1,.92,.32,'rud']],{one:1}));parts.push(...wing(b,[[.1,9.75,17.4,4.6,.11],[9.4,9.95,20.9,1.9,.10]],[[.06,.96,.32,'elev']]));b.at(0,9.8,20,0,q=>q.lathe([[0,-3],[.4,-2],[.42,1.6],[0,3.4]],14),1,1,1,Math.PI/2);
    for(const s of[-1,1]){b.at(s*2.75,-1.75,-.6,0,q=>q.lathe([[0,-5.6],[.7,-4.2],[1.0,-1],[1.0,2],[.6,4.6],[0,6]],16),1,1,1,Math.PI/2);for(const[x,z]of[[6.1,-5.6],[13.0,-3.6]])b.at(s*x,1.95,z,0,q=>{paint(q);q.lathe([[.30,-1.7],[.62,-1.3],[.78,-.3],[.74,1.6],[.4,3.4],[0,4.2]],18);fix(q,'#0b0c0d',.8)},1,1,1,Math.PI/2)}
    const props=[];for(const s of[-1,1])for(const[x,z]of[[6.1,-7.4],[13.0,-5.4]])props.push([s*x,1.95,z,prop(8,2.65,.42,'#202326',.06)]);
    flag(b,.42,6.6,18.6,Math.PI/2,1.9,0,0,-1);flag(b,-.42,6.6,18.6,-Math.PI/2,1.9);for(const s of[-1,1]){lamp(b,s*21.2,2.15,1,s>0?'#19ff5a':'#ff2a20',.14);roundel(b,s*2.86,.6,-13,.8,0);b.at(s*2.83,.9,-10.5,s*Math.PI/2,()=>{});roundel(b,s*15,2.75,.2,1.1,-Math.PI/2)}
    return{parts,props,gear:gear([{x:0,y:-2.2,z:-16.8,L:1.5,r:.52,twin:1,w:.36},{x:2.5,y:-2.0,z:.4,L:1.7,r:.7,n:3,twin:1,w:.4},{x:-2.5,y:-2.0,z:.4,L:1.7,r:.7,n:3,twin:1,w:.4}]),jets:[],guns:[],eye:[0,1.95,-19.6],tips:[[21.2,2.15,1.5],[-21.2,2.15,1.5]],text:[['TÜRK HAVA KUVVETLERİ',2.83,1.35,-7,.62]]}},
  /* kurgusal rakipler */
  kuzgun(b){paint(b);const S=[[-10.4,.02,.02,-.02,-.1,2,2],[-9.4,.34,.2,-.38,-.1,2,2],[-7.4,.64,.58,-.66,-.06,2,2],[-5,.82,.92,-.72,0,1.9,2],[-2.6,1.2,.95,-.62,.1,1.6,2.4],[0,2.1,.88,-.55,.15,1.5,3],[3.4,2.2,.74,-.52,.12,1.5,3],[6.4,1.9,.55,-.5,.08,1.7,3],[8,1.3,.3,-.35,.02,2,2]];hull(b,S,{chine:1,nose:1,nv:60});
    for(const s of[-1,1]){b.at(s*1.35,-.55,2.2,0,q=>q.lathe([[.62,-4.6],[.74,-3],[.78,1],[.72,5]],20),1,1,1,Math.PI/2);fix(b,'#040505',.9).at(s*1.35,-.55,-2.42,0,q=>q.lathe([[0,0],[.6,0]],16),1,1,1,Math.PI/2);paint(b);nozzle(b,s*1.35,-.5,7.0,.70,1.7,.52);paint(b).box(.35,.5,5,s*2.1,-.45,6,.6,.9)}
    const parts=[...wing(b,[[1.9,.12,-1.0,6.6,.05],[7.35,.1,3.9,1.7,.04]],[[.06,.55,.2,'flap'],[.58,.95,.2,'ail']])];wing(b,[[.75,.1,-6.4,5.6,.018],[2.0,.12,-1,.6,.05]]);parts.push(...slab([[2.3,-.1,6.3,3.4,.045],[5.0,-.1,9.0,1.4,.035]],'elev',b));const vn=[.985,-.17,0];parts.push(...wing(b,[[2.05,.45,4.0,4.3,.05,vn],[2.55,3.7,7.1,1.7,.035,vn]],[[.1,.9,.28,'rud']]));
    canopy(b,-7.0,-3.0,.46,.52,.8,{fr:[.34],c:'#3a1410'});for(const s of[-1,1]){missile(b,s*7.3,.08,4.2,3,.08,'#ddd','#a22');missile(b,s*4.6,-.4,2.6,3.4,.09,'#ddd','#a22');pylon(b,s*4.6,0,2.6,.3,1.5)}
    return{parts,gear:[],jets:[[-1.35,-.5,8.6,.5],[1.35,-.5,8.6,.5]],guns:[[.9,.2,-5]],eye:[0,1.4,-5.4],tips:[[7.3,.1,5],[-7.3,.1,5]],text:[]}},
  akbaba(b){paint(b);const S=[[-1.75,.03,.05,-.05,0,2,2],[-1.3,.2,.2,-.2,0,2,2],[0,.26,.26,-.24,0,2,2],[1.4,.22,.24,-.2,0,2,2],[1.7,.12,.12,-.12,0,2,2]];hull(b,S,{nv:20,nu:12});const parts=wing(b,[[.1,-.02,-1.1,2.6,.05],[1.35,0,1.0,.75,.04]]);for(const s of[-1,1])b.box(.03,.7,.6,s*1.35,-.3,1.4,1,.6);return{parts,props:[[0,0,1.85,prop(2,.42,.1)]],gear:[],jets:[],guns:[],eye:[0,.5,0],tips:[[1.35,0,1.6],[-1.35,0,1.6]],text:[]}},
  gulyabani(b){paint(b);b.st.push(b.M.clone());b.M.makeScale(6.4,7.5,6.4);const S=[[-4.4,.05,.04,-.03,0,1.5,1.6],[-3.6,.75,.30,-.2,0,1.5,2],[-2,1.3,.6,-.42,0,1.6,2.4],[0,1.6,.74,-.52,0,1.7,2.8],[2,1.3,.52,-.4,0,1.7,2.4],[3.4,.5,.14,-.12,0,1.7,2]];hull(b,S,{chine:1,nose:1,nv:48});wing(b,[[.8,0,-3.1,5.6,.11],[2.9,0,-.7,3.0,.11],[7.4,.04,3.0,1.5,.09]]);for(const s of[-1,1]){fix(b,'#050506',.9).box(.5,.13,.2,s*.95,.42,-1.3);paint(b).box(.62,.18,2.4,s*.95,.42,-.05,.8,.6);wing(b,[[s>0?3.4:3.4,.02,1.1,1.6,.06,[1,0,0]],[3.7,1.1,2.1,.7,.05,[1,0,0]]]);}b.M=b.st.pop();
    for(const s of[-1,1]){for(const x of[9,17,25])b.s('#1c1d20',.5,.5,PT.fix).lathe([[1.5,-1.5],[1.5,0],[0,.4]],14,s*x,-2.0,2+x*.4);fix(b,'#ff3b1d',.4).box(2.4,.35,.2,s*4.6,2.2,-14)}return{parts:[],gear:[],jets:[[-6,1.2,21,1.4],[6,1.2,21,1.4],[-3,1,22,1.4],[3,1,22,1.4]],guns:[],eye:[0,6,-20],tips:[[47,.3,24],[-47,.3,24]],text:[]}}
};
const VS=`in vec4 col,mt;out vec3 vP,vN,vO,vM;out vec4 vC;flat out vec4 vT;uniform mat4 uObj;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vO=(uObj*vec4(position,1.)).xyz;vM=mat3(uObj)*normal;vC=vec4(col.rgb*col.rgb,col.a);vT=mt;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS=`in vec3 vP,vN,vO,vM;in vec4 vC;flat in vec4 vT;uniform vec3 uP1,uP2,uP3;uniform vec4 uFx,uEye;uniform float uSelf,uHeat,uHp,uLit;uniform vec4 uDm[8];uniform float uTint;uniform vec3 uB0,uB1;
#define modelMatrixN mat3(uMN)
uniform mat4 uMN;
vec3 coat(vec3 o){int k=int(uFx.x+.5);vec3 a=uP1;float s=uFx.w;
  if(k==1){float n=texture(uNoise,o.xz/(s*1.9)+o.y*.02).r+(texture(uNoise,o.zx/(s*.7)).a-.5)*.22;a=mix(uP1,uP2,smoothstep(.485,.50,n));}
  else if(k==2){vec3 q=floor(o/(s*.022))*(s*.022);float n=texture(uNoise,q.xz/(s*1.4)+q.y*.05).r,m=texture(uNoise,q.zx/(s*.8)+.37).a;a=n>.53?uP2:uP1;if(m>.60)a=uP3;}
  else if(k==3){float w=o.z*.55+abs(o.x)*1.15+(texture(uNoise,o.xz/(s*.9)).r-.5)*s*.30;float t=sin(w*22./s*1.9)+(texture(uNoise,o.xz/(s*.35)).r-.5)*1.2;a=mix(uP1,uP2,smoothstep(.45,.6,t));}
  else if(k==4){float t=(o.z/s)+abs(o.x)/s*.55;a=t<-.20?uP1:t<-.165?uP3:t<.18?uP2:t<.215?uP3:uP1;}
  else if(k==5){float t=smoothstep(-.35,.45,o.z/s+(texture(uNoise,o.xz/s).r-.5)*.25);a=mix(uP1,uP2,t);}
  else if(k==7){ /* fabrika: üstü koyu, altı açık, burun konisi ayrı ton */
    float n=texture(uNoise,o.xz/(s*.8)).r-.5;a=mix(uP2,uP1,smoothstep(-.30,.12,vM.y+n*.12));float r=o.z/s+.41;a=mix(a,uP3,smoothstep(.002,-.002,r)*.55);a*=.93+.16*texture(uNoise,o.xz/(s*.31)+.4).a;}
  else if(k==6){a=vM.y<-.15?uP2:uP1;float e=abs(o.x)/s;a=mix(a,uP3,step(abs(e-.24),.012)+step(abs(e-.30),.006));}
  return a;}
void main(){vec3 P=vP,N=normalize(vN),V=uCam-P;float ds=length(V);V/=ds;if(!gl_FrontFacing)N=-N;float px=ds/uRes.y*1.2;int k=int(vT.z+.5);vec3 a=vC.rgb,em=vec3(0),o=vO;if(uEye.w>0.&&distance(o,uEye.xyz)<uEye.w)discard;float jg=(texture(uNoise,o.zy*.31+o.x*.13).r-.5)*1.5;if(any(lessThan(o+jg,uB0))||any(greaterThan(o+jg,uB1)))discard;float R=vT.x/255.,m=vT.y/255.,ao=1.;vec3 an=abs(vM);
  if(k==0||k==6){a=k==0?coat(o):uP3;R=uFx.y;m=uFx.z;vec2 q=an.y>.55?o.xz:vec2(o.z,o.y).yx;float f=smoothstep(.10,.022,px);
    /* panel hatları, perçinler, bakım kapakları; uzakta incelip solar ama kaybolmaz */
    vec2 c=vec2(.92,1.31);float r=floor(q.y/c.y);float ox=hash2(ivec2(int(r)+90,3),1)*c.x;vec2 g=vec2(q.x+ox,q.y);float cl=floor(g.x/c.x);float hh=hash2(ivec2(int(cl)+90,int(r)+90),2);vec2 l=vec2(fract(g.x/c.x)*c.x,fract(g.y/c.y)*c.y);float w=min(min(l.x,c.x-l.x),min(l.y,c.y-l.y));if(hh>.55)w=min(w,abs(l.y-c.y*.5));if(hh<.3)w=min(w,abs(l.x-c.x*.5));
    float hw=max(.011,px*.75),ln=smoothstep(hw,hw*.25,w)*min(1.,.017/px)*f;a*=1.+smoothstep(.075,.03,w)*.09*f*(1.-ln);a*=1.-ln*.62;R=mix(R,.85,ln);
    vec2 rv=vec2(fract((an.y>.55?o.z:o.y)/.07)-.5,(w-.032)/.07);a*=1.-smoothstep(.17,.09,length(rv))*.30*smoothstep(.009,.003,px);
    if(hh>.80){vec2 h=abs(l-c*.5)-vec2(.16,.24);float e=abs(max(h.x,h.y));a*=1.-smoothstep(hw,hw*.25,e)*min(1.,.014/px)*.5*f;}
    a*=1.+(hh-.5)*.15*f+(hash2(ivec2(int(floor(q.x/2.7))+40,int(floor(q.y/3.9))+40),6)-.5)*.10;
    /* akıntı, egzoz isi, karın kiri, sac dalgası */
    float st=texture(uNoise,vec2(o.x*1.7+o.y*1.1,o.z*.09)).a,s2=texture(uNoise,vec2(o.x*.63+o.y,o.z*.05+.3)).r,fb=texture(uNoise,o.xz*.31+o.y*.2).r,ln2=o.z/uFx.w;a*=.92+.18*fb;a*=1.-.24*smoothstep(.52,.78,st)*smoothstep(-.3,.1,ln2)-.10*smoothstep(.55,.8,s2);a=mix(a,vec3(.045,.042,.04),.42*smoothstep(.20,.46,ln2)*smoothstep(.35,.75,st*.6+fb*.55));a*=1.-.16*smoothstep(-.2,-.9,vM.y)*fb;
    R=clamp(R+(fb-.5)*.24+(st-.5)*.16,.07,1.);{vec2 u=q*.21;float e=.03,n0=texture(uNoise,u).r;N=normalize(N+(modelMatrixN*vec3(texture(uNoise,u+vec2(e,0)).r-n0,0.,texture(uNoise,u+vec2(0,e)).r-n0))*.13);}
    if(uHp<.65){float b=texture(uNoise,o.xz*.17+o.y*.3).a;a=mix(a,vec3(.012),smoothstep(uHp*.7+.18,uHp*.7+.08,b)*.9);}
    /* isabet yerleri: delik, açılan metal, geriye yayılan is */
    for(int i=0;i<8;i++){vec4 d=uDm[i];if(d.w<=0.)continue;vec3 e=o-d.xyz;if(dot(e,e)>d.w*d.w*40.)continue;float n=texture(uNoise,o.zy*.55+o.x*.4).r-.5,n3=texture(uNoise,o.zx*1.9+o.y).a-.5,q1=length(e*vec3(1.,1.,e.z>0.?.26:1.1))/d.w+n*1.3,q2=length(e)/d.w+n*.9+n3*.5;
      a=mix(a,vec3(.010),smoothstep(1.7,.35,q1)*.9);R=mix(R,.95,smoothstep(1.7,.35,q1));float mt=smoothstep(.62,.55,q2);a=mix(a,vec3(.42,.41,.40),mt*step(.0,n3+.12));m=mix(m,.8,mt);if(q2<.40){a=vec3(.004);m=0.;R=1.;em+=vec3(1.6,.28,.04)*smoothstep(.10,.38,q2)*smoothstep(.45,.65,texture(uNoise,o.zy*2.+uTime*.3).r)*uDim*(1.-uHp);}}
  }
  else if(k==2){R=.03;}
  else if(k==3){float t=texture(uNoise,o.xz*.8+o.y).r;a=mix(vec3(.20,.17,.15),mix(vec3(.13,.15,.22),vec3(.30,.20,.11),t),.6);R=.34+.2*t;em=vec3(3.2,.75,.12)*uHeat*uHeat*smoothstep(.2,.0,vC.r*3.)*uDim;}
  else if(k==5){em=vC.rgb*(.25+4.*step(.5,fract(uTime*.9)))*uLit;}
  else if(k==7){a*=.8+.4*texture(uNoise,o.xy*3.).g;}
  if(uWet>.0&&(k==0||k==6))R*=mix(1.,.45,uWet);
  float sh=shadow(P,N)*cloudSh(P);vec3 c=lit(P,N,V,a,R,m,ao,sh);
  float fr=pow(1.-max(dot(N,V),0.),4.);c+=fr*skyL(reflect(-V,N),2.5)*.18;
  if(k==2){float nv=max(dot(N,V),0.);vec3 f=vec3(.04)+.96*pow(1.-nv,5.);c=skyL(reflect(-V,N),.6)*f*1.4+uSunC*PI*sh*min(ggx(max(dot(N,normalize(V+uSun)),0.),.0025),90.)*.02+a*.02*ambient(N);O=vec4(air(c,P),uSelf);
#ifdef GLASS
    {vec3 q=c;float al=clamp(uTint+f.g*1.3,0.,1.);O=vec4(mix(vC.rgb*(ambient(N)*.5+uSunC*max(dot(N,uSun),0.)*.12*sh),q/max(al,.2),.72),al);}
#endif
    return;}
#ifdef GLASS
  discard;
#endif
  O=vec4(air(c+em,P),uSelf);}`;
/* boya kataloğu: [ad, renk1, renk2, renk3, desen, pürüz, metal, fiyat] */
export const PAINTS=[['Fabrika grisi','#59636b','#8b969c','#3a4147',7,.46,.12,0],['Ay yıldız','#c1121f','#f3f1ec','#f3f1ec',4,.28,.1,1500],['Gece mavisi','#131c2e','#1f2d49','#c9a24a',6,.3,.35,2000],['Boğaz sisi','#a9b6bd','#6f818d','#59666f',1,.5,.05,1200],['Dijital çöl','#b79d74','#8a7350','#d2bf9a',2,.6,.0,2200],['Orman','#4c5a3a','#2f3a28','#73664a',1,.65,0,1800],['Bozkurt','#c9cdd0','#3a4047','#1c1f23',3,.34,.25,3500],['Kara kartal','#0f1012','#1b1c20','#7d1a1a',6,.22,.4,4000],['Gün batımı','#f07a2b','#6a1f4e','#ffd08a',5,.3,.2,4500],['Krom','#e4e7ea','#c7ccd1','#a9afb5',0,.08,1,9000],['Altın Elma','#d8a13a','#8e1b1b','#f2d38b',5,.18,.85,12000],['Turkuaz','#0f8f94','#eef3f2','#0b5d6b',4,.3,.15,2600]];
/* fabrika boyası her uçakta kendi gerçek tonunda */
const FAB={hurkus:['#66727a','#98a3a8','#3b4348'],hurjet:['#55616a','#8f9aa0','#2f363c'],f16:['#4d575f','#7d8890','#666f75'],kaan:['#444c53','#5f686f','#333a40'],kizilelma:['#4b5359','#666f75','#383f45'],anka3:['#50575c','#5f676c','#454c51'],akinci:['#838d92','#a3acb0','#767f84'],a400m:['#626c72','#7b858a','#555e64']};
export const fabrika=id=>[PAINTS[0][0],...(FAB[id]||PAINTS[0].slice(1,4)),7,.46,.12,0];
export const ENEMYP=['Kuzgun','#2b2d31','#5a1616','#8e1f1f',1,.5,.2,0];
const lin=h=>new T.Color(h);
export function paintMat(p,s,self=0,def={}){const u={uP1:{value:lin(p[1])},uP2:{value:lin(p[2])},uP3:{value:lin(p[3])},uFx:{value:new T.Vector4(p[4],p[5],p[6],s)},uSelf:{value:self?0:1},uHeat:{value:0},uHp:{value:1},uLit:{value:1},uEye:{value:new T.Vector4(0,0,0,0)},uObj:{value:new T.Matrix4()},uMN:{value:new T.Matrix4()},uTint:{value:.40},uDm:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,0))},uB0:{value:new T.Vector3(-1e3,-1e3,-1e3)},uB1:{value:new T.Vector3(1e3,1e3,1e3)}};const m=mat(VS,FS,{u,side:T.DoubleSide,def});return m}
export function repaint(m,p){const u=m.uniforms;u.uP1.value.set(p[1]);u.uP2.value.set(p[2]);u.uP3.value.set(p[3]);u.uFx.value.x=p[4];u.uFx.value.y=p[5];u.uFx.value.z=p[6]}
const cache={};
/* cam yüzleri ayrı örgüye al: saydam geçişte çizilir */
function split(g){const m=g.attributes.mt.array,I=g.index.array,a=[],b=[];for(let i=0;i<I.length;i+=3)(m[I[i]*4+2]===PT.glass?b:a).push(I[i],I[i+1],I[i+2]);if(!b.length)return null;g.setIndex(a);const q=new T.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(b);q.boundingSphere=g.boundingSphere;return q}
export function model(id){if(cache[id])return cache[id];const b=new Build(),r=DEF[id](b),g=b.geo(),gl=split(g);const o={id,geo:g,glass:gl,parts:r.parts.map(p=>({geo:p.b.geo(),p:p.p,ax:p.ax,n:p.n,s:p.s})),props:(r.props||[]).map(p=>({p:p.slice(0,3),geo:p[3].geo(),d:p[0]<0?-1:1})),gear:r.gear.map(q=>({...q,geo:q.b.geo()})),jets:r.jets,guns:r.guns,eye:r.eye,tips:r.tips,text:r.text};g.computeBoundingBox();o.size=g.boundingBox.getSize(V(0,0,0));o.low=g.boundingBox.min.y;return cache[id]=o}
/* gövde yazıları */
function label(t){const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d');x.fillStyle='#fff';x.font='800 76px Archivo,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(t,512,52);const w=Math.min(1000,x.measureText(t).width+20),q=new T.CanvasTexture(c);q.anisotropy=4;return{q,w:w/1024,a:w/96}}
let txM={};
export class Plane{
  constructor(id,p,o={}){const m=this.md=model(id);this.id=id;this.g=new T.Group();this.g.matrixWorldAutoUpdate=true;this.mat=paintMat(p,m.size.z,o.self);this.p=p;this.sh=[];this.ms=[];
    const add=(geo,par,mt=this.mat)=>{const e=new T.Mesh(geo,mt);e.frustumCulled=false;(par||this.g).add(e);this.ms.push(e);return e};this.body=add(m.geo);if(m.glass&&o.fx){this.gm=paintMat(p,m.size.z,1,{GLASS:1});this.gm.transparent=true;this.gm.side=T.DoubleSide;this.gm.depthWrite=false;this.gl=new T.Mesh(m.glass,this.gm);this.gl.frustumCulled=false;this.gl.renderOrder=5;this.gl.matrixAutoUpdate=false;this.gl.matrixWorldAutoUpdate=false;this.gl.matrixWorld=this.body.matrixWorld;this.fx=o.fx;o.fx.add(this.gl)}
    this.parts=m.parts.map(q=>{const e=add(q.geo);e.position.copy(q.p);e.userData=q;return e});this.props=m.props.map(q=>{const e=add(q.geo);e.position.set(...q.p);e.userData=q;return e});this.disks=o.fx?m.props.map((q,i)=>{const e=disk(q.geo,m.nb||5),h=new T.Object3D();h.position.set(...q.p);this.g.add(h);e.matrixAutoUpdate=e.matrixWorldAutoUpdate=false;e.matrixWorld=h.matrixWorld;e.frustumCulled=false;e.renderOrder=6;e.visible=false;o.fx.add(e);return e}):[];this.fx=o.fx;
    this.gear=m.gear.map(q=>{const h=new T.Group();h.position.set(q.x,q.y,q.z);const e=add(q.geo,h);this.g.add(h);h.userData={...q,e};return h});
    /* hareketli parçalarda desen gövdeyle aynı hizada kalsın */
    for(const e of[...this.parts,...this.props])e.onBeforeRender=()=>{const v=this.mat.uniforms.uObj.value;v.makeTranslation(e.position.x,e.position.y,e.position.z);this.mat.uniformsNeedUpdate=true};this.body.onBeforeRender=()=>{this.mat.uniforms.uObj.value.identity();this.mat.uniforms.uMN.value.copy(this.body.matrixWorld);this.mat.uniformsNeedUpdate=true};
    if(typeof document!=='undefined')for(const[t,x,y,z,h]of m.text){const L=txM[t]||(txM[t]=label(t));for(const s of[1,-1]){const e=new T.Mesh(new T.PlaneGeometry(h*L.a,h),mat('out vec2 vU;out vec3 vP,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0004*gl_Position.w;}','in vec2 vU;in vec3 vP,vN;uniform sampler2D uT;uniform float uW,uSelf;void main(){float a=texture(uT,vec2((vU.x-.5)*uW+.5,vU.y)).a;if(a<.5)discard;O=vec4(lit(vP,normalize(vN),normalize(uCam-vP),vec3(.10,.11,.12),.5,0.,1.,shadow(vP,normalize(vN))),uSelf);}',{u:{uT:{value:L.q},uW:{value:L.w},uSelf:{value:o.self?0:1}}}));e.position.set(s*(x+.03),y,z);e.rotation.y=s*Math.PI/2;e.frustumCulled=false;this.g.add(e)}}
    this.surf={ail:0,elev:0,rud:0,flap:0,can:0};this.gearK=0;this.spin=0;this.comp=[0,0,0]}
  /* gölge sahnesi için kopyalar */
  shadowInto(sc){const S=new T.Group();S.matrixWorldAutoUpdate=false;this.shg=S;for(const e of this.ms){const q=new T.Mesh(e.geometry,shSolid);q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false;q.matrixWorld=e.matrixWorld;q.layers.enable(1);q.layers.enable(2);S.add(q);this.sh.push(q)}sc.add(S);return this}
  /* i: {p,r,y} kumanda, thr gaz, gear 0..1, flap 0..1 */
  pose(dt,i,thr=.5,gear=0,flap=0,brake=0){const s=this.surf,k=Math.min(1,dt*9);s.ail+=(i.r*.42-s.ail)*k;s.elev+=(-i.p*.40-s.elev)*k;s.rud+=(i.y*.40-s.rud)*k;s.flap+=(flap*.62-s.flap)*Math.min(1,dt*2);
    for(const e of this.parts){const q=e.userData;let a=0;if(q.n==='ail')a=-s.ail*q.s+s.flap*.25;else if(q.n==='flap')a=s.flap+s.elev*.25;else if(q.n==='elev')a=s.elev+s.ail*q.s*-.25;else if(q.n==='can')a=-s.elev*.8-s.ail*q.s*.1;else if(q.n==='rud'){a=q.ax.y>.5||q.ax.y<-.5?s.rud*(q.ax.y*1>0?1:-1)+(brake?q.s*.5:0):s.rud}
      e.quaternion.setFromAxisAngle(q.ax,a)}
    const rh=18+thr*46,dk=this.disks.length?smooth(17,33,rh):0;this.spin+=dt*rh;for(const e of this.props){e.rotation.z=this.spin*e.userData.d;e.visible=dk<.6}for(const e of this.disks){e.visible=dk>.02&&this.g.visible;e.material.uniforms.uKd.value=dk;e.material.uniforms.uAn.value=this.spin*.21}
    this.gearK+=(gear-this.gearK)*Math.min(1,dt*1.6);const g=this.gearK;this.gear.forEach((h,j)=>{const q=h.userData;h.visible=g>.03;h.rotation.x=(1-g)*1.55*(j===0?-1:1);h.scale.setScalar(Math.max(.05,Math.min(1,g*1.3)));q.e.position.y=this.comp[j]||0})}
  /* yerel noktaya en yakın gövde yüzeyine isabet izi bırak */
  dent(x,y,z,r=.35){const P=this.md.geo.attributes.position,n=P.count;let b=1e9,k=0;for(let i=0;i<90;i++){const j=(Math.random()*n)|0,d=(P.getX(j)-x)**2+(P.getY(j)-y)**2+(P.getZ(j)-z)**2;if(d<b){b=d;k=j}}const L=this.mat.uniforms.uDm.value,i=this.di=((this.di??-1)+1)%8;L[i].set(P.getX(k),P.getY(k),P.getZ(k),r);return L[i]}
  /* kanat ucu kopar; s: 1 sağ, -1 sol */
  shear(s,x){const u=this.mat.uniforms;if(s>0)u.uB1.value.x=x;else u.uB0.value.x=-x}
  cam(v){this.mat.uniforms.uTint.value=v;if(this.gm)this.gm.uniforms.uTint.value=v}
  show(v){this.g.visible=v;if(this.gl)this.gl.visible=v;for(const e of this.disks)e.visible=v&&e.material.uniforms.uKd.value>.02;if(this.shg)for(const q of this.sh)q.visible=v}
  dispose(sc,sh){for(const e of this.disks){this.fx.remove(e);mats.delete(e.material);e.material.dispose()}if(this.gl){this.fx.remove(this.gl);mats.delete(this.gm);this.gm.dispose()}sc.remove(this.g);if(this.shg)sh.remove(this.shg);mats.delete(this.mat);this.mat.dispose()}
}
/* düşen uçağın parçaları: aynı gövdenin kesilmiş dilimleri, savrulur, düştüğü yerde kalır; sekmez */
export class Enkaz{
  constructor(sc,id,p,o){this.sc=sc;const m=model(id),s=m.size,L=s.z,W=s.x,big=1e3;this.o=o;
    const B=o.part?[[o.part>0?[o.x,-big,-big]:[-big,-big,-big],o.part>0?[big,big,big]:[-o.x,big,big]]]:[[[-W*.16,-big,-big],[W*.16,big,-L*.17]],[[-W*.16,-big,-L*.17],[W*.16,big,L*.17]],[[-W*.2,-big,L*.17],[W*.2,big,big]],[[W*.16,-big,-big],[big,big,big]],[[-big,-big,-big],[-W*.16,big,big]]];
    this.L=B.map(([a,b],i)=>{const mt=paintMat(p,s.z,0);mt.uniforms.uB0.value.set(...a);mt.uniforms.uB1.value.set(...b);mt.uniforms.uHp.value=o.part?1:.22;mt.uniforms.uLit.value=0;const e=new T.Mesh(m.geo,mt),h=new T.Group();e.frustumCulled=false;const f=(v,w)=>v<=-big?-w/2:v>=big?w/2:v,c=V((f(a[0],W)+f(b[0],W))/2,0,(f(a[2],L)+f(b[2],L))/2);e.position.copy(c).negate();h.add(e);h.position.copy(c).applyQuaternion(o.q).add(o.p);h.quaternion.copy(o.q);e.onBeforeRender=()=>{mt.uniforms.uMN.value.copy(e.matrixWorld)};sc.add(h);const R=()=>Math.random()*2-1,k=o.part?.35:1,d=c.clone().applyQuaternion(o.q).normalize();return{h,mt,v:o.v.clone().addScaledVector(d,14*k).add(V(R()*13*k,(6+Math.random()*16)*k,R()*13*k)),w:V(R()*4,R()*3,R()*5),f:0,t:0}})}
  tick(dt,ground,hit,fx,wet){for(const q of this.L){if(q.f)continue;const p=q.h.position;q.t+=dt;q.v.y-=9.8*dt;q.v.multiplyScalar(1-dt*.16);p.addScaledVector(q.v,dt);const l=q.w.length();q.h.rotateOnAxis(q.w.clone().divideScalar(l||1),l*dt);
      if(!this.o.part&&Math.random()<dt*26)fx.p(p.x,p.y,p.z,q.v.x*.3,q.v.y*.3+2,q.v.z*.3,1.6+Math.random(),.9,4.5,Math.random()<.45?1:0,.05,.045,.04,2);
      if(hit(p)){q.v.x*=.0;q.v.z*=.0;q.w.multiplyScalar(.3)}const g=ground(p.x,p.z);if(p.y<g+.6){p.y=g+.35;q.f=1;q.v.set(0,0,0);if(g<.4&&wet(p.x,p.z)){fx.splash(p.x,p.z,3);q.h.visible=false}else{fx.p(p.x,g+1,p.z,0,3,0,2.2,1.5,8,6,.30,.27,.22);q.b=14}}}}
  dispose(){for(const q of this.L){this.sc.remove(q.h);mats.delete(q.mt);q.mt.dispose()}this.L=[]}
}
export const wheelY=md=>Math.min(...md.gear.map(g=>g.y-g.L-g.r),md.low);
