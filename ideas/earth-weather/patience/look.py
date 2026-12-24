# look.py WORK : after wait. Share of the residents reached, by the longest wait allowed
import sys,numpy as np
S=sys.argv[1];sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/';g=lambda n,t:lib.get('tiles.bin',n,t);ao=g('access_offsets','<i4');ast=g('access_stations','<i4');asc=g('access_seconds','<u2')
pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float);L=[0,1,2,3,5,7,10,15,20,30,45,63,9999];n=247160
A=np.empty((40,13,n),'i2')
for p in range(2): A[p::2]=np.fromfile(f'wa_{p}','<i2').reshape(-1,13,n)
B=np.where(A<0,9999,A);print('quicker with a tighter limit (must be 0):',(B[:,:-1]<B[:,1:]).sum())
has=np.flatnonzero(np.diff(ao)>0);a0=ao[has];T=np.empty((40,13,len(has)),'f4')
for i in range(40):
    for k in range(13): v=A[i,k].astype('f4');v[v<0]=np.inf;T[i,k]=np.minimum.reduceat((v[ast]+asc/60)[:ao[-1]],a0)
w=pop[has]/pop[has].sum();print('longest wait: residents reached within 3, 6, 12 h (mean of 40 places), worst and best place 12 h; minutes slower than without a limit, middle resident')
for k,l in enumerate(L):
    r=[[(w*(T[i,k]<=h)).sum() for i in range(40)] for h in(180,360,719)];d=[]
    for i in range(40): z=np.isfinite(T[i,k])&(T[i,12]<=360);d.append(np.average(T[i,k][z]-T[i,12][z],weights=w[z]+1e-12) if z.any() else np.nan)
    print(l,*(np.mean(q).round(3) for q in r),'|',np.min(r[2]).round(2),np.max(r[2]).round(2),'|',np.nanmean(d).round(1))
np.savez('wait.npz',T=T,has=has)
print('trips up to 6 h without a limit: share of residents (mean of the places) whose trip gets longer by more than 0 / 15 / 60 min or drops out')
for l in(5,10,15,20):
    k=L.index(l);r=[]
    for i in range(40):
        z=T[i,12]<=360;d=T[i,k][z]-T[i,12][z];q=w[z]/w[z].sum();r.append([(q*(d>h)).sum() for h in(.5,15,60)])
    print(l,np.nanmean(r,0).round(3))
