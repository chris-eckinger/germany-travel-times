import sys
from scan import *
def show(x,t):
    f=x['fh'][t];T=int(x['t']['trip_start_time'][t]);o=[f"{T//3600}:{T//60%60:02d} {name(x['s'],x['fr'][f])}"]
    for j in range(f,f+x['h'][t]):T+=x['ride'][j];o.append(f"{T//3600}:{T//60%60:02d} {name(x['s'],x['to'][j])} ({x['km'][j]:.1f}km)");T+=x['dwell'][j]
    print('  '+' | '.join(o))
for c,pat in (('germany','Ri-Friedrichsh'),('great-britain','Cranmer Close'),('netherlands','Spijkenisse, Rivierabad'),('spain','Quatre Camins (ctra. Molins)')):
    x=load(c);k=x['km'];z=x['ride']==0;tr=x['trip'];st=z&~np.r_[False,z[:-1]&(tr[1:]==tr[:-1])];a=np.flatnonzero(st);en=np.flatnonzero(z&np.r_[~z[1:]|(tr[1:]!=tr[:-1]),True]);ck=np.r_[0,np.cumsum(k)];b=np.flatnonzero(ck[en+1]-ck[a]>=3)
    print(c);hit=[i for i in b if name(x['s'],x['fr'][a[i]]).startswith(pat)];print(len(hit))
    if hit:
        show(x,tr[a[hit[0]]])
        # other trips on the first stretch with a non-zero ride
        s=a[hit[0]];m=np.flatnonzero((x['fr']==x['fr'][s+1])&(x['to']==x['to'][s+1]));print('  same hop elsewhere, rides s:',np.unique(x['ride'][m],return_counts=True))
    if c=='germany':
        from collections import Counter
        q=Counter();
        for i in b:q[name(x['s'],x['fr'][a[i]]).split(',')[0].split(' ')[0]]+=1
        print(q.most_common(40));print(np.bincount(x['t']['trip_mode'][tr[a[b]]]))
