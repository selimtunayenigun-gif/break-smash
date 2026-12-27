// The body shop: rims, bumpers, wings and arches, built to fit each car from its own sheet metal
import {T,clamp,mix} from './gfx.js';
import {raw,join,geometry,xform,cyl} from './models.js';
import {rb} from './heavy.js';
const lin=c=>new T.Color(c),PI=Math.PI;
/* what things are made of. id: 0 paint, 3 chrome, 11 rim, 19 plain, 22 carbon, 15 lamp, 23 brake caliper */
const BL={c:'#0c0d0f',ro:.55,me:0,id:19},CF={c:'#ffffff',ro:.26,me:0,id:22},PT={c:'#ffffff',ro:.3,me:0,id:0},CR={c:'#d9dde2',ro:.12,me:1,id:3},RM={c:'#b9bdc4',ro:.28,me:.9,id:11},LP={c:'#ffffff',ro:.12,me:0,id:15},ST={c:'#5d6268',ro:.4,me:.8,id:19},CA={c:'#ffffff',ro:.3,me:0,id:23};

/* rows of points become a skin. shut: a row is a closed loop, ring: the last row meets the first, soft: round across the rows, cap: lids at both ends, from: a point the skin looks away from */
function skin(rows,m,{shut,ring,soft,cap,from}={}){
  const R=rows.length,C=rows[0].length,K=shut?C:C-1,pos=[],idx=[],put=p=>{pos.push(p[0],p[1],p[2]);return pos.length/3-1},mid=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length,a[2]+p[2]/r.length],[0,0,0]),mids=rows.map(mid),grid=soft?rows.map(r=>r.map(put)):null;let vote=0;
  const nrm=(a,b,c)=>{const A=a*3,B=b*3,D=c*3,ux=pos[B]-pos[A],uy=pos[B+1]-pos[A+1],uz=pos[B+2]-pos[A+2],vx=pos[D]-pos[A],vy=pos[D+1]-pos[A+1],vz=pos[D+2]-pos[A+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]};
  for(let j=0;j<K;j++){const j2=(j+1)%C,a=soft?rows.map((_,i)=>grid[i][j]):rows.map(r=>put(r[j])),b=soft?rows.map((_,i)=>grid[i][j2]):rows.map(r=>put(r[j2]));
    for(let i=0;i<(ring?R:R-1);i++){const k=(i+1)%R,q=[a[i],b[i],b[k],a[i],b[k],a[k]];idx.push(...q);const n=nrm(a[i],b[i],b[k]),n2=nrm(a[i],b[k],a[k]),c=[0,1,2].map(x=>(pos[a[i]*3+x]+pos[b[k]*3+x])/2),f=from?from(c):[0,1,2].map(x=>(mids[i][x]+mids[k][x])/2);vote+=(n[0]+n2[0])*(c[0]-f[0])+(n[1]+n2[1])*(c[1]-f[1])+(n[2]+n2[2])*(c[2]-f[2])}}
  if(vote<0)for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}
  if(cap)for(const [e,o] of [[0,1],[R-1,R-2]]){const v=rows[e].map(put),c=put(mids[e]),d=[0,1,2].map(x=>mids[e][x]-mids[o][x]);let s=0;const l=[];for(let j=0;j<C;j++){const n=nrm(c,v[j],v[(j+1)%C]);s+=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];l.push([c,v[j],v[(j+1)%C]])}for(const [x,y,z] of l)s<0?idx.push(y,x,z):idx.push(x,y,z)}
  const N=pos.length/3,nor=new Float32Array(N*3);for(let i=0;i<idx.length;i+=3){const n=nrm(idx[i],idx[i+1],idx[i+2]);for(let k=0;k<3;k++)for(let x=0;x<3;x++)nor[idx[i+k]*3+x]+=n[x]}
  for(let i=0;i<N*3;i+=3){const l=Math.hypot(nor[i],nor[i+1],nor[i+2])||1;nor[i]/=l;nor[i+1]/=l;nor[i+2]/=l}
  const col=new Float32Array(N*3),pro=new Float32Array(N*4),c=lin(m.c);for(let i=0;i<N;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;pro[i*4]=m.ro;pro[i*4+1]=m.me;pro[i*4+2]=m.ao??1;pro[i*4+3]=m.id}
  return {pos:Float32Array.from(pos),nor,col,pro,idx:Uint32Array.from(idx)};
}
const flip=p=>xform(p,-1,1,1),two=p=>[p,flip(p)];
const block=(w,h,d,x,y,z,m,o={})=>rb(w,h,d,x,y,z,m.c,{r:.012,st:.09,ro:m.ro,me:m.me,id:m.id,...o});
/* a round bar along points */
function tube(P,r,m,n=8){const rows=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],t=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=Math.abs(t.y)>.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0),s=u.clone().cross(t).normalize(),w=t.clone().cross(s);return Array.from({length:n},(_,k)=>{const c=Math.cos(k/n*2*PI)*r,q=Math.sin(k/n*2*PI)*r;return [p[0]+s.x*c+w.x*q,p[1]+s.y*c+w.y*q,p[2]+s.z*c+w.z*q]})});return skin(rows,m,{shut:true,soft:true,cap:true})}
/* a pipe one can look into */
const pipe=(x,y,z,r,l,ax='z',m=CR)=>[cyl(r,l,x,y,z,m.c,m.ro,m.me,ax,14),cyl(r*.8,l+.006,x,y,z,'#050505',.95,0,ax,12)];

