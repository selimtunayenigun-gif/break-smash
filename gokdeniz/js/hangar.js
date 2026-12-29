// Hangar: TCG Anadolu'nun güvertesi. Pilot iskele kenarında oturmuş Boğaz'ı seyrediyor, uçağı yanında.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {Build,solidMat,shSolid} from './build.js';
import {HP,limb,kisi} from './gemi.js';
import {bas,el} from './yuz.js';
import {Plane} from './planes.js';
import {wheelY} from './planes.js';
import {Oda,YER as OY} from './oda.js';
import {H,rng,clamp,lerp,smooth,hash} from './map.js';
export {HP};
const F=[Math.sin(HP.az),-Math.cos(HP.az)],RT=[-F[1],F[0]];/* ileri ve sağ */
const YAW=Math.atan2(-F[0],-F[1]);
function pilotGeo(){const b=new Build();const suit='#434c3c',jack='#2c2320',skin='#c08e6b',hair='#1a130e';
  /* bacaklar: dizler bükük, tabanlar yere basıyor (kök noktası sandalyenin minderi) */
  for(const s of[-1,1]){b.s(suit,.92,0,16);limb(b,[[s*.095,.115,.03,.100,.098,1.45],[s*.115,.135,-.12,.096,.092,1.5],[s*.145,.150,-.30,.084,.084,1.5],[s*.165,.148,-.45,.074,.076,1.35],[s*.175,.105,-.535,.069,.072,.75],[s*.178,.0,-.565,.064,.068,.15],[s*.18,-.12,-.565,.062,.070,.02],[s*.18,-.27,-.56,.050,.056,0],[s*.18,-.335,-.56,.054,.060,0]]);
    b.at(s*.205,.165,-.30,0,q=>{q.box(.030,.10,.15,0,-.05,0,.94);q.s('#c9ccc4',.4,.6).box(.004,.008,.12,s*.016,.035,0)},1,1,1,0,0);b.s('#17140f',.5);limb(b,[[s*.18,-.27,-.56,.055,.062],[s*.18,-.36,-.565,.049,.062],[s*.182,-.42,-.60,.050,.092],[s*.186,-.452,-.63,.052,.130],[s*.186,-.470,-.632,.053,.135]]);b.s('#0b0a09',.9);limb(b,[[s*.186,-.462,-.632,.055,.138],[s*.186,-.488,-.632,.054,.136]],1);b.s('#3a342b',.8);for(let i=0;i<4;i++)b.tube([[s*.18-.026,-.33-i*.024,-.618-i*.012],[s*.18+.026,-.33-i*.024,-.618-i*.012]],.0035,4)}
  b.s(suit,.92,0,16);limb(b,[[0,.045,.07,.170,.130],[0,.14,.06,.182,.138],[0,.25,.055,.160,.118]]);
  /* deri uçuş ceketi: omuz, bel lastiği, fermuar, cep, kürk yaka */
  b.s(jack,.46,0,0);limb(b,[[0,.215,.055,.172,.132],[0,.30,.055,.180,.138],[0,.44,.045,.196,.142,-.04],[0,.56,.028,.208,.134,-.08],[0,.645,.018,.190,.108,-.10],[0,.690,.012,.118,.084,-.12]]);b.s('#1c1714',.85);limb(b,[[0,.185,.057,.172,.132],[0,.235,.056,.177,.136]],1);b.s('#b9a26a',.3,.8).tube([[0,.20,-.078],[0,.32,-.090],[0,.46,-.101],[0,.58,-.108],[0,.655,-.088]],.0042,5);
  for(const s of[-1,1]){b.s(jack,.5);b.at(s*.10,.30,-.078,0,q=>q.box(.095,.085,.018,0,0,0,.95),1,1,1,.08);b.s('#b9a26a',.3,.8);b.at(s*.10,.375,-.094,0,q=>q.box(.085,.005,.004))}
  b.s('#7a5a3e',.98,0,16);limb(b,[[0,.665,.022,.098,.090,-.1],[0,.700,.022,.120,.110,-.15],[0,.735,.030,.108,.098,-.2],[0,.752,.034,.090,.084,-.2]]);for(const s of[-1,1])limb(b,[[s*.075,.725,-.055,.034,.020,.3,0,s*.4],[s*.068,.670,-.092,.040,.018,.2,0,s*.5],[s*.048,.605,-.108,.026,.013,.1,0,s*.4]]);
  /* kollar: ikisi de kucağa ve dizlere dayalı; dirsek kıvrımı */
  const kol=(s,K,w)=>{const Q=K.map((p,i)=>{const a=K[Math.max(0,i-1)],c=K[Math.min(K.length-1,i+1)],d=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d));return[...p,w[i],w[i]*1.05,e.x,e.y,e.z]});b.s(jack,.46);limb(b,Q);b.s('#1c1714',.85);const n=K.length-1,e=K[n],p=K[n-1],d=new T.Vector3(e[0]-p[0],e[1]-p[1],e[2]-p[2]).normalize();limb(b,[[e[0]-d.x*.03,e[1]-d.y*.03,e[2]-d.z*.03,w[n]*1.03,w[n]*1.03,Q[n][5],Q[n][6],Q[n][7]],[e[0]+d.x*.012,e[1]+d.y*.012,e[2]+d.z*.012,w[n]*.98,w[n]*.98,Q[n][5],Q[n][6],Q[n][7]]],1);return[e,d]};
  const W=[.074,.070,.062,.060,.052,.040];const ele=(s,[e,d],don,kv)=>{const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),d).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),don)));m.setPosition(e[0]+d.x*.004,e[1]+d.y*.004,e[2]+d.z*.004);b.st.push(b.M.clone());b.M.multiply(m);el(b,s,kv,{renk:0});b.pop()};
  ele(-1,kol(-1,[[-.170,.640,.022],[-.235,.545,.018],[-.275,.425,.005],[-.265,.345,-.065],[-.225,.285,-.185],[-.180,.252,-.300]],W),-1.45,.30);
  ele(1,kol(1,[[.170,.640,.022],[.240,.550,.030],[.292,.435,.035],[.300,.350,-.030],[.300,.295,-.150],[.292,.262,-.262]],W),1.5,.42);
  b.s('#15181a',.25,.6);limb(b,[[-.198,.268,-.252,.043,.043,1.2,.35],[-.190,.262,-.274,.043,.043,1.2,.35]],1);
  /* arma, isimlik */b.at(-.293,.50,.012,-Math.PI/2+.12,q=>{q.s('#c8102e',.8).quad([-.040,-.027,.004],[.040,-.027,.004],[.040,.027,.004],[-.040,.027,.004]);q.s('#fff',.8);q.at(-.008,0,.006,0,e=>e.lathe([[.016,0],[.0105,0]],16),1,1,1,Math.PI/2);q.at(.012,0,.006,0,e=>e.lathe([[.006,0],[0,0]],5),1,1,1,Math.PI/2)},1,1,1,0,-.12);b.s('#1a1512',.6);b.at(.095,.545,-.094,0,q=>{q.box(.082,.030,.006);q.s('#d9b45a',.35,.7).box(.060,.004,.008,0,.018,0).box(.045,.004,.008,0,.009,0)},1,1,1,-.08);
  /* boyun ve baş: ufka, Boğaz'a bakıyor */
  b.s(skin,.6,0,17);limb(b,[[0,.68,.020,.066,.062],[0,.75,.010,.055,.057],[0,.835,-.004,.052,.057]]);b.at(0,.918,-.006,.12,h=>bas(h,{ten:skin,sac:hair,goz:'#4d3319',sakal:.42,q:1.15}),1.03,1.03,1.03,.06);return b.geo()}
