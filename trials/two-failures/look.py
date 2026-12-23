"""look.py <folder> <result files ...>: what single and double losses cost, and where two harmless ones are not harmless together."""
import sys,numpy as np
R=np.concatenate([np.loadtxt(f) for f in sys.argv[2:]]);I=R[:,0].astype(int);T=R[:,1:];q=np.fromfile(sys.argv[1]+'/q.bin').reshape(-1,4)[I];print(len(T),'homes, each one resident drawn at random; usual minutes',np.median(T[:,0]))
N=['none','DB trains','all trains','tram+underground','bus','tram+bus','DB+tram','DB+bus','DB+tram+bus','all'];L=T/T[:,:1]
for i,n in enumerate(N[1:],1):x=L[:,i]-1;print(f'{n:18s} longer by: middle {np.median(x):5.0%}, 1 in 4 {np.quantile(x,.75):5.0%}, 1 in 10 {np.quantile(x,.9):5.0%} | over 25%: {np.mean(x>.25):.0%} | minutes middle {np.median(T[:,i]-T[:,0]):.0f}')
for a,b,ab in((1,3,6),(1,4,7),(3,4,5)):
    x=1/L;e=x[:,ab]-x[:,a]*x[:,b];s=(L[:,a]<1.1)&(L[:,b]<1.1);d=s&(L[:,ab]>1.25)
    print(f'{N[a]} x {N[b]}: score middle {np.median(e):+.3f}, below -0.08: {np.mean(e<-.08):.0%}, above +0.08: {np.mean(e>.08):.0%}; both alone under 10%: {s.mean():.0%}, of these together over 25%: {d.sum()}')
    for j in np.argsort(e)[:6]:print('   %.3f %.3f'%tuple(q[j,2:]),'min',np.round(T[j,[0,a,b,ab]]).astype(int),'%+.2f'%e[j])
