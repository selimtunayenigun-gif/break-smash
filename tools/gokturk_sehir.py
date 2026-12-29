"""Göktürk 2/2: gerçek İstanbul'u 4 km'lik parçalara paketler.
Binalar (gokturk_bina.py çıktısı), sokaklar, alanlar, rıhtımlar, direkler, uydu dokusu ve yer adları.
Kaynak: Overture Maps (© OpenStreetMap katkıcıları, Microsoft, Google Open Buildings; ODbL) ve Copernicus Sentinel-2.
python gokturk_sehir.py <overture> <yol verisi> <uydu> <ara> <gokdeniz/d>   (önce gokturk_bina.py ve gokturk_anit.py çalışmalı)"""
import sys,os,time,json,gzip,struct,numpy as np,shapely,pyarrow.parquet as pq
from shapely import strtree
from multiprocessing import Pool
from scipy import ndimage as nd
from PIL import Image,ImageDraw
from gokturk_bina import cut
G,G2,U,MID,OUT=sys.argv[1:6];LON,LAT,KX,KY,HALF=29.02,41.055,83950.,111070.,28000.
TS,TN,CH=4096,14,1024;t0=time.time();say=lambda *a:print(round(time.time()-t0,1),*a,flush=True)
def loc(g):return shapely.transform(g,lambda c:np.stack([(c[:,0]-LON)*KX,(LAT-c[:,1])*KY],1))
def read(f,cols=None):t=pq.read_table(f,columns=cols);return t,loc(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
def raster(gs,n,v=None,w=None):
    im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im);s=n/56000
    for k,g in enumerate(gs):
        for p in shapely.get_parts(g):
            c=[tuple(q) for q in (shapely.get_coordinates(shapely.get_exterior_ring(p) if p.geom_type=='Polygon' else p)+HALF)*s]
            if len(c)<2:continue
            f=255 if v is None else int(v[k])
            if p.geom_type=='Polygon':
                if len(c)>2:d.polygon(c,fill=f)
            else:d.line(c,fill=f,width=max(1,round((w or 0)*s)))
    return np.asarray(im)
def vi(b,v):
    v=v*2 if v>=0 else -v*2-1
    while v>127:b.append(v&127|128);v>>=7
    b.append(v)