/* katlanır sandalye; kök yer hizasında, minder y=.47 */
const sandalye=b=>{b.s('#2a3034',.4,.7);for(const s of[-1,1]){const x=s*.33;b.tube([[x,0,-.27],[x,.47,.20],[x,.50,.23]],.013,7);b.tube([[x,0,.27],[x,.47,-.24]],.013,7);b.tube([[x,.46,.18],[x,.72,.23],[x,1.06,.32]],.013,7);b.tube([[x,.70,.24],[x,.72,-.24],[x,.46,-.23]],.012,7);b.s('#8a5a34',.6).box(.055,.024,.44,x,.715,-.01);b.s('#2a3034',.4,.7)}b.tube([[-.33,.012,-.27],[.33,.012,-.27]],.011,6).tube([[-.33,.012,.27],[.33,.012,.27]],.011,6);
  b.s('#8e1f26',.9,0,16);b.sheet(8,6,(u,v)=>[(u-.5)*.64,.485-.045*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),-.24+v*.46]);b.sheet(8,6,(u,v)=>[(u-.5)*.64,.66+v*.38,.235+v*.085+.035*Math.sin(u*Math.PI)])};
function nearGeo(){/* pilotun yanındakiler: sandalyesi, boş ikinci sandalye, sehpada kask, termos, telsiz, fener */const b=new Build();sandalye(b);b.at(1.55,0,.05,-.42,sandalye);
  b.at(.80,0,-.02,0,t=>{t.s('#5d3f27',.55).box(.56,.03,.42,0,.42,0);t.s('#2a3034',.4,.7);for(const s of[-1,1]){t.tube([[s*.24,0,-.18],[s*.24,.42,.16]],.011,6);t.tube([[s*.24,0,.18],[s*.24,.42,-.16]],.011,6)}
    t.at(.10,.45,.02,-.5,q=>{q.s('#d9dad6',.22,.05).lathe([[.10,.0],[.135,.05],[.148,.14],[.13,.23],[.07,.285],[0,.295]],22);q.s('#c8102e',.3).lathe([[.1485,.13],[.1485,.155]],22);q.at(0,.13,-.045,0,e=>{e.s('#0b0f14',.06,.7).dome(.125,.10,0,0,0,16,5)},1,1,1,-1.45)});
    t.at(-.18,.45,.06,0,q=>{q.s('#2f5a52',.35,.5).cyl(.045,.045,.22,16);q.s('#c9cdd0',.25,.9).cyl(.034,.03,.05,14,0,.22,0)});t.at(-.17,.45,-.11,0,q=>{q.s('#e9e4d6',.4).lathe([[0,.004],[.026,.004],[.034,.075],[.034,.075],[.028,.075],[.022,.02],[0,.02]],16);q.s('#8a2b12',.2).cyl(.028,.028,.002,14,0,.058,0)})});
  b.at(-.62,0,.12,.3,q=>{q.s('#23272a',.5,.6).cyl(.10,.09,.05,14).cyl(.07,.05,.05,14,0,.27,0);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;q.tube([[Math.cos(a)*.085,.05,Math.sin(a)*.085],[Math.cos(a)*.085,.27,Math.sin(a)*.085]],.006,4)}q.tube([[-.07,.31,0],[-.05,.42,0],[.05,.42,0],[.07,.31,0]],.006,4);q.s('#ffb45a',.4,0,0,1).lathe([[.02,.06],[.045,.11],[.03,.19],[0,.24]],12)});return b.geo()}
