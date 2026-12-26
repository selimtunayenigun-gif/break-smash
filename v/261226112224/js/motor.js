// Everything the car sounds like, worked out sample by sample: every cylinder fires into a pipe that rings.
// Runs in an audio worklet; the same class also runs without one.
const TAU=2*Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const even=n=>Array.from({length:n},(_,i)=>i/n);
/* off firing moments in one cycle, bank which pipe, h header and t tail pipe length in m, open how little the silencer does,
   in intake note, two resonances of the air box, cam rpm share where the hot cam comes in, vol level */
export const KIND={
  sivri:{off:even(4),h:.82,t:2.3,open:.36,inn:.85,r1:290,r2:760,cam:.70,dr:1.7,vol:1},
  pico:{off:even(3),h:.70,t:2.5,open:.22,inn:.45,r1:240,r2:610,turbo:1,dr:1.7,vol:1,pop:.5},
  roda:{off:even(4),h:.72,t:1.9,open:.50,inn:.95,r1:330,r2:890,cam:.66,dr:1.7,vol:1},
  kaze:{off:even(6),h:.78,t:2.7,open:.38,inn:.45,r1:260,r2:680,turbo:1.3,flut:1,dr:1.8,vol:1,pop:1},
  boga:{off:even(8),bank:[0,1,1,0,1,0,0,1],h:1.05,t:2.9,open:.46,inn:.40,r1:170,r2:430,dr:2.2,lump:1,vol:1,pop:.8},
  volt:{ev:1,vol:1},
  lodos:{off:even(12),bank:[0,1,0,1,0,1,0,1,0,1,0,1],h:.90,t:3.0,open:.40,inn:.60,r1:260,r2:640,dr:1.7,vol:1,pop:.5},
  akrep:{off:even(4),h:.62,t:1.2,open:.80,inn:1.05,r1:360,r2:980,cam:.60,dr:2.0,gear:1,vol:1,pop:1.2},
  falkon:{off:even(12),bank:[0,1,0,1,0,1,0,1,0,1,0,1],h:.60,t:1.6,open:.78,inn:.75,r1:330,r2:880,dr:1.8,vol:1,pop:1.2},
  nebula:{off:even(8),bank:[0,1,0,1,0,1,0,1],h:.62,t:1.5,open:.72,inn:.50,r1:300,r2:820,turbo:1.1,dr:1.9,gear:.6,vol:1,pop:1.3},
  halk:{off:even(4),h:.9,t:2.8,open:.15,inn:.4,r1:220,r2:560,dr:1.4,vol:1},dag:{off:even(6),h:1,t:2.8,open:.2,inn:.4,r1:200,r2:500,dr:1.6,vol:1}};
/* loudness correction so that all cars sit at the same level, measured */
export const LEVEL={kaze:1.5,lodos:1.25,volt:.62,nebula:1.15,roda:.9,pico:1};
class BP{constructor(){this.a=this.b=0}run(x,f,q){this.b+=f*this.a;const h=x-this.b-q*this.a;this.a+=f*h;return this.a}}      // resonator
class LP{constructor(){this.y=0}run(x,k){return this.y+=k*(x-this.y)}}
class Pipe{constructor(sr,max=.05){this.b=new Float32Array(Math.ceil(sr*max)+4);this.n=this.b.length;this.i=0;this.l=0}
  /* open end: the wave comes back upside down and duller */
  run(x,d,g,k){let r=this.i-d;if(r<0)r+=this.n;if(r>=this.n)r-=this.n;const j=r|0,f=r-j,a=this.b[j],b=this.b[j+1>=this.n?0:j+1];this.l+=k*(a+(b-a)*f-this.l);const y=x-g*this.l;this.b[this.i]=y;if(++this.i>=this.n)this.i=0;return y}}
