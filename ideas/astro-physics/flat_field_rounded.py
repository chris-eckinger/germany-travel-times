import numpy as np
exec(open('lab/flat_field_lists.py').read().split("for name,a,t")[0])
for name,a,t in (('to->from',(0,0),(0,1)),('from->to',(0,1),(0,0)),('Friday to',(0,0),(1,0)),('Friday from',(0,1),(1,1)),('Sunday to',(0,0),(3,0)),('Sunday from',(0,1),(3,1))):
  A,T=M[a],M[t];F=T-A;rng=np.random.default_rng(8);r={q:[] for q in (0,5,10,20)};base=[]
  for _ in range(30):
    l=rng.choice(47,8,replace=False);out=rng.permutation(np.setdiff1d(np.arange(N),l))[:39];P=np.median(F[out],0);base.append(ok(A[l].mean(0),T[l].mean(0)))
    for q in r: r[q].append(ok(A[l].mean(0)+(np.round(P/q)*q if q else P),T[l].mean(0)))
  print(name,'old picture',g(base),' '.join(f'steps {q}: {g(v)}' for q,v in r.items()))
