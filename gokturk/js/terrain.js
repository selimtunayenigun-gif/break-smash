// Arazi: iç içe geometri kliphalkaları (geometry clipmaps), doku harmanlama, şehrin sokakları piksel başına üretilir.
import * as T from './lib/three.module.min.js';
import {U,mat} from './glsl.js';
import {M,N,D,DN,CELL,AIRPORTS} from './map.js';
export class Terrain{
  constructor(g){this.g=g;
    const h=new Uint16Array(N*N);for(let i=0;i<h.length;i++)h[i]=T.DataUtils.toHalfFloat(M.H[i]);
    const ht=new T.DataTexture(h,N,N,T.RedFormat,T.HalfFloatType);ht.minFilter=ht.magFilter=T.LinearFilter;ht.needsUpdate=true;U.uHeight.value=ht;
    const gt=new T.DataTexture(M.G,N,N,T.RGBAFormat,T.UnsignedByteType);gt.minFilter=T.LinearMipmapLinearFilter;gt.magFilter=T.LinearFilter;gt.generateMipmaps=true;gt.anisotropy=8;gt.needsUpdate=true;U.uGround.value=gt;
    const dt=new T.DataTexture(D,DN*2,DN,T.RGBAFormat,T.FloatType);dt.needsUpdate=true;U.uDist.value=dt;
    const runs=[];for(const a of AIRPORTS)for(const r of a.runs)runs.push(r);this.runs=runs;
    this.u={uGround:U.uGround,uHeight:U.uHeight,uDist:U.uDist,uN3:U.uN3,uCR:{value:7500},uRun:{value:Array.from({length:8},(_,i)=>{const r=runs[i];return r?new T.Vector4(r.x,r.z,Math.cos(r.a),Math.sin(r.a)):new T.Vector4(1e7,1e7,1,0)})},uRunS:{value:Array.from({length:8},(_,i)=>runs[i]?new T.Vector2(runs[i].l,runs[i].w):new T.Vector2(1,1))}};
    this.m=mat(`out vec3 vP;flat out float vL;void main(){float s=modelMatrix[0][0];vec2 c=modelMatrix[3].xz;vec2 g=position.xz;float n=modelMatrix[1][1];
  vec2 e=abs(g)/(n*.5);float k=smoothstep(.72,.95,max(e.x,e.y));vec2 w=c+g*s;vec2 f=mod(g,2.);w-=f*s*k;float h=hgt(w);vL=s;if(s>40.)h=max(h,.35);vP=vec3(w.x,h,w.y);
  vec2 a=abs(w)-SZ*.5;float o=max(a.x,a.y);if(o>0.)vP.y=mix(vP.y,max(vP.y,0.)*.4,smoothstep(0.,6000.,o));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
`in vec3 vP;flat in float vL;uniform vec4 uRun[8];uniform vec2 uRunS[8];uniform float uCR;
float ln(float d,float w,float a){return smoothstep(w+a,w-a,abs(d));}
void main(){vec3 P=vP;vec2 p=P.xz;vec3 V=uCam-P;float ds=length(V);V/=ds;vec4 G=grd(p);float sd=(G.r*255.-128.)*2.5;if(vL>40.&&sd>0.)discard;
  float e=max(CELL2,ds*.004);vec3 N=normalize(vec3(hgt(p-vec2(e,0))-hgt(p+vec2(e,0)),2.*e,hgt(p-vec2(0,e))-hgt(p+vec2(0,e))));float sl=N.y;
  float lod=log2(max(ds*.0016,.001));vec4 n1=texture(uNoise,p/37.),n2=texture(uNoise,p/410.),n3=texture(uNoise,p/3100.);float px=ds/uRes.y*1.4/max(abs(V.y),.12);
  float vg=sat(G.g*1.15+(n2.r-.5)*.5*step(.05,G.g)),ur=sat(G.b*2.4);
  /* doğal örtü: ot, çalı, orman, kaya, kum */
  vec3 gr=mix(vec3(.070,.090,.028),vec3(.160,.145,.066),sat(n2.r*1.3-.25+n3.r*.5-.2)),fo=mix(vec3(.022,.045,.014),vec3(.050,.082,.024),n1.r*.6+n2.a*.5),ro=mix(vec3(.24,.21,.17),vec3(.36,.33,.28),n1.r);
  vec3 so=mix(vec3(.23,.17,.115),vec3(.31,.25,.17),n2.a);float f=smoothstep(.38,.62,vg+(n1.a-.5)*.35);vec3 a=mix(mix(so,gr,smoothstep(.02,.22,vg+n2.r*.14)),fo,f);float R=.93;
  float rk=smoothstep(.86,.72,sl+(n1.r-.5)*.16)*(1.-ur);a=mix(a,ro,rk);
  vec2 bn=(vec2(texture(uNoise,p/61.+vec2(.004,0)).r,texture(uNoise,p/61.+vec2(0,.004)).r)-texture(uNoise,p/61.).r)*mix(4.,9.,f);N=normalize(N-vec3(bn.x,0,bn.y)*smoothstep(4000.,300.,ds)*(1.-ur*.8));
  float ao=1.-f*.35*smoothstep(.6,.3,n1.b);
  float bch=smoothstep(-26.,-6.,sd)*(1.-ur)*smoothstep(4.,1.6,P.y);a=mix(a,vec3(.42,.36,.26)*(.85+.3*n1.g),bch);
  float glow=0.;
  if(ur>.02&&sd<1.){vec4 A,B;float be;ivec2 id;district(p,A,B,be,id);vec2 q=warp(p,B.z)-A.xy;q=vec2(q.x*A.z+q.y*A.w,-q.x*A.w+q.y*A.z);float hw=B.w,j=floor(q.y/B.y);q.x+=mod(j,2.)*.5*B.x;float i=floor(q.x/B.x);vec2 l=q-vec2(i,j)*B.xy,c=min(l,B.xy-l);
    float d=min(min(c.x,c.y),be-3.),st=smoothstep(hw+px*.5,hw-px*.5,d);float bh=hash2(ivec2(int(i),int(j))+id*131,9);
    /* ada içi: avlu, bahçe, uzaktan bakınca çatılar */
    vec2 lc=floor(q/vec2(14.,B.y*.5));float lh=hash2(ivec2(lc)+id*57,4);vec3 rf=lh<.52?mix(vec3(.235,.090,.055),vec3(.36,.165,.10),fract(lh*37.)):mix(vec3(.20,.195,.19),vec3(.42,.40,.37),fract(lh*53.));
    vec3 yd=mix(vec3(.20,.19,.175)*(.75+.5*n1.g),mix(vec3(.055,.075,.026),vec3(.17,.145,.10),n1.r),smoothstep(.50,.62,n1.a*.55+bh*.45+.12-ur*.12));if(bh<.055)yd=mix(vec3(.06,.10,.028),vec3(.12,.16,.05),n1.r);
    float far=smoothstep(uCR*.30,uCR*.85,ds);vec3 inb=mix(yd,rf*mix(.55,1.,step(.12,fract(q.x/14.))),far*step(.055,bh)*sat(G.b*4.));
    vec3 as=vec3(.060,.060,.064)*(.8+.5*n1.g)+n2.a*.012;float wk=smoothstep(hw-1.9+px*.5,hw-1.9-px*.5,d);vec3 sw=vec3(.36,.345,.32)*(.85+.25*n1.g);vec3 rd=mix(sw,as,wk);
    if(px<.6){float cd=min(abs(d),9.);rd=mix(rd,vec3(.62),wk*(1.-ur*.0)*ln(d,.07,px*.4)*step(.45,fract((c.x<c.y?l.y:l.x)/7.)));}
    vec3 cy=mix(inb,rd,st);float u2=ur*smoothstep(-2.,-9.,sd);a=mix(a,cy,u2);R=mix(R,mix(.95,.82,st*wk),u2);ao=mix(ao,mix(.72,1.,st),u2*(1.-far));
    float lp=st*u2;glow=lp*(.35+.65*smoothstep(.55,1.,cos((c.x<c.y?q.y:q.x)*.21)))+u2*(1.-st)*.10;
    N=normalize(mix(N,vec3(0,1,0),u2*.4));}
  /* kıyı şeridi: rıhtım */
  if(ur>.25){float k=smoothstep(-12.,-10.,sd)*smoothstep(3.,1.,sd);a=mix(a,vec3(.40,.385,.35)*(.8+.3*n1.g),k);}
  /* ana yol yatağı */
  float rdD=G.a*127.5;
  /* pistler */
  for(int k=0;k<8;k++){vec2 q=p-uRun[k].xy;q=vec2(q.x*uRun[k].z+q.y*uRun[k].w,-q.x*uRun[k].w+q.y*uRun[k].z);vec2 s=uRunS[k],b=abs(q);float o=max(b.x-s.x-60.,b.y-s.y-7.);if(o>240.)continue;
    float ap=smoothstep(px,-px,max(b.x-s.x*.8,abs(b.y-s.y-140.)-13.));a=mix(a,vec3(.135)*(.8+.4*n1.g),ap);
    float tw=smoothstep(px,-px,max(abs(abs(q.x)-s.x*.72)-12.,b.y-s.y-140.));a=mix(a,vec3(.135)*(.8+.4*n1.g),tw);a=mix(a,vec3(.75,.55,.08),ap*ln(b.y-s.y-140.,.22,px)*.8);
    float r=smoothstep(px,-px,o);if(r>0.){vec3 c=vec3(.075,.076,.08)*(.75+.5*n1.g)*(1.-.35*exp(-pow((b.x-s.x*.78)/160.,2.))*exp(-b.y*b.y/40.));float w=ln(b.y-s.y*.93,.45,px);w=max(w,ln(q.y,.4,px)*step(.42,fract(q.x/60.))*step(b.x,s.x-140.));
      w=max(w,step(abs(b.x-s.x+45.),18.)*step(b.y,s.y*.82)*smoothstep(.5+px*.3,.5-px*.3,abs(fract(b.y/3.6)-.5)*2.));w=max(w,step(abs(b.x-s.x+330.),24.)*step(abs(b.y-s.y*.4),4.));w=max(w,step(abs(b.x-s.x+185.),12.)*step(abs(b.y-s.y*.4),1.8));w*=step(b.x,s.x);
      c=mix(c,vec3(.72)*(.8+.3*n1.r),w*.9);a=mix(a,c,r);R=mix(R,.8,r);ao=1.;N=mix(N,vec3(0,1,0),r);
      vec2 e2=vec2(abs(fract(q.x/60.+.5)-.5)*60.,b.y-s.y-1.);glow+=r*exp(-dot(e2,e2)*.35)*14.*step(b.x,s.x+2.);}}
  R=mix(R,.25,uWet*(.35+.65*smoothstep(.45,.6,n2.r))*smoothstep(.9,.99,N.y)*max(ur,.3));a*=1.-uWet*.35;
  if(sd>-4.){a*=mix(1.,.55,smoothstep(-4.,1.,sd));R=mix(R,.4,smoothstep(-4.,0.,sd));}
  float sh=shadow(P,N)*cloudSh(P);vec3 c=lit(P,N,V,a,R,0.,ao,sh);c+=uLamp*glow*vec3(1.,.62,.28)*.16*step(.05,uLamp);
  O=vec4(air(c,P),1.);}`,{map:1,u:this.u,def:{CELL2:(CELL*.75).toFixed(1)}});
    this.build(128)}
  build(n){for(const r of this.rings||[])this.g.solid.remove(r);this.rings=[];const mk=h=>{const p=[],id=[],w=n+1;for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)p.push(x-n/2,0,y-n/2);for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(h&&x>=n/4+1&&x<n*.75-1&&y>=n/4+1&&y<n*.75-1)continue;const a=y*w+x;(x+y)&1?id.push(a,a+w,a+1,a+1,a+w,a+w+1):id.push(a,a+w,a+w+1,a,a+w+1,a+1)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);return g};const A=mk(0),B=mk(1),s=1750/n;
    for(let i=0;i<7;i++){const m=new T.Mesh(i?B:A,this.m);m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorld.identity();m.matrixWorld.elements[0]=s*2**i;m.matrixWorld.elements[5]=n;m.renderOrder=100+i;this.g.solid.add(m);this.rings.push(m)}this.n=n}
  tick(x,z){for(const r of this.rings){const e=r.matrixWorld.elements,s=e[0]*2;e[12]=Math.round(x/s)*s;e[14]=Math.round(z/s)*s}}
}
