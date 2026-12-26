// The driver's car: tyres that let go gradually, weight that moves, springs, an engine with gears.
// Forces are per unit of mass. Right is positive for steering, side speed and turning.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const GR=25,G0=27;
/* torque over revs, 0..1 of the red line */
const TQ={na:[.58,.70,.82,.92,1,.99,.86],vt:[.58,.68,.76,.82,.86,1.06,1.0],tb:[.42,.58,.92,1.04,1.03,.95,.78],v8:[.80,.94,1,1,.95,.86,.72],v12:[.58,.70,.82,.92,1.0,1.05,.98],ev:[1,1,1,.98,.92,.84,.76]};
const torque=(k,x)=>{const t=TQ[k],p=clamp(x,0,1)*6,i=Math.min(5,p|0);return lerp(t[i],t[i+1],p-i)};
/* dr driven wheels, wf weight on the front, h centre height over wheelbase, n gears, v1 speed at the red line in first,
   hz spring speed, dm damping, ro/pi how far the body leans and dives, bal rear grip over front, dn downforce, sh shift time */
export const BASE={dr:'r',wf:.52,h:.19,n:6,v1:14,red:7500,tq:'na',hz:2.1,dm:.42,ro:.060,pi:.040,bal:1.05,dn:.10,sh:.15,iz:1.12,ap:.128};
export const RIDE={
  sivri:{dr:'f',wf:.62,h:.20,v1:13.5,red:8400,tq:'vt',hz:2.2,ro:.062,pi:.044,bal:1.09,sh:.13},
  pico:{dr:'f',wf:.63,h:.21,n:5,v1:12.5,red:7000,tq:'tb',hz:2.3,ro:.066,pi:.050,bal:1.07},
  halk:{dr:'r',wf:.54,h:.20,n:5,v1:13,red:7400,tq:'na',hz:1.9,dm:.38,ro:.076,pi:.052,bal:1.0,ap:.146},
  turna:{dr:'a',wf:.56,h:.19,n:6,v1:13.5,red:7200,tq:'tb',hz:2.1,ro:.056,pi:.042,bal:1.07},
  dolmus:{dr:'r',wf:.55,h:.25,n:6,v1:13,red:6800,tq:'tb',hz:1.9,dm:.44,ro:.082,pi:.056,bal:1.06,ap:.142},
  kasa:{dr:'r',wf:.58,h:.21,n:5,v1:15.5,red:6500,tq:'v8',hz:1.8,dm:.36,ro:.074,pi:.054,bal:.99,ap:.150,sh:.16},
  dag:{dr:'a',wf:.54,h:.25,n:5,v1:13,red:6200,tq:'tb',hz:1.6,dm:.36,ro:.095,pi:.062,bal:1.06,ap:.15},
  boga:{dr:'r',wf:.56,h:.21,n:5,v1:16,red:6600,tq:'v8',hz:1.75,dm:.34,ro:.078,pi:.056,bal:1.0,ap:.150,sh:.18},
  kaze:{dr:'r',wf:.53,h:.18,v1:14.5,red:8000,tq:'tb',hz:2.3,ro:.052,bal:1.02,ap:.140},
  roda:{dr:'r',wf:.50,h:.17,v1:14,red:9000,tq:'vt',hz:2.1,ro:.060,bal:1.03,sh:.12},
  volt:{dr:'a',wf:.49,h:.15,n:1,v1:60,red:16000,tq:'ev',hz:2.0,ro:.045,bal:1.06},
  lodos:{dr:'r',wf:.51,h:.17,n:7,v1:15,red:7200,tq:'v12',hz:1.9,ro:.050,bal:1.05},
  akrep:{dr:'r',wf:.44,h:.14,v1:14,red:8800,tq:'vt',hz:2.9,ro:.028,pi:.022,bal:1.07,dn:.26,sh:.09,ap:.112},
  falkon:{dr:'r',wf:.43,h:.15,n:7,v1:17,red:8900,tq:'v12',hz:2.6,ro:.032,pi:.026,bal:1.06,dn:.22,sh:.08},
  nebula:{dr:'a',wf:.44,h:.14,n:7,v1:18,red:9200,tq:'tb',hz:2.7,ro:.028,pi:.024,bal:1.07,dn:.32,sh:.06}};