export class Engine{
  constructor(sr,id,seed=1){this.sr=sr;this.K=KIND[id]||KIND.sivri;this.id=id;const n=this.n=this.K.off?.length||0;this.s=seed*7919+13;this.amp=new Float32Array(n).fill(1);this.var=new Float32Array(n);for(let i=0;i<n;i++)this.var[i]=1+(this.rnd()-.5)*(this.K.lump?.22:.12);this.on=new Uint8Array(n);
    this.th=this.rnd();this.rpm=900;this.thr=0;this.load=0;this.cut=1;this.p1=[new Pipe(sr,.02),new Pipe(sr,.02)];this.p2=[new Pipe(sr),new Pipe(sr)];this.m1=[new LP(),new LP()];this.m2=[new LP(),new LP()];this.hp=[new LP(),new LP()];this.i1=new BP();this.i2=new BP();this.nz=new LP();this.pp=[0,0];this.ph=new Float64Array(8);this.w=0;this.L=this.R=0;this.g=1;this.gm=0;this.dc=new LP();this.am=1}
  rnd(){this.s=(Math.imul(this.s,1103515245)+12345)>>>0;return this.s/4294967296}
  /* one control step: where the engine wants to be */
  set(rpm,thr,cut,red){this.tr=rpm;this.tt=thr;this.tc=cut;this.red=red||8000}
  step(){this.rpm+=(this.tr-this.rpm)*.10;this.thr+=(this.tt-this.thr)*.10;this.cut+=((this.tc?0:1)-this.cut)*.22;const K=this.K,sr=this.sr;if(K.ev)return;
    const u=this.u=cl(this.rpm/this.red,0,1.1),q=this.q=this.thr*this.cut;this.fc=this.rpm/120;this.load=(.20+.80*Math.pow(q,.8))*(.55+.45*u)+.26*(1-q)*(1-ss(.14,.34,u));this.tau=Math.min(.060,.0021*this.fc);this.att=Math.min(.02,.00022*this.fc);
    const c=1-.12*this.thr,o=K.open;this.d1=2*K.h/480*sr*c;this.d2=2*K.t/440*sr*c;this.k1=1-Math.exp(-TAU*(1500+2600*o+1200*q)/sr);this.fm=1-Math.exp(-TAU*(380+o*1500+q*(700+1500*o)+u*(500+1700*o))/sr);
    this.cam=K.cam?ss(K.cam-.02,K.cam+.05,u)*q:0;const f=(h)=>2*Math.sin(Math.PI*Math.min(.16,h/sr));this.f1=f(K.r1*(1+.25*u));this.f2=f(K.r2*(1+.35*u)*(1+.10*this.cam));this.ig=K.inn*(q*q*.8+q*.2)*(.35+.65*u)*(1+.75*this.cam);this.jit=(q<.1?.20:.07)*(K.lump?1.5:1);
    /* off the gas at high revs unburnt fuel cracks in the pipe */
    if(K.pop&&this.thr<.12&&u>.46&&this.rnd()<.011*K.pop*(u-.3))this.pp[this.rnd()*2|0]=.6+this.rnd()*1.0;if(!K.pop&&this.thr<.1&&u>.62&&this.rnd()<.0016)this.pp[0]=.4+this.rnd()*.4}
  bang(v){this.pp[0]=v;this.pp[1]=v*.8}
  run(){const K=this.K;if(K.ev)return this.electric();
    this.th+=this.fc/this.sr;if(this.th>=1)this.th-=1;const n=this.n,off=K.off,bk=K.bank,tau=this.tau,att=this.att,lim=tau*6;let a=0,b=0,suck=0;
    for(let i=0;i<n;i++){let x=this.th-off[i];if(x<0)x+=1;if(x<lim){if(!this.on[i]){this.on[i]=1;this.amp[i]=this.var[i]*(1+(this.rnd()-.5)*2*this.jit)}const p=(x<att?x/att:Math.exp(-(x-att)/tau))*this.amp[i];if(bk&&bk[i])b+=p;else a+=p}else this.on[i]=0;let y=x-.52;if(y<0)y+=1;if(y<.25)suck+=Math.sin(y*12.566)*this.var[i]}
    const w=this.rnd()*2-1,N=this.nz.run(w,.35),L=this.load,hiss=.10+.22*this.u;let o=0,oo=0;
    for(let k=0;k<(bk?2:1);k++){let x=(k?b:a)*L*(1+N*hiss);if(this.pp[k]>.01){x+=this.pp[k]*w*1.7;this.pp[k]*=.9965}
      const y=this.p1[k].run(x,this.d1*(k?1.07:1),.52,this.k1),z=this.p2[k].run(y*.7,this.d2*(k?1.05:1),.40,this.k1*.55);const h=z-this.hp[k].run(z,.014);const m=this.m2[k].run(this.m1[k].run(h,this.fm),this.fm),out=m+(h-m)*K.open*.34;if(k)oo=out;else o=out}
    let s=(o+oo)*.92,dif=(o-oo)*.35;s=Math.tanh(s*K.dr)/K.dr*1.35;
    const e=(suck*.5*(1+w*.35)-.3)*this.ig,r=this.i1.run(e,this.f1,.22)*.55+this.i2.run(e,this.f2,.18)*(.40+.55*this.cam);s+=Math.tanh(r*1.3)*.55;
    if(K.gear){this.gm+=this.fc*2*K.gear*11.3/this.sr;s+=Math.sin(TAU*this.gm)*.020*K.gear*this.u*(.4+.6*this.q)}
    this.D=bk?dif:0;return s*(LEVEL[this.id]||1)}
  electric(){const f=this.rpm/60,sr=this.sr,p=this.ph,q=.18+.82*Math.abs(this.thr*this.cut),u=cl(this.rpm/this.red,0,1.1),inc=(i,o)=>{p[i]+=f*o/sr;if(p[i]>1)p[i]-=Math.floor(p[i]);return Math.sin(TAU*p[i])};
    const w=this.nz.run(this.rnd()*2-1,.2);let s=inc(0,1)*.26+inc(1,2.01)*.20*q+inc(2,3)*.12*q+inc(3,8)*.075*q*(1-.4*u)+inc(4,12.03)*.045*q+inc(5,24)*.018*q*(1-u*.5)+inc(6,1.505)*.16*q+w*.05*u;this.D=0;return Math.tanh(s*1.2)*(.35+.65*Math.min(1,u*2.2))*(LEVEL[this.id]||1)}
}
export class Car{
  constructor(sr){this.sr=sr;this.e=null;this.riv=[];this.p={on:0,rpm:.12,red:8000,thr:0,cut:0,spool:0,sq:0,spin:0,v:0,off:0,wet:0,rough:0,nit:0,air:0,in:0,r:[]};this.v={...this.p};this.g=0;this.c=0;this.s=99;
    const n=k=>Array.from({length:k},()=>new LP());this.l=n(14);this.b=Array.from({length:8},()=>new BP());this.t1=this.t2=this.wh=0;this.j1=0;this.j2=0;this.bov=0;this.thump=0;this.tp=0;this.ek=new Float32Array(Math.ceil(sr*.12));this.ei=0}
  rnd(){this.s=(Math.imul(this.s,1664525)+1013904223)>>>0;return this.s/4294967296}
  msg(m){if(m.id!==undefined){if(!this.e||this.e.id!==m.id)this.e=new Engine(this.sr,m.id);return}if(m.ev){const K=this.e?.K||{};if(m.ev==='bov'){this.bov=1;this.flut=K.flut}else if(m.ev==='up'){this.thump=.55;if(K.pop)this.e.bang(.5+.6*K.pop)}else if(m.ev==='down'){this.thump=.35}else if(m.ev==='bump')this.thump=Math.max(this.thump,m.v);return}Object.assign(this.p,m)}
  render(L,R,n){
    const p=this.p,v=this.v,sr=this.sr;
    for(let i=0;i<n;i++){
      if((this.c++&31)===0){for(const k of ['spool','sq','spin','v','off','wet','rough','nit','air','in','thr'])v[k]+=(p[k]-v[k])*.06;this.g+=((p.on?1:0)-this.g)*.04;
        const e=this.e;if(e){e.set(p.rpm*p.red,p.thr,p.cut,p.red);e.step()}
        for(let j=0;j<2;j++){const q=p.r[j];let r=this.riv[j];if(q&&(!r||r.id!==q[0])&&(!r||r.lv<.01)){r=this.riv[j]=new Engine(sr,q[0],j+3);r.lv=0;r.pan=0;r.lp=new LP();r.kf=.3}if(r){const ok=q&&q[0]===r.id;r.lv+=((ok&&p.on?q[3]:0)-r.lv)*.05;if(ok){r.set(q[1]*q[5],q[2],0,q[5]);r.pan+=(q[4]-r.pan)*.05}r.step();r.kf=.06+.5*Math.min(1,r.lv*2.2)}}
        this.j1+=((this.rnd()*2-1)-this.j1)*.05;this.j2+=((this.rnd()*2-1)-this.j2)*.04;this.am=.72+.55*Math.abs(this.l[0].run(this.rnd()*2-1,.10))*3;
        this.f0=(610+150*Math.min(1,v.v/45)+170*v.spin+130*v.sq)*(1+.07*this.j1);this.fw=2*Math.sin(Math.PI*(260+v.v*9)/sr);this.fw2=2*Math.sin(Math.PI*(560+v.v*15)/sr)}
      const w=this.rnd()*2-1,w2=this.rnd()*2-1;let l=0,r=0;
      if(this.e){const s=this.e.run(),d=this.e.D,K=this.e.K;let x=s*.50;if(v.in>.02){const m=this.l[1].run(x,.16);x+=(m*1.25-x)*v.in}l+=x+d*.3;r+=x-d*.3;
        if(K.turbo){this.wh+=(2600+6900*v.spool)/sr;if(this.wh>1)this.wh-=1;const q=v.spool*v.spool*K.turbo,z=Math.sin(TAU*this.wh)*.011*q+this.b[0].run(w,.55,.30)*.011*q*(.5+v.thr);l+=z;r+=z}}
      if(this.bov>.002){this.bov*=1-1/(sr*.085);const f=.07+.42*this.bov,am=this.flut?.45+.55*Math.sin(this.bt=(this.bt||0)+TAU*27/sr):1,z=this.b[1].run(w,f,.5)*this.bov*.24*am;l+=z*1.1;r+=z*.9}
      if(this.thump>.002){this.thump*=1-1/(sr*.030);this.tp+=TAU*(58+40*this.thump)/sr;const z=(Math.sin(this.tp)*.5+this.l[2].run(w,.10)*1.4)*this.thump*.34;l+=z;r+=z}
      /* rubber: two edges that stick and slip, each in its own pitch */
      const sq=Math.max(v.sq,v.spin*.8)*(1-v.air);if(sq>.004){const dry=(1-v.wet*.85)*(1-v.off);this.t1+=this.f0*(1+w*.10)/sr;if(this.t1>1)this.t1-=1;this.t2+=this.f0*1.262*(1+.03*this.j2+w2*.12)/sr;if(this.t2>1)this.t2-=1;const f=TAU*this.f0/sr;
        const a=this.b[2].run(this.t1*2-1,f,.16)+this.b[3].run(this.t1*2-1,Math.min(1,f*2.04),.22)*.5,b=this.b[4].run(this.t2*2-1,f*1.262,.16)+this.b[5].run(this.t2*2-1,Math.min(1,f*2.6),.25)*.4,g=sq*sq*sq*dry*this.am*.052,sc=this.b[6].run(w,.33,.9)*sq*(.045+.10*v.wet);l+=(a*.8+b*.4)*g+sc;r+=(a*.4+b*.8)*g+sc}
      /* road, dirt, wind */
      const sp=v.v,lo=this.l[3].run(w,.018),lm=this.l[4].run(w2,.09),rd=(1-v.air)*Math.min(1,sp/40);l+=lo*rd*(.42+v.rough*.8)+lm*rd*.036;r+=lo*rd*(.42+v.rough*.8)-lm*rd*.036;
      if(v.off>.02){const k=(this.rnd()<.004*Math.min(1,sp/18)?w*3.2:0)+lm*.6,z=this.l[5].run(k,.22)*v.off*Math.min(1,sp/14)*.5;l+=z;r+=z}
      const wa=Math.min(1.3,sp/58);if(wa>.05){const q=wa*wa*(.11+.05*v.air);l+=this.b[7].run(this.l[6].run(w,.25),this.fw,.8)*q*1.6;r+=(this.wb||=new BP()).run(this.l[7].run(w2,.25),this.fw2,.8)*q*1.6}
      if(v.nit>.01){const z=(this.l[8].run(w,.30)-this.l[9].run(w,.03))*v.nit*.26,q=this.l[10].run(w2,.012)*v.nit*1.0;l+=z+q;r+=z*.9+q}
      for(let j=0;j<2;j++){const e=this.riv[j];if(!e||e.lv<.002)continue;const x=e.lp.run(e.run(),e.kf)*e.lv*.42;l+=x*(1-Math.max(0,e.pan));r+=x*(1+Math.min(0,e.pan))}
      /* walls of the street answer a moment later */
      const m=(l+r)*.5,E=this.ek,N=E.length;E[this.ei]=m;let a=this.ei-(sr*.031|0),b=this.ei-(sr*.047|0);if(a<0)a+=N;if(b<0)b+=N;l+=this.l[11].run(E[a],.22)*.20;r+=this.l[12].run(E[b],.22)*.20;if(++this.ei>=N)this.ei=0;
      const g=this.g;L[i]=Math.tanh(l*g*1.25);R[i]=Math.tanh(r*g*1.25)
    }
  }
}
if(typeof registerProcessor==='function')registerProcessor('araba',class extends AudioWorkletProcessor{constructor(){super();this.c=new Car(sampleRate);this.port.onmessage=e=>this.c.msg(e.data)}process(i,o){const q=o[0];this.c.render(q[0],q[1]||q[0],q[0].length);return true}});
