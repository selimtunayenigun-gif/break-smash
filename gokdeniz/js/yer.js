// Gerçek İstanbul: 4 km'lik parçalar hâlinde akan bina, sokak, alan ve kıyı verisi (Overture/OpenStreetMap).
// Sokaklar, parklar, sahalar ve otoparklar ekran kartında, kameranın çevresinde gezen üç katmanlı bir zemin haritasına boyanır.
import {dilim} from './dilim.js';
import {veri} from './dosya.js';
import * as T from './lib/three.module.min.js';
import {U,mat,rt,tri} from './glsl.js';
import {HALF,clamp,hash,shore,pistte} from './map.js';
import {yolEkle} from './cikis.js';
export const TS=4096,TN=14;
const url=n=>new URL(`../d/${n}`,import.meta.url);
/* sınıflar: 0 otoyol 1 ekspres 2 ana 3 ikincil 4 üçüncül 5 sokak 6 servis 7 yaya 8 patika 9 toprak 10 ray 11 otopark içi 12 taksi yolu 13 enerji hattı; 16 tek yön, 32 köprü, 64 bağlantı */
const W2=[9.6,8.4,6.8,5.8,4.6,3.2,2.2,3.2,1.1,1.6,1.9,2.4,11.5,0],W1=[7.4,6.4,5.2,4.4,3.5,2.8,2,3,1,1.6,1.9,2.2,11.5,0];
export const half=c=>{const k=c&15;return c&64&&k<4?3.7:(c&16?W1:W2)[k]||1};
/* şehir yolları pistin içinden geçmez: piste giren parça kesilir (taksi yolu, köprü ve ray kalır) */
function pistsiz(t,L){const O=[];for(const r of L){const k=r.c&15,q=r.p;if(k>9||r.c&32||q.length<4){O.push(r);continue}let kes=0,P=[q[0],q[1]];const X=[];const bit=()=>{if(P.length>3)X.push(P);P=[]};if(pistte(t.x+q[0],t.z+q[1],14,70)){P=[];kes=1}
    for(let i=2;i<q.length;i+=2){const ax=q[i-2],az=q[i-1],dx=q[i]-ax,dz=q[i+1]-az,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/12));for(let j=1;j<=n;j++){const x=ax+dx*j/n,z=az+dz*j/n;if(pistte(t.x+x,t.z+z,14,70)){kes=1;bit()}else if(j===n||!P.length)P.push(x,z)}}bit();
    if(!kes)O.push(r);else for(const p of X)O.push({c:r.c,p:new Float32Array(p)})}return O}
/* tek dosya: başlık (16 x u32), binalar, camiler, yollar, alanlar, rıhtım, iskele, direkler */
function parse(raw,k){const h=new Uint32Array(raw.buffer,raw.byteOffset,16),D=new DataView(raw.buffer,raw.byteOffset),n=h[0];let p=64;const cnt=new Uint16Array(raw.buffer,raw.byteOffset+p,16),off=new Uint32Array(17);for(let i=0;i<16;i++)off[i+1]=off[i]+cnt[i];let q=p+32;const col=()=>{const a=raw.subarray(q,q+n);q+=n;return a};
  const t={k,x:(k%TN)*TS-HALF,z:(k/TN|0)*TS-HALF,n,off,xl:col(),xh:col(),zl:col(),zh:col(),rot:col(),w:col(),d:col(),lev:col(),st:col(),mos:[],pts:[]};p+=h[8];
  for(let i=0;i<h[1];i++)t.mos.push([D.getUint16(p+i*6,1)*.5,D.getUint16(p+i*6+2,1)*.5,raw[p+i*6+4]/255*Math.PI*2,raw[p+i*6+5]*.5]);p+=h[9];
  const lines=(n,len)=>{const L=[];let r=p+n;for(let i=0;i<n;i++){const vi=()=>{let v=0,s=0,b;do{b=raw[r++];v|=(b&127)<<s;s+=7}while(b&128);return v&1?-(v+1>>1):v>>1};const m=vi(),P=new Float32Array(m*2);let x=0,z=0;for(let j=0;j<m;j++){x+=vi();z+=vi();P[j*2]=x*.5;P[j*2+1]=z*.5}L.push({c:raw[p+i],p:P})}p+=len;return L};
  t.roads=pistsiz(t,lines(h[2],h[10]));t.areas=lines(h[3],h[11]);t.quay=lines(h[4],h[12]);t.pierA=lines(h[5],h[13]);t.pierL=lines(h[6],h[14]);
  for(let i=0;i<h[7];i++){const o=p+i*7;t.pts.push([raw[o],D.getUint16(o+1,1)*.5,D.getUint16(o+3,1)*.5,raw[o+5]/4,raw[o+6]])}return t}
