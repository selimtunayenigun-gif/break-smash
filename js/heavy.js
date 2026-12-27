// Vehicles and loads built from soft boxes: truck, bus, taxi sign, light bars, melons
import {T,clamp} from './gfx.js';
import {join,cyl} from './models.js';

const lin=c=>new T.Color(c);
let far=false; /* true: plain boxes for the distance */
/* box with soft edges, finely divided so that it can fold; id: 0 paint, 5 rear lamp, 15 head lamp, 19 plain */
export function rb(w,h,d,x,y,z,color='#fff',{r=.05,ro=.4,me=0,id=0,st=.2,ao=1,f}={}){
  const seg=v=>far?1:clamp(Math.round(v/st),2,34),b=new T.BoxGeometry(w,h,d,seg(w),seg(h),seg(d)),p=b.attributes.position,n=b.attributes.normal,N=p.count,c=lin(color),col=new Float32Array(N*3),pro=new Float32Array(N*4);r=Math.min(r,w/2,h/2,d/2);const v=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<N;i++){v.fromBufferAttribute(p,i);q.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));v.sub(q);if(v.lengthSq()>1e-9){v.normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r)}q.x+=x;q.y+=y;q.z+=z;if(f)f(q);p.setXYZ(i,q.x,q.y,q.z);col.set([c.r,c.g,c.b],i*3);pro.set([ro,me,ao,id],i*4)}
  if(f)b.computeVertexNormals();
  return {pos:Float32Array.from(p.array),nor:Float32Array.from(n.array),col,pro,idx:Uint32Array.from(b.index.array)};
}
const K={ro:.6,id:19},KM={ro:.35,me:.8,id:19},GL={r:.02,ro:.05,id:19,st:.22};
const pane=(p,c)=>{const g={...p,c,side:Math.abs(c[0])>.8};return g};
function finish(id,M,body,P,glass,w){
  const dark=glass.map(g=>({...g,col:g.col.map(()=>.018),pro:g.pro.map((v,i)=>i%4===3?19:v)})),lod=join([body,...Object.values(P),...dark]);if(far)return lod;
  const e=[rb(1.3,.6,1,0,1.0,M.wh.F[0],'#34373c',K),rb(1.1,.16,.8,0,1.36,M.wh.F[0],'#8a2a1c',K),rb(1.5,.8,.08,0,1.1,M.L[1]-.35,'#17181a',K)];for(let i=0;i<6;i++)e.push(cyl(.035,.5,-.35,1.3,M.wh.F[0]-.35+i*.14,'#8b8f95',.35,.9,'x',8));P.engine=join(e);
  return {M,P,body,glass,lod};
}
export function truck(w){
  const W=1.12,M={W,H:3.15,L:[-3.95,3.5],track:.93,tw:1.25,fire:[1.45,3.45],wh:{F:[2.45,.47],R:[-2.35,.47]}},lean=q=>{if(q.y>1.65&&q.z>2.6)q.z-=(q.y-1.65)*.20};
  const B=[rb(2.2,1.0,1.75,0,1.18,2.5,'#fff',{r:.10,st:.14}),rb(2.2,1.05,1.75,0,2.14,2.5,'#fff',{r:.14,st:.15,f:lean}),rb(2.0,.12,.30,0,2.72,2.62,'#fff',{r:.05}),
    rb(.9,.26,7.1,0,.72,-.3,'#17181a',{...K,st:.4}),rb(2.24,.12,5.1,0,1.02,-1.4,'#24262a',{...K,st:.3}),
    rb(2.24,2.05,5.1,0,2.10,-1.4,'#e4e4df',{r:.05,ro:.5,id:19,st:.24}),
    rb(1.5,.34,.05,0,1.28,3.385,'#101113',{...K,r:.02}),...[0,1,2].map(i=>rb(1.45,.03,.04,0,1.18+i*.1,3.415,'#a9adb0',{...KM,r:.01})),
    ...[1,-1].flatMap(s=>[rb(.36,.22,.07,s*.86,1.18,3.375,'#fff',{r:.03,ro:.1,id:15,st:.1}),rb(.16,.14,.05,s*.98,.98,3.37,'#ff8a1a',{r:.02,ro:.2,id:6,st:.1}),rb(.05,.36,.18,s*1.27,2.1,3.0,'#111214',{...K,r:.02}),rb(.18,.03,.03,s*1.18,2.24,3.0,'#111214',{...K,r:.01}),rb(.12,.5,2.5,s*1.02,.76,.45,'#8c9196',{...KM,st:.3}),rb(.06,.06,.9,s*1.09,1.52,2.5,'#101113',{...K,r:.02,st:.3}),rb(.22,.16,.05,s*.85,.86,-3.97,'#c31a12',{r:.02,ro:.2,id:5,st:.1}),rb(.5,.42,.04,s*.8,.50,-3.0,'#111',{...K,r:.01})]),
    ...[-3.8,-2.6,-1.4,-.2,1.0].flatMap(z=>[1,-1].map(s=>rb(.04,1.95,.07,s*1.13,2.1,z,'#b9bbb8',{...KM,ro:.5,r:.01,st:.3}))),rb(.04,1.9,.03,0,2.1,-3.965,'#777b7e',{...KM,r:.01,st:.3}),...[1,-1].map(s=>rb(.03,1.8,.03,s*.2,2.1,-3.98,'#8d9194',{...KM,r:.01,st:.3}))];
  const win=(...a)=>rb(...a),glass=[],bl=[];
  const fr=rb(1.92,.74,.03,0,2.2,3.42,'#0a0c0e',{...GL,f:q=>{q.z-=(q.y-1.65)*.20}});glass.push(pane(fr,[0,2.2,3.3]));bl.push(rb(1.98,.80,.02,0,2.2,3.395,'#0b0c0d',{...K,r:.01,f:q=>{q.z-=(q.y-1.65)*.20}}));
  for(const s of [1,-1]){glass.push(pane(win(.03,.62,.86,s*1.125,2.18,2.42,'#0a0c0e',GL),[s*1.1,2.18,2.42]));bl.push(rb(.02,.68,.92,s*1.108,2.18,2.42,'#0b0c0d',{...K,r:.01}))}
  const P={bumpF:join([rb(2.26,.34,.26,0,.72,3.42,'#2a2c30',{...K,r:.07,st:.14}),rb(.52,.13,.02,0,.72,3.56,'#e9e9e4',{...K,r:.01})]),bumpR:rb(2.1,.14,.14,0,.60,-3.93,'#2a2c30',{...K,st:.2})};
  for(const [s,n] of [[1,'L'],[-1,'R']]){P['door0'+n]=join([rb(.05,.98,1.02,s*1.115,1.26,2.38,'#fff',{r:.02,st:.13}),rb(.03,.04,.18,s*1.15,1.55,2.05,'#0e0f10',{...K,r:.01})]);P['fend'+n]=rb(.07,.34,.62,s*1.11,.88,3.05,'#fff',{r:.03,st:.12})}
  return finish('kamyon',M,join([...B,...bl]),P,glass,w);
}
export function bus(w){
  const W=1.2,M={W,H:3.05,L:[-5.1,5.1],track:.98,tw:1.25,fire:[1.35,5.0],wh:{F:[3.4,.48],R:[-2.9,.48]}};
  const B=[rb(2.4,1.18,10.1,0,1.02,0,'#fff',{r:.12,st:.19}),rb(2.38,1.4,10.1,0,2.28,0,'#fff',{r:.2,st:.2}),rb(1.5,.18,2.2,0,3.03,-1.5,'#d9dbd8',{ro:.6,id:19,st:.4}),rb(1.8,.34,.05,0,.95,5.05,'#111214',{...K,r:.02}),rb(1.7,.26,.04,0,2.76,5.035,'#0c0d0e',{...K,r:.02}),rb(.9,.10,.03,-.1,2.76,5.06,'#ffb43a',{ro:.4,id:15,r:.01}),rb(1.9,.5,.04,0,.95,-5.05,'#17181a',{...K,r:.02}),
    ...[1,-1].flatMap(s=>[rb(.42,.22,.07,s*.88,.98,5.045,'#fff',{r:.04,ro:.1,id:15,st:.1}),rb(.14,.52,.05,s*1.05,1.35,-5.05,'#c31a12',{r:.02,ro:.2,id:5,st:.1}),rb(.12,.42,.2,s*1.34,2.35,5.0,'#111214',{...K,r:.03}),rb(.03,.10,9.6,s*1.205,1.38,0,'#e8e8e2',{r:.01,ro:.4,id:19,st:.3})])];
  const glass=[],bl=[];glass.push(pane(rb(2.06,1.0,.03,0,2.1,5.07,'#0a0c0e',GL),[0,2.1,5]));bl.push(rb(2.14,1.08,.02,0,2.1,5.05,'#0b0c0d',{...K,r:.01}));glass.push(pane(rb(1.7,.66,.03,0,2.2,-5.07,'#0a0c0e',GL),[0,2.2,-5]));bl.push(rb(1.76,.72,.02,0,2.2,-5.055,'#0b0c0d',{...K,r:.01}));
  for(const s of [1,-1])for(let i=0;i<6;i++){const z=-4.2+i*1.5;glass.push(pane(rb(.03,.80,1.36,s*1.20,2.14,z,'#0a0c0e',GL),[s*1.2,2.14,z]));bl.push(rb(.02,.86,1.44,s*1.188,2.14,z,'#0b0c0d',{...K,r:.01}))}
  const P={bumpF:join([rb(2.44,.36,.24,0,.55,5.0,'#33363a',{...K,r:.08,st:.15}),rb(.52,.12,.02,0,.55,5.13,'#e9e9e4',{...K,r:.01})]),bumpR:rb(2.44,.34,.2,0,.55,-5.02,'#33363a',{...K,r:.08,st:.15}),door0R:join([rb(.04,1.95,.95,-1.205,1.42,4.3,'#1a1c1f',{ro:.15,id:19,r:.02,st:.2}),rb(.05,1.9,.05,-1.22,1.42,4.3,'#c9cccd',{...KM,r:.01,st:.3})]),fendL:rb(.05,.5,1.0,1.2,.86,4.35,'#fff',{r:.02,st:.14}),fendR:rb(.05,.5,1.0,-1.2,.86,2.4,'#fff',{r:.02,st:.14})};
  return finish('otobus',M,join([...B,...bl]),P,glass,w);
}
/* the same thing out of a few plain boxes */
export const plain=f=>w=>{far=true;try{return f(w)}finally{far=false}};
/* what working cars carry on the roof: y roof height, z its middle */
export function top(kind,y,z){
  if(kind==='taksi')return join([rb(.62,.17,.20,0,y+.10,z,'#ffd21a',{r:.05,ro:.3,id:15,st:.1}),rb(.64,.03,.22,0,y+.01,z,'#141414',{...K,r:.01})]);
  const lamps=kind==='polis'?['#d01818','#1b48e0']:['#d01818','#d01818'];
  return join([rb(1.06,.05,.26,0,y+.02,z,'#141518',{...K,r:.02}),...[1,-1].map((s,i)=>rb(.40,.12,.22,s*.31,y+.10,z,lamps[i],{r:.04,ro:.12,id:30+i,st:.1})),rb(.20,.10,.2,0,y+.09,z,'#d9dde0',{r:.03,ro:.2,id:19,st:.1})])}
