"""Göktürk: önemli yapıların gerçek ayak izinden duvar + çatı örgüsü (saraylar, kışlalar, garlar, hanlar, hamamlar, çarşılar).
Kaynak: Overture Maps (© OpenStreetMap katkıcıları; ODbL). Çatılar orta eksenden (medial axis) türetilen kırma çatıdır.
python gokturk_anit.py <overture> <ara> <gokdeniz/d>"""
import sys,re,json,gzip,time,numpy as np,shapely,pyarrow.parquet as pq
from scipy.spatial import Delaunay,Voronoi,cKDTree
G,MID,OUT=sys.argv[1:4];LON,LAT,KX,KY=29.02,41.055,83950.,111070.;t0=time.time()
def read(f,cols):t=pq.read_table(f'{G}/{f}.parquet',columns=['geometry','names','class']+cols);g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False));return shapely.transform(g,lambda c:np.stack([(c[:,0]-LON)*KX,(LAT-c[:,1])*KY],1)),[(n or {}).get('primary') if n else None for n in t['names'].to_pylist()],t['class'].to_pylist()
g,nm,cl=read('building',[]);ar=shapely.area(g);ce=shapely.centroid(g);cx,cz=shapely.get_x(ce),shapely.get_y(ce);tr=shapely.STRtree(g);by={}
for i,n in enumerate(nm):
    if n and (n not in by or ar[i]>ar[by[n]]):by[n]=i
