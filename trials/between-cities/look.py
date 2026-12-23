import numpy as np,json,os
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
W=os.environ['WORK']+'/';k=json.load(open(W+'ad/cities.json'));P=np.load(W+'eu/places.npz',allow_pickle=True);la,lo,cc,C=P['la'],P['lo'],P['cc'],list(P['C']);n=len(la)
R=np.concatenate([np.loadtxt(W+f'ad/c{i}.txt') for i in range(4)]);M=np.full((n,len(k)),np.inf,np.float32);M[R[:,1].astype(int),R[:,0].astype(int)]=R[:,2]
drop=[i for i,x in enumerate(k) if x[1] in('Bexley','Sutton','Dagenham','Enfield Town','Saint Peters','Sutton Coldfield')];M[:,drop]=np.inf
D=np.stack([np.hypot((la-x[4])*111.2,(lo-x[5])*111.32*np.cos(np.radians(la))) for x in k],1);D[:,drop]=np.inf
o=np.argsort(M,1);i=np.arange(n);a,b=o[:,0],o[:,1];t1,t2=M[i,a],M[i,b];near=D.argmin(1);nm=lambda j:k[j][1]
ok=t1<=120;print('places',n,'with a city in 2 h',ok.sum())
out=ok&(D[i,a]>6);wrong=out&(a!=near);tn=np.minimum(M[i,near],180);loss=tn-t1
between=out&(t2-t1<=15);clear=out&(t2-t1>30)
print('country | places outside cities with a big city in 2 h | not the nearest one is fastest | by 15+ min | second city within 15 min | clearly one city (30+)')
for c in range(len(C)):
    w=out&(cc==c)
    if w.sum()>50:print(f"{C[c]:20s} {w.sum():5d} of {(cc==c).sum():5d} {wrong[w].mean()*100:4.0f}% {(wrong&(loss>=15))[w].mean()*100:4.0f}% {between[w].mean()*100:4.0f}% {clear[w].mean()*100:4.0f}%  middle to fastest {np.median(t1[w]):.0f} min, 3+ cities within 60 min {((M[w]<=60).sum(1)>=3).mean()*100:.0f}%")
w=out;print('all',w.sum(),[round(float(v[w].mean()*100),1) for v in(wrong,wrong&(loss>=15),between,clear)])
f=np.array([x[2] for x in k]);iso=dict(zip(['germany','belgium','czechia','denmark','estonia','finland','france','great-britain','ireland','latvia','lithuania','luxembourg','netherlands','norway','slovakia','slovenia','spain','sweden','south-tyrol-trentino'],'DE BE CZ DK EE FI FR GB IE LV LT LU NL NO SK SI ES SE IT'.split()))
ab=np.array([iso.get(C[c],'')!=f[j] for c,j in zip(cc,a)])&out;print('fastest city abroad',ab.sum())
names=json.load(open(W+'ad/n.json')) if os.path.exists(W+'ad/n.json') else None
q=np.argsort(-np.where(wrong&(t1<75)&(tn<180)&(D[i,near]<30),loss,-1))[:25]
for j in q:print(C[cc[j]],round(la[j],2),round(lo[j],2),'nearest',nm(near[j]),round(D[j,near[j]]),'km',round(float(tn[j])),'min | fastest',nm(a[j]),round(D[j,a[j]]),'km',round(float(t1[j])),'min')
np.savez(W+'ad/res.npz',a=a,b=b,t1=t1,t2=t2,near=near,out=out,la=la,lo=lo,cc=cc)
m=(M<=60).sum(1)
for j in np.argsort(-m)[:8]:print(C[cc[j]],round(la[j],2),round(lo[j],2),m[j],[nm(x) for x in o[j,:m[j]]])
