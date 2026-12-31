// Çoğaltılmış gövde dizisi: yalnız kameranın gördükleri çizilir, gölgeye yalnız yakındakiler girer.
import * as T from './lib/three.module.min.js';
const kop=(s,mx)=>{const g=new T.InstancedBufferGeometry();g.index=s.index;for(const a in s.attributes)g.setAttribute(a,s.attributes[a]);for(const a of['iA','iB'])g.setAttribute(a,new T.InstancedBufferAttribute(new Float32Array(mx*4),4).setUsage(T.DynamicDrawUsage));g.instanceCount=0;return g};
export class Dizi{
  constructor(g,geo,mx,m,sm){this.k=[kop(geo,mx),kop(geo,Math.min(mx,220))];this.n=[0,0];this.q=[m,sm].map((mt,i)=>{const q=new T.Mesh(this.k[i],mt);q.frustumCulled=false;q.matrixAutoUpdate=false;q.visible=false;(i?g.shA:g.solid).add(q);if(i)q.layers.set(1);return q})}
  bos(){this.n[0]=this.n[1]=0}
  /* i: 0 görünen, 1 gölge; z verilirse iB.z yerine geçer */
  koy(i,A,B,e,z){const g=this.k[i],a=g.attributes.iA.array,b=g.attributes.iB.array;if(this.n[i]*4>=a.length)return;const f=this.n[i]++*4;for(let j=0;j<4;j++){a[f+j]=A[e+j];b[f+j]=B[e+j]}if(z!==undefined)b[f+2]=z}
  bit(){for(let i=0;i<2;i++){const n=this.n[i],g=this.k[i];g.instanceCount=n;this.q[i].visible=n>0;if(n)for(const a of['iA','iB']){const t=g.attributes[a];t.clearUpdateRanges();t.addUpdateRange(0,n*4);t.needsUpdate=true}}}
}
/* küre kesik koni içinde mi; ayrılmış nesne üretmeden */
export const gorur=(F,x,y,z,r)=>{if(!F)return 1;const P=F.planes;for(let i=0;i<5;i++){const p=P[i],n=p.normal;if(n.x*x+n.y*y+n.z*z+p.constant<-r)return 0}return 1};