export class Yer{
  constructor(){this.t=new Map();this.q=new Map();this.bad=new Map();this.rev=0;this.ad={p:[],i:[],m:[],y:[]};this.onDrop=[];this.bytes=0}
  async init(onp){const r=await fetch(url('adlar.json'));if(!r.ok)throw Error('adlar '+r.status);const b=await r.text();onp?.(b.length);this.ad=JSON.parse(b);
    /* mahalleler: aynı adın yinelenen kayıtları tek noktaya iner; ilçe adı mahallelerinin ortasına yazılır */
    const Q=new Map(),I=this.ad.i.map(n=>({n,X:[],Z:[]}));for(const[n,x,z,i]of this.ad.m){if(/Meydan|Kavşa|Köprü/.test(n))continue;const k=i+n,o=Q.get(k);I[i].X.push(x);I[i].Z.push(z);if(o){o.X+=x;o.Z+=z;o.c++}else Q.set(k,{n,i:this.ad.i[i],X:x,Z:z,c:1})}
    const med=a=>a.sort((p,q)=>p-q)[a.length>>1];this.mah=[...Q.values()].map(q=>({n:q.n,i:q.i,x:q.X/q.c,z:q.Z/q.c}));this.ilce=I.filter(q=>q.X.length>1).map(q=>({n:q.n,x:med(q.X),z:med(q.Z)}));return this}
  /* bir noktanın adı: "Kuzguncuk, Üsküdar" ya da suyun adı */
  name(x,z){if(shore(x,z)>25){if(x<-15e3&&z>-1500&&z<8300&&x>-26e3)return'Küçükçekmece Gölü';if(x<-24500&&z>-13e3&&z<-3e3)return'Sazlıdere Barajı';if(x<-7600&&x>-11500&&z<-5200&&z>-1e4)return'Alibeyköy Barajı';if(x>6e3&&x<8600&&z>-3600&&z<400)return'Elmalı Barajı';if(x>2e4&&z<8e3&&z>-8e3)return'Ömerli Barajı';if(z<-17800)return'Karadeniz';if(x<-3150&&z<4300&&z>-1500&&x>-9e3)return'Haliç';if(z>4400)return'Marmara Denizi';return'İstanbul Boğazı'}
    let b=null,d=1e18;for(const q of this.mah||[]){const e=(q.x-x)**2+(q.z-z)**2;if(e<d){d=e;b=q}}return b?(d>2.6e3**2?b.i:b.n===b.i?b.n:b.n+', '+b.i):'İstanbul'}
  at(x,z){const i=Math.floor((x+HALF)/TS),j=Math.floor((z+HALF)/TS);return i<0||j<0||i>=TN||j>=TN?-1:j*TN+i}
  /* parça hazır mı; hiç yoksa (deniz) da hazır sayılır */
  ok(k){return k<0||!this.ad.p[k]||this.t.has(k)}
  get(k){return this.t.get(k)}
  async fetch(k){for(let i=0;;i++)try{const a=await veri(`p/${k}`);this.bytes+=a.length;const b=a[0]===31&&a[1]===139?new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):a,t=parse(b,k);yolEkle(t);return t}catch(e){if(i>2)throw e;await new Promise(r=>setTimeout(r,400*(i+1)))}}
  load(k){if(this.ok(k))return Promise.resolve();let p=this.q.get(k);if(!p){p=this.fetch(k).then(t=>{this.t.set(k,t);this.rev++},()=>{this.bad.set(k,performance.now())}).finally(()=>this.q.delete(k));this.q.set(k,p)}return p}
  list(x,z,R){const o=[],i0=Math.max(0,Math.floor((x-R+HALF)/TS)),i1=Math.min(TN-1,Math.floor((x+R+HALF)/TS)),j0=Math.max(0,Math.floor((z-R+HALF)/TS)),j1=Math.min(TN-1,Math.floor((z+R+HALF)/TS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=i*TS-HALF,Z=j*TS-HALF,d=Math.hypot(Math.max(X-x,0,x-X-TS),Math.max(Z-z,0,z-Z-TS));if(d<R)o.push([d,j*TN+i])}return o.sort((a,b)=>a[0]-b[0])}
  /* yakından uzağa iste, çok uzakta kalanı bırak */
  want(x,z,R){for(const[,k]of this.list(x,z,R)){if(this.q.size>=4)break;if(!this.ok(k)&&!this.q.has(k)&&performance.now()-(this.bad.get(k)??-1e9)>8000)this.load(k)}
    if(this.t.size>30)for(const[k,t]of this.t)if(Math.hypot(Math.max(t.x-x,0,x-t.x-TS),Math.max(t.z-z,0,z-t.z-TS))>R+7000){for(const f of this.onDrop)f(t);this.t.delete(k)}}
  async need(x,z,R,onp,ms=9000){const L=this.list(x,z,R).filter(([,k])=>!this.ok(k));let n=0;/* bağlantı takılırsa sonsuza dek bekleme: kalan parçalar uçarken gelir */await Promise.race([Promise.all(L.map(([,k])=>this.load(k).then(()=>onp?.(++n/L.length)))),new Promise(r=>setTimeout(r,ms))])}
  /* 4 m'lik doluluk ızgarası: 1 bina, 2 yol, üst bitler alan türü (ağaçlar buna bakar) */
  occ(t){if(!t.occ){dilim(t.oj||=this.occK(t),1);t.oj=null}return t.occ}
  /* dilim dilim kurulur; bitince t.occ olur */
  *occK(t){let sy=0;const n=1024,o=new Uint8Array(n*n);
    for(const{c,p}of t.areas){if(!(++sy&15))yield;const m=p.length/2;let z0=1e9,z1=-1e9;for(let i=0;i<m;i++){z0=Math.min(z0,p[i*2+1]);z1=Math.max(z1,p[i*2+1])}
      for(let j=Math.max(0,Math.floor(z0/4));j<=Math.min(n-1,Math.floor(z1/4));j++){const z=j*4+2,X=[];for(let i=0;i<m;i++){const a=i*2,b=(i+1)%m*2,az=p[a+1],bz=p[b+1];if(az>z!==bz>z)X.push(p[a]+(z-az)/(bz-az)*(p[b]-p[a]))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)for(let k=Math.max(0,Math.round(X[i]/4));k<Math.min(n,Math.round(X[i+1]/4));k++)o[j*n+k]=c<<2}}
    for(const{c,p}of t.roads){if(!(++sy&31))yield;if((c&15)>11||c&32)continue;const r=Math.ceil((half(c)+1)/4-.3),e=r>1?1:0;for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],s=Math.max(1,Math.ceil(Math.hypot(dx,dz)/3.5));for(let k=0;k<=s;k++){const X=(p[i]+dx*k/s)/4|0,Z=(p[i+1]+dz*k/s)/4|0;for(let b=-e;b<=e;b++)for(let a=-e;a<=e;a++){const u=X+a,v=Z+b;if(u>=0&&v>=0&&u<n&&v<n)o[v*n+u]|=2}}}}
    for(let i=0;i<t.n;i++){if(!(i&255))yield;const x=(t.xl[i]|t.xh[i]<<8)*.5+(this.cx(t,i)),z=(t.zl[i]|t.zh[i]<<8)*.5+this.cz(t,i),a=t.rot[i]/256*Math.PI/2,c=Math.cos(a),s=Math.sin(a),w=Math.exp(t.w[i]*.0195)+1.5,d=Math.exp(t.d[i]*.0195)+1.5,rx=Math.abs(c)*w+Math.abs(s)*d,rz=Math.abs(s)*w+Math.abs(c)*d;
      for(let v=Math.max(0,(z-rz)/4|0);v<=Math.min(n-1,(z+rz)/4|0);v++)for(let u=Math.max(0,(x-rx)/4|0);u<=Math.min(n-1,(x+rx)/4|0);u++){const X=u*4+2-x,Z=v*4+2-z;if(Math.abs(X*c+Z*s)<=w&&Math.abs(-X*s+Z*c)<=d)o[v*n+u]|=1}}
    t.occ=o;t.oj=null}
  cx(t,i){return this.cell(t,i)%4*1024}
  cz(t,i){return(this.cell(t,i)>>2)*1024}
  cell(t,i){let q=t._c||0;while(i<t.off[q])q--;while(i>=t.off[q+1])q++;return t._c=q}
  occAt(x,z){const t=this.t.get(this.at(x,z));if(!t)return 0;return this.occ(t)[((z-t.z)/4|0)*1024+((x-t.x)/4|0)]}
}
/* ---- zemin haritası ---- */
const VSL=`uniform vec4 uL;`;
/* boş zemin: uydu rengi + bina aralarında avlu, bahçe, beton */
const BASE=`in vec2 vUv;uniform vec4 uL;
void main(){vec2 p=uL.xy+(vUv*2.-1.)*uL.z;vec3 S=satc(p),Q=satl(p,3.5);vec4 G=grd(p),n1=texture(uNoise,p/37.),n2=texture(uNoise,p/190.),n3=texture(uNoise,p/9.);float ur=sat(G.b*2.6-.06)*smoothstep(-2.,-9.,shr(p)),vg=G.g;
  float q=dot(Q,vec3(.3,.6,.1));vec3 con=mix(vec3(.150,.147,.141),vec3(.205,.200,.190),n1.r*.6+n3.a*.4)*(.90+.2*n3.g),grn=mix(vec3(.040,.062,.020),vec3(.095,.105,.040),n1.a*.7+n3.r*.3),soil=mix(vec3(.15,.115,.078),vec3(.21,.17,.12),n1.r);
  float g=smoothstep(.36,.54,n1.a*.45+n2.a*.35+vg*1.05-.06),e=smoothstep(.62,.75,n2.r*.6+n1.b*.4)*(1.-g);vec3 y=mix(mix(con,soil,e*.30),grn,g);y=mix(y,Q*(.8+.4*n1.r)*vec3(.92,.98,.96),.27);
  vec3 c=S*(.80+.26*n1.r+.18*n3.g);float k=ur*(uL.z<1000.?1.:uL.z<3000.?.85:.12);O=vec4(sqrt(mix(c,y,k)),0.);}`;
