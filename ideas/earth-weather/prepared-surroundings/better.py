# better.py: starts chosen among all tiles, and every tile picks its own start; judged by the spread of the 12 controls (residents above 10 minutes)
import json,sys,numpy as np,warnings;warnings.filterwarnings('ignore')
rng=np.random.default_rng(4);out={}
def spreads(TO,cand):
    M=np.empty((TO.shape[1],len(cand)),np.float32)
    for x,j in enumerate(cand): e=TO-TO[:,[j]];M[:,x]=np.nanmean(np.abs(e-np.nanmedian(e,axis=0)),axis=0)
    return np.where(np.isfinite(M),M,99)
def greedy(M,w,K,T=None):
    best=np.full(len(M),99.);S=[]
    while len(S)<K:
        # what a start is worth: residents brought under 10 minutes, and a little for every minute less
        val=[(w*(np.minimum(best,25)-np.minimum(np.minimum(best,M[:,j]),25))).sum() for j in range(M.shape[1])];j=int(np.argmax(val));S.append(j);best=np.minimum(best,M[:,j])
    return S,best
for f in ('Frankfurt','Prague','Leeds','Toulouse','Goteborg','Tartu'):
    D=json.load(open(f+'.json'));TO=np.array(D['to'],float)[:12];TO[TO==65535]=np.nan;A=D['area'];w=np.array([q[4] for q in A],float);at={q[0]:i for i,q in enumerate(A)};P=[at[q[0]] for q in D['prepared']];small=[q[1] for q in D['prepared']];cell=np.array([small.index(q[1]) for q in A])
    M=spreads(TO,P);res=np.array([w[cell==c].sum()+20 for c in range(len(P))]);Q=1/(1+M[P]/10);S=[]
    while len(S)<14: b=Q[:,S].max(1) if S else np.zeros(len(P));S.append(max((j for j in range(len(P)) if j not in S),key=lambda j:(res*np.maximum(b,Q[:,j])).sum()))
    use=np.array([S[int(np.argmax(Q[i,S]))] for i in range(len(P))]);now=M[np.arange(len(A)),use[cell]];own=M[:,S].min(1)
    cand=list(dict.fromkeys(P+list(rng.choice(len(A),350,replace=False,p=w/w.sum()))));N=spreads(TO,cand);sh=lambda s:f"{(w[s>10]).sum()/w.sum():.2f}"
    line=[f"now {sh(now)}",f"tile picks among the 14 {sh(own)}"];
    S2,_=greedy(N,w,30);out[f]=[cand[j] for j in S2]
    for K in (14,20,30): line.append(f"free {K}: {sh(N[:,S2[:K]].min(1))}")
    print(f"{f:10s}",' | '.join(line),flush=True)
json.dump({k:[int(x) for x in v] for k,v in out.items()},open('free.txt','w'))
