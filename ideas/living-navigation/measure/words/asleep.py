"""Sleep on the way: for two homes far apart, is there one vehicle in which one can stay 6 hours or more of the night? Reads the hops, st.npz, homes-off/-stop/-sec. A home lies at its nearest stop."""
import numpy as np, gzip
st=np.load('st.npz'); X,Y=st['X']/1000,st['Y']/1000
o,q,z=[np.fromfile(f'homes-{n}.bin','<i4') for n in ('off','stop','sec')]
near=np.array([q[a+np.argmin(z[a:b])] if b>a else -1 for a,b in zip(o[:-1],o[1:])]); near=near[near>=0]; hx,hy=X[near],Y[near]
rng=np.random.default_rng(3); I=rng.integers(len(hx),size=60000); J=rng.integers(len(hx),size=60000); D=np.hypot(hx[I]-hx[J],hy[I]-hy[J]); print('pairs over 300 km: %.0f%%, over 450: %.0f%%'%(100*(D>300).mean(),100*(D>450).mean()))
for day in ('weekday','friday','sunday'):
    H=np.asarray(np.memmap(f'data/built/native/hops-{day}.bin',dtype='<i4',mode='r',offset=32).reshape(-1,6)); H=H[np.lexsort((H[:,2],H[:,4]))]; t=H[:,4]
    s=np.r_[0,np.flatnonzero(np.diff(t))+1]; e=np.r_[s[1:],len(t)]
    ok=(np.minimum(H[e-1,3],31*3600)-np.maximum(H[s,2],23*3600))>=6*3600; kind={}
    names=[l.split('\t') for l in gzip.open(f'data/built/native/trip-facts-{day}.tsv.gz','rt',encoding='utf8').read().split('\n')[1:]]
    R=[]
    for a,b in zip(s[ok],e[ok]):
        h=H[a:b]; op=names[t[a]][3] if t[a]<len(names) else '?'; bus='lix' in op
        for i in range(len(h)):
            if not h[i,5]&1 or not 19.5*3600<=h[i,2]<=25*3600: continue
            for j in range(i,len(h)):
                if h[j,5]&2 and h[j,3]-max(h[i,2],h[i,2])>=6*3600 and 5*3600<=h[j,3]-86400<=10*3600: R.append((h[i,0],h[j,1],h[i,2],h[j,3],bus))
    R=np.array(R); print(day,'rides',len(R),'of them by Flix %.0f%%'%(100*R[:,4].mean()))
    for r in (15,30):
        hit=np.zeros(len(D),bool); hitrail=np.zeros(len(D),bool)
        for x,y,d,a,bus in {tuple(v) for v in R}:
            m=(np.hypot(hx[I]-X[x],hy[I]-Y[x])<r)&(np.hypot(hx[J]-X[y],hy[J]-Y[y])<r); hit|=m
            if not bus: hitrail|=m
        for lo,hi in ((300,450),(450,900)):
            w=(D>=lo)&(D<hi); print('  within %d km of both stops, %d-%d km apart: %.0f%% (without Flix %.0f%%)'%(r,lo,hi,100*hit[w].mean(),100*hitrail[w].mean()))
