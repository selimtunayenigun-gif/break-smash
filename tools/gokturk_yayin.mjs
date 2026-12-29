// Gökdeniz'i paylaşılan tek sayfa için paketler: node tools/gokturk_yayin.mjs <çıktı klasörü> [admin]
// .bin verileri metne çevrilir, 4 km'lik şehir parçaları üçe üç kümelenir; kod aynen kopyalanır.
import {cpSync,readFileSync,writeFileSync,readdirSync,mkdirSync,rmSync,existsSync} from 'node:fs';
const [,,out,admin]=process.argv,src=new URL('../gokdeniz/',import.meta.url).pathname;
if(!out){console.error('çıktı klasörü gerekli');process.exit(1)}
if(existsSync(out)&&!existsSync(out+'/.yayin')){console.error('klasör zaten var ve bu araca ait değil: '+out);process.exit(1)}
rmSync(out,{recursive:true,force:true});mkdirSync(out+'/d',{recursive:true});writeFileSync(out+'/.yayin','');
for(const d of ['js','css'])cpSync(src+d,out+'/'+d,{recursive:true});
for(const f of readdirSync(src+'d')){if(f==='p')continue;if(f.endsWith('.bin'))writeFileSync(`${out}/d/${f.slice(0,-4)}.js`,'//'+readFileSync(src+'d/'+f).toString('base64'));else cpSync(src+'d/'+f,out+'/d/'+f)}
const K={};for(const f of readdirSync(src+'d/p')){const k=parseInt(f),q=((k/14|0)/3|0)*5+((k%14)/3|0);(K[q]||={})[k]=readFileSync(src+'d/p/'+f).toString('base64')}
for(const q in K)writeFileSync(`${out}/d/p${q}.js`,'//'+JSON.stringify(K[q]));
let h=readFileSync(src+'index.html','utf8').replace('<html lang="tr">',`<html lang="tr" data-paket${admin?' data-admin':''}>`).replace(/<link rel="manifest".*\n/,'');
if(admin)h=h.replace('<title>Gökdeniz</title>','<title>Gökdeniz (admin)</title>');
writeFileSync(out+'/index.html',h);
