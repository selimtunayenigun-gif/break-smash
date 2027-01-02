// Yakından görülen arabalar: keskin karakter çizgili sac gövde. Her yüzey şeridi ayrı ağdır; şerit boyunca yumuşak, kenarda serttir. Ön +z, birim metre.
import * as T from './lib/three.module.min.js';
const L=(a,b,t)=>a+(b-a)*t;
/* [z,...] satırları arasında; köşesi az yuvarlatılmış doğrusal geçiş */
const ara=(K,z)=>{const f=z=>{let i=0;while(i<K.length-2&&z>K[i+1][0])i++;const a=K[i],b=K[i+1],t=Math.min(1,Math.max(0,(z-a[0])/(b[0]-a[0])));return a.map((v,k)=>L(v,b[k],t))},p=f(z-.06),q=f(z),r=f(z+.06);return q.map((v,k)=>k?(p[k]+2*v+r[k])/4:z)};
const TW=.34,AR=.415;
/* gövde: z, yarı en, alt, omuz çizgisi, üst kenar, bombe */
const GV={sedan:[[-2.24,.78,.36,.76,.955,.010],[-2.12,.845,.25,.80,1.005,.012],[-1.75,.895,.215,.83,1.02,.014],[-.9,.91,.205,.80,.985,.014],[.3,.91,.205,.755,.945,.014],[1.0,.905,.205,.72,.915,.022],[1.6,.885,.21,.68,.835,.030],[2.02,.845,.215,.64,.755,.024],[2.18,.775,.27,.60,.675,.010]],
  suv:[[-2.06,.80,.46,.88,1.075,.010],[-1.95,.865,.36,.92,1.10,.012],[-1.55,.915,.32,.94,1.10,.014],[-.7,.93,.31,.91,1.075,.014],[.3,.93,.31,.88,1.05,.014],[.95,.925,.31,.85,1.03,.024],[1.5,.91,.315,.82,.975,.032],[1.92,.875,.33,.78,.905,.026],[2.08,.81,.40,.72,.82,.010]]};
