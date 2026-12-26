// Start, menus, display while driving, keys and touch
import {Renderer,FX,makeTextures,clamp} from './gfx.js';
import {Game} from './game.js';
import {CARS} from './car.js';
import {progress} from './models.js';
import {Sound} from './sound.js';
import {CHAP,LEVELS,CHAL,UP,upCost,save,store,open,stars,tl} from './data.js';
const $=s=>document.querySelector(s),ui=$('#ui'),hud=$('#hud'),touch=$('#touch'),Q=new URLSearchParams(location.search);
const FXN={noise:'Prosedürel gürültü',normal:'Normal haritası',rough:'Pürüz haritası',ao:'Ortam gölgesi (AO)',shadow:'Yumuşak gölge',rain:'Yağmur',ssr:'Ekran yansıması (SSR)',mblur:'Hareket bulanıklığı',rim:'Fresnel kenar ışığı',fog:'Hacimsel sis',bloom:'Işık taşması (bloom)',aces:'ACES film tonu',erode:'Hidrolik erozyon',clip:'Uzak arazi (clipmap)',splat:'Doku karışımı (splatting)',air:'Rayleigh saçılması',ibl:'Görüntü tabanlı ışık (IBL)',rays:'Işık huzmeleri',wfc:'Kendi kurulan şehir (WFC)',room:'Bina içi (interior mapping)',pbr:'PBR boya (metalik pul)',ridge:'Sırtlı dağlar (ridged fractal)',sea:'Deniz (dalga spektrumu)',vapor:'Hacimsel buhar ve duman',cloud:'Hacimsel bulut',lens:'Anamorfik lens'};
const coarse=matchMedia('(pointer:coarse)').matches||Q.has('touch');let R,G,last=0,mode=null,page='';
const quality=()=>Q.has('q')?+Q.get('q'):save.set.q>=0?save.set.q:(coarse?1:2);
const applyFx=()=>{for(const k in FX)FX[k]=save.set.fx[k]===0?0:1;import('./gfx.js').then(m=>{const g=m.G;g.uNoiseK.value=FX.noise;g.uNormK.value=FX.normal;g.uRoughK.value=FX.rough;g.uRimK.value=FX.rim;g.uRoom.value=FX.room;g.uPbr.value=FX.pbr;g.uSplatK.value=FX.splat});if(G)G.W.sun.castShadow=!!FX.shadow};
const applyQ=()=>{const q=quality();R.scale=Q.has('q')?1:clamp(save.set['s'+q]||1,.62,1);R.setQuality(q);const s=G.W.sun.shadow,n=[1024,1536,2048][q];if(s.mapSize.x!==n){s.mapSize.set(n,n);s.map?.dispose();s.map=null}};
const upg=()=>save.own[save.cur];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- menus ---------- */
const logo='<h1 class="logo"><b>Break</b><i>&amp;</i><b>Smash</b></h1>';
const starRow=n=>`<span class="st">${[1,2,3].map(i=>`<s class="${i<=n?'on':''}"></s>`).join('')}</span>`;
function show(p){page=p;ui.innerHTML=PAGES[p]();G.menuShift=p==='home'?.17:.29;G.menuR=p==='home'?6.6:8.4}
const head=(t)=>`<div class="top"><button class="back" data-go="home">Geri</button><h2>${t}</h2><span class="cash">${tl(save.m)}</span></div>`;
const PAGES={
  home(){const i=Math.max(0,LEVELS.findIndex((l,i)=>open(i)&&stars(l)<1)),l=LEVELS[i];return `<div class="slab">${logo}<p class="note">Kır, parçala, ez geç! Sollamak yok: önüne kim çıkarsa çarp. Kaput uçsun, kapı kopsun, motor yansın. Araban pes edene kadar her metre para.</p><span class="cash">${tl(save.m)}</span><div class="nav"><button class="big red" data-level="${i}">Sür <small>${CHAP[l.chap].n}: ${l.n}</small></button><button class="big" data-go="levels">Bölümler <small>${LEVELS.filter(l=>stars(l)).length}/12</small></button><button class="big" data-go="chal">Challenge <small>${Object.keys(save.ch).length}/${CHAL.length}</small></button><button class="big" data-go="garage">Garaj <small>${CARS[save.cur].n}</small></button><button class="big alt" data-go="gfx">Grafik ve ses</button></div></div>`},
  levels(){return `<div class="slab wide">${head('Bölümler')}<div class="cols">${CHAP.map((c,ci)=>`<div><h3>${c.n}</h3>${c.lv.map((x,j)=>{const i=ci*3+j,l=LEVELS[i],o=open(i),b=save.best[l.id]||0;return `<button class="card" data-level="${i}" ${o?'':'disabled'}>${l.n}<small>${o?`Hedef ${l.goal} m${b?`, rekor ${Math.round(b)} m`:''}`:'Önceki bölümün hedefine ulaş'}</small>${o?starRow(stars(l)):''}</button>`}).join('')}</div>`).join('')}</div><p class="note">Hedefe varınca sonraki bölüm açılır. Durmak zorunda değilsin: araba gittikçe para yazar.</p></div>`},
  chal(){return `<div class="slab wide">${head('Challenge')}<div class="list">${CHAL.map((c,i)=>`<button class="card" data-chal="${i}">${c.n}<small>${c.d}</small><small>Ödül ${tl(c.prize[0])}${save.ch[c.id]?`, ${c.t==='yaris'?`en iyi ${save.ch[c.id]}. sıra`:'kazanıldı'}`:''}</small></button>`).join('')}</div></div>`},
  garage(){const id=PAGES.sel||save.cur,c=CARS[id],own=save.own[id];return `<div class="slab wide mid1">${head('Garaj')}<div class="cars">${Object.entries(CARS).map(([k,x])=>`<button class="card ${k===id?'sel':''}" data-car="${k}">${x.n}<small>${save.own[k]?(k===save.cur?'Kullanılıyor':'Senin'):tl(x.price)}</small></button>`).join('')}</div><p class="note"><b>${c.n}.</b> ${c.k}. Hız ${Math.round(c.v*3.6)} km/sa, dayanıklılık ${Math.round(c.arm*100)}, ağırlık ${Math.round(c.m*1000)} kg.</p>${own?`<div class="ups">${Object.entries(UP).map(([k,u])=>{const l=own[k],p=upCost(c,l);return `<button class="card" data-up="${k}" ${l>=5||p>save.m?'disabled':''}>${u.n}<span class="pips">${[0,1,2,3,4].map(i=>`<s class="${i<l?'on':''}"></s>`).join('')}</span><small>${l>=5?'Son seviye':tl(p)}</small></button>`}).join('')}</div>`:`<button class="big ${save.m>=c.price?'red':'alt'}" data-buy="${id}" ${save.m<c.price?'disabled':''}>${save.m>=c.price?'Satın al':'Paran yetmiyor'} <small>${tl(c.price)}</small></button>`}</div>`},
  gfx(){return `<div class="slab wide mid2">${head('Grafik ve ses')}<div class="seg">${[['Otomatik',-1],['Düşük',0],['Orta',1],['Yüksek',2]].map(([n,v])=>`<button data-q="${v}" class="${save.set.q===v?'on':''}">${n}</button>`).join('')}</div><div class="opts">${Object.entries(FXN).map(([k,n])=>`<button class="tog ${FX[k]?'on':''}" data-fx="${k}">${n}</button>`).join('')}<button class="tog ${save.set.snd?'on':''}" data-snd>Ses ve titreşim</button></div><p class="note">Telefon ısınırsa Düşük’ü seç. Yansıma ve yağmur ıslak bölümlerde görünür.</p></div>`}
};
ui.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;Sound.init();Sound.click();const d=b.dataset;
  if(d.go){if(page==='garage'&&PAGES.sel&&PAGES.sel!==save.cur){PAGES.sel=null;backdrop()}show(d.go)}else if(d.level!==undefined)play({...LEVELS[+d.level],idx:+d.level});else if(d.chal!==undefined)play({...CHAL[+d.chal],isCh:1});
  else if(d.car){PAGES.sel=d.car;if(save.own[d.car]){save.cur=d.car;store()}show('garage');G.mode=null;G.setCar(d.car,save.own[d.car]||{}).then(()=>G.place3d())}
  else if(d.buy){const c=CARS[d.buy];if(save.m>=c.price){save.m-=c.price;save.own[d.buy]={e:0,a:0,t:0,n:0};save.cur=d.buy;store();Sound.win();show('garage')}}
  else if(d.up){const o=save.own[PAGES.sel||save.cur],p=upCost(CARS[PAGES.sel||save.cur],o[d.up]);if(save.m>=p&&o[d.up]<5){save.m-=p;o[d.up]++;store();Sound.coin();show('garage')}}
  else if(d.q!==undefined){save.set.q=+d.q;store();applyQ();show('gfx')}else if(d.fx){save.set.fx[d.fx]=FX[d.fx]?0:1;store();applyFx();backdrop();show('gfx')}else if('snd' in d){save.set.snd=save.set.snd?0:1;store();Sound.set(!!save.set.snd);show('gfx')}
  else if(d.act==='again')play(mode);else if(d.act==='next')play({...LEVELS[mode.idx+1],idx:mode.idx+1});else if(d.act==='menu')toMenu();else if(d.act==='garage')toMenu('garage');else if(d.act==='resume')resume()});
