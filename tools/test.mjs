// Plays the whole game without a hand on the wheel and reports everything that goes wrong.
//   npm i playwright && node tools/test.mjs            all parts, three browsers side by side
//   node tools/test.mjs bolum 0,5,26                   one part, here with chosen levels
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT))return r.writeHead(403).end();if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,b)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}).end(b)})});
await new Promise(r=>srv.listen(0,r));const URL_=`http://localhost:${srv.address().port}/`;
let bad=0;const say=(ok,t)=>{if(!ok)bad++;console.log((ok?'tamam ':'HATA  ')+t)};

/* a page with the game loaded, its loop stopped: time only goes on when a test says so */
async function game(b,{q=0,save,size=[640,340],touch}={}){
  const c=await b.newContext({viewport:{width:size[0],height:size[1]},hasTouch:!!touch,isMobile:!!touch}),p=await c.newPage();p.er=new Set();p.on('pageerror',e=>p.er.add(e.stack.slice(0,300)));p.on('console',m=>{if(m.type()==='error')p.er.add(m.text().slice(0,300))});
  if(save!==undefined)await p.addInitScript(s=>{if(!sessionStorage.t){sessionStorage.t=1;localStorage.setItem('breaksmash.v1',s)}},typeof save==='string'?save:JSON.stringify(save));
  await p.goto(URL_+`?q=${q}${touch?'&touch':''}`);await p.waitForFunction(()=>window.__g&&document.querySelector('#boot').classList.contains('off'),{timeout:60000});await p.addStyleTag({content:'#fade{transition:none!important}'});
  await p.evaluate(()=>{const g=__g;g.manual=true;HTMLElement.prototype.requestFullscreen=undefined;
    /* a driver that keeps to its lane, uses nitro now and then and comes free by itself */
    window.drive=(sec,o={})=>{const W=g.W,out=[];let t=0;while(t<sec&&!g.dead&&g.state!=='done'){t+=1/60;const L=g.x-g.W.cx(g.z),lane=o.lane??-2.4,e=(L-lane)*.13+(g.yaw-Math.atan(g.W.slope(g.z+6)))*1.9;g.inp.g=1;g.inp.b=0;g.inp.n=o.n&&t%6<1.5?1:0;g.inp.h=0;g.inp.s=Math.max(-1,Math.min(1,e));g.update(1/60);
      const gr=g.W.h(g.x,g.z);if(![g.x,g.y,g.z,g.vx,g.vy,g.vz,g.yaw].every(isFinite)){out.push('sayı bozuldu');break}if(g.y<gr-1.2)out.push(`yerin altında ${(gr-g.y).toFixed(1)} m, z ${g.z|0}`);if(g.y>gr+22)out.push(`çok yüksekte ${(g.y-gr).toFixed(0)} m`);
      if(!g.free||g.free<=0)for(const i of W.items)if(!i.gone&&i.solid>.5&&Math.abs(i.z-g.z)<2){const d=Math.hypot(i.x-g.x,i.z-g.z);if(d<i.solid*.45&&g.y<i.y+1)out.push('içinden geçti: '+(i.of||i.t))}if(out.length>3)break}
      return {t:+t.toFixed(1),z:g.z|0,out:[...new Set(out)],dead:g.dead,state:g.state,kind:g.W.kind}}});return p}
const errors=(p,n)=>{for(const e of p.er)say(false,n+': '+e);p.er.clear()};

