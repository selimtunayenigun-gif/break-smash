// Short sounds, made once at the start instead of being loaded
const TAU=Math.PI*2;
const mk=(sr,sec,f)=>{const n=sr*sec|0,o=new Float32Array(n);f(o,n,sr);const e=Math.min(n,sr*.012|0);for(let i=0;i<e;i++)o[n-1-i]*=i/e;let p=0;for(const x of o)p=Math.max(p,Math.abs(x));if(p>0)for(let i=0;i<n;i++)o[i]*=.85/p;return o};
let s=91;const R=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296*2-1;
/* filtered noise with a falling pitch and a decay */
const nz=(o,n,sr,{a=1,d=.1,f0=2000,f1=0,q=.6,at=.001,t0=0,hp=0})=>{let x=0,b=0,l=0;for(let i=t0*sr|0;i<n;i++){const t=i/sr-t0,f=f1+(f0-f1)*Math.exp(-t/(d*.8)),k=2*Math.sin(Math.PI*Math.min(.16,f/sr)),e=Math.min(1,t/at)*Math.exp(-t/d);b+=k*x;const h=R()-b-q*x;x+=k*h;const y=hp?x:b;o[i]+=y*e*a}};
const tone=(o,n,sr,f,{a=1,d=.2,at=.002,t0=0,sl=0,h=[1]})=>{let p=0;for(let i=t0*sr|0;i<n;i++){const t=i/sr-t0;p+=(f*(1+sl*Math.exp(-t/.03)))/sr;let y=0;for(let k=0;k<h.length;k++)y+=Math.sin(TAU*p*(k+1))*h[k];o[i]+=y*a*Math.min(1,t/at)*Math.exp(-t/d)}};
const modes=(o,n,sr,L,a,d)=>{for(const [f,g,k] of L)tone(o,n,sr,f,{a:a*g,d:d*k,at:.0006})};
const sheet=[[211,.5,1.2],[347,.7,1],[523,.6,.8],[797,.55,.7],[1163,.45,.5],[1741,.35,.35],[2593,.25,.22],[3911,.16,.14]];
export const FX={
  hit:sr=>mk(sr,.42,(o,n)=>{nz(o,n,sr,{a:1.3,d:.035,f0:3800,f1:300});tone(o,n,sr,82,{a:.9,d:.075,sl:.9});modes(o,n,sr,sheet,.16,.10)}),
  smash:sr=>mk(sr,.6,(o,n)=>{nz(o,n,sr,{a:1.1,d:.05,f0:5200,f1:900,hp:1});for(let i=0;i<9;i++)nz(o,n,sr,{a:.5*(1-i/11),d:.016,f0:1500+Math.abs(R())*3000,q:.25,t0:.03+i*.035+Math.abs(R())*.02,hp:1});tone(o,n,sr,140,{a:.5,d:.05})}),
  boom:sr=>mk(sr,1.5,(o,n)=>{nz(o,n,sr,{a:1.6,d:.34,f0:1500,f1:70,q:.9});tone(o,n,sr,46,{a:1.0,d:.30,sl:1.2});nz(o,n,sr,{a:.5,d:.5,f0:500,f1:120,q:1,t0:.08})}),
  whoosh:sr=>mk(sr,.7,(o,n)=>{let x=0,b=0;for(let i=0;i<n;i++){const u=i/n,k=2*Math.sin(Math.PI*(300+1500*Math.sin(Math.PI*u))/sr);b+=k*x;x+=k*(R()-b-.5*x);o[i]=x*Math.sin(Math.PI*u)**2}}),
  land:sr=>mk(sr,.55,(o,n)=>{tone(o,n,sr,54,{a:1.2,d:.10,sl:.8});nz(o,n,sr,{a:.8,d:.06,f0:900,f1:120});nz(o,n,sr,{a:.16,d:.07,f0:2600,f1:1800,q:.12,t0:.05,hp:1});tone(o,n,sr,61,{a:.35,d:.09,t0:.17})}),
  splash:sr=>mk(sr,1.1,(o,n)=>{nz(o,n,sr,{a:1,d:.28,f0:2600,f1:400,at:.02,q:.9});nz(o,n,sr,{a:.5,d:.3,f0:5000,f1:1500,at:.05,hp:1})}),
  beep:sr=>mk(sr,.22,(o,n)=>tone(o,n,sr,392,{a:1,d:.09,at:.004,h:[1,.18,.10]})),
  go:sr=>mk(sr,.7,(o,n)=>{tone(o,n,sr,784,{a:1,d:.24,at:.004,h:[1,.18,.10]});tone(o,n,sr,1176,{a:.35,d:.2,at:.004})}),
  lap:sr=>mk(sr,.4,(o,n)=>{tone(o,n,sr,1176,{a:.7,d:.12,at:.003})}),
  win:sr=>mk(sr,1.8,(o,n)=>{[[392,0],[494,.09],[587,.18],[784,.27]].forEach(([f,t])=>{tone(o,n,sr,f,{a:.5,d:.55,at:.006,t0:t,h:[1,.35,.16,.07]});tone(o,n,sr,f*1.003,{a:.3,d:.6,at:.01,t0:t,h:[1,.3]})})}),
  lose:sr=>mk(sr,1.1,(o,n)=>{[[330,0],[262,.16]].forEach(([f,t])=>tone(o,n,sr,f,{a:.5,d:.4,at:.01,t0:t,h:[1,.3,.1]}))}),
  click:sr=>mk(sr,.06,(o,n)=>{nz(o,n,sr,{a:.8,d:.006,f0:2400,f1:1200,q:.5,hp:1});tone(o,n,sr,210,{a:.4,d:.010})}),
  buy:sr=>mk(sr,.5,(o,n)=>{nz(o,n,sr,{a:.7,d:.012,f0:3200,q:.4,hp:1});nz(o,n,sr,{a:.7,d:.012,f0:2300,q:.4,t0:.09,hp:1});modes(o,n,sr,[[880,.4,1],[1320,.25,.8]],.5,.14)}),
  pick:sr=>mk(sr,.3,(o,n)=>{tone(o,n,sr,523,{a:.6,d:.06,h:[1,.3]});tone(o,n,sr,784,{a:.6,d:.10,t0:.06,h:[1,.3]})}),
  coin:sr=>mk(sr,.5,(o,n)=>{modes(o,n,sr,[[1568,.7,1],[2093,.5,1],[4186,.12,.4]],.6,.14)}),
  p_nitro:sr=>mk(sr,.5,(o,n)=>nz(o,n,sr,{a:1,d:.14,f0:4200,f1:500,q:.7})),
  p_zaman:sr=>mk(sr,1,(o,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=(60+420*Math.exp(-t/.22))/sr;o[i]=Math.sin(TAU*p)*Math.exp(-t/.35)}}),
  p_sok:sr=>mk(sr,.9,(o,n)=>{tone(o,n,sr,50,{a:1.2,d:.20,sl:2});nz(o,n,sr,{a:.9,d:.16,f0:2400,f1:120,q:.8})}),
  p_rampa:sr=>mk(sr,.5,(o,n)=>{modes(o,n,sr,sheet,.35,.12);nz(o,n,sr,{a:.6,d:.03,f0:2500})}),
  p_buyu:sr=>mk(sr,.7,(o,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=(110+240*t)/sr;o[i]=(Math.sin(TAU*p)+.3*Math.sin(TAU*2*p))*Math.sin(Math.PI*Math.min(1,t/.65))}}),
  p_kucul:sr=>mk(sr,.6,(o,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=(620-500*t/.6)/sr;o[i]=(Math.sin(TAU*p)+.3*Math.sin(TAU*2*p))*Math.sin(Math.PI*Math.min(1,t/.55))}})};
