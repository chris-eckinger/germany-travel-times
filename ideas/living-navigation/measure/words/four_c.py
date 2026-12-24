"""Four visitor questions, third round. prep: work and nature stops as goals for felt.c; look: nature. words: the others, from f.bin (80 stations, 20,000 homes drawn by residents) and T.npy."""
import numpy as np, sys
HX=np.fromfile('hx.bin','<f4').reshape(-1,2); XY=np.fromfile('xy.bin','<f4').reshape(-1,2)
P=[('Munich','Schliersee',11.558,48.140,11.860,47.736),('Munich','Garmisch-Partenkirchen',11.558,48.140,11.097,47.491),('Freiburg','Titisee',7.841,47.997,8.146,47.905),('Dresden','Bad Schandau',13.732,51.040,14.139,50.919),('Hanover','Goslar (Harz)',9.741,52.377,10.422,51.911),('Cologne','Heimbach (Eifel)',6.959,50.943,6.475,50.632),('Frankfurt','Oberursel Hohemark (Taunus)',8.663,50.107,8.537,50.221),('Berlin','Strausberg Nord',13.369,52.525,13.909,52.590),('Dortmund','Winterberg',7.459,51.518,8.532,51.199),('Stuttgart','Bad Urach',9.182,48.784,9.394,48.494),('Leipzig','Bad Schandau',12.382,51.345,14.139,50.919),('Hamburg','Lüneburg',10.006,53.553,10.420,53.250)]
if sys.argv[1]=='prep':
    G=[]
    for a in P:
        for i in (2,4): d=np.hypot(XY[:,0]-a[i]*70.056,XY[:,1]-a[i+1]*111.32); G.append(int(d.argmin())); print(a[i//2-1],'%.2f km'%d.min())
    np.array(G,'<i4').tofile('nature-goals.bin')
elif sys.argv[1]=='look':
    A=np.fromfile('nature.bin','<f4').reshape(-1,20000,6)[:,:,0]
    for i,a in enumerate(P):
        w,n=A[2*i],A[2*i+1]; at=lambda lon,lat:np.hypot(HX[:,0]-lon*70.056,HX[:,1]-lat*111.32).argmin(); s=lambda x,y:4100*((w<=x)&(n<=y)).sum()   # one home stands for 4,100 residents
        o={u:(5*w+u*n).argmin() for u in (1,5)}; print('%s + %s: work to nature %.0f min | residents: work 45 & nature 45: %d, 45&60: %d, 60&45: %d, 60&60: %d; work 45 alone %d | best with weights 5:1 %.0f/%.0f, equal %.0f/%.0f'%(a[0],a[1],w[at(a[4],a[5])],s(45,45),s(45,60),s(60,45),s(60,60),s(45,1e9),w[o[1]],n[o[1]],w[o[5]],n[o[5]]))
else:
    t=np.fromfile('f.bin','<f4').reshape(-1,20000,6)[:,:,0]; C=np.fromfile('goals.bin','<i4'); g=XY[C[:len(t)]]; km=np.hypot(g[:,0][:,None]-HX[:,0],g[:,1][:,None]-HX[:,1])
    for m in (60,90,120):
        r=[]
        for h in range(20000):
            q=np.flatnonzero(abs(t[:,h]-m)<=7)
            if len(q)>=2: r.append((km[q,h].min(),km[q,h].max()))
        r=np.array(r); print('about',m,'min: homes with 2+ stations there',len(r),'nearest %.0f km, farthest %.0f km (middle); farthest at least twice as far: %.0f%%'%(*np.median(r,0),100*(r[:,1]>=2*r[:,0]).mean()))
    rng=np.random.default_rng(6); H=[]
    for k in (2,3,4,6):
        r=[]
        for _ in range(3000):
            h=rng.integers(20000,size=k); x=t[:,h]; i=x.mean(1).argmin()
            if x[i].max()>1e4: continue
            d=abs(x[i]-x[i].mean()); r.append((np.median(d),d.max(),(d>30).mean()))
        r=np.array(r); print('group of',k,': own time differs from the average by %.0f (middle), %.0f (the one farthest off); over 30 min for %.0f%% of the people'%(*np.median(r[:,:2],0),100*r[:,2].mean()))
    T=np.minimum(np.load('../T.npy',mmap_mode='r')[:,::3].astype('f4'),1e4); z=np.load('../../laser/all.npz'); w=z['s_population'][::3].astype(float); at=T.argmin(1); near=T[:,at]; B={}
    for a in range(80):
        for b in range(a):
            d=(near[a,b]+near[b,a])/2
            if d>150: continue
            for lim in (30,45,60):
                ok=(T[a]<=lim)&(T[b]<=lim); B.setdefault((int(d//15)*15,lim),[]).append(3*w[ok].sum())
    for d in sorted({k[0] for k in B}): print(d,'to',d+15,'min apart, pairs',len(B[d,45]),{lim:'homes for 1,000+ in %.0f%%, middle %d residents'%(100*(np.array(B[d,lim])>=1000).mean(),np.median(B[d,lim])) for lim in (30,45,60)})
