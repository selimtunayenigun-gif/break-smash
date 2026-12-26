// The model maker's desk: menu background and workshop
import {T,U,loadModel,Pool,worldMaterial,makeStudio,aimSun} from './gfx.js';
import {clamp,lerp} from './road.js';
import {loadCar,CarModel,DEF,CARS} from './cars.js';
import {gyro} from './input.js';
export class Garage{
  constructor(env){this.env=env;this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(30,1.7,.5,600);this.view='menu';this.yaw=.72;this.spin=0;this.zoom=1;this.t=0;this.cur=null;this.tk=0;this.pos=new T.Vector3(20,9,20);this.look=new T.Vector3();this.want=0;this.px=this.py=0;this.shelf=[]}
  async init(){
    const s=this.scene,m=await loadModel('masa');this.st=makeStudio(s,this.env.renderer,{top:'#24425a',mid:'#c99a6a',low:'#5a3a28',sun:[.55,.78,.42],sunCol:'#ffe2ba',sunPow:3.6,sky:'#b9cfe0',bounce:'#c98f5c',hemi:.95,env:.95,fogNear:90,fogFar:260,fog:'#a8784e',bokeh:.5,bokehCol:'#ffcf8a',soft:'#fff3e0',softPow:3.2});
    const wood=new T.MeshStandardMaterial({color:'#b57a48',roughness:.62});wood.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}`).replace('#include <color_fragment>',`float pl=floor(vW.z/6.5);vec2 g=vec2(vW.x*.09+pl*7.3,vW.z*2.4);float a=nn(g*vec2(1.,1.)+nn(g*.6)*2.2),b=nn(vec2(vW.x*.6,vW.z*19.));float e=smoothstep(.0,.05,abs(fract(vW.z/6.5)-.0))*smoothstep(1.,.95,fract(vW.z/6.5));diffuseColor.rgb*=(.62+.42*a+.16*b)*(.86+.24*hh(vec2(pl,3.)))*mix(.45,1.,e);`)};
    const d=new T.Mesh(new T.PlaneGeometry(240,150).rotateX(-Math.PI/2),wood);d.position.y=-.1;d.receiveShadow=true;s.add(d);
    const p=this.pool=new Pool(m,worldMaterial({teal:'#2c4a47',white:'#cfd2c9',orange:'#b5532c'}));s.add(p.group);const a=(t,x,z,r=0,sc=1,y=0)=>p.add(t,x,y,z,r,sc,[1,1,1],[1,1,1]);
    a('m_mat',0,0,Math.PI/2);a('m_doner',0,0);a('m_boya1',-9.5,-9);a('m_boya2',-6.2,-10.4);a('m_boya4',-12.4,-7.0);a('m_boya5',-13.2,-11.2);a('m_boya3',-9.4,-12.6);a('m_lamba',13.5,-10.5,-2.4,1.2);a('m_kupa',9.0,-13.5,.6,1.05);a('m_kutu',2.5,-19,-1.3,1.25);a('m_kutu',-6,-21,-1.75,1.1);a('m_firca',-7.2,7.6,.35);a('m_kalem',9.6,6.4,1.1);a('m_bant',11.8,1.6,.5);a('m_cetvel',-13.4,2,.05);a('m_maket',7.4,-7.6,.5,.8);for(let i=0;i<7;i++)a('m_vida',6.2+Math.sin(i*3.1)*1.1,4.2+Math.cos(i*2.3)*1.0,i,.8);
    const g=this.glow=new T.Mesh(new T.PlaneGeometry(4.6,6.4).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(0)}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){vec2 q=abs(u)*vec2(1.,1.);float d=length(max(q-vec2(.42,.55),0.))/.5;gl_FragColor=vec4(c*pow(max(0.,1.-d),1.8)*1.6,1.);}'}));g.position.y=.19;s.add(g);
  }
  async show(id,cfg){const k=++this.tk;if(this.cur&&this.cur.id===id){this.cur.set(cfg);this.neon(cfg);return}const m=await loadCar(id);if(k!==this.tk)return;const c=new CarModel(id,m,cfg);c.root.position.y=.17;c.drop=1;if(this.cur){this.scene.remove(this.cur.root);this.cur.dispose()}this.cur=c;this.scene.add(c.root);this.neon(cfg)}
  neon(cfg){this.glow.material.uniforms.c.value.set(cfg.neon||'#000000')}
  drag(dx,dy){this.yaw-=dx*.008;this.spin=-dx*.10;this.py=clamp(this.py+dy*.003,-.25,.5);this.free=3}
  update(dt){
    this.t+=dt;if(this.free>0)this.free-=dt;else this.yaw+=dt*(this.view==='menu'?.10:.05);this.spin*=1-dt*3;this.yaw+=this.spin*dt;
    // tilting the device moves the camera around the desk
    let gx=0,gy=0;if(gyro.live){gx=clamp((gyro.angle)/22,-1.4,1.4);gy=clamp(gyro.pitch/26,-1.2,1.2)}this.gx=lerp(this.gx||0,gx,1-Math.exp(-dt*7));this.gy=lerp(this.gy||0,gy,1-Math.exp(-dt*7));
    const V={menu:[11.2,.24,-2.2,.9],car:[10.2,.21,.55,.8],part:[9.8,.26,1.0,.8],wheel:[8.6,.13,1.2,.75],rear:[11.4,.30,1.6,1.0],top:[13.6,.62,1.6,.6]}[this.view]||[13,.27,0,1],e=V[1]+this.py+this.gy*.10,nar=this.view==='menu'?1:clamp(Math.pow(2.05/this.cam.aspect,1.15),1,1.5),D=V[0]*this.zoom*nar,a=.62+this.gx*.32;
    const p=new T.Vector3(Math.sin(a)*Math.cos(e)*D,V[3]+Math.sin(e)*D,Math.cos(a)*Math.cos(e)*D),r=new T.Vector3(Math.cos(a),0,-Math.sin(a)),k=1-Math.exp(-dt*5);
    const sh=this.view==='menu'?V[2]*(this.cam.aspect/1.9):V[2]*clamp((this.cam.aspect-1.3)/.8,.1,1.1);this.pos.lerp(p.addScaledVector(r,sh),k);this.look.lerp(new T.Vector3(0,V[3]*.72,0).addScaledVector(r,sh),k);
    this.cam.position.copy(this.pos);this.cam.lookAt(this.look);this.cam.fov=30;this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();
    if(this.cur){const c=this.cur;c.drop=Math.max(0,c.drop-dt*3.2);c.root.rotation.y=this.yaw;const q=c.drop;c.root.position.y=.17+q*q*2.4;c.pose(.22,0,0,0,null,q>0?0:0);c.u.uTail.value=.5;c.u.uHead.value=1}
    this.glow.rotation.y=this.yaw;this.pool.update(this.cam,0,0,9999,9999);aimSun(this.st.sun,0,0,-3,20,this.env.shSize||2048);
    const L=this.env.lens;L.k.f0.value=D*.55;L.k.f1.value=D+3.5;L.k.f2.value=D+22;L.k.tilt.value=1;L.k.band.value=.35;L.g.speed.value=L.g.gray.value=L.g.hurt.value=L.g.flash.value=0;
  }
}