const AVS=VSL+`in vec2 aP;in vec4 aQ;in float aT;out vec4 vQ;flat out float vT;void main(){vec2 P=modelMatrix[3].xz+aP;vQ=aQ;vT=aT;gl_Position=vec4((P-uL.xy)/uL.z,0.,1.);}`;
/* alanlar: park, saha, mezarlık, otopark, meydan, okul, havuz, pist, apron, kumsal */
const AFS=VSL+`in vec4 vQ;flat in float vT;
float ln(float d,float w){float px=uL.w;return smoothstep(w+px*.5,max(w-px*.5,0.),abs(d))*min(1.,2.*w/px+.25);}
float bx(vec2 q,vec2 s,float w){vec2 d=abs(q)-s;return ln(max(d.x,d.y),w);}
void main(){int t=int(vT+.5);vec2 p=uL.xy+gl_FragCoord.xy*uL.w-uL.z,q=vQ.xy,s=vQ.zw;float px=uL.w;vec4 n=texture(uNoise,p/19.),n2=texture(uNoise,p/110.);vec3 S=satc(p),a=S;float al=1.;
  vec3 gr=mix(vec3(.050,.080,.022),vec3(.110,.130,.045),n.a*.6+n2.r*.4)*(.8+.4*n.g);
  if(t==1){a=mix(S*(.8+.4*n.r),gr,.45);al=.92;}
  else if(t==2){a=mix(S,gr,.6);}
  else if(t==3){float L=s.x,W=s.y;
    if(L>78.&&W>44.){a=mix(vec3(.050,.105,.028),vec3(.066,.130,.036),step(.5,fract(q.x/11.5)))*(.85+.3*n.g);vec2 h=vec2(min(L*.5-3.,52.5),min(W*.5-3.,34.));float l=bx(q,h,.08);l=max(l,ln(q.x,.08)*step(abs(q.y),h.y));l=max(l,ln(length(q)-9.15,.08));vec2 e=vec2(h.x-abs(q.x),q.y);l=max(l,bx(e-vec2(8.25,0),vec2(8.25,20.15),.08));l=max(l,bx(e-vec2(2.75,0),vec2(2.75,9.16),.08));a=mix(a,vec3(.62),l*.9*step(abs(q.x),h.x+.2)*step(abs(q.y),h.y+.2));}
    else{float h=hash2(ivec2(s*7.)+500,3);a=h<.45?vec3(.045,.110,.040):h<.65?vec3(.050,.095,.175):h<.85?vec3(.235,.090,.060):vec3(.080,.150,.110);a*=.85+.3*n.g;vec2 b=s*.5-vec2(1.6);float l=bx(q,b,.06);l=max(l,ln(q.x,.06)*step(abs(q.y),b.y));l=max(l,ln(length(q)-min(s.y*.12,3.),.06));a=mix(a,vec3(.62),l*.85);}}
  else if(t==4){vec2 g=vec2(1.5,2.7),c=fract(q/g)-.5;float h=hash2(ivec2(floor(q/g))+700,2);a=mix(S*(.8+.35*n.r),gr*.8,.5);float k=step(h,.62)*step(abs(c.x),.28)*step(abs(c.y),.36);a=mix(a,vec3(.40,.39,.37)*(.7+.5*h),k*mix(.32,.8,smoothstep(1.4,.4,px)));}
  else if(t==5){a=vec3(.125,.124,.126)*(.8+.35*n.g+.2*n2.r);float m=mod(q.y+s.y*.5-1.,16.6),r=m<5.2?m:m>11.4?m-11.4:-1.;if(r>=0.&&s.y>8.){float c=fract(q.x/2.6)-.5;int i=int(floor(q.x/2.6))+500,j=int(floor((q.y+s.y*.5)/16.6))*2+(m<5.2?0:1);float h=hash2(ivec2(i,j+300),int(s.x*3.));a=mix(a,vec3(.55),ln((abs(c)-.5)*2.6,.06)*.8);float k=step(h,.70)*step(abs(c*2.6),.88)*step(abs(r-2.6),2.15);vec3 cc=vec3(.42);float u=fract(h*37.);cc=u<.34?vec3(.50):u<.55?vec3(.20,.205,.21):u<.75?vec3(.035):u<.84?vec3(.26,.03,.025):u<.93?vec3(.05,.10,.24):vec3(.40,.36,.28);cc*=mix(1.,.3,step(abs(r-2.9),.95)*step(abs(c*2.6),.72));a=mix(a,mix(vec3(.17),cc,smoothstep(1.7,.8,px)),k);}}
  else if(t==6){vec2 g=p/1.2;a=mix(vec3(.25,.235,.21),vec3(.33,.315,.285),hash2(ivec2(floor(g))+90000,1)*.6+n.a*.4)*(.85+.3*n.g);al=.92;}
  else if(t==7){a=mix(S,vec3(.21,.20,.185)*(.85+.3*n.g),.55);al=.8;}
  else if(t==8){a=mix(S,vec3(.17,.155,.14)*(.75+.5*n.g),.55);al=.75;}
  else if(t==9){a=mix(S,vec3(.27,.21,.15)*(.7+.6*n.r),.55);}
  else if(t==10){a=vec3(.035,.24,.30)*(.9+.2*n.a);}
  else if(t==11){a=vec3(.27,.085,.055)*(.85+.3*n.g);}
  else if(t==12){float h=hash2(ivec2(floor(p/3.))+90000,5);a=h<.4?vec3(.26,.09,.06):h<.7?vec3(.08,.20,.10):vec3(.10,.16,.28);a=mix(a,vec3(.22,.19,.14),.35);}
  else if(t==17){a=mix(vec3(.060,.105,.026),vec3(.105,.140,.045),n.a*.6+n2.r*.4)*(.8+.4*n.g);}
  else if(t==16){/* arnavut kaldırımı */float r=floor(p.y/.15);vec2 g=vec2(p.x/.17+.5*mod(r,2.),p.y/.15),f=abs(fract(g)-.5);float h=hash2(ivec2(floor(g))+70000,6),k=smoothstep(.16,.05,px);a=mix(vec3(.150,.145,.138),mix(vec3(.105,.104,.106),vec3(.205,.196,.180),h)*mix(1.,.30,smoothstep(.36,.49,max(f.x,f.y))),k)*(.85+.3*n.a);}
  else if(t==13){vec2 g=abs(fract(p/7.5)-.5)*7.5;a=vec3(.25,.245,.235)*(.85+.2*n.g+.15*n2.r);a*=1.-.35*ln(3.75-max(g.x,g.y),.05);}
  else if(t==14){a=S*(.8+.4*n.r);}
  else if(t==15){a=vec3(.42,.36,.25)*(.85+.3*n.g);}
  O=vec4(sqrt(a),al);}`;
