from lib import *
w=np.fromfile('residents.bin','<f4').astype(float);la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7;R=[l.split()[:2] for l in open('bike15.txt')];B=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]
A=[];same=0
for j,(p,n) in enumerate(R):
    p=int(p);m=np.fromfile(f'b/{j}','<f4');b=np.fromfile(f'k/{j}','<f4');d=np.hypot((la-la[p])*110.57,(lo-lo[p])*70);assert (b<=m+.01).all();far=(d>15)&(d<200)&(w>0)&(m<1440);g=(m-b)[far];ww=w[far];o=np.argsort(g);q=lambda z:g[o][np.searchsorted(np.cumsum(ww[o]),z*ww.sum())]
    reach=[w[m<=x].sum()/1e6 for x in(60,120)]+[w[b<=x].sum()/1e6 for x in(60,120)]
    bike=d*1.3/15*60+3;reach+= [w[np.minimum(b,bike)<=60].sum()/1e6]
    A.append([int(n),q(.5),np.average(np.digitize(m[far],B)!=np.digitize(b[far],B),weights=ww),np.average(g/m[far],weights=ww)]+reach)
A=np.array(A);print('60 places drawn by residents; trips of 15 to 200 km')
print('minutes saved (middle trip) by place, 10/25/50/75/90%',np.quantile(A[:,1],[.1,.25,.5,.75,.9]).round(1));print('places saving at least 5/10/20/30 min',[(A[:,1]>=x).mean().round(2) for x in(5,10,20,30)]);print('share of the trip saved',np.quantile(A[:,3],[.1,.5,.9]).round(3),'colour step changes, middle',np.median(A[:,2]).round(2))
print('residents within 60, 120 min (million), sum of places: usual',A[:,4:6].mean(0).round(2),'bike to station',A[:,6:8].mean(0).round(2),'and bike all the way, 60 min',A[:,8].mean().round(2));o=np.argsort(-A[:,1])
for j in o[:6]: print(round(la[int(R[j][0])],3),round(lo[int(R[j][0])],3),'stations',int(A[j,0]),'saves',A[j,1].round(1))
np.save('gain.npy',A)
