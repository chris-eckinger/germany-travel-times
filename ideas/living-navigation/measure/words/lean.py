"""Weekday and Sunday (leaving 8:00 to 20:00, average with waiting) for homes with residents: how much worse is Sunday, and does the weekday map show it?"""
import numpy as np
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population']; n=z['s_n']; q,w=z['s_access_stations'],z['s_access_seconds']/60.
off=np.r_[0,np.cumsum(n)]; has=n>0; start=off[:-1][has]; live=np.flatnonzero((pop>=20)&has); C=np.fromfile('cand.bin','<i4')[:80]; st=np.load('st.npz'); X,Y=st['X'][C]/1000,st['Y'][C]/1000
def tiles(f):
    A=np.fromfile(f,'<f4').reshape(80,-1); T=np.full((80,len(n)),1e9,'f4')
    for g in range(80): T[g,has]=np.minimum.reduceat(A[g][q]+w,start)
    return T[:,live]
W=tiles('ga-weekday.bin'); S=tiles('ga-sunday.bin'); P=pop[live].astype(float); r=np.random.default_rng(5); bs=lambda x:np.searchsorted([15,30,40,50,60,90,120,180,240,300,360],x)
for name,size in (('one place',1),('four places',4)):
    a=[];b=[];spread=[];swap=[];big=[]
    for _ in range(60):
        c=r.integers(80); d=np.hypot(X-X[c],Y-Y[c]); near=np.flatnonzero((d<120)&(d>0))
        if len(near)<size: continue
        g=np.r_[c,r.choice(near,size-1,replace=False)] if size>1 else np.r_[c]; t=W[g].mean(0); s=S[g].mean(0); ok=t<150; p=P*ok; i=r.choice(len(live),3000,p=p/p.sum()); x,y=t[i],s[i]; a.append(x);b.append(y)
        # pairs of homes that look alike on a weekday (within 3 min): how different on Sunday?
        o=np.argsort(x); u,v=o[:-1:2],o[1::2]; f=abs(x[u]-x[v])<3; e=np.minimum(y,1e4); spread.append(abs(e[u]-e[v])[f])
        j,k=r.integers(3000,size=(2,4000)); m=x[j]+10<x[k]; swap.append((e[j]>e[k])[m])
    x,y=np.concatenate(a),np.concatenate(b); no=y>1e4; D=y[~no]-x[~no]; sp=np.concatenate(spread); sw=np.concatenate(swap)
    print(name,'homes',len(x),'weekday mean %.0f'%x.mean(),'| Sunday longer by median %.0f, quarter over %.0f, tenth over %.0f; no Sunday trip in some hour %.1f%%'%(np.median(D),*np.percentile(D,[75,90]),100*no.mean()))
    for lo_,hi in ((0,30),(30,60),(60,90),(90,150)):
        m=(x>=lo_)&(x<hi); d=y[m]-x[m]; print('   weekday %d-%d: Sunday longer by median %.0f, tenth over %.0f; over 30 min or never: %.0f%%'%(lo_,hi,np.median(d),np.percentile(d,90),100*(d>30).mean()))
    print('   homes alike on a weekday differ on Sunday by median %.0f, quarter over %.0f, tenth over %.0f; 10+ min better on a weekday but worse on Sunday: %.0f%%; same colour field both days %.0f%%'%(np.median(sp),*np.percentile(sp,[75,90]),100*sw.mean(),100*(bs(x)==bs(y)).mean()))
