# relative.py: is a limit in per cent of the trip as reliable as one of 10 minutes? Test places against the 30 freely placed starts and the 49 of the cells
import json,numpy as np,warnings;warnings.filterwarnings('ignore')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v));km=lambda a,b,c,d:np.hypot((a-c)*110.57,(b-d)*111.32*np.cos(np.radians(a)))
free=json.load(open('free.txt'));rows=[]
for x,f in enumerate(free):
    D=json.load(open(f+'.json'));rd=D['round'];la,lo=[np.array([q[i] for q in rd]) for i in(2,3)];F=np.array(D['from'],float);F[F==65535]=np.nan;G=np.array(json.load(open(f+'.free')),float);G[G==65535]=np.nan;TO=np.array(D['to'],float)[:12];TO[TO==65535]=np.nan;at={q[0]:i for i,q in enumerate(D['area'])};n=len(D['prepared'])
    S=list(free[f])+[at[q[0]] for q in D['prepared']];H=np.vstack([G,F[:n]])
    for ti,q in enumerate(D['tests']):
        a=at[q[0]];E=TO[:,[a]]-TO[:,S];c=np.nanmedian(E,axis=0);s=np.nanmean(np.abs(E-c),axis=0);long=np.nanmedian(TO[:,a]);t=F[n+ti];d=km(q[2],q[3],la,lo);k=(d<50)&np.isfinite(t)
        for j in range(len(S)):
            if S[j]==a or not s[j]==s[j]: continue
            v=np.maximum(np.minimum(H[j]+c[j],d*1.33/4.8*60),1);v=np.where(np.isfinite(v),v,1e4)[k];rows.append((x,ti,s[j],s[j]/long,(step(v)==step(t[k])).mean(),(np.abs(step(v)-step(t[k]))<=1).mean(),long))
R=np.array(rows);print(len(R),'pairs; usual trip to the controls by area',[round(np.median(R[R[:,0]==x,6])) for x in range(6)])
print('order correlation with right: minutes',np.corrcoef(R[:,2].argsort().argsort(),R[:,4].argsort().argsort())[0,1].round(3),'share of trip',np.corrcoef(R[:,3].argsort().argsort(),R[:,4].argsort().argsort())[0,1].round(3))
def show(name,k): print(f'{name:34s} pairs {k.mean():.2f} right {R[k,4].mean():.3f} worst hundredth {np.quantile(R[k,4],.01):.2f} one off {R[k,5].mean():.4f}')
show('up to 10 min',R[:,2]<=10)
for p in (.05,.06,.08,.1): show(f'up to {p:.0%} of the trip',R[:,3]<=p);show(f'up to max(10 min, {p:.0%})',R[:,2]<=np.maximum(10,p*R[:,6]));k=(R[:,2]>10)&(R[:,3]<=p);show('   of them only by the per cent',k) if k.any() else None