const RVS=VSL+`in vec2 aP,aN;in float aS;in vec4 aD;out vec2 vQ;flat out vec4 vC;
void main(){int k=int(aD.x+.5),c=k&15;float hw=aD.z/8.,sd=aD.y*2.-1.,px=uL.w,ex=0.;bool ok=true;
#ifdef CAS
  ex=c<2?1.1:c<6?2.2-float(c)*.12:0.;ok=c<=5||(c>=7&&c<=10);
#else
  ok=c<=6||c==11||c==12;
#endif
  float hd=max(hw+ex,px*.65)+px*.6;vec2 P=modelMatrix[3].xz+aP+aN*sd*hd+vec2(aN.y,-aN.x)*(aD.w-1.)*min(hw+ex,7.);
  vQ=vec2(sd*hd,aS);vC=vec4(float(c),float((k>>4)&1),hw,ex);gl_Position=ok?vec4((P-uL.xy)/uL.z,0.,1.):vec4(2.,2.,2.,1.);}`;
const RHD=VSL+`in vec2 vQ;flat in vec4 vC;
float ln(float d,float w){float px=uL.w;return smoothstep(w+px*.5,max(w-px*.5,0.),abs(d))*min(1.,2.*w/px+.2);}
`;
/* kaldırım, yaya yolu, patika, ray */
const CFS=RHD+`void main(){int c=int(vC.x+.5);float hw=vC.z+vC.w,px=uL.w,ax=abs(vQ.x),z=vQ.y;vec2 p=uL.xy+gl_FragCoord.xy*px-uL.z;vec4 n=texture(uNoise,p/17.),n2=texture(uNoise,p/140.);float ed=max(hw,px*.65),al=smoothstep(ed+px*.5,ed-px*.5,ax)*min(1.,hw/(px*.65));vec3 a;
  if(c<2)a=vec3(.24,.235,.22)*(.8+.4*n.g);
  else if(c<6){a=mix(vec3(.215,.205,.19),vec3(.31,.30,.275),n2.r*.5+n.a*.5)*(.82+.36*n.g);float yk=smoothstep(.30,.12,px);
    if(yk>0.){float rw=floor(z/.4),ox=mod(rw,2.)*.2;vec2 t=vec2(ax+ox,z)/.4,f=abs(fract(t)-.5);float h=hash2(ivec2(floor(t))+9000,4);vec3 b=a*(.80+.40*h);b*=1.-.42*smoothstep(.44,.49,max(f.x,f.y));if(h>.985)b*=.55;
      /* bordür: açık granit, dış yüzü gölgeli, bazı yerde sarı siyah boyalı */float k=ax-(vC.z);b=mix(b,vec3(.36,.355,.335)*(.75+.5*n.r),step(k,.26));b*=1.-.55*smoothstep(.10,.0,k)*step(-.1,k);b*=1.-.5*smoothstep(.03,.0,abs(k-.27));b*=1.-.35*smoothstep(.02,.0,abs(fract(z/.9)-.5)*.9)*step(k,.26);
      /* hissedilebilir sarı yol */if(vC.w>1.5)b=mix(b,vec3(.42,.30,.055)*(.7+.5*n.g)*(1.-.4*step(.6,abs(fract(ax/.1)-.5)*2.)),smoothstep(.20,.17,abs(k-1.15))*.85);a=mix(a,b,yk);}}
  else if(c==7){a=mix(vec3(.23,.215,.19),vec3(.31,.29,.26),n.a)*(.8+.4*n.g);}
  else if(c==8){a=mix(vec3(.27,.245,.205),vec3(.20,.165,.115),step(.55,n2.a))*(.8+.4*n.g);al*=.9;}
  else if(c==9){a=mix(vec3(.25,.195,.135),vec3(.17,.14,.09),n.r);al*=.85;}
  else{a=mix(vec3(.13,.115,.10),vec3(.19,.175,.155),n.g);a=mix(a,vec3(.10,.09,.08),step(.5,fract(z/.65))*step(ax,1.3)*smoothstep(.6,.2,px)*.6);a=mix(a,vec3(.25,.20,.17),ln(ax-.72,.05));al*=.95;}
  O=vec4(sqrt(a),al);}`;