def pack(a,name):
    a=a.astype(np.int32);p=a.copy();p[:,1:]-=a[:,:-1];p[1:,:]-=a[:-1,:];p[1:,1:]+=a[:-1,:-1];z=np.where(p>=0,p*2,-p*2-1);assert z.max()<256
    c=gzip.compress(z.astype(np.uint8).tobytes(),9,mtime=0);open(f'{OUT}/{name}.bin','wb').write(c);say(name,a.shape,len(c)//1024,'KB')
def morton(x,z):
    def s(v):
        v=v.astype(np.uint64)
        for sh,m in((8,0x00FF00FF),(4,0x0F0F0F0F),(2,0x33333333),(1,0x55555555)):v=(v|(v<<np.uint64(sh)))&np.uint64(m)
        return v
    return s(x)|(s(z)<<np.uint64(1))
OLDZ=[(-5600,4600,2700),(-3500,2700,1200),(700,7400,900),(-250,3500,900),(-6900,2000,900),(450,750,500)]

def buildings():
    z=np.load(MID+'/bina.npz');R=z['R'];fl,cl,ar,h=z['fl'].copy(),z['cl'],z['ar'],z['h'].copy();n0=len(fl)
    # kuleler: katman katman çizilmiş binalar (building_part) ana ayak izinin yerine geçer
    t,g=read(G2+'/building_part.parquet');ph=np.array([(a or 0) or (b or 0)*3.3 for a,b in zip(t['height'].to_pylist(),t['num_floors'].to_pylist())]);c=shapely.centroid(g);pa=shapely.area(g);q=np.where((ph>4)&(pa>45)&(abs(shapely.get_x(c))<HALF)&(abs(shapely.get_y(c))<HALF))[0]
    _,bg=read(G+'/building.parquet',['geometry']);tr=shapely.STRtree(bg);u,v=tr.query(shapely.point_on_surface(g[q]),predicate='within');par={}
    for a,b in zip(u,v):par.setdefault(b,[]).append(q[a])
    kill=np.zeros(n0,bool)
    for b,k in par.items():
        un=shapely.union_all(shapely.make_valid(g[k]))
        if un.area>.6*bg[b].area:kill[b]=True
        elif ph[k].max()>25:fl[b]=min(fl[b],5);h[b]=0
    ax=np.load(MID+'/anit_idx.npy') if os.path.exists(MID+'/anit_idx.npy') else [];kill[ax]=True  # elle modellenen ve gokturk_anit.py ile örülen yapılar
    ab=shapely.union_all(shapely.buffer(shapely.make_valid(bg[ax]),2.)) if len(ax) else shapely.Point(1e9,0);shapely.prepare(ab);pt=shapely.point_on_surface(bg);kill|=shapely.contains(ab,pt);q=q[~shapely.contains(ab,shapely.point_on_surface(g[q]))]
    big=(ar>9000)&(np.maximum(h,fl*3.2)>70);fl[big]=np.minimum(fl[big],7);h[big]=0
    add=[]
    for k in q:
        for r in cut(shapely.get_coordinates(max(shapely.get_parts(g[k]),key=lambda s:s.area).exterior)):add.append((n0+len(add),)+r+(ph[k],pa[k]))
    add.append((n0+len(add),-1160,-3350,1.326,62,23,238,1426))  # İstanbul Sapphire: veride eksik, yeri uydu görüntüsündeki gölgeden
    add=np.array(add);R=np.concatenate([R[~kill[R[:,0].astype(int)]],add[:,:6]]).astype(np.float32);fl=np.r_[fl,add[:,6]/3.7];h=np.r_[h,add[:,6]];ar=np.r_[ar,add[:,7]];cl=np.r_[cl,np.where(add[:,6]>40,'office','')];say('kule katmanı',len(add),'yerine geçilen',int(kill.sum()))
    i=R[:,0].astype(int);x,zz,th,w,d=R[:,1:].T
    med=np.load(U+'/med.npy').astype(np.float32)/1e4;N=med.shape[0];J=np.clip(((zz+HALF)/56000*N),0,N-1).astype(int);I=np.clip(((x+HALF)/56000*N),0,N-1).astype(int)
    b=nd.uniform_filter(med[...,0],2)[J,I]/(nd.uniform_filter(med[...,2],2)[J,I]+1e-3);f=fl[i];c=cl[i];A=ar[i];n=len(i)
    hist,_,_=np.histogram2d(z['cz'],z['cx'],bins=560,range=[[-HALF,HALF]]*2,weights=np.minimum(ar[:n0],4000));den=nd.gaussian_filter(hist,1.2)[np.clip((zz+HALF)/100,0,559).astype(int),np.clip((x+HALF)/100,0,559).astype(int)]/1e4
    sur=(x>-8300)&(x<-2750)&(zz>2300)&(zz<7300);f=np.where(sur&(h[i]<=2),np.minimum(f,6.2),f)
    old=np.zeros(n,bool)
    for a,q,r in OLDZ:old|=np.hypot(x-a,zz-q)<r
    ind=np.isin(c,['industrial','warehouse','retail','supermarket','hangar','factory','storage_tank','transportation','train_station','stadium','sports_centre','greenhouse','mall']);off=np.isin(c,['commercial','office','hotel'])
    st=np.zeros(n,int);st[(A<330)&(f<3.4)&(den<.16)]=5;st[f>=7.6]=4;st[old&(f<=6.5)&(A<900)]=1;st[(A>1300)&(f<5)&~old|ind]=3;st[(f>=13)&off|(f>=24)&(np.arange(n)%3==0)]=2;st[off&(f>=8)&(A>500)]=2
    P=((b>1.22)&(f<8.5)&(A<1100)&(st!=2)&(st!=3)|(st==5)&(b>1.05))&(np.minimum(w,d)>4)
    ht=h[i];real=ht>2;fh=np.where(st==2,3.7,np.where(st==3,3.05,3.05));base=np.where(st==2,0,np.where(st==3,3,3.9));lev=np.where(real&(abs(ht-13)>.01),(ht-base)/fh,f*np.where(st==3,1.3,1));lev=np.clip(np.where((st!=2)&(st!=3),np.maximum(lev-(~real)*1,0.6),np.maximum(lev,1)),.5,104)
    # cami yönü: ayak izinin kıbleye (güneydoğu) en yakın kenarı
    mos=c=='mosque';mk=np.unique(i[mos]);mr={}
    for k in mk[mk<n0]:
        q=shapely.get_coordinates(shapely.minimum_rotated_rectangle(bg[k]));e=q[1]-q[0];a=np.arctan2(e[1],e[0]);a=min((a+j*np.pi/2 for j in range(-4,5)),key=lambda v:abs(v-1.0));m=q[:4].mean(0);mr[int(k)]=(m[0],m[1],a)
    return dict(x=x,z=zz,th=th,w=w,d=d,lev=lev,st=st,P=P,mos=mos,i=i,A=A,mr=mr,f=f)
W0={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,'living_street':5,'unknown':5,'service':6,'pedestrian':7,'footway':8,'path':8,'steps':8,'cycleway':8,'track':9,'bridleway':9}
def segs():
    t,g=read(G2+'/segment.parquet');rows=t.select(['subtype','class','subclass','road_flags','rail_flags','access_restrictions','level_rules']).to_pylist();o=[]
    for r,q in zip(rows,g):
        if q.geom_type!='LineString':continue
        fl={f for a in (r['road_flags'] or [])+(r['rail_flags'] or []) if a['between'] is None or (a['between'][1]-a['between'][0])>.6 for f in a['values']}
        if fl&{'is_tunnel','is_under_construction','is_abandoned','is_indoor','is_covered'}:continue
        if r['subtype']=='rail':
            if r['class'] in('subway','funicular'):continue
            c=10
        elif r['subtype']=='road':
            c=W0.get(r['class'])
            if c is None:continue
            if c==8 and r['subclass'] in('sidewalk','crosswalk','cycle_crossing'):continue
            if c==6 and r['subclass'] in('parking_aisle','driveway'):c=11
        else:continue
        one=any(a['access_type']=='denied' and (a['when'] or {}).get('heading')=='backward' and a['between'] is None for a in (r['access_restrictions'] or []))
        o.append((c|(16 if one else 0)|(32 if 'is_bridge' in fl else 0)|(64 if 'is_link' in fl else 0),q))
    t,g=read(G+'/infrastructure.parquet')
    for c,q in zip(t['class'].to_pylist(),g):
        if q.geom_type=='LineString' and c in('taxiway','power_line'):o.append((12 if c=='taxiway' else 13,q))
    return o
AT={'park':1,'garden':1,'grass':2,'meadow':2,'flowerbed':2,'recreation_ground':2,'village_green':2,'pitch':3,'cemetery':4,'grave_yard':4,'pedestrian':6,'plaza':6,'track':11,'playground':12,'school':7,'construction':9,'brownfield':9,'quarry':9,'greenfield':2,'marina':0,'railway':8,'dog_park':2,'farmland':14,'orchard':1,'greenhouse_horticulture':0,'industrial':8,'commercial':0}
def areas():
    o=[]
    def put(t,g):
        for p in shapely.get_parts(g):
            if p.geom_type=='Polygon' and p.area>25:o.append((t,p))
    for f,m in(('land_use',AT),('infrastructure',{'parking':5,'apron':13,'helipad':13,'platform':6}),('water',{'swimming_pool':10,'reflecting_pool':10}),('land',{'beach':15})):
        t,g=read(f'{G}/{f}.parquet');
        for c,q in zip(t['class'].to_pylist(),g):
            v=m.get(c,0)
            if v and 'Polygon' in q.geom_type and (v not in(1,2,7,8,14) or q.area<4e6):put(v,q)
    return o
def coast(segl,B):
    t,g=read(G+'/water.parquet');k=[];st,cl=t['subtype'].to_pylist(),t['class'].to_pylist()
    for s,c,q in zip(st,cl,g):
        if s in('ocean','lake','reservoir','river','water','canal') and c not in('swimming_pool','wastewater','reflecting_pool') and 'Polygon' in q.geom_type and (s=='ocean' or q.area>12000):k.append(q)
    big=shapely.union_all(shapely.make_valid(np.array(k,object)));bx=shapely.box(-HALF,-HALF,HALF,HALF);big=shapely.intersection(big,bx.buffer(500));M=4096
    im=Image.new('L',(M,M),0);d=ImageDraw.Draw(im);s=M/56000
    for p in shapely.get_parts(big):
        if p.geom_type!='Polygon':continue
        d.polygon([tuple(q) for q in (shapely.get_coordinates(p.exterior)+HALF)*s],fill=255)
        for h in p.interiors:d.polygon([tuple(q) for q in (shapely.get_coordinates(h)+HALF)*s],fill=0)
    w=np.asarray(im)>127;sd=(nd.distance_transform_edt(w)-nd.distance_transform_edt(~w))*56000/M
    # dört kat örnekle: kıyı çizgisi piksel altı kesinlikte
    near=[]
    for p in shapely.get_parts(big):
        if p.geom_type=='Polygon':near+= [p.exterior]+list(p.interiors)
    jj,ii=np.where(abs(sd)<34);pts=shapely.points((ii+.5)/s-HALF,(jj+.5)/s-HALF);sg=[shapely.LineString(c[a:a+12]) for r in near for c in [shapely.get_coordinates(r)] for a in range(0,len(c)-1,11) if len(c[a:a+12])>1];tr=shapely.STRtree(np.array(sg,object))
    ix,ds=tr.query_nearest(pts,return_distance=True,all_matches=False);sh=shapely.contains_xy(big,(ii+.5)/s-HALF,(jj+.5)/s-HALF);v=np.zeros(len(pts));v[ix[0]]=ds;sd[jj,ii]=np.where(sh,v,-v)
    say('kıyı alanı')
    rn=raster([q for c,q in segl if (c&15)<=7],2800);dr=nd.distance_transform_edt(rn==0)*20;bn=np.zeros((2800,2800),bool);bn[np.clip((B['z']+HALF)/20,0,2799).astype(int),np.clip((B['x']+HALF)/20,0,2799).astype(int)]=1;db=nd.distance_transform_edt(~bn)*20
    tl,gl=read(G+'/land.parquet',['geometry','class']);pj=raster([q for c,q in zip(tl['class'].to_pylist(),gl) if c in('beach','sand') and 'Polygon' in q.geom_type],2800);dp=nd.distance_transform_edt(pj==0)*20;ok=((dr<66)|(db<74))&(dp>45);o=[];inn=shapely.box(-HALF+30,-HALF+30,HALF-30,HALF-30)
    for r in near:
        l=shapely.intersection(shapely.LineString(shapely.get_coordinates(r)),inn)
        for q in shapely.get_parts(l):
            if q.geom_type!='LineString' or q.length<8:continue
            c=shapely.get_coordinates(shapely.segmentize(shapely.simplify(q,.8),45));m=(c[:-1]+c[1:])/2;u=ok[np.clip((m[:,1]+HALF)/20,0,2799).astype(int),np.clip((m[:,0]+HALF)/20,0,2799).astype(int)];u=nd.binary_closing(np.pad(u,4,mode='edge'),iterations=3)[4:-4] if len(u)>2 else u
            a=0
            while a<len(u):
                e=a
                while e<len(u) and u[e]==u[a]:e+=1
                if u[a] and e-a>1:o.append((0,shapely.LineString(c[a:e+1])))
                a=e
    t,g=read(G+'/infrastructure.parquet');pr=[]
    for c,q in zip(t['class'].to_pylist(),g):
        if c in('pier','breakwater','quay','groyne'):
            for p in shapely.get_parts(q):pr.append((1 if c=='pier' else 2,p))
    return sd,o,pr
def misc():
    t,g=read(G+'/infrastructure.parquet');o=[]
    for c,h,q in zip(t['class'].to_pylist(),t['height'].to_pylist(),g):
        k={'power_tower':0,'storage_tank':1,'communication_tower':2,'mobile_phone_tower':2,'silo':1,'water_tower':3}.get(c)
        if k is None:continue
        p=q.centroid;r=(q.area/np.pi)**.5 if 'Poly' in q.geom_type else 5;o.append((k,p.x,p.y,min(r,60),min(h or 0,250)))
    t,g=read(G+'/land.parquet')
    for c,q in zip(t['class'].to_pylist(),g):
        if c=='tree':o.append((4,q.centroid.x,q.centroid.y,0,0))
        if c=='tree_row' and q.geom_type=='LineString':
            for s in np.arange(4,q.length,9):p=q.interpolate(s);o.append((4,p.x,p.y,0,0))
    return o
def clip(items,a):
    """çizgi/alanları parçalara böl"""
    gs=np.array([g for _,g in items],object);tr=shapely.STRtree(gs);o={}
    for j in range(TN):
        for i in range(TN):
            x,z=i*TS-HALF,j*TS-HALF;bx=shapely.box(x,z,x+TS,z+TS);q=tr.query(bx,predicate='intersects')
            if not len(q):continue
            c=shapely.clip_by_rect(shapely.make_valid(gs[q]) if a else gs[q],x,z,x+TS,z+TS);o[j*TN+i]=[(items[k][0],p) for k,g in zip(q,c) for p in shapely.get_parts(g) if p.geom_type==('Polygon' if a else 'LineString')]
    return o
def merge(L):
    by={}
    for c,g in L:by.setdefault(c,[]).append(g)
    o=[]
    for c,gs in by.items():
        m=shapely.get_parts(shapely.line_merge(shapely.multilinestrings(gs),directed=bool(c&16)))
        o+=[(c,g if (c&15)==13 else shapely.simplify(g,.8 if (c&15)<5 else 1.3)) for g in m if g.length>(6 if (c&15)<8 else 20)]
    return sorted(o,key=lambda a:-(a[0]&15))
def enc(L,x0,z0,ring=0):
    ty=bytearray();b=bytearray();n=0
    for c,g in L:
        P=np.round((shapely.get_coordinates(g.exterior if ring else g)-[x0,z0])*2).astype(int);P=P[np.r_[True,np.any(np.diff(P,axis=0)!=0,1)]]
        if ring:P=P[:-1] if len(P)>1 and (P[0]==P[-1]).all() else P
        if len(P)<(3 if ring else 2):continue
        ty.append(c);n+=1;vi(b,len(P));px=pz=0
        for a,q in P.tolist():vi(b,a-px);vi(b,q-pz);px,pz=a,q
    return n,bytes(ty)+bytes(b)

if __name__=='__main__':
    os.makedirs(OUT+'/p',exist_ok=True)
    for f in os.listdir(OUT+'/p'):os.remove(f'{OUT}/p/{f}')
    B=buildings();say('bina',len(B['x']),'stil',np.bincount(B['st']),'kiremit',round(B['P'].mean(),2))
    S=segs();say('yol',len(S));sd,quay,pier=coast(S,B);say('rıhtım',len(quay),'iskele',len(pier));J,I=np.clip((B['z']+HALF)/56000*4096,0,4095).astype(int),np.clip((B['x']+HALF)/56000*4096,0,4095).astype(int);ya=(sd[J,I]>-42)&(B['A']<760)&(B['f']<5.5)&(B['x']>-1500)&(B['x']<6600)&(B['z']>-12500)&(B['z']<2000)&(B['z']<1500-B['x']*.0)&(B['st']!=3);B['st'][ya]=6;B['P'][ya]=True;say('yalı',int(ya.sum()));AR=areas();say('alan',len(AR));MI=misc();say('direk/ağaç',len(MI))
    np.save(MID+'/sd.npy',sd.astype(np.float32));pack(np.clip(np.round(sd/2.5),-100,100).astype(int)+100,'kiyi')
    # ---- uydu dokusu: su üstü kıyı renkleriyle doldurulur ----
    med=np.load(U+'/med.npy').astype(np.float32)/1e4;N=med.shape[0];wat=nd.zoom(sd,N/4096,order=1)>-6;rgb=med[...,:3].copy()
    ii=nd.distance_transform_edt(wat,return_distances=False,return_indices=True);fillc=rgb[ii[0],ii[1]];fillc=nd.gaussian_filter(fillc,(6,6,0));rgb[wat]=fillc[wat];rgb=np.clip(rgb+(rgb-nd.gaussian_filter(rgb,(1.3,1.3,0)))*.55,0.004,.5)
    v=np.clip(rgb/.5,0,1);v=np.where(v<.0031308,v*12.92,1.055*v**(1/2.4)-.055);im=Image.fromarray((v*255+.5).astype(np.uint8))
    im.resize((4096,4096),Image.LANCZOS).save(OUT+'/uydu.webp',quality=78,method=6);im.resize((2048,2048),Image.LANCZOS).save(OUT+'/uydu2.webp',quality=72,method=6);say('uydu',os.path.getsize(OUT+'/uydu.webp')//1024,os.path.getsize(OUT+'/uydu2.webp')//1024,'KB')
    # ---- bitki: NDVI + orman örtüsü ----
    nir,red=med[...,3],med[...,0];nv=(nir-red)/(nir+red+1e-4);tl,gl=read(G+'/land_cover.parquet',['geometry','subtype','cartography']);z15=[k for k,c in enumerate(tl['cartography'].to_pylist()) if c['max_zoom']==15];sb=tl['subtype'].to_pylist();fo=raster([gl[k] for k in z15 if sb[k]=='forest'],2048);pk=raster([g for t,g in AR if t in(1,4)],2048);cr=raster([g for t,g in AR if t in(3,14)]+[gl[k] for k in z15 if sb[k]=='crop'],2048)
    nv2=np.asarray(Image.fromarray(nv).resize((2048,2048),Image.BOX));k=np.where(fo>0,1.,np.where(pk>0,.8,.52))*np.where(cr>0,.45,1);vg=np.clip((nv2-.22)/.42,0,1)*k;s2=sd.reshape(2048,2,2048,2).mean((1,3));vg[s2>0]=0;pack(np.round(nd.gaussian_filter(vg,.5)*15).astype(int),'bitki')
    # ---- parçalar ----
    LR,LA,LQ=clip(S,0),clip([(t,shapely.simplify(g,1.)) for t,g in AR],1),clip(quay,0);pl=[(t,g) for t,g in pier];LP={}
    for t,g in pl:
        c=g.centroid;k=int((c.y+HALF)//TS)*TN+int((c.x+HALF)//TS);LP.setdefault(k,[]).append((t,g))
    bi=(np.floor((B['x']+HALF)/TS)).astype(int);bj=(np.floor((B['z']+HALF)/TS)).astype(int);bk=bj*TN+bi;order=np.argsort(bk,kind='stable');cut=np.searchsorted(bk[order],np.arange(TN*TN+1));mi=np.array(MI);mk=np.floor((mi[:,2]+HALF)/TS)*TN+np.floor((mi[:,1]+HALF)/TS);tot=[];idx=[0]*(TN*TN);cnt=dict(b=0,r=0,rp=0,a=0,m=0)
    for t in range(TN*TN):
        i0,j0=t%TN,t//TN;x0,z0=i0*TS-HALF,j0*TS-HALF;q=order[cut[t]:cut[t+1]];q=q[(abs(B['x'][q])<HALF)&(abs(B['z'][q])<HALF)];ms=q[B['mos'][q]];q=q[~B['mos'][q]]
        X=np.clip(np.round((B['x'][q]-x0)*2),0,8191).astype(int);Z=np.clip(np.round((B['z'][q]-z0)*2),0,8191).astype(int);c=(Z>>11)*4+(X>>11);cx,cz=X&2047,Z&2047;o=np.lexsort((morton(cx,cz),c));q,c,cx,cz=q[o],c[o],cx[o],cz[o]
        th=B['th'][q];w,d=B['w'][q].copy(),B['d'][q].copy();qr=np.floor(th/(np.pi/2)+1e-9).astype(int);th=th-qr*np.pi/2;sw=(qr&1)==1;w[sw],d[sw]=d[sw],w[sw].copy()
        r=np.round(th/(np.pi/2)*256).astype(int);ov=r>255;r[ov]=0;w[ov],d[ov]=d[ov],w[ov].copy();lg=lambda v:np.clip(np.round(np.log(np.maximum(v,2)/2)/.0195),0,255).astype(np.uint8)
        lv=np.where(B['lev'][q]<=60,np.round(B['lev'][q]*3),180+np.round((B['lev'][q]-60)/.6));lv=np.clip(lv,1,255).astype(np.uint8);bb=[np.bincount(c,minlength=16).astype('<u2').tobytes()]+[a.astype(np.uint8).tobytes() for a in(cx&255,cx>>8,cz&255,cz>>8,r,lg(w),lg(d),lv,B['st'][q]|(B['P'][q]*8))]
        seen=set();mm=bytearray()
        nm=0
        for k in ms:
            if B['i'][k] in seen:continue
            seen.add(B['i'][k]);nm+=1;mx,mz,ma_=B['mr'].get(int(B['i'][k]),(B['x'][k],B['z'][k],1.06));mm+=struct.pack('<HHBB',int(np.clip((mx-x0)*2,0,8191)),int(np.clip((mz-z0)*2,0,8191)),int((ma_%(np.pi*2))/(np.pi*2)*255),int(np.clip(B['A'][k]**.5*2,6,255)))
        R=merge(LR.get(t,[]));nr,rb=enc(R,x0,z0);na,ab=enc(LA.get(t,[]),x0,z0,1);nq,qb=enc(LQ.get(t,[]),x0,z0);PP=LP.get(t,[]);np1,p1=enc([(k,g) for k,g in PP if g.geom_type=='Polygon'],x0,z0,1);np2,p2=enc([(k,g) for k,g in PP if g.geom_type=='LineString'],x0,z0)
        e=mi[mk==t];ds=b''.join(struct.pack('<BHHBB',int(k),int(np.clip((a-x0)*2,0,8191)),int(np.clip((b-z0)*2,0,8191)),int(min(r*4,255)),int(h)) for k,a,b,r,h in e)
        if not(len(q) or nr or nq or np1 or np2 or len(e) or nm):continue
        parts=[b''.join(bb),bytes(mm),rb,ab,qb,p1,p2,ds];head=struct.pack('<16I',len(q),nm,nr,na,nq,np1,np2,len(e),*[len(p) for p in parts]);z=gzip.compress(head+b''.join(parts),9,mtime=0);open(f'{OUT}/p/{t}.bin','wb').write(z);idx[t]=1;tot.append(len(z));cnt['b']+=len(q);cnt['r']+=nr;cnt['a']+=na;cnt['m']+=nm;cnt['rp']+=len(rb)
    say('parça',len(tot),'toplam',sum(tot)//1024,'KB; en büyük',max(tot)//1024,cnt)
    # ---- adlar ----
    t,g=read(G+'/division_area.parquet');nmz=lambda n:(n or {}).get('primary') if n else None;ct=[(nmz(n),q) for s,n,q in zip(t['subtype'].to_pylist(),t['names'].to_pylist(),g) if s=='county' and nmz(n)]
    t,g=read(G+'/division.parquet');il=[n for n,_ in ct];ma=[];tr=shapely.STRtree(np.array([q for _,q in ct],object))
    for s,n,q in zip(t['subtype'].to_pylist(),t['names'].to_pylist(),g):
        if s in('macrohood','neighborhood','locality','microhood') and nmz(n) and abs(q.x)<HALF and abs(q.y)<HALF:
            k=tr.query(q,predicate='within');ma.append([nmz(n).replace(' Mahallesi','').replace(' Mah.',''),round(q.x),round(q.y),int(k[0]) if len(k) else -1])
    t=pq.read_table(G+'/building.parquet',columns=['names','class','geometry']);z={k:v for k,v in np.load(MID+'/bina.npz').items() if k in('cx','cz','ar','fl')};yr=[];cl=t['class'].to_pylist();nn=t['names'].to_pylist();W={'stadium':5,'hospital':2.2,'university':2,'museum':3,'palace':4,'train_station':3,'mosque':.8,'church':1.6,'hotel':1.6,'mall':3,'retail':2,'castle':4,'office':1.6,'commercial':1.4,'school':.25,'apartments':.4,'residential':.4}
    for k,n in enumerate(nn):
        n=nmz(n)
        if not n or len(n)<4 or len(n)>42 or abs(z['cx'][k])>HALF or abs(z['cz'][k])>HALF:continue
        p=W.get(cl[k] or '',.6)*(z['ar'][k]**.5)*(1+z['fl'][k]/9)
        if p>95:yr.append([n,round(float(z['cx'][k])),round(float(z['cz'][k])),round(float(z['fl'][k])*3.2),round(float(p))])
    t,g=read(G+'/land_use.parquet')
    for n,c,q in zip(t['names'].to_pylist(),t['class'].to_pylist(),g):
        if nmz(n) and c in('park','university','cemetery','stadium','marina','hospital') and 60000<q.area<6e6:p=q.centroid;yr.append([nmz(n),round(p.x),round(p.y),12,round(q.area**.5*.45)])
    yr.sort(key=lambda a:-a[4]);sn=set();y2=[]
    for a in yr:
        if a[0] in sn:continue
        sn.add(a[0]);y2.append(a)
    json.dump({'p':idx,'i':il,'m':ma,'y':y2[:1400]},open(OUT+'/adlar.json','w'),ensure_ascii=False,separators=(',',':'));say('ad',len(ma),len(y2),os.path.getsize(OUT+'/adlar.json')//1024,'KB',[a[0] for a in y2[:24]])
