"""look.py <result files ...>: tables of ideas/genetics-search.md, "A home for every hour?"."""
import sys,json,numpy as np
N=['Mon-Thu 6-22','Mon-Thu 6-9','Mon-Thu 9-15','Mon-Thu 15-19','Mon-Thu 19-24','Friday 19-24','Saturday 8-19','Saturday 19-24','Sunday 8-19','Sunday 19-24']
for f in sys.argv[1:]:
    R=[json.loads(l) for l in open(f) if l.startswith('{')];V=np.array([r['value'] for r in R]);print('\n',f.split('/')[-1],len(R),'lists')
    G=[];E=[];S=[];robust=[]
    for v in V:
        b=v.min(1);h=v[0].argmin();G.append(v[:,h]-b);E.append(b);near=v[0]<=v[0].min()+20;w=v[1:,near];m=w.mean();hm=w.mean(0)-m;ev=w.mean(1)-m;i=w-m-hm-ev[:,None];S.append((ev.var(),hm.var(),i.var()))
        # another home at most 5 minutes slower on the usual measure that saves most at its worst way of counting
        c=np.flatnonzero(v[0]<=v[0].min()+5);worst=(v[1:]-b[1:,None]).max(0);j=c[worst[c].argmin()];robust.append((worst[h],worst[j],v[0,j]-v[0,h]))
    G=np.array(G);E=np.array(E);S=np.array(S);S/=S.sum(1,keepdims=True);rb=np.array(robust)
    for k,n in enumerate(N):print(f'{n:15s} best home {np.median(E[:,k]):4.0f} min | the usual best home is slower by: middle {np.median(G[:,k]):4.1f}, 1 in 4 {np.quantile(G[:,k],.75):4.1f}, 1 in 10 {np.quantile(G[:,k],.9):4.1f}, most {G[:,k].max():4.0f}')
    print('spread of times among homes within 20 min: kind of hour %.0f%%, home %.0f%%, both together (interaction) %.0f%%'%tuple(100*np.median(S,0)))
    print('worst hour of the usual best home: behind by middle %.1f, 1 in 4 %.1f; steadier home (<=5 min slower usually): %.1f, 1 in 4 %.1f, costs usually %.1f | lists where it saves 10+ at the worst hour: %.0f%%'%(np.median(rb[:,0]),np.quantile(rb[:,0],.75),np.median(rb[:,1]),np.quantile(rb[:,1],.75),np.median(rb[:,2]),100*np.mean(rb[:,0]-rb[:,1]>=10)))
    # rule: power means over the ways of counting
    for a in (0,2,4):
        d=[]
        for v in V:
            x=v[1:];s=np.exp(np.log(x).mean(0)) if a==0 else (x**a).mean(0)**(1/a);j=s.argmin();h=x.mean(0).argmin();d.append((x.mean(0)[j]-x.mean(0)[h],x[:,h].max()-x[:,j].max(),j==h))
        d=np.array(d);print(f'power mean {a} instead of 1 over the nine: same home in {d[:,2].mean():.0%}, average +{d[:,0].mean():.1f}, longest {-d[:,1].mean():+.1f}')