const XA=new T.Vector3(1,0,0),YA=new T.Vector3(0,1,0);
export class Hangar{
  constructor(w){Object.assign(this,w);this.y=HP.y;
    this.grp=new T.Group();this.grp.position.set(HP.x,this.y,HP.z);this.grp.rotation.y=YAW;this.grp.updateMatrixWorld(true);this.sh=[];this.all=[];
    const add=(g,x=0,yy=0,z=0,ry=0,cast=1)=>{const m=new T.Mesh(g,solidMat);m.position.set(x,yy,z);m.rotation.y=ry;m.frustumCulled=false;this.grp.add(m);m.updateMatrixWorld(true);if(cast){const s=new T.Mesh(g,shSolid);s.matrixAutoUpdate=s.matrixWorldAutoUpdate=false;s.matrixWorld=m.matrixWorld;s.frustumCulled=false;s.layers.enable(1);this.g.shA.add(s);this.sh.push(s)}return m};
    const px=-2.1,pz=-25.4,oy=.49;this.px=px;this.pz=pz;this.pilot=add(pilotGeo(),px,oy,pz,0);add(nearGeo(),px,0,pz);this.oda=new Oda();{const b=new Build();b.at(12.5,0,-47,2.5,q=>kisi(q,'#d9b21e','isaret'));b.at(-4.6,0,-12.5,.4,q=>kisi(q,'#7a3f9a','bel'));b.at(-5.9,0,-13.0,-.9,q=>kisi(q,'#2f7a46','yan'));b.at(19,0,-62,1.2,q=>kisi(q,'#b5281f','yuru'));b.at(22.4,0,-49,-2.2,q=>kisi(q,'#2f7a46','yan'));add(b.geo())}this.g.solid.add(this.grp);
    const Rr=rng(5);
    /* martılar */
    const bg=new T.InstancedBufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([0,0,-.35, 0,0,.3, .55,0,-.12, 1.25,0,.12, -.55,0,-.12, -1.25,0,.12],3));bg.setIndex([0,1,2,2,1,3,0,4,1,4,5,1]);const BN=16,bi=new Float32Array(BN*4);for(let i=0;i<BN;i++)bi.set([Rr(),Rr(),Rr(),Rr()],i*4);bg.setAttribute('i0',new T.InstancedBufferAttribute(bi,4));bg.instanceCount=BN;
    this.bu={uC:{value:new T.Vector3(HP.x+F[0]*110,this.y+6,HP.z+F[1]*110)}};const bm=mat(`in vec4 i0;uniform vec3 uC;out vec3 vP;void main(){float t=uTime*(.10+.08*i0.x)*(i0.y>.5?1.:-1.)+i0.z*6.28,r=26.+i0.w*62.;vec3 c=uC+vec3(cos(t)*r,sin(uTime*.23+i0.x*9.)*5.+i0.y*24.,sin(t)*r);float d=i0.y>.5?1.:-1.;vec3 f=vec3(-sin(t),0,cos(t))*d,s=normalize(cross(f,vec3(0,1,0)));float fl=sin(uTime*(5.+3.*i0.x)+i0.w*9.)*smoothstep(-.2,.6,sin(uTime*.35+i0.z*7.));vec3 p=position;float w=abs(p.x);p.y+=fl*w*.42+w*.16-w*w*.10;p.y+=p.x*-.28*d;vP=c+(s*p.x-f*p.z+vec3(0,p.y,0))*.95;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,`in vec3 vP;void main(){vec3 N=vec3(0,1,0);O=vec4(air(vec3(.62)*(ambient(N)+uSunC*.35),vP),1.);}`,{u:this.bu,side:T.DoubleSide});const Bm=new T.Mesh(bg,bm);Bm.frustumCulled=false;Bm.matrixAutoUpdate=false;this.g.solid.add(Bm);this.all.push(Bm);
    /* kırmızı atkı */
    this.sn=12;const sg=new T.BufferGeometry();this.sp=new T.BufferAttribute(new Float32Array(this.sn*2*3),3).setUsage(T.DynamicDrawUsage);this.sno=new T.BufferAttribute(new Float32Array(this.sn*2*3),3).setUsage(T.DynamicDrawUsage);sg.setAttribute('position',this.sp);sg.setAttribute('normal',this.sno);const id=[];for(let i=0;i<this.sn-1;i++){const a=i*2;id.push(a,a+1,a+2,a+2,a+1,a+3)}sg.setIndex(id);const sm=mat('out vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}','in vec3 vP,vN;void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 a=vec3(.50,.022,.03)*(.8+.4*texture(uNoise,vP.xy*3.).g);O=vec4(lit(vP,N,V,a,.85,0.,1.,shadow(vP,N))+a*uSunC*pow(max(dot(-V,uSun),0.),2.)*.7,1.);}',{side:T.DoubleSide});this.scarf=new T.Mesh(sg,sm);this.scarf.frustumCulled=false;this.scarf.position.set(px,oy,pz);this.grp.add(this.scarf);this.scarf.updateMatrixWorld(true);
    this.pl=null;this.view='ana';this.oy=.7;this.op=.16;this.k=0;this.t=0;this.par=[0,0];this.cp=new T.Vector3();this.cl=new T.Vector3()}
  W(r,u,f,o=new T.Vector3()){return o.set(HP.x+RT[0]*r+F[0]*f,this.y+u,HP.z+RT[1]*r+F[1]*f)}
  setPlane(id,paint){if(this.pl){this.pl.dispose(this.ic?this.oda.s:this.g.solid,this.ic?this.oda.sh:this.g.shA)}const p=this.pl=new Plane(id,paint,{self:1,fx:this.g.fx}).shadowInto(this.ic?this.oda.sh:this.g.shA);this.id=id;const s=p.md.size,w=wheelY(p.md);p.gearK=1;for(let i=0;i<10;i++)p.pose(.3,{p:0,r:0,y:0},0,1,0);p.comp=[.1,.1,.1];(this.ic?this.oda.s:this.g.solid).add(p.g);this.yerles();p.mat.uniforms.uLit.value=1}
  /* uçağı bulunduğu yere koy: güvertede pilotun yanına, atölyede tablanın ortasına */
  yerles(){const p=this.pl,s=p.md.size,w=wheelY(p.md);if(this.ic){this.oda.koy(p,w,s);this.pc=p.g.position.clone();this.pc.y=OY[1]+s.y*.40;return}
    const wd=Math.max(0,s.x-14),r=this.pr=2.3+s.x*.42-wd*.08,f=this.pf=32+s.z*.36+wd*.12;this.W(r,-w-.1,f,p.g.position);p.g.rotation.set(0,YAW+.30,0);this.pc=p.g.position.clone();this.pc.y=this.y-w*.55;p.g.updateMatrixWorld(true)}
  /* atölyeye gir ya da güverteye çık */
  gir(v){v=v?1:0;if(this.ic===v||!this.pl)return;const a=this.ic?this.oda:null,b=v?this.oda:null,p=this.pl;(a?a.s:this.g.solid).remove(p.g);(a?a.sh:this.g.shA).remove(p.shg);this.ic=v;(b?b.s:this.g.solid).add(p.g);(b?b.sh:this.g.shA).add(p.shg);this.g.oda=b;this.yerles();this.g.cut=1;this.g.shF=0;this.g.lm1=0;if(v){this.oy=.62;this.op=.13}else this.cik?.()}
  on(v){this.grp.visible=v;for(const a of this.all)a.visible=v;for(const s of this.sh)s.visible=v;if(this.pl)this.pl.show(v);this.vis=v}
  go(v){this.view=v;this.gir(v!=='ana')}
  tick(dt,mx,my,day){this.t+=dt;const c=this.g.cam;this.par[0]+=(mx-this.par[0])*Math.min(1,dt*2);this.par[1]+=(my-this.par[1])*Math.min(1,dt*2);const t=this.t,asp=c.aspect;
    
    /* ana kare: pilotun arkası */
    const vw=innerWidth,port=vw<=760&&innerHeight>vw,nar=clamp((1.5-asp)/.9);
    /* dik telefonda menü alt yarıyı kaplar: pilotun soluna geçip çapraz bakınca uçak da kareye girer */
    const A=port?this.W(this.px-3.7+this.par[0]*.2+Math.sin(t*.21)*.05,2.7+Math.sin(t*.33)*.02,13):this.W(this.px+2.2+this.par[0]*.25+Math.sin(t*.21)*.05-nar*.5,2.35-this.par[1]*.12+Math.sin(t*.33)*.02+nar*.5,16.9-nar*6),L=port?this.W(this.px+11.2+this.par[0]*1.2,-7.2,50):this.W(this.px-.3+this.par[0]*1.4+nar*1.6,3.9-this.par[1]*.8,60);
    if(this.ic){/* atölye karesi: altta kartlar, solda künye durur; uçak kalan boşluğun ortasında */
      const s=this.pl.md.size,O=this.oda,alt=port?.36:.40,fov=port?56:36,ty=Math.tan(fov*Math.PI/360),big=Math.max(s.x,s.z);const R=clamp(Math.max(big*(port?.42:.56)/(ty*Math.min(asp,2.1)*(port?1:.78)),(s.y*.5+1.4)/(ty*(1-alt)))+big*.14,6,O.w*1.32);if(!this.drag){if(port){const h=Math.PI-.5+Math.sin(t*.16)*.30;this.oy+=Math.atan2(Math.sin(h-this.oy),Math.cos(h-this.oy))*Math.min(1,dt*1.2)}else this.oy+=dt*.07}this.oR=this.oR?this.oR+(R-this.oR)*Math.min(1,dt*5):R;const ca=Math.cos(this.op),q=this.oR;c.near=.2;c.position.set(clamp(this.pc.x+Math.sin(this.oy)*ca*q,OY[0]-O.w+1.6,OY[0]+O.w-1.6),clamp(this.pc.y+Math.sin(this.op)*q,OY[1]+.7,OY[1]+O.h-1.7),clamp(this.pc.z+Math.cos(this.oy)*ca*q,OY[2]-O.l+1.6,OY[2]+O.l-1.6));c.up.set(0,1,0);c.fov=fov;c.lookAt(this.pc);this.q1||=new T.Quaternion();c.quaternion.multiply(this.q1.setFromAxisAngle(XA,-Math.atan((port?.10:alt-.08)*ty)));if(!port)c.quaternion.multiply(this.q1.setFromAxisAngle(YA,Math.atan(.17*ty*asp)));c.updateMatrixWorld();return}
    c.near=.25;c.position.copy(A);c.up.set(0,1,0);c.fov=46+nar*12;c.lookAt(L);
    /* atkı rüzgârda */
    const P=this.sp.array,Nn=this.sno.array;for(let i=0;i<this.sn;i++){const u=i/(this.sn-1),w=.045+.02*u,x=.06+u*.62+Math.sin(t*2.1-u*5)*.05*u,y=.79-u*.10+Math.sin(t*3.1-u*7.5)*.075*u,z=.10+u*.16+Math.cos(t*2.6-u*6)*.09*u;for(let k=0;k<2;k++){const j=(i*2+k)*3;P[j]=x;P[j+1]=y+(k?w:-w);P[j+2]=z+(k?.02:0);Nn[j]=-Math.cos(t*2.6-u*6)*.7;Nn[j+1]=.25;Nn[j+2]=1}}this.sp.needsUpdate=this.sno.needsUpdate=true;
    this.pilot.scale.y=1+Math.sin(t*1.25)*.006;this.pilot.updateMatrixWorld(true);c.updateMatrixWorld()}
}
