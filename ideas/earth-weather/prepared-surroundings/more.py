# more.py: how many starts until at most 10% of residents are without an estimate
import json,numpy as np,warnings,sys;warnings.filterwarnings('ignore')
src=open('better.py').read().split("for f in (")[0];exec(src)
for f in ('Frankfurt','Prague','Goteborg','Toulouse','Tartu'):
    D=json.load(open(f+'.json'));TO=np.array(D['to'],float)[:12];TO[TO==65535]=np.nan;A=D['area'];w=np.array([q[4] for q in A],float)
    P=[];seen={}
    for i,q in enumerate(A):
        if q[1] not in seen or A[seen[q[1]]][4]<q[4]: seen[q[1]]=i
    cand=list(dict.fromkeys(list(seen.values())+list(rng.choice(len(A),700,replace=False,p=w/w.sum()))));N=spreads(TO,cand);S,_=greedy(N,w,70)
    sh=lambda K:(w[N[:,S[:K]].min(1)>10]).sum()/w.sum()
    # the same, but choosing only by who gets under 10 minutes once 14 stand
    C=S[:14];ok=(N[:,C]<=10).any(1)
    while len(C)<70: g=[(w*(~ok&(N[:,j]<=10))).sum() for j in range(N.shape[1])];j=int(np.argmax(g));C.append(j);ok|=N[:,j]<=10
    sc=lambda K:w[~(N[:,C[:K]]<=10).any(1)].sum()/w.sum()
    print(f,'residents',int(w.sum()),'by minutes',{K:round(sh(K),3) for K in (14,20,30,40,55,70)},'by who is missing',{K:round(sc(K),3) for K in (14,20,30,40,55,70)},'first K at 10%',next((K for K in range(14,71) if sc(K)<=.1),None))
