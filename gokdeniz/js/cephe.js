// Cephe ve çatı ayrıntıları: yakındaki binalara gerçek hacimli balkon, cumba, klima, söve, tente, parapet, baca, güneş kollektörü, su deposu, çanak anten.
// Yerleri city.js'deki cephe karolarıyla aynı kuraldan çıkar; uzaktaki binada parça üretilmez.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {HALF,hash,ground} from './map.js';
const CH=1024,CN=56,DC=128,KN=['kutu','balk','sil'];
/* kutu: arka yüzü yok (duvara bakar); x duvar boyunca, z dışarı, y yukarı; taban ortası sıfır */
function kutu(){const p=[],n=[],id=[],q=(a,b,c,d,N)=>{const i=p.length/3;for(const v of[a,b,c,d]){p.push(...v);n.push(...N)}id.push(i,i+1,i+2,i,i+2,i+3)},x=.5;
  q([-x,0,1],[x,0,1],[x,1,1],[-x,1,1],[0,0,1]);q([x,0,1],[x,0,0],[x,1,0],[x,1,1],[1,0,0]);q([-x,0,0],[-x,0,1],[-x,1,1],[-x,1,0],[-1,0,0]);q([-x,1,1],[x,1,1],[x,1,0],[-x,1,0],[0,1,0]);q([-x,0,0],[x,0,0],[x,0,1],[-x,0,1],[0,-1,0]);q([x,0,0],[-x,0,0],[-x,1,0],[x,1,0],[0,0,-1]);return{p,n,id}}
/* balkon: döşeme kutusu + üç korkuluk yüzü */
function balk(){const g=kutu(),h=.13;for(let i=1;i<g.p.length;i+=3)g.p[i]*=h;g.id.length=30;const q=(a,b,c,d,N)=>{const i=g.p.length/3;for(const v of[a,b,c,d]){g.p.push(...v);g.n.push(...N)}g.id.push(i,i+1,i+2,i,i+2,i+3)},x=.485,z=.96;q([-x,h,z],[x,h,z],[x,1,z],[-x,1,z],[0,0,1]);q([x,h,z],[x,h,0],[x,1,0],[x,1,z],[1,0,0]);q([-x,h,0],[-x,h,z],[-x,1,z],[-x,1,0],[-1,0,0]);return g}
/* silindir: alt yarıçap 1, üst yarıçap 1 */
function sil(){const p=[],n=[],id=[],K=9;for(let i=0;i<=K;i++){const a=i/K*6.28319,c=Math.cos(a)*.5,s=Math.sin(a)*.5;p.push(c,0,s,c,1,s);n.push(c*2,0,s*2,c*2,0,s*2);if(i){const j=i*2;id.push(j-2,j-1,j+1,j-2,j+1,j)}}for(const y of[0,1]){const o=p.length/3;for(let i=0;i<K;i++){const a=i/K*6.28319;p.push(Math.cos(a)*.5,y,Math.sin(a)*.5);n.push(0,y?1:-1,0)}for(let i=1;i<K-1;i++)id.push(o,o+i+1,o+i)}return{p,n,id}}
/* tür: 0 sıva 1 korkuluk 2 camlı balkon 3 cumba 4 klima 5 tente 6 baca 7 kollektör 8 depo 9 çanak 10 söve 11 saksı/dolap 12 havalandırma */
const VS=`in vec3 nrm;in vec4 pA,pB,pC;uniform float uDR;out vec3 vP,vN,vL,vS;flat out vec4 vC;flat out vec3 vX;void main(){float ds=distance(vec3(modelMatrix[3].x+pA.x,pA.y,modelMatrix[3].z+pA.z),uCam),k=smoothstep(uDR,uDR*.86,ds);vec3 s=pB.xyz;s.z*=mix(.02,1.,k);vec3 p=position*s,n=nrm/max(s,vec3(.01));vL=position*s;vS=s;vX=nrm;
  float ct=cos(pB.w),st=sin(pB.w);p=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct);n=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);float c=cos(pA.w),q=sin(pA.w);vP=vec3(p.x*c-p.z*q+modelMatrix[3].x+pA.x,p.y+pA.y,p.x*q+p.z*c+modelMatrix[3].z+pA.z);vN=vec3(n.x*c-n.z*q,n.y,n.x*q+n.z*c);vC=pC;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(k<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
export class Cephe{
  constructor(g,city,PAL){this.g=g;this.city=city;this.R=480;this.cells=new Map();this.fac=city.uf.uFac.value.image.data;this.u={uDR:city.uf.uDet};this.G=[kutu(),balk(),sil()].map(q=>({p:new T.Float32BufferAttribute(q.p,3),n:new T.Float32BufferAttribute(q.n,3),id:new T.BufferAttribute(new Uint16Array(q.id),1)}));this.sph=new T.Sphere();this.n=0;
    this.m=mat(VS,`in vec3 vP,vN,vL,vS;flat in vec4 vC;flat in vec3 vX;
