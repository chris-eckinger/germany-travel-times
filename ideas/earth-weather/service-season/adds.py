# adds.py: two homes that are equally far (the page's usual average from a place) and near each other: do they differ in the last way home?
from lib import *
from scipy.spatial import cKDTree
w=np.fromfile('residents.bin','<f4').astype(float);la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7;c=np.cos(np.radians(51))
g=lambda k:np.digitize(np.load('last_'+k+'.npy'),[4,20,22,24]);W,Su=g('weekday'),g('sunday');rng=np.random.default_rng(1);tot=[]
for k in range(24):
    m=np.fromfile(f'm/{k}','<f4').astype(float)
    if k==0: print('unit check, 1/50/99%',np.nanquantile(m,[.01,.5,.99]))
    if np.nanmedian(m)>3000: m/=60
    i=np.where((m>=30)&(m<180)&(w>0))[0]
    if len(i)<500: continue
    t=cKDTree(np.c_[la[i],lo[i]*c]);a=rng.choice(len(i),1500,p=w[i]/w[i].sum())
    for x in a:
        nb=np.array(t.query_ball_point(t.data[x],15/111));nb=nb[(np.abs(m[i[nb]]-m[i[x]])<=5)&(nb!=x)]
        if len(nb): u=w[i[nb]];y=i[rng.choice(nb,p=u/u.sum())];z=i[x];tot.append((W[z],W[y],Su[z],Su[y],m[z]))
Z=np.array(tot);f=lambda k,s:print(s,k.sum(),'weekday same',np.mean(Z[k,0]==Z[k,1]).round(3),'2+ apart',np.mean(abs(Z[k,0]-Z[k,1])>=2).round(3),'| Sunday same',np.mean(Z[k,2]==Z[k,3]).round(3),'2+ apart',np.mean(abs(Z[k,2]-Z[k,3])>=2).round(3),'one none on Sunday, other not',np.mean((Z[k,2]==0)!=(Z[k,3]==0)).round(3))
f(Z[:,4]>0,'all')
for a,b in ((30,60),(60,90),(90,120),(120,180)): f((Z[:,4]>=a)&(Z[:,4]<b),f'{a}-{b} min')
