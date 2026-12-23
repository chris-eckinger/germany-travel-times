"""cities.py <folder> <result files ...>: loss without DB trains, homes within 15 km of each city."""
import sys,numpy as np
R=np.concatenate([np.loadtxt(f) for f in sys.argv[2:]]);q=np.fromfile(sys.argv[1]+'/q.bin').reshape(-1,4)[R[:,0].astype(int),2:];T=R[:,1:];x=T[:,1]/T[:,0]-1;u=np.zeros(len(T),bool)
for n,a,o in(('Berlin',52.52,13.40),('Hamburg',53.55,10.0),('Munich',48.14,11.57),('Cologne',50.94,6.96),('Frankfurt',50.11,8.68),('Stuttgart',48.78,9.18),('Ruhr: Essen',51.45,7.01),('Leipzig',51.34,12.37),('Dresden',51.05,13.74),('Nuremberg',49.45,11.08),('Hanover',52.37,9.73),('Bremen',53.08,8.81)):
    k=np.hypot((q[:,0]-a)*111.2,(q[:,1]-o)*111.2*np.cos(np.radians(a)))<15;u|=k;print(f'{n}: {k.sum()} homes, {np.median(T[k,0]):.0f} min, without DB {np.median(x[k]):+.0%} (from {x[k].min():.0%} to {x[k].max():.0%})')
k=~u;print(f'elsewhere: {k.sum()} homes, {np.median(x[k]):+.0%}, 1 in 10 over {np.quantile(x[k],.9):.0%}, hardly touched (<5%): {np.mean(x[k]<.05):.0%}')
