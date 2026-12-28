// Hangar: TCG Anadolu'nun güvertesi. Pilot iskele kenarında oturmuş Boğaz'ı seyrediyor, uçağı yanında.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {Build,solidMat,shSolid} from './build.js';
import {HP,limb,kisi} from './gemi.js';
import {Plane} from './planes.js';
import {wheelY} from './planes.js';
import {H,rng,clamp,lerp,smooth,hash} from './map.js';
export {HP};
const F=[Math.sin(HP.az),-Math.cos(HP.az)],RT=[-F[1],F[0]];/* ileri ve sağ */
const YAW=Math.atan2(-F[0],-F[1]);
function pilotGeo(){const b=new Build();const suit='#434c3c',jack='#2b2622',skin='#b98262',hair='#17120f';
  /* bacaklar: dizler bükük, ayaklar apronun kenarından sarkıyor */
  b.s(suit,.92,0,16);for(const s of[-1,1]){limb(b,[[s*.10,.13,.02,.105,.10,1.35],[s*.13,.17,-.18,.10,.095,1.45],[s*.17,.18,-.44,.082,.082,1.35],[s*.18,.10,-.56,.075,.078,.55],[s*.18,-.14,-.60,.066,.070,.10],[s*.18,-.36,-.60,.052,.056,0]]);b.s('#17140f',.7);limb(b,[[s*.18,-.33,-.60,.062,.07],[s*.18,-.42,-.61,.062,.085],[s*.19,-.46,-.69,.058,.17],[s*.19,-.49,-.70,.055,.17]]);b.s(suit,.92,0,16)}
  limb(b,[[0,.06,.06,.17,.13],[0,.16,.05,.185,.14],[0,.27,.05,.165,.12]]);
  /* deri uçuş ceketi */
  b.s(jack,.55,0,0);limb(b,[[0,.20,.055,.175,.135],[0,.30,.06,.185,.135],[0,.46,.055,.205,.135,-.06],[0,.60,.035,.225,.125,-.10],[0,.70,.02,.19,.10,-.12],[0,.745,.01,.085,.075,-.1]]);b.s('#6b4a32',.95);limb(b,[[0,.715,.02,.10,.09,-.2],[0,.76,.02,.105,.095,-.2],[0,.80,.03,.085,.08,-.25]]);
  b.s(jack,.55);/* sol kol dizde, sağ kol arkada yere dayalı */
  limb(b,[[-.17,.66,.03,.085,.08,0,0,.5],[-.26,.60,.02,.078,.075,0,0,.35],[-.315,.42,-.04,.066,.066,.35],[-.30,.33,-.13,.06,.06,1.0],[-.24,.30,-.30,.05,.05,1.45],[-.215,.295,-.37,.043,.043,1.5]]);limb(b,[[.17,.66,.03,.085,.08,0,0,-.5],[.27,.60,.05,.078,.075,-.2,0,-.45],[.36,.42,.13,.066,.066,-.4,0,-.3],[.40,.28,.18,.056,.056,-.35,0,-.2],[.425,.14,.235,.046,.048,-.3,0,-.1],[.43,.09,.25,.040,.042,-.3]]);
  b.s(skin,.65,0,17);limb(b,[[-.215,.295,-.37,.034,.036,1.5],[-.205,.285,-.43,.042,.026,1.4],[-.20,.25,-.48,.036,.018,.9]]);limb(b,[[.43,.09,.25,.032,.034],[.435,.045,.27,.044,.035,.3],[.44,.015,.30,.045,.055,.1],[.44,.0,.32,.035,.055]]);
  /* boyun, baş, kulak, saç */
  limb(b,[[0,.75,.015,.055,.058],[0,.84,.0,.052,.056,.05]]);limb(b,[[0,.83,-.015,.052,.062],[0,.88,-.02,.072,.088],[0,.96,-.01,.082,.102],[0,1.04,.0,.075,.095],[0,1.08,.0,.05,.06]]);for(const s of[-1,1])limb(b,[[s*.083,.90,.01,.010,.016,0,0,s*.2],[s*.093,.94,.012,.011,.026,0,0,s*.2],[s*.095,.97,.014,.010,.018,0,0,s*.2]],1);
  b.s(hair,.75,0,19);limb(b,[[0,.875,.052,.060,.034,.2],[0,.93,.040,.080,.068],[0,1.0,.018,.091,.098,-.05],[0,1.06,.0,.086,.104,-.1],[0,1.105,-.004,.056,.07,-.1]]);
  /* ay yıldız kol arması */
  b.at(-.335,.52,-.0,-Math.PI/2+.2,q=>{q.s('#c8102e',.8).quad([-.045,-.03,.012],[.045,-.03,.012],[.045,.03,.012],[-.045,.03,.012]);q.s('#fff',.8).lathe([[.014,0],[.008,0]],14,0,0,0)});
  return b.geo()}
