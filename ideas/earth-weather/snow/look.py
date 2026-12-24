# look.py WORK : NAME : after snow. Is the map still right when trips fail, and which times are unsure?
import sys,warnings,numpy as np
warnings.filterwarnings('ignore')
S=sys.argv[1];name=sys.argv[2];sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/';g=lambda n,t:lib.get('tiles.bin',n,t);ao=g('access_offsets','<i4');ast=g('access_stations','<i4');asc=g('access_seconds','<u2')
pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float);B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);n=247160;K=9
rng=np.random.default_rng(2);has=np.flatnonzero((np.diff(ao)>0)&(pop>0));tar=np.sort(rng.choice(has,60000,replace=False,p=pop[has]/pop[has].sum()))   # drawn by residents
ln=ao[tar+1]-ao[tar];AO=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(ao[tar],ln)+np.arange(ln.sum())-np.repeat(AO,ln);AS=ast[ix];AC=(asc[ix]/60).astype('f4')
T=np.empty((40,K,len(tar)),'f4')
for p in range(4):
    d=np.memmap(f'{name}_{p}','<f4','r').reshape(-1,n,K)
    for i in range(10):
        a=np.array(d[i])
        for k in range(K): v=np.where(a[:,k]>=0,a[:,k],np.inf);T[4*i+p,k]=np.minimum.reduceat(v[AS]+AC,AO)
print('a tile of the normal day quicker than with missing trips, must be 0:',[(np.nan_to_num(T[:,0]-T[:,k])>.1).sum() for k in(3,4,5,6)])
m=T[:,0];bands=[(0,60),(60,120),(120,240),(240,480),(0,1440)];c0=np.digitize(m,B)
print('residents: share in the same shade; minutes more, middle and one in ten; in % middle')
for k,l in ((3,'5%'),(4,'10%'),(5,'25%'),(6,'50%')):
    for a,b in bands:
        z=(m>=a)&(m<b)&np.isfinite(m);f=np.isfinite(T[:,k]);e=np.where(f,T[:,k]-m,9999)[z];s=(c0==np.digitize(T[:,k],B))[z]
        print(f'  {l} missing, {a}-{b}: same {s.mean():.3f}  more: middle {np.median(e):.0f}, one in ten {np.quantile(e,.9):.0f} min; {100*np.median(e/m[z]):.0f} %; two steps {(np.digitize(np.where(f,T[:,k],2000),B)-c0>1)[z].mean():.3f}; not always reached {1-f[z].mean():.3f}')
z=np.isfinite(T[:,7])&np.isfinite(T[:,8]);d=np.abs(T[:,7]-T[:,8])[z];print('two draws at 10% differ by: middle, one in ten',np.quantile(d,[.5,.9]).round(1))
print('spread over the day: slowest-of-ten minus quickest-of-ten departure, for the same average');sp=T[:,2]-T[:,1]
for a,b in ((25,30),(55,60),(85,90),(170,180),(290,300)):
    z=(m>=a)&(m<b)&np.isfinite(sp);q=np.quantile(sp[z],[.1,.5,.9]);print(f'  average {a}-{b}: ',q.round(0),'extra at 10% missing',np.quantile((T[:,4]-m)[z],[.1,.5,.9]).round(0),'correlation of the two',np.corrcoef(np.argsort(np.argsort(sp[z])),np.argsort(np.argsort((T[:,4]-m)[z])))[0,1].round(2))
# does the order of tiles hold? best tenth of the residents under 3 h
for k,l in ((4,'10%'),(5,'25%'),(6,'50%')):
    r=[]
    for i in range(40):
        z=np.isfinite(m[i])&(m[i]<240)
        if z.sum()<2000: continue
        x=m[i][z];y=np.where(np.isfinite(T[i,k][z]),T[i,k][z],1e4);t=max(1,int(len(x)*.1));r.append((np.isin(np.argsort(y)[:t],np.argsort(x)[:t]).mean(),np.corrcoef(np.argsort(np.argsort(x)),np.argsort(np.argsort(y)))[0,1]))
    print(f'{l} missing: best tenth still in the best tenth, order kept',np.mean(r,0).round(3))
