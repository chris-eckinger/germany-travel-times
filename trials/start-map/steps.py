"""steps.py SCRATCH 'borders in hours' ...: the averages by country, and how each list of borders divides every country (largest share in one shade)."""
import numpy as np,json,sys
S=sys.argv[1]+'/';m=np.load(S+'rk/mean.npy')/60;cap=np.load(S+'rk/cap.npy');land=np.load(S+'ea/large_land.npy');P=[p['key'] for p in json.load(open(S+'sc/europe/meta.json'))['parts']];ok=cap<.995
for c,p in enumerate(P):
    x=m[(land==c)&ok]
    if len(x)<9:print(p,"nothing in reach");continue
    print(f"{p:22}{len(x):7}",np.percentile(x,[1,10,25,50,75,90,99]).round(2),'|',*[f"{np.bincount(np.searchsorted(json.loads(b),x,'right')).max()/len(x):.0%} {len(np.unique(np.searchsorted(json.loads(b),x,'right')))}" for b in sys.argv[2:]])