export function fit(c){const T=c.T={...BASE,...(RIDE[c.id]||{})},w=c.meta?.wh;T.L=w?w.F[0]-w.R[0]:2.4;T.a=T.L*(1-T.wf);T.b=T.L*T.wf;T.k2=T.iz*T.a*T.b;const V=c.S.v,top=V*(T.n===1?1.3:1.22);T.vg=[];for(let i=0;i<T.n;i++)T.vg.push(T.n===1?top:T.v1*Math.pow(top/T.v1,i/(T.n-1)));T.ag=T.vg.map(v=>c.S.a*Math.pow(T.vg[0]/v,.80)*(T.n===1?1:1));if(T.n===1)T.ag[0]=c.S.a;const g=T.n-1;T.dk=T.ag[g]*torque(T.tq,V/T.vg[g])/(V*V);
  Object.assign(c,{thr:0,brk:0,gear:0,rpm:.12,shT:0,shC:0,spool:0,spin:0,lock:0,del:0,ax:0,ay:0,lt:0,sq:0,hbT:0,beta:0,rough:0,ssp:[0,0,0,0],diveV:0,leanV:0,pp:0,pr:0,pv:0,cz:1,aF:0,aR:0,cut:0,aid:c.aid??1});return c}
const mag=u=>Math.sin(1.4*Math.atan(2.08*u));       // side force over slip: rises, peaks at 1, falls away slowly
const MU=[1,.97,.56,.52,.95];
/* small unevenness of the surface, the same place always feels the same */
const nz=(x,z)=>Math.sin(x*3.1+Math.sin(z*1.7)*1.3)*.5+Math.sin(z*4.3+x*1.1)*.3+Math.sin((x+z)*9.7)*.2;
const RO=[.010,.020,.060,.045,.022];
export function ride(c,dt,wet=1){
  const S=c.S,T=c.T||fit(c).T,sub=2,h=dt/sub,slowK=c.slowT>0?.72:1,small=c.shrinkT>0,big=c.growT>0,off=c.kind===2||c.kind===3;
  const mu=(off?c.id==='dag'?.90:c.id==='kasa'?.72:MU[c.kind]:MU[c.kind]??1)*wet,g0=G0*S.g*(small?1.06:1),aid=c.aid;
  c.thr+=clamp(c.gas-c.thr,-dt*9,dt*6);c.brk+=clamp(c.brake-c.brk,-dt*14,dt*10);
  const nit=c.nOn&&c.nitro>0&&c.hold<=0;if(nit)c.nitro=Math.max(0,c.nitro-dt*S.burn);c.nit=nit;if(c.boost>0)c.boost-=dt;const push=nit||c.boost>0;
  let sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),vf=c.vx*sn+c.vz*cs,vs=-c.vx*cs+c.vz*sn;const V0=Math.hypot(vf,vs);
  if(c.hold>0){   // waiting for the start: engine free, clutch down
    c.vx*=1-8*dt;c.vz*=1-8*dt;c.yr*=1-8*dt;c.rpm=c.auto?lerp(c.rpm,c.thr>.05?.55:.12,1-Math.exp(-dt*4)):clamp(c.rpm+dt*(c.gas?.60:-.85),.12,.985+Math.random()*.02);c.spool=lerp(c.spool,c.thr*.5,dt*2);c.del=lerp(c.del,c.steer*.45,1-Math.exp(-dt*12));body(c,dt,-c.rpm*1.5*c.thr,0);c.skid=c.sq=0;c.spin=0;return}
  /* gears */
  c.cru=c.thr<.35&&c.brk<.1?(c.cru||0)+dt:0;const n=T.n,x0=Math.abs(vf)/T.vg[c.gear];c.shC-=dt;if(c.shT>0)c.shT-=dt;
  if(n>1&&c.shC<=0&&vf>-1){
    if(c.gear<n-1&&(x0*(1+c.spin*.35)>(c.drift?1.0:.965)||(c.cru>1.1&&x0>.62))){c.gear++;c.shT=T.sh;c.shC=.30;c.ev.push('up')}
    else if(c.gear>0){const y=Math.abs(vf)/T.vg[c.gear-1];if(y<(c.brk>.2?.90:c.thr>.8?.84:.62)&&x0<(c.thr>.8?.72:.62)){c.gear--;c.shT=T.sh*.6;c.shC=.22;c.ev.push('down')}}
  }
  const x=Math.abs(vf)/T.vg[c.gear],cl=c.gear===0&&n>1?Math.max(x,.46*c.thr):x,rt=clamp(cl*(1+c.spin*.55)+(c.shT>0&&c.brk>.2?.10:0),n===1?.02:.115,1.02);c.rpm+=(rt-c.rpm)*(1-Math.exp(-dt*(c.shT>0?16:26)));
  const wasS=c.spool;c.spool+=(c.thr*sstep(.18,.5,c.rpm)-c.spool)*(1-Math.exp(-dt*(c.gas?3.4:7)));if(T.tq==='tb'&&wasS>.62&&c.gas<.5&&c.cut<=0){c.cut=.9;c.ev.push('bov')}c.cut-=dt;
  const lim=c.rpm>=1.0?.25:1;let eng=T.ag[c.gear]*torque(T.tq,Math.max(cl,c.rpm*.6))*(T.tq==='tb'?lerp(.74,1.02,c.spool):1)*c.thr*(c.shT>0?0:1)*lim*slowK*(small?1.07:1)*(c.mul>1?c.mul:1);
  if(push)eng=eng*1.27+4.2*(1-sstep(1.12,1.30,V0/S.v));const dra=c.dr||0;eng*=1+.14*dra;
  const drag=(1-.30*dra)*(T.dk/(push?1.42:1)/(slowK*slowK)/(c.mul*c.mul))*V0*V0+.35+(off?V0*.16:0),eb=(1-c.thr)*(.9+3.0*x)*Math.sqrt(T.ag[c.gear]/T.ag[0])*(c.shT>0?.3:1);
  /* load on the axles: braking leans on the front, power on the rear, crests make everything light */
  c.lt+=(c.ax/G0-c.lt)*(1-Math.exp(-dt*10));const aero=T.dn*(V0/50)*(V0/50),nf=clamp(T.wf-c.lt*T.h*1.45,.16,.88),nr=1-nf,cz=c.cz,sens=1-.05*Math.min(1,Math.abs(c.ay)/G0);
  const CF=g0*mu*sens*(nf*cz+aero*.45),CR=g0*mu*sens*(nr*cz+aero*.55)*(T.bal+(T.dr==='f'||c.drift?0:.07*aid));
  const st=c.steer,av0=Math.abs(vf);
  /* a slide on purpose: brake tapped while on the gas and turning, or a hard flick of the brake */
  const rec=c.hitT>0?clamp(c.hitT/.25,0,1):0;if(c.hitT>0)c.hitT-=dt;
  if(!rec&&!c.drift&&av0>12&&vf>0&&c.brake&&!c.wb&&Math.abs(st)>.26&&(c.gas>.4||Math.abs(st)>.88)){c.drift=true;c.driftT=0;c.dd=Math.sign(st);c.hbT=.34;c.ev.push('drift')}
  if(!rec&&!c.drift&&av0>14&&Math.abs(c.beta)>.30&&c.thr>.4){c.drift=true;c.driftT=0;c.dd=-Math.sign(c.beta);c.ev.push('drift')}
  c.wb=c.brake>0;if(c.hbT>0)c.hbT-=dt;const hb=c.hbT>0;
  let axS=0,ayS=0,sF=0,sR=0;const vin=V0;
  for(let i=0;i<sub;i++){
    sn=Math.sin(c.yaw);cs=Math.cos(c.yaw);vf=c.vx*sn+c.vz*cs;vs=-c.vx*cs+c.vz*sn;const av=Math.abs(vf),vd=Math.max(av,4.5),sg=vf<0?-1:1;
    const beta=Math.atan2(vs,Math.max(4,av)),gam=Math.atan2(vs+T.a*c.yr,vd);c.beta=beta;
    // steering: full tilt is the most the front tyres can use, at every speed
    const full=Math.min(.60,Math.atan(T.L*g0*mu/Math.max(9,av*av))+T.ap*1.12),slide=c.drift?.90:sstep(.07,.20,Math.abs(beta))*.62*aid,want=clamp(st*full*(c.drift?.92:1)+gam*slide*sg,-.74,.74),dd=(want-c.del)*(1-Math.exp(-h*46));c.del+=clamp(dd,-10*h,10*h);const d=c.del,cd=Math.cos(d),sd=Math.sin(d);
    // along the car
    let ff=0,fr=0;const D=T.dr==='f'?1:T.dr==='a'?.42:0;ff+=eng*D-eb*D*sg*(av>.5?1:av*2);fr+=eng*(1-D)-eb*(1-D)*sg*(av>.5?1:av*2);
    let bk=c.brk*g0*mu*1.02;if(hb||c.drift)bk*=.30;if(c.brake&&!c.gas&&vf<1.2){if(vf>-9)fr-=9,ff-=c.brk*0;bk=0}
    const bs=vf>.3?1:vf<-.3?-1:vf/.3;if(vf<0&&c.gas)bk=Math.max(bk,0);ff-=bk*.64*bs;fr-=bk*.36*bs;
    // what is left of the grip sideways; the aid holds back power that would only spin the wheels
    const keep=aid&&!c.drift?Math.sqrt(1-(T.dr==='f'?.74:.955)*st*st*sstep(4,10,av))*lerp(1.0,.97,aid):1;let sp=0;
    const ax=(F,C)=>{const L=C*keep;if(F>L){if(!aid||c.drift||(av<11&&Math.abs(st)<.4))sp=Math.max(sp,clamp((F-L)/C,0,1));F=L}if(F<-C*.96)F=-C*.96;return F};
    ff=ax(ff,CF);fr=ax(fr,CR);const lf=Math.sqrt(Math.max(.10,1-(ff/CF)**2)),lr=Math.sqrt(Math.max(c.drift?.30:.10,1-(fr/CR)**2));c.spin+=(sp-c.spin)*(1-Math.exp(-h*14));
    const af=gam*sg-d,ar=Math.atan2(vs-T.b*c.yr,vd)*sg;const uf=af/T.ap,ur=ar/(T.ap*1.10);
    let yf=-CF*lf*mag(uf)*sg*1,yr=-CR*lr*mag(ur)*sg;if(sg<0){yf=-CF*mag((gam+d)/T.ap);yr=-CR*mag(Math.atan2(vs-T.b*c.yr,vd)/(T.ap*1.1))}
    if(hb)yr*=.34;else if(c.drift)yr*=.86-.12*S.d;
    sF=Math.max(sF,Math.abs(uf));sR=Math.max(sR,Math.abs(ur));
    const air=drag*(vf/Math.max(1,V0)),lon=ff*cd+fr-yf*sd-air-GR*c.vyG*.42,lat=yf*cd+yr-drag*(vs/Math.max(1,V0));let my=(T.a*(yf*cd+ff*sd)-T.b*yr)/T.k2;
    // helping hands: keep a slide at the angle the driver asks for, calm a slide nobody asked for
    if(c.drift){const on=sstep(-.12,.30,st*c.dd)*(.35+.65*Math.max(c.thr,c.brk)),tg=-(c.dd*(.30+.26*S.d)*on+st*.36)*(T.dr==='f'?.72:1),path=lat*Math.cos(beta)/Math.max(8,av);my=my*.35+(beta-tg)*(26+16*(1-on))-(c.yr-path)*(7.5+3*(1-on))}
    else if(aid&&av>7&&vf>0){const yt=st*g0*mu*.96/av,ex=Math.abs(c.yr)-Math.abs(yt)*1.2-.10;if(ex>0||Math.abs(beta)>.13)my+=(yt-c.yr)*(5.5+14*sstep(.10,.30,Math.abs(beta)))*aid}
    /* after a knock the car finds its line again at once: the nose swings to where the car goes and the wheel means what it always means */
    if(rec&&vf>-2){const w=rec*sstep(1.5,5,av),yt=Math.sign(st)*g0*mu*.95*mag(Math.abs(st)*1.12)/Math.max(9,av),n=Math.atan2(vs,Math.max(1.5,vf));c.yaw-=clamp(n*(1-Math.exp(-h*13)),-7*h,7*h)*w;c.yr+=(yt-c.yr)*(1-Math.exp(-h*22))*w;my*=1-w;sn=Math.sin(c.yaw);cs=Math.cos(c.yaw)}
    // slow driving is pure geometry
    const k=1-sstep(2.2,6,av),yk=vf*Math.tan(d)/T.L;c.yr+=my*h*(1-k);if(k>0){c.yr+=(yk-c.yr)*k*(1-Math.exp(-h*30));}
    let nvx=c.vx+(lon*sn-lat*cs)*h,nvz=c.vz+(lon*cs+lat*sn)*h;if(k>0){const s2=-nvx*cs+nvz*sn,e=s2*k*(1-Math.exp(-h*24));nvx+=e*cs;nvz-=e*sn}
    if(av<.6&&!c.gas&&!c.brake){nvx*=1-6*h;nvz*=1-6*h}
    c.vx=nvx;c.vz=nvz;c.yaw-=c.yr*h;axS+=lon/sub;ayS+=lat/sub;
  }
  /* a slide on the gas keeps most of its speed */
  if(c.drift){c.driftT+=dt;const v1=Math.hypot(c.vx,c.vz);if(c.thr>.3&&v1<vin&&v1>5){const b=Math.min(vin,v1+(vin-v1)*(.55+.25*S.d)*c.thr);c.vx*=b/v1;c.vz*=b/v1}
    if(av0<8||(!hb&&c.driftT>.45&&(Math.abs(c.beta)<.085||(st*c.dd<.02&&Math.abs(c.beta)<.24)||(c.thr<.1&&!c.brake&&Math.abs(st)<.3)))){c.drift=false;c.ev.push('driftEnd')}
    if(V0>11)c.nitro=Math.min(100,c.nitro+dt*(8+Math.abs(c.beta)*26))}
  c.slip=vs;c.ax=axS;c.ay=ayS;c.aF=sF;c.aR=sR;const sl=Math.max(sF,sR*1.0);c.sq+=((V0>5?clamp((sl-.72)/.9,0,1):0)-c.sq)*(1-Math.exp(-dt*18));
  c.skid=V0<3&&c.spin<.1?0:Math.max(c.drift?1:0,clamp((sR-1.35)*1.2,0,1),c.spin>.12?Math.min(1,c.spin*1.6):0,c.brk>.8&&V0>9?.35:0);
  body(c,dt,axS,ayS);
}
/* the body on its springs, and the wheels following the road */
export function body(c,dt,ax,ay){
  const T=c.T,w=6.283*T.hz,z=2*T.dm*w,V=Math.hypot(c.vx,c.vz),sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),A=RO[c.kind]??.012,m=c.meta,tx=(m?.track||.75),W=m?.wh,s=c.size;let mean=0;
  for(let i=0;i<4;i++){const f=W?W[i<2?'F':'R'][0]:i<2?1.1:-1.1,l=(i%2?-1:1)*tx,x=c.x+(sn*f+cs*l)*s,q=c.z+(cs*f-sn*l)*s,k=nz(x,q)*A*Math.min(1,V/5);c.ssp[i]=k;mean+=k/4}
  c.rough=lerp(c.rough,A*Math.min(1,V/22)*22,1-Math.exp(-dt*8));
  const pr=(c.pitch-c.pp)/dt,rr=(c.roll-c.pr)/dt;c.pp=c.pitch;c.pr=c.roll;c.pRate??=0;c.rRate??=0;c.diveV-=clamp(pr-c.pRate,-2.2,2.2)*.55;c.leanV+=clamp(rr-c.rRate,-2.2,2.2)*.40;c.pRate=pr;c.rRate=rr;
  const vy=c.vyS||0,dv=clamp(vy-c.pv,-6,6);c.pv=vy;c.hvv-=dv*.42;c.cz+=(clamp(1+dv/dt/GR*.55,.30,1.45)-c.cz)*(1-Math.exp(-dt*22));
  const dT=-ax/G0*T.pi*1.15+(c.ssp[2]+c.ssp[3]-c.ssp[0]-c.ssp[1])*.12,lT=ay/G0*T.ro*1.25+(c.ssp[1]+c.ssp[3]-c.ssp[0]-c.ssp[2])*.10;
  c.diveV+=((dT-c.dive)*w*w-c.diveV*z)*dt;c.dive=clamp(c.dive+c.diveV*dt,-.13,.14);c.leanV+=((lT-c.lean)*w*w-c.leanV*z)*dt;c.lean=clamp(c.lean+c.leanV*dt,-.17,.17);
  c.hvv+=((mean*.8-(c.cz-1)*-.0-c.hv)*w*w*1.1-c.hvv*z)*dt;c.hv=clamp(c.hv+c.hvv*dt,-.10,.13);
}
