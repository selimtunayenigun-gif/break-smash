// Ağır üretim işleri karelere bölünür: bir karede hepsi birlikte en çok MS kadar çalışır.
const B={k:0,MS:4};
/* bütçe dışı iş de sayılır ama en az 1 ms hep kalır ki üretim durmasın */
export const harca=ms=>{B.k=Math.min(B.MS-1,B.k+ms)};
export const kareBasi=ms=>{B.k=0;if(ms)B.MS=ms};
/* üreteci bütçe bitene kadar ilerletir; bitince sonucu {v} olarak verir. hep=1: sonuna kadar */
export const dilim=(g,hep)=>{const t=performance.now();let r;if(!hep&&B.k>=B.MS)return null;do r=g.next();while(!r.done&&(hep||B.k+performance.now()-t<B.MS));B.k+=performance.now()-t;return r.done?{v:r.value}:null};