/* ---------- rims: radius .72, face towards +x ---------- */
export const RIM=['steel','five','twin','mesh','deep','turbine','blade','star','offroad','turbofan','six','fork','wire'];
const rims={};
function spoke(a0,a1,w0,w1,{r0=.07,r1=.665,f0=.055,f1=.115,th=.05,n=6,b=.01,bend=0}={}){const rows=[];for(let i=0;i<=n;i++){const t=i/n,r=mix(r0,r1,t),a=mix(a0,a1,t)+bend*Math.sin(t*PI),w=mix(w0,w1,t)/2,f=mix(f0,f1,t*t),c=Math.cos(a),s=Math.sin(a);rows.push([[-w,f-th],[-w,f-b],[-w+b,f],[w-b,f],[w,f-b],[w,f-th]].map(([q,x])=>[x,r*c-q*s,r*s+q*c]))}return skin(rows,RM,{shut:true})}
const lathe=(L,m,n=44,o={})=>skin(Array.from({length:n},(_,i)=>{const a=i/n*2*PI;return L.map(([x,r])=>[x,r*Math.cos(a),r*Math.sin(a)])}),m,{ring:true,...o});
function rim(k){
  if(rims[k])return rims[k];const name=RIM[k],o=[],lip=['wire','six','mesh'].includes(name)?CR:RM;
  o.push(lathe([[-.15,.72],[-.15,.695],[-.11,.655],[.085,.645],[.125,.69],[.15,.70],[.15,.72]],name==='mesh'||name==='wire'?CR:RM,44,{from:c=>[c[0]-.2*Math.sign(c[0]||1)*(Math.abs(c[0])>.13?1:0),c[1]*1.4,c[2]*1.4]}));
  const hub=(r,x)=>{o.push(lathe([[x-.09,r],[x-.01,r],[x,r*.86],[x,.002]],RM,20,{from:()=>[x-.3,0,0]}));o.push(cyl(.045,.02,x+.006,0,0,'#101114',.4,.2,'x',12));for(let i=0;i<5;i++){const a=i/5*2*PI+.3;o.push(cyl(.014,.018,x+.006,Math.cos(a)*r*.68,Math.sin(a)*r*.68,CR.c,.15,1,'x',6))}};
  const each=(n,f)=>{for(let i=0;i<n;i++)f(i/n*2*PI,i)};
  if(name==='twin'){hub(.12,.075);each(5,a=>{for(const s of [1,-1])o.push(spoke(a+s*.20,a+s*.115,.062,.05,{f0:.065}))})}
  else if(name==='mesh'){hub(.13,.06);each(11,a=>{for(const s of [1,-1])o.push(spoke(a,a+s*.42,.03,.026,{r0:.1,f0:.05-(s>0?.004:0),f1:.075-(s>0?.004:0),th:.03,b:.006,n:5}))})}
  else if(name==='turbine'){hub(.12,.06);each(15,a=>o.push(spoke(a,a+.34,.03,.07,{f0:.05,f1:.12,th:.06,b:.008,bend:.05})))}
  else if(name==='star'){hub(.11,.05);each(5,a=>{o.push(spoke(a,a,.105,.19,{f0:.045,f1:.12,th:.055,b:.02}))})}
  else if(name==='turbofan'){o.push(lathe([[.11,.665],[.125,.64],[.10,.30],[.085,.17]],RM,48,{from:()=>[-.6,0,0]}));hub(.17,.095);each(16,a=>o.push(spoke(a,a+.22,.018,.05,{r0:.19,r1:.635,f0:.122,f1:.158,th:.05,b:.006,n:4})))}
  else if(name==='six'){hub(.13,.06);each(6,a=>o.push(spoke(a,a,.10,.085,{f0:.055,f1:.10,th:.06,b:.018})))}
  else if(name==='fork'){hub(.12,.06);each(7,a=>{o.push(spoke(a,a,.066,.058,{r1:.40,f0:.06,f1:.085,b:.012,n:3}));for(const s of [1,-1])o.push(spoke(a,a+s*.20,.05,.044,{r0:.37,r1:.665,f0:.083,f1:.118,b:.01,n:4}))})}
  else if(name==='wire'){o.push(cyl(.075,.20,.03,0,0,CR.c,.14,1,'x',16),cyl(.04,.07,.15,0,0,CR.c,.12,1,'x',10));each(30,(a,i)=>{const s=i%2?1:-1,x=i%4<2?.11:-.04;const r0=.07,b=a+s*.75;o.push(tube([[x,Math.cos(a)*r0,Math.sin(a)*r0],[i%3?.02:-.03,Math.cos(b)*.655,Math.sin(b)*.655]],.0075,CR,4))})}
  else return null;
  return rims[k]=join(o);
}
/* rim of any kind: from the file, or turned here */
export const rimOf=(w,k)=>raw(w,'rim'+k)||rim(k);

