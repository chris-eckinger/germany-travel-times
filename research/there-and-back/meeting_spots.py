import json,sys,numpy as np
D=sys.argv[1];H=json.load(open(D+'/to/spots.json'));f=lambda d,n,t:np.fromfile(f'{D}/{d}/{n}.bin',t)
A={d:np.stack([f(d,f's{i}','<u2') for i in range(60)]).astype(np.float32)/10 for d in('to','from')};K=np.array([h[0] for h in H]);X=np.array([[h[2]*70,h[1]*110.6] for h in H]);rng=np.random.default_rng(3)
def groups(ok,n=300,size=3,far=300):
    out=[]
    while len(out)<n:
        a=rng.choice(np.flatnonzero(ok));near=[i for i in range(60) if ok[i] and i!=a and np.hypot(*(X[i]-X[a]))<far]
        if len(near)>=size-1: out.append([a,*rng.choice(near,size-1,replace=False)])
    return out
for name,ok in {'any homes':K!='','cities only':K=='city','country only':K=='country'}.items():
    reg=[];chg=[];ex=[]
    for g in groups(ok):
        F=A['from'][g].mean(0);T=A['to'][g].mean(0);b=F.argmin();r=(F+T);s=r.argmin();reg.append(r[b]-r[s]);chg.append(T[b]-F[b]);ex.append((A['to'][g][:,b]-A['from'][g][:,b]).max())
    q=lambda v:f'{np.median(v):5.0f}{np.quantile(v,.9):5.0f}{np.max(v):5.0f}'
    print(f'{name:13} best spot by "from": minutes lost there and back per person {q(reg)} | way back longer on average {q(chg)} | for one person at least {q(ex)} (median, nine tenths, most); one person back 30+ min longer in {100*np.mean(np.array(ex)>=30):.0f}% of groups, 60+ in {100*np.mean(np.array(ex)>=60):.0f}%')
# whose way home is longer: single places, spots 25-100 km away
la,lo,pop=f('to','lat','<i4')/1e7,f('to','lon','<i4')/1e7,f('to','pop','<u4')
for i in range(60):
    d=np.hypot((la-H[i][1])*110.57,(lo-H[i][2])*111.32*np.cos(np.radians(H[i][1])));m=(d<100)&(d>25)&(A['to'][i]<6000)&(A['from'][i]<6000);v=np.repeat(1,1);x=(A['to'][i]-A['from'][i])[m];w=np.median(np.repeat(x,np.minimum(pop[m]//20+1,50)))
    if abs(w)>=15: print(K[i],[round(z,3) for z in H[i][1:3]],'back minus out',round(float(w)))
