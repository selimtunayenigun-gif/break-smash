// Arazi: iç içe geometri kliphalkaları (geometry clipmaps). Rengi uydu görüntüsünden, yakındaki sokakları zemin haritasından alır; üstüne yakın plan dokusu harmanlanır.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {M,N,SN,CELL,AIRPORTS} from './map.js';
const RN=10;
export class Terrain{
  constructor(g,zem){this.g=g;
    const h=new Uint16Array(N*N);for(let i=0;i<h.length;i++)h[i]=T.DataUtils.toHalfFloat(M.H[i]);
    const ht=new T.DataTexture(h,N,N,T.RedFormat,T.HalfFloatType);ht.minFilter=ht.magFilter=T.LinearFilter;ht.needsUpdate=true;U.uHeight.value=ht;/* karta yüklenince işlemci belleğindeki kopya bırakılır */ht.onUpdate=()=>{ht.image={width:N,height:N,data:null};ht.onUpdate=null};
    const gt=new T.DataTexture(M.G,N,N,T.RGBAFormat,T.UnsignedByteType);gt.minFilter=T.LinearMipmapLinearFilter;gt.magFilter=T.LinearFilter;gt.generateMipmaps=true;gt.anisotropy=8;gt.needsUpdate=true;U.uGround.value=gt;
    const st=new T.DataTexture(M.S,SN,SN,T.RedFormat,T.UnsignedByteType);st.minFilter=T.LinearMipmapLinearFilter;st.magFilter=T.LinearFilter;st.generateMipmaps=true;st.unpackAlignment=1;st.needsUpdate=true;U.uShore.value=st;
    const sat=new T.Texture(M.sat);sat.colorSpace=T.SRGBColorSpace;sat.flipY=false;sat.minFilter=T.LinearMipmapLinearFilter;sat.magFilter=T.LinearFilter;sat.generateMipmaps=true;sat.anisotropy=8;sat.needsUpdate=true;U.uSat.value=sat;sat.onUpdate=()=>{sat.onUpdate=null;M.sat?.close?.();M.sat=null};
    const runs=[];for(const a of AIRPORTS)for(const r of a.runs)runs.push(r);this.runs=runs;
    this.u={uGround:U.uGround,uHeight:U.uHeight,uSat:U.uSat,uShore:U.uShore,uCR:{value:7500},...zem.u,uRun:{value:Array.from({length:RN},(_,i)=>{const r=runs[i];return r?new T.Vector4(r.x,r.z,Math.cos(r.a),Math.sin(r.a)):new T.Vector4(1e7,1e7,1,0)})},uRunS:{value:Array.from({length:RN},(_,i)=>runs[i]?new T.Vector2(runs[i].l,runs[i].w):new T.Vector2(1,1))}};
    this.m=mat(`out vec3 vP;flat out float vL;void main(){float s=modelMatrix[0][0];vec2 c=modelMatrix[3].xz;vec2 g=position.xz;float n=modelMatrix[1][1];
  vec2 e=abs(g)/(n*.5);float k=smoothstep(.72,.95,max(e.x,e.y));vec2 w=c+g*s;vec2 f=mod(g,2.);w-=f*s*k;float h=hgt(w);vL=s;if(s>40.)h=max(h,.35);vP=vec3(w.x,h,w.y);
  vec2 a=abs(w)-SZ*.5;float o=max(a.x,a.y);if(o>0.)vP.y=mix(vP.y,max(vP.y,0.)*.4,smoothstep(0.,6000.,o));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
`in vec3 vP;flat in float vL;uniform vec4 uRun[${RN}];uniform vec2 uRunS[${RN}];uniform float uCR;uniform sampler2D uC0,uC1,uC2,uC3,uC4;uniform vec4 uCL[5];
float ln(float d,float w,float a){return smoothstep(w+a,w-a,abs(d));}
void main(){vec3 P=vP;vec2 p=P.xz;vec3 V=uCam-P;float ds=length(V);V/=ds;vec4 G=grd(p);float sd=shr(p);if(vL>40.&&sd>0.)discard;
  float e=max(CELL2,ds*.004);vec3 N=normalize(vec3(hgt(p-vec2(e,0))-hgt(p+vec2(e,0)),2.*e,hgt(p-vec2(0,e))-hgt(p+vec2(0,e))));float sl=N.y;
  vec4 n1=texture(uNoise,p/37.),n2=texture(uNoise,p/410.),n3=texture(uNoise,p/7.3);float px=ds/uRes.y*1.4/max(abs(V.y),.12);
  float vg=G.g,ur=sat(G.b*2.4),nr=smoothstep(3200.,500.,ds),cn=smoothstep(700.,120.,ds);
  /* uydu rengi + yakın plan dokusu: ot, çalı, orman altı, kaya, kum */
  vec3 S=satc(p);{/* uydu görüntüsü yakından keskinleşir */float ys=smoothstep(9000.,2500.,ds);if(ys>0.){vec3 bl=satl(p,2.2);S=max(S+(S-bl)*.85*ys,S*.45);}}vec3 a=S*mix(1.,.70+.34*n1.r+.26*n1.g,nr);float f=smoothstep(.45,.72,vg+(n1.a-.5)*.3),R=.93;
  vec4 n4=texture(uNoise,p/97.),n5=texture(uNoise,p/1.9);vec3 gr=mix(vec3(.050,.078,.020),vec3(.150,.140,.052),sat(n1.a*.8+n3.r*.6-.35)),so=mix(vec3(.185,.118,.068),vec3(.27,.205,.13),n3.a);gr=mix(gr,vec3(.215,.180,.082),smoothstep(.48,.74,n4.g)*.75);/* kuru ot */so=mix(so,vec3(.155,.075,.042),smoothstep(.55,.8,n4.r)*.6);/* kızıl toprak */so*=mix(1.,.62+.76*n5.g,cn);gr*=mix(1.,.55+.9*n5.r,cn);vec3 cl=mix(so,gr,smoothstep(.10,.34,vg+n1.r*.2-.06+(n4.a-.5)*.42+(n3.b-.5)*.22));/* patika ve çıplak toprak lekeleri */cl=mix(cl,so*1.12,smoothstep(.030,.008,abs(n4.b-.5))*.7*smoothstep(90.,320.,ds));
  a=mix(a,mix(S,cl,.55)*(.70+.6*n3.g),cn*(1.-ur)*.8);
  /* orta mesafe: tarla lekesi, çalı kümesi, patika; havadan bulanık durmasın */
  {float om=smoothstep(5200.,1400.,ds)*(1.-cn)*(1.-ur)*(1.-smoothstep(.55,.8,vg));if(om>0.){vec4 k3=texture(uNoise,p/173.+.31);float ca=smoothstep(.60,.70,n1.a*.55+k3.g*.45)*smoothstep(.02,.16,vg+.06);vec3 ot=S*(.72+.36*n1.g+.22*n4.a);ot=mix(ot,mix(S,cl,.42)*(.80+.4*n1.r),.6);ot=mix(ot,vec3(.040,.055,.020),ca*.72);ot=mix(ot,so*1.05,smoothstep(.018,.006,abs(k3.b-.5))*.55);a=mix(a,ot,om*.85);}}
  float rk=smoothstep(.84,.68,sl+(n1.r-.5)*.16)*(1.-ur);a=mix(a,mix(vec3(.21,.185,.15),vec3(.33,.30,.255),n1.r),rk*.8);
  vec2 bn=(vec2(texture(uNoise,p/61.+vec2(.004,0)).r,texture(uNoise,p/61.+vec2(0,.004)).r)-texture(uNoise,p/61.).r)*mix(3.,9.,f);N=normalize(N-vec3(bn.x,0,bn.y)*smoothstep(4000.,300.,ds)*(1.-ur*.8));
  float ao=1.-f*.30*smoothstep(.6,.3,n1.b)*nr;float fo=smoothstep(.50,.78,vg)*smoothstep(420.,1300.,ds)*(1.-ur*.7);{vec4 k1=texture(uNoise,p/83.),k2=texture(uNoise,p/83.+vec2(.09,.05));a*=1.-fo*(.62-.75*smoothstep(.35,.7,k1.a));N=normalize(N+vec3(k1.a-k2.a,0.,k1.r-k2.r)*fo*1.1);}
  float bch=smoothstep(-24.,-7.,sd)*smoothstep(4.5,1.8,P.y),snd=smoothstep(.17,.25,dot(satl(p,1.),vec3(.4,.45,.15)))*(1.-ur);{vec4 rk2=texture(uNoise,p/5.1);vec3 kum=mix(S,vec3(.40,.345,.25),.7)*(.85+.3*n1.g),kaya=mix(vec3(.085,.080,.072),vec3(.24,.225,.20),smoothstep(.30,.75,rk2.r*.6+n3.g*.4))*mix(.55,1.,smoothstep(-6.,-13.,sd));a=mix(a,mix(kaya,kum,snd),bch*.85);}
  /* ayak dibi: ot tutamları, sap sap; toprakta iri tane */
  {float ck=smoothstep(42.,7.,ds)*(1.-ur)*(1.-bch*.6);if(ck>0.){vec2 e=vec2(.004,0);vec2 q=p/3.7,q2=mat2(.788,.616,-.616,.788)*p/2.3;float h0=texture(uNoise,q).r*.6+texture(uNoise,q2).g*.4,hx=texture(uNoise,q+e).r*.6+texture(uNoise,q2+e).g*.4,hz=texture(uNoise,q+e.yx).r*.6+texture(uNoise,q2+e.yx).g*.4,ot=smoothstep(.30,.72,h0+(n1.g-.5)*.25);a*=mix(1.,.50+.98*ot,ck*.8);a=mix(a,a*vec3(1.12,1.06,.72),ck*smoothstep(.62,.85,h0)*.6);N=normalize(N+vec3(h0-hx,0.,h0-hz)*ck*2.2);ao*=mix(1.,.72+.4*ot,ck*.6);}}
  /* zemin haritası: üç katman, içten dışa */
  vec4 cm=vec4(0);float w=0.,rd=0.;vec2 bmp=vec2(0);{vec2 q=(p-uCL[2].xy)/uCL[2].z;float k=smoothstep(.98,.80,max(abs(q.x),abs(q.y)))*uCL[2].w;vec4 t=texture(uC2,q*.5+.5);cm=t;w=k;
    q=(p-uCL[1].xy)/uCL[1].z;k=smoothstep(.98,.78,max(abs(q.x),abs(q.y)))*uCL[1].w;t=texture(uC1,q*.5+.5);cm=mix(cm,t,k);w=max(w,k);
    q=(p-uCL[0].xy)/uCL[0].z;k=smoothstep(.98,.72,max(abs(q.x),abs(q.y)))*uCL[0].w*smoothstep(1500.,900.,ds);t=texture(uC0,q*.5+.5);cm=mix(cm,t,k);w=max(w,k);
    q=(p-uCL[3].xy)/uCL[3].z;k=smoothstep(.98,.70,max(abs(q.x),abs(q.y)))*uCL[3].w;if(k>0.){t=texture(uC3,q*.5+.5);cm=mix(cm,t,k);w=max(w,k);}
    q=(p-uCL[4].xy)/uCL[4].z;k=smoothstep(.98,.75,max(abs(q.x),abs(q.y)))*uCL[4].w;if(k>0.){t=texture(uC4,q*.5+.5);cm=mix(cm,t,k);w=max(w,k);}}
  {float u=max(ur,sat(cm.a*1.5));float k=w*mix(.55,1.,u)*(1.-cn*(1.-u)*.75);a=mix(a,cm.rgb*cm.rgb*mix(1.,.86+.28*n3.g,cn),k*(1.-rk*.7));rd=cm.a*w;R=mix(R,.84,rd);{/* yakın plan: asfalt ve beton agregası, ışığı kıran pürüz */float yk=smoothstep(18.,4.,ds)*w*u;if(yk>0.){vec2 q=p*2.9,e=vec2(.0045,0);vec4 t4=texture(uNoise,q);float h0=t4.g,h1=texture(uNoise,q+e).g,h2=texture(uNoise,q+e.yx).g,t0=t4.a;a*=mix(1.,(.80+.40*h0)*(.92+.16*t0),yk*.8);bmp=vec2(h1-h0,h2-h0)*yk*1.1;}
      /* boş alan: kilit parke, büyük plaka, bazalt küp taş; yer yer değişir, çimene taşmaz */float ps=u*w*sat(1.-rd*1.6)*(1.-rk)*smoothstep(90.,45.,ds)*smoothstep(.0,.03,cm.r-cm.g*.985);if(ps>0.){/* döşeme türü ada ada değişir, sınırı düz */float tp=hash2(ivec2(floor(mat2(.94,.34,-.34,.94)*p/vec2(46.,34.)))+6000,9)*.5+.3;vec2 b=tp<.50?vec2(.40,.20):tp<.60?vec2(1.20,.80):vec2(.22,.22);vec2 g=p/b;g.x+=.5*mod(floor(g.y),2.);vec2 ff=abs(fract(g)-.5)*b,jw=vec2(.5*b.x,.5*b.y)-ff;float jd=smoothstep(.014+px*.6,.004,min(jw.x,jw.y))*smoothstep(b.y*.55,b.y*.12,px),hs=hash2(ivec2(floor(g))+70000,3);vec3 tc=tp<.50?mix(vec3(1.05,.99,.93),vec3(1.10,.88,.76),step(.55,n4.g)):tp<.60?vec3(1.16,1.14,1.08):vec3(.78,.79,.82);float tf=smoothstep(b.y*.7,b.y*.2,px);a*=mix(vec3(1),tc*mix(1.,.84+.32*hs,tf),ps);a*=1.-.52*jd*ps;}}ao=mix(ao,1.,rd)*mix(1.,.66,ur*sat(1.-rd*.4));N=normalize(mix(N,vec3(0,1,0),.35*u*w)-vec3(bmp.x,0.,bmp.y));}
  /* gece: sokak lambaları, uzakta ana yolların sarı izi ve mahalle ışıkları */
  float glow=0.;if(uLamp>.05){vec2 c=p/29.,i=floor(c);vec2 o=(vec2(hash2(ivec2(i)+4000,1),hash2(ivec2(i)+4000,2))*.6+.2-fract(c))*29.;float l=dot(o,o),nb=smoothstep(9.,2.5,px);float far=smoothstep(26.,8.,G.a*127.5)*.55;glow=mix(max(rd*.55,far),rd*(.16+2.2*exp(-l*.016)),nb)+ur*(1.-rd)*mix(.13,.05,nb);glow+=ur*(1.-nb)*step(.90,hash2(ivec2(floor(p/17.))+4000,3))*smoothstep(18.,5.,px)*1.1;}
  /* pistler */
  for(int k=0;k<${RN};k++){vec2 q=p-uRun[k].xy;q=vec2(q.x*uRun[k].z+q.y*uRun[k].w,-q.x*uRun[k].w+q.y*uRun[k].z);vec2 s=uRunS[k],b=abs(q);float o=max(b.x-s.x-60.,b.y-s.y-7.);if(o>60.)continue;
    float r=smoothstep(px,-px,o);if(r>0.){vec3 c=asfalt(p,mod(q.y+300.,7.5)-3.75,q.x+4000.,9.,px,floor(q.y/7.5)+60.).rgb*1.12;/* derz, lastik izi */c*=1.-.35*smoothstep(.05+px*.5,.0,abs(mod(q.y+300.,7.5)-3.75))*smoothstep(1.,.2,px);{float rz=exp(-pow((b.x-s.x*.76)/190.,2.));float st=texture(uNoise,vec2(q.x*.0021,q.y*.31)).r;c*=1.-.72*rz*smoothstep(.36,.66,st+.16*exp(-pow((b.y-3.2)/2.2,2.)))*smoothstep(13.,6.,b.y);}float w=ln(b.y-s.y*.93,.45,px);w=max(w,ln(q.y,.4,px)*step(.42,fract(q.x/60.))*step(b.x,s.x-140.));
      w=max(w,step(abs(b.x-s.x+45.),18.)*step(b.y,s.y*.82)*smoothstep(.5+px*.3,.5-px*.3,abs(fract(b.y/3.6)-.5)*2.));w=max(w,step(abs(b.x-s.x+330.),24.)*step(abs(b.y-s.y*.4),4.));w=max(w,step(abs(b.x-s.x+185.),12.)*step(abs(b.y-s.y*.4),1.8));w*=step(b.x,s.x);
      c=mix(c,vec3(.72)*(.8+.3*n1.r),w*.9);a=mix(a,c,r);R=mix(R,.8,r);ao=1.;N=mix(N,vec3(0,1,0),r);
      vec2 e2=vec2(abs(fract(q.x/60.+.5)-.5)*60.,b.y-s.y-1.);glow=mix(glow,0.,r)+r*exp(-dot(e2,e2)*.35)*14.*step(b.x,s.x+2.);}}
  R=mix(R,.25,uWet*(.35+.65*smoothstep(.45,.6,n2.r))*smoothstep(.9,.99,N.y)*max(rd,.25));a*=1.-uWet*.35;
  if(sd>-4.){a*=mix(1.,.55,smoothstep(-4.,1.,sd));R=mix(R,.4,smoothstep(-4.,0.,sd));}
  float sh=shadow(P,N)*cloudSh(P);vec3 c=lit(P,N,V,a,R,0.,ao,sh);c+=uLamp*glow*vec3(1.,.62,.28)*.16;
  /* ıslak yolda vitrin ve lamba ışıklarının uzayan yansıması */
  if(uWet>.05&&uLamp>.05&&ds<320.&&rd>.05){vec3 Q=reflect(-V,normalize(N+vec3(n2.r-.5,0.,n2.g-.5)*.05));float f=.03+.97*pow(1.-max(dot(N,V),0.),5.),z=atan(Q.z,Q.x),s1=smoothstep(.50,.72,texture(uNoise,vec2(z*1.35+(P.x+P.z)*.0006,.21)).r),s2=smoothstep(.52,.74,texture(uNoise,vec2(z*2.1-(P.x-P.z)*.0005,.67)).g);c+=uLamp*uWet*rd*f*exp(-max(Q.y,0.)*6.)*(vec3(1.,.66,.34)*(.10+1.1*s1)+vec3(.80,.88,1.)*.75*s2)*smoothstep(320.,200.,ds)*(.45+.55*smoothstep(.42,.6,n2.r));}
  O=vec4(air(c,P),1.);}`,{map:1,u:this.u,def:{CELL2:(CELL*.75).toFixed(1)}});
    this.build(128)}
  build(n){for(const r of this.rings||[])this.g.solid.remove(r);this.rings=[];const mk=h=>{const p=[],id=[],w=n+1;for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)p.push(x-n/2,0,y-n/2);for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(h&&x>=n/4+1&&x<n*.75-1&&y>=n/4+1&&y<n*.75-1)continue;const a=y*w+x;(x+y)&1?id.push(a,a+w,a+1,a+1,a+w,a+w+1):id.push(a,a+w,a+w+1,a,a+w+1,a+1)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);return g};const A=mk(0),B=mk(1),s=1750/n;
    for(let i=0;i<7;i++){const m=new T.Mesh(i?B:A,this.m);m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorld.identity();m.matrixWorld.elements[0]=s*2**i;m.matrixWorld.elements[5]=n;m.renderOrder=100+i;this.g.solid.add(m);this.rings.push(m)}this.n=n}
  tick(x,z){for(const r of this.rings){const e=r.matrixWorld.elements,s=e[0]*2;e[12]=Math.round(x/s)*s;e[14]=Math.round(z/s)*s}}
}
