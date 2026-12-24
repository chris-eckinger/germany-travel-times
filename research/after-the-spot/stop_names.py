# A tapped spot is called after its nearest stop: how many residents share that name, alone and inside the marker's field of about 2 km?
# Reads what times_to_spots.mjs and stops_of_tiles.mjs wrote: point, residents and first stop of every inhabited tile, names of the stops.
import os,json,re,numpy as np
W=os.environ['SPOTS_FOLDER']+'/out/';r=lambda n,t:np.fromfile(W+n+'.bin',t)
la,lo,pop,first=r('first_lat','<i4'),r('first_lon','<i4'),r('first_pop','<u4').astype(np.int64),r('first','<i4');off,raw=r('st_name_offsets','<u4'),r('st_names_utf8','u1').tobytes()
names=np.array([raw[a:b].decode() for a,b in zip(off[:-1],off[1:])]);u,num=np.unique(names,return_inverse=True);name=np.where(first>=0,num[first],-1)
keep=pop>0;la,lo,pop,name=[x[keep] for x in(la,lo,pop,name)];fy,fx=np.floor(la/1e7/.02),np.floor(lo/1e7/.03)
at={k:i for i,k in enumerate(zip(la.tolist(),lo.tolist()))};La,Lo=r('lat','<i4'),r('lon','<i4')
homes=json.load(open(os.environ['SPOTS_FOLDER']+'/eye/spots.json'))
q=lambda x:f'{int(np.median(x)):>8,}{int(np.quantile(x,.1)):>8,}{100*np.mean(np.array(x)<100):5.0f}%{100*np.mean(np.array(x)<1000):5.0f}%'
street=re.compile(r'(stra(ß|ss)e|str\.?|weg|platz|allee|gasse|ring|damm|ufer)\b',re.I)
print('residents: median, lowest tenth, share under 100, share under 1,000')
for k in('city','between','country'):
    F,N,B,S=[],[],[],[]
    for h in homes:
        if h[0]!=k: continue
        i=at[(int(La[h[3]]),int(Lo[h[3]]))];f=(fy==fy[i])&(fx==fx[i]);d=np.hypot((la-la[i])*.0110570,(lo-lo[i])*.0111320*np.cos(np.radians(la[i]/1e7)))/1000;n=(name==name[i])&(d<10)
        F.append(pop[f].sum());N.append(pop[n].sum());B.append(pop[n&f].sum());S.append(bool(street.search(u[name[i]])))
    print(f'{k:8} field {q(F)} | stop name within 10 km {q(N)} | both {q(B)} | called after a street {100*np.mean(S):.0f}%')
