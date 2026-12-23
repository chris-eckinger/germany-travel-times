"""Is the former inner German border still in the timetable? Pairs of homes 10 to 50 km apart: minutes on the same side, across a state border, across the former border. Reads border.npz, felt/hb14.bin."""
import numpy as np
z=np.load('border.npz'); S,E,B,x,y,a=[z[k] for k in ('S','E','B','x','y','a')]; names=list(z['names']); A=np.fromfile('felt/hb14.bin','<f4').reshape(-1,20000,6); print(A.shape)
n=np.zeros(20000)
for i in range(0,20000,500): n[i:i+500]=((x[i:i+500,None]-x)**2+(y[i:i+500,None]-y)**2<100).sum(1)       # homes drawn within 10 km: how lively the surroundings are
R=[]
for k,g in enumerate(a):
    d=np.hypot(x-x[g],y-y[g]); m=np.flatnonzero((d>=10)&(d<50)&(S>=0)&(A[k,:,0]<1e5)&~B)
    if B[g] or S[g]<0: continue
    R.append(np.c_[np.full(len(m),k),m,d[m],A[k,m,0],S[m]!=S[g],E[m]!=E[g],np.log(n[m]),np.full(len(m),np.log(n[g])),A[k,m,5]])
R=np.concatenate(R); k,m,d,t,so,fo,l1,l2,c=R.T; so,fo=so>0,fo>0; so&=~fo; same=~so&~fo; print('pairs',len(R),'same state',same.sum(),'other state',so.sum(),'former border',fo.sum())
for lo,hi in ((10,20),(20,30),(30,40),(40,50)):
    q=(d>=lo)&(d<hi); print(lo,hi,[(int(np.median(t[q&w])),round(float(np.median(c[q&w])),1),int((q&w).sum())) for w in (same,so,fo)])
# same distance, same surroundings: matched on distance (2 km) and on liveliness at both ends
def match(w,label,r=np.random.default_rng(6)):
    key=(d//4).astype(int)*10000+np.digitize(np.minimum(l1,l2),np.log([5,10,15,20,30,45,70,120]))*100+np.digitize(np.maximum(l1,l2),np.log([5,10,15,20,30,45,70,120])); b={}
    for u in np.unique(key[w]):
        q=(key==u)&same
        if q.sum()>=15: b[u]=np.median(t[q])
    i=np.flatnonzero(w); i=i[[key[j] in b for j in i]]; e=t[i]-np.array([b[key[j]] for j in i]); g=np.unique(k[i]); G=np.array([np.median(e[k[i]==u]) for u in g]); bs=[np.median(r.choice(G,len(G))) for _ in range(500)]
    print(label,'pairs',len(i),'of',w.sum(),'| extra minutes: median %.0f mean %.0f'%(np.median(e),e.mean()),'| per goal median %.0f (%.0f to %.0f), goals'%(np.median(G),*np.percentile(bs,[2.5,97.5])),len(g)); return i,e
match(same&(np.arange(len(t))%7==0),'same state (check)'); i1,e1=match(so,'other state'); i2,e2=match(fo,'former border')
oo=E[a[k.astype(int)]]; match(same&oo,'same state, east'); match(same&~oo,'same state, west'); match(so&oo&E[m.astype(int)],'other state inside east'); match(so&~oo,'other state inside west')
pair={}
for j,e in zip(np.r_[i1,i2],np.r_[e1,e2]): pair.setdefault(tuple(sorted((names[S[a[int(k[j])]]],names[S[int(m[j])]]))),[]).append(e)
for p,v in sorted(pair.items(),key=lambda q:-np.median(q[1])): 
    if len(v)>150: print('  ',p,len(v),'%.0f'%np.median(v))