const fade=async f=>{$('#fade').classList.add('on');await new Promise(r=>setTimeout(r,300));try{await f()}finally{setTimeout(()=>$('#fade').classList.remove('on'),120)}};
const backdrop=()=>{const s=[['toprak','altin'],['camur','kapali'],['otoban','aksam'],['su','kapali']][Math.floor(Date.now()/60000)%4];return G.begin(null,{kind:s[0],s:s[1],seed:2},save.cur,upg())};
function toMenu(p='home'){Sound.quiet();hud.hidden=touch.hidden=true;document.body.classList.remove('touching');fade(async()=>{await backdrop();show(p)})}
let busy=false;async function play(m){if(busy)return;busy=true;mode=m;Sound.init();try{await fade(async()=>{await G.begin(m,m,m.car||save.cur,m.car?{}:upg());ui.innerHTML='';page='';makeHud();hud.hidden=false;touch.hidden=!coarse;document.body.classList.toggle('touching',coarse);if(coarse&&document.documentElement.requestFullscreen&&!document.fullscreenElement&&innerWidth<1000)document.documentElement.requestFullscreen().catch(()=>{})})}finally{busy=false}}
function pause(){if(!['run','count'].includes(G.state))return;G.was=G.state;G.state='pause';Sound.quiet();ui.innerHTML=`<div class="mid"><div class="box"><h2>Mola</h2><button class="big red" data-act="resume">Devam</button><button class="big" data-act="again">Baştan</button><button class="big alt" data-act="menu">Menü</button></div></div>`}
function resume(){if(G.state!=='pause')return;ui.innerHTML='';G.state=G.was}

