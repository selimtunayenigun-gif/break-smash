"""Göktürk 1/2: gerçek bina ayak izlerini dikdörtgenlere ayırır ve kat sayılarını tamamlar.
Kaynak: Overture Maps buildings (OSM, Microsoft, Google Open Buildings; ODbL), Sentinel-2, Copernicus DEM GLO-30.
python gokturk_bina.py <overture klasörü> <uydu klasörü> <ara çıktı klasörü>"""
import sys,time,numpy as np,shapely,pyarrow.parquet as pq,rasterio
from multiprocessing import Pool
from scipy import ndimage as nd
from scipy.spatial import cKDTree
G,U,OUT=sys.argv[1:4];LON,LAT,KX,KY,HALF=29.02,41.055,83950.,111070.,28000.
t0=time.time();say=lambda *a:print(round(time.time()-t0,1),*a,flush=True)
def local(g):return shapely.transform(g,lambda c:np.stack([(c[:,0]-LON)*KX,(LAT-c[:,1])*KY],1))

def cut(P):
    """çokgen köşeleri (m) -> [(cx,cz,açı,w,d)...]; en uzun kenarların yönünde hizalanır"""
    e=np.diff(P,axis=0);L=np.hypot(e[:,0],e[:,1]);a=np.arctan2(e[:,1],e[:,0]);s=(L*np.exp(4j*a)).sum();th=np.angle(s)/4
    c,q=np.cos(th),np.sin(th);R=P@np.array([[c,-q],[q,c]]);x0,z0=R.min(0);x1,z1=R.max(0);w,d=x1-x0,z1-z0
    x,z=R[:-1,0],R[:-1,1];A=abs(np.dot(x,np.roll(z,-1))-np.dot(z,np.roll(x,-1)))/2
    back=lambda r:((r[0]+r[2])/2*c-(r[1]+r[3])/2*q,(r[0]+r[2])/2*q+(r[1]+r[3])/2*c,th,r[2]-r[0],r[3]-r[1])
    if A<22:return[]
    if w*d<=0:return[]
    if A/(w*d)>.84 or A<70:
        k=min(1,(A/(w*d))**.5*1.02);mx,mz=(x0+x1)/2,(z0+z1)/2;return[back((mx-w*k/2,mz-d*k/2,mx+w*k/2,mz+d*k/2))]
    def grid(v,lo,hi):
        v=np.unique(np.clip(np.round(v,1),lo,hi));g=max(1.2,(hi-lo)/16);o=[lo]
        for u in v:
            if u-o[-1]>g and hi-u>g:o.append(u)
        o.append(hi);o=np.array(o)
        m=max((hi-lo)/9,4.)
        out=[o[0]]
        for u in o[1:]:
            n=max(1,int(np.ceil((u-out[-1])/m)));b=out[-1];out+= [b+(u-b)*(i+1)/n for i in range(n)]
        return np.array(out)
    X=grid(x,x0,x1);Z=grid(z,z0,z1);cx=(X[:-1]+X[1:])/2;cz=(Z[:-1]+Z[1:])/2;pg=shapely.polygons(R);shapely.prepare(pg)
    M=shapely.contains_xy(pg,*np.meshgrid(cx,cz));dx=np.diff(X);dz=np.diff(Z);out=[];tot=(M*dz[:,None]*dx).sum();cov=0
    if tot<=0:return[]
    M=M.copy()
    for _ in range(7):
        best=(0,);nx=len(dx);h=np.zeros(nx)
        run=np.zeros(nx,int)
        for j in range(len(dz)):
            run=np.where(M[j],run+1,0)
            for i in range(nx):
                m=10**6
                for k in range(i,nx):
                    m=min(m,run[k])
                    if m==0:break
                    ar=(X[k+1]-X[i])*(Z[j+1]-Z[j+1-m])
                    if ar>best[0]:best=(ar,i,k,j+1-m,j)
        if best[0]<18 or best[0]<tot*.05:break
        _,i,k,j0,j1=best;out.append(back((X[i],Z[j0],X[k+1],Z[j1+1])));M[j0:j1+1,i:k+1]=False;cov+=best[0]
        if cov>.93*tot:break
    return out