/* asfalt: şerit çizgileri, sokakta park etmiş arabalar */
const FFS=RHD+`void main(){int c=int(vC.x+.5);float hw=vC.z,px=uL.w,x=vQ.x,ax=abs(x),z=vQ.y;bool ow=vC.y>.5;vec2 p=uL.xy+gl_FragCoord.xy*px-uL.z;vec4 n=texture(uNoise,p/21.),n2=texture(uNoise,p/170.);float ed=max(hw,px*.65),al=smoothstep(ed+px*.5,ed-px*.5,ax)*min(1.,hw/(px*.65));
  float sw=ow?2.*hw-1.2:hw-.6,sm=max(1.,floor(sw/3.4+.45)),su=(ow?x+hw-.6:ax)/sw*sm,sl=(su-clamp(floor(su),0.,sm-1.)-.5)*sw/sm;
  vec3 a=asfalt(p,sl,z,hw-ax,px,floor(su)+hw*8.+(x>0.?40.:0.)).rgb;if(c>=5)a=mix(a,vec3(.135,.128,.118)*(.7+.6*n.g),.35+.3*n2.a);
  if(c<=4){float lw=3.4,l=0.;float w=ow?2.*hw-1.2:hw-.6;float m=max(1.,floor(w/lw+.45)),u=ow?(x+hw-.6)/(2.*hw-1.2)*m:ax/(hw-.6)*m,k=floor(u+.5);if(k>.5&&k<m-.5)l=ln((u-k)*w/m,.08)*step(.5,fract(z/9.));if(!ow)l=max(l,m>1.5?max(ln(ax-.16,.07),0.):ln(x,.07)*step(.4,fract(z/8.)));if(c<3)l=max(l,ln(hw-.55-ax,.09));a=mix(a,vec3(.58),l*.85);}
  float yk=smoothstep(.30,.12,px);if(yk>0.&&c<=6){float g=floor(z/31.),h=hash2(ivec2(int(g)+7000,int(hw*8.)+40),7),y=z-(g+.2+.6*h)*31.;vec2 q=vec2(x-(h-.5)*hw*.9,y);float r=length(q);a=mix(a,vec3(.060,.058,.056)*(.7+.9*step(.5,fract((q.x+q.y)*7.))*step(.5,fract((q.x-q.y)*7.))+.3*n.g),yk*smoothstep(.36,.33,r));a*=1.-.5*yk*smoothstep(.05,.0,abs(r-.36));
    vec2 m=vec2(hw-.32-ax,mod(z,37.)-18.);a=mix(a,vec3(.012)+vec3(.10)*step(.5,fract(m.y*9.)),yk*step(abs(m.x),.2)*step(abs(m.y),.42));
    if(c>=2&&c<=5&&hw>2.4){float s=mod(z+hw*31.,118.)-59.;a=mix(a,vec3(.60)*(.65+.55*n.g),yk*step(abs(s),1.7)*step(ax,hw-.45)*step(.5,fract(x/1.05+.25))*.88);if(c<=4)a=mix(a,vec3(.58)*(.7+.5*n.g),yk*smoothstep(.2,.15,abs(abs(s)-2.7))*step(ax,hw-.45)*step(0.,x*s)*.85);}
    if((c==4||c==5)&&hw>3.4)a=mix(a,vec3(.50)*(.6+.6*n.g),yk*max(ln(hw-2.15-ax,.05),step(hw-2.15,ax)*ln(mod(z,5.6)-2.8,.05))*.7);}
  if((c==4||c==5)&&hw>2.5)a*=1.-.22*smoothstep(1.3,.6,abs(hw-1.02-ax))*n2.g;/* park şeridinde yağ lekesi; arabalar props.js'te üç boyutlu */
  if(c==12){a=mix(vec3(.13),vec3(.175),n2.r)*(.85+.3*n.g);a=mix(a,vec3(.60,.42,.06),max(ln(x,.16),ln(hw-1.4-ax,.14)));}
  O=vec4(sqrt(a),al);}`;
