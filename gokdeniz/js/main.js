// Gökdeniz: başlatma ve ana döngü.
import * as T from './lib/three.module.min.js';
import {loadMap,clamp,H,HALF,ground} from './map.js';
import {Yer,Zemin} from './yer.js';
import {U,mats,tri} from './glsl.js';
import {Gfx,LEVELS} from './gfx.js';
import {Sky} from './sky.js';
import {Terrain} from './terrain.js';
import {City,PAL} from './city.js';
import {Cephe} from './cephe.js';
import {Water} from './water.js';
import {Landmarks,STADLAR} from './landmarks.js';
import {Anit} from './anit.js';
import {Roads,Ships,Cars,Ekler} from './props.js';
import {Trees,Koru} from './agac.js';
import {Build} from './build.js';
import {Fx} from './fx.js';
import {Hangar,HP} from './hangar.js';
import {Park} from './havalimani.js';
import {Insan} from './insan.js';
import {Gemi,zemin,gemide,YOL} from './gemi.js';
import {Input} from './input.js';
import {Snd} from './audio.js';
import {Save} from './save.js';
import {Game} from './game.js';
import {SPEC} from './flight.js';
import {Hud} from './hud.js';
import {Ui} from './ui.js';
import {Harita} from './harita.js';
import {Carpis,UcakIzi} from './carpis.js';
import {Hirsiz} from './kacak.js';
import {Motor} from './motor.js';
import {kareBasi} from './dilim.js';
import {Ev,EV} from './ev.js';
import {Ticaret} from './ticaret.js';
import {Sir} from './sir.js';
import {Sokak} from './sokak.js';
const $=s=>document.querySelector(s),bar=$('#load .pg i'),ls=$('#load .ls');const step=(k,t)=>{bar.style.width=k*100+'%';if(t)ls.textContent=t;return new Promise(r=>setTimeout(r,16))};
const LV=Object.keys(LEVELS);
class App{
  async init(){const par=new URLSearchParams(location.search);this.save=new Save();let got=0;const par0=par.get('q'),mob=this.mob=matchMedia('(pointer:coarse)').matches,big=!mob&&par0!=='dusuk';const onp=n=>{got+=n;step(clamp(got/(big?4.6e6:3e6))*.5)};
    this.yer=new Yer();const first=this.yer.init(onp).then(()=>this.yer.need(HP.x,HP.z,5200,()=>onp(6e4)));this.anit=new Anit();const an=this.anit.load(onp);await loadMap(onp,big);await an;await step(.5,'Sokaklar çiziliyor');await first;
    const g=this.g=new Gfx($('#c'));this.anit.g=g;this.sky=new Sky(g.R);g.setSky(this.sky);await step(.58,'Gök açılıyor');this.auto=1;const dbg=g.R.getContext().getExtension('WEBGL_debug_renderer_info'),gpu=dbg?g.R.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL):'';this.lv0=par.get('q')||(/swiftshader|llvmpipe|basic render/i.test(gpu)?'dusuk':!mob&&/nvidia|geforce|rtx|radeon rx|apple m\d|arc/i.test(gpu)?'yuksek':mob&&!/apple gpu|adreno \(tm\) [78]\d\d|mali-g(7[1-9]|[67]1[05]|720)|xclipse|immortalis/i.test(gpu)?'dusuk':'orta');
    {let v;try{v=localStorage.getItem('gokturk.gpu')}catch{}if(!par.get('q')&&LV.includes(v)&&LV.indexOf(v)<LV.indexOf(this.lv0))this.lv0=v}
    this.zem=new Zemin(g,this.yer);this.ter=new Terrain(g,this.zem);this.wat=new Water(g);await step(.66,'Binalar yükseliyor');this.city=new City(g,this.yer);this.city.anit=this.anit;this.anit.build();this.lm=new Landmarks(g,this.city,this.anit);this.ev=new Ev(this);this.tic=new Ticaret(this);await step(.76,'Köprüler geriliyor');this.roads=new Roads(g,this.lm,this.yer);this.cars=new Cars(g,this.yer,this.roads);this.ek=new Ekler(g,this.yer,this.city);this.cep=new Cephe(g,this.city,PAL);this.trees=new Trees(g,this.yer);this.trees.skip=[EV.x-2,EV.z,19];this.koru=new Koru(g,this.yer,this.trees);this.ships=new Ships(g,this.wat);this.fx=new Fx(g);await step(.84,'Hangar açılıyor');
    g.onShadow=(i,f,r)=>{/* yüksekte uçağın kendi gölge haritasına yerdekiler girmez */if(!i&&f.y-Math.max(0,H(f.x,f.z))>r*1.15+110)r=-1e5;this.city.shadowSet(i,f,r);this.trees.shadowSet(i,f,r);this.cep.shadowSet(i,f,g.hafif&&f.y-Math.max(0,H(f.x,f.z))>70?-1e5:r);this.lm.shadowSet(i,f,r)};this.snd=new Snd();this.input=new Input($('#c'));const w={g,yer:this.yer,sky:this.sky,ter:this.ter,wat:this.wat,city:this.city,lm:this.lm,ships:this.ships,fx:this.fx,snd:this.snd,input:this.input,save:this.save,Build};
    w.lm=this.lm;this.gemi=new Gemi(w);this.park=new Park(w);this.hangar=new Hangar(w);this.hangar.cik=()=>{const d=this.save.d;this.sky.weather(d.w,1);this.sky.set(d.hour,d.day);this.all=1};this.hud=new Hud($('#hud'),{});this.ui=new Ui(this);this.game=new Game({...w,ui:this.ui});this.cars.carp=(c,s)=>this.game.arac(c,s);this.cars.korna=()=>this.snd.korna();this.sokak=new Sokak(g,this.roads,this.city);this.insan=new Insan({g:w.g,lm:this.lm,city:this.city,cars:this.cars,snd:this.snd,game:this.game},STADLAR);this.game.insan=this.insan;this.carpis=new Carpis(this);this.motor=new Motor(this);this.hirsiz=new Hirsiz(this);this.sir=new Sir(this);this.ev.esya();this.har=new Harita(this);this.game.adY=this.har.adlar().filter(q=>q.c>1).map(q=>({n:q.n,x:q.x,z:q.z,y:Math.max(0,ground(q.x,q.z)),h:q.h,R:q.c===2?(q.w>2200||q.h>150?6500:4200):Math.min(2600,900+q.w*5)}));this.apply();const d=this.save.d;this.sky.weather(d.w,1);this.sky.set(d.hour,d.day);this.mode='home';this.preview();this.ui.show('home');
    this.input.onKey=c=>{if(this.har.on){if(c==='Escape'||c==='KeyM')this.har.close();return}if(c==='KeyM'&&this.mode==='fly'&&this.game.state==='uçuş'&&!this.game.pause){this.har.open();return}if(c==='KeyN'&&this.mode==='fly')this.game.atla();if((c==='KeyP'||c==='Escape')&&this.mode==='fly')this.togglePause();else if(this.mode==='motor'){if(c==='KeyP'||c==='Escape')this.motor.mola();else if(c==='KeyM'&&!this.motor.dur)this.har.open();else if(!this.motor.dur)this.motor.ya.tus(c)}else if(c==='Escape'&&(!this.ui.pan.hidden||this.ui.gar.on)){this.ui.close();this.ui.home0()}this.snd.start()};this.input.onTouch=()=>this.ui&&this.mode==='fly';addEventListener('resize',()=>{g.resize();this.hud.resize()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(this.mode==='fly'&&!this.game.pause)this.togglePause();if(this.mode==='motor'&&!this.motor.dur)this.motor.mola();this.snd.suspend(1)}else this.snd.suspend(0)});
    /* ekran kartı belleği boşaltılırsa oyundan atma: en hafif düzeyde kendini yeniden kur */
    $('#c').addEventListener('webglcontextlost',e=>{e.preventDefault();this.hold=1;try{localStorage.setItem('gokturk.gpu','dusuk');this.save.put()}catch{}this.ui.wait(1)});$('#c').addEventListener('webglcontextrestored',()=>location.reload());
    /* garajda uçağı çevir */
    let dr=0,lx,ly;const cv=$('#c');cv.addEventListener('pointerdown',e=>{if(this.mode!=='home')return;dr=1;lx=e.clientX;ly=e.clientY;this.hangar.drag=1});addEventListener('pointermove',e=>{this.mx=e.clientX/innerWidth*2-1;this.my=e.clientY/innerHeight*2-1;if(dr){this.hangar.oy-=(e.clientX-lx)*.007;this.hangar.op=clamp(this.hangar.op+(e.clientY-ly)*.004,.02,1.1);lx=e.clientX;ly=e.clientY}});addEventListener('pointerup',()=>{dr=0;this.hangar.drag=0});this.mx=this.my=0;
    await step(.88,'Işıklar ayarlanıyor');/* bütün gölgelendiriciler uçuştan önce derlenir; havada takılma olmaz */
    /* sahnede henüz görünmeyenler de derlensin: ilk araba, ilk yaya, ilk ağaç çıkınca oyun durmaz */await this.derle();await step(.92,'Son kontroller');this.world(HP.x,HP.z,1e3,350);this.all=1;this.frame(performance.now(),1);if(this.auto&&(!par.get('q')||par.get('olc')))await this.olc();await step(1,'Hazır');$('#load').classList.add('off');setTimeout(()=>$('#load')?.remove(),900);this.last=performance.now();this.ready=1;const loop=t=>{if(!this.hold)this.frame(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
  apply(){const s=this.save.d.set,g=this.g;const k=s.q==='oto'?(this.lv||this.lv0):s.q;if(g.key!==k||!this.lvOn){this.lvOn=1;g.scale=1;g.level(k);this.yenile()}this.auto=s.q==='oto';g.ek=k!=='dusuk';const q=LEVELS[k];const lt=1-.14*(this.lite||0);this.city.R=q.r*lt;this.ter.u.uCR.value=q.r*lt;this.city.uz=this.city.yk=k==='dusuk'||this.mob?1500:k==='orta'?2300:3200;this.city.uf.uIc.value=(this.mob?90:260)*(1-.5*(this.lite||0));{const gn=this.mob?Math.min(q.grid,96):q.grid;if(this.ter.n!==gn)this.ter.build(gn)}this.trees.k=q.tree;this.cep.R=this.city.uf.uDet.value=Math.min(q.cep,this.mob?220:1e4)*lt;this.koru.R=q.koru*lt;this.zem.size(this.mob&&k!=='dusuk'?[2048,1536,1024]:q.zem);this.insan&&(this.insan.n=Math.round(q.car*.32));this.cars.n=q.car;g.hafif=this.mob||k==='dusuk';this.cars.sade=this.mob||k==='dusuk'||k==='orta'&&!!this.lite;this.insan&&(this.insan.sade=this.cars.sade);this.city.todo=null;this.fx.q={dusuk:.5,orta:.8,yuksek:1,ultra:1.2}[k];this.city.shade=s.golge;this.ek.R=this.mob?1400:k==='dusuk'?2200:5200;this.input.inv=s.inv?-1:1;this.input.useMouse=s.mouse;this.snd.set(s.ses,s.muz);if(this.game){this.game.adlar=s.ad!==0;if(this.game.me)this.game.me.assist=s.kolay?1:0}}
  world(x,z,b=2,ms=5){this.ter.tick(x,z);this.yer.want(x,z,Math.max(this.city.R,6500));this.city.stream(x,z,b,ms)}
  preview(id,p){id=id||this.save.d.plane;this.shown=id;this.hangar.setPlane(id,p||this.save.paintOf(id));this.hangar.pl.cam(this.save.ekOf(id,'cam')[2])}
  setTime(h){const d=this.save.d;d.hour=h;this.sky.set(h,d.day);this.g.cut=1}
  setDay(k){const d=this.save.d;d.day=((d.day-1+k)%365+365)%365+1;this.sky.set(d.hour,d.day);this.save.put();this.ui.home0()}
  setWeather(k){this.save.d.w=k;this.sky.weather(k);this.save.put()}
  /* günü ilerlet: gökyüzü bir tam gün boyunca hızla döner */
  lapse(){if(this.lp)return;this.lp={t:0,h:this.save.d.hour,d:this.save.d.day}}
  fly(mode,M){if(M.cal&&!M.ok){this.lastFly=[mode,M];return this.hirsiz.basla(M)}if(this.motor.on)this.motor.bitir();this.lastFly=[mode,M.asil||M];this.snd.start();this.mode='fly';this.hangar.go('ana');this.hangar.on(false);this.fx.clear();const d=this.save.d,h=M.h??(mode==='gorev'?17:d.hour);this.sky.weather(M.w||(mode==='gorev'?(M.h!=null?'acik':d.w):d.w),1);this.sky.set(h,d.day);this.input.active=1;this.input.once.clear();this.game.start(M,{mode});const p=this.game.me.p;this.city.todo=null;this.input.k={};this.sky.hist=0;return this.enter(p.x,p.z)}
  /* alçakta altındaki otoyolun gerçek yüksekliği: teker asfalta değer, gömülmez */
  yolda(me){if(!me||me.agl>45){YOL.on=0;return}if((this.yt=(this.yt||0)-1)>0)return;this.yt=me.ground?3:5;const y=this.motor.yol(me.p.x,me.p.z,30,2,1);if(!y||y.y==null||y.d>y.p.hw+3||me.p.y<y.y-2){YOL.on=0;return}const P=y.p,k=y.k;YOL.on=1;YOL.x=y.x;YOL.z=y.z;YOL.y=y.y+.04;YOL.dx=y.dx;YOL.dz=y.dz;YOL.w=P.hw+.4;YOL.e=(P.Y[k]-P.Y[k-1])/Math.max(1,P.S[k]-P.S[k-1])}
  /* park edince uçaktan in: uçak yerinde kalır, yanında motosiklet bekler */
  async in(){const G=this.game,me=G.me,u=G.kapi;if(!u||!me||!me.ground)return;const pl=G.pl,z=pl.md.size,p=me.p,yaw=me.yaw,F=[-Math.sin(yaw),-Math.cos(yaw)],Rt=[-F[1],F[0]],y=zemin(p.x,p.z),k0=this.g.cam.position.clone();this.birakSil();pl.show(true);for(let i=0;i<40;i++)pl.pose(.1,{p:0,r:0,y:0},0,1,0,0);G.kok.detach();G.pl=null;
    const B=this.birak={pl,id:G.pid,u:u.id||G.us(p.x,p.z),ad:SPEC[G.pid].name,x:p.x,y,z:p.z,yaw,F,R:Rt,L:z.z,W:z.x},M=this.motor;B.iz=new UcakIzi(B);M.p.copy(p);this.carpis.hepsi(p,60);const q=M.ya.inYeri(B),gm=gemide(p.x,p.z);
    /* gemide motosiklet yok; karada inilen yerin yakınına, önü açık bir yere durur */await M.basla(q.x,q.z,u.name||'',{yaw},{yaya:1,moto:gm?null:M.ya.motoYeri(B,q),ms:60});M.ya.ucaktanIn(B,k0)}
  bin(){const B=this.birak;if(!B)return;B.pl.kanopi(0);if(B.gorev)return this.fly('gorev',{...B.gorev,asil:B.gorev,ok:1,yer:{x:B.x,z:B.z,yaw:B.yaw}});const M={id:'serbest',name:'',plane:B.id,run:[B.u,0],yer:{x:B.x,z:B.z,yaw:B.yaw}};return this.fly('serbest',M)}
  birakSil(){const B=this.birak;if(!B)return;this.birak=null;B.pl.dispose(this.g.solid,this.g.shA)}
  /* yeni bölgeye giriş: yakın parçalar inmeden uçuş başlamaz */
  async enter(x,z){const id=this.entry=(this.entry||0)+1,near=this.yer.list(x,z,3800).every(([,k])=>this.yer.ok(k));if(!near){this.busy=1;this.ui.wait(1);await this.yer.need(x,z,3800).catch(()=>{});if(id!==this.entry)return;this.ui.wait(0);this.busy=0}this.world(x,z,1e3,260);this.all=1}
  /* haritada seçilen yere en yakın gemi ya da pistten kalk, rotayı işaretle */
flyAt(x,z,n){this.bank();this.game.pid=this.save.d.plane;const b=this.game.us(x,z);return this.fly('serbest',{id:'serbest',name:n||'Serbest uçuş',run:[b,0],rota:[x,z,n||'Hedef']})}
  /* serbest uçuşta ve savaşta kazanılan, çıkınca da cepte kalır */
  bank(){const G=this.game,d=this.save.d;if(!G.on||G.state!=='uçuş'||!/serbest|savas/.test(G.mode))return;const m=Math.round(G.money);G.money=0;d.money+=m;d.xp+=m;d.kills+=G.kills;G.kills=0;d.time+=G.time;if(G.mode==='savas')d.wave=Math.max(d.wave,G.wave-1);this.save.put()}
  again(){this.bank();return this.fly(...this.lastFly)}
  homeGo(){if(this.motor.on)this.motor.bitir();this.bank();this.game.stop();this.mode='home';this.input.active=0;this.input.lk=0;const d=this.save.d;this.sky.weather(d.w,1);this.sky.set(d.hour,d.day);this.hangar.on(true);this.preview();this.hangar.go('ana');this.ui.show('home');this.ui.mod.hidden=true;this.g.fade=0;this.g.lensRain=0;this.g.cut=1;this.city.todo=null;this.hud.clear();this.sky.hist=0;return this.enter(HP.x,HP.z)}
  togglePause(){const G=this.game;if(this.mode!=='fly'||!G.on||G.state!=='uçuş')return;G.pause=G.pause?0:1;this.ui.pause(!!G.pause);if(G.pause)this.snd.engine(0);this.last=performance.now()}
  /* kare süresine göre çözünürlüğü ve kaliteyi ayarla */
  adapt(ms){if(!this.auto||this.hold||this.busy)return;const F=this.fb||(this.fb=[]);F.push(ms);if(F.length<(this.fw||24)&&!(F.length>9&&!this.fw0&&ms>(this.mob?75:45)&&F.every(v=>v>(this.mob?60:40))))return;F.sort((a,b)=>a-b);const p=F[F.length*.6|0],T=this.mob?34:21,g=this.g,i=LV.indexOf(g.key);this.fb=[];this.fw=24;
    /* uçarken yalnız çözünürlük ve görüş uzaklığı değişir; gölgelendirici düzeyi değişirse her şey yeniden derlenir ve oyun saniyelerce donar, o yüzden hangara bırakılır */
    const K=[1,.88,.76,.66,.56],kd=K.reduce((a,v,n)=>Math.abs(v-g.scale)<Math.abs(K[a]-g.scale)?n:a,0);if(p>T*1.12){this.up=performance.now()-(this.yk||-1e9)<25e3?-60:0;const git=p>T*1.6?2:1;if(kd<3){g.scale=K[Math.min(3,kd+git)];g.resize()}else if((this.lite||0)<2){this.lite=(this.lite||0)+1;this.apply()}else{this.agir=(this.agir||0)+1;if(kd<4){g.scale=K[4];g.resize()}}if(i>0&&this.agir&&this.mode==='home')this.dus()}
    else if(p<T*.6&&++this.up>4){this.up=0;this.yk=performance.now();if(kd>0&&g.scale<1){g.scale=K[kd-1];g.resize()}else if(this.lite>0&&this.mode==='home'){this.lite--;this.apply()}}}
  /* bütün gölgelendiricileri arka planda derler */
  async derle(){const g=this.g;if(!this.isin){this.isin=new T.Scene();for(const m of mats){const e=new T.Mesh(tri,m);e.frustumCulled=false;this.isin.add(e)}}await Promise.race([Promise.all([this.isin,g.solid,g.water,g.fx,g.shA].map(s=>g.R.compileAsync(s,g.cam).catch(()=>{}))),new Promise(r=>setTimeout(r,15e3))])}
  /* yükleme ekranında gerçek hız ölçümü: şehre bakan birkaç kare çizilir, ekran kartının bitirmesi beklenir; kalite uçuştan önce ayarlanır */
  async olc(){const g=this.g,c=g.cam,gl=g.R.getContext(),px=new Uint8Array(4),T0=this.mob?26:17,K=[1,.88,.76,.66,.56],P=c.position.clone(),Q=c.quaternion.clone(),fv=c.fov;
    const kare=async()=>{const L=[];for(let i=0;i<7;i++){U.uTime.value+=.03;c.position.set(HP.x+i*2,150,HP.z);c.lookAt(1800+i*30,20,-1500);const t=performance.now();this.draw(.03);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const d=performance.now()-t;if(i>1)L.push(d);if(i>1&&d>250||i===1&&d>900){L.push(d);break}await new Promise(r=>setTimeout(r,4))}L.sort((a,b)=>a-b);return L[L.length>>1]};
    this.foc=new T.Vector3(HP.x,100,HP.z-60);c.fov=60;let ms=await kare(),n=0;this.hiz=[g.key+' '+ms.toFixed(0)];
    /* cihaz bir kez geçici yavaşlayıp düşürülmüşse sonraki açılışta üst düzey yeniden denenir */if(ms<T0*.5)try{localStorage.removeItem('gokturk.gpu')}catch{}
    while(ms>T0*1.75&&LV.indexOf(g.key)>0&&n++<2){await step(.95,'Grafik cihazına göre ayarlanıyor');this.lv=LV[Math.max(0,LV.indexOf(g.key)-(ms>T0*4?2:1))];this.lvOn=0;this.apply();this.keep();await this.derle();ms=await kare();this.hiz.push(g.key+' '+ms.toFixed(0))}
    if(ms>T0*1.1){g.scale=K.find(k=>k*k<=T0/ms)||K[4];if(ms>T0*2.2){this.lite=ms>T0*3.5?2:1;this.apply()}g.resize()}
    c.position.copy(P);c.quaternion.copy(Q);c.fov=fv;this.all=1;this.draw(.016)}
  /* düzey uçuş dışında değişir: bekleme ekranında derlenir, oyun donmuş gibi durmaz */
  async yenile(){if(!this.ready||this.derliyor)return;this.derliyor=1;this.hold=1;this.ui.wait(1);await new Promise(r=>setTimeout(r,40));await this.derle();this.all=1;this.last=0;this.fb=[];this.hold=0;this.ui.wait(0);this.derliyor=0}
  /* bir alt grafik düzeyi: yalnız hangarda, uçuşa etkisi yok */
  dus(){const i=LV.indexOf(this.g.key);this.agir=0;if(i<1||!this.auto)return;this.lv=LV[i-1];this.lvOn=0;this.lite=0;this.apply();this.fw=60;this.keep()}
  keep(){try{localStorage.setItem('gokturk.gpu',this.lv)}catch{}}
  frame(t,first){const raw=t-(this.last||t),dt=first?.016:clamp(raw/1000,.001,.05);this.last=t;if(!first&&raw<1500)this.adapt(Math.min(raw,250));this.tick(dt);this.draw(dt)}
  tick(dt){const G=this.game,H=this.hangar;if(this.mode==='fly'&&G.dead)dt*=G.slow;U.uTime.value+=dt;this.fx.begin();if(!G.pause||this.mode!=='fly'){const q=this.mode==='fly'?G.me?.p:this.mode==='motor'?this.motor.p:this.g.cam.position;if(q&&!this.busy){this.sir.tick(dt,q,this.mode);this.ev.tick(dt,q)}}
    if(this.mode==='home'){if(this.lp){const L=this.lp;L.t+=dt/4.6;const k=Math.min(1,L.t),e=k*k*(3-2*k),h=L.h+24*e,d=this.save.d;d.hour=h%24;d.day=L.d+Math.floor(h/24);if(d.day>365)d.day-=365;this.sky.set(d.hour,d.day);this.sky.wind.x+=dt*900*Math.sin(k*Math.PI);this.ui.rg.value=d.hour;this.ui.ribbon();if(L.t>=1){d.hour=L.h;this.lp=null;this.save.put();this.ui.home0()}}
      H.tick(dt,this.mx,this.my,this.save.d.day);if(H.ic){this.foc=H.pc.clone();this.g.near=Math.max(H.pl.md.size.x,H.pl.md.size.z)*.75+3}else{this.foc=H.W(6,0,30);this.g.near=42;this.world(HP.x,HP.z,1,4)}this.snd.music('hangar');this.snd.engine(0);this.fx.end(dt,this.sky.w.rain);this.g.lensRain=0}
    else if(this.mode==='motor'){const M=this.motor,p=M.p;if(!this.busy)M.tick(dt);this.carpis.tick(dt,p);this.foc=p.clone().addScaledVector(M.f,14);this.g.near=34;this.world(p.x+M.f.x*M.v*2,p.z+M.f.z*M.v*2,1,this.mob?2.5:4);this.snd.music('uçuş');this.fx.end(M.dur?0:dt,this.sky.w.rain);this.g.lensRain=this.sky.w.rain*.5}
    else{this.input.tick(dt);if(!G.pause&&!this.busy)G.tick(dt);else if(G.pause&&G.dead&&!this.busy)G.after(dt);const me=G.me;if(me){this.ui.tick(G.pause?0:dt/(G.dead?Math.max(.05,G.slow):1));this.foc=me.p.clone().addScaledVector(me.f,60);const L=me.pl.md.size.z;this.g.near=130+L*2;this.world(me.p.x+me.v.x*1.5,me.p.z+me.v.z*1.5,1,this.mob?2.5:4);this.snd.music(G.dead?'sus':G.mode==='savas'||G.foes.length&&G.foes.some(f=>f.k==='kuzgun')?'savas':'uçuş');this.fx.end(G.pause&&!G.dead?0:dt,this.sky.w.rain,me.v);this.g.lensRain=this.sky.w.rain*(G.cam==='kokpit'?1:.5);this.ui.touchTick(G);if(!G.pause)this.hud.draw(dt,G)}}}
  draw(dt){kareBasi(this.mob?3:4);const c=this.g.cam,p=c.position;c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();U.uCam.value.copy(p);const G=this.game,mt=this.mode==='motor',v=mt?this.motor.f.clone().multiplyScalar(this.motor.v):this.mode==='fly'&&G.me?G.me.v:null,all=this.all,run=mt?(this.motor.dur?0:dt):G.pause&&!G.dead?0:dt;if(this.g.oda){if(!this.noDraw)this.g.render(dt,this.foc);return}this.all=0;this.zem.tick(p,v?v.x:0,v?v.z:0,p.y-Math.max(0,H(p.x,p.z)),all);this.city.tick(dt,c);this.lm.tick(p);this.gemi.tick(p);this.park.tick(p);this.roads.tick(p,all);{const me=this.mode==='fly'?G.me:null;this.yolda(me);this.cars.en=mt?this.motor.p:me&&G.state==='uçuş'&&!G.dead&&(me.ground||me.agl<22)&&!gemide(me.p.x,me.p.z)?{x:me.p.x,y:me.p.y,z:me.p.z,uc:1,g:me.ground,V:me.V,fx:me.f.x,fz:me.f.z,L:me.pl.md.size.z,W:me.pl.md.size.x}:null}this.cars.fru=this.insan.fru=this.city.fru;this.cars.tick(run,p);this.sokak.tick(p,p.y-Math.max(0,H(p.x,p.z)),all);this.insan.tick(run,p,this.mode==='fly'?G.me:null,this.cars);this.ek.tick(p,all);this.cep.tick(p,all);this.trees.season(this.save.d.day);this.trees.tick(p,c,all);this.koru.tick(p,c,all);this.ships.tick(run,p);this.wat.tick();if(!this.noDraw)this.g.render(dt,this.foc)}
}
const app=window.gokturk=new App();app.init().catch(e=>{console.error(e);ls.textContent=/webgl/i.test(e.message||'')?'Bu cihazda WebGL 2 açılamadı. Tarayıcını güncelleyip tekrar dene.':'Açılamadı: '+(e.message||e);bar.style.background='#ef3f45'});
