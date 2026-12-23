# hours together: exact (dayedge.c) against what the page can work out from its 24 hourly values.  E = folder of dayedge.c, D as before
from lib import *
E_=os.environ['E']; q=np.fromfile(E_+'/q.i32',np.int32); n=len(q); NH=240
A=np.zeros((NH,n));L=np.zeros((NH,n));G=np.zeros((NH,n,24),np.float32);H=np.zeros((NH,n,24),np.float32)
for p in range(4):
    x=np.fromfile(f'{E_}/e_{p}.u16',np.uint16).reshape(-1,2,25*n)
    for k,s in enumerate(range(p,NH,4)): A[s]=x[k,0,:n];G[s]=x[k,0,n:].reshape(n,24);L[s]=x[k,1,:n];H[s]=x[k,1,n:].reshape(n,24)
def at(T,t):              # the usual arrival when leaving at minute t: straight line between the middles of the hours
    h=int((t-30)//60); f=(t-30)/60-h; return (1-f)*(60*h+30+T[...,h])+f*(60*h+90+T[...,h+1])
a1=at(G,480)
c=60*np.arange(24)+30+H; c=np.maximum.accumulate(c,-1); k=(c<=1320).sum(-1)      # hours whose middle still gets home
i=np.clip(k-1,0,22); lo_=np.take_along_axis(c,i[...,None],-1)[...,0]; hi=np.take_along_axis(c,(i+1)[...,None],-1)[...,0]
l1=np.where(k==0,0,60*i+30+60*np.clip((1320-lo_)/np.maximum(hi-lo_,1),0,1))
old_a=480+G[...,6:10].mean(-1); old_l=1320-H[...,16:20].mean(-1)
ok=(L-A)>0; pr=lambda n,e:print(f'{n:44s} middle {np.median(e):+.0f} min, middle size of error {np.median(np.abs(e)):.0f}, 90% within {np.percentile(np.abs(e),90):.0f}')
print('pairs home-place with any time left:',f'{100*ok.mean():.0f}%')
pr('arrival, hourly at 8 minus exact',(a1-A)[ok]); pr('last departure, hourly at 10 pm minus exact',(l1-L)[ok]); pr('stay, hourly minus exact',((l1-a1)-(L-A))[ok]); pr('stay, first version minus exact',((old_l-old_a)-(L-A))[ok])
rng=np.random.default_rng(7); avg=(G[...,6:10].sum(-1)/4*2+G[...,10:16].mean(-1)+2*G[...,16:20].mean(-1))/5
def fair(x): s=np.sort(x,0); m=len(x); return ((2*np.arange(1,m+1)-1)[:,None]*s).sum(0)/m**2
def group(m,near):
    if not near: return rng.choice(NH,m,False)
    while True:
        z=rng.integers(NH); d=np.where(km(sla[z],slo[z],sla[:NH],slo[:NH])<near)[0]
        if len(d)>=m: return rng.choice(d,m,False)
for m in (2,3,5):
  for near in (None,200,100):
    r=[]
    for _ in range(300):
        g=group(m,near); t=np.maximum(L[g].min(0)-A[g].max(0),0)/60; e=np.maximum(l1[g].min(0)-a1[g].max(0),0)/60; f=np.argmin(fair(avg[g])); v=np.argmin(avg[g].mean(0)); b=np.argmax(t)
        same=np.argmax(A[g][:,b])==np.argmin(L[g][:,b]); r.append((t[b],t[f],t[v],t[b]<4,e[f]-t[f],abs(e[f]-t[f])>.5,same,(t[f]<4)!=(e[f]<4)))
    r=np.array(r); print(f'{m} within {near}: best {np.median(r[:,0]):.1f} h, short and fair {np.median(r[:,1]):.1f}, average {np.median(r[:,2]):.1f} | no place 4 h {100*r[:,3].mean():.0f}% | at short and fair, hourly figure off: middle {np.median(r[:,4]):+.1f} h, over half an hour {100*r[:,5].mean():.0f}%, wrong side of 4 h {100*r[:,7].mean():.0f}% | same person limits both ends {100*r[:,6].mean():.0f}%')
