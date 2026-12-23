"""Changes between a bus and a train (both directions) in the same way as gaps.py; the bus or the train that follows comes every 28 to 125 minutes."""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);mode=t['trip_mode'][T];row=s['change_rows'].reshape(-1,4)[s['change_row']]
    for name,x,y in [('train to train',2,2),('bus to train',0,2),('train to bus',2,0),('bus to bus',0,0)]:
        D=(mode==y)&((fl&1)>0);A=(mode==x)&((fl&2)>0)&(arr>6*3600)&(arr<21*3600)
        nxt=np.where(np.r_[T[1:]==T[:-1],False],np.r_[b[1:],-1],-1)
        o=np.lexsort((dep[D],b[D],a[D]));da,db,dt=a[D][o],b[D][o],dep[D][o];key=np.flatnonzero(np.r_[True,(da[1:]!=da[:-1])|(db[1:]!=db[:-1])]);end=np.r_[key[1:],len(da)]
        oa=np.argsort(b[A],kind='stable');As,Af,An,At=b[A][oa],a[A][oa],nxt[A][oa],arr[A][oa]
        n=np.zeros(13);e=np.zeros(13);st=set();G=0
        lo=np.searchsorted(As,da[key]);hi=np.searchsorted(As,da[key]+1);plain=row[:,3]==0
        for i in np.flatnonzero((hi>lo)&(end-key>=6)&plain[da[key]]):
            q=np.unique(dt[key[i]:end[i]]);nx=db[key[i]];w=(Af[lo[i]:hi[i]]!=nx)&(An[lo[i]:hi[i]]!=nx);t0=At[lo[i]:hi[i]][w];j=np.searchsorted(q,t0);ok=(j>0)&(j<len(q));t0,j=t0[ok],j[ok];h=(q[j]-q[j-1])/60;g=(q[j]-t0)/60;w=(h>=28)&(h<=125);g,h=g[w],h[w]
            if not len(g): continue
            n+=np.histogram(g[g<13],np.arange(14))[0]*1.0;G+=len(g);st.add(da[key[i]])
            for k in range(13): e[k]+=np.sum(np.clip(h-k,0,1)/h)
        print(f'{c:12s} {name:15s} {len(st):5d} st {G:8d}: '+' '.join(f'{r:4.2f}' for r in n/np.maximum(e,1)),flush=True)
