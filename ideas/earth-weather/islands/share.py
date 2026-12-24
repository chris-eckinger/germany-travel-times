# share.py WORK MINUTES... : the largest pieces, and how many of their residents live in the five eastern states and Berlin
import sys,numpy as np
W=sys.argv[1];P=np.load(W+'/nodes.npz')['P'];st=np.load(W+'/state.npz')['st'];L=np.load(W+'/lab.npz');E=['Berlin','Brandenburg','Sachsen','Sachsen-Anhalt','Thüringen','Mecklenburg-Vorpommern']
for q in sys.argv[2:]:
    r=L[q];s=np.bincount(r,P,len(P));print('at',q)
    for g in np.argsort(-s)[:4]:
        m=r==g;print(f'  {s[g]/1e6:.1f} M, east {P[m&np.isin(st,E)].sum()/s[g]:.1%}',{k:round(P[m&(st==k)].sum()/P[st==k].sum(),2) for k in np.unique(st[m]) if P[m&(st==k)].sum()>.03*P[st==k].sum()})
