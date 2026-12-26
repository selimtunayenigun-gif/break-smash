// Levels, challenges, prices, saved game
export const CHAP=[
  {k:'toprak',n:'Toprak',lv:[{n:'Köy Yolu',s:'gun',goal:2500,den:1},{n:'Altın Saat',s:'altin',goal:3000,den:1.15},{n:'Fırtına Öncesi',s:'kapali',goal:3600,den:1.3},{n:'Yayla Göçü',s:'safak',goal:4200,den:1.4},{n:'Hasat Sonu',s:'altin',goal:5000,den:1.55}]},
  {k:'su',n:'Su',lv:[{n:'Taşan Dere',s:'kapali',goal:2800,den:1.05},{n:'Sel Yolu',s:'firtina',goal:3300,den:1.2},{n:'Gece Seli',s:'gece',goal:3900,den:1.3},{n:'Baraj Altı',s:'safak',goal:4500,den:1.4},{n:'Tufan',s:'firtina',goal:5300,den:1.55}]},
  {k:'camur',n:'Çamur',lv:[{n:'Tarla Arası',s:'kapali',goal:2800,den:1.1},{n:'Bataklık Sisi',s:'sis',goal:3400,den:1.2},{n:'Heyelan',s:'firtina',goal:4000,den:1.35},{n:'Orman Yolu',s:'altin',goal:4700,den:1.45},{n:'Dipsiz Balçık',s:'sis',goal:5500,den:1.6}]},
  {k:'kar',n:'Kar',lv:[{n:'Kar Lastiği',s:'ayaz',goal:3000,den:1.1},{n:'Dağ Geçidi',s:'karli',goal:3700,den:1.25},{n:'Tipi',s:'tipi',goal:4400,den:1.35},{n:'Buzlu Gece',s:'kargece',goal:5200,den:1.45},{n:'Zirve Yolu',s:'ayaz',goal:6200,den:1.6}]},
  {k:'otoban',n:'Otoban',lv:[{n:'Sabah Trafiği',s:'gun',goal:4000,den:1.25},{n:'Yağmurlu Akşam',s:'aksam',goal:5000,den:1.4},{n:'Gece Ekspresi',s:'gece',goal:6000,den:1.55},{n:'Tatil Dönüşü',s:'altin',goal:7200,den:1.7},{n:'Son Çıkış',s:'firtina',goal:9000,den:1.9}]},
  {k:'col',n:'Çöl',lv:[{n:'Kum Denizi',s:'colgun',goal:3000,den:1.05},{n:'Ufuk Çizgisi',s:'colaltin',goal:3800,den:1.2},{n:'Kum Fırtınası',s:'kumfirtina',goal:4500,den:1.3},{n:'Kızıl Akşam',s:'colaksam',goal:5400,den:1.45},{n:'Yıldızların Altı',s:'colgece',goal:6500,den:1.6}]}
];
export const LEVELS=CHAP.flatMap((c,i)=>c.lv.map((l,j)=>({...l,kind:c.k,chap:i,j,id:c.k+j})));
export const CHAL=[
  {id:'can',t:'canavar',car:'monster',jam:1,n:'Trafik Canavarı',d:'Yol kilit, altında monster truck. Bir dakikada 160 arabayı ezip geç.',kind:'otoban',s:'gun',time:60,need:160,den:1,prize:[7500]},
  {id:'y1',t:'yaris',n:'Toprak Derbisi',d:'4 rakip, 3500 metre. Geç ya da ez.',kind:'toprak',s:'altin',goal:3500,riv:4,den:.6,prize:[4000,2000,1000]},
  {id:'y2',t:'yaris',n:'Çamur Kupası',d:'5 rakip, 3800 metre, sıfır tutuş.',kind:'camur',s:'kapali',goal:3800,riv:5,den:.6,prize:[6000,3000,1500]},
  {id:'y3',t:'yaris',n:'Gece Otobanı',d:'5 rakip, 5500 metre, ıslak asfalt.',kind:'otoban',s:'gece',goal:5500,riv:5,den:.8,prize:[9000,4500,2000]},
  {id:'h60',t:'hurda',n:'60 Saniye Hurdalık',d:'Bir dakikada 15 araç parçala.',kind:'otoban',s:'gun',time:60,need:15,den:3,prize:[5000]},
  {id:'zk',t:'zaman',n:'Selden Kaç',d:'Süre bitmeden kapıya yetiş. Her kapı süre verir.',kind:'su',s:'firtina',time:24,step:350,gates:9,den:.9,prize:[6000]},
  {id:'tir',t:'tir',n:'Tır Avı',d:'Kaçan tırı 100 saniyede hurdaya çevir.',kind:'otoban',s:'aksam',time:100,den:.7,prize:[8000]},
  {id:'cam',t:'cam',n:'Cam Kemik',d:'Zırhın yok. Trafikte 1500 metre dayan.',kind:'otoban',s:'altin',goal:1500,den:2,prize:[7000]},
  {id:'y4',t:'yaris',n:'Kar Rallisi',d:'5 rakip, 4200 metre, yol buz.',kind:'kar',s:'ayaz',goal:4200,riv:5,den:.6,prize:[8000,4000,2000]},
  {id:'pol',t:'kacis',n:'Polis Kaçağı',d:'Peşinde polis var, durmadan çarpıyor. 2 dakika dayan.',kind:'otoban',s:'aksam',time:120,den:1,prize:[9000]},
  {id:'tirci',t:'hurda',car:'kamyon',n:'Tırcı',d:'Kamyonu sana verdik. 75 saniyede 30 araç ez.',kind:'otoban',s:'safak',time:75,need:30,den:3.4,prize:[8000]},
  {id:'oto',t:'zaman',car:'otobus',n:'Son Otobüs',d:'Otobüsle karda yetiş. Her kapı süre verir.',kind:'kar',s:'karli',time:30,step:400,gates:9,den:.8,prize:[8000]},
  {id:'mar',t:'maraton',n:'10 Kilometre',d:'Tek arabayla on kilometre. Tamir kutularını kaçırma.',kind:'otoban',s:'altin',goal:10000,den:1.3,prize:[25000]},
  {id:'dri',t:'drift',n:'Drift Ustası',d:'100 saniyede 5000 drift puanı topla. El freni ve direksiyonla kay, sonra direksiyonla açıyı tut.',kind:'otoban',s:'altin',time:100,need:5000,den:.35,prize:[9000]},
  {id:'sol',t:'solucan',n:'Solucandan Kaç',d:'Arkanda dev bir solucan var. 3 kilometre boyunca yakalanma.',kind:'col',s:'colaltin',goal:3000,den:.55,prize:[10000]}
];
/* paint shop: free, the look is kept with the car */
/* the open road: no goal, the day goes by, every tunnel leads to another ground */
export const RIDE={id:'serbest',t:'serbest',free:1,n:'Serbest Sürüş',s:'gun',den:.9};
export const PAINTS={'#b3121a':'Kırmızı','#e8590c':'Turuncu','#f2b705':'Sarı','#6aa51e':'Yeşil','#0f6b45':'Koyu yeşil','#12a5a0':'Turkuaz','#1f6fd6':'Mavi','#14234a':'Lacivert','#6b2fb0':'Mor','#e0569a':'Pembe','#6b4a2f':'Kahverengi','#0e0f11':'Siyah','#7d858c':'Gümüş','#f1efe8':'Beyaz'};
export const UP={e:{n:'Motor',d:'Hız ve çekiş'},a:{n:'Zırh',d:'Geç parçalanır'},t:{n:'Lastik',d:'Yol tutuş'},n:{n:'Nitro',d:'Uzun basar'}};
export const upCost=(car,l)=>Math.round((700+car.price*.07)*(l+1)*(1+l*.35)/50)*50;
const K='breaksmash.v1',D={m:0,cur:'halk',own:{halk:{e:0,a:0,t:0,n:0}},best:{},ch:{},km:0,smash:0,set:{q:-1,snd:1,fx:{}}};
export const save=JSON.parse(JSON.stringify(D));try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s)Object.assign(save,s,{set:{...D.set,...s.set}})}catch{}
export const store=()=>{try{localStorage.setItem(K,JSON.stringify(save))}catch{}};
/* roads got longer: whoever had reached a goal before keeps the stars and the open levels */
const OLD={toprak:[700,1100,1500],su:[800,1200,1600],camur:[800,1200,1700],otoban:[1200,1800,2400]};
if(!save.v2){save.v2=1;save.st={};save.un={};const l=['toprak','su','camur','otoban'].flatMap(k=>OLD[k].map((g,j)=>[k+j,g]));l.forEach(([id,g],i)=>{const b=save.best[id]||0;if(i===0||(save.best[l[i-1][0]]||0)>=l[i-1][1])save.un[id]=1;if(b>=g){save.un[id]=1;save.st[id]=b>=g*2?3:b>=g*1.5?2:1}});store()}
export const stars=l=>{const b=save.best[l.id]||0;return Math.max(save.st?.[l.id]||0,b>=l.goal*1.5?3:b>=l.goal*1.25?2:b>=l.goal?1:0)};
/* the next level opens with the goal, the next chapter after three levels */
/* the desert is open from the start */
export const open=i=>{const l=LEVELS[i];if(!l)return false;if(i===0||l.id==='col0'||save.un?.[l.id]||stars(l))return true;return l.j?stars(LEVELS[i-1])>0:CHAP[l.chap-1].lv.filter((_,j)=>stars(LEVELS[CHAP.slice(0,l.chap-1).reduce((s,c)=>s+c.lv.length,0)+j])).length>=3};
export const tl=n=>Math.round(n).toLocaleString('tr-TR')+' ₺';