# biçimler: 0 saray 1 taş 2 tuğla 3 kubbeli 4 cam 5 beyaz beton 6 Topkapı 7 kapalı çarşı 8 harem 9 mutfak 10 yalı 11 kilise
# (ad veya konum, biçim, duvar yüksekliği, çatı eğimi, çatı en çok)
L=[('Dolmabahçe Sarayı Harem Bölümü',0,15,.34,4.5),('Dolmabahçe Sarayı Muayede Salonu',0,27,.42,9),('Dolmabahçe Sarayı Selamlık Bölümü',0,16,.34,4.5),('Dolmabahçe Sarayı Hazine-i Hassa Dairesi',0,11,.4,4),('Domabahçe Sarayı Mefruşat Dairesi',0,11,.4,4),('Dolmabahçe Sarayı İç Hazine Dairesi',0,8,.4,3),('Dolmabahçe Sarayı Hazine Kapısı',0,14,.2,1),((-1451,1703),0,14,.36,4),('Agavat Dairesi (Deniz Müzesi K. Taş Lojmanları)',0,10,.4,4),((-1375,1615),0,10,.4,4),('Musahiban Dairesi',0,10,.4,4),('Camlı Köşk',0,8,.4,3),
('Çırağan Sarayı',0,19,.3,4),('Çırağan Sarayı Kempinski',0,17,.3,3),('Beylerbeyi Sarayı',0,16,.36,5),('Adile Sultan Sarayı',0,14,.4,5),('Hidiv Kasrı',0,13,.4,4),('Şale Kasrı',0,11,.5,5),('Büyük Mabeyn Köşkü',0,14,.4,4),('Küçüksu Kasrı',0,13,.35,3),('Adile Sultan Kasrı',0,12,.4,4),('Maçka Silahhanesi',1,16,.42,5),('Kabataş Erkek Lisesi Yatakhanesi',0,17,.35,4),('Kabataş Erkek Lisesi Derslikler',0,17,.35,4),((-115,1069),0,13,.4,4),((-111,1121),0,15,.4,4),((-53,1057),0,15,.4,4),((46,1020),0,15,.4,4),((26,942),0,15,.4,4),('Fehime Sultan Yalısı',0,14,.4,4),('Hatice Sultan Yalısı',0,14,.4,4),('Esma Sultan Yalısı',2,13,.0,0),('Beşiktaş Atatürk Anadolu Lisesi',0,14,.4,4),
((-350,5228),1,15,.5,5.5),((-305,5129),1,15,.5,5.5),((-251,5084),1,13,.5,4),('Kuleli Askerî Lisesi',0,17,.5,5.5),('İTÜ Mimarlık Fakültesi',1,17,.4,5),('ITU Faculty of Mechanical Engineering',1,18,.4,5),((-2343,1894),1,18,.4,5),('İTÜ İşletme Fakültesi',1,15,.42,5),('Eski Bahriye Nezareti Binası - Divanhane',0,14,.4,5),((-4616,2626),0,14,.4,5),('Büyük Postane',1,21,.3,4),('Sanasaryan Han',1,18,.4,4),('Legacy Ottoman Hotel',1,26,.35,4),('İstanbul Valiliği',0,14,.42,5),('İstanbul Defterdarlığı',0,14,.42,5),('İstanbul Arkeoloji Müzesi',0,15,.34,4),('Eski Şark Eserleri Müzesi',0,12,.36,4),((-3850,5571),1,17,.4,5),('İstanbul-Sirkeci',2,12,.6,6),('Fransız Sarayı',0,14,.45,5),('Almanya Başkonsolosluğu',2,20,.45,5),('Özel Fener Rum Lisesi',2,21,.5,5),((-4715,4636),1,18,.36,5),((-4673,4558),1,15,.4,5),((-4597,4518),1,14,.4,5),((-4774,4571),1,14,.4,5),((40,5635),1,19,.45,6),((-10957,3232),1,11,.5,5),('Eski Sultanahmet Adliye Binası',1,15,.4,5),('İbrahim Paşa Sarayı',1,12,.4,4),('Galata Yolcu Salonu',1,17,.0,0),('Antrepo',5,14,.0,0),('Eski Paket Postanesi',1,14,.4,5),('Haydarpaşa Tren İstasyonu',1,26,1.15,13),('TRT İstanbul Radyosu',1,20,.0,0),((-2668,788),1,11,.4,5),('Haydar Akçelik Mesleki',1,10,.4,4),('Rahmi M. Koç Müzesi',1,9,.45,5),('Deniz Müzesi',4,16,.0,0),('Atatürk Kültür Merkezi',4,26,.0,0),('Haldun Taner Sahnesi',1,12,.3,3),('Kadıköy Belediye Başkanlığı',5,20,.0,0),('Çinili Han',1,20,.35,4),('Narmanlı Han',1,12,.4,4),('Beyoğlu Tokatlıyan Oteli',1,22,.3,4),('Vefa Lisesi Öğrenci Yurdu',1,14,.4,4),('Feshane 2. Etap İnşaatı',2,9,.4,4),('İstanbul Kent Müzesi',5,14,0,0),('Sepetçiler Kasrı',1,10,.5,4),('Çinili Köşk',3,11,.3,2),('Tekfur Sarayı Müzesi',7.5,17,.6,5),
('Mısır Çarşısı',3,8.5,0,0),('Süleymaniye İmareti',3,8,0,0),((-4888,4296),3,8,0,0),((-4979,4393),3,8,0,0),((-4792,4197),3,8,0,0),((-4820,4357),3,7,0,0),((-4776,4408),3,7,0,0),((-5060,4406),3,8,0,0),('Fatih Tabhane Medresesi',3,8,0,0),('Haseki Hürrem Hamamı',3,8,0,0),('Cağaloğlu Hamamı',3,8,0,0),('Bayezit Hamamı',3,9,0,0),('Tahtakale Hamamı',3,8,0,0),('Zeyrek Çinili Hamam',3,8,0,0),('Gedikpaşa Hamami',3,7,0,0),('Küçük Mustafa Paşa Hamamı',3,8,0,0),('Mihrimah Sultan Hamamı',3,7,0,0),('Şehzade Mehmet İmareti',3,7,0,0),('Sultan Ahmet Medresesi',3,7,0,0),('Sultan Ahmet Türbesi',3,9,0,0),('Rüstem Paşa Medresesi',3,7,0,0),('Kara Mustafa Paşa Külliyesi',3,7,0,0),('Nuruosmaniye Medresesi ve İmareti',3,7,0,0),('Çuhacılar Hanı',3,9,0,0),('Kürkçü Hanı',3,9,0,0),('Mihrişah Sultan İmareti',3,7,0,0),('Bayezid Devlet Kütüphanesi',3,8,0,0),('Türk Vakıf Hat Sanatları Müzesi',3,8,0,0),('Kılıç Ali Paşa Hamamı',3,9,0,0),('Ağa Hamamı',3,7,0,0),('Sultan 1. Abdülhamit Medresesi',3,8,0,0),('Çinili Hamam',3,7,0,0),('Abud Efendi Han',3,9,0,0),((-4007,4530),3,10,0,0),((-4337,4602),3,10,0,0),('Aya İrini Kilisesi',11,17,.3,3),('Zeyrek Molla Camii',11,13,.2,1.5),('Kariye Camii',11,10,.2,1.5),('Fethiye Camii',11,10,.2,1.5),
('Aya Triada Rum Ortodoks Kilisesi',11,17,.3,2),('Sent Antuan Katolik Kilisesi',2,19,.9,7),('Sveti Stefan Bulgar Kilisesi',0,14,.7,4),('Surp Yerrortutyun (Üç Horan) Ermeni Kilisesi',1,13,.5,4),('Ermeni Katolik Kilisesi',1,13,.5,4),
('Yılanlı Yalı',10,11,.5,4),('Sait Halim Paşa Yalısı',10,10,.45,4),('Edip Efendi Yalısı',10,9,.5,4),('İsmail Paşa Yalısı',10,10,.5,4),('Müşir Fuat Paşa Yalısı',10,10,.5,4),('Abud Efendi Yalısı',10,10,.5,4),('Kıbrıslı Mehmet Paşa Yalısı',10,10,.5,4),('Haydarbey Yalısı',10,9,.5,4),('Huber Köşkü',10,12,.6,5),('Vahdettin Köşkü',10,12,.5,4),('Köçeoğlu Köşkü',10,12,.5,4),('Kalender Kasrı',0,11,.4,4),
('Perpa Ticaret Merkezi A Blok',5,38,0,0),('Perpa Ticaret Merkezi B Blok',5,38,0,0),('İstanbul Adalet Sarayı Savcı Mehmet Selim Kiraz Yerleşkesi',5,62,0,0)]
# elle modellenenler: yalnızca veri binası silinir
KILL=['Ayasofya','Sultanahmet Camii','Süleymaniye Camii','Yeni Camii','Eyüp Sultan Camii','Taksim Camii','Büyük Çamlıca Camii','Büyük Mecidiye Camii','Galata Kulesi','Dolmabahçe Saat Kulesi','Şehzadebaşı Camii','Beyazıt Camii','Nuruosmaniye Camisi','Laleli Camii','Yavuz Sultan Selim Câmi','Rüstem Paşa Camii','Sokullu Şehit Mehmed Paşa Camii','Kılıç Ali Paşa Camii','Nusretiye Camii','Bezmialem Valide Sultan Camii','Yeni Valide Camii','Atik Valide Camii','Piyale Paşa Camii','Barbaros Hayrettin Paşa Camii','Mimar Sinan Camii','Büyük Ümraniye Camii','Marmara İlahiyat Camii','Şakirin Cami','Büyük Selimiye Camii','Sinan Paşa Camisi','Kara Ahmet Paşa Cami','Küçük Ayasofya Camii','Beylerbeyi Camii','Hırka-i Şerif Camii','Cerrahpaşa Camii','Finans Merkezi Camii','Mahmut Paşa Camii','Büyük Çamlıca Şehit Onur Ayanoğlu Camii','Miktat Ağaoğlu Camii','Arap Camii','Rumeli Hisarı','Süzer Plaza','Yıldız Hamidiye Camii']
KP=[(-5896,3915),(-7076,2851),(-339,3130),(-2148,1727),(-2438,-5373),(1423,7482),(-21350,-2162),(-3997,2466),(-17735,-7530)]
def near(q):
    if isinstance(q,str):
        if q in by:return by[q]
        k=[i for n,i in by.items() if n.startswith(q[:22])];return max(k,key=lambda i:ar[i]) if k else None
    k=tr.query(shapely.Point(*q).buffer(30));k=[i for i in k if ar[i]>150];return min(k,key=lambda i:np.hypot(cx[i]-q[0],cz[i]-q[1])/(1+ar[i]/4000)) if len(k) else None