/* things to collect, about a metre high, middle at 0. id 15 glows */
export function pickup(k){const g={id:15,ro:.4,st:.4};
  if(k==='tamir')return join([rb(.95,.52,.44,0,-.10,0,'#d3281a',{r:.07,ro:.35,id:19,st:.3}),rb(.97,.06,.46,0,.06,0,'#1a1a1c',{...K,r:.02}),rb(.40,.07,.07,0,.32,0,'#1a1a1c',{...K,r:.03}),...[1,-1].map(s=>rb(.07,.16,.07,s*.17,.24,0,'#1a1a1c',{...K,r:.03})),...[1,-1].flatMap(s=>[rb(.34,.11,.02,0,-.18,s*.225,'#fff',g),rb(.11,.34,.02,0,-.18,s*.226,'#fff',g)])]);
  if(k==='nitro')return join([cyl(.20,.72,0,-.05,0,'#1f6fd6',.25,.3,'y',18),cyl(.205,.10,0,.05,0,'#ffffff',.4,0,'y',18),cyl(.13,.10,0,.36,0,'#c9ced2',.25,.9,'y',14),cyl(.06,.16,0,.46,0,'#c9ced2',.25,.9,'y',10),rb(.26,.05,.05,0,.53,0,'#e8b820',{...K,r:.02})]);
  return join([cyl(.36,.09,0,0,0,'#ffb91a',.28,.75,'z',24),cyl(.25,.11,0,0,0,'#ffd964',.3,.6,'z',20),rb(.06,.26,.14,0,0,0,'#b07800',{...K,r:.02})])}
/* melons in the back of the pickup */
export function melons(){const l=[];for(let i=0;i<34;i++){const b=new T.SphereGeometry(.17,9,6),x=-.54+(i%6)*.215+(i%2)*.03,z=-.72-Math.floor(i/6)%4*.27,y=1.0+(i>=24?.17:0),n=b.attributes.position.count,c=lin(i%3?'#2d5a22':'#3f7430');b.translate(x,y,z);const col=new Float32Array(n*3),pro=new Float32Array(n*4);for(let k=0;k<n;k++){const u=Math.sin(k*2.1)*.12+1;col.set([c.r*u,c.g*u,c.b*u],k*3);pro.set([.4,0,.9,19],k*4)}l.push({pos:Float32Array.from(b.attributes.position.array),nor:Float32Array.from(b.attributes.normal.array),col,pro,idx:Uint32Array.from(b.index.array)})}return join(l)}