/* ---------- while driving ---------- */
let H={};
const CARSVG=`<svg viewBox="0 0 60 112" fill="#fff" stroke="#111" stroke-width="1.5"><path data-p="bumpF" d="M12 8Q30-2 48 8L47 13Q30 6 13 13Z"/><path data-p="hood" d="M17 14Q30 9 43 14L42 34H18Z"/><path data-p="fendL" d="M10 15L15 14 16 36H10Z"/><path data-p="fendR" d="M50 15L45 14 44 36H50Z"/><path data-p="glassF" d="M18 36H42L39 45H21Z"/><path data-p="roof" d="M21 47H39V74H21Z"/><path data-p="door0L" d="M10 38H16L18 58H10Z"/><path data-p="door0R" d="M50 38H44L42 58H50Z"/><path data-p="door1L" d="M10 60H18V78H10Z"/><path data-p="door1R" d="M50 60H42V78H50Z"/><path data-p="lid" d="M17 84H43L42 100H18Z"/><path data-p="bumpR" d="M12 102H48Q46 110 30 110 14 110 12 102Z"/><rect data-p="w0" x="2" y="16" width="7" height="18"/><rect data-p="w1" x="51" y="16" width="7" height="18"/><rect data-p="w2" x="2" y="80" width="7" height="18"/><rect data-p="w3" x="51" y="80" width="7" height="18"/></svg>`;
function makeHud(){hud.innerHTML=`<div class="dist"><span id="hd">0</span><small>m</small><div class="goal"><i id="hg"></i></div><p id="hx"></p></div><div class="mon"><span id="hm">0 ₺</span><p id="hc"></p></div><div class="dmg">${CARSVG}</div><button class="pause" aria-label="Durdur"></button><div class="nit"><i id="hn"></i></div><div class="spd"><span id="hs">0</span><small>km/sa</small></div><div class="pops"></div>`;H={d:$('#hd'),g:$('#hg'),x:$('#hx'),m:$('#hm'),c:$('#hc'),n:$('#hn'),s:$('#hs'),pops:hud.querySelector('.pops'),p:[...hud.querySelectorAll('[data-p]')],t:0};hud.querySelector('.pause').onclick=pause}
const pop=(t,c='')=>{if(!H.pops)return;const e=document.createElement('div');e.className='pop '+c;e.textContent=t;H.pops.append(e);while(H.pops.children.length>4)H.pops.firstChild.remove();setTimeout(()=>e.remove(),1250)};
const heat=h=>h<=0?'#141414':h<35?'#d8321e':h<65?'#ff8a1e':h<90?'#ffcf0a':'#fff';
function drawHud(){const g=G,m=mode;if(!H.d||!g.car)return;const set=(e,v)=>{if(e.textContent!==v)e.textContent=v};set(H.d,String(Math.round(g.dist)));set(H.m,tl(g.dist+g.money));set(H.c,g.combo>1?`Kombo ×${g.combo}`:'');set(H.s,String(Math.round(Math.hypot(g.vx,g.vz)*3.6)));H.n.style.width=g.nitro+'%';
  let p=0,x='';const s=Math.max(0,Math.ceil(g.left));if(m.t==='hurda'||m.t==='canavar'){p=g.smashes/m.need;x=`${g.smashes}/${m.need} araç, ${s} sn`}else if(m.t==='zaman'){p=g.gate/m.gates;x=`Kapı ${g.gate}/${m.gates}, ${s} sn`}else if(m.t==='tir'){p=1-Math.max(0,g.boss.hp)/g.boss.max;x=`Tır ${Math.max(0,Math.round(g.boss.z-g.z))} m önde, ${s} sn`}else if(m.t==='yaris'){p=g.dist/m.goal;x=`${g.place||m.riv+1}. sıra / ${m.riv+1}`}else{p=g.dist/m.goal;x=g.goalHit?'Hedef tamam, dayan!':`Hedef ${m.goal} m`}
  H.g.style.width=clamp(p,0,1)*100+'%';set(H.x,x);
  if((H.t=(H.t+1)%8)===0){const c=g.car;for(const e of H.p){const k=e.dataset.p;let h=100;if(k[0]==='w'){const w=c.wheels[+k[1]];h=w.on?w.hp:0}else if(k==='glassF'){const w=c.wins.filter(w=>!w.side&&w.c.z>0)[0];h=w?.on?w.hp/22*100:0}else{const q=c.panels.find(q=>q.k===k);if(q)h=q.st===2?0:q.st===1?20:q.hp/q.max*100;else if(k==='roof')h=c.eng;else h=100}e.setAttribute('fill',heat(h))}}}