/* ---------- measuring the car ---------- */
/* rays along one axis against all sheet metal. 0: from the side (y,z), 1: from above (x,z), 2: from front or rear (x,y) */
function scan(list){
  const Q=[],bz=new Map(),bx=new Map(),S=.06,put=(m,a,b,i)=>{for(let k=Math.floor(a/S);k<=Math.floor(b/S);k++){let l=m.get(k);if(!l)m.set(k,l=[]);l.push(i)}};
  for(const p of list)if(p)for(let i=0;i<p.idx.length;i+=3){const t=[];for(let k=0;k<3;k++){const v=p.idx[i+k]*3;t.push(p.pos[v],p.pos[v+1],p.pos[v+2])}const n=Q.push(t)-1;put(bz,Math.min(t[2],t[5],t[8]),Math.max(t[2],t[5],t[8]),n);put(bx,Math.min(t[0],t[3],t[6]),Math.max(t[0],t[3],t[6]),n)}
  const A=[[1,2,0],[0,2,1],[0,1,2]];
  return (ax,u,v,s=1)=>{const [U,V,W]=A[ax],l=(ax===2?bx.get(Math.floor(u/S)):bz.get(Math.floor(v/S)))||[];let b=null;for(const i of l){const t=Q[i],x0=t[U]-u,y0=t[V]-v,x1=t[3+U]-u,y1=t[3+V]-v,x2=t[6+U]-u,y2=t[6+V]-v,a=x1*y2-x2*y1,c=x2*y0-x0*y2,d=x0*y1-x1*y0;if((a<0||c<0||d<0)&&(a>0||c>0||d>0))continue;const e=a+c+d;if(Math.abs(e)<1e-9)continue;const w=(a*t[W]+c*t[3+W]+d*t[6+W])/e;if(b===null||w*s>b*s)b=w}return b}
}
const bbox=p=>{const a=[9,9,9],b=[-9,-9,-9];for(let i=0;i<p.pos.length;i++){const k=i%3;a[k]=Math.min(a[k],p.pos[i]);b[k]=Math.max(b[k],p.pos[i])}const min=new T.Vector3(...a),max=new T.Vector3(...b);return {min,max,getCenter:v=>v.copy(min).add(max).multiplyScalar(.5)}};
const plans=new WeakMap();
function plan(d){let p=plans.get(d);if(p)return p;const M=d.M,H0=M.H-(d.lift||0),L=[d.body,...(d.glass||[])];for(const k in d.P)if(!/^(engine|ex|roof)$/.test(k)&&d.P[k])L.push(d.P[k]);const cast=scan(L),top=(x,z)=>cast(1,Math.abs(x),z,1),lo=(f,a,b,s)=>{let m=null;for(let y=a;y<=b+1e-4;y+=.035){const v=f(y);if(v!==null&&(m===null||v*s>m*s))m=v}return m};
  const side=(z,a,b)=>lo(y=>cast(0,y,z,1),a,b,1),end=(dir,x,a,b)=>lo(y=>cast(2,x,y,dir),a,b,dir);
  /* the outline of a bumper from wheel to wheel, with the direction that points away from the car */
  const line=(dir,a,b,to)=>{const bb=bbox(dir>0?d.P.bumpF:d.P.bumpR),hw=bb.max.x*.97,H=[];let z=null;for(let i=0;i<=13;i++){const x=.002+hw*Math.sin(i/13*PI/2),q=end(dir,x,a,b);if(q===null||(z!==null&&Math.abs(q-z)>.22))break;z=q;H.push([x,z])}
    for(let q=z-dir*.07;(q-to)*dir>0;q-=dir*.07){const x=side(q,a,b);if(x!==null)H.push([Math.max(x,H[H.length-1][0]-.03),q])}
    for(let k=0;k<2;k++)for(let i=1;i<H.length-1;i++){H[i]=[(H[i-1][0]+2*H[i][0]+H[i+1][0])/4,(H[i-1][1]+2*H[i][1]+H[i+1][1])/4]}
    const P=[...H.slice(1).reverse().map(p=>[-p[0],p[1]]),...H],l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const all=l[l.length-1];
    return P.map((p,i)=>{const u=P[Math.max(0,i-1)],v=P[Math.min(P.length-1,i+1)];let nx=v[1]-u[1],nz=u[0]-v[0];const q=Math.hypot(nx,nz)||1;nx/=q;nz/=q;if(nx*p[0]+nz*(p[1]-dir*(Math.abs(to)-.2))<0){nx=-nx;nz=-nz}return {x:p[0],z:p[1],nx,nz,e:clamp(Math.min(l[i],all-l[i])/.18,0,1)}})};
  /* where the car ends on top: rear edge of the boot lid, or of the roof when there is none */
  let z0=9;for(let i=2;i<d.body.pos.length;i+=3)z0=Math.min(z0,d.body.pos[i]);const edge=x=>{for(let z=z0;z<0;z+=.02){const y=top(x,z),q=top(x,z+.12);if(y!==null&&q!==null&&y>H0*(H0>1.8?.86:.45)&&q-y<.05&&Math.abs(q-y)<.09)return {x,z,y}}return null};
  const E=edge(.22)||{x:.22,z:z0+.05,y:top(.22,z0+.1)||H0*.7};const roof=[];for(let z=M.L[0];z<M.L[1];z+=.04){const y=top(.05,z);if(y!==null&&y>H0-.09)roof.push(z)}
  p={H:H0,cast,top,side,end,line,edge,E,z0,roof:[roof[0]??-.4,roof[roof.length-1]??.3]};plans.set(d,p);return p}
const sweep=(L,y,sec,m,o={})=>skin(L.map((p,i)=>sec(p,i).map(([n,h])=>[p.x+p.nx*n,y+h,p.z+p.nz*n])),m,{shut:true,cap:true,...o});

