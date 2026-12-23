"""Do our change times fit each timetable? Per country and value: waits in the two minutes just below our value and in the two just from it, against chance,
with 95% ranges (stations drawn again 1,000 times). Too long: waits just below are more common than chance. Too short: waits just above are still avoided."""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
rng=np.random.default_rng(1)
for c in sys.argv[1:]:
    R,v,row,s=gaps.cases(c);own=row[:,0]==row[:,2];S,g,h=R[:,0],R[:,1]/60,R[:,2]/60;o=s['name_offsets'];u=s['names_utf8'].tobytes()
    for kind,sel in [('own',own),('scheme',~own)]:
        for x in np.unique(v[S]//60):
            q=(v[S]//60==x)&sel[S]
            if q.sum()<1000: continue
            st,i=np.unique(S[q],return_inverse=True)
            if len(st)<8: continue
            def part(a,b): return np.bincount(i,(g[q]>=a)&(g[q]<b),len(st)),np.bincount(i,np.clip(h[q]-a,0,b-a)/h[q],len(st))
            J=rng.integers(0,len(st),(1000,len(st)));res=[]
            for a,b in [(max(0,x-4),x-2),(x-2,x),(x,x+2),(x+2,x+4)]:
                C,E=part(a,b);z=C[J].sum(1)/E[J].sum(1);res.append((C.sum()/E.sum(),*np.percentile(z,[2.5,97.5])))
            verdict='TOO LONG' if res[1][1]>1 else 'too short' if res[2][2]<1 else 'fits' if res[1][2]<1 else 'fits or slightly long' if res[1][0]>1 else 'no clear answer'
            print(f'{c:20s} {kind:6s} {x:2d} min {len(st):4d} st {q.sum():7d} | '+' | '.join(f'{a:.2f} ({b:.2f}-{d:.2f})' for a,b,d in res)+' | '+verdict,flush=True)
