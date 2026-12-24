import json,sys,numpy as np
D=sys.argv[1];H=json.load(open(D+'/to/spots.json'));f=lambda d,n,t:np.fromfile(f'{D}/{d}/{n}.bin',t)
la,lo,pop=f('to','lat','<i4')/1e7,f('to','lon','<i4')/1e7,f('to','pop','<u4').astype(float)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440])*10.
def wq(x,w,q): o=np.argsort(x);c=np.cumsum(w[o]);return x[o][np.searchsorted(c,q*c[-1])]
R={}
for i,h in enumerate(H):
    a,b=f('to',f's{i}','<u2').astype(float),f('from',f's{i}','<u2').astype(float);ok=(a<65535)&(b<65535);d=np.hypot((la-h[1])*110.57,(lo-h[2])*111.32*np.cos(np.radians(h[1])))
    for n,(x,y) in {'under 25 km':(1,25),'25-100':(25,100),'100-300':(100,300),'over 300':(300,2000)}.items():
        m=ok&(d>=x)&(d<y);df=(b-a)[m]/10;w=pop[m];st=np.searchsorted(B,a[m])!=np.searchsorted(B,b[m])
        R.setdefault((h[0],n),[]).append((wq(df,w,.5),wq(abs(df),w,.5),wq(abs(df),w,.9),100*(w*st).sum()/w.sum(),100*(w*(abs(df)>=30)).sum()/w.sum(),100*np.median(np.abs(df)/(a[m]/10)),wq((a[m])/10,w,.5)))
for k,v in R.items():
    v=np.array(v);print(f'{k[0]:8}{k[1]:12} typical time {np.median(v[:,6]):4.0f} | from minus to {np.median(v[:,0]):5.1f} (places {v[:,0].min():5.0f}..{v[:,0].max():4.0f}) | size median {np.median(v[:,1]):4.0f}, nine tenths {np.median(v[:,2]):4.0f} | other colour {np.median(v[:,3]):3.0f}% | 30 min or more {np.median(v[:,4]):3.0f}%, worst place {v[:,4].max():3.0f}%')
