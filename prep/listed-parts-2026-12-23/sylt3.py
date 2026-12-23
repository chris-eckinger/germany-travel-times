import sys; sys.path[:0]=['..']
import pickle,gzip,numpy as np,collections
from container import read_container
from wrong_places import *
ag,ro,tr,act=pickle.load(open('sylt.pickle','rb')); R=pickle.load(open('sylt-calls.pickle','rb'))
A=__import__('os').environ['OLD_BUILT']; ids=open(f'{A}/station-ids.txt',encoding='utf-8').read().split('\n')[:-1]; num={s:i for i,s in enumerate(ids)}
V=collections.defaultdict(list); fl={}; S={}
for t,sq,st,nm,la,lo,a,d,pu,dr in R: V[t].append([sq,st,a,d,nm,0]); fl[t,sq]=(pu!='1',dr!='1'); S[st]=(nm,la,lo)
P=Places(S)
def conv(t,fix):
    v=V[t]
    if fix: v,_=correct_trip(P,[list(x) for x in v],False)
    q=[]
    for x in v:
        sq,st,a,l=x[:4]; on,off=fl[t,sq]
        if q and q[-1][0]==num[st]: q[-1][2]=l; q[-1][3]|=on; q[-1][4]|=off
        else: q.append([num[st],a,l,on,off])
    return q
F=[l.rstrip('\n').split('\t') for l in gzip.open(f'{A}/trip-facts-weekday.tsv.gz','rt',encoding='utf-8')][1:]
h,d=read_container(f'{A}/service-day-weekday.bin'); at=np.r_[0,np.cumsum(d['trip_hops'].astype(int))]
res=collections.Counter(); facts={}; ex=[]
for i,f in enumerate(F):
    if f[0] not in V: continue
    s=slice(at[i],at[i+1]); facts[f[1]]=(f,int(d['trip_mode'][i]),int(d['trip_deutschlandticket'][i]))
    got=([int(d['trip_first_station'][i])]+d['hop_arrival_station'][s].tolist(),int(d['trip_start_time'][i]),d['hop_ride'][s].tolist(),d['hop_dwell'][s].tolist(),d['hop_flags'][s].tolist())
    def mine(q): z=list(zip(q,q[1:])); return ([x[0] for x in q],q[0][2],[b[1]-a[2] for a,b in z],[a[2]-a[1] if j else 0 for j,(a,b) in enumerate(z)],[int(a[3])+2*int(b[4]) for a,b in z])
    m=[mine(conv(f[0],x)) for x in(0,1)]; res[m[0]==got,m[1]==got]+=1
    if m[1]!=got and len(ex)<2: ex.append((f,got,m[1]))
print('weekday trips built: (raw same, corrected same)',res); print(ex); print(facts)
out={}
for k,date in(('saturday','20270102'),('sunday','20270103')):
    T=[t for t in act[date] if t in V]; r=[]
    have={l.split('\t')[0] for l in gzip.open(f'{A}/trip-facts-{k}.tsv.gz','rt',encoding='utf-8')}
    assert not have&set(T)
    for t in T:
        f,mode,tick=facts[ro[tr[t]['route_id']]['route_short_name']]; r.append(([t]+f[1:],mode,tick,conv(t,1)))
    out[k]=r; print(k,len(r),sum(len(x[3])-1 for x in r))
pickle.dump(out,open('sylt-rows.pickle','wb'))
