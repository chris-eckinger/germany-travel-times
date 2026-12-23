"""When to stop looking: how far is a tapped tile behind the best inhabited one, and what would knowing it change? Reads all.npz, T.npy, cand.bin, st.npz."""
import numpy as np
z=np.load('all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; live=np.flatnonzero((pop>=20)&(n>0)); la,lo=z['s_latitude_e7'][live]/1e7,z['s_longitude_e7'][live]/1e7; w=pop[live]
T=np.load('T.npy',mmap_mode='r'); good=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; A=np.stack([np.asarray(T[c])[live] for c in good]).astype('f4'); print('goals',len(good),'tiles',len(live))
C=np.fromfile('cand.bin','<i4')[:80][good]; st=np.load('st.npz'); X,Y=st['X'][C]/1000,st['Y'][C]/1000
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); r=np.random.default_rng(5)
def run(name,groups):
    first=[];res={k:[] for k in('three','told')};taps={k:[] for k in('three','told')};cols=[]
    for g in groups:
        a=A[g].mean(0); a[a>1e6]=1e9; best=a.min(); s=np.digitize(a,E); top=np.flatnonzero(s==s.min())
        if w[top].sum()<3000: top=np.flatnonzero(s<=s.min()+1)            # a colour nobody finds: the next one counts too
        cols.append(len(top)); p=np.cumsum(w[top])/w[top].sum(); seq=a[top[np.searchsorted(p,r.random((40,60)))]]-best; first+=list(seq[:,0])
        for q in seq:
            m=np.minimum.accumulate(q); 
            k=next(i for i in range(3,60) if m[i]==m[i-3] or i==59); taps['three'].append(k+1); res['three'].append(m[k])
            k=next((i for i in range(60) if m[i]<=10 or i>=9),9); taps['told'].append(k+1); res['told'].append(m[k])
    f=np.percentile(first,[10,50,90]); print(f'{name}: {len(groups)} groups | first tap behind the best: tenth {f[0]:.0f} half {f[1]:.0f} ninetieth {f[2]:.0f}, within 10 min {100*np.mean(np.array(first)<=10):.0f}%')
    for k in res: v=np.array(res[k]); print(f'   {k}: taps {np.mean(taps[k]):.1f}, ends behind by half {np.median(v):.0f} mean {v.mean():.0f} ninetieth {np.percentile(v,90):.0f}, over 10 min {100*(v>10).mean():.0f}%')
N=len(good)
for k in (2,3,5,8): run(f'{k} places, whole country',[r.choice(N,k,replace=False) for _ in range(150)])
D=np.hypot(X[:,None]-X,Y[:,None]-Y); pr=[(i,j) for i in range(N) for j in range(i) if 15<D[i,j]<90]; run('2 workplaces 15-90 km apart',[list(p) for p in pr][:200])