D=lambda c:[int(round(v*10)) for v in c]
def med(P,st):
    b=shapely.get_coordinates(shapely.segmentize(P.boundary,st));b=np.unique(np.round(b,2),axis=0);v=Voronoi(b).vertices;v=v[shapely.contains_xy(P,v[:,0],v[:,1])];return v,shapely.distance(shapely.points(v),P.boundary)
def hip(P,sl,cap):
    P=P.buffer(.7,join_style='mitre',mitre_limit=2);e=shapely.get_coordinates(shapely.segmentize(P.boundary,5.));e=np.unique(np.round(e,2),axis=0);v,d=med(P,1.6);o=np.argsort(-d);keep=[];T=np.empty((0,2))
    for i in o:
        if d[i]<.9:break
        if not keep or np.min(np.hypot(*(np.array([v[k] for k in keep[-400:]])-v[i]).T))>max(2.4,min(d[i]*.4,5)):keep.append(i)
    pts=np.r_[e,v[keep]] if keep else e;h=np.r_[np.zeros(len(e)),np.minimum(d[keep]*sl,cap)] if keep else np.zeros(len(e));t=Delaunay(pts).simplices;c=pts[t].mean(1);t=t[shapely.contains_xy(P,c[:,0],c[:,1])];
    p=pts[t];s=(p[:,1,0]-p[:,0,0])*(p[:,2,1]-p[:,0,1])-(p[:,1,1]-p[:,0,1])*(p[:,2,0]-p[:,0,0]);t[s>0]=t[s>0][:,[0,2,1]];return pts,h,t[abs(s)>.02]
