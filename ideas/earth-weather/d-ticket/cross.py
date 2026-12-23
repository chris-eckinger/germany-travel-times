import sys,numpy as np
S=sys.argv[1];sys.path.insert(0,S+'/season');from lib import get
la=get('tiles.bin','latitude_e7','<i4')/1e7;lo=get('tiles.bin','longitude_e7','<i4')/1e7;w=np.fromfile(S+'/eof/pop.bin','<f4').astype(float);B=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]
def one(a,b,p,nm=''):
    a=np.fromfile(a,'<f4');b=np.fromfile(b,'<f4');assert (b>=a-.2).all();d=np.hypot((la-la[p])*110.57,(lo-lo[p])*111.32*np.cos(np.radians((la+la[p])/2)));k=(w>0)&(a<1440)&(b<1440);g=b-a;E=np.r_[np.arange(0,300,20),np.arange(300,701,50)];med=[];sh=[]
    for x,y in zip(E,E[1:]):
        z=k&(d>=x)&(d<y);ww=w[z]
        if ww.sum()<2e4: med.append(np.nan);sh.append(np.nan);continue
        o=np.argsort(g[z]);med.append(g[z][o][np.searchsorted(np.cumsum(ww[o]),.5*ww.sum())]);sh.append(ww[g[z]>=10].sum()/ww.sum())
    med,sh=np.array(med),np.array(sh);f=lambda t:next((E[i] for i in range(len(med)) if np.nanmin(np.r_[med[i:],9e9])>=t and med[i]>=t),999)
    W=w*k;q=[(W*(g<x)).sum()/W.sum() for x in(1,10,30,60)];col=(W*(np.digitize(a,B)!=np.digitize(b,B))).sum()/W.sum();lost=(w*(a<1440)*(b>=1440)).sum()/w.sum();reach=[(w*(m<=t)).sum()/1e6 for t in(120,180,240) for m in(a,b)];return E,med,sh,f(10),f(30),f(60),q,col,lost,reach
R=[int(l.split()[0]) for l in open('rand.txt')];Q=[one(f'La/{j}',f'Lb/{j}',p) for j,p in enumerate(R)];E=Q[0][0];M=np.array([q[1] for q in Q]);H=np.array([q[2] for q in Q])
print('km from, extra minutes with D-Ticket (middle resident; 10/50/90% of places), share of residents >=10 min');[print(int(E[i]),np.nanquantile(M[:,i],[.1,.5,.9]).round(),np.nanmean(H[:,i]).round(2)) for i in range(M.shape[1])]
for i,t in((3,10),(4,30),(5,60)): print('from what km on at least',t,'min slower: 10/25/50/75/90% of places',np.quantile([q[i] for q in Q],[.1,.25,.5,.75,.9]))
print('residents of the whole country <1,<10,<30,<60 min extra',np.mean([q[6] for q in Q],0).round(2),'other colour',np.mean([q[7] for q in Q]).round(2),'not within a day',np.mean([q[8] for q in Q]).round(4));print('reach million 2h all/dt,3h,4h',np.mean([q[9] for q in Q],0).round(1))
for j,(p,n) in enumerate(zip([int(l.split()[0]) for l in open('city.txt')],open('names').read().split())): q=one(f'LCa/{j}',f'LCb/{j}',p);print(n,'from km for 10/30/60:',q[3:6],'residents <10,<30 extra',np.round(q[6],2),'reach',np.round(q[9],1))
