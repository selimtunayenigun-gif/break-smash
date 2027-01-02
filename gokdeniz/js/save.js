// Kayıt: tarayıcıda tek anahtar altında durur.
import {PAINTS,fabrika} from './planes.js';
import {RANKS} from './data.js';
import {GUNS,MSL,EK} from './data.js';
import {SPEC} from './flight.js';
import {ADMIN} from './dosya.js';
const K=ADMIN?'gokturk.admin':'gokturk.v1';
const DEF=()=>({money:1200,xp:0,kills:0,time:0,plane:'hurkus',planes:['hurkus'],paint:{},paints:[0],custom:['#1d6f74','#f3efe4','#c8102e',3],ozel:0,gun:'tek',guns:['tek'],msl:'yok',msls:['yok'],up:{motor:0,zirh:0,kanat:0,silah:0,sogutma:0},ek:{},ekler:[],done:{},best:{},med:{},found:{},ev:[],sir:{},tic:null,wave:0,hour:19.7,day:125,w:'parcali',set:{kolay:1,inv:0,mouse:0,q:'oto',ses:.8,muz:.5,golge:1,sars:1,ad:1,uc:0,ekip:1}});
export class Save{
  constructor(){let d=null;try{d=JSON.parse(localStorage.getItem(K))}catch{}const b=DEF();this.d=d?{...b,...d,set:{...b.set,...d.set},up:{...b.up,...d.up}}:b;this.first=!d;if(ADMIN)this.hepsi()}
  hepsi(){const d=this.d;d.planes=Object.keys(SPEC);d.guns=Object.keys(GUNS);d.msls=Object.keys(MSL);d.paints=PAINTS.map((_,i)=>i);d.ozel=1;if(this.first){d.up={motor:5,zirh:5,kanat:5,silah:5,sogutma:5};d.plane='kaan';d.gun='uclu';d.msl='gokdogan'}Object.defineProperty(d,'money',{get:()=>9999999,set(){},enumerable:true,configurable:true})}
  /* uçağın görünüm parçası: k alev, duman, cam */
  ekOf(id,k){return EK[k].L[this.d.ek[id]?.[k]||0]||EK[k].L[0]}
  put(){try{localStorage.setItem(K,JSON.stringify(this.d))}catch{}}
  reset(){this.d=DEF();if(ADMIN){this.first=true;this.hepsi()}this.put()}
  paintOf(id){const p=this.d.paint[id]??0;return p===0||!PAINTS[p]&&p!=='ozel'?fabrika(id):p==='ozel'?['Özel',...this.d.custom.slice(0,3),this.d.custom[3],.32,.25,0]:PAINTS[p]||PAINTS[0]}
  get rank(){const L=[0,3000,9000,20000,38000,64000,100000,150000,230000];let i=0;while(i<8&&this.d.xp>=L[i+1])i++;return{name:RANKS[i],k:i<8?(this.d.xp-L[i])/(L[i+1]-L[i]):1,next:i<8?L[i+1]-this.d.xp:0}}
}
