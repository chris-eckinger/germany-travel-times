"""look.py <file with the lines of ride.mjs, each with "v" (old or new) and "case">: medians and the slow tenth."""
import sys,json,collections,numpy as np
D=collections.defaultdict(dict)
for l in open(sys.argv[1]):
    r=json.loads(l);D[r['case']][r['v'],r['seed']]=r
for c,x in D.items():
    S=[s for v,s in x if v=='old' and ('new',s) in x];g=lambda v,k:np.array([x[v,s][k] for s in S],float)
    print(c,len(S),'rides',*(f"| {v}: {np.median(g(v,'seconds')):.0f} s, slow tenth {np.quantile(g(v,'seconds'),.9):.0f} s, {g(v,'megabytes').mean():.1f} MB, gave up {g(v,'again').mean():.2f} times, all there {g(v,'complete').mean():.0%}, wrong {g(v,'wrong').sum():.0f}" for v in('old','new')),f"| faster by {np.median(g('old','seconds')-g('new','seconds')):.0f} s in the middle")
