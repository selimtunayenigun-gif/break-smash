// The ladder: nine races through Istanbul. The story is told by who stands next to you on the grid.
import {DEF} from './cars.js';
const riv=(who,id,name,cfg={},x={})=>({who,id,name,cfg:{...DEF(),...cfg},...x});
const PETE=(id,x={})=>riv('pete',id,'Pete',{paint:'#a8261c',p2:'#e9e5dc',liv:1,fin:1,fb:2,rb:2,sp:3,rim:4,rc:'#b08d4a',eng:2},{angry:true,lead:1.0,...x});
const KENJI=(x={})=>riv('kenji','kaze','Kenji',{paint:'#e4e4e0',p2:'#2b4f86',liv:3,sp:3,fd:1,rim:3,eng:2},{lead:1.01,...x});
const DIEGO=(x={})=>riv('diego','boga','Diego',{paint:'#1f4a40',p2:'#c99a2e',liv:1,hd:3,rim:4,cg:1},{lead:1.0,...x});
const SLOANE=(x={})=>riv('sloane','lodos','Sloane',{paint:'#6c7278',fin:1,rim:5,sp:1},{lead:1.01,...x});
const ELIF=(x={})=>riv('elif','akrep','Elif',{paint:'#1d6f70',p2:'#e9e5dc',liv:5,rim:9,tyr:2},{lead:1.0,...x});
/* everybody else: each with a car, colour and parts of their own */
const M=(id,name,paint,x={})=>riv(null,id,name,{paint,p2:'#e9e5dc',...x});
const MERT={liv:2,p2:'#e9e5dc',rim:2,sk:2},CAN={liv:1,p2:'#7d1f1a',rim:4,sp:2,fb:1},ZEYNEP={rim:1,fb:2,sk:2},LARA={liv:2,p2:'#17181b',rim:5,sk:1},HARU={liv:3,p2:'#c4281f',rim:3,sp:3,rc:'#d2a24a'},RUBY={liv:5,p2:'#c99a2e',rim:7,sp:1};
/* start: where the grid stands */
export const ROUTES={
  yaka:{n:'Avrupa yakası',start:[-100,62],legs:[['main',[-100,70],[-182,-142],1],['f',[-182,-142],[-262,92]],['main',[-262,92],[-100,70],1]]},
  yokus:{n:'Yokuş',start:[-100,62],legs:[['main',[-100,70],[-102,-50],1],['a',[-102,-50],[-252,3]],['h',[-252,3],[-208,35]],['main',[-208,35],[-100,70],1]]},
  karsi:{n:'Karşı yaka',start:[222,-10],legs:[['main',[226,-92],[204,120],1],['c',[204,120],[226,-92]]]},
  tam:{n:'İki yaka',start:[-100,62]}};
export const LADDER=[
 {n:'Sabah turu',r:'yaka',mood:'sabah',laps:2,need:3,pay:2500,who:'pete',hard:0.6,ease:2.3,bias:46,p:[41,11.6,1],t:'Pete bu sokakları avucunun içi gibi bildiğini söylüyor.',rivals:()=>[PETE('pico',{angry:false,lead:.99}),M('turna','Mert','#1d6f8a',MERT),M('halk','Can','#e0a02c',CAN),M('dolmus','Zeynep','#e8b31c',ZEYNEP)]},
 {n:'Yokuş yukarı',r:'yokus',mood:'aksam',laps:3,need:3,pay:3200,who:'kenji',hard:0.62,ease:2.2,bias:42,p:[41,11.6,1],t:'Kenji virajları düz geçmez. İzle, öğren, sonra geç.',rivals:()=>[KENJI({lead:.995}),M('halk','Haru','#2a2d33',HARU),M('roda','Deniz','#2f8d6b',{rim:6,liv:1}),M('dag','Kaan','#d2622a',{rf:2,cg:1,rim:8})]},
 {n:'Köprü',r:'tam',mood:'aksam',laps:2,need:3,pay:4500,who:'pete',hard:0.66,ease:2.1,bias:40,p:[42.4,12.4,1.03],t:'Köprünün ortası yok. Pete hızını kesecek, sen kesme.',rivals:()=>[PETE('kaze',{lead:1.0}),M('boga','Selin','#6d1f3a',{liv:1,rim:4,hd:1}),M('roda','Yuki','#ece8dc',{liv:5,p2:'#2f63ad',rim:3,rf:1}),M('turna','Mert','#1d6f8a',MERT),M('kasa','Ada','#2f63ad',{liv:1,rim:4,sp:1})]},
 {n:'Karşı yaka',r:'karsi',mood:'aksam',laps:4,need:3,pay:5500,who:'diego',hard:0.68,ease:2,bias:42,p:[43.9,13.2,1.06],t:'Diego’nun evi burası. Yer açmaz, yer kendin açarsın.',rivals:()=>[DIEGO(),M('kasa','Nico','#d2622a',{liv:1,p2:'#17181b',rim:0,hd:3}),M('volt','Lara','#7fb8c4',LARA),M('halk','Can','#e0a02c',CAN)]},
 {n:'Islak zemin',r:'yaka',mood:'yagmur',laps:2,need:3,pay:6500,who:'elif',hard:0.69,ease:2,bias:34,p:[45.5,14,1.06],t:'Yağmur dinmiyor, yarış da. Elif ıslakta herkesten hafiftir.',rivals:()=>[ELIF(),KENJI({lead:.985}),M('dag','Owen','#5f7f3a',{rf:2,cg:2,rim:8}),M('lodos','Ruby','#8c2346',RUBY)]},
 {n:'Gece hattı',r:'tam',mood:'gece',laps:2,need:2,pay:8500,who:'sloane',hard:0.73,ease:1.9,bias:36,p:[47.5,15,1.07],t:'Sloane hiç kaybetmedi. Henüz seninle yarışmadı.',rivals:()=>[SLOANE(),M('volt','Lara','#7fb8c4',LARA),M('dolmus','Zeynep','#e8b31c',{...ZEYNEP,liv:4,p2:'#17181b',neon:'#ffb02e',sp:3}),M('kaze','Haru','#3a3f8c',HARU)]},
 {n:'Bire bir',r:'yokus',mood:'gece',laps:3,need:1,pay:11000,who:'pete',hard:0.71,ease:1.9,bias:26,p:[49.5,16,1.1],t:'Sadece Pete ve sen. Bu sefer şaka yapmıyor.',rivals:()=>[PETE('falkon',{lead:1.01})]},
 {n:'Son hazırlık',r:'karsi',mood:'yagmur',laps:4,need:2,pay:14000,who:'elif',hard:0.77,ease:1.8,bias:30,p:[51.5,17,1.12],t:'Finalden önceki akşam. Elif bir şey saklıyor, Jane de.',rivals:()=>[ELIF({lead:1.0}),DIEGO({lead:.99}),SLOANE({lead:1.0}),KENJI({lead:.99})]},
 {n:'Final',r:'tam',mood:'sabah',laps:3,need:1,pay:30000,who:'jane',hard:0.8,ease:1.7,bias:20,p:[54,18.4,1.16],gift:'nebula',t:'Herkes burada. Start bayrağını Jane sallıyor, ayakta.',rivals:()=>[SLOANE({lead:1.012}),KENJI({lead:1.004}),ELIF({lead:.998}),DIEGO({lead:.99}),PETE('falkon',{lead:1.0,angry:false})]}];

