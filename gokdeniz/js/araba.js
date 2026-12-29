// Yakından görülen arabalar: boyuna kesitlerden yumuşak gövde, gerçek çamurluk ağızları, gövdeye oturan cam, far ve çizgiler. Ön +z, birim metre.
import * as T from './lib/three.module.min.js';
/* [z,...] satırları arasında yumuşak geçiş */
const ara=(K,z)=>{let i=0;while(i<K.length-2&&z>K[i+1][0])i++;const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)],h=c[0]-b[0],t=Math.min(1,Math.max(0,(z-b[0])/h)),t2=t*t,t3=t2*t;return b.map((_,k)=>{const m0=(c[k]-a[k])/(c[0]-a[0])*h,m1=(d[k]-b[k])/(d[0]-b[0])*h;return(2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[k]+(t3-t2)*m1})};
const TW=.33,AR=.405;
/* gövde kesiti: z, alt, üst, yarı en, üst bombe */
const ALT={sedan:[[-2.20,.44,.80,.66,.01],[-2.13,.33,.93,.80,.02],[-1.92,.25,.985,.865,.025],[-1.2,.215,.965,.895,.02],[0,.205,.925,.90,.02],[1.0,.21,.90,.895,.05],[1.55,.23,.835,.875,.06],[1.95,.26,.745,.81,.05],[2.13,.32,.66,.69,.03],[2.19,.40,.56,.56,.01]],
  suv:[[-2.02,.50,.86,.70,.01],[-1.96,.38,1.02,.83,.02],[-1.75,.31,1.08,.885,.025],[-1.0,.27,1.05,.915,.02],[0,.26,1.02,.92,.02],[.95,.265,1.0,.915,.05],[1.45,.28,.95,.90,.06],[1.85,.32,.86,.84,.05],[2.03,.39,.74,.72,.03],[2.09,.47,.62,.58,.01]]};
/* kabin: z, alt, üst, yarı en */
const UST={sedan:[[-1.72,.90,.955,.72],[-1.40,.88,1.115,.735],[-1.0,.86,1.30,.735],[-.55,.85,1.415,.73],[0,.84,1.45,.73],[.35,.84,1.40,.73],[.75,.85,1.17,.745],[1.16,.86,.915,.75]],
  suv:[[-1.93,.96,1.05,.74],[-1.80,.95,1.42,.745],[-1.55,.94,1.58,.75],[-.9,.93,1.645,.75],[0,.92,1.65,.75],[.32,.92,1.59,.75],[.72,.93,1.32,.765],[1.10,.95,1.01,.77]]};
