// Drift Mania 0: starts everything, owns the screens and the clock
import {T,Lens,U,CL,loadModel,progress} from './gfx.js';
import {openCity} from './world.js';
import {CARS,ORDER,RIMS,SLOTS,PAINTS,FINISH,LIVERY,DEF} from './cars.js';
import {S,save,wipe,money,mine,open,buyCar,giveCar,buyPart,buyPerf,partPrice,perfPrice,PERF,canSave,earn,account,onAccount,nextCar} from './save.js';
import {gyro,opt,saveOpt,drive,readDrive,FULL,fresh} from './input.js';
import {ui,el,show,IC,toast,ask} from './ui.js';
import {Garage} from './garage.js';
import {Hud} from './hud.js';
import {Race,Roam,Tour,Chal,unit,fmt} from './modes.js';
import {LADDER,ROUTES,CHAL} from './league.js';
import {Road} from './road.js';
import {route} from './route.js';
import {Ghost} from './flow.js';
import {stats} from './phys.js';
import * as A from './sound.js';
const $=s=>document.querySelector(s),stage=$('#stage'),canvas=$('#view');
/* ---------- picture ---------- */
let R,lens,env,garage,W=1,H=1,scale=1,ms=16,okT=0;try{scale=Math.max(.5,Math.min(1,+localStorage.getItem('dm0.px')||1))}catch{}
function size(){
  const w=innerWidth,h=innerHeight,p=h>w;W=p?h:w;H=p?w:h;stage.style.width=W+'px';stage.style.height=H+'px';stage.style.transform=p?(gyro.side<0?`translateY(${h}px) rotate(-90deg)`:`translateX(${w}px) rotate(90deg)`):'';stage.classList.toggle('turned',p&&gyro.side>0);stage.classList.toggle('turnl',p&&gyro.side<0);gyro.turned=p?(gyro.side<0?-1:1):0;stage.style.setProperty('--u',Math.min(H/100,W/165)+'px');res();
}
function res(){if(!R)return;const cap=S.q==='yuksek'?2:S.q==='hafif'?1:1.75,d=Math.min(devicePixelRatio||1,cap)*scale,w=Math.max(320,Math.round(W*d)),h=Math.max(180,Math.round(H*d));R.setPixelRatio(1);R.setSize(w,h,false);lens.aoOn=S.q!=='hafif';lens.size(w,h);app.game&&(app.game.cam.aspect=W/H);garage&&(garage.cam.aspect=W/H)}
/* ---------- the application ---------- */
export const app={game:null,mode:null,hud:null,at:'boot',paused:false,env:null,_w:null,
  async world(id,mood){const city=(await import(`./city/${id}.js`)).default,m=city.moods[mood||'aksam'],c={...city,...m,light:{...city.light,...m.light},look:{...city.look,...m.look},paint:{...city.paint,...m.paint}},w=(U.night.value=c.night||0,U.wet.value=c.wet||0,await openCity(c,R));this.mood={sat:c.grade.sat,exp:c.grade.exp,warm:c.grade.warm,lit:c.lit||0};U.night.value=c.night||0;U.lit.value=c.lit||0;U.wet.value=c.wet||0;lens.sun=w.sun;return w},
  offer(j){ui.querySelector('.act')?.remove();if(!j)return;const n=el('<button class="btn act"></button>');n.textContent=j.n;n.onclick=()=>{A.sfx('click');j.go()};ui.append(n)},
  tour(m){tourEnd(m)},
  results(m){m.o.tip?chalEnd(m):results(m)}
};
window.__app=app;window.__S=S;
const load=t=>{ui.replaceChildren(el(`<div class="sheet solid pad" style="justify-content:flex-end;background:var(--ink)"><h2 class="big" style="font-size:calc(var(--u)*9)"></h2><div class="load"><span style="width:70%"></span></div></div>`));ui.querySelector('h2').textContent=t};
const wait=t=>new Promise(r=>setTimeout(r,t)),frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
function leave(){A.engine(null);app.mode?.dispose();app.mode=null;app.hud=null;app.paused=false;for(const k in drive.touch)drive.touch[k]=0}
let busy=false,sung=false;
/* open a drive: kind race | roam */
export async function go(kind,o){
  if(busy)return;busy=true;try{leave();app.at='load';load(o.n||'İstanbul');if(sung)A.next();sung=true;await frame();await wait(30);
    const M=new({race:Race,chal:Chal,roam:Roam,tour:Tour}[kind])(app,o);await M.init();app.mode=M;const g=app.game;g.cam.aspect=W/H;app.o={kind,o};
    // draw once behind the curtain so that all shaders are ready
    g.update(.016,drive);lens.render(g.scene,g.cam);await frame();
    A.scene('drive',o.mood);
    g.snap=true;gyro.level();app.hud=new Hud(g,{pause});g.on.slots=()=>app.hud?.slots();M.begin();app.at='drive';app.paused=false;
  }catch(e){console.error(e);toast('Şehir açılamadı, tekrar dene');busy=false;return menu()}busy=false;
}
/* ---------- screens ---------- */
const top=()=>`<div class="top"><div class="cash">${money(S.cash)}</div></div>`;
const head=(t,x='')=>`<header><button class="ib bk" aria-label="Geri">${IC.back}</button><h2>${t}</h2>${x||`<div class="cash">${money(S.cash)}</div>`}</header>`;
const clk=n=>{n.addEventListener('click',e=>{if(e.target.closest('button'))A.sfx('click',.7)});return n};
export function menu(){
  leave();app.at='garage';garage.view='menu';garage.show(S.car,mine().cfg);still();A.scene('menu');
  show(clk(el(`<div class="fill menu pad"><div class="logo"><b>Drift</b><b>Mania</b><i>0</i></div><nav><button class="main oy">Oyna</button><button class="gr">Garaj</button><button class="ay">Ayarlar</button></nav></div>`,{'.oy':()=>play(),'.gr':()=>shop('car'),'.ay':()=>settings()})));ui.append(el(top()));
}
const still=()=>{const g=lens.g;g.exp.value=1;g.sat.value=1.05;g.bloom.value=.5;g.vig.value=.34;g.warm.value.set(1.02,1,.97);U.night.value=0;U.lit.value=0;U.wet.value=0;CL.clFo.value=0;CL.clC.value=0;lens.sun=null};
/* the one page with everything to drive: the ladder, then free driving */
let plan=null;const drawn={};
async function sketch(r){if(drawn[r])return drawn[r];plan??=import('./city/istanbul.js').then(m=>{const byId={};for(const d of m.default.roads)byId[d.id]=new Road(d);return {byId}});const R=route(await plan,ROUTES[r]),n=R.count;let a=1e9,b=1e9,c=-1e9,d=-1e9,p='';for(let i=0;i<n;i+=4){a=Math.min(a,R.x[i]);c=Math.max(c,R.x[i]);b=Math.min(b,R.z[i]);d=Math.max(d,R.z[i]);p+=(i?'L':'M')+R.x[i].toFixed(0)+' '+R.z[i].toFixed(0)}return drawn[r]={d:p+'Z',box:`${a-12} ${b-12} ${c-a+24} ${d-b+24}`,len:R.len}}
const draw=(n,r)=>sketch(r).then(k=>{const s=n.querySelector('.rt');if(!s)return;s.setAttribute('viewBox',k.box);s.setAttribute('preserveAspectRatio',n.querySelector('.wide')?'xMaxYMin meet':'xMinYMid meet');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',k.d);s.append(p)});
export function play(i=Math.min(S.ch,LADDER.length-1)){
  still();const free=i===LADDER.length,q=LADDER[i],best=id=>{const g=new Ghost(null,id);return g.best};
  const n=el(`<div class="sheet solid pad">${head('Oyna')}<div class="play"><div class="lft">${tabs(0)}<div class="lad scr">${LADDER.map((l,k)=>`<button data-i="${k}" class="${k===i?'on':''} ${k>S.ch?'off':''}"><i>${k+1}</i><b>${l.n}</b><em>${k<S.ch?(S.star[k]?S.star[k]+'.':'Bitti'):''}</em></button>`).join('')}<button data-i="${LADDER.length}" class="${free?'on':''}"><i></i><b>Serbest sürüş</b><em></em></button></div></div>
   <div class="det">${free?`<div class="tx"><h3>Serbest sürüş</h3><p>Şehir açık, acele yok. İstersen yolcu ya da kargo taşı.</p><button class="btn bs">Başla</button></div>`:`<svg class="rt" aria-hidden="true"></svg><div class="who" style="background-image:url(./a/p_${q.who}.webp)"></div><div class="tx"><h3>${q.n}</h3><p>${q.t}</p><dl><dt>Hedef</dt><dd>${q.need===1?'Birinci ol':'İlk '+q.need}</dd><dt>Tur</dt><dd>${q.laps}</dd><dt>En iyi tur</dt><dd>${fmt(best(q.r))}</dd></dl><button class="btn bs" ${i>S.ch?'disabled':''}>${i>S.ch?'Önce sıradaki':'Başla'}</button></div>`}</div></div></div>`,
   {'.bk':menu,'[data-t]':b=>+b.dataset.t&&chals(),'[data-i]':b=>{const s=ui.querySelector('.lad').scrollTop;play(+b.dataset.i);ui.querySelector('.lad').scrollTop=s},'.bs':()=>free?go('roam',{city:'istanbul',mood:['aksam','sabah','gece'][S.jobs%3],n:'Serbest sürüş'}):race(i)});
  show(clk(n));n.querySelector('.lad .on').scrollIntoView({block:'nearest'});if(!free)draw(n,q.r);
}
const tabs=k=>`<div class="seg two">${['Yarışlar','Meydan okumalar'].map((n,i)=>`<button data-t="${i}" class="${i===k?'on':''}">${n}</button>`).join('')}</div>`;
/* what all the money is for */
function goalCar(){const id=nextCar();if(!id)return '';const c=CARS[id],o=open(id),l=c.price-S.cash;return `<button class="car"><span>${c.n}</span><i><u style="width:${Math.round(Math.max(0,Math.min(1,S.cash/c.price))*100)}%"></u></i><b>${l<=0?(o?'Alabilirsin':c.ch+'. yarıştan sonra'):money(l)+' ₺ kaldı'}</b></button>`}
const TIER=['Bronz','Gümüş','Altın'],dots=n=>[0,1,2].map(i=>`<s class="${i<n?'on':''}"></s>`).join('');
const rows=(q,n)=>`<div class="tg">${q.t.map((t,i)=>`<div class="${i<n?'ok':''}"><s class="${i<n?'on':''}"></s><span>${TIER[i]}</span><span>${unit[q.tip](t)}</span><b>${money(q.pay[i])} ₺</b></div>`).join('')}</div>`;
/* challenges: same page, other list */
export function chals(i=Math.max(0,CHAL.findIndex(c=>c.ch<=S.ch&&(S.med[c.id]||0)<3))){
  still();const q=CHAL[i],lock=q.ch>S.ch,lv=S.med[q.id]||0,b=S.cb[q.id];
  const n=el(`<div class="sheet solid pad">${head('Oyna')}<div class="play"><div class="lft">${tabs(1)}<div class="lad ch scr">${CHAL.map((c,k)=>`<button data-i="${k}" class="${k===i?'on':''} ${c.ch>S.ch?'off':''}"><b>${c.n}<small>${c.y}</small></b><em>${c.ch>S.ch?c.ch+'. yarıştan sonra':dots(S.med[c.id]||0)}</em></button>`).join('')}</div></div>
   <div class="det wide"><svg class="rt" aria-hidden="true"></svg><div class="tx"><h3>${q.n}</h3><p>${q.x}</p>${rows(q,lv)}<div class="go2"><button class="btn bs" ${lock?'disabled':''}>${lock?q.ch+'. yarıştan sonra':'Başla'}</button>${b?`<span>En iyin <b>${unit[q.tip](b)}</b></span>`:''}</div></div></div></div>${goalCar()}</div>`,
   {'.bk':menu,'[data-t]':b=>+b.dataset.t||play(),'[data-i]':b=>{const s=ui.querySelector('.lad').scrollTop;chals(+b.dataset.i);ui.querySelector('.lad').scrollTop=s},'.bs':()=>chal(i),'.car':()=>shop('car',nextCar())});
  show(clk(n));n.querySelector('.lad .on').scrollIntoView({block:'nearest'});draw(n,q.r);
}
export function chal(i){const q=CHAL[i];return go('chal',{...q,k:i,n:q.n,city:'istanbul',rivals:q.rivals?q.rivals():[]})}
function chalEnd(m){
  if(app.mode!==m||app.at==='end')return;const q=CHAL[m.o.k],sum=m.pay.reduce((a,p)=>a+p[1],0),lv=m.lv;app.at='end';A.engine(null);
  const n=el(`<div class="sheet pad" style="background:linear-gradient(90deg,rgba(16,18,22,.92) 46%,rgba(16,18,22,.25))"><div class="res"><h2>${m.val?unit[q.tip](m.val):'Olmadı'}<small>${lv?TIER[lv-1]:m.val?'Hedefe yetmedi':q.tip==='kova'?'Kaçtı':'Süre doldu'}</small></h2>${rows(q,lv)}<div class="pay"><span>Kazanç <b>${money(sum)} ₺</b></span>${m.rec&&m.val?'<span>Yeni en iyin</span>':''}</div>${goalCar()}<div class="bt"><button class="btn ${lv<3?'ag':'nx'}">${lv<3?'Tekrar':'Diğerleri'}</button><button class="btn k ${lv<3?'nx':'ag'}">${lv<3?'Diğerleri':'Tekrar'}</button><button class="btn k gr">Garaj</button></div></div></div>`,
   {'.ag':again,'.car':()=>shop('car',nextCar()),'.gr':()=>shop('car'),'.nx':()=>{leave();app.at='garage';chals()}});show(clk(n));
}
export function race(i){const l=LADDER[i];return go('race',{city:'istanbul',id:i,n:l.n,r:l.r,mood:l.mood,laps:l.laps,need:l.need,pay:l.pay,hard:l.hard*(1-.045*Math.min(4,S.lost[i]||0)),ease:l.ease,bias:l.bias+5*Math.min(4,S.lost[i]||0),p:l.p,rivals:l.rivals()})}
function results(m){
  if(app.mode!==m||app.at==='end')return;const o=m.o;app.at='end';A.engine(null);const sum=m.pay.reduce((a,p)=>a+p[1],0),first=m.win&&S.ch===o.id;earn(sum);S.lost[o.id]=m.win?0:(S.lost[o.id]||0)+1;/* every defeat makes the next try a little easier */if(m.win)S.star[o.id]=Math.min(S.star[o.id]||9,m.pos);if(first){S.ch=o.id+1;const g=LADDER[o.id].gift;if(g)giveCar(g)}save(true);
  const n=el(`<div class="sheet pad" style="background:linear-gradient(90deg,rgba(16,18,22,.92) 46%,rgba(16,18,22,.25))"><div class="res"><h2>${m.pos}<small>${m.win?LADDER[o.id].n+' geçildi':`İlk ${o.need} gerekiyordu`}</small></h2><div class="ls">${m.table().slice(0,6).map((r,i)=>`<div class="li ${r.me?'me':''}"><b>${i+1}</b><span></span><span>${r.t}</span></div>`).join('')}</div><div class="pay"><span>En iyi tur <b>${fmt(m.bl)}</b></span><span>Akış <b>%${Math.round(m.flow.best*100)}</b></span><span>Kazanç <b>${money(sum)} ₺</b></span></div>${goalCar()}<div class="bt"><button class="btn ${m.win?'nx':'ag'}">${m.win?(o.id<LADDER.length-1?'Sıradaki':'Bitti'):'Tekrar'}</button><button class="btn k ${m.win?'ag':'nx'}">${m.win?'Tekrar':'Yarışlar'}</button><button class="btn k gr">Garaj</button></div></div></div>`,
   {'.ag':again,'.car':()=>shop('car',nextCar()),'.gr':()=>shop('perf'),'.nx':()=>{leave();app.at='garage';play()}});m.table().slice(0,6).forEach((r,i)=>n.querySelectorAll('.li span:nth-child(2)')[i].textContent=r.n);show(clk(n));
}
/* the end of the first drive: which way of steering feels better */
export const tour=()=>go('tour',{city:'istanbul',mood:'aksam',n:'İstanbul'});
function tourEnd(m){
  if(app.mode!==m)return;app.at='end';A.engine(null);S.tur=1;save(true);const g=gyro.live,go2=()=>{leave();app.at='garage';play()},set=k=>{opt.mode=k;saveOpt();go2()};
  show(clk(el(`<div class="sheet pad" style="justify-content:center;background:linear-gradient(90deg,rgba(16,18,22,.92) 46%,rgba(16,18,22,.25))"><div class="tend"><h2>${g?'Nasıl sürmek istersin?':'Yollar senin'}</h2><p>${g?'Ayarlardan istediğin zaman değiştirirsin.':'İlk yarış seni bekliyor.'}</p><div class="row">${g?'<button class="btn dy">Kaydırma</button><button class="btn k jy">Jiroskop</button>':'<button class="btn dv2">Yarışlar</button>'}</div></div></div>`,{'.jy':()=>set('gyro'),'.dy':()=>set('keys'),'.dv2':go2})));
}
/* straight back to the grid */
function again(){const m=app.mode;if(!m?.grid){return}clearTimeout(m.tm);m.grid();A.setDuck(1);A.flow(0,true);app.game.paused=false;gyro.level();app.hud=new Hud(app.game,{pause});m.begin();app.at='drive';lens.g.fade.value=.8}
/* ---------- garage ---------- */
let pick=null;
export function shop(tab,id){
  leave();app.at='garage';still();A.scene('menu');pick=id||S.car;const own=!!S.own[pick];if(tab!=='car'&&!own)tab='car';const cfg=own?S.own[pick].cfg:DEF(),c=CARS[pick],s=stats(pick,cfg);garage.view={car:'car',perf:'car',part:'part',paint:'part'}[tab]||'car';garage.show(pick,cfg);
  const bar=(n,v)=>`<span>${n}</span><i><u style="width:${Math.round(Math.min(1,v)*100)}%"></u></i>`;
  let side='';
  if(tab==='car')side=ORDER.map(i=>{const q=CARS[i],o=S.own[i],op=open(i);return `<button class="it ${i===pick?'on':''}" data-car="${i}"><span class="sw" style="background:${op?q.paint:'#8a8790'}"></span><span><b>${op||q.ch<=S.ch+1?q.n:'Kapalı kutu'}</b><small>${op?q.k:q.from}</small></span><em>${o?(i===S.car?'Seçili':'Senin'):op?money(q.price):''}</em></button>`}).join('');
  if(tab==='perf')side=Object.keys(PERF).map(k=>{const l=cfg[k]||0,f=l>=5;return `<button class="it" data-perf="${k}" ${f?'disabled':''}><span><b>${PERF[k][0]} <i class="pips">${'<u class="f"></u>'.repeat(l)}${'<u></u>'.repeat(5-l)}</i></b><small>${PERF[k][1]}</small></span><em>${f?'Tam':money(perfPrice(pick,k,l))}</em></button>`}).join('')+slotList('cg',cfg);
  if(tab==='part')side=['fb','rb','hd','sk','sp','fd','ex','rf'].map(k=>slotList(k,cfg)).join('')+`<div class="sws"><h3>Jant</h3>${RIMS.map((r,i)=>`<button class="chip ${cfg.rim===i?'on':''}" data-rim="${i}">${r}</button>`).join('')}</div><div class="sws"><h3>Jant rengi</h3>${['#b9bec4','#17181b','#f1efe9','#d2a24a','#8a5a2b','#c4281f','#2f63ad','#e2711d'].map(h=>`<button class="${cfg.rc===h?'on':''}" style="background:${h}" data-rc="${h}" aria-label="Renk"></button>`).join('')}</div>`;
  if(tab==='paint')side=`<div class="sws"><h3>Boya</h3>${PAINTS.map(h=>`<button class="${(cfg.paint||c.paint)===h?'on':''}" style="background:${h}" data-pt="${h}" aria-label="Boya"></button>`).join('')}</div><div class="sws"><h3>Cila</h3>${FINISH.map((f,i)=>{const lk=i>=4&&S.ch<9&&!(i===4&&S.ch>=6);return `<button class="chip ${cfg.fin===i?'on':''}" data-fin="${i}" ${lk?'disabled style="opacity:.4"':''}>${f}${lk?(i===4?' (6. yarış)':' (final)'):''}</button>`}).join('')}</div><div class="sws"><h3>Desen</h3>${LIVERY.map((f,i)=>`<button class="chip ${cfg.liv===i?'on':''}" data-liv="${i}">${f}</button>`).join('')}</div><div class="sws"><h3>Desen rengi</h3>${PAINTS.map(h=>`<button class="${cfg.p2===h?'on':''}" style="background:${h}" data-p2="${h}" aria-label="Desen rengi"></button>`).join('')}</div><div class="sws"><h3>Kaliper</h3>${['#c4281f','#efb21d','#2f7fd0','#1b8a86','#f1efe9','#17181b'].map(h=>`<button class="${cfg.cc===h?'on':''}" style="background:${h}" data-cc="${h}" aria-label="Kaliper"></button>`).join('')}</div><div class="sws"><h3>Alt ışık</h3><button class="chip ${cfg.neon?'':'on'}" data-neon="">Kapalı</button>${['#ff7a2b','#38c6ff','#6bff8a','#ff4f8f','#ffe26b'].map(h=>`<button class="${cfg.neon===h?'on':''}" style="background:${h}" data-neon="${h}" aria-label="Işık"></button>`).join('')}</div><div class="sws"><h3>Cam filmi</h3>${[['Açık',0],['Orta',.55],['Koyu',1]].map(([a,v])=>`<button class="chip ${cfg.tint===v?'on':''}" data-tint="${v}">${a}</button>`).join('')}</div>`;
  const keep=ui.querySelector('.gar .side')?.scrollTop||0,same=ui.querySelector('.gar')?.dataset.t===tab;
  const re=()=>shop(tab,pick),no=()=>toast('Paran yetmiyor'),set=(k,v)=>{cfg[k]=v;save();re()},go2=own?`<button class="go sel" ${pick===S.car?'hidden':''}>Bunu sür</button>`:open(pick)?`<button class="go buy">Satın al ${money(c.price)}</button>`:'';
  const n=el(`<div class="fill gar" data-t="${tab}"><button class="ib bk" style="position:absolute;left:max(calc(var(--u)*6),var(--sl));top:calc(var(--u)*5)" aria-label="Geri">${IC.back}</button><div class="info"><h2>${c.n}</h2><p>${open(pick)?c.txt:c.from+'.'}</p><div class="stt">${bar('Hız',s.v/72)}${bar('Çekiş',s.a/27)}${bar('Tutuş',s.g/1.5)}${bar('Drift',s.d)}${bar('Dayanıklılık',s.h/2.6)}</div></div><div class="side scr">${side}</div><div class="tabs">${[['car','Araba'],['perf','Güç'],['part','Parça'],['paint','Boya']].map(([k,t])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${t}</button>`).join('')}${go2}</div>${top()}</div>`,
   {'.bk':menu,'[data-tab]':b=>shop(b.dataset.tab,pick),'[data-car]':b=>shop('car',b.dataset.car),'.sel':()=>{S.car=pick;save();A.sfx('buy');re()},'.buy':()=>{if(buyCar(pick)){A.sfx('buy');toast(c.n+' senin');re()}else no()},
    '[data-perf]':b=>{if(buyPerf(pick,b.dataset.perf)){A.sfx('buy');re()}else no()},'[data-slot]':b=>{const [k,i]=b.dataset.slot.split(':');if(buyPart(pick,k,+i)){A.sfx('buy');garage.view={rb:'rear',sp:'rear',ex:'rear',rf:'top',hd:'top'}[k]||'part';const v=garage.view;re();garage.view=v}else no()},
    '[data-rim]':b=>set('rim',+b.dataset.rim),'[data-rc]':b=>set('rc',b.dataset.rc),'[data-pt]':b=>set('paint',b.dataset.pt),'[data-fin]':b=>set('fin',+b.dataset.fin),'[data-liv]':b=>set('liv',+b.dataset.liv),'[data-p2]':b=>set('p2',b.dataset.p2),'[data-cc]':b=>set('cc',b.dataset.cc),'[data-neon]':b=>set('neon',b.dataset.neon||null),'[data-tint]':b=>set('tint',+b.dataset.tint)});
  show(clk(n));const sd=n.querySelector('.side');if(same)sd.scrollTop=keep;else n.querySelector('.it.on')?.scrollIntoView({block:'nearest'});
}
function slotList(k,cfg){const [t,l0]=SLOTS[k],l=CARS[pick][k]||l0,has=S.own[pick].has;return `<div class="sws"><h3>${t}</h3>${l.map((n,i)=>`<button class="chip ${cfg[k]===i?'on':''}" data-slot="${k}:${i}">${n}${i&&!has[k+i]?` <b>${money(partPrice(pick,k,i))}</b>`:''}</button>`).join('')}</div>`}
/* ---------- settings and pause ---------- */
let testT=0;
function settings(back=menu){
  const seg=(k,v,l)=>`<div class="seg" data-k="${k}">${l.map(([a,b])=>`<button class="${String(v)===String(a)?'on':''}" data-v="${a}">${b}</button>`).join('')}</div>`;
  const n=el(`<div class="sheet solid pad">${head('Ayarlar',' ')}<div class="scr"><div class="sets">
   <div class="card gyc"><h3>Direksiyon</h3><div class="ln"><span>Nasıl dönülsün</span>${seg('mode',opt.mode,[['keys','Kaydırma'],['gyro','Jiroskop']])}</div><div class="gyro"><canvas class="dial" width="260" height="260"></canvas><div style="flex:1;display:flex;flex-direction:column;gap:calc(var(--u)*1.4)"><p class="gs" style="font-size:calc(var(--u)*2.6)"></p></div></div>
    <div class="ln ks"><span>Hassasiyet</span><b class="pk">%${opt.sl}</b><input type="range" data-r="sl" min="50" max="200" step="5" value="${opt.sl}" aria-label="Hassasiyet"></div>
    <div class="ln"><span>Hassasiyet</span><b class="pc">%${opt.sens}</b><input type="range" data-r="sens" min="50" max="250" step="5" value="${opt.sens}" aria-label="Hassasiyet"></div><div class="ln"><span>Ufuk düz kalsın</span><input type="range" data-r="horizon" min="0" max="1" step=".05" value="${opt.horizon}" aria-label="Ufuk"></div><div class="ln"><span>Sallayınca şok dalgası</span>${seg('shake',opt.shake,[[true,'Açık'],[false,'Kapalı']])}</div><div class="ln"><span>Ters yön</span>${seg('inv',opt.inv,[[false,'Kapalı'],[true,'Açık']])}</div></div>
   <div class="card"><h3>Sürüş ve görüntü</h3><div class="ln"><span>Sürüş desteği</span>${seg('aid',opt.aid,[[1,'Tam'],[0.45,'Az'],[0,'Kapalı']])}</div><div class="ln"><span>Gaz</span>${seg('auto',opt.auto,[[false,'Düğme'],[true,'Otomatik']])}</div><div class="ln"><span>Düğme boyu</span><input type="range" data-r="k" min=".75" max="1.35" step=".05" value="${S.k}" aria-label="Düğme boyu"></div><div class="ln"><span>Kamera</span>${seg('look',S.look,[[0,'Arkadan'],[1,'Kaput'],[2,'Uzak']])}</div><div class="ln"><span>Minyatür bulanıklığı</span><input type="range" data-r="mini" min="0" max="1.2" step=".1" value="${S.mini}" aria-label="Bulanıklık"></div><div class="ln"><span>Grafik</span>${seg('q',S.q,[['oto','Otomatik'],['yuksek','Yüksek'],['hafif','Hafif']])}</div></div>
   <div class="card"><h3>Müzik ve ses</h3><div class="ln"><span>Müzik</span><input type="range" data-r="m" min="0" max="1" step=".05" value="${S.vol.m}" aria-label="Müzik"></div><div class="ln"><span>Tür</span>${seg('mus',S.mus,[['mix','Karışık'],['rock','Rock'],['pop','Pop']])}</div><div class="ln"><span class="sn">${A.now()}</span><button class="btn k sx">Sonraki şarkı</button></div><div class="ln"><span>Efektler</span><input type="range" data-r="s" min="0" max="1" step=".05" value="${S.vol.s}" aria-label="Efektler"></div></div>
   <div class="card"><h3>Kayıt</h3><p>${onAccount()?'Para, arabalar ve yarışlar hesabına kaydediliyor.':canSave()?'Oyun bu cihaza kendiliğinden kaydediliyor.':'Bu tarayıcı kayda izin vermiyor. Sekmeyi kapatırsan ilerleme gider.'}</p><div class="row">${app.at==='pause'?'':'<button class="btn k tr">Tanıtım turu</button>'}<button class="btn k wp">Her şeyi sil</button></div></div></div></div></div>`,
   {'.sx':()=>{A.next();n.querySelector('.sn').textContent=A.now()},'.bk':()=>{cancelAnimationFrame(testT);back()},'.tr':()=>{cancelAnimationFrame(testT);tour()},'.wp':async()=>{if(await ask('Baştan başla','Arabalar, para ve yarışlar silinecek.','Sil','Vazgeç')){wipe();menu()}},'[data-v]':async b=>{const k=b.parentNode.dataset.k,v={true:true,false:false}[b.dataset.v]??b.dataset.v;b.parentNode.querySelectorAll('button').forEach(q=>q.classList.toggle('on',q===b));if(k==='mus'){S.mus=v;save();A.kind();n.querySelector('.sn').textContent=A.now()}else if(k==='q'){S.q=v;scale=1;save();res()}else if(k==='look'){S.look=+v;save()}else if(k==='aid'){opt.aid=+v;if(app.game?.me)app.game.me.aid=+v;saveOpt()}else{opt[k]=v;saveOpt();if(k==='mode'){if(app.mode&&'m0' in app.mode)app.mode.m0=v;n.querySelector('.gyc').classList.toggle('no',v!=='gyro');if(v==='gyro'&&!gyro.live){await askMotion();if(opt.mode!=='gyro')b.parentNode.querySelectorAll('button').forEach(q=>q.classList.toggle('on',q.dataset.v===opt.mode));n.querySelector('.gyc').classList.toggle('no',opt.mode!=='gyro')}}}}});
  n.querySelectorAll('[data-r]').forEach(q=>q.addEventListener('input',()=>{const v=+q.value,k=q.dataset.r;if(k==='sens'){opt.sens=v;n.querySelector('.pc').textContent='%'+v}else if(k==='sl'){opt.sl=v;n.querySelector('.pk').textContent='%'+v}else if(k==='horizon')opt.horizon=v;else if(k==='k')S.k=v;else if(k==='mini')opt.mini=S.mini=v;else{S.vol[k]=v;A.volume()}saveOpt();save()}));
  const cv=n.querySelector('.dial'),x=cv.getContext('2d'),gs=n.querySelector('.gs');const draw=()=>{testT=requestAnimationFrame(draw);x.clearRect(0,0,260,260);const a=gyro.live?(gyro.angle)*Math.PI/180:0;x.save();x.translate(130,130);x.strokeStyle='rgba(255,255,255,.13)';x.lineWidth=20;x.beginPath();x.arc(0,0,108,0,7);x.stroke();const r=FULL/opt.sens*100*Math.PI/180;x.strokeStyle='#e2552b';x.beginPath();x.arc(0,0,108,-Math.PI/2-r,-Math.PI/2+r);x.stroke();x.rotate(-a*-1);x.strokeStyle='#f3f0e9';x.lineWidth=13;x.beginPath();x.arc(0,0,74,0,7);x.moveTo(-74,0);x.lineTo(74,0);x.moveTo(0,0);x.lineTo(0,74);x.stroke();x.fillStyle='#f3f0e9';x.beginPath();x.arc(0,0,20,0,7);x.fill();x.beginPath();x.arc(0,-108,13,0,7);x.fill();x.restore();gs.textContent=gyro.live?gyro.gone?'Sensörden veri gelmiyor.':`Eğim ${(Math.round(gyro.angle*10)/10||0).toLocaleString('tr-TR',{minimumFractionDigits:1})}°   ${gyro._good?'Jiroskop':'Eğim sensörü'}${gyro.hz>5?`, saniyede ${Math.round(gyro.hz)} veri`:''}`:'Telefonun soruyu sorunca İzin Ver’e bas.'};draw();n.querySelector('.gyc').classList.toggle('no',opt.mode!=='gyro');
  if(app.at==='pause'){n.style.zIndex=5;ui.append(clk(n))}else show(clk(n));return n;
}
export function pause(){
  if(app.at!=='drive')return;app.at='pause';app.game.paused=true;A.setDuck(.45);A.engine(null);const o=app.o;
  const race=o.kind!=='roam',tr=o.kind==='tour',n=el(`<div class="sheet pad pz2 pause"><nav><button class="dv">Devam</button>${tr?'<button class="at">Turu atla</button>':race?'<button class="ts">Baştan başla</button>':'<button class="yl">Yola dön</button>'}<button class="ay">Ayarlar</button><button class="mn">Çık</button></nav></div>`,
   {'.dv':resume,'.at':()=>{ui.querySelector('.pz2')?.remove();A.setDuck(1);app.game.paused=false;S.tur=1;save(true);menu()},'.ts':()=>{ui.querySelector('.pz2')?.remove();again()},'.yl':()=>{app.game.respawn(app.game.me);resume()},'.ay':()=>{const p=ui.querySelector('.pz2');p.style.display='none';const s=settings(()=>{s.remove();p.style.display=''})},'.mn':()=>{A.setDuck(1);if(race){leave();app.at='garage';tr?(S.tur=1,save(true),menu()):o.kind==='chal'?chals(o.o.k):play(o.o.id)}else menu()}});n.style.background='rgba(16,18,22,.74)';ui.append(clk(n));
}
/* new dials, same goal, pins and target */
function newHud(){const g=app.game,h=app.hud;app.hud=new Hud(g,{pause});app.mode.dress?.();if(h){app.hud.pins=h.pins;if(h.tg)app.hud.target(h.tg);if(h._g)app.hud.goal(h._g)}if(app.mode.lit!==undefined&&!g.started)app.mode.begin()}
function resume(){if(app.at!=='pause')return;ui.querySelector('.pz2')?.remove();A.setDuck(1);app.game.paused=false;gyro.level();app.at='drive';newHud()}
/* ---------- tilting permission ---------- */
/* two questions stand in the way: the page around the game asks first (and then reloads), iOS asks second */
let perm=null,pst=null;const inApp=!!window.claude?.use,site=!!window.DM0SITE;
const permP=inApp?window.claude.use('permissions').then(async p=>{perm=p;try{pst=p?await p.state('motion'):null}catch{pst=null}}).catch(()=>{}):Promise.resolve();
const coarse=()=>matchMedia('(pointer:coarse)').matches;
async function askMotion(panel=true){
  if(gyro.live)return 'on';let r;
  if(!inApp||pst==='granted')r=await gyro.start();   // nothing awaited before this: the tap still counts
  else{
    if(!perm)await Promise.race([permP,wait(1500)]);
    if(perm&&pst!=='granted'&&pst!=='unavailable'){try{await perm.request(['motion'])}catch{}try{pst=await perm.state('motion')}catch{}}
    r=pst==='unavailable'||!perm?'app':pst==='granted'?await gyro.start():'page';
  }
  if(r!=='on'&&panel&&coarse())r=await tiltPanel(r);return r;
}
/* one clear screen that says what to do */
const TILT={
  tap:['Jiroskopu aç','Düğmeye bas, çıkan soruda İzin Ver’i seç.','Jiroskopu aç'],
  page:['Jiroskopu aç','Hareket sensörü sorusuna izin ver. Sayfa bir kez yenilenir, sonra Başla’ya tekrar bas.','İzin ver'],
  denied:['Jiroskop kapalı kaldı','Safari’yi tamamen kapat, oyunu yeniden aç ve Başla’ya bas. Soru çıkınca İzin Ver’i seç. İstersen kaydırarak oyna, sonra ayarlardan açarsın.','Tekrar dene'],
  none:['Jiroskop cevap vermiyor','Bu cihazdan veri gelmedi. Oyunu Safari’de açıp tekrar dene.','Tekrar dene'],
  app:['Safari’de aç','Bu uygulama jiroskopu oyuna vermiyor. Aynı linki Safari’de aç, Başla’ya basınca izin sorusu çıkar.','Tekrar dene']};
function tiltPanel(r){return new Promise(done=>{
  const n=el(`<div class="sheet solid pad tilt" style="justify-content:center;z-index:30"><div class="card" style="max-width:calc(var(--u)*104);gap:calc(var(--u)*3)"><h3></h3><p></p><div class="row"><button class="btn y"></button><button class="btn k n">Kaydırarak oyna</button></div></div></div>`),set=k=>{r=k;const t=TILT[k]||TILT.none;n.querySelector('h3').textContent=t[0];n.querySelector('p').textContent=t[1];n.querySelector('.y').textContent=t[2]};set(r);
  n.querySelector('.y').onclick=async e=>{const b=e.currentTarget;b.disabled=true;const q=await askMotion(false);b.disabled=false;if(q==='on'){n.remove();toast('Jiroskop açıldı');done('on')}else set(q)};
  n.querySelector('.n').onclick=()=>{opt.mode='keys';saveOpt();n.remove();done(r)};stage.append(n);
})}
/* ---------- clock ---------- */
let last=0,odd=0;
function tick(t){
  requestAnimationFrame(tick);const raw=Math.min(.1,(t-last)/1000);last=t;if(!raw)return;adapt(raw);const dt=Math.min(raw,.05);env.shNow=true;gyro.frame+=(raw*1000-gyro.frame)*.1;
  if(app.at==='garage'||app.at==='menu'){if(gyro.live)gyro.read(dt);garage.update(dt);R.shadowMap.needsUpdate=true;lens.render(garage.scene,garage.cam);return}
  const g=app.game;if(!g||app.at==='load')return;if(ms>19&&(odd^=1))env.shNow=false;R.shadowMap.needsUpdate=env.shNow;
  const d=readDrive(dt);g.camMode=S.look;
  if(app.at==='pause'){g.paused=true;lens.render(g.scene,g.cam);return}
  g.update(dt,d);app.mode?.flow.paint(lens.g,app.mood);if(app.at==='drive'){if(app.hud&&app.hud.keys!==Hud.keys())newHud();app.hud?.update();if(!g.paused){A.engine(g.me,g);A.flow(app.mode.flow.v);}}
  lens.g.fade.value=Math.max(0,lens.g.fade.value-dt*3.2);lens.render(g.scene,g.cam);
}
/* fewer pixels when the device gets hot, more when it copes */
function adapt(d){ms+=(d*1000-ms)*.06;if(app.at!=='drive'){okT=-1.2;ms=16;return}if(S.q==='yuksek'){okT=0;return}okT+=d;if(okT<.9)return;if(ms>21&&scale<=.8&&lens.aoOn){lens.aoOn=false;okT=0}else if(ms>21&&scale>.5){scale=Math.max(.5,scale-(ms>30?.25:.1));okT=0;res();keepScale()}else if(ms<17.4&&scale<1&&okT>9){scale=Math.min(1,scale+.1);okT=0;res();keepScale()}}
const keepScale=()=>{try{localStorage.setItem('dm0.px',scale.toFixed(2))}catch{}};
/* ---------- start ---------- */
async function boot(){
  const {aimSun}=await import('./gfx.js');opt.mini=S.mini;
  R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;
  lens=new Lens(R);env=app.env={renderer:R,lens,cam:new T.PerspectiveCamera(44,1.7,.3,1500),shHalf:52,shSize:2048,shNow:true,aim:(s,x,y,z)=>aimSun(s,x,y,z,52,2048)};garage=app.garage=new Garage(env);size();addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));screen.orientation?.addEventListener?.('change',()=>setTimeout(size,60));
  const bar=$('.load span');let k=0;const st=(v)=>bar.style.width=v+'%';st(12);await garage.init();st(40);await loadModel('wheels');st(60);await loadModel(S.car);st(80);await garage.show(S.car,mine().cfg);garage.update(.02);garage.pos.copy(garage.pos);for(let i=0;i<60;i++)garage.update(.03);R.shadowMap.needsUpdate=true;lens.render(garage.scene,garage.cam);st(100);
  const acc=account(()=>{if(app.at==='garage'&&ui.children.length)menu()});await Promise.race([Promise.all([permP,acc]),wait(3500)]);garage.show(S.car,mine().cfg);
  if(fresh&&S.tur){opt.mode='keys';saveOpt()}
  const b=$('#boot');$('#bootmsg').textContent=opt.mode==='gyro'?'Cihazı yan tut, direksiyon gibi eğ.':'Cihazı yan tut.';b.classList.add('ready');const s=document.createElement('button');s.textContent='Başla';s.className='btn';b.append(s);last=performance.now();requestAnimationFrame(tick);app.at='garage';
  s.onclick=async()=>{s.disabled=true;const q=opt.mode==='gyro'?askMotion():'keys';A.startAudio();await q;b.classList.add('out');setTimeout(()=>b.remove(),600);if(S.tur||window.__noTur)menu();else tour()};
  // the rest arrives while the player looks around
  gyro.onSide=()=>{if(gyro.turned)size()};
  gyro.onShake=()=>{const g=app.game;if(opt.mode!=='gyro'||app.at!=='drive'||!g)return;const i=g.slots.indexOf('sok');g.use(i>=0?i:0)};
  drive.fire=c=>{if(app.at==='drive'){if(c==='KeyQ'||c==='Digit1')app.game.use(0);if(c==='KeyR'&&app.mode?.grid)again();if(c==='KeyC'){S.look=(S.look+1)%3;save()}if(c==='Enter')ui.querySelector('.act')?.click();if(c==='Escape'||c==='KeyP')pause()}else if(app.at==='pause'&&(c==='Escape'||c==='KeyP'))resume()};
  let drag=null;canvas.addEventListener('pointerdown',e=>drag=[e.clientX,e.clientY]);addEventListener('pointermove',e=>{if(!drag||app.at!=='garage')return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(gyro.turned)[dx,dy]=gyro.side<0?[-dy,dx]:[dy,-dx];drag=[e.clientX,e.clientY];garage.drag(dx,dy)});addEventListener('pointerup',()=>drag=null);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&app.at==='drive')pause()});document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>e.preventDefault());
  window.__ready=1;
}
boot().catch(e=>{console.error(e);$('#bootmsg').textContent='Oyun açılamadı: '+(e.message||e)});
window.claude?.hot?.snapshot?.(()=>({}));
