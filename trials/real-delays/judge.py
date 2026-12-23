# Reads what compare.mjs wrote: python3 judge.py <out prefix> (timetable: weekday; days as driven: c11, c13, c16; one kind late alone: k0 to k3)
import json,sys,numpy as np
j=json.load(open(sys.argv[1]+'.json'));w=np.array(j['where']);L=lambda n:np.fromfile(f'{sys.argv[1]}.{n}.f32','<f4').reshape(300,600).astype(float)
P=L('weekday');C=np.stack([L(f'c{k}') for k in (11,13,16)]);M=C.mean(0);g=P<900;m=lambda X:X.mean(1)
p,c=m(P),m(M);gap=p[0::2]-p[1::2];real=c[0::2]-c[1::2];f=gap*real<0
print('places: surplus min 10/50/90/max',np.round(np.percentile(c-p,[10,50,90,100]),1),'ratio',np.round(np.percentile(c/p,[10,50,90,100]),3))
for lo,hi in((0,5),(5,10),(10,20),(20,40),(40,1e9)):
    q=(abs(gap)>=lo)&(abs(gap)<hi);print('planned gap',lo,hi,'pairs',q.sum(),'winner changes',(f&q).sum())
print('all',f.sum(),'of',len(f),'; changed with >=5 min both ways',(f&(abs(gap)>=5)&(abs(real)>=5)).sum(),np.round(np.c_[gap,real][f],1).tolist())

x=(P[::2]-P[1::2]);y=(M[::2]-M[1::2]);ok=g[::2]&g[1::2];z=(x*y<0)&ok;print('single trips: flipped %',round(100*z.sum()/ok.sum(),2),'gap>=10:',round(100*(z&(abs(x)>=10)).sum()/(ok&(abs(x)>=10)).sum(),2))
e=(M-P)[g];print('single trips added 10/50/90',np.round(np.percentile(e,[10,50,90]),1),'ratio',np.round(np.percentile((M/P)[g],[10,50,90]),3))
print('one kind late alone, mean added min',{n:round((L(f'k{k}')-P)[g].mean(),1) for k,n in enumerate(('bus+tram','S+U','regional','long'))},'all together (same day)',round((C[0]-P)[g].mean(),1))
rk=lambda v:np.argsort(np.argsort(v)).astype(float);print('order of the 300 places',round(np.corrcoef(rk(p),rk(c))[0,1],4),'surplus vs planned mean corr',round(np.corrcoef(p,(c-p))[0,1],2))
la,lo=w.T;r=c/p;print('by region of the place',{n:(int(q.sum()),round(float(np.median(r[q])),3)) for n,q in dict(NW=(la>50.7)&(la<=53)&(lo<9),N=la>53,E=(la>50.6)&(la<=53)&(lo>11.5),SW=(la<50)&(lo<10),BY=(la<50)&(lo>=10)).items()})
