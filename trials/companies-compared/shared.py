"""Is one company's timetable steadily quicker or slower than the others' on the same stretch? shared.py <country ...> [folder with <country>.tsv.gz = trip facts]
Per hop between two neighbouring stops, buses, 6 to 20 h: the median ride of every company. A company is compared with the median of the others on all hops it shares."""
import sys,os,gzip,csv,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'));import gaps
F=os.environ['FACTS']
for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);R=list(csv.reader(gzip.open(f'{F}/{c}.tsv.gz','rt'),delimiter='\t',quoting=csv.QUOTE_NONE));h=R[0].index('operator');li=R[0].index('line');op=[r[h] for r in R[1:]]
    if len(op)!=len(t['trip_hops']):print(c,'facts do not fit',len(op),len(t['trip_hops']));continue
    N,O=np.unique(op,return_inverse=True);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
    k=(t['trip_mode'][T]==0)&(dep>=6*3600)&(dep<20*3600)&(a!=b);A,B,o,r=a[k],b[k],O[T[k]],(arr-dep)[k]
    q=np.unique(A*len(la)+B,return_inverse=True)[1];key=q*len(N)+o;so=np.lexsort((r,key));key,r2=key[so],r[so];u,i,n=np.unique(key,return_index=True,return_counts=True)
    med=(r2[i+(n-1)//2]+r2[i+n//2])/2;P,Q=u//len(N),u%len(N);km=np.hypot((la[A]-la[B])*111.2,(lo[A]-lo[B])*111.2*np.cos(np.radians(la[A])));kk=np.zeros(q.max()+1);kk[q]=km
    cnt=np.bincount(P);sh=cnt[P]>1;P,Q,med=P[sh],Q[sh],med[sh];st=np.flatnonzero(np.r_[True,P[1:]!=P[:-1]]);en=np.r_[st[1:],len(P)]
    oth=np.empty(len(P))
    for x,y in zip(st,en):
        for z in range(x,y):oth[z]=np.median(np.delete(med[x:y],z-x))
    print(f'\n{c}: {len(N)} companies, {len(st)} hops shared by two or more of {q.max()+1}');out=[]
    for g in range(len(N)):
        w=Q==g
        if w.sum()<30 or oth[w].sum()<1800:continue
        rat=med[w].sum()/oth[w].sum();rng=np.random.default_rng(0);z=np.flatnonzero(w);bs=[(lambda v:med[v].sum()/oth[v].sum())(rng.choice(z,len(z))) for _ in range(200)];out.append((rat,np.quantile(bs,.025),np.quantile(bs,.975),w.sum(),med[w].sum()/60,oth[w].sum()/60,kk[P[w]].sum(),N[g]))
    out.sort();v=np.array([x[0] for x in out]);print(f'compared {len(v)}; ratio of ride times, quantiles 5/25/50/75/95:',np.round(np.quantile(v,[.05,.25,.5,.75,.95]),2) if len(v) else '')
    for x in [y for y in out if y[2]<.87][:14]+[y for y in out if y[1]>1.15][-14:]:print(f'{x[0]:.2f} ({x[1]:.2f} to {x[2]:.2f}) {x[3]:5d} hops {x[4]:6.0f} min against {x[5]:6.0f}  {60*x[6]/x[4]:.0f} against {60*x[6]/x[5]:.0f} km/h  {x[7][:60]}')
