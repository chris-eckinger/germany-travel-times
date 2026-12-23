# spread.py: does the disagreement of the control places tell which estimates are poor? With 14 starts per area and 12 controls, as built.
import json,numpy as np,warnings;warnings.filterwarnings('ignore')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v));km=lambda a,b,c,d:np.hypot((a-c)*110.57,(b-d)*111.32*np.cos(np.radians(a)))
rows=[];people=[];per={}
for f in ('Frankfurt','Prague','Leeds','Toulouse','Goteborg','Tartu'):
    D=json.load(open(f+'.json'));rd=D['round'];la,lo=[np.array([q[i] for q in rd]) for i in(2,3)];F=np.array(D['from'],float);F[F==65535]=np.nan;TO=np.array(D['to'],float)[:12];TO[TO==65535]=np.nan
    P=D['prepared'];n=len(P);at={q[0]:i for i,q in enumerate(D['area'])};small=[q[1] for q in P];res=np.array([sum(q[4] for q in D['area'] if q[1]==s)+20 for s in small],float);X=TO[:,[at[q[0]] for q in P]].T
    spread=lambda i,j:(lambda e:np.nanmean(np.abs(e-np.nanmedian(e))) if np.isfinite(e).any() else 99)(TO[:,i]-TO[:,j])
    A=np.array([[1/(1+(lambda e:np.nanmean(np.abs(e-np.nanmedian(e))) if np.isfinite(e).any() else 99)(X[i]-X[j])/10) for j in range(n)] for i in range(n)]);S=[]
    while len(S)<14: b=np.max(A[:,S],axis=1) if S else np.zeros(n);S.append(max((j for j in range(n) if j not in S),key=lambda j:(res*np.maximum(b,A[:,j])).sum()))
    use=[S[int(np.argmax(A[i,S]))] for i in range(n)]
    for ti,q in enumerate(D['tests']):
        j=use[small.index(q[1])];t=F[n+ti];d=km(q[2],q[3],la,lo);a,b=at[q[0]],at[P[j][0]];c=np.nanmedian(TO[:,a]-TO[:,b]);c=0 if c!=c else c;k=(d<50)&np.isfinite(t)&np.isfinite(F[j]);v=np.maximum(np.minimum(F[j][k]+c,d[k]*1.33/4.8*60),1);rows.append(((step(v)==step(t[k])).mean(),(np.abs(step(v)-step(t[k]))<=1).mean(),spread(a,b)))
    s=np.array([spread(at[q[0]],at[P[use[small.index(q[1])]][0]]) for q in D['area']]);w=np.array([q[4] for q in D['area']],float);people.append((s,w));per[f]=[round((w[s>T]).sum()/w.sum(),3) for T in (8,10,15,20)]
R=np.array(rows);print('spread against share right',np.corrcoef(R[:,0],R[:,2])[0,1].round(2),'order only',np.corrcoef(R[:,0].argsort().argsort(),R[:,2].argsort().argsort())[0,1].round(2))
for a,b in ((0,2),(2,4),(4,6),(6,10),(10,99)): k=(R[:,2]>=a)&(R[:,2]<b);print(f'spread {a}-{b} min: {k.sum()} places, right {R[k,0].mean():.2f}, worst {R[k,0].min() if k.any() else np.nan:.2f}')
for T in (6,8,10,15,20): k=R[:,2]<=T;print('kept up to',T,': places',k.mean().round(2),'right',R[k,0].mean().round(3),'worst',R[k,0].min().round(2),'worst tenth',np.quantile(R[k,0],.1).round(2))
print('residents above 8/10/15/20',per)