/* kabin: z, tavan yüksekliği */
const KB={sedan:[[-1.72,1.03],[-1.02,1.375],[-.70,1.435],[-.20,1.455],[.12,1.435],[.30,1.395],[1.08,.93]],suv:[[-1.90,1.12],[-1.62,1.60],[-1.35,1.655],[-.4,1.685],[.12,1.665],[.32,1.615],[1.02,1.045]]};
/* o.teker 0: tekerleksiz; o.kapi: yalnız sürücü kapısı; o.oyuk: kapının ardındaki karanlık boşluk */
export function araba(b,tip='sedan',op={}){const A=GV[tip],K=KB[tip],suv=tip==='suv',zw=suv?1.26:1.36,dy=suv?.035:0,z0=A[0][0],z1=A[A.length-1][0],u0=K[0][0],u1=K[K.length-1][0];
  const kam=z=>{let y=0;for(const w of[-zw,zw]){const d=Math.abs(z-w);if(d<AR)y=Math.max(y,TW+dy+Math.sqrt(AR*AR-d*d))}return y};
  /* gövde kesiti: 9 köşe, alttan ortaya */
  const kes=z=>{const[,w,al,om,us,bo]=ara(A,z),k=kam(z),f=k?.012:0,e=w-.085,P=[[w-.075,al],[w-.012,al+.085],[w-.040,al+.20],[w-.022,om-.12],[w,om-.018],[w-.010,om+.006],[e,us-.020],[e-.030,us],[e*.60,us+bo*.72],[e*.57,us+bo*.72+.007],[0,us+bo]];
    if(k)for(let i=0;i<5;i++)if(P[i][1]<k+i*.012){P[i][1]=k+i*.012;P[i][0]=w-.004+f-(i?0:.03)}return P};
  /* kabin kesiti: cam alt kenarı, tavan kirişi, tavan */
  const kub=z=>{const y=ara(K,z)[1],[,w,,,us]=ara(A,z),x=w-.125,yb=us-.012,h=Math.max(.004,y-.055-yb),t=x-h*.36;return[[x,yb],[t,yb+h],[t-.035,yb+h+.040*Math.min(1,h/.1)],[t*.55,yb+h+.052*Math.min(1,h/.1)],[0,yb+h+.056*Math.min(1,h/.1)]]};
  const nk=(C,z,s,yan)=>{const P=C(z),i=Math.min(P.length-2,Math.max(0,Math.floor(s))),t=s-i;return[L(P[i][0],P[i+1][0],t)*yan,L(P[i][1],P[i+1][1],t),z]};
  const Z=[];const ek=(a,c,n)=>{for(let i=0;i<=n;i++)Z.push(L(a,c,i/n))};ek(z0,z0+.5,4);for(const w of[-zw,zw]){Z.push(w-AR-.02,w+AR+.02);for(let i=0;i<=10;i++)Z.push(w-AR*.9995*Math.cos(i/10*Math.PI))}ek(-.8,.8,4);ek(z1-.42,z1,5);Z.sort((a,c)=>a-c);const ZZ=Z.filter((z,i)=>!i||z-Z[i-1]>.012);
  /* şerit şerit kabuk: kenarlar keskin kalır */
  const kabuk=(C,Y,i0,i1)=>{for(const s of[1,-1])for(let i=i0;i<i1;i++){const P=[],F=[];for(const z of Y){P.push(nk(C,z,i,s),nk(C,z,i+.9999,s))}for(let j=0;j<Y.length-1;j++){const a=j*2;F.push(s>0?[a,a+1,a+3,a+2]:[a,a+2,a+3,a+1])}b.mesh(P,F,1)}};
  /* yüzeye oturan yama; f(u,v)->[z,s], o dışarı kaydırma */
  const yama=(C,yan,f,nu=4,nv=2,o=.006)=>{const g=(u,v)=>{const[z,s]=f(u,v);return new T.Vector3(...nk(C,z,s,yan))},P=[],F=[];let n0,ters=false;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=g(u,v),n=g(Math.min(1,u+.02),v).sub(g(Math.max(0,u-.02),v)).cross(g(u,Math.min(1,v+.02)).sub(g(u,Math.max(0,v-.02)))).normalize();if(n.x*yan+Math.max(0,n.y)*.2<0)n.negate();if(Math.abs(n.x)<.05&&n.y<0)n.negate();p.addScaledVector(n,o);P.push(p.toArray());if(i===0&&j===0)n0=n}
    {const q=(i)=>new T.Vector3(...P[i]),a=0,e=q(1).sub(q(0)).cross(q(nu+2).sub(q(0)));ters=e.dot(n0)<0}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;F.push(ters?[a,a+nu+1,a+nu+2,a+1]:[a,a+1,a+nu+2,a+nu+1])}b.mesh(P,F,1)};
  const boya=()=>b.s('#fff',.34,.25),siyah=()=>b.s('#0b0c0d',.62),parlak=()=>b.s('#07090b',.06,.45),krom=()=>b.s('#c8cdd0',.18,.9);
  if(op.kapi||op.oyuk){const za=-.03,zb=.90,yb=z=>kub(z)[0][1],yt=z=>kub(z)[1][1],cam=(a,c,a2,c2,o)=>yama(kub,1,(u,v)=>{const z=L(L(a,c,u),L(a2,c2,u),v),y=L(yb(z)+.02,(suv?1.625:1.395)-.07,v);return[z,Math.min(.965,Math.max(.02,(y-yb(z))/Math.max(.02,yt(z)-yb(z))))]},9,3,o),sac=(o,f=0)=>yama(kes,1,(u,v)=>[L(za,zb,f?1-u:u),L(.7,6.9,v)],6,12,o);
    if(op.oyuk){b.s('#0c0b0b',.95);sac(.024);cam(za,.86,za,.34,.028);return}
    boya();sac(.034);siyah();cam(za,.88,za,.33,.030);parlak();cam(.0,.84,.0,.31,.037);krom();{const p=nk(kes,.12,5.35,1);b.box(.022,.024,.185,p[0]+.046,p[1],.12)}/* iç döşeme */b.s('#241d18',.85);{const n=b.i.length;sac(.020);for(let i=n;i<b.i.length;i+=3){const t=b.i[i];b.i[i]=b.i[i+1];b.i[i+1]=t}for(let i=Math.min(...b.i.slice(n))*3;i<b.n.length;i++)b.n[i]*=-1}return}
  if(suv){siyah();kabuk(kes,ZZ,0,2);boya();kabuk(kes,ZZ,2,10)}else{boya();kabuk(kes,ZZ,0,10)}
  /* ön ve arka yüz */
  boya();for(const[z,s]of[[z0,0],[z1,1]]){const P=kes(z),n=P.length;b.nm();const v=[...P.map(p=>[p[0],p[1],z]),...P.slice(0,n-1).reverse().map(p=>[-p[0],p[1],z])],N=[0,0,s?1:-1],c=b.v([0,(P[0][1]+P[n-1][1])/2,z],N),I=v.map(q=>b.v(q,N));I.push(b.v(v[0],N));for(let i=0;i<I.length-1;i++)s?b.t(c,I[i],I[i+1]):b.t(c,I[i+1],I[i])}
  /* kabin */
  const Y=[];for(let i=0;i<=22;i++)Y.push(L(u0,u1,i/22));for(const q of K)Y.push(q[0]);Y.sort((a,c)=>a-c);const YY=Y.filter((z,i)=>!i||z-Y[i-1]>.012);boya();kabuk(kub,YY,0,4);
  /* ön ve arka cam: iki yarım yama, ortada birleşir */
  const on=[K[5][0]+.035,u1-.05],ar=[K[1][0]+.02,u0+.06];for(const s of[1,-1]){parlak();yama(kub,s,(u,v)=>[L(on[0],on[1],v),L(1.35-.30*v,3.999,u)],3,5,.007);yama(kub,s,(u,v)=>[L(ar[0],ar[1],v),L(1.45,3.999,u)],3,3,.007);
    /* silecek */siyah();yama(kub,s,(u,v)=>[on[1]-.05-.02*v-.05*u,L(2.2,3.9,u)],4,1,.016);
    /* yan camlar: önce siyah kuşak, üstüne parlak cam */
    const yb=z=>kub(z)[0][1],yt=z=>kub(z)[1][1],ust=(suv?1.625:1.395)-.075,w=(a,c,a2,c2,o,nu=5,pay=0)=>yama(kub,s,(u,v)=>{const z=L(L(a,c,u),L(a2,c2,u),v),y=L(yb(z)+.030+pay,ust-pay,v);return[z,Math.min(.965,Math.max(.02,(y-yb(z))/Math.max(.02,yt(z)-yb(z))))]},nu,3,o);
    siyah();suv?w(-1.66,.90,-1.50,.33,.006,18):w(-1.36,.94,-.94,.30,.006,18);parlak();if(suv){w(-1.62,-1.02,-1.47,-1.00,.018,9,.014);w(-.95,-.06,-.95,-.06,.018,9,.014);w(.0,.84,.0,.34,.018,9,.014)}else{w(-1.28,-.98,-.95,-.92,.018,6,.014);w(-.93,-.06,-.88,-.06,.018,9,.014);w(.0,.88,.0,.31,.018,9,.014)}
    /* cam altı krom çıta */krom();yama(kub,s,(u,v)=>[L(suv?-1.70:-1.40,.98,u),.004],12,1,.0);{const P=[],F=[];const n=14;for(let i=0;i<=n;i++){const z=L(suv?-1.70:-1.42,.98,i/n),k=kub(z)[0];P.push([(k[0]+.006)*s,k[1]+.006,z],[(k[0]+.001)*s,k[1]+.024,z]);if(i){const a=i*2-2;F.push([a,a+2,a+3,a+1])}}b.mesh(P,F,1)}
    /* kapı aralıkları, kapı kolları, depo kapağı */b.s('#050606',.7);for(const z of suv?[-.98,-.03,.90]:[-.95,-.03,.93])yama(kes,s,(u,v)=>[z+(u-.5)*.013+(z>.5?.05*(1-v):z<-.5?-.10*(1-v)*(1-v):0),L(.55,6.0,v)],1,10,.0035);
    /* kaput ve bagaj hattı */yama(kes,s,(u,v)=>[L(z1-.30,1.0,u),L(7.05,7.13,v)],6,1,.003);yama(kes,s,(u,v)=>[z1-.300+.012*v,L(7.05,9.999,u)],5,1,.003);yama(kes,s,(u,v)=>[L(u0+.02,u0+.034,v),L(7.0,9.999,u)],4,1,.003);
    krom();for(const z of[-.80,.12]){const p=nk(kes,z,5.35,s);b.box(.022,.024,.185,p[0]+s*.012,p[1],z)}
    /* çamurluk ağzı: kalın siyah dudak */siyah();for(const w0 of[-zw,zw]){const P=[],F=[],n=14,q=suv?.055:.022;for(let i=0;i<=n;i++){const a=L(.02,Math.PI-.02,i/n),c=Math.cos(a),d=Math.sin(a),z=w0-AR*c,x=kes(Math.min(z1,Math.max(z0,w0-AR*.98*c)))[0][0]+.034;P.push([x*s,TW+dy+(AR-.004)*d,z],[(x+.012)*s,TW+dy+(AR+q)*d,w0-(AR+q)*c],[(x-.10)*s,TW+dy+(AR-.004)*d,z]);if(i){const a=i*3-3;F.push([a,a+3,a+4,a+1],[a+2,a+5,a+3,a])}}b.mesh(P,F,0)}
    /* ayna: köşeli kapak */const my=suv?1.125:.985,mx=(suv?.965:.945)*s;boya();b.box(.19,.115,.105,mx,my,.70,.90,.72);parlak();b.box(.165,.085,.012,mx,my+.014,.644);siyah();b.box(.13,.030,.05,s*(suv?.86:.84),my-.012,.70);b.s('#ff8a12',.3,0,0,.15).box(.10,.014,.012,mx,my+.05,.752);
    /* farlar: yana dönen köşeli cam, içinde ışık çizgisi */
    parlak();yama(kes,s,(u,v)=>[L(z1-.46+.16*v,z1-.002,u),L(4.2,6.1-.45*(1-u),1-v)],6,3,.006);const y1=kes(z1),fy=y1[4][1],X=(a,c)=>[s*a,c,z1+.006],dq=(p,q,r,t)=>s>0?b.quad(p,q,r,t):b.quad(q,p,t,r);
    dq(X(.40,fy-.055),X(y1[4][0]-.005,fy-.035),X(y1[6][0]+.01,y1[6][1]-.005),X(.42,y1[6][1]-.035));b.s('#fff3da',.2,0,0,1);for(const e of[.47,.60]){b.box(.085,.052,.012,s*e,fy-.030+.02*(e-.4),z1+.008)}yama(kes,s,(u,v)=>[L(z1-.36,z1-.01,u),L(5.35,5.62,v)],5,1,.012);
    /* stop: köşeli kırmızı bant */b.s('#8c0a08',.12,.1,0,.6);const a0=kes(z0),Xa=(a,c)=>[s*a,c,z0-.006],da=(p,q,r,t)=>s>0?b.quad(q,p,t,r):b.quad(p,q,r,t);da(Xa(.42,a0[4][1]+.02),Xa(a0[5][0]-.004,a0[5][1]+.012),Xa(a0[6][0]+.004,a0[6][1]-.030),Xa(.40,a0[6][1]-.045));yama(kes,s,(u,v)=>[L(z0+.002,z0+.34-.12*v,u),L(5.12,5.88,v)],5,2,.008);b.s('#ff2015',.25,0,0,.6);da(Xa(.44,a0[5][1]+.045),Xa(a0[5][0]-.02,a0[5][1]+.050),Xa(a0[5][0]-.025,a0[5][1]+.078),Xa(.44,a0[5][1]+.073));
    /* sis farı yuvası */siyah();b.box(.20,.10,.03,s*.62,kes(z1)[0][1]+.06,z1-.012,.86,1);
    krom();b.box(.13,.045,.03,s*.52,kes(z0)[0][1]-.055,z0+.02)}
  /* ızgara: çerçeve, yatay dilimler, arma */
  const c1=kes(z1),c0=kes(z0),gy=c1[0][1],gt=c1[6][1];krom();b.box(.80,.012,.018,0,gt-.052,z1+.004);b.s('#060708',.7);b.quad([-.36,gt-.175,z1+.005],[.36,gt-.175,z1+.005],[.40,gt-.052,z1+.005],[-.40,gt-.052,z1+.005]);b.s('#2a2d30',.35,.6);for(let i=0;i<4;i++)b.box(.72+.02*i,.009,.012,0,gt-.165+i*.029,z1+.006);krom();b.cyl(.036,.036,.012,10,0,0,0);b.at(0,gt-.112,z1+.010,0,o=>o.box(.07,.055,.012,0,-.027,0));
  /* tamponlar: alt hava ağzı, difüzör, plaka */
  siyah();b.box(1.02,.105,.03,0,gy+.015,z1-.008,.92,1);b.box(1.40,.055,.16,0,gy-.055,z1-.085,1.02,1);b.box(1.30,.16,.06,0,c0[0][1]-.075,z0+.030,1.04,1);for(const x of[-.3,-.1,.1,.3])b.box(.014,.10,.05,x,c0[0][1]-.10,z0+.006);
  b.s('#8c0a08',.12,.1,0,.25).box(.82,.026,.010,0,c0[5][1]+.050,z0-.004);
  b.s('#e4e4dc',.5).box(.50,.11,.014,0,gy+.085,z1+.012).box(.50,.11,.014,0,c0[2][1]+.05,z0-.012);b.s('#1448a8',.5).box(.045,.11,.016,-.228,gy+.085,z1+.012).box(.045,.11,.016,.228,c0[2][1]+.05,z0-.014);b.s('#16181a',.6);
  /* plaka yazısı: 34 GD 1923. Parçalar: a üst, g orta, d alt, f/e sol üst-alt, b/c sağ üst-alt */
  {const H={3:'agdbc',4:'fgbc',G:'afedcq',1:'bc',9:'abcdfg',D:'afedbc',2:'abged'},W=.030,Y=.058,k=.0085,y0=gy+.111,y1=c0[2][1]+.076;const st={a:[W,k,0,Y-k],g:[W,k,0,Y/2-k/2],q:[W*.55,k,W*.18,Y/2-k/2],d:[W,k,0,0],f:[k,Y/2,-W/2+k/2,Y/2],e:[k,Y/2,-W/2+k/2,0],b:[k,Y/2,W/2-k/2,Y/2],c:[k,Y/2,W/2-k/2,0]};
    [['3',-.185],['4',-.147],['G',-.092],['D',-.054],['1',-.006],['9',.034],['2',.072],['3',.110]].forEach(([c,x])=>{for(const p of H[c]){const[w,h,dx,dy]=st[p];b.box(w,h,.004,x+.024+dx,y0+dy,z1+.020).box(w,h,.004,-(x+.024+dx),y1+dy,z0-.020)}})}
  /* arka tampon basamağı, plaka yuvası */boya();b.box(1.44,.17,.055,0,c0[0][1]+.02,z0-.022,.97,.6);b.s('#15181a',.5).box(.60,.15,.010,0,c0[2][1]+.032,z0-.003,.94,1);
  /* bagaj dudağı ya da tavan spoyleri, anten */
  boya();if(suv)b.box(1.10,.028,.20,0,1.628,-1.66,.94,1);else b.box(1.30,.022,.10,0,c0[7][1]+.012,z0+.075,.96,.6);siyah();b.box(.028,.055,.10,0,(suv?1.70:1.468),-.92,.5,.35);
  if(suv){b.s('#8f959a',.3,.7);for(const x of[-1,1]){b.box(.030,.022,1.75,x*.60,1.735,-.55);for(const z of[-1.35,-.55,.25])b.box(.026,.06,.07,x*.60,1.685,z)}}
  /* karanlık davlumbaz ve taban */b.s('#050606',.95);for(const w of[-zw,zw])b.box(1.30,.60,.86,0,.17,w);b.box(1.64,.10,3.7,0,.20+dy,0);
  if(op.teker!==0)for(const w of[-zw,zw])for(const x of[-1,1])teker(b,x*.805,w,TW+dy,.225)}
