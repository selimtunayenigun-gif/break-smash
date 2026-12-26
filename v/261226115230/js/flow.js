// Flow: drive clean and close to the limit and the city wakes up with the song. And the ghost of your best lap.
import {T,U,partGeometry,loadModel} from './gfx.js';
import {clamp,lerp,sstep} from './road.js';
export class Flow{
  constructor(){this.v=0;this.show=0;this.best=0}
  hit(v){this.v=Math.max(0,this.v-clamp((v-2)*.030,0,.55))}
  update(dt,c){
    if(c.dead>0){this.v=0;return}const s=clamp(c.spd/(c.S.v*.78),0,1.2),lat=clamp(Math.abs(c.ay||0)/27,0,1.2),off=c.kind>1&&!c.air;
    let d=s>.42?.010+.020*sstep(.45,.95,s)+.050*sstep(.45,.95,lat)*s+(c.drift?.030:0)+(c.air?.05:0):-.07*(1-s);
    if(off)d=-.14;this.v=clamp(this.v+d*dt*(1.15-.45*this.v),0,1);this.show+=(this.v-this.show)*(1-Math.exp(-dt*1.6));this.best=Math.max(this.best,this.v)}
  /* the picture opens up together with the song */
  paint(g,m){const v=this.show;g.sat.value=m.sat*(.84+.26*v);g.exp.value=m.exp*(.95+.09*v);g.bloom.value=.42+.34*v;g.vig.value=.44-.20*v;g.warm.value.set(lerp(1,m.warm[0],.35+.75*v),m.warm[1],lerp(1,m.warm[2],.35+.75*v));U.lit.value=clamp(m.lit+.42*v,0,1)}
}
const HZ=12,N=6,Q=[50,50,50,4000,4000,4000];
const pack=a=>{const b=new Uint8Array(Int16Array.from(a).buffer);let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(s)},unpack=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};
export class Ghost{
  /* two records for every route: from the grid and with a flying start */
  constructor(scene,key){this.scene=scene;this.key='dm0.g.'+key;this.rec=[];this.t=0;this.k=0;this.mesh=null;this.data=[this.read(0),this.read(1)]}
  read(k){try{const d=JSON.parse(localStorage.getItem(this.key+k)||'null');return d?{t:d.t,id:d.id,a:unpack(d.a)}:null}catch{return null}}
  get best(){return this.data[1]?.t||this.data[0]?.t||0}
  async load(){const id=(this.data[1]||this.data[0])?.id;if(!id)return;await this.body(id)}
  async body(id){if(this.id===id)return;this.id=id;const m=await loadModel(id);if(this.mesh)this.scene.remove(this.mesh);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{a:{value:.5}},vertexShader:'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))),1.5);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float f;uniform float a;void main(){gl_FragColor=vec4(vec3(.86,.94,1.)*(.35+f*1.3),a*(.10+.75*f));}'});
    this.mesh=new T.Mesh(partGeometry(m.parts.lod),mat);this.mesh.scale.setScalar(1/8000);this.mesh.renderOrder=5;this.mesh.visible=false;this.scene.add(this.mesh)}
  start(k){this.k=k;this.rec=[];this.t=0;this.n=0}
  tick(dt,c){this.t+=dt;if(this.t*HZ>=this.n){this.n++;let y=c.yaw%(2*Math.PI);if(y>Math.PI)y-=2*Math.PI;if(y<-Math.PI)y+=2*Math.PI;this.rec.push(c.x*Q[0],c.y*Q[1],c.z*Q[2],y*Q[3],clamp(c.pitch,-3,3)*Q[4],clamp(c.roll,-3,3)*Q[5])}
    const d=this.data[this.k],m=this.mesh;if(!m)return;if(!d){m.visible=false;return}const f=this.t*HZ,i=f|0,n=d.a.length/N;if(i>=n-1){m.visible=false;return}const q=f-i,g=j=>{const a=d.a[i*N+j]/Q[j],b=d.a[i*N+N+j]/Q[j];let e=b-a;if(j===3)e=Math.atan2(Math.sin(e),Math.cos(e));return a+e*q};
    m.position.set(g(0),g(1),g(2));m.rotation.set(g(4),g(3),g(5),'YXZ');const s=Math.hypot(m.position.x-c.x,m.position.z-c.z);m.material.uniforms.a.value=.75*sstep(2.5,8,s);m.visible=s<220&&s>2.5}
  /* returns true for a new record */
  lap(time,id){const k=this.k,d=this.data[k];if(d&&d.t<=time)return false;const a=Int16Array.from(this.rec);this.data[k]={t:time,id,a};try{localStorage.setItem(this.key+k,JSON.stringify({t:time,id,a:pack(a)}))}catch{}this.body(id);return true}
  hide(){if(this.mesh)this.mesh.visible=false}
}
