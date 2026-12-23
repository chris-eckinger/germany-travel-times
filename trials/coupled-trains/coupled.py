"""Trains that run together for a stretch, minute by minute, and come from or go on to different places: coupled.py <country>...
A traveller from the one to the other is in the same train (or steps over at a shared stop), but the map asks for the full change time."""
import sys,os,numpy as np
from collections import defaultdict
sys.path.insert(0,os.environ.get('GAPS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
def study(c,show=0):
    s,t,T,a,b,dep,arr,fl=gaps.load(c);row=s['change_rows'].reshape(-1,4)[s['change_row']];m=t['trip_mode'][T]==2
    T,a,b,dep,arr=(x[m] for x in(T,a,b,dep,arr));n=len(T)
    first=np.r_[0,np.flatnonzero(T[1:]!=T[:-1])+1];end=np.r_[first[1:],n];tr={int(T[f]):(int(f),int(e)) for f,e in zip(first,end)}
    o=np.lexsort((T,arr,dep,b,a));same=(a[o][1:]==a[o][:-1])&(b[o][1:]==b[o][:-1])&(dep[o][1:]==dep[o][:-1])&(arr[o][1:]==arr[o][:-1])
    P=defaultdict(list)
    g=np.flatnonzero(np.r_[True,~same]);h=np.r_[g[1:],n]
    for x,y in zip(g,h):
        if y-x>1:
            k=o[x:y]
            for i in range(len(k)):
                for j in range(len(k)):
                    if i!=j:P[int(T[k[i]]),int(T[k[j]])].append((int(k[i]),int(k[j])))
    # direct rides station -> next stop, for the wait without the shared train
    idx=np.lexsort((dep,b,a));ka=a[idx].astype(np.int64)*len(row)+b[idx];kd=dep[idx];kr=arr[idx]
    R=[];pairs=len(P)//2
    for (u,v),L in P.items():                                   # from train u to train v
        L.sort();i0,j0=L[0];i1,j1=L[-1];uf,ue=tr[u];vf,ve=tr[v]
        before=set(a[uf:i0].tolist())-set(a[vf:j0].tolist());after=set(b[j1+1:ve].tolist())-set(b[i1+1:ue].tolist())
        if not before or not after:continue
        # does the map manage the change inside the stretch?  arrival of u at a shared stop + change <= departure of v there
        need=lambda st:int(2*(row[st,2]+row[st,3]))
        stops=[(int(a[i0]),int(arr[i0-1]),int(dep[j0]))]+[(int(b[i]),int(arr[i]),int(dep[j+1])) for i,j in L if j+1<ve]
        if any(d-r>=need(st) for st,r,d in stops):continue
        nx=int(b[j1+1]);good=int(arr[j1+1]);last=int(b[j1]);at=int(arr[i1]);best=10**9
        k=last*len(row)+nx;l,r=np.searchsorted(ka,[k,k+1]);w=(kd[l:r]>=at+need(last));best=int(kr[l:r][w].min()) if w.any() else 10**9
        if best<=good:continue
        R.append((min(best-good,86400)/60,u,v,len(L),int(a[uf]),int(a[i0]),last,nx,int(b[ve-1]),at,len(before),len(after)))
    name=lambda i:bytes(s['names_utf8'][s['name_offsets'][i]:s['name_offsets'][i+1]]).decode()
    d=np.array([r[0] for r in R]) if R else np.zeros(0)
    print(f'{c}: {len(tr)} trains, {pairs} pairs share a hop to the minute, {len(R)} ways across missed; wait without it, minutes: middle {np.median(d) if len(d) else 0:.0f}, under 15: {(d<15).sum()}, 15-45: {((d>=15)&(d<45)).sum()}, over 45: {(d>=45).sum()}; trains concerned {len({r[1] for r in R}|{r[2] for r in R})}')
    q=np.random.default_rng(1).permutation(len(R))[:show]
    for i in q:
        r=R[i];print(f'   {r[9]//3600}:{r[9]%3600//60:02} from {name(r[4])} | together {name(r[5])} - {name(r[6])} ({r[3]} hops) | on to {name(r[8])}, +{r[0]:.0f} min')
    return R
if __name__=='__main__':
    for c in sys.argv[1:]:study(c,12)
