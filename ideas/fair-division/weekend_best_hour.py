# Would the good hours lead to another meeting place than the average? python3 weekend_best_hour.py <folder of weekend_places.py> <prefix of weekend.c>
from weekend_read import *
r=np.random.default_rng(4)
def kmw(a,b): return np.hypot((W[a,0]-W[b,0])*111.2,(W[a,1]-W[b,1])*70)
for size,far in ((3,700),(3,1200),(5,1200)):
    rows=[]
    for g in groups(size,far,300,r):
        a=mean[g].mean(0); b=best[g].mean(0); a=np.where(a<1400,a,1e9); b=np.where(b<1400,b,1e9); i,j=a.argmin(),b.argmin()
        rows.append((a[i],b[i],b[j],a[j],kmw(i,j),np.corrcoef(a[a<900].argsort().argsort(),b[a<900].argsort().argsort())[0,1]))
    x=np.array(rows); q=np.median(x,0); print(size,far,f'best average {q[0]/60:.1f} h (there with good hours {q[1]/60:.1f}); best by good hours {q[2]/60:.1f} h (average there {q[3]/60:.1f}); over 15 min lost {100*np.mean(x[:,1]-x[:,2]>15):.0f}%, over 30: {100*np.mean(x[:,1]-x[:,2]>30):.0f}%; distance {q[4]:.0f} km; rank {q[5]:.3f}')
for a,b in (('Berlin','Paris'),('Hamburg','Copenhagen'),('Cologne','London'),('Amsterdam','Prague'),('Munich','Ljubljana'),('Frankfurt','Lyon'),('Berlin','Stockholm')):
    i,j=names.index(a),names.index(b); u=usual[i,j]; h=int(u[6:20].argmin()+6); print(a,b,f'average {mean[i,j]/60:.1f} h, best hour {h}: {u[h]/60:.1f} h; by hour 6..19:',' '.join(f'{v/60:.1f}' for v in u[6:20]))
