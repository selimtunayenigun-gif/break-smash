// The clock and the weather of the free ride: a sky that changes while driving, mixed from the finished skies
import {T,clamp,mix,smooth} from './gfx.js';
import {SKY} from './world.js';
export const DAY=430;/* seconds for a whole day and night */
/* what the hours look like on each ground */
const H={toprak:['safak','gun','altin','aksam','gece'],col:['safak','colgun','colaltin','colaksam','colgece'],kar:['safak','ayaz','altin','aksam','kargece']};
const AT=[[0,0],[.13,1],[.44,1],[.55,2],[.625,3],[.70,4],[.93,4],[1,0]],NUM=['k','f','fh','n','c','amb','exp'],COL=['t','m','h','s'];
/* the storm of each ground takes its colours from here */
const STORM={col:'kumfirtina',kar:'tipi'};
export class Day{
  constructor(){this.t=.10;this.q=0;this.wet=0;this.next=55;this.go=0;this.S={t:new T.Color(),m:new T.Color(),h:new T.Color(),s:new T.Color()};this.a=new T.Color();this.b=new T.Color()}
  /* time of day from 0 to 24 */
  get hour(){const t=this.t;return (6+(t<.66?t/.66*14:14+(t-.66)/.34*10))%24}
  get clock(){const h=this.hour,m=Math.floor(h*60/10)*10;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  step(dt){this.t=(this.t+dt/DAY)%1;
    /* fair, then a front comes, stays for a while and moves on */
    if((this.next-=dt)<0){this.go=this.go?0:.65+Math.random()*.35;this.next=this.go?42+Math.random()*24:70+Math.random()*60}
    this.q+=clamp(this.go-this.q,-dt/16,dt/16);this.wet=clamp(this.wet+(this.q>.45?dt/12*this.q:-dt/45),0,1)}
  sky(kind){
    const o=this.S,t=this.t,ks=H[kind]||H.toprak;let i=0;while(t>=AT[i+1][0])i++;const f=smooth(0,1,(t-AT[i][0])/(AT[i+1][0]-AT[i][0])),A=SKY[ks[AT[i][1]]],B=SKY[ks[AT[i+1][1]]],q=this.q,a=this.a,b=this.b;
    for(const c of COL)o[c].copy(a.set(A[c])).lerp(b.set(B[c]),f);for(const n of NUM)o[n]=mix(A[n],B[n],f);
    /* evening rain of the ready-made skies stays out: the weather has its own mind */if(kind!=='kar'&&kind!=='col')o.c=Math.min(o.c,.45);o.amb=mix(o.amb,1,.3);
    /* sun from one side to the other; then the moon. Their light is out while they change places */
    const day=t<.665||t>.965,x=t>.965?t-1:t;if(day){const u=(x+.035)/.70;o.a=-.85+1.65*u;o.e=.05+.74*Math.sin(clamp(u,0,1)*Math.PI)}else{const u=(t-.665)/.30;o.a=.62-1.05*u;o.e=.34+.45*Math.sin(u*Math.PI)}
    o.k*=smooth(0,.030,Math.abs(t-.665))*smooth(0,.025,Math.abs(t-.965));
    /* the front: grey lid, less sun, haze */
    const st=STORM[kind],lum=Math.max(.02,(o.m.r+o.m.g+o.m.b)/3);if(q>0){if(st){const S=SKY[st],k=q*.95,l=clamp(lum/.42,.06,1);for(const c of COL)o[c].lerp(a.set(S[c]).multiplyScalar(c==='s'?1:l),k);o.f=mix(o.f,S.f,q*q);o.fh=mix(o.fh,S.fh,q);o.c=mix(o.c,S.c,q)}
      else{const k=q*.72;for(const c of ['t','m','h']){const y=(o[c].r*.3+o[c].g*.5+o[c].b*.2)*(c==='h'?.86:1);o[c].lerp(a.setRGB(y*.93,y,y*1.07),k)}o.c=mix(o.c,.92,q);o.f+=.0016*q;o.fh=mix(o.fh,12,q)}
      o.k*=1-.55*q;o.amb*=1+.14*q;o.exp*=1+.16*q*(1-o.n)}
    o.r=kind==='kar'||kind==='col'?0:smooth(.3,.9,q)*.85;o.w=kind==='col'?0:kind==='kar'?0:this.wet;o.snow=kind==='kar'?mix(.12,1,q):kind==='col'?smooth(.2,.9,q):0;o.bolt=o.r>.6?1:0;o.lamp=smooth(.15,.75,o.n)*1.2;return o}
}