def flat(P):return hip(P,0,0)
def domes(P,mx=4.6):
    v,d=med(P,1.4);o=np.argsort(-d);k=[];
    for i in o:
        r=min(d[i]*.86,mx)
        if r<1.5:break
        if all(np.hypot(*(v[i]-v[j]))>(r+q)*.98 for j,q in k):k.append((i,r))
    return [(v[i][0],v[i][1],r) for i,r in k]
out=[];used=set();mis=[]
def put(i,st,h,sl,cap,name):
    P=shapely.make_valid(g[i]) if not g[i].is_valid else g[i]
    if P.geom_type!='Polygon':P=max(shapely.get_parts(P),key=lambda s:s.area)
    P=shapely.simplify(P,.45);x,z=round(P.centroid.x),round(P.centroid.y);Q=shapely.transform(P,lambda c:c-[x,z]);it={'n':name or '','s':st,'x':x,'z':z,'h':h,'w':[D(shapely.get_coordinates(r)[:-1].ravel()) for r in [Q.exterior]+list(Q.interiors)]}
    r=shapely.minimum_rotated_rectangle(Q);q=shapely.get_coordinates(r);e=q[1]-q[0];f=q[2]-q[1];a,b=np.hypot(*e),np.hypot(*f);c=r.centroid;it['b']=D([c.x,c.y,a,b])+[round(float(np.arctan2(e[1],e[0])),3)]
    pts,hh,t=hip(Q,sl,cap);it['r']=D(np.c_[pts,hh].ravel());it['t']=t.ravel().tolist()
    if st in(3,8,9,11):it['d']=D(np.array(domes(Q,{3:4.6,8:3.6,9:6.5,11:5.5}[st])).ravel())
    out.append(it);used.add(int(i))
for q,st,h,sl,cap in L:
    i=near(q)
    if i is None:mis.append(q);continue
    if int(i) in used:continue
    put(i,int(st) if st!=7.5 else 2,h,sl,cap,nm[i])