function wire(){G.on={smash:(m,c,t)=>pop(`${c>1?'×'+c+'  ':''}+${tl(m)}`),part:n=>pop(n+' koptu','part'),small:()=>{},count:n=>pop(n>0?String(n):'Ez geç!','huge'),goal:()=>pop('Hedef! Sonraki bölüm açık','huge'.slice(0,0)),gate:n=>pop(`Kapı ${n}, +17 sn`),chain:()=>pop('Zincirleme kaza!','part'),dead:()=>pop('Araba bitti','huge'),end:result}}
function result(why){
  const g=G,m=mode,win=why==='win',d=Math.floor(g.dist);let prize=0,place=0,rec=false;if(m.isCh){if(win){if(m.t==='yaris'){place=g.place;prize=m.prize[place-1]||0}else prize=m.prize[0];if(prize){const b=save.ch[m.id];save.ch[m.id]=m.t==='yaris'?Math.min(b||9,place):1}}}else{rec=d>(save.best[m.id]||0);if(rec)save.best[m.id]=d}
  const tot=Math.round(d+g.money+prize);save.m+=tot;save.km+=d;save.smash+=g.smashes;store();if(win&&prize)Sound.win();const good=win&&prize;
  const next=!m.isCh&&m.idx<LEVELS.length-1&&open(m.idx+1);const T=m.isCh?(win?(m.t==='yaris'?`${place}. oldun`:'Kazandın'):why==='time'?'Süre doldu':'Araba bitti'):(d>=m.goal?'Hedefi geçtin':'Araba bitti');
  setTimeout(()=>{hud.hidden=touch.hidden=true;Sound.quiet();ui.innerHTML=`<div class="slab res"><h2>${T}</h2><p class="note">${esc(m.n)}${m.isCh?'':`, hedef ${m.goal} m`}${rec?'. Yeni rekor!':''}</p><div class="sum"><div>Yol<b>${d} m, ${tl(d)}</b></div><div>${g.smashes} araç ezildi<b>${tl(g.money)}</b></div>${m.isCh?`<div>Ödül<b>${tl(prize)}</b></div>`:''}<div>En iyi kombo<b>×${Math.max(1,g.best)}</b></div><div>Kopan parça<b>${g.lost}</b></div><div class="tot">Kazanç<b>${tl(tot)}</b></div></div><div class="row"><button class="big ${next?'':'red'}" data-act="again">Tekrar</button>${next?'<button class="big red" data-act="next">Sonraki</button>':''}</div><div class="row" style="margin:0"><button class="big alt" data-act="garage">Garaj</button><button class="big alt" data-act="menu">Menü</button></div></div>`},good?900:500)}

