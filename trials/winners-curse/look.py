"""look.py <output files ...>: the numbers of ideas/genetics-search.md, "Too good to be true?"."""
import sys,numpy as np
v=np.concatenate([np.fromfile(f,'<f4').reshape(-1,5,3000) for f in sys.argv[1:]]);t=v[:,0];print(len(v),'places, middle minutes',np.median(t).round(1))
for k,n in enumerate(['each walk 10%','each walk 20%','each walk 30%','all walks of a home 20%'],1):
    d=v[:,k]-t;o=np.argsort(v[:,k],1);g=lambda a,b:np.mean([d[p,o[p,a:b]].mean() for p in range(len(v))])
    print(f'{n:24s} shown minus true: mean {d.mean():+.2f}, spread (sd) {d.std():.2f}; the 1% best in the map {g(0,30):+.2f}, best 10% {g(0,300):+.2f}, middle fifth {g(1200,1800):+.2f}, worst 10% {g(2700,3000):+.2f}; best 1% also in minutes {np.mean([t[p,o[p,:30]].mean() for p in range(len(v))]):.1f} against possible {np.sort(t,1)[:,:30].mean():.1f}')
