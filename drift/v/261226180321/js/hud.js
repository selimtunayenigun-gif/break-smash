// Pedals and gauges. Only what a driver looks at.
import {ui,el,IC,hold,slide,show} from './ui.js';
import {drive,opt,gyro} from './input.js';
import {POW} from './game.js';
import {S} from './save.js';
import {ZONE} from './modes.js';
export class Hud{
  static keys(){return opt.mode==='keys'||!gyro.live||!!gyro.gone}
  constructor(game,on){
    this.g=game;const keys=Hud.keys();this.keys=keys;
    const n=this.n=el(`<div class="fill hud ${keys?'keys':''} ${opt.auto?'auto':''}">
      <div class="place" hidden><b></b><span></span></div><div class="goal"></div><button class="ib pz" aria-label="Menü">${IC.menu}</button><canvas class="map"></canvas><div class="nav" hidden><svg viewBox="0 0 48 48"><path d="M24 4 42 42 24 33 6 42z" fill="#fff"/></svg><span></span></div>
      <div class="spd">${keys?'':'<div class="whl"><i></i></div>'}<div class="rev"><u hidden></u><i></i></div><span class="gr">1</span><span class="v">0</span><small>km/sa</small></div>
      ${keys?'<div class="sld" aria-label="Direksiyon"><div class="bar"><s></s><u></u><u></u><i></i></div></div>':''}
      <button class="rb brk" aria-label="Fren">${IC.brk}</button>${opt.auto?'':`<button class="rb gas" aria-label="Gaz">${IC.gas}</button>`}<button class="rb nit" aria-label="Nitro">${IC.nit}</button><div class="pw"></div></div>`);
    n.style.setProperty('--k',S.k);show(n);const q=s=>n.querySelector(s),t=drive.touch;for(const k in t)t[k]=0;
    hold(q('.brk'),v=>t.brake=v);if(q('.gas'))hold(q('.gas'),v=>t.gas=v);hold(q('.nit'),v=>t.nitro=v);if(keys){this.dt=q('.sld i');this.fl=q('.sld s');slide(q('.sld'),(x,on)=>{t.sx=x;t.sl=on;if(on)this.dot(x)})}
    q('.pz').onclick=()=>on.pause();this.place=q('.place');this.pb=q('.place b');this.ps=q('.place span');this.goalN=q('.goal');this.sp=q('.spd .v');this.gr=q('.spd .gr');this.rv=q('.rev');this.wh=q('.whl i');this.ri=q('.rev i');this.rz=q('.rev u');this.rz.style.left=ZONE[0]*100+'%';this.rz.style.width=(ZONE[1]-ZONE[0])*100+'%';this.nit=q('.nit');this.pw=q('.pw');this.navN=q('.nav');this.map=q('.map');this.f=0;
    const rs=game.mode==='race'?[game.route]:game.land.roads;this.path=rs.map(r=>{const p=new Path2D();for(let i=0;i<r.count;i+=3)i?p.lineTo(r.x[i],r.z[i]):p.moveTo(r.x[i],r.z[i]);if(r.loop)p.closePath();return p});this.slots();
  }
  /* the dot goes with the finger at once; let go, it runs back to the middle */
  dot(x){const v=Math.round(x*500)/500;if(v===this._d)return;this._d=v;this.dt.style.transform=`translate(calc(var(--hw)*${v}),0)`;this.fl.style.transform=`scaleX(${v})`}
  /* a way out for those who know it already */
  skip(f){const b=el('<button class="skip">Atla</button>');b.onclick=f;this.n.after(b);this.sk=b}
  slots(){const k=this.g.slots[0];this.pw.replaceChildren();if(!k)return;const b=el(`<button aria-label="${POW[k].n}">${IC[k]}</button>`);b.addEventListener('pointerdown',e=>{e.preventDefault();this.g.use(0)});this.pw.append(b)}
  setPlace(p,n,line){this.place.hidden=false;if(this._p!==p){this._p=p;this.pb.textContent=p}const l=`/ ${n}   ${line}`;if(this._l!==l){this._l=l;this.ps.textContent=l}}
  goal(s){if(this._g!==s){this._g=s;this.goalN.replaceChildren(...(s?s.split('\t'):[]).map((t,i)=>{const e=document.createElement(i?'em':'b');e.textContent=t;return e}))}}
  target(p){this.tg=p;this.navN.hidden=!p}
  update(){
    const g=this.g,c=g.me;this.f++;const v=Math.round(c.spd*4.3);if(v!==this._v&&this.f%3===0){this._v=v;this.sp.textContent=v}
    const gr=c.brake&&!c.gas&&c.spd<9&&(c.vx*Math.sin(c.yaw)+c.vz*Math.cos(c.yaw))<-.5?'R':(c.T?.n===1?'D':(c.gear||0)+1);if(gr!==this._gr){this._gr=gr;this.gr.textContent=gr}const r=Math.max(0,Math.min(1,c.rpm||0));this.ri.style.transform=`scaleX(${r.toFixed(3)})`;const ln=!g.started&&c.hold>0&&!opt.auto,ok=ln&&r>=ZONE[0]&&r<=ZONE[1];if(ln!==this._ln){this._ln=ln;this.rz.hidden=!ln;this.rv.classList.toggle('big',ln)}if(ok!==this._ok){this._ok=ok;this.rv.classList.toggle('ok',ok)}const rd=r>.93;if(rd!==this._rd){this._rd=rd;this.rv.classList.toggle('red',rd)}
    if(this.dt&&!drive.touch.sl)this.dot(drive.dot);
    if(this.wh){const w=Math.round(drive.steer*200)/2;if(w!==this._w){this._w=w;this.wh.style.left=50+w*.5+'%'}}
    const n=Math.round(c.nitro);if(n!==this._n){this._n=n;this.nit.style.setProperty('--n',n)}
    if(this.tg){const a=Math.atan2(this.tg.x-c.x,this.tg.z-c.z)-g.cy;this.navN.firstElementChild.style.transform=`rotate(${(-a*180/Math.PI).toFixed(1)}deg)`;if(this.f%8===0)this.navN.lastElementChild.textContent=Math.round(Math.hypot(this.tg.x-c.x,this.tg.z-c.z))+' m'}
    if(this.f%3===0)this.draw();
  }
  draw(){
    const cv=this.map,w=Math.round(cv.clientWidth*2);if(!w)return;if(cv.width!==w)cv.width=cv.height=w;const x=cv.getContext('2d'),g=this.g,c=g.me,s=w/250;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,w,w);x.save();x.translate(w/2,w*.6);x.scale(s,s);x.rotate(g.cy+Math.PI);x.translate(-c.x,-c.z);x.lineJoin=x.lineCap='round';
    for(const p of this.path){x.lineWidth=13;x.strokeStyle='rgba(16,18,22,.62)';x.stroke(p)}for(const p of this.path){x.lineWidth=5.5;x.strokeStyle='rgba(255,255,255,.95)';x.stroke(p)}
    const dot=(a,b,r,f)=>{x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=f;x.fill();x.lineWidth=2.5;x.strokeStyle='#14171b';x.stroke()};
    for(const p of this.pins||[])if(!p.hide)dot(p.x,p.z,7,p.c);for(const o of g.cars)if(o!==c&&o.dead<=0)dot(o.x,o.z,7,o.mark||'#8d939b');if(this.tg)dot(this.tg.x,this.tg.z,10,'#fff');
    x.translate(c.x,c.z);x.rotate(-c.yaw);x.beginPath();x.moveTo(0,15);x.lineTo(10,-10);x.lineTo(0,-5);x.lineTo(-10,-10);x.closePath();x.fillStyle='#e2552b';x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke();x.restore();
    x.globalCompositeOperation='destination-in';const G=x.createRadialGradient(w/2,w/2,w*.36,w/2,w/2,w*.5);G.addColorStop(0,'#000');G.addColorStop(1,'transparent');x.fillStyle=G;x.fillRect(0,0,w,w);
  }
}