/* ---------- keys and touch ---------- */
const key={},T={s:0,g:0,b:0,h:0,n:0};const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',Space:'h',ShiftLeft:'n',ShiftRight:'n',KeyN:'n'};
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){G?.state==='pause'?resume():pause();return}const k=KM[e.code];if(k&&!page){key[k]=1;e.preventDefault()}});addEventListener('keyup',e=>{const k=KM[e.code];if(k)key[k]=0});
const ar='<svg viewBox="0 0 24 24"><path d="M16 3L5 12l11 9z"/></svg>';touch.innerHTML=`<div class="tb tl" data-k="l">${ar}</div><div class="tb tr" data-k="r"><svg viewBox="0 0 24 24"><path d="M8 3l11 9-11 9z"/></svg></div><div class="tb tg" data-k="g">Gaz</div><div class="tb tk" data-k="b">Fren</div><div class="tb th" data-k="h">El freni</div><div class="tb tn" data-k="n">Nitro</div>`;
const fing=new Map();const readT=()=>{const on={};for(const k of fing.values())if(k)on[k]=1;for(const b of touch.children){b.classList.toggle('on',!!on[b.dataset.k])}T.on=on};
const at=e=>document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.dataset?.k)?.dataset.k||null;
touch.addEventListener('pointerdown',e=>{e.preventDefault();e.target.releasePointerCapture?.(e.pointerId);fing.set(e.pointerId,at(e));readT();Sound.init()});addEventListener('pointermove',e=>{if(fing.has(e.pointerId)){fing.set(e.pointerId,at(e));readT()}});for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(fing.delete(e.pointerId))readT()});
addEventListener('contextmenu',e=>e.preventDefault());
/* iPhone ignores user-scalable=no: stop pinch and double tap zoom here. Pointer events and menu taps keep working */
{const no=e=>{if(e.cancelable)e.preventDefault()},o={passive:false};for(const n of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(n,no,o);for(const n of ['touchstart','touchmove'])document.addEventListener(n,e=>{if(e.touches.length>1)no(e)},o);for(const n of ['touchstart','touchend'])for(const el of [touch,$('#view')])el.addEventListener(n,no,o)}
const read=()=>{const i=G.inp,o=T.on||{};i.s=((key.r||o.r)?1:0)-((key.l||o.l)?1:0);i.g=(key.g||o.g)?1:0;i.b=(key.b||o.b)?1:0;i.h=(key.h||o.h)?1:0;i.n=(key.n||o.n)?1:0;if(i.n)i.g=1;const p=navigator.getGamepads?.()[0];if(p){if(Math.abs(p.axes[0])>.15)i.s=p.axes[0];i.g=Math.max(i.g,p.buttons[7]?.value||0);i.b=Math.max(i.b,p.buttons[6]?.value||0);if(p.buttons[0]?.pressed)i.n=1;if(p.buttons[1]?.pressed)i.h=1}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Sound.suspend()}else Sound.resume()});addEventListener('blur',()=>{for(const k in key)key[k]=0});for(const n of ['resize','orientationchange'])addEventListener(n,()=>{if(R)R.dirty=true});

