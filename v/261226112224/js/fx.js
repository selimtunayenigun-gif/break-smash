// Cotton smoke, card chips, rubber marks, flames, rings: all effects look hand made too
import {T,NOISE,U} from './gfx.js';
import {clamp} from './road.js';
const N=220,M=360,S=900;
export class Fx{
  constructor(scene){
    this.s=scene;const g=new T.PlaneGeometry(2,2);g.setAttribute('aGl',new T.InstancedBufferAttribute(new Float32Array(N*4),4));
    /* smoke: soft sheets that always face the camera, lit from the side of the sun, torn by noise as they grow old */
    const m=this.pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:{value:new T.Vector3(.5,.8,.3)},uNight:U.night},vertexShader:'attribute vec4 aGl;varying vec2 q;varying vec4 g;varying vec3 c;varying float d;void main(){q=position.xy;g=aGl;c=instanceColor;vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz);d=-p.z;p.xy+=position.xy*s;p.z+=s*.35;gl_Position=projectionMatrix*p;}',
     fragmentShader:NOISE+'varying vec2 q;varying vec4 g;varying vec3 c;varying float d;uniform vec3 uSun;uniform float uNight;void main(){float r=length(q);if(r>1.)discard;float a=cos(g.w),b=sin(g.w);vec2 k=mat2(a,-b,b,a)*q;float n=vn(vec3(k*2.1,g.w*3.+g.y*1.1))*.62+vn(vec3(k*5.3,g.w*5.-g.y))*.38;float al=smoothstep(1.,.18,r+(n-.5)*.95)*smoothstep(-.02,.45,n+.42-g.y*.62);vec3 nr=normalize(vec3(q+(n-.5)*.8,sqrt(max(0.,1.-r*r))+.15));vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);float l=.62+.38*dot(nr,L);vec3 col=c*l*mix(1.,.30,uNight);col+=c*g.x*(.6+n)*(1.-r*.6);gl_FragColor=vec4(col,al*g.z*smoothstep(.6,3.5,d));}'});
    this.puffs=new T.InstancedMesh(g,m,N);this.puffs.frustumCulled=false;this.puffs.castShadow=false;this.puffs.renderOrder=4;this.puffs.setColorAt(0,new T.Color());this.puffs.count=0;scene.add(this.puffs);this.P=[];
    this.chips=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.6}),M);this.chips.frustumCulled=false;this.chips.setColorAt(0,new T.Color());this.chips.count=0;scene.add(this.chips);this.C=[];
    // rubber marks
    const b=this.sk=new T.BufferGeometry();this.sp=new Float32Array(S*12);this.sa=new Float32Array(S*4);const I=[];for(let i=0;i<S;i++){const k=i*4;I.push(k,k+1,k+2,k,k+2,k+3)}b.setAttribute('position',new T.BufferAttribute(this.sp,3).setUsage(T.DynamicDrawUsage));b.setAttribute('a',new T.BufferAttribute(this.sa,1).setUsage(T.DynamicDrawUsage));b.setIndex(I);this.si=0;
    const sm=new T.Mesh(b,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute float a;varying float k;void main(){k=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(.02,.018,.02,k);}'}));sm.frustumCulled=false;sm.renderOrder=1;scene.add(sm);
    this.rings=[];this.rm=new T.TorusGeometry(1,.045,8,64).rotateX(Math.PI/2);
    this.fl=new T.InstancedMesh(new T.ConeGeometry(.5,1,10,1,true).rotateX(-Math.PI/2).translate(0,0,-.5),new T.MeshBasicMaterial({transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),32);this.fl.frustumCulled=false;this.fl.setColorAt(0,new T.Color());scene.add(this.fl);this.fn=0;
    this.o=new T.Object3D();this.c=new T.Color();
  }
  puff(x,y,z,r,col,life=1,vx=0,vy=.8,vz=0,glow=0,grow=1.4,o=.62){if(this.P.length>=N)this.P.shift();this.P.push({x,y,z,r,c:col,l:life,t:0,vx,vy,vz,g:glow,k:grow,o,a:Math.random()*6})}
  chip(x,y,z,s,col,vx,vy,vz,life=1.6,float=0){if(this.C.length>=M)this.C.shift();this.C.push({x,y,z,s,c:col,vx,vy,vz,l:life,t:0,a:Math.random()*6,b:Math.random()*6,w:(Math.random()-.5)*14,f:float})}
  sparks(x,y,z,n,vx=0,vz=0){for(let i=0;i<n;i++)this.chip(x,y,z,[.05,.05,.16],'#ffd98a',vx*.4+(Math.random()-.5)*9,2+Math.random()*5,vz*.4+(Math.random()-.5)*9,.5)}
  boom(x,y,z,s=1,col=null){
    for(let i=0;i<16;i++){const a=Math.random()*6.28,q=Math.random()*2.2*s;this.puff(x+Math.cos(a)*q*.4,y+.4+Math.random()*s,z+Math.sin(a)*q*.4,(.55+Math.random()*.8)*s,['#ffd76a','#ff9a3c','#f2622a','#e23b22'][i%4],.55+Math.random()*.4,Math.cos(a)*q*2.4,2.5+Math.random()*4,Math.sin(a)*q*2.4,3.2,1.5)}
    for(let i=0;i<14;i++){const a=Math.random()*6.28,q=1+Math.random()*2.5;this.puff(x,y+1,z,(.7+Math.random()*.9)*s,['#4b4a50','#6b6a70','#8b8a90'][i%3],1.3+Math.random()*1.1,Math.cos(a)*q,2+Math.random()*3,Math.sin(a)*q,0,1.9)}
    for(let i=0;i<26;i++){const a=Math.random()*6.28,v=4+Math.random()*10;this.chip(x,y+.6,z,[.10+Math.random()*.3,.05+Math.random()*.08,.10+Math.random()*.4],col&&i%2?col:['#222','#55585e','#c9ccd1'][i%3],Math.cos(a)*v,4+Math.random()*9,Math.sin(a)*v,2.2)}
    this.ring(x,y+.3,z,7*s,'#ffcf8a',.45);this.flash=Math.max(this.flash||0,.5*s);
  }
  confetti(x,y,z,n=90){const c=['#e8762b','#f1efe9','#2f8d8b','#efb52c','#c62f2a','#2f63ad'];for(let i=0;i<n;i++)this.chip(x+(Math.random()-.5)*12,y+Math.random()*3,z+(Math.random()-.5)*12,[.16,.02,.24],c[i%6],(Math.random()-.5)*7,5+Math.random()*8,(Math.random()-.5)*7,4.5,1)}
  ring(x,y,z,R,col,t=.6){const m=new T.Mesh(this.rm,new T.MeshBasicMaterial({color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.position.set(x,y,z);this.s.add(m);this.rings.push({m,R,t:0,l:t})}
  skid(a,b,w,k){const i=this.si;this.si=(i+1)%S;const p=this.sp,q=i*12,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2;p.set([a[0]-nx,a[1]+.03,a[2]-nz,a[0]+nx,a[1]+.03,a[2]+nz,b[0]+nx,b[1]+.03,b[2]+nz,b[0]-nx,b[1]+.03,b[2]-nz],q);this.sa.fill(k,i*4,i*4+4);this.dirty=true}
  flame(x,y,z,yaw,L,r,col,pitch=0){if(this.fn>=32)return;const o=this.o;o.position.set(x,y,z);o.rotation.set(-pitch,yaw,0,'YXZ');o.scale.set(r*2,r*2,L);o.updateMatrix();this.fl.setMatrixAt(this.fn,o.matrix);this.fl.setColorAt(this.fn,this.c.set(col).multiplyScalar(2.4));this.fn++}
  update(dt,h){
    const o=this.o;let n=0;this.P=this.P.filter(p=>(p.t+=dt)<p.l);const gl=this.puffs.geometry.attributes.aGl;for(const p of this.P){const k=p.t/p.l,s=p.r*(k<.18?.45+k/.18*.55:1)*(1+k*(p.k-1))*1.45;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=1-dt*1.6;p.vz*=1-dt*1.6;p.vy*=1-dt*1.1;o.position.set(p.x,p.y,p.z);o.rotation.set(0,0,0);o.scale.setScalar(Math.max(.001,s));o.updateMatrix();this.puffs.setMatrixAt(n,o.matrix);this.c.set(p.c);if(p.g)this.c.lerp(DARK,clamp((k-.45)*1.8,0,1));this.puffs.setColorAt(n,this.c);gl.setXYZW(n,p.g*(1-k),k,(p.o??.62)*(k<.12?k/.12:1)*(1-k*k),p.a+p.t*.35);n++}
    this.puffs.count=n;if(n){this.puffs.instanceMatrix.needsUpdate=this.puffs.instanceColor.needsUpdate=gl.needsUpdate=true}
    n=0;this.C=this.C.filter(p=>(p.t+=dt)<p.l);for(const p of this.C){p.vy-=(p.f?4:18)*dt;if(p.f){p.vx*=1-dt;p.vz*=1-dt;p.vy=Math.max(p.vy,-2.2)}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=h(p.x,p.z,p.y)+.05;if(p.y<g){p.y=g;p.vy=Math.abs(p.vy)>1.5&&!p.f?-p.vy*.4:0;p.vx*=.7;p.vz*=.7;p.w*=.6}p.a+=p.w*dt;p.b+=p.w*.7*dt;o.position.set(p.x,p.y,p.z);o.rotation.set(p.a,p.b,0);const e=Math.min(1,(p.l-p.t)*3);o.scale.set(p.s[0]*e,p.s[1]*e,p.s[2]*e);o.updateMatrix();this.chips.setMatrixAt(n,o.matrix);this.chips.setColorAt(n,this.c.set(p.c));n++}
    this.chips.count=n;if(n){this.chips.instanceMatrix.needsUpdate=this.chips.instanceColor.needsUpdate=true}
    this.rings=this.rings.filter(r=>{r.t+=dt;const k=r.t/r.l;if(k>=1){this.s.remove(r.m);r.m.material.dispose();return false}const e=1-(1-k)**3;r.m.scale.set(r.R*e+.01,2+r.R*.4*(1-k),r.R*e+.01);r.m.material.opacity=(1-k)*.9;return true});
    if(this.dirty){this.sk.attributes.position.needsUpdate=this.sk.attributes.a.needsUpdate=true;this.dirty=false}
    this.fl.count=this.fn;if(this.fn){this.fl.instanceMatrix.needsUpdate=this.fl.instanceColor.needsUpdate=true}this.fn=0;this.flash=Math.max(0,(this.flash||0)-dt*2.6);
  }
}
const DARK=new T.Color('#3a3638');

/* rain: thin threads in a box around the camera; speed bends them towards you */
export class Rain{
  constructor(scene,n=850){
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('a',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
    this.u={o:{value:new T.Vector3()},c:{value:new T.Vector3()},v:{value:new T.Vector3()},f:{value:new T.Vector3()},k:{value:.16}};this.p=null;
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:'attribute vec4 a;uniform vec3 o,c,v;varying float al;void main(){vec3 B=vec3(34.,17.,34.);vec3 w=a.xyz*B+o*(.85+.3*a.w);w=mod(w-c+B*.5,B)+c-B*.5+vec3(0.,3.,0.);vec3 d=v*(.020+.012*a.w);vec3 p=w-d*position.y;vec4 q=viewMatrix*vec4(p,1.);vec3 e=normalize((viewMatrix*vec4(d,0.)).xyz);vec3 s=normalize(cross(e,normalize(q.xyz)));float z=-q.z;q.xyz+=s*position.x*(.004+z*.0009);al=(1.-position.y*.8)*smoothstep(1.2,4.,z)*smoothstep(22.,10.,z);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float k;varying float al;void main(){gl_FragColor=vec4(.86,.91,.95,al*k*2.);}'}));this.m.frustumCulled=false;this.m.renderOrder=6;scene.add(this.m);
  }
  update(dt,cam){const u=this.u,p=cam.position;if(!this.p)this.p=p.clone();const V=u.f.value;if(dt>0){V.subVectors(p,this.p).divideScalar(dt);if(V.length()>120)V.set(0,0,0)}this.p.copy(p);const W=[1.6,-15,.8];u.o.value.x+=W[0]*dt;u.o.value.y+=W[1]*dt;u.o.value.z+=W[2]*dt;u.v.value.set(W[0]-V.x*.55,W[1]-V.y*.5,W[2]-V.z*.55);u.c.value.copy(p)}
}