${PAL}
void main(){vec3 P=vP,N=normalize(vN),V=uCam-P;float ds=length(V);V/=ds;if(!gl_FrontFacing)N=-N;float px=ds/uRes.y*1.35;int tf=int(vC.x+.5),t=tf&31;float sd=vC.y,cl=fract(vC.z/255.*7.31+sd*.137),rn=vC.w/255.;vec3 base=((tf&64)>0?yal(cl):pal(cl,(tf&32)>0?1.:0.))*(.62+.34*fract(sd*.713));vec4 ns=texture(uNoise,P.xz/23.+P.y/19.);
  vec3 a=base,em=vec3(0);float R=.86,m=0.,ao=1.;float k=smoothstep(.5,.06,px);vec3 L=vL;float u=abs(vX.x)>.5?L.z:L.x;bool yan=abs(vX.y)<.5;
  if(t==0){a*=.86+.26*ns.a;a*=1.-.30*smoothstep(.5,.75,texture(uNoise,vec2(u*.7,P.y*.05)+sd).r);if(vX.y>.5)a=mix(a,vec3(.33,.32,.30),.6);}
  else if(t==1){bool rail=L.y>.135*vS.y&&yan;if(!rail){a=mix(base,vec3(.46,.44,.41),.7)*(vX.y<-.5?.62:.95);ao=vX.y<-.5?.6:1.;}else{float c=fract(sd*.417);float yy=L.y/vS.y;if(c<.42){float b=min(abs(fract(u/.125)-.5)*.125,1.);float ln=smoothstep(.012+px*.35,.012-px*.35,b);ln=mix(.32,ln,smoothstep(.10,.025,px));ln=max(ln,max(step(.93,yy),step(yy,.20)));if(ln<ign(gl_FragCoord.xy))discard;a=mix(vec3(.035),vec3(.30,.30,.29),step(.28,c));R=.5;m=.3;}else if(c<.60){a=vec3(.13,.17,.18);R=.08;m=.3;if(yy>.93){a=vec3(.42);R=.35;}}else{a=mix(base*1.08,vec3(.56,.54,.50),step(.8,c));a*=.88+.2*ns.a;if(yy>.92)a*=1.12;}}
    if(rail&&fract(sd*.77+rn*3.)>.72&&gl_FrontFacing&&L.z>vS.z*.9){float x=u/.55,i=floor(x);float h=hash2(ivec2(int(i)+40,int(vC.w)),int(sd));if(h>.5&&L.y>vS.y*.42&&abs(fract(x)-.5)<.42){vec3 cc=.5+.5*cos(6.283*(h*5.+vec3(0,.33,.67)));a=mix(vec3(.55),cc*.55,.6);R=.95;m=0.;}}}
  else if(t==2||t==3){float W=abs(vX.x)>.5?vS.z:vS.x;bool cam=false;if(yan){float n=max(1.,floor(W/(t==2?.78:.95)+.5)),b=W/n,f=fract(L.x/b+.5*mod(n,2.));if(abs(vX.x)>.5)f=fract(L.z/b);float y0=t==2?.98:.72,y1=vS.y-(t==2?.34:.48);float e=min(min(f,1.-f)*b-.055,min(L.y-y0,y1-L.y));float w=smoothstep(-px*.5,px*.5,e);vec3 wc=mix(vec3(.60),vec3(.20,.12,.07),t==3?step(.5,fract(sd*.31)):0.);a=t==3?base*vec3(1.12,1.05,.98):base*1.04;a*=.88+.2*ns.a;if(L.y>y0-.1&&L.y<y1+.1)a=mix(a,wc,k);a=mix(a,vec3(.035,.045,.052),w);R=mix(.8,.07,w);float on=step(hash2(ivec2(int(vC.w),int(vC.z)),int(sd)),.32);em=vec3(1.,.70,.38)*w*on*uLamp*.30;if(L.y<.14||L.y>vS.y-.13)a=mix(a,vec3(.58,.56,.52),.7*k);}else a=vX.y<0.?base*.6:vec3(.36,.35,.33);}
  else if(t==4){a=vec3(.62,.62,.59)*(.8+.3*ns.a);R=.5;if(vX.z>.5){vec2 q=vec2(L.x+vS.x*.14,L.y-vS.y*.5);float r=length(q),R0=vS.y*.41;float d=smoothstep(R0+px,R0-px,r);a=mix(a,vec3(.07)+.10*step(.5,fract(r*22.))*k,d);}else if(yan)a*=mix(1.,.7+.3*step(.5,fract(L.y*22.)),k);}
  else if(t==5){vec3 c1=rn<.3?vec3(.23,.050,.045):rn<.5?vec3(.055,.095,.155):rn<.68?vec3(.060,.125,.085):rn<.85?vec3(.33,.27,.17):vec3(.13);a=mix(c1,vec3(.47,.45,.40),step(.5,fract(L.x/.62))*step(.4,fract(rn*7.)));a*=.82+.3*ns.a;R=.95;}
  else if(t==6){float r=rn;a=r<.45?mix(vec3(.23,.115,.08),vec3(.30,.16,.11),ns.a):base*.9;if(r<.45){vec2 g=vec2(u/.24+.5*mod(floor(L.y/.08),2.),L.y/.08);a*=1.-.35*k*smoothstep(.4,.5,max(abs(fract(g.x)-.5),abs(fract(g.y)-.5)*.9))*smoothstep(.05,.01,px);}a*=mix(1.,.35,smoothstep(vS.y-.5,vS.y,L.y));if(vX.y>.5)a=vec3(.02);}
  else if(t==7){if(vX.y>.5||vX.z>.5){vec2 g=vec2(L.x/.98,L.z/.98);float l=max(smoothstep(.45-px*.5,.48,abs(fract(g.x+.5)-.5)),0.);a=mix(vec3(.020,.028,.055),vec3(.45),l*k);R=.10;m=.2;}else a=vec3(.42);}
  else if(t==8){a=rn<.55?vec3(.66,.66,.63):rn<.8?vec3(.13,.28,.45):vec3(.44,.45,.46);a*=.85+.2*ns.a;R=.42;m=rn>.8?.7:0.;a*=mix(1.,.86+.14*step(.5,fract(L.y*3.)),k);}
  else if(t==9){a=vec3(.56,.55,.52);R=.6;}
  else if(t==10){a=mix(base*1.18,vec3(.50,.47,.41),.45)*(.74+.40*ns.a);a*=1.-.25*smoothstep(.45,.7,texture(uNoise,vec2(u*2.1,P.y*.4)+sd).r);}
  else if(t==11){a=rn<.5?vec3(.33,.34,.33):vec3(.30,.15,.09);}
  else{a=vec3(.42,.43,.44)*(.82+.3*ns.a);R=.45;m=.5;if(yan)a*=mix(1.,.55+.45*step(.5,fract(L.y*9.)),k);}
  if(yan&&t<5&&t!=1)ao*=mix(.62,1.,smoothstep(0.,.5,L.z+step(.5,vX.z)));{float s=scar(P);a*=1.-s*.94;em*=1.-s;R=mix(R,1.,s);m*=1.-s;}
  R=mix(R,R*.5,uWet*smoothstep(.4,.9,N.y));a*=1.-uWet*.22;O=vec4(air(lit(P,N,V,a,R,m,ao,shadow(P,N)*cloudSh(P))+em*step(.02,uLamp),P),1.);}`,{u:this.u,side:T.DoubleSide});
    this.ms=mat(VS,'in vec3 vP,vN,vL,vS;flat in vec4 vC;flat in vec3 vX;void main(){O=vec4(1);}',{u:this.u,colorWrite:false,side:T.DoubleSide})}
  /* parçanın bütün bina parçaları tek seferde 128 m karelere dağıtılır */
  bol(c){if(c.dk)return c.dk;const D=c.dk=Array.from({length:64},()=>[]);for(let k=0;k<c.n;k++){const x=c.a[k*4]/32-64,z=c.a[k*4+1]/32-64;D[Math.min(7,Math.max(0,z/DC|0))*8+Math.min(7,Math.max(0,x/DC|0))].push(k)}return D}
  /* sokağa inen çıkmalara çarpma */
  hit(x,y,z,r){for(let j=Math.floor((z-3+HALF)/DC);j<=Math.floor((z+3+HALF)/DC);j++)for(let i=Math.floor((x-3+HALF)/DC);i<=Math.floor((x+3+HALF)/DC);i++){const o=this.cells.get(j*1024+i);if(o)for(const a of o.alt){const dx=x-a[0],dz=z-a[1];if(dx>9||dx<-9||dz>9||dz<-9||y<a[5]-1.1||y>a[6]+.3)continue;const c=Math.cos(a[2]),s=Math.sin(a[2]),u=Math.abs(dx*c+dz*s),v=-dx*s+dz*c;if(u<a[3]+r&&v>-1&&v<a[4]+r)return 1}}return 0}
  uret(c,s){const alt=[],L=this.bol(c)[s],Q=[[],[],[]],F=this.fac;
    for(const k of L){const j=k*4,ax=c.a[j]/32-64,az=c.a[j+1]/32-64,y=c.a[j+2]/64-120,an=c.a[j+3]/65535*Math.PI*2,w=c.b[j]/64,d=c.b[j+1]/64,h=c.b[j+2]/64,rh=c.b[j+3]/64,s0=c.c[j],cik=s0>7,st=s0&7,sd=c.c[j+1],cb=c.c[j+2],op=c.op[k],cs=Math.cos(an),sn=Math.sin(an);
      const fl=(st===1?32:0)|(st===6?64:0),R=q=>hash(k*7+q,c.ci*61+c.cj,s+9);
      /* yerel (x,z) → parça */
      const put=(g,x,Y,z,fi,sx,sy,sz,t,rn=R(x*9+Y|0),til=0,wy)=>Q[g].push(ax+x*cs-z*sn,y+Y,az+x*sn+z*cs,wy??an+fi,sx,sy,sz,til,t|fl,sd,cb,(rn*255)|0);
      if(st!==3&&h>4){const gy=cik||st===2?0:3.5,fh=st===2?3.7:3.05,nf=Math.floor((h-gy-(rh?.2:.4))/fh+.12);
        if(st!==2)for(let f=0;f<4;f++){if(!(op>>f&1))continue;const lw=f===0||f===2,W=lw?w:d,E=(lw?d:w)/2,fi=[0,-Math.PI/2,Math.PI,Math.PI/2][f],nb=Math.max(1,Math.floor(W/3.05+.5)),bw=W/nb;if(W<3.4)continue;
          /* cephe üstündeki nokta: u duvar boyunca, e duvardan dışarı */
          const at=(u,e)=>{const v=u-W/2,o=E+e;return f===0?[v,o]:f===1?[o,-v]:f===2?[-v,-o]:[-o,v]},P=(g,u,Y,sx,sy,sz,t,rn,til,e=-.02)=>{const q=at(u,e);if(Y<9&&(t===1||t===2||t===3||t===5)){/* yokuşta sokağa kadar alçalan tente takılmaz, alçalan balkon ve çıkma katıdır */const v=at(u,e+sz*.7),X=c.x+ax+v[0]*cs-v[1]*sn,Z=c.z+az+v[0]*sn+v[1]*cs,b=y+Y-ground(X,Z);if(t===5){if(b<2.35)return}else if(b<1.95&&b+sy>.3)alt.push([c.x+ax+q[0]*cs-q[1]*sn,c.z+az+q[0]*sn+q[1]*cs,an+fi,sx/2,sz,y+Y,y+Y+sy])}put(g,q[0],Y,q[1],fi,sx,sy,sz,t,rn,til)};
          const ort=op>>4&1&&(op>>5&3)===f; /* bu yüzü çıkma örtüyor */
          if(st===1&&!cik)for(let q=1;q<=Math.min(nf,7);q++)P(0,W/2,gy+q*fh-.12,W+.2,.16,.20,10,.5);
          if(!ort)for(let q=0;q<nf;q++)for(let b=0;b<nb;b++){let t=F[(((sd>>3)&7)*8+(q&7))*64+(sd&7)*8+(b&7)];if((st===1||st===6)&&t===2)t=1;if(W<4.5)t=t?4:0;const u=(b+.5)*bw,Y=gy+q*fh;
            if(t===2)P(1,u,Y-.13,Math.min(bw-.16,2.75),1.12,1.18,1,R(b*3+q));else if(t===7)P(0,u,Y-.1,bw-.10,fh,1.12,2,R(b+q*7));else if(t===5)P(0,u,Y,bw-.12,fh,.72,3,R(b+q*5));else if(t===6)P(0,u+.2,Y+.14,.86,.58,.34,4,R(b));
            else if(t&&(st===1||(sd&3)===1))P(0,u,Y+(t===4?1.14:.80),t===3?bw*.84:t===4?.8:1.42,.07,.17,10,.5)}
          if(!cik&&!rh&&nf>1&&sd%5===2)P(0,.35,.2,.13,h-.3,.14,11,.2);
          if(!cik&&st<5&&(st===1||sd*.291%1>.38))for(let b=0;b<nb;b++)if(R(b+f*9)<.42)P(0,(b+.5)*bw,2.62,bw*.92,.05,1.35,5,R(b+f),.30);}
        /* parapet */
        if(!rh&&w>5&&!cik){const ph=st===2?1.2:.85;for(const[x,z,fi,l]of[[0,d/2-.2,0,w],[w/2-.2,0,-Math.PI/2,d],[0,-d/2+.2,Math.PI,w],[-w/2+.2,0,Math.PI/2,d]])put(0,x,h-.05,z,fi,l,ph,.22,0,.5)}}
      if(cik||h<4&&st!==3)continue;const A=w*d;
      if(rh>.6&&st!==3){const n=1+(R(1)*Math.min(3,A/90)|0);for(let q=0;q<n;q++){const x=(R(q+2)-.5)*(w-d*.7),z=(R(q+6)-.5)*d*.62,Y=h+rh*(1-Math.abs(z)/(d/2))-.4;put(0,x,Y,z,0,.62,1.35+R(q)*.6,.62,6,R(q+11))}
        if(R(20)<.45){const z=(R(21)-.5)*d*.4;put(2,(R(22)-.5)*w*.5,h+rh*(1-Math.abs(z)/(d/2))+.5,z,0,.85,.10,.85,9,.3,1.0,.5)}}
      else if(rh<.6){const n=Math.min(st===3?14:9,2+A/(st===3?160:55)|0);for(let q=0;q<n;q++){const x=(R(q+30)-.5)*(w-2.4),z=(R(q+45)-.5)*(d-2.4),t=R(q+60),Y=h-.02;if(w<5||d<5)break;
          if(st===2||st===3){if(t<.6)put(0,x,Y,z-.8,0,1.8+t*3,1.3+t,1.7,12,t);else put(2,x,Y,z,0,.9,.9+t,.9,12,t)}
          else if(t<.34){put(0,x,Y+.35,z,0,2.0,.07,1.75,7,t,-.0+.62,0);const c2=2.1;put(2,x+c2*.5-1.05,Y+1.42,z-.12,0,.5,.55,.5,8,.2,0,0);put(2,x+.6,Y+1.42,z-.12,0,.5,.55,.5,8,.2,0,0);put(0,x,Y+1.42,z-.36,0,1.95,.46,.46,8,.2,0,0)}
          else if(t<.50)put(2,x,Y,z,0,1.25,1.35,1.25,8,R(q+70));else if(t<.68)put(0,x,Y,z,0,.55,1.25,.55,6,.6+t*.3);else if(t<.84)put(2,x,Y+.8,z,0,.9,.10,.9,9,.3,1.0,.5+t);else put(0,x,Y,z,0,.95,.72,.42,4,t)}}}
    const o={c,alt,x:c.x,z:c.z,cx:c.x+(s&7)*DC+DC/2,cz:c.z+(s>>3)*DC+DC/2,L:[],n:0};
    Q.forEach((q,g)=>{const n=q.length/12;if(!n)return;const A=new Float32Array(n*4),B=new Float32Array(n*4),C=new Uint8Array(n*4);for(let i=0;i<n;i++)for(let e=0;e<4;e++){A[i*4+e]=q[i*12+e];B[i*4+e]=q[i*12+4+e];C[i*4+e]=q[i*12+8+e]}
      const G=new T.InstancedBufferGeometry(),b=this.G[g];G.setAttribute('position',b.p);G.setAttribute('nrm',b.n);G.setIndex(b.id);G.setAttribute('pA',new T.InstancedBufferAttribute(A,4));G.setAttribute('pB',new T.InstancedBufferAttribute(B,4));G.setAttribute('pC',new T.InstancedBufferAttribute(C,4));G.instanceCount=n;const m=new T.Mesh(G,this.m),h=new T.Mesh(G,this.ms);for(const e of[m,h]){e.frustumCulled=false;e.matrixAutoUpdate=false;e.matrixWorld.identity().setPosition(c.x,0,c.z);e.visible=false}h.layers.enable(1);this.g.solid.add(m);this.g.shA.add(h);o.L.push([m,h]);o.n+=n});this.n+=o.n;return o}
  sil(k){const o=this.cells.get(k);for(const[m,h]of o.L){this.g.solid.remove(m);this.g.shA.remove(h);m.geometry.dispose()}this.n-=o.n;this.cells.delete(k)}
  tick(p,all){const R=this.R,cy=this.city,i0=Math.floor((p.x-R+HALF)/DC),i1=Math.floor((p.x+R+HALF)/DC),j0=Math.floor((p.z-R+HALF)/DC),j1=Math.floor((p.z+R+HALF)/DC);let best=null,made=0;const T0=[];
    if(p.y<R+500)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*1024+i;if(this.cells.has(k))continue;const d=Math.hypot((i+.5)*DC-HALF-p.x,(j+.5)*DC-HALF-p.z);if(d>R+90)continue;const ch=cy.ch.get((j>>3)*CN+(i>>3));if(!ch||!ch.me)continue;T0.push([d,k,ch,(j&7)*8+(i&7)])}
    if(T0.length){T0.sort((a,b)=>a[0]-b[0]);const n=all?999:2,t0=performance.now();for(const[,k,ch,s]of T0){if(made++>=n||made>1&&!all&&performance.now()-t0>1.5)break;this.cells.set(k,this.uret(ch,s))}}
    for(const[k,o]of this.cells){const d=Math.hypot(o.cx-p.x,o.cz-p.z);if(d>R+260||cy.ch.get(o.c.cj*CN+o.c.ci)!==o.c){this.sil(k);continue}const v=d<R+95&&this.g.sees(o.cx,p.y>200?40:60,o.cz,150);for(const[m]of o.L)m.visible=v}}
  shadowSet(i,f,r){for(const o of this.cells.values()){const v=!i&&Math.hypot(o.cx-f.x,o.cz-f.z)<r*1.2+90;for(const[,h]of o.L)h.visible=v}}
}