/* ---------- the parts ---------- */
/* a wing across the car: chord c, height curve and thickness, closed profile */
const foil=(hw,y,z,c,m,{th=.022,tilt=.16,drop=.02,n=14}={})=>{const pr=[[0,.0],[.12,.75],[.4,1],[.75,.55],[1,.06],[1,-.06],[.6,-.35],[.2,-.4]];return skin(Array.from({length:n+1},(_,i)=>{const x=mix(-hw,hw,i/n),k=Math.pow(Math.abs(x)/hw,3);return pr.map(([u,v])=>[x,y+v*th+u*c*tilt-k*drop,z+c*.5-u*c])}),m,{shut:true,soft:true,cap:true})};
const patch=(f,m,n=8,k=4)=>skin(Array.from({length:n+1},(_,i)=>Array.from({length:k+1},(_,j)=>f(i/n,j/k))),m,{soft:true,from:()=>[0,-20,0]});
const BUILD={
  fb(v,S,d,add){const b=bbox(d.P.bumpF),y=b.min.y,h=b.max.y-y,to=d.M.wh.F[0]+(d.M.wh.F[2]||d.M.wh.F[1])+.05,big=!!d.c.build,L=S.line(1,y+.03,y+Math.min(.16,h*.5),to),o=[];
    if(v===1)o.push(sweep(L,y-.03,p=>[[-.07,.07],[.012,.055],[.05*p.e+.004,.014],[.05*p.e+.004,0],[-.07,0]],BL));
    else if(v===2){o.push(sweep(L,y-.035,p=>[[-.12,.02],[.12*p.e+.006,.018],[.12*p.e+.006,0],[-.12,0]],CF));for(const s of [1,-1]){const x=s*.30,f=S.end(1,.30,y+.1,y+.22)??b.max.z;o.push(tube([[x,y-.02,f+.085],[x,y+.17,f-.01]],.008,CR,6))}
      const R=L.filter(p=>p.x>0&&p.nx>.45);if(R.length>3)for(const k of [0,1]){const n=Math.min(6,R.length),q=R.slice(0,n),yy=y+.13+k*.11;o.push(...two(skin(q.map((p,i)=>{const t=i/(n-1),w=.075*Math.sin(PI*(.25+.75*t)),u=yy+.09*t,X=S.side(p.z,u-.02,u+.02)??p.x;return [[X-.02,u,p.z],[X-.02,u+.008,p.z],[X+w,u+.016,p.z],[X+w,u+.008,p.z]]}),CF,{shut:true,cap:true})))}}
    else if(v===3){const f=big?1.6:1,r=.026*f,w=b.max.x*.86,at=(x,yy)=>(S.end(1,Math.min(Math.abs(x),b.max.x*.9),yy-.06,yy+.06)??b.max.z)+.085*f,bar=(yy,k)=>tube(Array.from({length:13},(_,i)=>{const x=mix(-w*k,w*k,i/12),e=Math.pow(Math.abs(i/6-1),4);return [x,yy,Math.max(at(0,y+h*.55)-.03,at(x,yy))-e*.10*f]}),r,ST,9),y1=y+h*.42,y2=b.max.y+.13*f,z=Math.max(at(0,y1),at(0,y2));o.push(bar(y1,1),bar(y2,.78));for(const s of [1,-1]){o.push(tube([[s*w*.36,y-.01,z-.03],[s*w*.36,y1,z],[s*w*.36,y2,at(w*.36,y2)],[s*w*.33,y2+.10*f,z-.05]],r,ST,9),tube([[s*w,y1,at(w,y1)-.10*f],[s*w*.93,(y1+y2)/2,at(w*.9,y1)-.10*f],[s*w*.78,y2,Math.max(at(0,y+h*.55)-.03,at(w*.78,y2))-.10*f]],r,ST,9));const lz=at(0,y2)+.02;o.push(cyl(.075*f,.06,s*w*.17,y2+.075*f,lz-.01,'#101113',.5,.3,'z',16),lamp(s*w*.17,y2+.075*f,lz+.021,.066*f))}o.push(tube([[-w*.33,y2+.10*f,z-.05],[w*.33,y2+.10*f,z-.05]],r*.8,ST,8));
      o.push(skin([0,1,2,3].map(i=>{const t=i/3;return [-1,-.5,0,.5,1].map(x=>[x*w*.5,mix(y+h*.36,y-.05,t),z-.015-.09*t*t])}),{c:'#8d9298',ro:.4,me:.8,id:19},{from:()=>[0,0,-9]}))}
    else if(v===4){const w=b.max.x*.60,yt=Math.min(b.max.y-.03,y+h*.86),yb=y+h*.16,f=(x,yy,o2)=>[x,yy,(S.end(1,Math.min(Math.abs(x),b.max.x*.88),yy-.02,yy+.02)??b.max.z)+o2];const pa=(x0,x1,ya,yb2,m,e,n=12)=>skin(Array.from({length:n+1},(_,i)=>Array.from({length:5},(_,j)=>{const t=j/4,k=1-.14*t;return f(mix(x0,x1,i/n)*k,mix(ya,yb2,t),e)})),m,{soft:true,from:()=>[0,.4,0]});o.push(pa(-w,w,yb,yt,{...BL,ro:.8},.009));for(let i=1;i<4;i++){const yy=mix(yb,yt,i/4);o.push(tube(Array.from({length:13},(_,k)=>f(mix(-w*.93,w*.93,k/12),yy,.012)),.0065,ST,5))}
      const fr=[];for(let i=0;i<=10;i++)fr.push(f(mix(-w,w,i/10),yb,.012));for(let i=0;i<=4;i++)fr.push(f(w*(1-.14*i/4),mix(yb,yt,i/4),.012));for(let i=10;i>=0;i--)fr.push(f(mix(-w,w,i/10)*.86,yt,.012));for(let i=4;i>=0;i--)fr.push(f(-w*(1-.14*i/4),mix(yb,yt,i/4),.012));o.push(tube(fr,.015,PT,6));
      for(const s of [1,-1])o.push(pa(s*b.max.x*.70,s*b.max.x*.86,yb+.02,yt-.02,{...BL,ro:.8},.011,4));o.push(sweep(L,y-.03,p=>[[-.07,.06],[.02,.045],[.075*p.e+.004,.012],[.075*p.e+.004,0],[-.07,0]],CF))}
    add('bumpF',o)},
  rb(v,S,d,add){const b=bbox(d.P.bumpR),y=b.min.y,h=b.max.y-y,o=[],to=d.M.wh.R[0]-(d.M.wh.R[2]||d.M.wh.R[1])-.05,re=x=>S.end(-1,Math.min(Math.abs(x),b.max.x*.86),y+.02,y+.2)??b.min.z;
    if(v===1||v===2){const w=b.max.x*(v===1?.56:.70),e=v===1?.03:.11,H=v===1?.10:.15;o.push(skin(Array.from({length:11},(_,i)=>{const x=mix(-w,w,i/10),z=re(x);return [[x,y-.03,z+.34],[x,y-.03+H*.35,z+.14],[x,y-.03+H,z-e],[x,y-.045+H,z-e],[x,y-.05+H*.35,z+.14],[x,y-.045,z+.34]]}),CF,{shut:true,cap:true}));const n=v===1?4:6;for(let i=0;i<n;i++){const x=mix(-w*.82,w*.82,i/(n-1)),z=re(x);o.push(skin([-.006,.006].map(q=>[[x+q,y-.02,z+.30],[x+q,y-.03+H*.9,z-e+.004],[x+q,y-.06,z-e+.004],[x+q,y-.06,z+.26]]),v===1?BL:CF,{shut:true,cap:true}))}
      if(v===2){const L=S.line(-1,y+.03,y+Math.min(.16,h*.5),to);for(const s of [1,-1]){const q=L.filter(p=>p.x*s>w*.97);if(q.length>2)o.push(sweep(q,y-.03,p=>[[-.06,.07],[.012,.055],[.05*p.e+.004,.012],[.05*p.e+.004,0],[-.06,0]],BL))}}o.push(block(.07,.035,.02,0,y+H*.55,re(0)-e-.004,{c:'#ff2a1a',ro:.2,me:0,id:5}))}
    else{const f=d.c.build?1.5:1,r=.026*f,w=b.max.x*.84,z=x=>re(x)-.08*f,bar=yy=>tube(Array.from({length:11},(_,i)=>{const x=mix(-w,w,i/10),e=Math.pow(Math.abs(i/5-1),4);return [x,yy,z(0)+e*.10*f]}),r,ST,9);o.push(bar(y+h*.2),bar(y+h*.85));for(const s of [1,-1])o.push(tube([[s*w,y+h*.2,z(0)+.1*f],[s*w,y+h*.85,z(0)+.1*f]],r,ST,8),tube([[s*w*.45,y+h*.2,z(0)],[s*w*.45,y+h*.85,z(0)]],r,ST,8));o.push(lathed(0,y+h*.2-.05,z(0)-.03,.05,.012,'#d8321e'))}
    add('bumpR',o)},
  sk(v,S,d,add){const M=d.M,zr=M.wh.R[0]+(M.wh.R[2]||M.wh.R[1])+.035,zf=M.wh.F[0]-(M.wh.F[2]||M.wh.F[1])-.035;let y=.2,mx=0;const zm=(zr+zf)/2;for(let q=.12;q<.7;q+=.02){const x=S.cast(0,q,zm,1);if(x!==null&&x>M.track*.9){y=q;break}}const n=16,L=Array.from({length:n+1},(_,i)=>{const t=i/n,z=mix(zr,zf,t);return {x:S.side(z,y,y+.14)??M.W,z,nx:1,nz:0,t,e:clamp(Math.min(t,1-t)/.09,0,1)}});for(let k=0;k<2;k++)for(let i=1;i<n;i++)L[i].x=(L[i-1].x+2*L[i].x+L[i+1].x)/4;
    let o;if(v===1)o=[sweep(L,y-.045,p=>[[-.05,.10],[.012,.085],[.035*p.e+.01,.03],[.03*p.e+.01,0],[-.05,0]],PT)];
    else if(v===2)o=[sweep(L,y-.05,p=>[[-.05,.022],[.085*p.e+.01,.018],[.085*p.e+.01,0],[-.05,0]],CF),sweep(L,y-.03,p=>[[-.05,.09],[.01,.075],[.024,.02],[.02,0],[-.05,0]],BL),skin([0,1,2,3].map(i=>{const t=i/3,z=zr+.02+.26*(1-t),x=L[1].x+.075;return [[x,y-.045,z],[x+.01,y-.045,z],[x+.01+.01*t,y-.035+.16*t*t,z],[x+.01*t,y-.035+.16*t*t,z]]}),CF,{shut:true,cap:true})];
    else{o=[tube(L.map(p=>[p.x+.10*p.e-.02,y-.02,p.z]),.03,ST,10)];for(const t of [.2,.5,.8]){const p=L[Math.round(t*n)];o.push(tube([[p.x-.06,y+.03,p.z],[p.x+.08,y-.02,p.z]],.018,BL,6))}for(const t of [.33,.67]){const p=L[Math.round(t*n)];o.push(block(.09,.012,.36,p.x+.082,y+.008,p.z,BL))}}
    const g=join(o);add('skirtL',[g],1);add('skirtR',[flip(g)],1)},
  wb(v,S,d,add){const M=d.M;for(const f of ['F','R']){const [zc,yc,ar]=M.wh[f],r0=ar-.004,r1=ar+(v===1?.095:.13),bu=v===1?.055:.085,yl=.20,rows=[],ax=[];const lim=a=>yc+r1*Math.sin(a);for(let i=0;i<=26;i++){const a=mix(-.42,PI+.42,i/26);if(lim(a)<yl||yc+r0*Math.sin(a)<yl-.03)continue;ax.push(a)}
      const X=ax.map(a=>{let m=null;for(const q of [.0,.03]){const x=S.cast(0,yc+(r1+q)*Math.sin(a),zc+(r1+q)*Math.cos(a),1);if(x!==null&&(m===null||x>m))m=x}return m}),ok=X.filter(x=>x!==null),av=ok.length?ok.reduce((a,b)=>a+b)/ok.length:M.W;for(let i=0;i<X.length;i++)X[i]=X[i]===null||X[i]<av-.12?av:X[i];for(let k=0;k<3;k++)for(let i=1;i<X.length-1;i++)X[i]=(X[i-1]+2*X[i]+X[i+1])/4;const xm=Math.max(...X);
      ax.forEach((a,i)=>{const c=Math.cos(a),s=Math.sin(a),b=X[i],o=mix(b,xm,.55)+bu,p=(r,x)=>[x,yc+r*s,zc+r*c];rows.push([p(r0,b-.09),p(r0,o-.012),p(r0+.012,o),p(mix(r0,r1,.55),o-.008),p(r1-.012,b+.022),p(r1,b-.012)])});if(rows.length<4)continue;
      const g=[skin(rows,v===2&&f==='X'?CF:PT,{from:c=>[c[0]-.4,yc+(c[1]-yc)*1.02,zc+(c[2]-zc)*1.02]})];for(let i=1;i<rows.length-1;i+=3){const q=rows[i][4];g.push(cyl(.011,.012,q[0]+.004,q[1],q[2],'#c9cdd2',.2,1,'x',6))}
      const p=join(g);if(f==='F'&&d.P.fendL){add('fendL',[p]);add('fendR',[flip(p)])}else{const n=f==='F'?'arcF':'arcR';add(n+'L',[p],1);add(n+'R',[flip(p)],1)}}},
  hd(v,S,d,add,n){const b=bbox(d.P.hood),z=t=>mix(b.min.z,b.max.z,t),y=(x,q)=>S.top(x,q)??b.max.y,o=[];
    if(v===1){const w=.30;o.push(skin(Array.from({length:13},(_,i)=>{const t=i/12,q=mix(z(.06),z(.90),t),h=.055*Math.pow(Math.sin(PI*Math.pow(t,.7)),.8);return Array.from({length:11},(_,j)=>{const u=j/5-1,x=u*w*(1-.15*t);return [x,y(x,q)+.003+h*Math.pow(Math.max(0,1-u*u*u*u),.9),q]})}),PT,{soft:true,from:()=>[0,-9,0]}))}
    else if(v===2){const w=.24,zf=z(.66),zb=z(.12),row=(q,h)=>Array.from({length:11},(_,j)=>{const u=j/5-1,x=u*w;return [x,y(x,q)+.002+h*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),6)),.8),q]});o.push(skin(Array.from({length:10},(_,i)=>{const t=i/9;return row(mix(zf,zb,t),.10*Math.pow(1-t,.75))}),PT,{soft:true,from:()=>[0,-9,0]}));const a=row(zf-.012,.092),c=row(zf-.012,0);o.push(skin([a,c],{...BL,ro:.9},{from:()=>[0,0,-9]}));o.push(tube(row(zf,.10),.008,BL,6))}
    else if(v===3)for(const s of [1,-1]){const x0=b.max.x*.28,x1=b.max.x*.66;o.push(skin(Array.from({length:7},(_,i)=>[0,.5,1].map(j=>{const x=s*mix(x0,x1,j),q=mix(z(.34),z(.72),i/6);return [x,y(x,q)+.004,q]})),{...BL,ro:.9},{soft:true,from:()=>[0,-9,0]}));for(let i=0;i<5;i++){const q=mix(z(.36),z(.70),i/4);o.push(skin([0,.5,1].map(j=>{const x=s*mix(x0+.01,x1-.01,j),h=y(x,q);return [[x,h+.006,q-.028],[x,h+.026,q+.022],[x,h+.020,q+.024],[x,h,q-.026]]}),CF,{shut:true,cap:true}))}}
    else if(v===4){const p=n.P.hood,q={...p,f:null,pro:p.pro.slice()};for(let i=3;i<q.pro.length;i+=4)if(q.pro[i]<.5){q.pro[i]=22;q.pro[i-3]=.26}q.hb=p.hb||b;n.P.hood=q;for(const s of [1,-1]){const x=s*b.max.x*.72,k=z(.90);o.push(cyl(.02,.022,x,y(x,k)+.008,k,CR.c,.15,1,'y',10))}}
    else{const c=z(.42),h=y(0,c)-.05,e=[block(.34,.13,.46,0,h+.06,c,{c:'#c3c8ce',ro:.18,me:1,id:3},{r:.03}),...[-.18,-.09,0,.09,.18].map(q=>block(.355,.135,.018,0,h+.06,c+q,{c:'#9ba1a8',ro:.25,me:1,id:3},{r:.008})),block(.30,.05,.36,0,h+.145,c,ST),block(.36,.16,.30,0,h+.245,c-.02,{...PT},{r:.05}),block(.31,.105,.02,0,h+.25,c+.135,{...BL,ro:.9},{r:.02})];for(const x of [-.1,0,.1])e.push(cyl(.042,.012,x,h+.25,c+.150,'#c62a1c',.35,.3,'z',12));e.push(cyl(.085,.05,0,h+.06,c+.27,'#b9bdc2',.2,1,'z',18),cyl(.05,.06,-.12,h-.08,c+.27,'#b9bdc2',.2,1,'z',14),block(.03,.16,.03,-.10,h-.01,c+.27,BL),block(.03,.16,.03,.055,h-.02,c+.27,BL));n.P.engine=join([n.P.engine,...e]);n.ext.push(...e);return}
    add('hood',o)},
  sp(v,S,d,add){const E=S.E,M=d.M,onRoof=E.y>S.H*.86,lid=d.P.lid?scan([d.P.lid]):()=>null,o=[],W=Math.min(M.W,S.side(E.z+.1,Math.max(.3,E.y-.3),E.y)??M.W);let base='wing';const own=(x,z)=>{const a=lid(1,x,z,1);return a!==null&&a>(S.top(x,z)??0)-.03};
    if(v===1){const P=[];for(let i=0;i<=10;i++){const x=.001+W*.86*i/10,e=S.edge(x);if(!e||Math.abs(e.z-E.z)>.24||Math.abs(e.y-E.y)>.12)break;P.push(e)}const L=[...P.slice(1).reverse().map(p=>({...p,x:-p.x})),...P],n=P.length-1;if(n<3)return;for(let k=0;k<2;k++)for(let i=1;i<L.length-1;i++)L[i].z=(L[i-1].z+2*L[i].z+L[i+1].z)/4;const a=onRoof?.02:.075,b=onRoof?.17:.05;o.push(skin(L.map((p,i)=>{const e=clamp((1-Math.abs(i-n)/n)/.12,.12,1),y=q=>S.top(p.x,p.z+q)??p.y;return [[p.x,y(.13)+.002,p.z+.13],[p.x,p.y+a*.45*e+.004,p.z+.03],[p.x,p.y+a*e,p.z-b*e],[p.x,p.y+a*e-.014,p.z-b*e-.004],[p.x,p.y-.02,p.z+.01],[p.x,y(.13)-.02,p.z+.12]]}),PT,{shut:true,cap:true}));if(own(.12,E.z+.05))base='lid'}
    else{const gt=v===3,dk=v===4,h=onRoof?(gt?.17:.11):gt?Math.min(.36,S.H+.09-E.y):dk?.20:.13,hw=W*(gt?.98:dk?.95:.90),c=gt?.27:.21,z=E.z+(onRoof?-.02:.03),y=E.y+h,m=gt?CF:PT,px=Math.min(W*.56,.5);o.push(foil(hw,y,z,c,m,{tilt:gt?.20:.14,drop:gt?0:.02}));
      if(gt){o.push(foil(hw,y+.052,z-c*.50,.10,CF,{tilt:.55,drop:0,th:.012}));for(const s of [1,-1])o.push(skin([hw-.002,hw+.010].map(x=>[[s*x,y-.075,z+c*.55],[s*x,y+.035,z+c*.55],[s*x,y+.125,z-c*.72],[s*x,y-.055,z-c*.72]]),PT,{shut:true,cap:true}))}
      if(dk){o.push(foil(hw*.97,y+.105,z-.02,.17,PT,{tilt:.2}));for(const s of [1,-1])o.push(skin([hw-.012,hw+.002].map(x=>[[s*x,y-.01,z+.11],[s*x,y+.13,z+.06],[s*x,y+.155,z-.11],[s*x,y+.02,z-.10]]),PT,{shut:true,cap:true}))}
      for(const s of [1,-1]){const x=s*px,zb=z+(onRoof?.09:.11),yb=S.top(px,zb)??E.y;o.push(skin([0,.33,.66,1].map(t=>{const yy=mix(yb-.03,y+.012,t),zz=mix(zb,z+.01,t),l=mix(.085,.05,t);return [[x-.009,yy,zz-l],[x+.009,yy,zz-l],[x+.009,yy,zz+l],[x-.009,yy,zz+l]]}),gt?BL:PT,{shut:true,cap:true}),block(.05,.016,.20,x,yb+.004,zb,BL))}if(own(px,z+.11))base='lid'}
    add(base,o,base==='wing'?1:0)},
  rf(v,S,d,add){const [a,b]=S.roof,y=(x,z)=>S.top(x,z)??S.H,W=Math.min(d.M.W,S.side((a+b)/2,S.H-.16,S.H-.06)??.5),o=[];if(v===1)return;
    const led=(z,w,h)=>{const n=Math.max(4,Math.round(w/.075)),yy=y(0,z)+h;o.push(block(w*2+.04,.085,.07,0,yy,z,BL,{r:.02}));for(let i=0;i<n;i++)o.push(lamp(mix(-w+.05,w-.05,i/(n-1)),yy,z+.037,Math.min(.034,w/n*.86)));for(const s of [1,-1])o.push(tube([[s*w*.8,y(w*.8,z)-.02,z-.02],[s*w*.8,yy-.03,z]],.013,BL,6))};
    if(v===2){const zf=mix(a,b,.90),zb=mix(a,b,.36),w=.20,row=(q,h)=>Array.from({length:9},(_,j)=>{const u=j/4-1,x=u*w;return [x,y(x,q)+.002+h*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),6)),.8),q]});o.push(skin(Array.from({length:8},(_,i)=>{const t=i/7;return row(mix(zf,zb,t),.10*Math.pow(1-t,.7))}),PT,{soft:true,from:()=>[0,-9,0]}),skin([row(zf-.012,.092),row(zf-.012,0)],{...BL,ro:.9},{from:()=>[0,0,-9]}),tube(row(zf,.10),.008,BL,6))}
    else if(v===3)led(b-.05,Math.min(.62,W*.92),.09);
    else{const w=Math.min(W*.93,.72),zf=b-.10,zb=Math.max(a+.05,b-1.45),h=.10,cor=(x,z)=>[x,y(w*.95,z)+h,z],r=.014;for(const k of [0,.075])o.push(tube([[-w,cor(0,zf)[1]+k,zf],[w,cor(0,zf)[1]+k,zf]],r,BL,7),tube([[-w,cor(0,zb)[1]+k,zb],[w,cor(0,zb)[1]+k,zb]],r,BL,7),...two(tube([zf,mix(zf,zb,.33),mix(zf,zb,.67),zb].map(z=>[w,cor(0,z)[1]+k,z]),r,BL,7)));for(let i=0;i<=5;i++){const z=mix(zf,zb,i/5);o.push(tube([[-w,cor(0,z)[1],z],[w,cor(0,z)[1],z]],.009,BL,5));if(i%2===1)for(const s of [1,-1])o.push(tube([[s*w*.92,y(w*.92,z)-.02,z],[s*w,cor(0,z)[1],z]],.014,BL,6))}
      const zc=mix(zf,zb,.60),yy=cor(0,zc)[1];o.push(tyreLie(0,yy+.075,zc,.27),block(.17,.24,.30,-w*.66,yy+.13,mix(zf,zb,.22),{c:'#7d2018',ro:.5,me:.1,id:19},{r:.03}),block(.17,.24,.30,-w*.66+.19,yy+.13,mix(zf,zb,.22),{c:'#4a5230',ro:.6,me:.1,id:19},{r:.03}),block(.34,.13,.26,w*.45,yy+.075,mix(zf,zb,.2),{c:'#22252a',ro:.6,me:.2,id:19},{r:.03}));const zz=zf+.04,q=cor(0,zf)[1]+.11,nn=6;o.push(block(w*1.7,.08,.06,0,q,zz,BL,{r:.02}));for(let i=0;i<nn;i++)o.push(lamp(mix(-w*.74,w*.74,i/(nn-1)),q,zz+.032,.033))}
    add('roof',o,1)},
  ex(v,S,d,add){const b=bbox(d.P.bumpR),y=b.min.y+.035,big=!!d.c.build,re=x=>S.end(-1,Math.min(Math.abs(x),b.max.x*.86),b.min.y+.01,b.min.y+.2)??b.min.z,o=[];
    if(v===1)for(const s of [1,-1])o.push(...pipe(s*b.max.x*.56,y,re(b.max.x*.56)+.05,.052,.24));
    else if(v===2)for(const x of [.065,.185])for(const s of [1,-1])o.push(...pipe(s*x,y+.02,re(x)+.02,.048,.24));
    else if(v===3){const M=d.M,z1=M.wh.R[0]+(M.wh.R[2]||M.wh.R[1])+.12,z2=M.wh.F[0]-(M.wh.F[2]||M.wh.F[1])-.1;let q=.2;for(let k=.12;k<.7;k+=.02){const x=S.cast(0,k,(z1+z2)/2,1);if(x!==null&&x>M.track*.9){q=k;break}}const X=(S.side((z1+z2)/2,q,q+.12)??M.W)+.02;for(const k of [0,.075])o.push(...two(tube([[X-.10,q+.01+k*.2,z2+.02],[X+.015,q+k,z2-.10],[X+.02,q+k,mix(z1,z2,.4)],[X+.02,q+k,z1+.1],[X+.08,q+k-.005,z1+.01+k*.6]],.034,CR,10)),...two(cyl(.027,.01,X+.082,q+k-.005,z1+.006+k*.6,'#050505',.95,0,'z',10)))}
    else{const H=S.H,z=big?(d.c.build==='bus'?-4.55:1.45):S.roof[0]+(d.id==='kasa'?-.04:.28),x=(S.side(z,.75,.95)??d.M.W)+.045,r=big?.075:.045,yb=big?.95:.55,T1=H+(big?.22:.16);const one=[tube([[x-.06,yb,z],[x,yb+.10,z],[x,mix(yb,T1,.5),z],[x,T1-.12,z],[x,T1-.04,z-.02],[x,T1,z-.10]],r,CR,12),cyl(r*1.18,(T1-yb)*.36,x,mix(yb,T1,.42),z,'#3a3d42',.4,.8,'y',14)];o.push(...one,...one.map(flip))}
    add('ex',o,1)}
};
const lamp=(x,y,z,r)=>{const p=cyl(r,.012,x,y,z,'#ffffff',.12,0,'z',12);for(let i=3;i<p.pro.length;i+=4)p.pro[i]=15;return p};
const lathed=(x,y,z,R,r,c)=>{const m={c,ro:.4,me:.3,id:19};return tubeRing(x,y,z,R,r,m)};
const tubeRing=(x,y,z,R,r,m)=>skin(Array.from({length:14},(_,i)=>{const a=i/14*2*PI;return Array.from({length:6},(_,k)=>{const b=k/6*2*PI,q=R+Math.cos(b)*r;return [x+q*Math.cos(a),y+q*Math.sin(a),z+Math.sin(b)*r]})}),m,{shut:true,ring:true,soft:true});
/* a spare wheel lying flat */
const tyreLie=(x,y,z,R)=>{const m={c:'#101114',ro:.85,me:0,id:19},a=skin(Array.from({length:20},(_,i)=>{const a=i/20*2*PI;return [[R*.62,-.07],[R*.94,-.075],[R,-.04],[R,.04],[R*.94,.075],[R*.62,.07]].map(([r,h])=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)])}),m,{shut:true,ring:true});return join([a,cyl(R*.63,.09,x,y,z,'#8b9096',.35,.8,'y',18)])};