/* elle döşenen yerler: evin önündeki taş avlu ve yeşil adalar */
const EKALAN=[{x:3890,z:-3001,c:16,p:[3876.3,-2987.4,3876.3,-3014.2,3886.4,-3022,3894.5,-3030,3900.6,-3011.4,3913.5,-2999.6,3896,-2981,3886,-2991.5]},{x:3890,z:-3001,c:17,p:[3878.2,-2988.4,3879.4,-3002.2,3884,-3001.6,3890.5,-2998,3893.5,-2992,3894.2,-2985.5,3886.6,-2992]},{x:3890,z:-3001,c:17,p:[3897.3,-2992,3896.5,-2999.5,3901,-3005,3910.4,-2999.6,3903,-2991.4]}];
const LH=[512,2048,8192,84,21];/* sonuncusu: alçaktayken sokak ayrıntısı */
export class Zemin{
  constructor(g,yer){this.g=g;this.yer=yer;this.uL={value:new T.Vector4()};const u={uL:this.uL},C={depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor},keep={blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor},add={blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor};
    this.s=new T.Scene();this.s.matrixWorldAutoUpdate=false;this.cam=new T.Camera();
    const b=new T.Mesh(tri,mat(`out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`,BASE,{map:1,u,depthTest:false,depthWrite:false}));b.frustumCulled=false;b.renderOrder=-1;this.s.add(b);
    this.mA=mat(AVS,AFS,{map:1,u,...C,...keep});this.mC=mat(RVS,CFS,{u,...C,...keep,def:{CAS:1}});this.mF=mat(RVS,FFS,{u,...C,...add});
    this.lv=LH.map(h=>({h,x:0,z:0,on:0,rev:-1,t:0}));this.u={uC0:{value:null},uC1:{value:null},uC2:{value:null},uC3:{value:null},uC4:{value:null},uCL:{value:LH.map(h=>new T.Vector4(0,0,h,0))}};
    yer.onDrop.push(t=>{if(t.pm){for(const m of t.pm){this.s.remove(m);m.geometry.dispose()}t.pm=null}})}
  size(S){S=[...S,S[0]>=2048?1536:896,S[0]>=2048?1024:640];for(let i=0;i<5;i++){const l=this.lv[i];if(l.rt&&l.rt.width===S[i])continue;l.rt?.dispose();l.yd?.dispose();const o={type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:8};l.rt=rt(S[i],S[i],o);l.yd=rt(S[i],S[i],o);this.is=null;this.u['uC'+i].value=l.rt.texture;l.on=0;this.u.uCL.value[i].w=0}}
  /* bir parçanın alan ve yol ağı (bir kez kurulur) */
  mesh(t){if(!t.pm){dilim(t.pj||=this.kur(t),1);t.pj=null}return t.pm}
  *kur(t){let sy=0;for(const e of EKALAN)if(!e.k&&e.x>=t.x&&e.x<t.x+TS&&e.z>=t.z&&e.z<t.z+TS||e.k===t){e.k=t;if(!t.areas.some(q=>q.ek===e))t.areas.push({ek:e,c:e.c,p:e.p.map((v,i)=>v-(i&1?t.z:t.x))})}const M=[],mk=(g,m,o)=>{g.boundingSphere=new T.Sphere();const e=new T.Mesh(g,m);e.frustumCulled=false;e.matrixAutoUpdate=false;e.matrixWorld.identity();e.matrixWorld.elements[12]=t.x;e.matrixWorld.elements[14]=t.z;e.renderOrder=o;e.visible=false;this.s.add(e);M.push(e);return e};
    {const P=[],Q=[],Y=[],I=[];for(const{c,p}of t.areas){if(!(++sy&15))yield;const n=p.length/2,v=[];let b=0,a=0;for(let i=0;i<n;i++){v.push(new T.Vector2(p[i*2],p[i*2+1]));const j=(i+1)%n,dx=p[j*2]-p[i*2],dz=p[j*2+1]-p[i*2+1],l=dx*dx+dz*dz;if(l>b){b=l;a=Math.atan2(dz,dx)}}
        const C=Math.cos(a),S=Math.sin(a);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of v){const x=q.x*C+q.y*S,z=-q.x*S+q.y*C;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}const mx=(x0+x1)/2,mz=(z0+z1)/2,sw=c===3&&z1-z0>x1-x0,W=x1-x0,D=z1-z0,k=P.length/2;let F;try{F=T.ShapeUtils.triangulateShape(v,[])}catch{continue}
        for(const q of v){const x=q.x*C+q.y*S-mx,z=-q.x*S+q.y*C-mz;P.push(q.x,q.y);sw?Q.push(z,x,D,W):Q.push(x,z,W,D);Y.push(c)}for(const f of F)I.push(f[0]+k,f[1]+k,f[2]+k)}
      const g=new T.BufferGeometry();g.setAttribute('aP',new T.Float32BufferAttribute(P,2));g.setAttribute('aQ',new T.Float32BufferAttribute(Q,4));g.setAttribute('aT',new T.Float32BufferAttribute(Y,1));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));mk(g,this.mA,0)}
    {const R=t.roads.filter(r=>(r.c&15)<13&&!(r.c&32));let n=0,m=0;for(const r of R){n+=r.p.length;m+=(r.p.length/2-1)*6}
      const P=new Float32Array(n*2),N=new Float32Array(n*2),S=new Float32Array(n),D=new Uint8Array(n*4),I=new Uint32Array(m);let v=0,q=0;t.ds=0;
      for(const r of R){if(!(++sy&63))yield;const p=r.p,k=p.length/2,w=Math.min(255,Math.round(half(r.c)*8)),cl=r.c&31;if((cl&15)>5)t.ds=q+(k-1)*6;if((cl&15)>4)t.dm=q+(k-1)*6;let s=0,ax=0,az=0;
        for(let i=0;i<k;i++){let bx=0,bz=0;if(i<k-1){bx=p[i*2+2]-p[i*2];bz=p[i*2+3]-p[i*2+1];const l=Math.hypot(bx,bz)||1;bx/=l;bz/=l}else{bx=ax;bz=az}if(!i){ax=bx;az=bz}
          let nx=-(az+bz),nz=ax+bx;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const f=1/Math.max(.55,-nx*bz+nz*bx);if(i)s+=Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]);
          for(let e=0;e<2;e++){P[v*2]=p[i*2];P[v*2+1]=p[i*2+1];N[v*2]=nx*f;N[v*2+1]=nz*f;S[v]=s;D[v*4]=cl;D[v*4+1]=e;D[v*4+2]=w;D[v*4+3]=i===0?0:i===k-1?2:1;v++}
          if(i<k-1){const b=v-2;I[q++]=b;I[q++]=b+1;I[q++]=b+2;I[q++]=b+2;I[q++]=b+1;I[q++]=b+3}ax=bx;az=bz}}
      const g=new T.BufferGeometry();g.setAttribute('aP',new T.BufferAttribute(P,2));g.setAttribute('aN',new T.BufferAttribute(N,2));g.setAttribute('aS',new T.BufferAttribute(S,1));g.setAttribute('aD',new T.BufferAttribute(D,4));g.setIndex(new T.BufferAttribute(I,1));t.ni=q;mk(g,this.mC,1);mk(g,this.mF,2)}
    t.pm=M}
  /* b/n: yalnız b'inci dilim boyanır, sonuncuda yeni harita bir kerede görünür; kare atlamaz */
  paint(i,x,z,b=0,n=0){const l=this.lv[i],R=this.g.R,S=l.rt.width,hd=n?l.yd:l.rt,son=!n||b===n-1;this.uL.value.set(x,z,l.h,2*l.h/S);for(const t of this.yer.t.values()){const v=t.x<x+l.h&&t.x+TS>x-l.h&&t.z<z+l.h&&t.z+TS>z-l.h;if(!v){if(t.pm)for(const m of t.pm)m.visible=false;continue}const M=this.mesh(t);M[0].visible=M[1].visible=i!==2;M[2].visible=true;M[2].geometry.setDrawRange(i===2?t.dm||0:0,Infinity)}
    const p=R.getRenderTarget(),y0=n?Math.floor(S*b/n):0,y1=n?Math.floor(S*(b+1)/n):S;hd.scissorTest=!!n;hd.scissor.set(0,y0,S,y1-y0);hd.texture.generateMipmaps=son;R.setRenderTarget(hd);R.setClearColor(0,0);R.clear(true,false,false);R.render(this.s,this.cam);R.setRenderTarget(p);for(const t of this.yer.t.values())if(t.pm)t.pm[2].geometry.setDrawRange(0,Infinity);if(!son)return;l.x=x;l.z=z;l.on=1;l.rev=n?this.is.rev:this.yer.rev;l.t=performance.now();if(n){l.yd=l.rt;l.rt=hd;this.u['uC'+i].value=hd.texture}this.u.uCL.value[i].set(x,z,l.h,1)}
  /* kamera ilerledikçe katmanları yeniden boya; karede en çok bir katman */
  tick(C,vx=0,vz=0,alt=0,all){const v=Math.hypot(vx,vz)||1,now=performance.now();let b=-1,bs=0;if(all)this.is=null;const J=this.is;if(J){this.paint(J.i,J.x,J.z,J.b,J.n);if(++J.b>=J.n)this.is=null;return}
    for(let i=0;i<5;i++){const l=this.lv[i];if(i===3&&(alt>130||v>75&&alt>25)&&!all||i===4&&(alt>9||v>13&&l.on)&&!all)continue;const k=Math.min(1,v/(i===4?9:i===3?22:120))*l.h*(i===4?.35:i===3?.42:i?.18:.34)/v,x=C.x+vx*k,z=C.z+vz*k;if(all){this.paint(i,x,z);continue}if(!i&&l.on&&alt>1700)continue;
      const d=Math.max(Math.abs(x-l.x),Math.abs(z-l.z))/l.h,s=!l.on?99:d>(i>2?.22:.17)?d*4+1:l.rev!==this.yer.rev&&now-l.t>450?1:0;if(s>bs){bs=s;b=i;this._x=x;this._z=z}}
    /* yeni inen parçanın ağı önce dilim dilim kurulur, katman sonra boyanır */if(b>=0&&!all){const h=this.lv[b].h+260;for(const t of this.yer.t.values())if(!t.pm&&t.x<this._x+h&&t.x+TS>this._x-h&&t.z<this._z+h&&t.z+TS>this._z-h){if(!dilim(t.pj||=this.kur(t)))return;t.pj=null}}
    if(b>=0){if(!this.lv[b].on)this.paint(b,this._x,this._z);else this.is={i:b,x:this._x,z:this._z,b:0,n:this.lv[b].rt.width>=1536?8:5,rev:this.yer.rev}}}
}
