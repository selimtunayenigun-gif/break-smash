// Small helpers for the interface: elements, icons, sheets, talk scenes
const $=document.getElementById('ui');
export const ui=$;
const P=(d,s='')=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const F=d=>`<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${d}</svg>`;
export const IC={
  play:F('<path d="M12 6.5c0-2 2.200-3.200 3.900-2.200l27 17.500c1.600 1 1.600 3.400 0 4.400l-27 17.500c-1.700 1.100-3.900-.2-3.900-2.200z"/>'),
  flag:F('<path d="M9 4a3 3 0 0 1 3 3v1h29a2 2 0 0 1 1.700 3.100L37 19.500l5.700 8.400A2 2 0 0 1 41 31H12v11a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3z"/><path d="M12 8h7v7h-7zm14 0h7v7h-7zm-7 7h7v8h-7zm14 0h4.500l-3 4.500 2.300 3.500H33zM12 23h7v8h-7zm14 0h7v8h-7z" fill="#fff" opacity=".9"/>'),
  map:F('<path d="M24 3c8.300 0 15 6.500 15 14.600C39 28.500 24 45 24 45S9 28.500 9 17.600C9 9.500 15.700 3 24 3zm0 8.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13z"/>'),
  tool:F('<path d="M30.500 4.500a12 12 0 0 1 4.600.3l-7 7 1.300 6.800 6.800 1.300 7-7a12 12 0 0 1-15.700 14.200L14.200 40.400a4.700 4.700 0 0 1-6.600-6.600L20.900 20.500a12 12 0 0 1 9.600-16z"/>'),
  gear:F('<path d="M20.500 3h7l1.100 5.300 3.700 1.500 4.500-3 5 5-3 4.500 1.500 3.700L45.600 21v7l-5.300 1.100-1.500 3.700 3 4.500-5 5-4.500-3-3.700 1.500L27.500 46h-7l-1.100-5.300-3.700-1.500-4.500 3-5-5 3-4.500-1.500-3.700L2.400 28v-7l5.300-1.100 1.500-3.700-3-4.500 5-5 4.500 3 3.700-1.500zM24 16.500a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/>'),
  back:P('<path d="M29 9 14 24l15 15"/>'),menu:P('<path d="M8 13h32M8 24h32M8 35h32"/>'),pause:F('<rect x="10" y="7" width="10" height="34" rx="3"/><rect x="28" y="7" width="10" height="34" rx="3"/>'),x:P('<path d="m11 11 26 26M37 11 11 37"/>'),
  coin:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#ffc531"/><circle cx="24" cy="24" r="15" fill="#e89a12"/><path d="M19 14h7c6 0 10 4 10 10s-4 10-10 10h-7z" fill="#ffe08a"/></svg>',
  gas:F('<path d="M17 4h14a4 4 0 0 1 4 3.700l2.500 32A4 4 0 0 1 33.500 44h-19a4 4 0 0 1-4-4.300l2.500-32A4 4 0 0 1 17 4z"/><path d="M18 13h12M17.500 21h13M17 29h14M16.500 37h15" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/>'),
  brk:F('<path d="M8 12h32a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><path d="M13 19v10M20.500 19v10M28 19v10M35.500 19v10" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/>'),
  nit:F('<path d="M27 2c1 8 11 12 11 25a14 14 0 0 1-28 0c0-6 3-9 5-13 1 3 2 5 4 6 0-7 3-13 8-18z"/><path d="M24 24c1 4 5 5 5 10a5 5 0 0 1-10 0c0-4 4-6 5-10z" fill="#fff"/>'),
  l:P('<path d="M30 8 14 24l16 16"/>'),r:P('<path d="m18 8 16 16-16 16"/>'),
  zaman:P('<circle cx="24" cy="26" r="17"/><path d="M24 16v10l7 5M19 3h10"/>'),nitro:F('<path d="M27 2c1 8 11 12 11 25a14 14 0 0 1-28 0c0-6 3-9 5-13 1 3 2 5 4 6 0-7 3-13 8-18z"/>'),
  sok:P('<circle cx="24" cy="24" r="5" fill="currentColor"/><path d="M13 13a15.500 15.500 0 0 0 0 22M35 13a15.500 15.500 0 0 1 0 22M6 7a24 24 0 0 0 0 34M42 7a24 24 0 0 1 0 34" stroke-width="4.500"/>'),
  rampa:F('<path d="M4 38c16-1 28-9 36-26a2 2 0 0 1 4 .8V38a4 4 0 0 1-4 4H4.500a2 2 0 0 1-.5-4z"/>'),buyu:P('<path d="M24 41V9M10 22 24 8l14 14"/>'),kucul:P('<path d="M24 7v32M10 26l14 14 14-14"/>'),
  cam:P('<rect x="5" y="13" width="38" height="26" rx="5"/><circle cx="24" cy="26" r="7"/><path d="M17 13l3-5h8l3 5"/>'),target:P('<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="4" fill="currentColor"/>'),lock:F('<path d="M24 3a11 11 0 0 1 11 11v5h1a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V23a4 4 0 0 1 4-4h1v-5A11 11 0 0 1 24 3zm0 6a5 5 0 0 0-5 5v5h10v-5a5 5 0 0 0-5-5z"/>')
};
export function el(html,on){const t=document.createElement('template');t.innerHTML=html.trim();const n=t.content.firstElementChild;if(on)for(const k in on)n.querySelectorAll(k).forEach(q=>q.addEventListener('click',e=>on[k](q,e)));return n}
export const show=(n,keep)=>{if(!keep)$.replaceChildren();$.append(n);return n};
let tt=0;export function toast(s){$.querySelector('.toast')?.remove();const n=el('<div class="toast" role="status"></div>');n.textContent=s;$.append(n);clearTimeout(tt);tt=setTimeout(()=>n.remove(),2600)}
/* start lights: n red lamps on, -1 = all out, go */
export function lights(n){let c=$.querySelector('.count');if(n<0){c?.remove();return}if(!c){c=el('<div class="count" aria-hidden="true"><i></i><i></i><i></i><i></i></div>');$.append(c)}[...c.children].forEach((q,i)=>q.classList.toggle('on',i<n))}
/* yes/no question */
export function ask(title,text,yes='Evet',no='Vazgeç'){return new Promise(done=>{const n=el(`<div class="sheet solid pad" style="justify-content:center;z-index:9"><div class="card" style="max-width:calc(var(--u)*96);gap:calc(var(--u)*3)"><h3></h3><p></p><div class="row"><button class="btn y"></button><button class="btn k n"></button></div></div></div>`);n.querySelector('h3').textContent=title;n.querySelector('p').textContent=text;n.querySelector('.y').textContent=yes;n.querySelector('.n').textContent=no;const f=v=>{n.remove();done(v)};n.querySelector('.y').onclick=()=>f(true);n.querySelector('.n').onclick=()=>f(false);$.append(n)})}
/* hold buttons: several fingers at once */
export function hold(n,f){const ids=new Set(),set=v=>{n.classList.toggle('on',v);f(v?1:0)};n.addEventListener('pointerdown',e=>{e.preventDefault();ids.add(e.pointerId);try{n.setPointerCapture(e.pointerId)}catch{}set(true)});const up=e=>{ids.delete(e.pointerId);if(!ids.size)set(false)};for(const k of ['pointerup','pointercancel','lostpointercapture'])n.addEventListener(k,up);n.addEventListener('contextmenu',e=>e.preventDefault())}
/* a dot on a line: put the finger on it and slide. f gets the place from -1 (left end) to 1 (right end) and whether it is held.
   The two ends are looked up on the screen, so it also works when the whole picture lies on its side */
export function slide(n,f){
  const [A,B]=n.querySelectorAll('u');let id=null,a,q,off=0;
  const at=e=>((e.clientX-a.left)*q[0]+(e.clientY-a.top)*q[1])*2-1,put=e=>f(Math.max(-1,Math.min(1,at(e)-off)),1);
  n.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{n.setPointerCapture(id)}catch{}a=A.getBoundingClientRect();const b=B.getBoundingClientRect(),x=b.left-a.left,y=b.top-a.top,l=x*x+y*y||1;q=[x/l,y/l];
    /* a finger on the dot takes it along from where it is; beside the dot the dot comes to the finger */
    off=at(e);if(Math.abs(off)>.40)off=0;n.classList.add('on');put(e)});
  n.addEventListener('pointermove',e=>{if(e.pointerId===id)put(e)});
  const up=e=>{if(e.pointerId!==id)return;id=null;n.classList.remove('on');f(0,0)};for(const k of ['pointerup','pointercancel','lostpointercapture'])n.addEventListener(k,up);n.addEventListener('contextmenu',e=>e.preventDefault());
}
