# Does the usual view (Mon-Thu) mislead a group that meets on Saturday or Sunday?  usage: week.py <folder with weekday/, saturday/, sunday/>
import json,sys,numpy as np
F=sys.argv[1]; H=json.load(open(F+'/weekday/spots.json')); pop=np.fromfile(F+'/weekday/pop.bin','<u4').astype(float); B=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]
f=lambda d,i:(lambda v:np.where(v==65535,99999.,v.astype(float))/10)(np.fromfile(f'{F}/{d}/s{i}.bin','<u2')); T={d:[f(d,i) for i in range(len(H))] for d in ('weekday','saturday','sunday')}
def q(v,w,p=(.1,.5,.9)): o=np.argsort(v); c=np.cumsum(w[o])/w.sum(); return '/'.join(f'{v[o][np.searchsorted(c,x)]:.0f}' for x in p)
for d in ('saturday','sunday'):
    for g in ('city','between','country'):
        out=[]
        for lo,hi in ((20,60),(60,120),(120,240)):
            a,b,w=[],[],[]
            for i,h in enumerate(H):
                if h[0]!=g: continue
                k=(T['weekday'][i]>=lo)&(T['weekday'][i]<hi); a.append(T['weekday'][i][k]); b.append(T[d][i][k]); w.append(pop[k])
            a,b,w=map(np.concatenate,(a,b,w)); c=np.searchsorted(B,a,'right')!=np.searchsorted(B,b,'right'); out.append(f'{lo}-{hi} min: +{q(b-a,w)}, other colour {100*(w*c).sum()/w.sum():.0f}%')
        print(d,'home',g,'|',' | '.join(out))
for label,kinds in (('homes in cities and in between',('city','between')),('all kinds of homes',('city','between','country'))):
    rng=np.random.default_rng(6); R={}; own=[j for j,x in enumerate(H) if x[0] in kinds]
    for _ in range(300):
        i=rng.choice(own); near=[j for j in own if j!=i and np.hypot((H[j][2]-H[i][2])*70,(H[j][1]-H[i][1])*110.6)<400]; g=[i,*rng.choice(near,2,replace=False)]
        for m,name in ((lambda t:t.mean(0),'average'),(lambda t:t.max(0),'longest trip')):
            w=m(np.stack([T['weekday'][j] for j in g])); b=w.argmin()
            for d in ('saturday','sunday'):
                t=m(np.stack([T[d][j] for j in g])); R.setdefault((name,d),[]).append((t[b]-t.min(),t[b]-w[b],t.argmin()!=b))
    for k,r in R.items(): r=np.array(r); print(label,k,'best spot differs %.0f%%'%(100*r[:,2].mean()),'| loses 50/75/90%',np.quantile(r[:,0],(.5,.75,.9)).round(),'10 min or more: %.0f%%'%(100*(r[:,0]>=10).mean()),'| longer than shown 10/50/90%',np.quantile(r[:,1],(.1,.5,.9)).round())
