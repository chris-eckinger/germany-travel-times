"""Two homes, one trial trip to each: does it tell which one is nearer in time? Reads late.bin (20 goals to 20,000 homes, leaving 8:00 to 20:00 every 5 minutes, waiting included). 'in time' = one looks up the connection and leaves for it, within the same hour."""
import numpy as np
B=np.fromfile('late.bin','<i2').reshape(20,20000,265)[:,:,:144].astype('f4'); ok=(B>0).all(2)&(B<600).all(2); m=B.mean(2); r=np.random.default_rng(6); C=B.reshape(20,20000,12,12).min(3)     # quickest departure in each hour
print('spread over the day, one minute at random: half within %.0f, ninetieth %.0f min; quickest of the hour against the average: middle %.0f min less'%(*[np.percentile(np.abs(B-m[:,:,None])[ok&(m>=20)&(m<120)],p) for p in (50,90)],np.median((m[:,:,None]-C)[ok&(m>=20)&(m<120)])))
e=ok&(m>=20)&(m<120); P=[np.flatnonzero(q) for q in e]; g=np.repeat([k for k in range(20) if len(P[k])>50],20000); a,b=[np.concatenate([r.choice(P[k],20000) for k in dict.fromkeys(g)]) for _ in 'ab']; print(len(set(g)),'goals'); D=m[g,a]-m[g,b]; n=len(g); h=r.integers(144,size=(n,4)); u=r.integers(12,size=(n,4)); I=np.arange(n)
for lo,hi in ((3,5),(5,10),(10,15),(15,20),(20,30)):
    k=(abs(D)>=lo)&(abs(D)<hi); s=np.sign(D[k]); f=lambda X,q,j:(np.stack([X[g[k],a[k],q[k,i]]-X[g[k],b[k],q[k,(i+2)%4]] for i in range(j)]).mean(0)*s<=0).mean()*100
    same=((B[g[k],a[k],h[k,0]]-B[g[k],b[k],h[k,0]])*s<=0).mean()*100
    print(f'{lo}-{hi} min apart on the map ({k.sum()}): wrong home after one trip each, any minute {f(B,h,1):.0f}% (same minute {same:.0f}%), leaving in time {f(C,u,1):.0f}%, two trips each {f(C,u,2):.0f}%')
