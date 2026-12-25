import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
V=open('lab/views.txt').read().split();N=len(V);L=lambda k,d:(np.fromfile(f'lab/v{k}{d}','<u2').reshape(-1,19989,24)@D).astype('f4')
M={(k,d):L(k,d) for k in (0,1,3) for d in (0,1)};ok=lambda a,b:100*np.mean(st(a)==st(b));g=lambda v:f'{np.mean(v):.1f} ({np.min(v):.1f})'
for name,a,t in (('other direction, to->from',(0,0),(0,1)),('from->to',(0,1),(0,0)),('Friday to',(0,0),(1,0)),('Friday from',(0,1),(1,1)),('Sunday to',(0,0),(3,0)),('Sunday from',(0,1),(3,1))):
  A,T=M[a],M[t];F=T-A
  for m in (3,8,40):
    rng=np.random.default_rng(m);ks=[k for k in (0,1,2,4,8) if k<m];r={(w,k):[] for k in ks for w in ('finished only','own','stored','stored+own')}
    for _ in range(30):
      l=rng.choice(47,m,replace=False);out=rng.permutation(np.setdiff1d(np.arange(N),l))[:39];P=np.median(F[out],0);old=A[l].mean(0);true=T[l].mean(0)
      for k in ks:
        f=l[:k];rest=l[k:];h=k/m
        r['stored',k].append(ok(old+h*(F[f].mean(0) if k else 0)+(1-h)*P,true))
        if k:
          own=F[f].mean(0);r['finished only',k].append(ok(T[f].mean(0),true));r['own',k].append(ok(old+own,true));u=k/(k+3);r['stored+own',k].append(ok(old+h*own+(1-h)*(u*own+(1-u)*P),true))
        else: r['own',k].append(ok(old,true))
    for w in ('finished only','own','stored','stored+own'): print(name,'list',m,w,' '.join(f'{k}: {g(r[w,k])}' for k in ks if r[w,k]))
