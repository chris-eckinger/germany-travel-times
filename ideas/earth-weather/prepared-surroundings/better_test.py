# better_test.py: the freely placed starts with their real searches, on the test places
import json,numpy as np,warnings;warnings.filterwarnings('ignore')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v));km=lambda a,b,c,d:np.hypot((a-c)*110.57,(b-d)*111.32*np.cos(np.radians(a)))
free=json.load(open('free.txt'));R={}
for f in free:
    D=json.load(open(f+'.json'));rd=D['round'];la,lo=[np.array([q[i] for q in rd]) for i in(2,3)];F=np.array(D['from'],float);F[F==65535]=np.nan;G=np.array(json.load(open(f+'.free')),float);G[G==65535]=np.nan;TO=np.array(D['to'],float)[:12];TO[TO==65535]=np.nan;at={q[0]:i for i,q in enumerate(D['area'])};n=len(D['prepared']);line=[]
    for K in (7,10,14,20,30):
        r=[]
        for ti,q in enumerate(D['tests']):
            a=at[q[0]];E=TO[:,[a]]-TO[:,free[f][:K]];c=np.nanmedian(E,axis=0);s=np.nanmean(np.abs(E-c),axis=0);s=np.where(np.isfinite(s),s,99);j=int(np.argmin(s));t=F[n+ti];d=km(q[2],q[3],la,lo);k=(d<50)&np.isfinite(t);v=np.maximum(np.minimum(G[j]+(c[j] if c[j]==c[j] else 0),d*1.33/4.8*60),1);v=np.where(np.isfinite(v),v,1e4)[k];r.append(((step(v)==step(t[k])).mean(),(np.abs(step(v)-step(t[k]))<=1).mean(),s[j],q[0]==D['area'][free[f][j]][0]))
        R.setdefault(K,[]).extend(r);line.append(f"{K}: {np.mean([x[0] for x in r]):.2f}")
    print(f"{f:10s}",' '.join(line))
for K,r in R.items():
    r=np.array(r,float);k=r[:,2]<=10;o=r[:,3]==0;print(K,'starts: right',r[:,0].mean().round(3),'worst tenth',np.quantile(r[:,0],.1).round(2),'worst',r[:,0].min().round(2),'one off',r[:,1].mean().round(4),'| shown up to 10:',k.mean().round(2),'right',r[k,0].mean().round(3),'worst',r[k,0].min().round(2),'| without places that are a start themselves',int((~o).sum()),r[o,0].mean().round(3))
