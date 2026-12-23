# loss.py FOLDER ... : stops at least 10 minutes worse in the middle value over the starts, on both kinds of day
import sys,numpy as np
from container import read_container
def trips(F,e,k,off):
    h,d=read_container(f'{F}/{e}/{k}.bin');L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];g=d['hop_arrival_station'].astype(np.int64);return L,st,g,d['trip_first_station'].astype(np.int64),d['trip_start_time'].astype(np.int64)
for F in sys.argv[1:]:
    m=np.load(F+'/m.npz');ll,c,nA,nm=m['ll'],m['cnt'],int(m['nA']),m['names'];N=len(ll);M=[np.fromfile(f'{F}/{e}_{k}.out','<f4').reshape(-1,N)[:,:nA] for e in('live','new') for k in('weekday','friday')]
    # calls at the same place in the new edition
    W=np.fromfile(F+'/walks',np.int32).reshape(-1,3);tw=np.full(nA,-1);z=W[(W[:,2]==0)&(W[:,0]<nA)&(W[:,1]>=nA)];ok=nm[z[:,0]]==nm[z[:,1]];tw[z[ok,0]]=z[ok,1]
    cn=np.where(tw>=0,c[2:][:,tw],0);co=c[:2,:nA];D=[]
    for i,j in((0,2),(1,3)):
        lo=np.minimum(M[i],M[j]);u=(lo>30)&(lo<480);d=np.where(u,M[j]-M[i],np.nan);x=np.full(nA,np.nan);f=u.sum(0)>=5;x[f]=np.nanmedian(d[:,f],0);D.append(x)
    use=co.min(0)>=3;use2=co.min(0)>=10;S=np.where(np.sign(D[0])==np.sign(D[1]),np.sign(D[0])*np.minimum(abs(D[0]),abs(D[1])),0);S=np.nan_to_num(S);one=np.nanmax(np.nan_to_num(D),0)
    print(F.split('/',1)[1],f'stops {use.sum()} (>=10 calls {use2.sum()}) | worse >=10 both days: {(use&(S>=10)).sum()} ({(use2&(S>=10)).sum()}), one day only: {(use&(one>=10)&(S<10)).sum()} | worse >=5: {(use&(S>=5)).sum()} | better >=10: {(use&(S<=-10)).sum()}')
    i=np.where(use&(S>=10))[0]
    if len(i):
        g=np.round(ll[i]/[.09,.14]).astype(int);u,v,n=np.unique(g,axis=0,return_inverse=True,return_counts=True);v=v.ravel();score=[co[:,i[v==q]].max(0).sum() for q in range(len(u))]
        for q in np.argsort(score)[::-1][:12]:
            x=i[v==q];y=x[np.argmax(co[:,x].max(0))];print('   ',n[q],'stops',ll[y].round(3),nm[y],'| min worse',S[x].min().round(),'-',S[x].max().round(),'| calls',co[:,y],'->',cn[:,y])
