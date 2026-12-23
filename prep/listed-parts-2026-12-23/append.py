import sys; sys.path[:0]=['..']
import pickle,gzip,os,shutil,numpy as np
from container import read_container,write_container
V,S,flags,T,rec,present,act=pickle.load(open('look.pickle','rb')); plan=pickle.load(open('plan.pickle','rb'))
A=__import__('os').environ['OLD_BUILT']; O='built2'; shutil.rmtree(O,ignore_errors=True); os.mkdir(O)
ids=open(f'{A}/station-ids.txt',encoding='utf-8').read().split('\n')[:-1]; num={s:i for i,s in enumerate(ids)}
for k in plan:
    h,d=read_container(f'{A}/service-day-{k}.bin'); rows=[]
    for t in sorted(plan[k]):
        for i,p in enumerate(plan[k][t]):
            q=[]
            for sq,st,a,l,on,off in p:
                if q and q[-1][0]==num[st]: q[-1][2]=l; q[-1][3]|=on; q[-1][4]|=off
                else: q.append([num[st],a,l,on,off])
            if len(q)>1: rows.append((f'{t}#{51+i}',t,q))
    rows.sort(key=lambda r:(r[2][0][0],len(r[2]),[x[0] for x in r[2]],r[2][0][2],r[0]))
    sylt=pickle.load(open('sylt-rows.pickle','rb')).get(k,[]); listed=len(rows); rows+=[(f[0],f,q) for f,m,c,q in sylt]; assert all((m,c)==(0,1) for f,m,c,q in sylt)
    hops=[(a,b,j) for _,_,q in rows for j,(a,b) in enumerate(zip(q,q[1:]))]
    more={'trip_first_station':[r[2][0][0] for r in rows],'trip_start_time':[r[2][0][2] for r in rows],'trip_hops':[len(r[2])-1 for r in rows],'trip_mode':[0]*len(rows),'trip_deutschlandticket':[1]*len(rows),
          'hop_arrival_station':[b[0] for a,b,j in hops],'hop_ride':[b[1]-a[2] for a,b,j in hops],'hop_dwell':[a[2]-a[1] if j else 0 for a,b,j in hops],'hop_flags':[int(a[3])+2*int(b[4]) for a,b,j in hops]}
    assert set(d)-set(more)=={'mismatch_hop','mismatch_station','long_ride_hop','long_ride_seconds','long_dwell_hop','long_dwell_seconds'},set(d)-set(more)
    assert min(more['hop_ride']+more['hop_dwell'])>=0 and max(more['hop_ride']+more['hop_dwell'])<65535
    s={n:np.r_[v,np.array(more[n],dtype=v.dtype)] if n in more else v for n,v in d.items()}
    keep={n:v for n,v in h.items() if n not in('content','compression','trip_count','hop_count')}
    write_container(f'{O}/service-day-{k}.bin','service-day',s,True,**keep,trip_count=len(s['trip_hops']),hop_count=len(s['hop_ride']))
    with gzip.open(f'{A}/trip-facts-{k}.tsv.gz','rt',encoding='utf-8') as f: old=f.read()
    tail=''.join('\t'.join(t if isinstance(t,list) else [i,T[t][2],'',T[t][3],'3','3'])+'\n' for i,t,q in rows)
    with open(f'{O}/trip-facts-{k}.tsv.gz','wb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',filename='',mtime=0) as f: f.write((old+tail).encode())
    print(k,'listed',listed,'extra',len(rows),'hops',len(hops),{n:v for n,v in h.items() if n!='streams'} if k=='weekday' else '')
for f in('stations.bin','station-ids.txt'): shutil.copy(f'{A}/{f}',O)
