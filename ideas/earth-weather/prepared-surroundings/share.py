# fewer prepared starts per area: small cells whose surroundings look alike share one (chosen among the 49 by how many residents get the right colour)
import json,zlib,numpy as np,sys,warnings
warnings.filterwarnings('ignore')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v))
km=lambda a,b,c,d:np.hypot((a-c)*110.57,(b-d)*111.32*np.cos(np.radians(a)))
rough=lambda x:np.where(x<60,np.maximum(np.round(x/5),1)*5,60*np.exp(.08*np.round(np.log(np.maximum(x,60)/60)/.08)))
Ks=(49,30,20,14,10,7,4);tot={k:[] for k in Ks};size={k:[] for k in Ks}
for f in ('Frankfurt','Prague','Leeds','Toulouse','Goteborg','Tartu'):
    D=json.load(open(f+'.json'));rd=D['round'];la,lo=[np.array([q[i] for q in rd]) for i in(2,3)]
    F=np.array(D['from'],float);F[F==65535]=np.nan;TO=np.array(D['to'],float);TO[TO==65535]=np.nan
    at={q[0]:i for i,q in enumerate(D['area'])};P=D['prepared'];n=len(P);small=[q[1] for q in P];tiles=[q[1] for q in D['area']]
    res=np.array([sum(q[4] for q in D['area'] if q[1]==s)+20 for s in small],float)
    ctl=TO[:,[at[q[0]] for q in P]]                                   # controls: known for every tile
    near=np.array([km(P[i][2],P[i][3],la,lo)<50 for i in range(n)])
    C=np.zeros((n,n))                                                 # C[i,j]: share right when the small area i uses start j
    for i in range(n):
        walk=km(P[i][2],P[i][3],la,lo)*1.33/4.8*60
        for j in range(n):
            c=np.nanmedian(ctl[:,i]-ctl[:,j]);c=0 if c!=c else 2*np.round(c/2);k=near[i]&np.isfinite(F[i])&np.isfinite(F[j])
            C[i,j]=(step(np.maximum(np.minimum(rough(F[j][k])+c,walk[k]),1))==step(F[i][k])).sum()/max(1,(near[i]&np.isfinite(F[i])).sum())
    if len(sys.argv)>1:                                                # chosen from the controls alone: alike is, whose minutes to them differ by the same amount
        X=ctl.T.copy();X=np.where(np.isfinite(X),X,np.nan);C=np.zeros((n,n))
        for i in range(n):
            for j in range(n):
                e=X[i]-X[j];e=np.abs(e-np.nanmedian(e));C[i,j]=1/(1+(np.nanmean(e) if np.isfinite(e).any() else 99)/10)
    chosen=[];sets={}
    while len(chosen)<n:
        best=np.max(C[:,chosen],axis=1) if chosen else np.zeros(n);j=max((j for j in range(n) if j not in chosen),key=lambda j:(res*np.maximum(best,C[:,j])).sum());chosen.append(j);sets[len(chosen)]=list(chosen)
    line=[]
    for K in Ks:
        S=sets[min(K,n)];use=[S[int(np.argmax(C[i,S]))] for i in range(n)] if K<n else list(range(n));out=[]
        for ti,q in enumerate(D['tests']):
            t=F[n+ti];j=use[small.index(q[1])];d=km(q[2],q[3],la,lo);c=np.nanmedian(TO[:,at[q[0]]]-TO[:,at[P[j][0]]]);c=0 if c!=c else np.clip(2*np.round(c/2),-256,254)
            k=(d<50)&np.isfinite(t)&np.isfinite(F[j]);v=np.maximum(np.minimum(rough(F[j][k])+c,d[k]*1.33/4.8*60),1);out.append(((step(v)==step(t[k])).mean(),(np.abs(step(v)-step(t[k]))<=1).mean()))
        G=np.where(np.isfinite(F[S]),np.where(F[S]<60,np.maximum(np.round(F[S]/5),1),12+np.round(np.log(np.maximum(F[S],60)/60)/.08)),254)[:,near.any(0)];d=G.copy();p=np.array([[P[s][2],P[s][3]] for s in S])
        for g in range(1,len(S)): d[g]=G[g]-G[np.argmin(np.hypot(*(p[:g]-p[g]).T))]
        d=np.diff(d,axis=1,prepend=0);num=[]
        for q in D['area']: j=use[small.index(q[1])];c=np.nanmedian(TO[:,at[q[0]]]-TO[:,at[P[j][0]]]);num.append(np.clip(np.round((0 if c!=c else c)/2)+128,0,255))
        order=np.argsort([((int(q[0][:-8],16)&15)<<14|int(q[0][-8:],16)>>18) for q in D['area']]);z=len(zlib.compress((d.astype(int)%256).astype(np.uint8).tobytes(),9));y=len(zlib.compress(np.array(num)[order].astype(np.uint8).tobytes(),9))
        tot[K]+=out;size[K].append((z,y,len(num)));line.append(f"{K}: {np.mean([o[0] for o in out]):.2f} {(z+y+400)/1000:.0f}K")
    print(f"{f:10s}",'  '.join(line),flush=True)
for K in Ks:
    A=np.array(tot[K]);z=np.array(size[K]);print(K,'starts: right',A[:,0].mean().round(3),'worst tenth',np.quantile(A[:,0],.1).round(2),'one off',A[:,1].mean().round(4),'| file',int((z[:,0]+z[:,1]).mean()+400),'| numbers per tile',(z[:,1].sum()/z[:,2].sum()).round(2),'| all countries about',round((z[:,0].mean()+400)*2921/1e6+z[:,1].sum()/z[:,2].sum()*11980711/1e6),'MB')
