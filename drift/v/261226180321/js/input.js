// Steering by tilting the device. The heart of the game.
import {clamp} from './road.js';
const D=Math.PI/180,LS='dm0.gyro';
export const opt={mode:'gyro',sens:100,horizon:.55,auto:false,aid:1,inv:false,shake:true,sl:100,v:4};
/* v3: sensitivity in percent; the older range in degrees is taken over. v4: steering is the sliding dot, tilting is a choice in the settings */
export let fresh=true;
try{const o=JSON.parse(localStorage.getItem(LS)||'{}');fresh=!Object.keys(o).length;if(!(o.v>=3)){if(o.v===2&&o.range&&o.range!==16)o.sens=clamp(Math.round(160/o.range)*10,50,200);delete o.range;delete o.dead;delete o.curve;o.v=3}if(o.v===3&&!fresh)o.mode='keys';o.v=4;Object.assign(opt,o)}catch{}
export const saveOpt=()=>{try{localStorage.setItem(LS,JSON.stringify(opt))}catch{}};
export const FULL=10,KNEE=.5;   // degrees for full lock at 100 %, and how softly the very middle begins
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const n=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/n,v[1]/n,v[2]/n]};
/* Two senses work together, as in the big shooters:
   - the gyroscope says how fast the device turns, at once and without noise. It carries the angle over the time until the picture is seen
   - gravity says where level really is, so zero is always the horizon and nothing ever creeps away
   u: direction of the sky seen from the device, w: turning speed in rad/s, both in the device's own axes */