export function araba(b,tip='sedan'){const A=ALT[tip],U=UST[tip],zw=tip==='suv'?1.24:1.33,dy=tip==='suv'?.03:0,z0=A[0][0],z1=A[A.length-1][0];
  /* yüzey: t 0 sol alt, .5 tepe, 1 sağ alt; e köşe sertliği */
  const S=(K,e,z,t,off=0)=>{const q=ara(K,z),th=Math.PI*(1-t),c=Math.cos(th),s=Math.max(0,Math.sin(th));let yb=q[1];if(K===A)for(const w of[-zw,zw]){const d=Math.abs(z-w);if(d<AR)yb=Math.max(yb,TW+dy+Math.sqrt(AR*AR-d*d))}
    const f=s**e,h=q[2]-yb,ax=Math.abs(c)**e;let x=Math.sign(c)*ax*q[3],y=yb+h*f;if(K===A){const g=(y-.2)/.75;x*=(.945+.055*Math.sin(Math.min(1,Math.max(0,g))*Math.PI*.86+.2))+.012*Math.exp(-(((g-.70)/.07)**2));y+=q[4]*(1-ax*ax)*f}else x*=1-.155*Math.min(1,(y-q[1])/.56);
    if(off){const g=(a,o)=>new T.Vector3(...S(K,e,z+a,Math.min(1,Math.max(0,t+o)))),n=g(.01,0).sub(g(-.01,0)).cross(g(0,.006).sub(g(0,-.006))).normalize();const P=new T.Vector3(x,y,z);if(n.dot(new T.Vector3(x,y-(q[1]+q[2])/2,0))<0)n.negate();P.addScaledVector(n,off);return P.toArray()}return[x,y,z]};
  const kabuk=(K,e,Z,m)=>{const P=[],F=[];for(const z of Z)for(let i=0;i<=m;i++)P.push(S(K,e,z,i/m));for(let j=0;j<Z.length-1;j++)for(let i=0;i<m;i++){const a=j*(m+1)+i;F.push([a,a+m+1,a+m+2,a+1])}b.mesh(P,F,1)};
  /* yüzeye yapışan yama: z(u,v), t(u,v) */
  const yama=(K,e,f,nu=4,nv=3,off=.010)=>{const P=[],F=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const[z,t]=f(i/nu,j/nv);P.push(S(K,e,z,t,off))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;F.push([a,a+1,a+nu+2,a+nu+1])}b.mesh(P,F,1)};
  const Z=[];const ek=(a,c,n)=>{for(let i=0;i<=n;i++)Z.push(a+(c-a)*i/n)};ek(z0,z0+.24,7);for(const w of[-zw,zw]){Z.push(w-AR-.03);for(let i=0;i<=8;i++)Z.push(w-AR*Math.cos(i/8*Math.PI)*.999)}ek(-.72,.72,3);ek(z1-.46,z1,10);Z.sort((a,c)=>a-c);const ZZ=Z.filter((z,i)=>!i||z-Z[i-1]>.012);
  b.s('#fff',.24,.25);kabuk(A,.36,ZZ,16);
  for(const[z,s]of[[z0,0],[z1,1]]){const c=ara(A,z),P=[[0,(c[1]+c[2])/2,z]],F=[];for(let i=0;i<=16;i++)P.push(S(A,.36,z,i/16));for(let i=0;i<16;i++)F.push(s?[0,i+2,i+1]:[0,i+1,i+2]);b.mesh(P,F,1)}
  /* kabin; tavan boyalı, camlar yama */
  const e2=.44,u0=U[0][0],u1=U[U.length-1][0],Y=[];for(let i=0;i<=20;i++)Y.push(u0+(u1-u0)*i/20);b.s('#fff',.24,.25);kabuk(U,e2,Y,14);
  const cam=()=>b.s('#090c0f',.05,.45),L=(a,c,u)=>a+(c-a)*u,suv=tip==='suv';cam();
  yama(U,e2,(u,v)=>[L(suv?.36:.40,u1-.05,v),L(.17+.05*(1-v),.83-.05*(1-v),u)],8,4);
  if(suv)yama(U,e2,(u,v)=>[L(-1.62,-1.90,v),L(.20,.80,u)],8,3);else yama(U,e2,(u,v)=>[L(-.72,-1.60,v),L(.20,.80,u)],8,4);
  /* yan camlar: alt kenar bel çizgisi, üst kenar tavan */
  const yt=(z,h)=>{/* yükseklikten t bul */let a=0,c=.5;for(let i=0;i<18;i++){const m=(a+c)/2;S(U,e2,z,m)[1]<h?a=m:c=m}return(a+c)/2},bel=z=>ara(A,z)[2]+.035;
  for(const s of[0,1]){const w=(a,c,a2=a,c2=c)=>yama(U,e2,(u,v)=>{const z=L(L(a,c,u),L(a2,c2,u),v),h=ara(U,z)[2],t=yt(z,L(bel(z),Math.max(bel(z)+.012,h-.085),v));return[z,s?1-t:t]},5,3,.011);cam();if(suv){w(-1.62,-.98,-1.42,-.95);w(-.90,-.08);w(0,.86,0,.50)}else{w(-1.18,-.92,-.90,-.86);w(-.84,-.08);w(0,.92,0,.44)}
    /* krom çıta, kapı aralıkları, kollar */b.s('#0c0d0e',.5);for(const z of suv?[-.94,-.04,.88]:[-.88,-.04,.90])yama(A,.36,(u,v)=>{const t=L(.035,.30,v);return[z+(u-.5)*.014+(z>.5?.05*(1-v):0),s?1-t:t]},1,6,.005);
    b.s('#c8cdd0',.2,.9);for(const z of[-.72,.14]){const p=S(A,.36,z,.18,.012);b.box(.03,.028,.17,s?-p[0]:p[0],p[1]+.10,z)}
    /* ayna */const x=(s?-1:1);b.s('#fff',.24,.25).at(x*.93,(suv?1.10:.99),.66,0,o=>o.dome(.105,.085,0,0,0,8,3).lathe([[.075,-.045],[.105,0]],8));b.s('#0c0d0e',.6).box(.16,.03,.05,x*.84,suv?1.07:.965,.68)}
  /* farlar, stoplar, ızgara, tamponlar */
  for(const s of[0,1]){const f=t=>s?1-t:t;b.s('#0e1012',.12,.3);yama(A,.36,(u,v)=>[L(z1-.44+.05*v,z1-.10,u),f(L(.12,.24,v))],5,3,.007);b.s('#fff3da',.2,0,0,1);yama(A,.36,(u,v)=>[L(z1-.30,z1-.12,u),f(L(.145,.215,v))],4,3,.015);b.s('#ff1a10',.25,0,0,.6);yama(A,.36,(u,v)=>[L(z0+.20-.05*v,z0+.03,u),f(L(.14,.27,v))],4,3,.010)}
  const c1=ara(A,z1),c0=ara(A,z0);b.s('#0a0b0c',.7);for(let i=0;i<4;i++)b.box(.86-.06*i,.022,.02,0,c1[2]-.045-i*.036,z1+.002);b.s('#0a0b0c',.8).box(1.18,.10,.10,0,c1[1]-.09,z1-.095).box(1.22,.12,.10,0,c0[1]-.09,z0+.045);
  b.s('#e9e9e2',.5).box(.50,.11,.015,0,c1[1]-.02,z1+.012).box(.50,.11,.015,0,c0[1]+.14,z0-.012);b.s('#1448a8',.5).box(.045,.11,.017,.228,c1[1]-.02,z1+.012).box(.045,.11,.017,-.228,c0[1]+.14,z0-.012);b.s('#c8cdd0',.2,.9).cyl(.045,.045,.012,8,0,c0[2]-.05,z0-.004);
  /* karanlık davlumbaz ve taban */b.s('#08090a',.95);for(const w of[-zw,zw])b.box(1.24,.62,.92,0,.16,w);b.box(1.62,.10,3.6,0,.19+dy,0);if(suv){b.s('#9aa0a4',.3,.7);for(const x of[-1,1])b.tube([[x*.56,1.62,-1.4],[x*.57,1.70,-1.25],[x*.57,1.71,.0],[x*.56,1.63,.16]],.018,5)}
  for(const w of[-zw,zw])for(const x of[-1,1])teker(b,x*.80,w,TW+dy,.21)}