/* Challenges: alone on the road, one thing to do well, three targets. They pay for the next car.
   ch: open after that many finished races; t: bronze, silver, gold */
export const CHAL=[
 {id:'sure1',n:'Zamana karşı',y:'Avrupa yakası',tip:'sure',r:'yaka',mood:'sabah',laps:1,ch:0,t:[52,44,38],pay:[600,900,1500],x:'Yol boş, tek tur. Süre bitmeden dön.'},
 {id:'drift1',n:'Drift',y:'Yokuş',tip:'drift',r:'yokus',mood:'aksam',sn:60,ch:0,t:[60,150,300],pay:[600,1000,1700],x:'Yan giderek metre topla. Çarparsan o drift sayılmaz.'},
 {id:'temiz1',n:'Dokunmadan',y:'Avrupa yakası',tip:'temiz',r:'yaka',mood:'aksam',sn:75,ch:1,t:[300,700,1200],pay:[800,1300,2200],x:'Hiçbir yere değmeden en uzağa git. Değersen metre baştan sayar.'},
 {id:'kova1',n:'Kovalama',y:'Yokuş',tip:'kova',r:'yokus',mood:'gece',laps:4,gap:60,ch:2,hard:.58,p:[41,11.6,1],t:[110,65,38],pay:[1000,1700,2800],x:'Kenji önden kalkıyor. Süre dolmadan yakala.',rivals:()=>[KENJI({lead:1})]},
 {id:'hiz1',n:'Köprü hızı',y:'Boğaz',tip:'hiz',r:'tam',mood:'aksam',from:330,ch:3,t:[125,145,168],pay:[1200,2000,3300],x:'Köprünün ucuna gelene kadar hızlan, sonrası uçuş.'},
 {id:'akis1',n:'Akışı tut',y:'Karşı yaka',tip:'akis',r:'karsi',mood:'aksam',sn:80,ch:4,t:[8,16,28],pay:[1500,2500,4000],x:'Temiz ve hızlı sür, akış yarının altına düşmesin.'},
 {id:'drift2',n:'Islak drift',y:'Karşı yaka',tip:'drift',r:'karsi',mood:'yagmur',sn:60,ch:5,t:[50,130,260],pay:[1800,3000,5000],x:'Zemin kaygan. Kaydırması kolay, tutması zor.'},
 {id:'sure2',n:'Zamana karşı',y:'İki yaka',tip:'sure',r:'tam',mood:'gece',laps:1,ch:6,t:[88,76,65],pay:[2200,3600,6000],x:'Gece, tek tur, arada köprü var.'},
 {id:'temiz2',n:'Dokunmadan',y:'İki yaka',tip:'temiz',r:'tam',mood:'yagmur',sn:90,ch:7,t:[600,1300,2000],pay:[2600,4300,7000],x:'Yağmurda hiçbir yere değme.'},
 {id:'kova2',n:'Kovalama',y:'İki yaka',tip:'kova',r:'tam',mood:'aksam',laps:3,gap:130,ch:8,hard:.6,p:[52,17,1.12],t:[120,80,50],pay:[3200,5200,8500],x:'Sloane arkasına bakmaz. Baktır.',rivals:()=>[SLOANE({lead:1})]}];
