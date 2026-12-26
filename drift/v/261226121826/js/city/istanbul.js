// İstanbul: two shores, one bridge and a very long jump
export default {
  id:'istanbul',name:'İstanbul',kit:'istanbul',size:330,water:0,rim:1.8,
  base(x,z){const s=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)},g=(cx,cz,r,h)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/(r*r));
    const w=-74+Math.sin(z*.022)*9+Math.sin(z*.061)*3,e=138+Math.sin(z*.019+1)*10+Math.sin(z*.07)*3;let l=Math.max(s(6,-4,x-w),s(-6,4,x-e));   // two shores
    if(z>262)l=Math.max(l,s(262,276,z)*0);return -7+l*8.4+l*(g(-225,68,78,17)+g(292,10,60,8)+g(-290,-200,80,10)+.35*Math.sin(x*.05)*Math.cos(z*.04))},
  roads:[
    {id:'main',loop:true,w:13.5,pts:[[-100,70,1.5],[-98,10,1.5],[-102,-50,1.6],[-128,-108,2.4],[-182,-142,5],[-228,-180,9],[-212,-232,14.5,{e:1,w:15}],[-150,-246,19,{e:1,w:15}],[-90,-242,22,{e:1,w:15,nopil:1,pole:1}],[-20,-236,24.5,{e:1,w:15,nopil:1,pole:1}],[26,-228,25,{e:1,w:15,nopil:1,str:1,hs:1,r:0}],[42,-222,27.6,{e:1,gap:1,str:1,hs:1}],[158,-176,2.2,{w:22}],[196,-148,1.9,{w:18}],[226,-92,1.9],[222,-20,2.0],[204,50,1.8],[204,120,1.8],[176,184,2.4],[128,214,4.2,{e:1,nopil:0}],[60,224,5.4,{e:1}],[-20,226,5.2,{e:1}],[-84,226,3.2],[-146,232,2.4],[-206,204,5],[-250,150,10.5],[-262,92,15.5],[-232,42,18.5],[-184,30,17],[-156,72,11],[-150,122,5],[-126,150,2.2],[-104,122,1.5]],cross:[[-99,30],[215,20],[-146,232],[-155,75]]},
    {id:'a',w:10,pts:[[-102,-50,1.6],[-150,-58,3],[-196,-52,5],[-236,-24,10],[-262,30,15],[-262,92,15.5]]},
    {id:'b',w:9,pts:[[-98,10,1.5],[-140,6,5],[-172,-6,8],[-196,-52,5]]},
    {id:'c',w:10,pts:[[226,-92,1.9],[268,-84,3],[292,-40,5],[290,30,7],[268,92,4],[204,120,1.8]]},
    {id:'d',w:9,pts:[[222,-20,2],[256,-14,5],[291,-10,6]]},
    {id:'f',w:9,pts:[[-182,-142,5],[-240,-128,8],[-290,-90,11],[-300,-20,12],[-296,50,14],[-262,92,15.5]]},
    {id:'h',w:10.5,pts:[[-252,3,12.6],[-251,18,14.6],[-240,33,16.9],[-224,38.5,18.2],[-208,35,18.1]]},
    {id:'g',w:9,pts:[[-206,204,5],[-262,226,4.5],[-300,190,7],[-300,120,12],[-262,92,15.5]]}],
  start:[-100,66],
  jumps:[{road:'main',from:[42,-222],to:[158,-176],name:'Köprüden uçuş'}],
  zones:[{k:'plaza',x:-236,z:-92,w:62,d:52},{k:'plaza',x:-205,z:92,r:24},{k:'grass',x:-140,z:-22,r:17},{k:'grass',x:250,z:46,r:26},{k:'grass',x:-150,z:190,r:20},{k:'plaza',x:-118,z:190,w:36,d:26},{k:'grass',x:-262,z:-250,r:56},{k:'grass',x:262,z:-230,r:60},{k:'grass',x:270,z:220,r:62},{k:'plaza',x:252,z:-52,r:15}],
  look:{asphalt:'#54535a',kerb:'#e3d9c6',walk:'#c0ae94',ground:'#b59f80',grass:'#7b9a42',plaza:'#d3bf9f',sea:'#14596f',shallow:'#4fb0a4',deck:'#cfc6b4',rail:'#c5483a',table:'#7d4b2c',desk:'#4a352a',layers:['#7a5b3f','#a27a50','#c79a63','#6a4a34']},
  light:{top:'#3f86b8',mid:'#cfe0df',low:'#b99f86',sun:[-.62,.66,.48],sunCol:'#ffdcae',sunPow:3.5,sky:'#bcd6ea',bounce:'#d9b28a',hemi:1.35,env:.85,fog:'#d3dcd6',fogNear:260,fogFar:1300,bokeh:.12,bokehCol:'#ffe9c4',soft:'#ffffff'},
  grade:{exp:.92,sat:1.16,warm:[1.03,1,.95]},paint:{},
  /* the same city at four times of the day */
  moods:{
    sabah:{light:{top:'#4d86ab',mid:'#d5dfe0',low:'#b7a68f',sun:[.70,.52,.40],sunCol:'#ffe6c6',sunPow:6.2,cloud:.42,town:1,air:.55,amb:.74,sky:'#c4d8e6',bounce:'#c9b093',fog:'#d6dcd9',fogNear:200},grade:{exp:1.13,sat:1.04,warm:[1.01,1,.98]}},
    aksam:{light:{top:'#3b6c93',mid:'#e2cdb2',low:'#a98768',sun:[-.80,.34,.42],sunCol:'#ffbe80',sunPow:7.6,cloud:.28,town:1,air:.80,amb:.74,sky:'#a9c0d6',bounce:'#c08a63',hemi:.98,fog:'#d9c4ab',fogNear:210,bokehCol:'#ffd9a0'},grade:{exp:1.13,sat:1.07,warm:[1.05,1,.92]},lit:.18},
    yagmur:{light:{top:'#5a7486',mid:'#aebabe',low:'#7d7f7c',sun:[-.30,.72,.55],sunCol:'#dfe6ea',sunPow:1.9,town:1,air:.12,sky:'#b4c3cc',bounce:'#8f8f88',hemi:1.5,fog:'#a9b5b9',fogNear:120,fogFar:800},grade:{exp:.97,sat:.92,warm:[.98,1,1.03]},wet:.85,lit:.30},
    gece:{light:{top:'#0b1626',mid:'#22344c',low:'#3a3029',sun:[-.45,.62,.50],sunCol:'#9db6e0',sunPow:.95,town:1,night:1,air:.10,sky:'#41597c',bounce:'#4a3b30',hemi:.62,env:.42,fog:'#1b2a3d',fogNear:110,fogFar:720,bokeh:.35,bokehCol:'#ffc98a'},grade:{exp:1.18,sat:1.02,warm:[1.02,1,1.0]},night:.9,wet:.25,lit:.55}},
  tint:{wall:['#e9c9a0','#e08a5f','#f0dcb8','#c9695a','#8fb0a9','#e7b45f','#d9a7a0','#b7c4a0','#f3ead8','#7d9fb8'],fabric:['#c23b32','#2f6f8f','#e6a22c','#3b7d4c','#8c3b62']},
  lots:[['b_cumba',7,9.5,4],['b_galata',9.8,11.5,3],['b_apt',11,11.5,2.4],['b_ahsap',9,9,3],['b_dukkan',7.8,8.5,2.4],['b_carsi',12.6,9.5,1]],
  walkers:['i_ayse','i_kemal','i_deniz','i_burak','i_genc','i_ofis','i_elbise','i_bere','i_ayse','i_kemal'],
  props:[['p_lamba',26],['p_bank',44],['p_cicek',52],['p_cop',60],['t_erguvan',38],['t_cinar',46],['p_simit',150],['p_tezgah',170],['p_cay',90]],
  trees:['t_cinar','t_servi','t_erguvan','t_cali'],
  build(w){
    w.mark('l_galata',-205,90,.3,1,7);w.mark('l_cami',-240,-90,2.2,1,21);w.mark('l_kizkulesi',96,52,.4,1.05,12);
    for(const x of [-86,96])w.mark('l_pylon',x,x<0?-242:-234,x<0?Math.PI/2-.05:Math.PI/2+.05,1,0,-1.2);
    w.cable([[-150,20.5,-246],[-86,51.8,-242],[96,51.8,-234],[172,6,-216]],[9.6,9.6,9.6,9.6],[26,18,16],25.2);
    w.sail('l_vapur',[[60,-120],[50,-20],[40,90],[20,170],[-10,90],[0,-40],[20,-140]],5);w.sail('l_vapur',[[110,150],[70,40],[80,-90],[118,-20]],3.5);
    for(let i=0;i<14;i++)w.gull(-30+i*17,16+i%4*4,-160+i*26);
    for(let i=0;i<9;i++)w.put('s_balikci',120-i*22,null,214+Math.min(10,i*2.6)+(i%2?8.2:-8.2)*0+7.4,Math.PI*0+0,1);
  }
};