function nearGeo(){/* pilotun yanındakiler: kask, termos, bardak, fener, eski sandık */const b=new Build();b.at(.78,0,.12,-.5,q=>{q.s('#d9dad6',.22,.05).lathe([[.10,.0],[.135,.05],[.148,.14],[.13,.23],[.07,.285],[0,.295]],22);q.s('#c8102e',.3).lathe([[.1485,.13],[.1485,.155]],22);q.at(0,.13,-.045,0,e=>{e.s('#0b0f14',.06,.7).dome(.125,.10,0,0,0,16,5)},1,1,1,-1.45);q.s('#22262a',.7).tube([[0,.03,-.13],[.02,.0,-.22],[.12,-.0+.02,-.27],[.2,.02,-.2]],.018,6)});
  b.at(-.62,0,.05,0,q=>{q.s('#2f5a52',.35,.5).cyl(.045,.045,.24,16);q.s('#c9cdd0',.25,.9).cyl(.034,.03,.05,14,0,.24,0);q.s('#e9e4d6',.4).lathe([[0,.004],[.026,.004],[.034,.075],[.034,.075],[.028,.075],[.022,.02],[0,.02]],16,.16,0,.03);q.s('#8a2b12',.2).cyl(.028,.028,.002,14,.16,.058,.03)});
  b.at(1.35,0,-.25,.3,q=>{q.s('#23272a',.5,.6).cyl(.10,.09,.05,14).cyl(.07,.05,.05,14,0,.27,0);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;q.tube([[Math.cos(a)*.085,.05,Math.sin(a)*.085],[Math.cos(a)*.085,.27,Math.sin(a)*.085]],.006,4)}q.tube([[-.07,.31,0],[-.05,.42,0],[.05,.42,0],[.07,.31,0]],.006,4);q.s('#ffb45a',.4,0,0,1).lathe([[.02,.06],[.045,.11],[.03,.19],[0,.24]],12)});return b.geo()}
