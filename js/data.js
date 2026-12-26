// Levels, challenges, prices, saved game
export const CHAP=[
  {k:'toprak',n:'Toprak',lv:[{n:'Köy Yolu',s:'gun',goal:700,den:1},{n:'Altın Saat',s:'altin',goal:1100,den:1.25},{n:'Fırtına Öncesi',s:'kapali',goal:1500,den:1.5}]},
  {k:'su',n:'Su',lv:[{n:'Taşan Dere',s:'kapali',goal:800,den:1.05},{n:'Sel Yolu',s:'firtina',goal:1200,den:1.3},{n:'Gece Seli',s:'gece',goal:1600,den:1.5}]},
  {k:'camur',n:'Çamur',lv:[{n:'Tarla Arası',s:'kapali',goal:800,den:1.1},{n:'Bataklık Sisi',s:'sis',goal:1200,den:1.35},{n:'Heyelan',s:'firtina',goal:1700,den:1.6}]},
  {k:'otoban',n:'Otoban',lv:[{n:'Sabah Trafiği',s:'gun',goal:1200,den:1.3},{n:'Yağmurlu Akşam',s:'aksam',goal:1800,den:1.6},{n:'Gece Ekspresi',s:'gece',goal:2400,den:1.9}]}
];
export const LEVELS=CHAP.flatMap((c,i)=>c.lv.map((l,j)=>({...l,kind:c.k,chap:i,j,id:c.k+j})));
export const CHAL=[
  {id:'can',t:'canavar',car:'monster',jam:1,n:'Trafik Canavarı',d:'Yol kilit, altında monster truck. Bir dakikada 80 arabayı ezip geç.',kind:'otoban',s:'gun',time:60,need:80,den:1,prize:[7500]},
  {id:'y1',t:'yaris',n:'Toprak Derbisi',d:'4 rakip, 1500 metre. Geç ya da ez.',kind:'toprak',s:'altin',goal:1500,riv:4,den:.6,prize:[4000,2000,1000]},
  {id:'y2',t:'yaris',n:'Çamur Kupası',d:'5 rakip, 1600 metre, sıfır tutuş.',kind:'camur',s:'kapali',goal:1600,riv:5,den:.6,prize:[6000,3000,1500]},
  {id:'y3',t:'yaris',n:'Gece Otobanı',d:'5 rakip, 2500 metre, ıslak asfalt.',kind:'otoban',s:'gece',goal:2500,riv:5,den:.8,prize:[9000,4500,2000]},
  {id:'h60',t:'hurda',n:'60 Saniye Hurdalık',d:'Bir dakikada 15 araç parçala.',kind:'otoban',s:'gun',time:60,need:15,den:3,prize:[5000]},
  {id:'zk',t:'zaman',n:'Selden Kaç',d:'Süre bitmeden kapıya yetiş. Her kapı süre verir.',kind:'su',s:'firtina',time:24,step:350,gates:5,den:.9,prize:[6000]},
  {id:'tir',t:'tir',n:'Tır Avı',d:'Kaçan tırı 100 saniyede hurdaya çevir.',kind:'otoban',s:'aksam',time:100,den:.7,prize:[8000]},
  {id:'cam',t:'cam',n:'Cam Kemik',d:'Zırhın yok. Trafikte 1000 metre dayan.',kind:'otoban',s:'altin',goal:1000,den:2,prize:[7000]}
];
export const UP={e:{n:'Motor',d:'Hız ve çekiş'},a:{n:'Zırh',d:'Geç parçalanır'},t:{n:'Lastik',d:'Yol tutuş'},n:{n:'Nitro',d:'Uzun basar'}};
export const upCost=(car,l)=>Math.round((700+car.price*.07)*(l+1)*(1+l*.35)/50)*50;
const K='breaksmash.v1',D={m:0,cur:'halk',own:{halk:{e:0,a:0,t:0,n:0}},best:{},ch:{},km:0,smash:0,set:{q:-1,snd:1,fx:{}}};
export const save=structuredClone(D);try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s)Object.assign(save,s,{set:{...D.set,...s.set}})}catch{}
export const store=()=>{try{localStorage.setItem(K,JSON.stringify(save))}catch{}};
export const open=i=>i===0||(save.best[LEVELS[i-1].id]||0)>=LEVELS[i-1].goal;
export const stars=l=>{const b=save.best[l.id]||0;return b>=l.goal*2?3:b>=l.goal*1.5?2:b>=l.goal?1:0};
export const tl=n=>Math.round(n).toLocaleString('tr-TR')+' ₺';
