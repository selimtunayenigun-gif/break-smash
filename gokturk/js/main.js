// Göktürk: başlatma ve ana döngü.
import * as T from './lib/three.module.min.js';
import {loadMap,districts,clamp} from './map.js';
import {U} from './glsl.js';
import {Gfx,LEVELS} from './gfx.js';
import {Sky} from './sky.js';
import {Terrain} from './terrain.js';
import {City} from './city.js';
import {Water} from './water.js';
import {Landmarks} from './landmarks.js';
import {Roads,Trees,Ships} from './props.js';
import {Build} from './build.js';
import {Fx} from './fx.js';
import {Hangar,HP} from './hangar.js';
import {Input} from './input.js';
import {Snd} from './audio.js';
import {Save} from './save.js';
import {Game} from './game.js';
import {Hud} from './hud.js';
import {Ui} from './ui.js';
const $=s=>document.querySelector(s),bar=$('#load .pg i'),ls=$('#load .ls');const step=(k,t)=>{bar.style.width=k*100+'%';if(t)ls.textContent=t;return new Promise(r=>setTimeout(r,16))};
const LV=Object.keys(LEVELS);
class App{
  async init(){const par=new URLSearchParams(location.search);this.save=new Save();let got=0;await loadMap(n=>{got+=n;step(clamp(got/1.52e6)*.45)});await step(.5,'Sokaklar çiziliyor');districts();
    const g=this.g=new Gfx($('#c'));this.sky=new Sky(g.R);g.setSky(this.sky);await step(.58,'Gök açılıyor');this.auto=1;const dbg=g.R.getContext().getExtension('WEBGL_debug_renderer_info'),gpu=dbg?g.R.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL):'';const mob=matchMedia('(pointer:coarse)').matches;this.lv0=par.get('q')||(/swiftshader|llvmpipe|basic render/i.test(gpu)?'dusuk':!mob&&/nvidia|geforce|rtx|radeon rx|apple m\d|arc/i.test(gpu)?'yuksek':'orta');
    this.ter=new Terrain(g);this.wat=new Water(g);await step(.66,'Binalar yükseliyor');this.city=new City(g);this.lm=new Landmarks(g,this.city);await step(.76,'Köprüler geriliyor');this.roads=new Roads(g,this.lm);this.trees=new Trees(g,this.city);this.ships=new Ships(g,this.wat);this.fx=new Fx(g);await step(.84,'Hangar açılıyor');
    g.onShadow=(i,f,r)=>{this.city.shadowSet(i,f,r);this.lm.shadowSet(i,f,r)};this.snd=new Snd();this.input=new Input($('#c'));const w={g,sky:this.sky,ter:this.ter,wat:this.wat,city:this.city,lm:this.lm,ships:this.ships,fx:this.fx,snd:this.snd,input:this.input,save:this.save,Build};
    this.hangar=new Hangar(w);this.trees.skip=[HP.x,HP.z,120];this.hud=new Hud($('#hud'),{});this.ui=new Ui(this);this.game=new Game({...w,ui:this.ui});this.apply();const d=this.save.d;this.sky.weather(d.w,1);this.sky.set(d.hour,d.day);this.mode='home';this.preview();this.ui.show('home');
    this.input.onKey=c=>{if((c==='KeyP'||c==='Escape')&&this.mode==='fly')this.togglePause();else if(c==='Escape'&&!this.ui.pan.hidden){this.ui.close();this.ui.home0()}this.snd.start()};this.input.onTouch=()=>this.ui&&this.mode==='fly';addEventListener('resize',()=>{g.resize();this.hud.resize()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(this.mode==='fly'&&!this.game.pause)this.togglePause();this.snd.suspend(1)}else this.snd.suspend(0)});
    /* garajda uçağı çevir */
    let dr=0,lx,ly;const cv=$('#c');cv.addEventListener('pointerdown',e=>{if(this.mode!=='home')return;dr=1;lx=e.clientX;ly=e.clientY;this.hangar.drag=1});addEventListener('pointermove',e=>{this.mx=e.clientX/innerWidth*2-1;this.my=e.clientY/innerHeight*2-1;if(dr){this.hangar.oy-=(e.clientX-lx)*.007;this.hangar.op=clamp(this.hangar.op+(e.clientY-ly)*.004,.02,1.1);lx=e.clientX;ly=e.clientY}});addEventListener('pointerup',()=>{dr=0;this.hangar.drag=0});this.mx=this.my=0;
    await step(.92,'Son kontroller');this.world(HP.x,HP.z,1e3,350);this.frame(performance.now(),1);await step(1,'Hazır');$('#load').classList.add('off');setTimeout(()=>$('#load')?.remove(),900);this.last=performance.now();this.ready=1;const loop=t=>{if(!this.hold)this.frame(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
  apply(){const s=this.save.d.set,g=this.g;const k=s.q==='oto'?(this.lv||this.lv0):s.q;if(g.key!==k||!this.lvOn){this.lvOn=1;g.scale=1;g.level(k)}this.auto=s.q==='oto';const q=LEVELS[k];this.city.R=q.r;this.ter.u.uCR.value=q.r;this.ter.build(q.grid);this.trees.k=q.tree;this.city.todo=null;this.fx.q={dusuk:.5,orta:.8,yuksek:1,ultra:1.2}[k];this.city.shade=s.golge;this.input.inv=s.inv?-1:1;this.input.useMouse=s.mouse;this.snd.set(s.ses,s.muz);if(this.game?.me)this.game.me.assist=s.kolay?1:0}
  world(x,z,b=2,ms=5){this.ter.tick(x,z);this.city.stream(x,z,b,ms)}
  preview(id,p){id=id||this.save.d.plane;this.shown=id;this.hangar.setPlane(id,p||this.save.paintOf(id))}
  setTime(h){const d=this.save.d;d.hour=h;this.sky.set(h,d.day);this.g.cut=1}
  setDay(k){const d=this.save.d;d.day=((d.day-1+k)%365+365)%365+1;this.sky.set(d.hour,d.day);this.save.put();this.ui.home0()}
  setWeather(k){this.save.d.w=k;this.sky.weather(k);this.save.put()}
  /* günü ilerlet: gökyüzü bir tam gün boyunca hızla döner */
  lapse(){if(this.lp)return;this.lp={t:0,h:this.save.d.hour,d:this.save.d.day}}
  fly(mode,M){this.lastFly=[mode,M];this.snd.start();this.mode='fly';this.hangar.on(false);this.fx.clear();const d=this.save.d,h=M.h??(mode==='gorev'?17:d.hour);this.sky.weather(M.w||(mode==='gorev'?(M.h!=null?'acik':d.w):d.w),1);this.sky.set(h,d.day);this.input.active=1;this.input.once.clear();this.game.start(M,{mode});const p=this.game.me.p;this.city.todo=null;this.world(p.x,p.z,1e3,260);this.sky.hist=0;this.input.k={}}
  again(){this.fly(...this.lastFly)}
  homeGo(){this.game.stop();this.mode='home';this.input.active=0;this.input.lk=0;const d=this.save.d;this.sky.weather(d.w,1);this.sky.set(d.hour,d.day);this.hangar.on(true);this.preview();this.hangar.go('ana',1);this.ui.show('home');this.ui.mod.hidden=true;this.g.fade=0;this.g.lensRain=0;this.g.cut=1;this.city.todo=null;this.world(HP.x,HP.z,1e3,200);this.hud.clear();this.sky.hist=0}
  togglePause(){const G=this.game;if(this.mode!=='fly'||!G.on||G.state!=='uçuş')return;G.pause=G.pause?0:1;this.ui.pause(!!G.pause);if(G.pause)this.snd.engine(0);this.last=performance.now()}
  /* kare süresine göre çözünürlüğü ve kaliteyi ayarla */
  adapt(ms){if(!this.auto||this.hold)return;this.fa=(this.fa||16)*.95+ms*.05;this.fn=(this.fn||0)+1;if(this.fn<70)return;const g=this.g,i=LV.indexOf(g.key);if(this.fa>23){this.fn=0;if(g.scale>.62){g.scale=Math.max(.6,g.scale*.86);g.resize()}else if(i>0){this.lv=LV[i-1];this.lvOn=0;this.dn=1;this.apply()}}else if(this.fa<13.5){this.fn=0;if(g.scale<1){g.scale=Math.min(1,g.scale*1.1);g.resize()}}}
  frame(t,first){const raw=t-(this.last||t),dt=first?.016:clamp(raw/1000,.001,.05);this.last=t;if(!first&&raw<200)this.adapt(raw);this.tick(dt);this.draw(dt)}
  tick(dt){const G=this.game,H=this.hangar;U.uTime.value+=dt;this.fx.begin();
    if(this.mode==='home'){if(this.lp){const L=this.lp;L.t+=dt/4.6;const k=Math.min(1,L.t),e=k*k*(3-2*k),h=L.h+24*e,d=this.save.d;d.hour=h%24;d.day=L.d+Math.floor(h/24);if(d.day>365)d.day-=365;this.sky.set(d.hour,d.day);this.sky.wind.x+=dt*900*Math.sin(k*Math.PI);this.ui.rg.value=d.hour;this.ui.ribbon();if(L.t>=1){d.hour=L.h;this.lp=null;this.save.put();this.ui.home0()}}
      H.tick(dt,this.mx,this.my,this.save.d.day);this.foc=H.W(6,0,30);this.g.near=42;this.world(HP.x,HP.z,1,4);this.snd.music('hangar');this.snd.engine(0);this.fx.end(dt,this.sky.w.rain);this.g.lensRain=0}
    else{this.input.tick(dt);if(!G.pause){G.tick(dt)}const me=G.me;if(me){this.ui.tick(G.pause?0:dt);this.foc=me.p.clone().addScaledVector(me.f,60);const L=me.pl.md.size.z;this.g.near=130+L*2;this.world(me.p.x+me.v.x*1.5,me.p.z+me.v.z*1.5,2,4);this.snd.music(G.mode==='savas'||G.foes.length&&G.foes.some(f=>f.k==='kuzgun')?'savas':'uçuş');this.fx.end(G.pause?0:dt,this.sky.w.rain,me.v);this.g.lensRain=this.sky.w.rain*(G.cam==='kokpit'?1:.5);this.ui.touchTick(G);if(!G.pause)this.hud.draw(dt,G)}}}
  draw(dt){const c=this.g.cam,p=c.position;c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();U.uCam.value.copy(p);this.city.tick(dt,c);this.lm.tick(p);this.roads.tick(p);this.trees.u.uSpring.value=this.save.d.day>98&&this.save.d.day<152?1:0;this.trees.tick(p);this.ships.tick(this.game.pause?0:dt,p);this.wat.tick();if(!this.noDraw)this.g.render(dt,this.foc)}
}
const app=window.gokturk=new App();app.init().catch(e=>{console.error(e);ls.textContent=/webgl/i.test(e.message||'')?'Bu cihazda WebGL 2 açılamadı. Tarayıcını güncelleyip tekrar dene.':'Açılamadı: '+(e.message||e);bar.style.background='#ef3f45'});
