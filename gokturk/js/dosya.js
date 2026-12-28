// Oyun verisini getirir. Site ham .bin dosyalarını okur; paketli sayfada (html data-paket) aynı veri base64 metin olarak gelir,
// 4 km'lik şehir parçaları da üçe üç kümeler hâlinde tek dosyada durur (tools/gokturk_yayin.mjs).
const R=document.documentElement,PK='paket' in R.dataset,url=n=>new URL('../d/'+n,import.meta.url);
/* admin sürümü: her şey açık, para bitmez, kayıt ayrı */
export const ADMIN='admin' in R.dataset;
const al=async n=>{const c=new AbortController(),z=setTimeout(()=>c.abort(),25e3);let r;try{r=await fetch(url(n),{signal:c.signal})}finally{clearTimeout(z)}if(!r.ok)throw Error(n+' '+r.status);return r};
const coz=s=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b};
const kume=new Map();
export async function veri(n){
  if(!PK)return new Uint8Array(await(await al(n+'.bin')).arrayBuffer());
  const m=/^p\/(\d+)$/.exec(n);if(!m)return coz(await(await al(n+'.js')).text().then(s=>s.slice(2)));
  const k=+m[1],q=((k/14|0)/3|0)*5+((k%14)/3|0);let p=kume.get(q);
  if(!p){p=al('p'+q+'.js').then(r=>r.text()).then(s=>JSON.parse(s.slice(2)));kume.set(q,p);p.catch(()=>kume.delete(q));if(kume.size>4)kume.delete(kume.keys().next().value)}
  const o=await p;if(!o[k])throw Error('parça '+k);return coz(o[k])}
