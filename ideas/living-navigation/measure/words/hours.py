"""1. How many more homes does a longer limit open up? 2. How far does each further hour take you? Germany, Mon-Thu, average by day with the wait. Reads all.npz (tiles, residents), T.npy (80 stations x tiles), cand.bin, stations. Residents stand for homes."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); L=np.flatnonzero((pop>=1)&(z['s_n']>0)); w=pop[L]
lo=z['s_longitude_e7'][L]/1e7; la=z['s_latitude_e7'][L]/1e7; T=np.load('T.npy',mmap_mode='r'); st=np.load('st.npz'); C=np.fromfile('cand.bin','<i4')[:80]
X,Y=st['X'][C]/1000,st['Y'][C]/1000; TT=np.stack([np.asarray(T[c])[L] for c in range(80)]).astype('f4'); ok=np.array([(t<1e8).mean()>.5 for t in TT]); print('goals',ok.sum())
x,y=lo*70.056,la*111.32; lim=np.arange(20,125,5)
c0=0; t=TT[c0]; i=t.argmin(); print('check: goal 0 at',X[c0],Y[c0],'quickest tile at',x[i],y[i])
def curve(t): return np.array([w[t<=l].sum() for l in lim])
G=np.flatnonzero(ok); one=np.array([curve(TT[g]) for g in G])
pr=[(a,b) for a in G for b in G if a<b and 15<np.hypot(X[a]-X[b],Y[a]-Y[b])<60]; two=np.array([curve(np.maximum(TT[a],TT[b])) for a,b in pr])
for name,A in (('one',one),('two, longer of both',two)):
    print(name,len(A))
    for l in (30,40,45,50,60,75,90,110):
        j=np.flatnonzero(lim==l)[0]; k=A[:,j]>=1000; r=A[k,j+2]/A[k,j]; print('  %d -> %d min: homes x %s   (n %d, residents within, middle %d)'%(l,l+10,np.round(np.percentile(r,[10,50,90]),2),k.sum(),np.median(A[:,j])))
print('distance of inhabited tiles, straight line; all tiles alike'); D=[]
for g in G:
    d=np.hypot(x-X[g]*1,y-Y[g]*1); t=TT[g]; row=[]
    for h in (30,60,120,180,240,300,360):
        k=np.abs(t-h)<=max(3,h*.04); row+=[np.median(d[k]) if k.sum()>30 else np.nan, np.percentile(d[k],90) if k.sum()>30 else np.nan]
    D.append(row)
D=np.array(D)
for j,h in enumerate((30,60,120,180,240,300,360)): print(h,'middle km: goals 10/50/90 %',np.round(np.nanpercentile(D[:,2*j],[10,50,90])),' farthest tenth',np.round(np.nanmedian(D[:,2*j+1])),'n',np.isfinite(D[:,2*j]).sum())
print('two workplaces, residents within reach: who gives way?')
R=[]
for a,b in pr:
    p,q=TT[a],TT[b]; f=lambda u,v:w[(p<=u)&(q<=v)].sum(); R.append((f(45,45),max(f(55,45),f(45,55)),min(f(55,45),f(45,55)),f(50,50),f(55,55),w[(p+q)/2<=45].sum(),w[(p+q)/2<=55].sum()))
R=np.array(R); k=R[:,0]>=1000; print(k.sum(),'of',len(R)); print('times as many: better one +10, other one +10, both +5, both +10',np.round(np.median(R[k,1:5]/R[k,:1],0),2),' share where one +10 beats both +5:',(R[k,1]>R[k,3]).mean())
k=R[:,5]>=1000; print('average of both 45 -> 55:',np.round(np.percentile(R[k,6]/R[k,5],[10,50,90]),2),k.sum(),' none at all within 45/45:',(R[:,0]<1000).sum(),'of these some within 55/55',(R[R[:,0]<1000,4]>=1000).sum())
print('rule: km + 60 minutes'); rng=np.random.default_rng(3); s=rng.choice(len(w),200000,p=w/w.sum())
d=np.concatenate([np.hypot(x[s]-X[g],y[s]-Y[g]) for g in G]); t=np.concatenate([TT[g][s] for g in G]); 
for a,b in ((0,10),(10,20),(20,30),(30,50),(50,100),(100,200),(200,300),(300,500),(500,800)):
    k=(d>=a)&(d<b)&(t<1e8); print('%d-%d km: true middle %d, true minus rule 10/50/90%% %s, within 15 min %.0f%%, within 30 %.0f%%'%(a,b,np.median(t[k]),np.round(np.percentile(t[k]-d[k]-60,[10,50,90])),100*(abs(t[k]-d[k]-60)<=15).mean(),100*(abs(t[k]-d[k]-60)<=30).mean()))