const XA=new T.Vector3(1,0,0),YA=new T.Vector3(0,1,0);
export class Hangar{
  constructor(w){Object.assign(this,w);this.y=HP.y;
    this.grp=new T.Group();this.grp.position.set(HP.x,this.y,HP.z);this.grp.rotation.y=YAW;this.grp.updateMatrixWorld(true);this.sh=[];this.all=[];
    const add=(g,x=0,yy=0,z=0,ry=0,cast=1)=>{const m=new T.Mesh(g,solidMat);m.position.set(x,yy,z);m.rotation.y=ry;m.frustumCulled=false;this.grp.add(m);m.updateMatrixWorld(true);if(cast){const s=new T.Mesh(g,shSolid);s.matrixAutoUpdate=s.matrixWorldAutoUpdate=false;s.matrixWorld=m.matrixWorld;s.frustumCulled=false;s.layers.enable(1);this.g.shA.add(s);this.sh.push(s)}return m};
    const px=-1.5,pz=-26.55;this.px=px;this.pz=pz;this.pilot=add(pilotGeo(),px,.0,pz,0);add(nearGeo(),px,0,pz+.1);{const b=new Build();b.at(12.5,0,-47,2.5,q=>kisi(q,'#d9b21e','isaret'));b.at(-4.6,0,-12.5,.4,q=>kisi(q,'#7a3f9a','bel'));b.at(-5.9,0,-13.0,-.9,q=>kisi(q,'#2f7a46','yan'));b.at(19,0,-62,1.2,q=>kisi(q,'#b5281f','yuru'));b.at(22.4,0,-49,-2.2,q=>kisi(q,'#2f7a46','yan'));add(b.geo())}this.g.solid.add(this.grp);
    const Rr=rng(5);
    /* martılar */
    const bg=new T.InstancedBufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([0,0,-.35, 0,0,.3, .55,0,-.12, 1.25,0,.12, -.55,0,-.12, -1.25,0,.12],3));bg.setIndex([0,1,2,2,1,3,0,4,1,4,5,1]);const BN=16,bi=new Float32Array(BN*4);for(let i=0;i<BN;i++)bi.set([Rr(),Rr(),Rr(),Rr()],i*4);bg.setAttribute('i0',new T.InstancedBufferAttribute(bi,4));bg.instanceCount=BN;
    this.bu={uC:{value:new T.Vector3(HP.x+F[0]*110,this.y+6,HP.z+F[1]*110)}};const bm=mat(`in vec4 i0;uniform vec3 uC;out vec3 vP;void main(){float t=uTime*(.10+.08*i0.x)*(i0.y>.5?1.:-1.)+i0.z*6.28,r=26.+i0.w*62.;vec3 c=uC+vec3(cos(t)*r,sin(uTime*.23+i0.x*9.)*5.+i0.y*24.,sin(t)*r);float d=i0.y>.5?1.:-1.;vec3 f=vec3(-sin(t),0,cos(t))*d,s=normalize(cross(f,vec3(0,1,0)));float fl=sin(uTime*(5.+3.*i0.x)+i0.w*9.)*smoothstep(-.2,.6,sin(uTime*.35+i0.z*7.));vec3 p=position;float w=abs(p.x);p.y+=fl*w*.42+w*.16-w*w*.10;p.y+=p.x*-.28*d;vP=c+(s*p.x-f*p.z+vec3(0,p.y,0))*.95;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,`in vec3 vP;void main(){vec3 N=vec3(0,1,0);O=vec4(air(vec3(.62)*(ambient(N)+uSunC*.35),vP),1.);}`,{u:this.bu,side:T.DoubleSide});const Bm=new T.Mesh(bg,bm);Bm.frustumCulled=false;Bm.matrixAutoUpdate=false;this.g.solid.add(Bm);this.all.push(Bm);
    /* kırmızı atkı */
    this.sn=12;const sg=new T.BufferGeometry();this.sp=new T.BufferAttribute(new Float32Array(this.sn*2*3),3).setUsage(T.DynamicDrawUsage);this.sno=new T.BufferAttribute(new Float32Array(this.sn*2*3),3).setUsage(T.DynamicDrawUsage);sg.setAttribute('position',this.sp);sg.setAttribute('normal',this.sno);const id=[];for(let i=0;i<this.sn-1;i++){const a=i*2;id.push(a,a+1,a+2,a+2,a+1,a+3)}sg.setIndex(id);const sm=mat('out vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}','in vec3 vP,vN;void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 a=vec3(.50,.022,.03)*(.8+.4*texture(uNoise,vP.xy*3.).g);O=vec4(lit(vP,N,V,a,.85,0.,1.,shadow(vP,N))+a*uSunC*pow(max(dot(-V,uSun),0.),2.)*.7,1.);}',{side:T.DoubleSide});this.scarf=new T.Mesh(sg,sm);this.scarf.frustumCulled=false;this.scarf.position.set(px,0,pz);this.grp.add(this.scarf);this.scarf.updateMatrixWorld(true);
    this.pl=null;this.view='ana';this.oy=.7;this.op=.16;this.k=0;this.t=0;this.par=[0,0];this.cp=new T.Vector3();this.cl=new T.Vector3()}
  W(r,u,f,o=new T.Vector3()){return o.set(HP.x+RT[0]*r+F[0]*f,this.y+u,HP.z+RT[1]*r+F[1]*f)}
  setPlane(id,paint){if(this.pl){this.pl.dispose(this.g.solid,this.g.shA)}const p=this.pl=new Plane(id,paint,{self:1,fx:this.g.fx}).shadowInto(this.g.shA);this.id=id;const s=p.md.size,w=wheelY(p.md);p.gearK=1;for(let i=0;i<10;i++)p.pose(.3,{p:0,r:0,y:0},0,1,0);p.comp=[.1,.1,.1];const wd=Math.max(0,s.x-14),r=this.pr=2.3+s.x*.42-wd*.08,f=this.pf=32+s.z*.36+wd*.12;this.W(r,-w-.1,f,p.g.position);p.g.rotation.set(0,YAW+.30,0);this.pc=p.g.position.clone();this.pc.y=this.y-w*.55;p.g.updateMatrixWorld(true);this.g.solid.add(p.g);p.mat.uniforms.uLit.value=1}
  on(v){this.grp.visible=v;for(const a of this.all)a.visible=v;for(const s of this.sh)s.visible=v;if(this.pl)this.pl.show(v);this.vis=v}
  go(v,snap){this.view=v;if(snap)this.k=v==='ana'?0:1}
  tick(dt,mx,my,day){this.t+=dt;const c=this.g.cam,tg=this.view==='ana'?0:1;this.k+=(tg-this.k)*(1-Math.exp(-dt*2.6));this.par[0]+=(mx-this.par[0])*Math.min(1,dt*2);this.par[1]+=(my-this.par[1])*Math.min(1,dt*2);const t=this.t,asp=c.aspect;
    
    /* ana kare: pilotun arkası */
    const vw=innerWidth,port=vw<=760&&innerHeight>vw,nar=clamp((1.5-asp)/.9);
    /* dik telefonda menü alt yarıyı kaplar: pilotun soluna geçip çapraz bakınca uçak da kareye girer */
    const A=port?this.W(this.px-3.7+this.par[0]*.2+Math.sin(t*.21)*.05,2.7+Math.sin(t*.33)*.02,13):this.W(this.px+2.2+this.par[0]*.25+Math.sin(t*.21)*.05-nar*.5,2.15-this.par[1]*.12+Math.sin(t*.33)*.02+nar*.5,17.6-nar*7),L=port?this.W(this.px+11.2+this.par[0]*1.2,-7.2,50):this.W(this.px-.3+this.par[0]*1.4+nar*1.6,3.9-this.par[1]*.8,60);
    /* garaj karesi: uçak, panelin dışında kalan boşluğa sığar */
    const s=this.pl?.md.size||{x:10,y:4,z:12},pw=port?0:Math.min(500,vw*.56)/vw,ty=Math.tan(21*Math.PI/180);const R=Math.max(Math.max(s.x,s.z)*.60/(ty*asp*(1-pw)),(s.y*.6+1.2)/(ty*(port?.3:.8)))+Math.max(s.x,s.z)*.16;if(tg&&!this.drag)this.oy+=dt*.05;const ca=Math.cos(this.op),B=new T.Vector3(this.pc.x+Math.sin(this.oy)*ca*R,Math.max(this.y+.8,this.pc.y+Math.sin(this.op)*R+.4),this.pc.z+Math.cos(this.oy)*ca*R);const e=this.k*this.k*(3-2*this.k);c.near=.25;c.position.lerpVectors(A,B,e);this.cl.lerpVectors(L,this.pc,e);c.up.set(0,1,0);c.fov=lerp(46+nar*12,42,e);c.lookAt(this.cl);if(e>.01){const q=this.q1||=new T.Quaternion();if(port)q.setFromAxisAngle(XA,-Math.atan(.60*ty)*e);else q.setFromAxisAngle(YA,-Math.atan(pw*ty*asp)*e);c.quaternion.multiply(q)}
    /* atkı rüzgârda */
    const P=this.sp.array,Nn=this.sno.array;for(let i=0;i<this.sn;i++){const u=i/(this.sn-1),w=.045+.02*u,x=.06+u*.62+Math.sin(t*2.1-u*5)*.05*u,y=.79-u*.10+Math.sin(t*3.1-u*7.5)*.075*u,z=.10+u*.16+Math.cos(t*2.6-u*6)*.09*u;for(let k=0;k<2;k++){const j=(i*2+k)*3;P[j]=x;P[j+1]=y+(k?w:-w);P[j+2]=z+(k?.02:0);Nn[j]=-Math.cos(t*2.6-u*6)*.7;Nn[j+1]=.25;Nn[j+2]=1}}this.sp.needsUpdate=this.sno.needsUpdate=true;
    this.pilot.scale.y=1+Math.sin(t*1.25)*.006;this.pilot.updateMatrixWorld(true);c.updateMatrixWorld()}
}