/* the caliper stands still while the wheel turns; three stand-ins for all cars */
let cal=null;export const caliper=()=>cal??=geometry(blank(skin(Array.from({length:7},(_,i)=>{const a=mix(-.55,.55,i/6);return [[-.05,.40],[.075,.40],[.085,.43],[.085,.555],[.07,.58],[-.05,.58]].map(([x,r])=>[x,r*Math.sin(a),r*Math.cos(a)])}),CA,{shut:true,cap:true})));
const blank=p=>{const n=p.pos.length/3;return {...p,dmg:new Float32Array(n),wear:new Float32Array(n*2)}};

/* ---------- a car with everything that was chosen for it ---------- */
export const GEO=['w','ws','tw','fb','rb','sk','wb','hd','sp','rf','ex','rh'];
const RS=[1,1.09,1.17,.90],TW=[1,1.18,1.36],TR=[0,.04,.07],LIFT=[0,-.045,.07,.14];
/* what can be put on which car */
export function fits(c,s,v){if(!v)return true;const big=!!c.build,mon=!!c.big;if(big)return !['sk','wb','hd','sp','rh'].includes(s)&&!(s==='fb'&&v!==3)&&!(s==='rb'&&v!==3)&&!(s==='rf'&&v!==3)&&!(s==='ex'&&v!==4);
  if(mon&&(['wb','rh','sk'].includes(s)||(s==='ex'&&v===3)))return false;if(s==='rf'&&c.id==='roda')return v===1;if(s==='rf'&&v===1)return ['halk','dolmus','turna','roda','dag','monster'].includes(c.id);if(s==='ex'&&v===4)return ['kasa','dag','monster','dolmus'].includes(c.id);return true}