const ORDER=[r=>[r.alpha,r.beta,r.gamma],r=>[r.beta,r.gamma,r.alpha]];   // iOS counts the axes x y z, the standard z x y
export const gyro={
  live:false,asked:false,state:'off',angle:0,pitch:0,raw:0,rate:0,nPitch:0,side:1,_sd:0,shakeT:0,onShake:null,events:0,hz:0,turned:false,_sh:[],_q:0,_u:null,_tu:0,_w:null,_tw:0,_m:null,_err:[1,1,1,1],_pow:1,frame:16.7,
  ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
  /* which way the picture stands on the device. Upright page (rotation lock): the game lays itself on the side the device is held.
     A sideways page that reports no angle: gravity tells */
  screenAngle(){if(this.turned)return (this.turned===true?this.side:this.turned)<0?270:90;const a=(((screen.orientation?.angle??window.orientation??0)%360)+360)%360;if(this.ios&&(this._ks||a%180===0))return this.side<0?270:90;return (a+(this._fl?180:0))%360},
  /* right and up of the picture, written in the device's own axes */
  axes(){switch(Math.round(this.screenAngle()/90)%4){case 1:return [[0,-1,0],[1,0,0]];case 2:return [[-1,0,0],[0,-1,0]];case 3:return [[0,1,0],[-1,0,0]];default:return [[1,0,0],[0,1,0]]}},
  /* the wheel angle of a sky direction. The more the device lies flat the less of a turn gravity sees; dividing by that share keeps one degree of hand one degree of wheel */
  wheel(u){const [R,U]=this.axes(),r=u[0]*R[0]+u[1]*R[1],v=u[0]*U[0]+u[1]*U[1],c=Math.hypot(r,v),a=Math.asin(clamp(r/Math.sqrt((1+c)/2),-1,1));return -(v<-.25?Math.sign(r||1)*Math.PI-a:a)/D},
  /* A phone leaning far back shows gravity only a part of a turn made like a steering wheel, and lying flat nothing at all. The gyroscope sees all of it, so it adds what is missing.
     The missing part must fit between nothing and 'the whole turn was made in the plane of the screen'. Level is always zero, for every grip */
  hand(u,w,dt){const [R,U]=this.axes(),r=u[0]*R[0]+u[1]*R[1],v=u[0]*U[0]+u[1]*U[1],g=this.wheel(u),d=g-(this._g??g);this._g=g;if(v<-.25){this._x=this._xr=0;return}
    const n=-w[2]/D,e=(w[0]*U[0]+w[1]*U[1])/D*Math.max(0,u[2]),s=Math.sign(n+e),H=s*Math.hypot(Math.max(0,n*s),Math.max(0,e*s)),m=H*dt-d;let x=this._x||0;const x0=x;if(m*H>0)x+=m;
    const c=Math.hypot(r,v),q=1-clamp((c-.015)/.02,0,1),f=-Math.atan2(r,Math.max(v,.02))/D-g;x*=Math.exp(-dt*q/(Math.abs(H)<3&&Math.abs(x)<5?.35:7));x=clamp(x,Math.min(0,f)-q*45,Math.max(0,f)+q*45);this._x=x;this._f=f;this._xr=(x-x0)/dt},
  /* the picture froze for a moment and turning speed is missing: the grip is still the same, so the hidden part keeps its share */
  gap(u){const [R,U]=this.axes(),r=u[0]*R[0]+u[1]*R[1],v=u[0]*U[0]+u[1]*U[1],g=this.wheel(u);if(v<-.25)return;const f=-Math.atan2(r,Math.max(v,.02))/D-g,k=Math.abs(this._f||0)>.4?clamp((this._x||0)/this._f,0,1):this._k0||0;this._k0=k;this._x=f*k;this._f=f;this._g=g;this._xr=0},
  tilt(u){const [,U]=this.axes();return Math.atan2(u[2],u[0]*U[0]+u[1]*U[1])/D},
  speed(){return this._good&&this._rr&&performance.now()-this._tw<120?ORDER[this._m&1](this._rr).map(q=>this._m<2?q*D:q):this._v},
  /* a new look at the sky */
  sky(u,t){
    const n=Math.hypot(u[0],u[1],u[2]);if(n<.2)return;u=unit(u);const p=this._u,da=(t-this._tu)/1000;let dt=da;/* the sensor beats evenly, only the delivery stutters: count with its own beat */if(da<.06){if(da<.004&&this._late>0)this._late-=this._per||.0167;else this._per=this._per?this._per+(da-this._per)*.03:da;if((this._pn=(this._pn||0)+1)>40&&this._per>.004&&this._good)dt=this._per}else this._late=Math.min(da,1)
    if(p&&dt>.004&&dt<.08){
      const du=[(u[0]-p[0])/dt,(u[1]-p[1])/dt,(u[2]-p[2])/dt],m=du[0]*du[0]+du[1]*du[1]+du[2]*du[2];
      /* browsers disagree about axis order and unit of the turning speed: the reading that explains what gravity does is the right one */
      if(this._rr&&m>.05){this._pow+=(m-this._pow)*.05;for(let k=0;k<4;k++){const w=ORDER[k&1](this._rr).map(q=>k<2?q*D:q),q=cross(p,w),e=(q[0]-du[0])**2+(q[1]-du[1])**2+(q[2]-du[2])**2;this._err[k]+=(e-this._err[k])*.05}let b=this._m??(this.ios?0:1);for(let k=0;k<4;k++)if(this._err[k]<this._err[b]*.7)b=k;this._m=b;this._good=this._err[b]<this._pow*.6}
      if(!this._good){const q=cross(du,p),f=.45;/* no usable gyroscope: speed from gravity itself, calmer */this._v=this._v?this._v.map((x,i)=>x+(q[i]-x)*f):q}
      this.hz+=(1/dt-this.hz)*(this.hz?.03:1);
      /* and whether the hand is already slowing down, so that a quick flick does not shoot past */
      const w=this.speed(),q=this._pw;if(this._good&&w)this.hand(u,w,dt);else this._x=this._xr=0;if(w){if(q){const f=.7;this._wd=w.map((x,i)=>{const o=this._wd?this._wd[i]:0;return o+(clamp((x-q[i])/dt,-260,260)-o)*f})}this._pw=w}}
    else if(da>=.06&&da<1.2&&this._good){this.gap(u);this._wd=this._pw=null}
    else if(dt>.3){this._rr=this._v=this._wd=this._pw=null;this._x=this._xr=0;this._g=undefined}
    this._u=u;this._tu=t;this.events++;
    const w=u[0]>.22?1:u[0]<-.22?-1:0;if(w&&(w!==this.side||!this._ks)){if((this._sd+=clamp(dt,0,.05))>(this._ks?.45:.12)){this._sd=0;const n=w!==this.side;this._ks=true;this.side=w;this._x=0;this._g=undefined;if(n)this.onSide?.()}}else this._sd=0;
    /* the picture stands on its head for gravity: the browser counts its angle the other way round */
    if(!this.turned&&!this.ios){const [,U]=this.axes();if(u[0]*U[0]+u[1]*U[1]<-.35){if((this._ud=(this._ud||0)+clamp(dt,0,.05))>.8){this._ud=0;this._fl=!this._fl;this._x=0;this._g=undefined}}else this._ud=0}
    if(!this.live&&this.events>2){this.live=true;this.state='on';this.read(.016,true);this.level();this.onLive?.()}
  },
  /* once per picture: where the wheel is at the moment this picture will be seen */
  read(dt,jump){
    if(!this._u)return;const t=performance.now(),age=t-this._tu;this.gone=age>1500;if(age>350){this.angle*=Math.exp(-dt*5);this.rate=0;return}   // the sensor went quiet: the wheel goes back to the middle instead of sticking
    const w=this.speed(),wd=this._wd;const x=this._x||0;let u=this._u;const a0=this.wheel(u);let a=a0;
    if(w){const s=Math.hypot(w[0],w[1],w[2])/D,h=(clamp(age,0,40)+clamp(this.frame,8,26)*.55+4)/1000*clamp((s-3)/14,0,1),W=wd?w.map((x,i)=>{const y=x+wd[i]*h*.8;return x*y<0?0:y}):w,q=cross(u,W);u=unit([u[0]+q[0]*h,u[1]+q[1]*h,u[2]+q[2]*h]);a=this.wheel(u)+(this._xr||0)*h;
      const e=cross(this._u,w),z=this.wheel(unit([this._u[0]+e[0]*.004,this._u[1]+e[1]*.004,this._u[2]+e[2]*.004]));this.rate=(z-a0)/.004+(this._xr||0)}
    if(Math.abs(a-a0)>14)a=a0+Math.sign(a-a0)*14;a+=x;
    /* tremor of a resting hand is smoothed, a moving hand is followed at once */
    const f=6+Math.abs(this.rate)*.8,k=jump?1:1-Math.exp(-dt*2*Math.PI*f);this.raw=a;this.angle+=(a-this.angle)*k;if(Math.abs(this.angle)<.02)this.angle=0;
    let p=this.tilt(u)-this.nPitch;p=((p+180)%360+360)%360-180;this.p=this.tilt(u);this.pitch+=(p-this.pitch)*(1-Math.exp(-dt*9));
  },
  /* zero degrees is the real horizon, no matter how the device was held at the start. Only nose up and down in the air is taken from the grip */
  level(){this.nPitch=this.p||0;this.pitch=0},
  /* degrees to steering: straight line, only the first half degree starts softly */
  steer(){let a=this.angle;if(opt.inv)a=-a;return clamp((a-KNEE*Math.tanh(a/KNEE))*opt.sens/100/(FULL-KNEE),-1,1)},
  orient(e){if(e.beta===null||e.gamma===null||e.beta===undefined)return;const b=e.beta*D,g=e.gamma*D,t=performance.now();gyro._o=t;gyro.sky([-Math.cos(b)*Math.sin(g),Math.sin(b),Math.cos(b)*Math.cos(g)],t)},
  motion(e){
    const t=performance.now(),a=e.accelerationIncludingGravity,l=e.acceleration,r=e.rotationRate;
    if(r&&r.alpha!==null&&r.beta!==null&&r.gamma!==null&&(gyro._any||r.alpha||r.beta||r.gamma)){gyro._any=true;   // a hand that rests may read exactly zero: that counts too
      gyro._rr={alpha:r.alpha,beta:r.beta,gamma:r.gamma};const dt=(t-gyro._tw)/1000;gyro._tw=t;
      /* only the raw senses: carry the sky with the gyroscope and let gravity pull it right */
      if(a&&a.x!==null&&!(gyro._o&&t-gyro._o<300)&&gyro._u&&gyro._good&&dt<.08){const w=ORDER[gyro._m&1](r).map(q=>gyro._m<2?q*D:q),q=cross(gyro._u,w),s=gyro.ios?-1:1,G=unit([a.x*s,a.y*s,a.z*s]),k=Math.abs(Math.hypot(a.x,a.y,a.z)-9.81)<1.5?.04:.005;gyro.sky(gyro._u.map((x,i)=>(x+q[i]*dt)*(1-k)+G[i]*k),t);return gyro.shaken(a,l,t)}}
    if(a&&a.x!==null&&!(gyro._o&&t-gyro._o<300)){const s=gyro.ios?-1:1;gyro.sky([a.x*s,a.y*s,a.z*s],t)}
    gyro.shaken(a,l,t)
  },
  shaken(a,l,t){const m=l&&l.x!==null?Math.hypot(l.x,l.y,l.z):a&&a.x!==null?Math.abs(Math.hypot(a.x,a.y,a.z)-9.81):0;
    if(m>19&&t-gyro._q>90){gyro._q=t;gyro._sh.push(t);gyro._sh=gyro._sh.filter(q=>t-q<650);if(gyro._sh.length>=3&&t-gyro.shakeT>1200){gyro.shakeT=t;gyro._sh=[];if(opt.shake)gyro.onShake?.()}}},
  /* must be called straight inside a tap, before anything is awaited: iOS only asks then.
     resolves to on | denied (the person said no) | tap (iOS wants a fresh tap) | none (no sensor data) */
  async start(){
    this.asked=true;const E=[window.DeviceMotionEvent,window.DeviceOrientationEvent].filter(e=>e&&typeof e.requestPermission==='function');
    if(E.length){const A=await Promise.allSettled(E.map(e=>{try{return e.requestPermission()}catch(x){return Promise.reject(x)}}));
      if(!A.some(a=>a.value==='granted')){this.state=A.some(a=>a.value==='denied')?'denied':'tap';return this.state}}
    if(!this._on){this._on=true;addEventListener('deviceorientation',this.orient);addEventListener('devicemotion',this.motion)}
    for(let i=0;i<30&&!this.live;i++)await new Promise(r=>setTimeout(r,50));
    this.state=this.live?'on':'none';return this.state;
  }
};
/* everything the driver does, whatever it came from */
export const drive={steer:0,gas:0,brake:0,nitro:false,pitch:0,_k:{},touch:{sl:0,sx:0,gas:0,brake:0,nitro:0},dot:0,fire:null};
const K=drive._k;
addEventListener('keydown',e=>{if(e.target.matches?.('input,select,textarea'))return;K[e.code]=1;if(!e.repeat)drive.fire?.(e.code);if(/^(Arrow|Space)/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
let vs=0,ss=0;
/* the dot on the line: fine near the middle, everything at the end */
const bend=x=>clamp(x*(.58+.42*Math.abs(x))*opt.sl/100,-1,1);
export function readDrive(dt,free=false){
  if(gyro.live)gyro.read(dt);
  const t=drive.touch,left=K.ArrowLeft||K.KeyA,right=K.ArrowRight||K.KeyD;let g=null;ss+=((t.sl?t.sx:0)-ss)*(1-Math.exp(-dt/(t.sl?.016:.055)));if(!t.sl&&Math.abs(ss)<.004)ss=0;
  if(opt.mode==='gyro'&&gyro.live&&!gyro.gone&&!(left||right||ss)&&Math.abs(vs)<.02)g=gyro.steer();
  const want=(right?1:0)-(left?1:0);vs+=clamp(want-vs,-dt*(want?4.4:7),dt*(want?4.4:7));
  drive.steer=g!==null?g:clamp(vs+bend(ss),-1,1);drive.dot=clamp(vs+ss,-1,1);drive.pitch=gyro.live&&opt.mode==='gyro'?clamp(gyro.pitch/28,-1,1):((K.ArrowDown||K.KeyS)?1:0)-((K.ArrowUp||K.KeyW)?1:0);
  const pad=navigator.getGamepads?.()[0];if(pad&&pad.connected){const x=pad.axes[0]||0;if(Math.abs(x)>.12)drive.steer=x;t.pg=pad.buttons[7]?.value||0;t.pb=pad.buttons[6]?.value||0;t.pn=pad.buttons[0]?.pressed}
  drive.brake=K.ArrowDown||K.KeyS||t.brake||t.pb?1:0;drive.gas=K.ArrowUp||K.KeyW||t.gas||t.pg||(opt.auto&&!free&&!drive.brake)?1:0;drive.nitro=!!(K.ShiftLeft||K.ShiftRight||K.Space||t.nitro||t.pn);return drive;
}
