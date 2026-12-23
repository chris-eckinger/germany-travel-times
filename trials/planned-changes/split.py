"""Same count, split by whether the arriving trip ends here and the departing one begins here (then it may be one vehicle under two numbers)."""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
def line(g,h):
    e=np.array([np.sum(np.clip(h-k,0,1)/h) for k in range(13)]);n=np.array([np.sum((g>=k)&(g<k+1)) for k in range(13)]);return n,e
for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);m=t['trip_mode'][T]==2;T,a,b,dep,arr=(x[m] for x in (T,a,b,dep,arr))
    first=np.r_[True,T[1:]!=T[:-1]];last=np.r_[T[1:]!=T[:-1],True]
    M=1<<20
    ends=set((b[last]*(1<<19)+arr[last]).tolist());passes=set((b[~last]*(1<<19)+arr[~last]).tolist())
    begins=set((a[first]*(1<<19)+dep[first]).tolist());R,v,row,_=gaps.cases(c);S,G,H,F,N,t0=R.T
    A=(S*(1<<19)+t0).tolist();D=(S*(1<<19)+t0+G).tolist()
    e=np.array([x in ends and x not in passes for x in A]);d=np.array([x in begins for x in D]);same=e&d
    g=G/60;h=H/60;print(f'\n{c}: rides both ending and beginning {same.mean():.2f}')
    for name,w in [('through on one side',~same),('one ends, one begins',same)]:
        for u in np.unique(v[S]):
            q=w&(v[S]==u)
            if q.sum()<1500: continue
            n,x=line(g[q],h[q])
            # stations as units: scatter by resampling stations
            st,i=np.unique(S[q],return_inverse=True);rng=np.random.default_rng(1);C=np.zeros((len(st),13));X=np.zeros((len(st),13))
            for k in range(13): C[:,k]=np.bincount(i,(g[q]>=k)&(g[q]<k+1),len(st));X[:,k]=np.bincount(i,np.clip(h[q]-k,0,1)/h[q],len(st))
            z=np.array([(lambda j:C[j].sum(0)/X[j].sum(0))(rng.integers(0,len(st),len(st))) for _ in range(300)]);lo,hi=np.percentile(z,[2.5,97.5],axis=0)
            print(f'  {name}, {u/60:.0f} min, {len(st)} stations, {q.sum()}');print('     ',' '.join(f'{r:4.2f}' for r in n/x));print('   lo',' '.join(f'{r:4.2f}' for r in lo));print('   hi',' '.join(f'{r:4.2f}' for r in hi))