# Topkapı Sarayı: surların içindeki bütün yapılar
for i in tr.query(shapely.Point(-3005,4715).buffer(255),predicate='contains'):
    if int(i) in used or ar[i]<60 or cx[i]<-3172 or cz[i]>5010:continue
    n=nm[i] or '';put(i,8 if n.startswith('Harem') else 9 if n=='Saray Mutfakları' else 6,12 if n.startswith('Harem') else 11 if n in('Bâbüsselâm','Fatih Köşkü','Kutsal Emanetler','Dîvân-ı Hümâyûn') else 9 if ar[i]>400 else 7,.42,4.5,nm[i])
# Kapalıçarşı: arazi kullanımındaki sınır - içindeki ayrı hanlar
lg,ln,lc=read('land_use',[]);k=[i for i,n in enumerate(ln) if n and n.startswith('Kapalı Çarşı')];P=lg[max(k,key=lambda i:lg[i].area)];ins=tr.query(P,predicate='intersects');small=[i for i in ins if shapely.intersection(g[i],P).area>.6*ar[i] and ar[i]<600];rest=[g[i].buffer(1.) for i in ins if i not in small];P=shapely.difference(P,shapely.union_all(rest)) if rest else P;P=max(shapely.get_parts(P),key=lambda s:s.area) if P.geom_type!='Polygon' else P
P=shapely.simplify(P,.6);x,z=round(P.centroid.x),round(P.centroid.y);Q=shapely.transform(P,lambda c:c-[x,z]);c=shapely.get_coordinates(Q.exterior);e=np.diff(c,axis=0);l=np.hypot(*e.T);a=np.angle((l*np.exp(4j*np.arctan2(e[:,1],e[:,0]))).sum())/4;C,S=np.cos(a),np.sin(a);R=np.array([[C,-S],[S,C]]);uv=c@R;cells=[];rg=np.random.default_rng(5);v0=uv[:,1].min();j=0;shapely.prepare(Q)
while v0<uv[:,1].max():
    dv=rg.uniform(9,14);u0=uv[:,0].min()+rg.uniform(-6,0)
    while u0<uv[:,0].max():
        du=rg.uniform(14,30);m=np.array([u0+du/2,v0+dv/2])@R.T;bx=shapely.Polygon((np.array([[u0,v0],[u0+du,v0],[u0+du,v0+dv],[u0,v0+dv]]))@R.T);f=shapely.intersection(bx,Q).area/(du*dv)
        if f>.62:cells.append([m[0],m[1],du,dv,rg.uniform(6.4,8.6)])
        elif f>.2:
            for uu in(u0+du/4,u0+du*.75):
                m=np.array([uu,v0+dv/2])@R.T;bx=shapely.Polygon((np.array([[uu-du/4,v0],[uu+du/4,v0],[uu+du/4,v0+dv],[uu-du/4,v0+dv]]))@R.T)
                if shapely.intersection(bx,Q).area/(du*dv/2)>.62:cells.append([m[0],m[1],du/2,dv,rg.uniform(6.4,8.6)])
        u0+=du+.3
    v0+=dv+.4
out.append({'n':'Kapalıçarşı','s':7,'x':x,'z':z,'h':6,'a':round(float(a),3),'c':D(np.array(cells).ravel()),'w':[D(c[:-1].ravel())]});used|={int(i) for i in small}
for q in KILL+KP:
    if isinstance(q,str):
        k=[i for i,n in enumerate(nm) if n==q]
        if q=='Yeni Camii':k=[i for i in k if abs(cx[i]+4024)<60]
        if not k:mis.append(q)
        used|={int(i) for i in k if ar[i]>80 and (q!='Mimar Sinan Camii' or cx[i]>7000) and (q!='Beyazıt Camii' or abs(cx[i]+4597)<90)}
    else:
        i=near(q);used.add(int(i))
s=json.dumps(out,ensure_ascii=False,separators=(',',':'));b=gzip.compress(s.encode(),9,mtime=0);open(OUT+'/anit.bin','wb').write(b);np.save(MID+'/anit_idx.npy',np.array(sorted(used)))
print(len(out),'yapı',sum(len(o.get('t',[]))//3 for o in out),'çatı üçgeni',len(b)//1024,'KB; silinen',len(used),'bulunamayan',mis,round(time.time()-t0,1),'s')
