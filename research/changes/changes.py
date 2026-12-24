# What 15 more minutes for every change alter: for single homes, and for the best spot of groups of three.
# usage: changes.py <folder with n/ (as on the page) and r/ (every change 15 minutes longer)>
import json,sys,numpy as np
D=sys.argv[1];H=json.load(open(D+'/n/spots.json'));N=len(H);f=lambda d,n,t:np.fromfile(f'{D}/{d}/{n}.bin',t)
A={d:np.stack([f(d,f's{i}','<u2') for i in range(N)]).astype(np.float32)/10 for d in 'nr'};pop=f('n','pop','<u4').astype(float);K=np.array([h[0] for h in H]);X=np.array([[h[2]*70,h[1]*110.6] for h in H]);rng=np.random.default_rng(3)
la,lo=f('n','lat','<i4')/1e7,f('n','lon','<i4')/1e7
def wq(x,w,q): o=np.argsort(x);c=np.cumsum(w[o]);return x[o][np.searchsorted(c,np.array(q)*c[-1])]
print('extra minutes when every change takes 15 more (residents: 1 in 10 below, middle, 1 in 10 above), median over homes')
for k in('city','between','country'):
    for a,b in((30,60),(60,120),(120,240),(240,480)):
        r=[wq((A['r'][i]-A['n'][i])[m],pop[m],(.1,.5,.9)) for i in np.flatnonzero(K==k) for m in [(A['n'][i]>=a)&(A['n'][i]<b)] if pop[m].sum()>1000]
        print(f'  {k:8}{a:4}-{b:3} min ',np.round(np.median(r,0)).astype(int))
for name,ok in {'mixed':K!='','cities':K=='city','country':K=='country'}.items():
    loss=[];gain=[];km=[];eq=[]
    while len(loss)<300:
        a=rng.choice(np.flatnonzero(ok));near=[i for i in range(N) if ok[i] and i!=a and np.hypot(*(X[i]-X[a]))<300]
        if len(near)<2: continue
        g=[a,*rng.choice(near,2,replace=False)];n,r=A['n'][g].mean(0),A['r'][g].mean(0);b,s=n.argmin(),r.argmin()
        loss.append(r[b]-r[s]);gain.append(n[s]-n[b]);km.append(np.hypot((la[b]-la[s])*110.6,(lo[b]-lo[s])*70))
        t=np.flatnonzero((n<=n[b]+10)&(pop>=50));e=(r-n)[t];eq.append(np.quantile(e,.9)-np.quantile(e,.1) if len(t)>20 else np.nan)
    q=lambda v:'/'.join(f'{x:.0f}' for x in (np.median(v),np.quantile(v,.9),np.max(v)))
    print(f'{name:8} best spot by minutes: worse by {q(loss)} min per person when changes count 15 more | the other spot costs {q(gain)} plain minutes | {q(km)} km apart (median/9 tenths/most) | among spots within 10 min of the best, extra differs by {np.nanmedian(eq):.0f} (9 tenths {np.nanquantile(eq,.9):.0f})')
