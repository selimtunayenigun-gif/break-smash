"""Göktürk: İstanbul planını pişirir (yükselti, kıyı, bitki, yoğunluk, ana yollar).
Binalar burada YOKTUR; oyun onları kendisi üretir. Kaynak: Overture Maps (ODbL) + Terrarium yükselti karoları.
Kullanım: python gokturk_plan.py <veri klasörü> <çıktı klasörü>"""
import sys,json,gzip,math,numpy as np,shapely
import pyarrow.parquet as pq
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
SRC,OUT=sys.argv[1:3]
LON,LAT,KX,KY=29.02,41.055,83950.,111070.
SIZE=56000.;HALF=SIZE/2;N=2048;M=4096
def P(c,n):  # lon/lat -> pixel
    c=np.asarray(c);return np.stack([((c[:,0]-LON)*KX+HALF)/SIZE*n,((LAT-c[:,1])*KY+HALF)/SIZE*n],1)
def rings(g):
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for q in g.geoms:yield from rings(q)
def fill(img,g,n,v,hole=0):
    d=ImageDraw.Draw(img)
    for p in rings(g):
        a=P(p.exterior.coords,n)
        if len(a)>2:d.polygon([tuple(x) for x in a],fill=v)
        for h in p.interiors:
            b=P(h.coords,n)
            if len(b)>2:d.polygon([tuple(x) for x in b],fill=hole)
def lines(g):
    if g.geom_type=='LineString':yield g
    elif hasattr(g,'geoms'):
        for q in g.geoms:yield from lines(q)
nm=lambda n:(n or {}).get('primary') if n else None
rd=lambda f,c=None:pq.read_table(f'{SRC}/{f}.parquet',columns=c).to_pylist()

def water():
    im=Image.new('L',(M,M),0)
    for r in rd('water'):
        if r['subtype'] in('ocean','lake','reservoir','river','water','canal') and r['class'] not in('swimming_pool','wastewater'):
            g=shapely.from_wkb(r['geometry'])
            if r['subtype']=='ocean' or g.area*KX*KY>12000:fill(im,g,M,255)
    w=np.asarray(im)>127
    px=SIZE/M
    sd=(nd.distance_transform_edt(w)-nd.distance_transform_edt(~w))*px     # >0 water
    lake,_=nd.label(w);return w,sd,lake
def veg():
    im=Image.new('L',(N,N),30)
    V={'forest':255,'shrub':120,'grass':95,'crop':60,'wetland':80,'urban':10,'barren':12}
    L=[r for r in rd('land_cover',['geometry','subtype','cartography']) if r['cartography']['max_zoom']==15];L.sort(key=lambda r:V.get(r['subtype'],0))
    for r in L:fill(im,shapely.from_wkb(r['geometry']),N,V.get(r['subtype'],0),20)
    base=np.asarray(im).copy()
    im2=Image.new('L',(N,N),0)
    for r in rd('land_use',['geometry','subtype','class']):
        c=r['class'];v={'park':150,'cemetery':190,'forest':240,'garden':140,'golf_course':120,'nature_reserve':0,'grass':100,'pitch':70}.get(c,0)
        if v:
            g=shapely.from_wkb(r['geometry'])
            if 'Polygon' in g.geom_type and g.area*KX*KY<6e6:fill(im2,g,N,v)   # dev koruma alanı poligonları orman değildir
    return np.maximum(base,np.asarray(im2))
def roads():
    keep=[];im=Image.new('L',(M,M),0);d=ImageDraw.Draw(im)
    W={'motorway':3,'trunk':2.4,'primary':1.5,'secondary':1}
    for r in rd('segment',['geometry','class','names']):
        if r['class'] not in W:continue
        g=shapely.from_wkb(r['geometry'])
        for l in lines(g):
            c=np.asarray(l.coords);a=P(c,M)
            if r['class']!='secondary':d.line([tuple(x) for x in a],fill=255,width=1)
            if r['class'] in('motorway','trunk') or r['class']=='primary':
                q=np.stack([(c[:,0]-LON)*KX,(LAT-c[:,1])*KY],1);keep.append((r['class'],nm(r['names']),q))
    sd=nd.distance_transform_edt(np.asarray(im)<128)*SIZE/M
    return keep,sd
def build():
    T=pq.read_table(f'{SRC}/building.parquet',columns=['geometry','height','num_floors'])
    g=shapely.from_wkb(T['geometry'].to_numpy(zero_copy_only=False));c=shapely.centroid(g);A=shapely.area(g)*KX*KY
    x=shapely.get_x(c);y=shapely.get_y(c);h=T['height'].to_numpy(zero_copy_only=False).astype(float);f=T['num_floors'].to_numpy(zero_copy_only=False).astype(float)
    K=512;q=P(np.stack([x,y],1),K);ix,iy=q[:,0].astype(int),q[:,1].astype(int);ok=(ix>=0)&(iy>=0)&(ix<K)&(iy<K)
    ar=np.zeros((K,K));np.add.at(ar,(iy[ok],ix[ok]),A[ok]);cnt=np.zeros((K,K));np.add.at(cnt,(iy[ok],ix[ok]),1)
    fl=np.where(np.isfinite(f),f,h/3.2);k=ok&np.isfinite(fl)&(fl>0)&(fl<20)&(np.abs(h-13)>.01)
    s=np.zeros((K,K));w=np.zeros((K,K));np.add.at(s,(iy[k],ix[k]),fl[k]);np.add.at(w,(iy[k],ix[k]),1)
    S=lambda a,r:nd.gaussian_filter(a,r)
    e=1e-6;loc=(S(s,2)+.05*S(s,8)+.004*S(s,30)+4.5e-5)/(S(w,2)+.05*S(w,8)+.004*S(w,30)+1e-5)
    cell=(SIZE/K)**2;cov=np.clip(S(ar,.6)/cell,0,1);mean=np.where(cnt>0,ar/np.maximum(cnt,1),0);ms=S(ar,1)/np.maximum(S(cnt,1),1e-3)
    return cov,loc,ms