/* lastik yanağı, jant kenarı, beş çift kol, disk */
export function teker(b,x,z,r=.34,w=.22){b.st.push(b.M.clone());b.M.multiply(new T.Matrix4().makeTranslation(x,r,z)).multiply(new T.Matrix4().makeRotationZ(x>0?-Math.PI/2:Math.PI/2));b.s('#0b0b0c',.92).lathe([[r*.66,w*.47],[r*.80,w*.53],[r*.95,w*.44],[r,w*.28],[r,-w*.5]],18);b.s('#b4babe',.22,.85).lathe([[r*.60,w*.36],[r*.64,w*.50],[r*.68,w*.48]],18);b.s('#17191b',.7,.3).lathe([[0,w*.12],[r*.60,w*.12],[r*.60,w*.36]],14);b.s('#6d7276',.35,.8).lathe([[0,w*.20],[r*.38,w*.20],[r*.38,w*.13]],12);
  b.s('#b4babe',.24,.85);b.nm();for(let i=0;i<5;i++)for(const d of[-.13,.13]){const a=i/5*Math.PI*2+d,c=Math.cos(a),s=Math.sin(a),q=(R,h,y)=>[c*R-s*h,y,s*R+c*h];b.quad(q(r*.10,.017,w*.42),q(r*.62,.014,w*.40),q(r*.62,-.014,w*.40),q(r*.10,-.017,w*.42))}b.lathe([[r*.15,w*.38],[r*.13,w*.45],[0,w*.46]],10);b.pop()}
