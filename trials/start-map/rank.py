"""rank.py SCRATCH [picture]: average time from every large tile to all residents, from the parts of the sample that are complete; how far off it is, and which colours it gets."""
import numpy as np,json,sys,os
S=sys.argv[1]+'/';T=834540;D=S+'sc/europe/';r=[np.memmap(S+f'rk/r.{k}','u2','r') for k in range(3)];r=[x[:len(x)//T*T].reshape(-1,T) for x in r]
n=min(len(r[k])*3+k for k in range(3));parts=n//64;print('destinations there',n,'parts used',parts);a=np.load(S+'ea/large.npy');cap=np.zeros(T);P=np.zeros((parts,T))
for i in range(parts*64):v=r[i%3][i//3].astype('f4')/10;P[i//64]+=v/64;cap+=v>=1439.9
np.save(S+'rk/parts.npy',P.astype('f4'));m=P.mean(0);cap/=parts*64;pop=np.fromfile(D+'tile_population.Uint32Array','u4')[a];none=cap>.995
C=json.load(open(S+'rk/colours.json'));e=np.array(C['ends'])
print('never leaves (all at 24 h):',none.mean().round(4));ok=~none;print('average, minutes: percentiles 0 1 10 25 50 75 90 99',np.percentile(m[ok],[0,1,10,25,50,75,90,99]).round());print('destinations over 24 h: middle tile',np.median(cap[ok]).round(3),'best tile',cap[ok].min().round(3),'percentiles',np.percentile(cap[ok],[10,90]).round(2))
k=np.searchsorted(e,m[ok],'right');print('colours used',{f'up to {e[i] if i<len(e) else "more"}':f'{(k==i).mean():.1%}' for i in np.unique(k)})
if parts>1:
    for q in [x for x in (1,2,4) if 2*x<=parts]:
        G=[P[i:i+q].mean(0)[ok] for i in range(0,parts-q+1,q)];d=np.concatenate([np.abs(G[i]-G[i+1])/np.sqrt(2) for i in range(0,len(G)-1,2)]);sh=np.mean([(np.searchsorted(e,G[i],'right')!=np.searchsorted(e,G[i+1],'right')).mean() for i in range(0,len(G)-1,2)])
        o=np.concatenate([np.abs((G[i]-np.median(G[i]))-(G[i+1]-np.median(G[i+1])))/np.sqrt(2) for i in range(0,len(G)-1,2)]);print(q*64,'destinations: off by (middle, 90%, 99%)',np.percentile(d,[50,90,99]).round(1),'min; without the part common to all tiles',np.percentile(o,[50,90,99]).round(1),'| two samples give another colour:',f'{sh:.1%}')
fine=np.array([720,780,840,900,960,1020,1080,1200,1320,1410])
if parts>=8:
    for q in (1,2,4):
        G=[np.searchsorted(fine,P[i:i+q].mean(0)[ok],"right") for i in range(0,parts-q+1,q)];x=[(G[i].astype(int)-G[i+1]) for i in range(0,len(G)-1,2)];print("fine steps,",q*64,"destinations: two samples give another shade",f"{np.mean([(y!=0).mean() for y in x]):.1%}","by two",f"{np.mean([(abs(y)>1).mean() for y in x]):.2%}")
b=np.argsort(m)[:8];la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')[a]/1e7;lo=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')[a]/1e7
print('best',[(round(la[i],2),round(lo[i],2),round(m[i])) for i in b])
for name,y,x in (('Frankfurt',50.107,8.663),('Paris',48.859,2.347),('London',51.53,-.125),('Berlin',52.525,13.369),('Praha',50.083,14.435),('Lyon',45.76,4.86),('Madrid',40.41,-3.69),('Stockholm',59.33,18.06),('Bucuresti',44.446,26.075),('Dublin',53.35,-6.25),('Oslo',59.91,10.75)):
    i=np.argmin((la-y)**2+((lo-x)*.65)**2);print(name,round(m[i]),'min, over 24 h',f'{cap[i]:.0%}',end='; ')
print();np.save(S+'rk/mean.npy',m.astype('f4'));np.save(S+'rk/cap.npy',cap.astype('f4'))