with ThreadPoolExecutor(4) as ex:
    fw,fv,fr,fb=ex.submit(water),ex.submit(veg),ex.submit(roads),ex.submit(build)
    w,sd,_=fw.result();vg=fv.result().copy();vg[sd[::2,::2]>0]=0;keep,rsd=fr.result();cov,fl,ms=fb.result()
# elevation
D=np.load(f'{SRC}/dem.npz');H=D['H'];Z=int(D['Z']);x0,y0=int(D['x0']),int(D['y0'])
g=(np.arange(1024)+.5)/1024*SIZE-HALF;lon=LON+g/KX;lat=LAT-g/KY
tx=(lon+180)/360*2**Z;r=np.radians(lat);ty=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*2**Z
YY,XX=np.meshgrid((ty-y0)*256-.5,(tx-x0)*256-.5,indexing='ij')
Hs=nd.gaussian_filter(H,.7);e=nd.map_coordinates(Hs,[YY,XX],order=1,mode='nearest')
s1=sd.reshape(1024,4,1024,4).mean((1,3))
e=np.where(s1>0,0,np.maximum(e,1.5));e=np.clip(e,0,510)
inland=(s1>0)  # lakes above sea level are kept at sea level in game
q=np.round(e*4).astype(np.int32)                                        # .25 m steps
def pack(a,name):
    a=a.astype(np.int32);p=a.copy();p[:,1:]-=a[:,:-1];p[1:,:]-=a[:-1,:];p[1:,1:]+=a[:-1,:-1]
    z=np.where(p>=0,p*2,-p*2-1);assert z.max()<65536
    b=np.concatenate([(z&255).astype(np.uint8).ravel(),(z>>8).astype(np.uint8).ravel()]).tobytes() if z.max()>255 else z.astype(np.uint8).tobytes()
    c=gzip.compress(b,9,mtime=0);open(f'{OUT}/{name}.bin','wb').write(c);print(name,a.shape,'wide' if z.max()>255 else 'byte',len(c)//1024,'KB')
pack(q,'yukselti')
s2=sd.reshape(N,2,N,2).mean((1,3));pack(np.clip(np.round(s2/2.5),-100,100).astype(int)+100,'kiyi')     # 2.5 m steps, 100 = shore
v2=nd.gaussian_filter(vg.astype(float),1.0)[::2,::2];pack(np.round(v2/16).astype(int),'bitki')
r2=rsd.reshape(N,2,N,2).mean((1,3));pack(np.clip(np.round(r2/6),0,20).astype(int),'yolalan')
pack(np.round(np.clip(cov*1.0,0,1)*63).astype(int),'doluluk');pack(np.clip(np.round(fl*4),0,120).astype(int),'kat');pack(np.clip(np.round(np.sqrt(np.clip(ms,0,4000))),0,63).astype(int),'taban')
# roads -> polylines
cls={'motorway':0,'trunk':1,'primary':2};out=[]
for c,n,p in keep:
    if (np.abs(p)>HALF-200).any():continue
    l=shapely.LineString(p).simplify(3.0);
    if l.length<25:continue
    out.append((cls[c],np.round(np.asarray(l.coords)/2).astype(int)))
buf=bytearray()
def vi(v):
    v=v*2 if v>=0 else -v*2-1
    while v>127:buf.append(v&127|128);v>>=7
    buf.append(v)
vi(len(out))
for c,p in out:
    vi(c);vi(len(p));px,py=0,0
    for a,b in p.tolist():vi(a-px);vi(b-py);px,py=a,b
z=gzip.compress(bytes(buf),9,mtime=0);open(f'{OUT}/yollar.bin','wb').write(z);print('roads',len(out),sum(len(p) for _,p in out),len(z)//1024,'KB')
if len(sys.argv)>3:
    im=np.zeros((1024,1024,3),np.uint8);im[...,0]=np.clip(e,0,255);im[...,1]=v2;im[...,2]=np.where(s1>0,200,0);im[r2[::2,::2]<14]=(255,220,120);Image.fromarray(im).save(sys.argv[3]+'/plan.png')
    Image.fromarray(np.concatenate([np.clip(cov*400,0,255),np.clip(fl*12,0,255),np.clip(ms/3,0,255)],1).astype(np.uint8)).save(sys.argv[3]+'/yogun.png')
