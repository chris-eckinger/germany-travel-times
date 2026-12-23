"""Waiting times at changes from train to train. For every arrival of a train and every other direction with a departure every 28 to 125
minutes: minutes to its next departure (gap) and the headway around the arrival. One row per case, saved per country."""
import sys,glob,os,numpy as np
W=os.environ['WORK']+'/';sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
from container import read_container
D=W+'docs/data/'
def load(c):
    s=read_container(glob.glob(D+('stations.*' if c=='germany' else f'countries/{c}-stations.*'))[0])[1]
    t=read_container(glob.glob(D+('service-day-weekday.*' if c=='germany' else f'countries/{c}-weekday.*'))[0])[1]
    H=t['trip_hops'].astype(np.int64);f=np.r_[0,np.cumsum(H)[:-1]];T=np.repeat(np.arange(len(H)),H);ride=t['hop_ride'].astype(np.int64).copy();dw=t['hop_dwell'].astype(np.int64).copy()
    ride[t['long_ride_hop']]=t['long_ride_seconds'];dw[t['long_dwell_hop']]=t['long_dwell_seconds'];b=t['hop_arrival_station'].astype(np.int64);a=np.r_[0,b[:-1]];a[f]=t['trip_first_station'];a[t['mismatch_hop']]=t['mismatch_station']
    S=np.cumsum(ride+dw);base=np.r_[0,S][f];arr=t['trip_start_time'][T]+S-base[T];dep=arr-ride
    return s,t,T,a,b,dep,arr,t['hop_flags']
def cases(c,mode=2):
    s,t,T,a,b,dep,arr,fl=load(c);m=t['trip_mode'][T]==mode;T,a,b,dep,arr,fl=(x[m] for x in (T,a,b,dep,arr,fl))
    nxt=np.where(np.r_[T[1:]==T[:-1],False],np.r_[b[1:],-1],-1)
    D_=(fl&1)>0;A_=((fl&2)>0)&(arr>6*3600)&(arr<21*3600)
    o=np.lexsort((dep[D_],b[D_],a[D_]));da,db,dt=a[D_][o],b[D_][o],dep[D_][o]
    # directions per station
    key=np.flatnonzero(np.r_[True,(da[1:]!=da[:-1])|(db[1:]!=db[:-1])]);end=np.r_[key[1:],len(da)];st=da[key]
    R=[];oa=np.argsort(b[A_],kind='stable');As,Af,An,At=b[A_][oa],a[A_][oa],nxt[A_][oa],arr[A_][oa]
    for i in range(len(key)):
        x=dt[key[i]:end[i]];x=np.unique(x)
        if len(x)<6: continue
        l,r=np.searchsorted(As,[st[i],st[i]+1])
        if r==l: continue
        n=db[key[i]];q=(Af[l:r]!=n)&(An[l:r]!=n);t0=At[l:r][q]
        j=np.searchsorted(x,t0);ok=(j>0)&(j<len(x));t0=t0[ok];j=j[ok];h=x[j]-x[j-1];g=x[j]-t0;w=(h>=28*60)&(h<=125*60)
        R.append(np.stack([np.full(w.sum(),st[i]),g[w],h[w],Af[l:r][q][ok][w],np.full(w.sum(),n),t0[w]],1))
    R=np.concatenate(R) if R else np.zeros((0,6),int)
    row=s['change_rows'].reshape(-1,4)[s['change_row']];return R,2*(row[:,2]+row[:,3]),row,s
if __name__=='__main__':
    for c in sys.argv[1:]:
        R,v,row,s=cases(c);own=(row[:,0]==row[:,2])
        np.savez(W+f'ct/{c}.npz',R=R,v=v,own=own,la=s['latitude_e7']/1e7,lo=s['longitude_e7']/1e7,no=s['name_offsets'],nu=s['names_utf8'],pl=s['train_station'])
        g=R[:,1]/60;h=R[:,2]/60;S=R[:,0];vv=v[S]/60;print(f'\n{c}: {len(R)} cases, {len(np.unique(S))} stations; share against chance (1 = as by chance), minutes 0..14')
        for name,w in [('own values',own[S]),('scheme',~own[S])]:
            for u in np.unique(vv[w]):
                q=w&(vv==u)
                if q.sum()<1500: continue
                e=np.array([np.sum(np.clip(h[q]-k,0,1)/h[q]) for k in range(15)]);n=np.array([np.sum((g[q]>=k)&(g[q]<k+1)) for k in range(15)])
                print(f'  {name} {u:4.1f} min, {len(np.unique(S[q])):4d} st, {q.sum():7d}: '+' '.join(f'{x:4.2f}' for x in n/e))
