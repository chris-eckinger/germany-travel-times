"""look.py <output files ...> [--tiles <folder with tiles.bin>]: the numbers of ideas/genetics-search.md, "There and back"."""
import sys,struct,numpy as np
P=[];H=[];V=[]
for f in sys.argv[1:]:
    b=open(f,'rb').read();n=4*1201+2*3*2*1200*24
    for k in range(len(b)//n):
        t=np.frombuffer(b,'<i4',1201,k*n);P.append(t[0]);H.append(t[1:]);V.append(np.frombuffer(b,'<u2',3*2*1200*24,k*n+4804).reshape(3,2,1200,24))
V=np.array(V,float);print(len(P),'places');BORDERS=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]);RANGES=np.array([30,60,120,360])
S=[('Mon-Thu 6-22',0,6,22),('Mon-Thu 6-9',0,6,9),('Mon-Thu 9-15',0,9,15),('Mon-Thu 15-19',0,15,19),('Mon-Thu 19-24',0,19,24),('Mon-Thu 0-24',0,0,24),('Saturday 8-19',1,8,19),('Saturday 19-24',1,19,24),('Sunday 8-19',2,8,19),('Sunday 19-24',2,19,24)]
for n,k,a,b in S:
    m=V[:,k,:,:,a:b].mean(-1);to,fr=m[:,0],m[:,1];d=to-fr;mean=(to+fr)/2;ab=np.abs(d);place=np.median(d,1)
    print(f'{n:15s} mean {np.median(mean):4.0f} | difference: middle {np.median(ab):4.1f}, 1 in 10 over {np.quantile(ab,.9):5.1f}, to minus from: middle {np.median(d):+5.1f} | other of the 5 ranges {np.mean(np.searchsorted(RANGES,to)!=np.searchsorted(RANGES,fr)):.0%}, other colour {np.mean(np.searchsorted(BORDERS,to)!=np.searchsorted(BORDERS,fr)):.0%} | per place: 1 in 10 under {np.quantile(place,.1):+.1f}, over {np.quantile(place,.9):+.1f} | place explains {np.var(d.mean(1))/np.var(d):.0%}')
# going in the morning and coming home later, against the same direction twice
go=V[:,0,0,:,6:9].mean(-1)+V[:,0,1,:,15:19].mean(-1);one=2*V[:,0,0,:,6:22].mean(-1);x=go-one;print('commute (there 6-9, back 15-19) minus twice "to, 6-22": middle %+.1f, 1 in 10 under %+.1f, over %+.1f'%(np.median(x),*np.quantile(x,[.1,.9])))
r=np.array([np.corrcoef(np.argsort(np.argsort(V[p,0,0,:,6:22].mean(-1))),np.argsort(np.argsort(V[p,0,1,:,6:22].mean(-1))))[0,1] for p in range(len(P))]);print('order of the homes, to against from: agreement middle %.3f, lowest %.3f'%(np.median(r),r.min()))
j=V[:,0,0,:,6:22].mean(-1).argmin(1);f=V[:,0,1,:,6:22].mean(-1)
e=V[:,0,0,:,19:24].mean(-1);g=V[:,0,1,:,19:24].mean(-1);print('evening: hour by hour, to and from (middle):',np.median(V[:,0],(0,2)).round(0).astype(int).tolist())
