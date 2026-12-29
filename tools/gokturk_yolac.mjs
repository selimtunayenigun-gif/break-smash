// Göktürk: yolun içine taşan binaları düzeltir. Gerçek taban çokgenleri dikdörtgene oturtulurken köşeler yola giriyordu:
// az taşan bina geri çekilir, yolun tam üstünde kalan kaldırılır. node tools/gokturk_yolac.mjs   (gokturk_sehir.py'den sonra, bir kez)
import fs from 'node:fs';import zlib from 'node:zlib';
const D=new URL('../gokdeniz/d/p/',import.meta.url),TS=4096,TN=14,W2=[9.6,8.4,6.8,5.8,4.6,3.2],W1=[7.4,6.4,5.2,4.4,3.5,2.8],PAY=[2.2,2,1.6,1.2,.5,-.7],G=64,NG=TS*TN/G;
const files=fs.readdirSync(D).filter(f=>f.endsWith('.bin')),T=[],cell=new Map();
for(const f of files){let r=fs.readFileSync(new URL(f,D));const gz=r[0]===31;if(gz)r=zlib.gunzipSync(r);r=new Uint8Array(r);const k=parseInt(f),X=k%TN*TS,Z=(k/TN|0)*TS,h=new Uint32Array(r.buffer.slice(0,64));let p=64+h[8]+h[9],q=p+h[2];T.push({f,gz,r,h,X,Z});
  for(let i=0;i<h[2];i++){const vi=()=>{let v=0,s=0,b;do{b=r[q++];v|=(b&127)<<s;s+=7}while(b&128);return v&1?-(v+1>>1):v>>1};const m=vi(),c=r[p+i],k=c&15;let x=0,z=0,px,pz;for(let j=0;j<m;j++){x+=vi();z+=vi();const ax=X+x*.5,az=Z+z*.5;if(j&&k<6&&!(c&32&&k>3)){const hw=(c&64&&k<4?3.7:(c&16?W1:W2)[k])+PAY[k],s=[px,pz,ax,az,hw,k],e=24;for(let v=Math.max(0,(Math.min(pz,az)-e)/G|0);v<=Math.min(NG-1,(Math.max(pz,az)+e)/G|0);v++)for(let u=Math.max(0,(Math.min(px,ax)-e)/G|0);u<=Math.min(NG-1,(Math.max(px,ax)+e)/G|0);u++){const K=v*NG+u;let L=cell.get(K);if(!L)cell.set(K,L=[]);L.push(s)}}px=ax;pz=az}}}
let all=0,del=0,mv=0;
for(const t of T){const{r,h}=t,n=h[0],cnt=new Uint16Array(r.buffer.slice(64,96)),c0=96,col=i=>r.subarray(c0+i*n,c0+i*n+n),[xl,xh,zl,zh,rot,w,d]=[0,1,2,3,4,5,6].map(col),keep=[],nc=new Uint16Array(16);let i=0;all+=n;
  for(let q=0;q<16;q++)for(let e=0;e<cnt[q];e++,i++){const ox=t.X+(q&3)*1024,oz=t.Z+(q>>2)*1024;let x=ox+(xl[i]|xh[i]<<8)*.5,z=oz+(zl[i]|zh[i]<<8)*.5,W=Math.exp(w[i]*.0195),H=Math.exp(d[i]*.0195);const a=rot[i]/256*Math.PI/2,C=Math.cos(a),S=Math.sin(a);let ch=0,ok=1;
    for(let pass=0;pass<4&&ok;pass++){let hit=0;const R=W+H,seen=new Set();for(let v=Math.max(0,(z-R)/G|0);v<=Math.min(NG-1,(z+R)/G|0)&&ok;v++)for(let u=Math.max(0,(x-R)/G|0);u<=Math.min(NG-1,(x+R)/G|0)&&ok;u++)for(const s of cell.get(v*NG+u)||[]){if(seen.has(s))continue;seen.add(s);
        /* bina ekseninde: yol parçası, yol yarı genişliği kadar büyütülmüş kutuya giriyor mu */
        const L=(X,Z)=>[(X-x)*C+(Z-z)*S,-(X-x)*S+(Z-z)*C],A=L(s[0],s[1]),B=L(s[2],s[3]),hw=s[4];let t0=0,t1=1;const D=[B[0]-A[0],B[1]-A[1]],E=[W+hw,H+hw];let out=0;for(let k=0;k<2;k++){if(Math.abs(D[k])<1e-6){if(Math.abs(A[k])>=E[k])out=1}else{let p=(-E[k]-A[k])/D[k],q=(E[k]-A[k])/D[k];if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q)}}if(out||t0>=t1)continue;
        const l=Math.hypot(...D)||1,nx=-D[1]/l,nz=D[0]/l,sd=A[0]*nx+A[1]*nz,Rr=Math.abs(nx)*W+Math.abs(nz)*H,need=Rr+hw-Math.abs(sd);if(need<.35)continue;
        /* yolun ucu binaya yalnızca değiyorsa ve sokaksa bırak */
        if(s[5]===5&&(W>34||H>34||(t1-t0)*l<4))continue;hit=1;const sg=sd>0?-1:1,ax=Math.abs(nx)>Math.abs(nz)?0:1,sz=ax?H:W,k=Math.abs(ax?nz:nx),cut=need/k*.5;
        if(need>Rr*1.05||sz-cut<2.6){ok=0;break}if(ax)H-=cut;else W-=cut;const m=cut*sg*Math.sign(ax?nz:nx),dx=ax?0:m,dz=ax?m:0;x+=dx*C-dz*S;z+=dx*S+dz*C;ch=1}if(!hit)break}
    if(!ok){del++;continue}if(ch){mv++;const X=Math.max(0,Math.min(2047,Math.round((x-ox)*2))),Z=Math.max(0,Math.min(2047,Math.round((z-oz)*2)));xl[i]=X&255;xh[i]=X>>8;zl[i]=Z&255;zh[i]=Z>>8;w[i]=Math.max(0,Math.floor(Math.log(W)/.0195));d[i]=Math.max(0,Math.floor(Math.log(H)/.0195))}
    keep.push(i);nc[q]++}
  const m=keep.length,nb=(h[8]-32)/n;if(nb%1)throw Error('biçim '+t.f+' '+nb);const pad=h[8]-32-9*n;const o=[];const hd=h.slice();hd[0]=m;hd[8]=32+9*m;o.push(Buffer.from(hd.buffer),Buffer.from(nc.buffer));for(let c=0;c<9;c++){const s=col(c);o.push(Buffer.from(keep.map(j=>s[j])))}o.push(Buffer.from(r.subarray(64+h[8])));if(pad)throw Error('dolgu');const b=Buffer.concat(o);if(process.argv[2]!=='dene')fs.writeFileSync(new URL(t.f,D),t.gz?zlib.gzipSync(b,{level:9}):b)}
console.log({all,del,mv});