export function kit(d,L,w,far){
  const c={...d.c,id:d.id},g=s=>fits(c,s,L[s]||0)?L[s]||0:0,n={...d,P:{...d.P},M:{...d.M},ext:[],geo:[],piece:[]},S=plan(d);
  const add=(k,l,fresh)=>{if(!l.length)return;const p=join(l);n.ext.push(p);if(fresh||!n.P[k]){n.P[k]=p}else{const hb=n.P[k].hb||bbox(n.P[k]);n.P[k]=join([n.P[k],p]);n.P[k].hb=hb}n.piece.push(n.P[k])};
  if(g('rf'))delete n.P.roof;
  for(const s of ['hd','fb','rb','wb','sk','sp','rf','ex'])if(g(s))BUILD[s](g(s),S,d,add,n);
  const wb=g('wb');n.M.track+=TR[wb];n.M.tw=(d.M.tw||1)*TW[g('tw')];n.lift=(d.lift||0)+LIFT[g('rh')];n.inner=.70*RS[g('ws')];
  if(g('w')||g('ws')){const k=RS[g('ws')],R=(g('w')&&rimOf(w,g('w')-1))||d.rimOnly,ty={...d.tyre,f:null,pos:d.tyre.pos.slice()};if(k!==1)for(let i=0;i<ty.pos.length;i+=3){const y=ty.pos[i+1],z=ty.pos[i+2],r=Math.hypot(y,z),q=1-(1-r)*(1-.70*k)/.30;ty.pos[i+1]=y/r*q;ty.pos[i+2]=z/r*q}
    const rim=join([xform(R,1,k,k),xform(raw(w,'brake'),1,Math.min(k,1.1),Math.min(k,1.1))]);n.wg=[geometry(blank(join([ty,rim]))),geometry(blank(rim))];n.geo.push(...n.wg)}
  if(n.ext.length||g('rf')){const q=join([d.lod,...n.ext]),e=n.shade=new T.BufferGeometry();e.setAttribute('position',new T.BufferAttribute(q.pos,3));e.setIndex(new T.BufferAttribute(q.pos.length/3<65536?Uint16Array.from(q.idx):q.idx,1));e.computeBoundingSphere();n.geo.push(e)}
  /* the light versions for the distance wear the parts too */
  if(far){const W=d.M.wh,wl=raw(w,'lod'),wh=[];for(const f of ['F','R'])for(const s of [1,-1])wh.push(xform(wl,W[f][1]*(n.M.tw||1)*s,W[f][1],W[f][1],s*n.M.track,W[f][1],W[f][0]));n.flat=join([d.lod,g('rf')?null:d.P.roof,...n.ext,...wh]);n.far=geometry(join([d.farLod||d.lod,...n.ext,...wh]));n.geo.push(n.far);n.piece.push(n.flat)}
  n.ext=null;return n}
/* the others in a race have been to the shop as well */
export const RIVALS=[{w:10,ws:1,tw:1,fb:2,rb:2,sk:2,sp:3,wc:3,s:2},{w:12,ws:1,fb:1,rb:1,sk:1,sp:1,hd:2,wc:1,s:3},{w:11,ws:1,tw:1,fb:4,sk:2,wb:1,sp:4,wc:4,s:8,rh:1},{w:4,ws:2,fb:4,rb:2,hd:3,sp:2,wc:0,s:5},{w:13,tw:2,hd:5,ex:3,sp:1,s:6,c2:'#f2b705'}];