def work(a):
    o=[]
    for i,g in zip(*a):
        P=shapely.get_coordinates(shapely.get_exterior_ring(g))
        if len(P)<4:continue
        for r in cut(P):o.append((i,)+r)
    return np.array(o,np.float64).reshape(-1,6)

if __name__=='__main__':
    t=pq.read_table(G+'/building.parquet');g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False));say('okundu',len(g))
    ty=shapely.get_type_id(g);mp=np.where(ty==6)[0];g[mp]=[max(shapely.get_parts(q),key=lambda s:s.area) for q in g[mp]];g=local(g)
    c=shapely.centroid(g);cx,cz=shapely.get_x(c),shapely.get_y(c);ar=shapely.area(g);ok=(abs(cx)<HALF-2)&(abs(cz)<HALF-2)&(ar>22)&(shapely.get_type_id(g)==3)
    idx=np.where(ok)[0];say('kullanılan',len(idx));s=shapely.simplify(g[idx],.6)
    ch=[(idx[i:i+4000],s[i:i+4000]) for i in range(0,len(idx),4000)]
    with Pool(4) as p:R=np.concatenate(p.map(work,ch,chunksize=4))
    say('dikdörtgen',len(R),'bina başına',round(len(R)/len(idx),3))
    # ---- kat sayısı ----
    ht=t['height'].to_numpy(zero_copy_only=False).astype(float);nf=t['num_floors'].to_numpy(zero_copy_only=False).astype(float)
    cl=np.array([x or '' for x in t['class'].to_pylist()]);fl=np.where(nf>0,nf,np.where(ht>2,np.maximum(1,(ht-1.2)/3.1),np.nan));fl[(fl>75)]=np.nan
    m=np.load(U+'/med.npy').astype(np.float32)/1e4;N=m.shape[0];ij=lambda x,z:(np.clip(((z+HALF)/56000*N),0,N-1),np.clip(((x+HALF)/56000*N),0,N-1))
    J,I=ij(cx,cz);pick=lambda a,dj=0,di=0:nd.map_coordinates(a,[J+dj-.5,I+di-.5],order=1,mode='nearest')
    lum=m[...,:3].mean(2);nir=m[...,3];ndvi=(nir-m[...,0])/(nir+m[...,0]+1e-4)
    # yüzey modeli - çıplak arazi
    W=29.02-HALF/KX;T=LAT+HALF/KY;n2=2240;xs=(np.arange(n2)+.5)/n2*56000-HALF;lo=LON+xs/KX;la=LAT-xs/KY;D=np.zeros((n2,n2),np.float32)
    for a in(40,41):
        for b in('028','029'):
            with rasterio.open(f'{U}/{a}{b}.tif') as d:
                A=d.read(1);tr=~d.transform;px=(lo*tr.a+tr.c);py=(la*tr.e+tr.f);jx=(px>=0)&(px<A.shape[1]);jy=(py>=0)&(py<A.shape[0])
                if jx.any() and jy.any():D[np.ix_(jy,jx)]=nd.map_coordinates(A,np.meshgrid(py[jy]-.5,px[jx]-.5,indexing='ij'),order=1,mode='nearest')
    np.save(OUT+'/dsm.npy',D);lowp=nd.gaussian_filter(nd.minimum_filter(nd.gaussian_filter(D,.6),7),2.2);low2=nd.gaussian_filter(nd.percentile_filter(D,15,13),2.5);J2,I2=(cz+HALF)/56000*n2-.5,(cx+HALF)/56000*n2-.5
    p2=lambda a:nd.map_coordinates(a,[J2,I2],order=1,mode='nearest');gy,gx=np.gradient(nd.gaussian_filter(D,2),25.);slope=np.hypot(gx,gy)
    lum5=nd.uniform_filter(lum,15);area=ar;per=shapely.length(g);tree=cKDTree(np.c_[cx,cz]);kn=np.where(ok&~np.isnan(fl))[0];kt=cKDTree(np.c_[cx[kn],cz[kn]])
    dd,ii=kt.query(np.c_[cx,cz],k=13,workers=4);self_=dd[:,0]<.01;w=1/(dd+25);w[:,0][self_]=0;w[:,12][~self_]=0;F=fl[kn][ii];kav=(F*w).sum(1)/w.sum(1);kmed=np.median(F[:,1:],1);kd=dd[:,1]
    cn=np.load(U+'/cnt.npy') if False else None
    hist,_,_=np.histogram2d(cz,cx,bins=560,range=[[-HALF,HALF]]*2);dens=nd.gaussian_filter(hist,1.5);arh,_,_=np.histogram2d(cz,cx,bins=560,range=[[-HALF,HALF]]*2,weights=np.minimum(ar,4000));cov=nd.gaussian_filter(arh,1.5)
    J3,I3=np.clip((cz+HALF)/100,0,559).astype(int),np.clip((cx+HALF)/100,0,559).astype(int)
    cid={k:i for i,k in enumerate(np.unique(cl))};X=np.stack([cx,cz,np.log(np.maximum(area,1)),per/np.sqrt(np.maximum(area,1)),np.array([cid[k] for k in cl]),p2(D-lowp),p2(nd.gaussian_filter(D-lowp,1.2)),p2(D-low2),p2(nd.gaussian_filter(D-low2,3)),p2(slope),p2(D),kav,kmed,np.log(kd+1),dens[J3,I3],cov[J3,I3],pick(lum),pick(lum5),pick(ndvi),pick(nir),
        pick(lum,-1,-.5),pick(lum,-2,-1),pick(lum,-3,-1.5),pick(lum,-4,-2),pick(nir,-2,-1),pick(nir,-3,-1.5),pick(m[...,0])/(pick(m[...,2])+1e-4),pick(nd.minimum_filter(lum,5),-2,-1)],1).astype(np.float32)
    from sklearn.ensemble import HistGradientBoostingRegressor as H
    rng=np.random.default_rng(1);cell=(np.floor(cx/700)*131+np.floor(cz/700)).astype(int);te=np.isin(cell,rng.choice(np.unique(cell),int(len(np.unique(cell))*.2),False));y=np.log(np.clip(fl,1,60));tr_=kn[~te[kn]];tst=kn[te[kn]]
    mk=lambda:H(max_iter=350,learning_rate=.07,max_leaf_nodes=48,min_samples_leaf=25,l2_regularization=2,categorical_features=[4],random_state=0)
    a=mk().fit(X[tr_],y[tr_]);pr=np.exp(a.predict(X[tst]));say('ölçüm: mutlak hata',round(float(np.mean(abs(pr-fl[tst]))),2),'kat; medyan',round(float(np.median(abs(pr-fl[tst]))),2),'; sabit tahmin hatası',round(float(np.mean(abs(np.median(fl[tr_])-fl[tst]))),2),'n',len(tst))
    a=mk().fit(X[kn],y[kn]);P=np.exp(a.predict(X)).astype(np.float32);P*=np.exp(rng.normal(0,.09,len(P)));P=np.where(np.isnan(fl),P,fl);small=(ar<55)&np.isnan(fl);P[small]=np.minimum(P[small],2)
    H0=np.where(ht>2,ht,0)
    np.savez_compressed(OUT+'/bina.npz',R=R.astype(np.float32),fl=P.astype(np.float32),h=H0.astype(np.float32),cl=cl,ar=ar.astype(np.float32),cx=cx.astype(np.float32),cz=cz.astype(np.float32),known=~np.isnan(fl));say('bitti; kat dağılımı',np.percentile(P[idx],[5,25,50,75,95,99.5]).round(1))