/* lastik yanağı, jant kenarı, beş çift kol, disk */
export function teker(b,x,z,r=.33,w=.21){b.st.push(b.M.clone());b.M.multiply(new T.Matrix4().makeTranslation(x,r,z)).multiply(new T.Matrix4().makeRotationZ(x>0?-Math.PI/2:Math.PI/2));b.s('#0b0b0c',.92).lathe([[r*.66,w*.47],[r*.80,w*.53],[r*.95,w*.44],[r,w*.28],[r,-w*.5]],18);b.s('#b4babe',.22,.85).lathe([[r*.60,w*.36],[r*.64,w*.50],[r*.68,w*.48]],18);b.s('#17191b',.7,.3).lathe([[0,w*.12],[r*.60,w*.12],[r*.60,w*.36]],14);b.s('#6d7276',.35,.8).lathe([[0,w*.20],[r*.38,w*.20],[r*.38,w*.13]],12);
  b.s('#b4babe',.24,.85);b.nm();for(let i=0;i<5;i++)for(const d of[-.13,.13]){const a=i/5*Math.PI*2+d,c=Math.cos(a),s=Math.sin(a),q=(R,h,y)=>[c*R-s*h,y,s*R+c*h];b.quad(q(r*.10,.017,w*.42),q(r*.62,.014,w*.40),q(r*.62,-.014,w*.40),q(r*.10,-.017,w*.42))}b.lathe([[r*.15,w*.38],[r*.13,w*.45],[0,w*.46]],10);b.pop()}