/* ---------- frame ---------- */
function frame(t){
  if(!G.manual)requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000||.016);last=t;read();G.auto?.();G.update(dt);if(mode&&!hud.hidden)drawHud();if(R.dirty)R.size();G.render();
  if(!G.manual)pace(dt)}
/* the picture inside follows the speed of the device: slow frames in the middle of 1.5 s decide, single hitches do not count.
   What was found is kept for the next start, and a step that did not help is taken back (battery saver holds 30 pictures a second) */
let win=[],rest=2,was=0,up=0,capped=false;
function pace(dt){
  if(Q.has('q')||document.hidden||dt>=.1||!['run','count'].includes(G.state)){win.length=0;return}
  if((rest-=dt)>0)return;win.push(dt*1000);if(win.length<80)return;const m=win.sort((a,b)=>a-b)[40];win=[];const k='s'+R.q,set=v=>{was=R.scale;R.scale=v;R.dirty=true;rest=.6;save.set[k]=v;store()};
  if(up<0){/* judge the last step down */if(m>-up*.93){capped=true;up=0;set(Math.min(1,was));return}up=0}
  if(!capped&&m>21.5&&R.scale>.62){up=-m;set(Math.max(.62,R.scale-(m>30?.2:.12)))}
}
async function boot(){
  const bar=$('#bootbar');progress.cb=()=>bar.style.width=progress.now/Math.max(4,progress.all)*85+'%';
  try{R=new Renderer($('#view'));makeTextures(512);G=new Game(R);Sound.set(!!save.set.snd);await G.init();applyFx();applyQ();wire();$('#view').addEventListener('webglcontextlost',pause);$('#view').addEventListener('webglcontextrestored',()=>setTimeout(()=>{G.W.light(true);R.dirty=true},0));await backdrop();bar.style.width='100%';window.__g=G;window.__R=R;window.__play=play;window.__hud=drawHud;window.__L={LEVELS,CHAL};show('home');G.more();requestAnimationFrame(t=>{last=t;frame(t);$('#boot').classList.add('off')})}
  catch(e){console.error(e);$('#bootmsg').textContent=/webgl/i.test(e.message)?'Bu cihazda WebGL 2 açılamadı.':'Yüklenemedi: '+e.message}
}
boot();