const PART={
  /* every road: starts, drives, draws */
  async bolum(b,arg){const p=await game(b),n=await p.evaluate(()=>__L.LEVELS.length),l=arg?arg.split(',').map(Number):[...Array(n).keys()];
    for(const i of l){const r=await p.evaluate(async i=>{await __play({...__L.LEVELS[i],idx:i});__g.cnt=.01;const r=drive(9,{n:1});__g.render();return {...r,n:__L.LEVELS[i].n}},i);say(!r.out.length&&r.z>40,`bölüm ${i} ${r.n}: ${r.z} m${r.dead?', araba bitti':''} ${r.out.join('; ')}`);errors(p,'bölüm '+i)}},
  /* every challenge */
  async yaris(b){const p=await game(b),n=await p.evaluate(()=>__L.CHAL.length);for(let i=0;i<n;i++){const r=await p.evaluate(async i=>{await __play({...__L.CHAL[i],isCh:1});__g.cnt=.01;const r=drive(7,{lane:2.4});__g.render();return {...r,n:__L.CHAL[i].n}},i);say(!r.out.length&&r.z>25,`yarış ${r.n}: ${r.z} m ${r.out.join('; ')}`);errors(p,'yarış '+i)}},
  /* the open road: through three tunnels, a whole day, rain */
  async serbest(b){const p=await game(b);const a=await p.evaluate(async()=>{const D=await import('./js/data.js');await __play({...D.RIDE,kind:'toprak',seed:3});__g.cnt=.01;return __g.W.kind});const seen=[a];
    for(let k=0;k<3;k++){const r=await p.evaluate(async()=>{const g=__g,W=g.W;g.car.eng=100;let c=W.tz[W.tz.length-1];const jump=z=>{for(const t of g.T)g.kill(t);g.T=[];g.z=z;g.x=W.cx(z)-2;W.stream(z,true);g.y=W.h(g.x,z)+.05;g.yaw=g.camYaw=Math.atan(W.slope(z));g.vx=Math.sin(g.yaw)*24;g.vz=Math.cos(g.yaw)*24;g.next=z+900;g.nextP=z+900;g.ride=null};jump(c-600);drive(.1);for(let i=0;i<80&&!g.set2;i++)await new Promise(r=>setTimeout(r,100));jump(c-130);const r=drive(12);g.render();return {...r,c}});seen.push(r.kind);say(!r.out.length&&r.z>r.c&&seen[k]!==seen[k+1],`tünel ${k+1}: ${seen[k]} → ${r.kind}, ${r.z} m ${r.out.join('; ')}`);errors(p,'tünel')}
    const d=await p.evaluate(async()=>{const g=__g,D=g.day,n=[];D.next=0;for(let i=0;i<300;i++){g.W.tick(1.5,g.z);const S=g.W.S;if(![S.k,S.e,S.f,S.c,S.exp,S.n,S.r,S.w].every(isFinite))return 'bozuk';n.push(S.n)}g.render();return Math.max(...n)>.95&&Math.min(...n)<.05?'':'gece gelmedi'});say(!d,'bir tam gün '+d);errors(p,'gün')},
  /* the worm: over the road, never into the car; and swallowed when too slow */
  async solucan(b){const p=await game(b);const r=await p.evaluate(async()=>{await __play({...__L.LEVELS[25],idx:25});const g=__g;g.cnt=.01;drive(3);g.nextW=0;let low=99,n=0;for(let i=0;i<420;i++){drive(1/60);if(g.worm.on&&g.worm.s>0){n++;for(const f of g.worm.fr){if(Math.abs(f[0]-g.W.cx(f[2]))<g.W.half)low=Math.min(low,f[1]-g.W.base(f[2]))}}}return {low,n}});say(r.n>60&&r.low>4.4,`solucan yolun ${r.low.toFixed(1)} m üstünden geçiyor`);
    const e=await p.evaluate(async()=>{await __play({...__L.CHAL.find(c=>c.t==='solucan'),isCh:1});const g=__g;g.cnt=.01;drive(3);let t=0;while(!g.eaten&&t<40){t+=1/60;g.inp.g=0;g.inp.b=0;g.update(1/60)}for(let i=0;i<420&&g.state!=='done';i++)g.update(1/60);return [g.eaten,g.gone,g.state]});say(e.join()==='true,true,done','yavaş kalanı yutuyor '+e);errors(p,'solucan')},
  /* drift: starts with the handbrake, can be held, pays */
  async drift(b){const p=await game(b);for(const k of ['otoban','toprak','kar','col']){const r=await p.evaluate(async k=>{const g=__g;await __play({n:'x',kind:k,s:'gun',goal:9e9,den:0,idx:0,id:'x',seed:5});g.cnt=.01;g.next=g.nextP=g.nextW=1e9;const clear=()=>{for(const i of g.W.items)if(i.solid||i.ramp||i.brk)i.gone=true};for(let i=0;i<9;i++){clear();drive(1)}let top=0;for(let i=0;i<150;i++){clear();g.inp.g=1;g.inp.h=i<30?1:0;g.inp.s=i<80?.9:0;g.update(1/60);if(i<80)top=Math.max(top,Math.abs(Math.atan2(g.vx*Math.cos(g.yaw)-g.vz*Math.sin(g.yaw),g.vx*Math.sin(g.yaw)+g.vz*Math.cos(g.yaw))))}for(let i=0;i<90;i++){clear();g.inp.s=0;g.update(1/60)}return {top:top*57.3,sum:g.dsum,on:g.dft}},k);say(r.top>18&&r.top<75&&!r.on,`drift ${k}: açı ${r.top.toFixed(0)}°, puan ${r.sum}`)}errors(p,'drift')},
  /* old saves, broken saves, paint, all pages of the menu on several screens */
  async menu(b){const old={m:4200,cur:'boga',own:{halk:{e:2,a:1,t:0,n:0},boga:{e:0,a:0,t:0,n:0}},best:{toprak0:900,toprak1:1200},ch:{h60:1},km:5000,smash:90,set:{q:0,snd:1,fx:{}}};
    let p=await game(b,{save:old});let r=await p.evaluate(async()=>{const D=await import('./js/data.js');return [D.save.m,D.save.cur,D.open(1),D.open(2),__g.cid]});say(r.join()==='4200,boga,true,true,boga','eski kayıt açılıyor '+r);
    await p.evaluate(()=>{for(const q of ['[data-go=garage]','[data-go=paint]','[data-pc="#1f6fd6"]','[data-ps="2"]'])document.querySelector(q).click()});r=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('breaksmash.v1')).own.boga.look;return [L.c,L.s,'#'+__g.car.u.uPaint.value.getHexString()]});say(r.join()==='#1f6fd6,2,#1f6fd6','boya kalıcı '+r);errors(p,'kayıt');await p.context().close();
    p=await game(b,{save:'{bozuk'});say(await p.evaluate(()=>__g.cid==='halk'),'bozuk kayıtla açılıyor');errors(p,'bozuk kayıt')},
  /* nothing is cut off on any screen */
  async ekran(b,arg){let p;const all=[[568,320],[667,375],[844,390],[360,640],[390,844],[768,1024],[1366,768]];for(const size of arg?arg.split(',').map(i=>all[i]):all){p=await game(b,{size,touch:size[0]<1100});const o=[];for(const g of ['home','levels','chal','garage','paint','gfx']){const x=await p.evaluate(g=>{if(g==='paint'){document.querySelector('[data-go=garage]').click();document.querySelector('[data-go=paint]').click()}else if(g!=='home')document.querySelector(`[data-go=${g}]`).click();const S=document.querySelector('.slab'),w=innerWidth,h=innerHeight;S.style.animation='none';const l=[...S.querySelectorAll('button,h2,.note')].filter(e=>!e.closest('.cars')&&e.getBoundingClientRect().width).filter(e=>{const r=e.getBoundingClientRect();return r.right>w+1||r.left<-1||(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX!=='visible')||(S.scrollHeight<=S.clientHeight+1&&r.bottom>h+1)}).map(e=>e.textContent.slice(0,18));if(g==='home'&&S.scrollHeight>S.clientHeight+1)l.push('ana menü sığmıyor');while(document.querySelector('.back'))document.querySelector('.back').click();return l},g);if(x.length)o.push(g+': '+x.join(', '))}say(!o.length,`ekran ${size.join('x')} ${o.join(' | ')}`);errors(p,'ekran '+size);await p.context().close()}}
};
const [,,only,arg]=process.argv,jobs=only?[[only,arg]]:[['bolum','0,1,2,3,4,5,6,7,8,9'],['bolum','10,11,12,13,14,15,16,17,18,19'],['bolum','20,21,22,23,24,25,26,27,28,29'],['yaris'],['serbest'],['menu'],['ekran','0,1,2,3'],['ekran','4,5,6'],['drift'],['solucan']];
if(only&&!PART[only]){console.log('Parçalar: '+Object.keys(PART).join(', '));process.exit(2)}
const t0=Date.now();await Promise.all([0,1,2].map(async()=>{while(jobs.length){const [k,a]=jobs.shift(),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});try{await PART[k](b,a)}catch(e){say(false,k+' yarıda kaldı: '+e.message.slice(0,300))}finally{await b.close()}}}));
srv.close();console.log(bad?`${bad} hata`:'Hepsi tamam',`(${((Date.now()-t0)/1000).toFixed(0)} sn)`);process.exit(bad?1:0);
