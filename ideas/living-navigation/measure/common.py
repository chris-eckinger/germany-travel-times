"""What do the lost trips have in common that the kept ones do not? python3 common.py FOLDER_OLD FOLDER_NEW [kind ...]"""
import sys,os,time; sys.path.insert(0,os.environ.get('MEASURE',os.path.dirname(os.path.abspath(__file__)))); from editions import *
A,B=sys.argv[1:3]; LAND=os.environ.get('LAND','germany'); STEP=int(os.environ.get('STEP','30'))   # minutes: 30 = nothing runs there around that time any more; 5 = also trips that only got other times
def trips(F,k):
    s=read_container(f'{F}/{LAND}.stations.bin')[1]; d=read_container(f'{F}/{LAND}.{k}.bin')[1]; n=d['trip_hops'].astype(np.int64); a=np.r_[0,np.cumsum(n)]; q=d['hop_arrival_station'].astype(np.int64)
    ride,dw=d['hop_ride'].astype(np.int64),d['hop_dwell'].astype(np.int64); ride[d['long_ride_hop']]=d['long_ride_seconds']; dw[d['long_dwell_hop']]=d['long_dwell_seconds']; dw[a[:-1]]=0
    e=np.cumsum(ride+dw); base=(e-ride-dw)[a[:-1]]; st=d['trip_start_time'].astype(np.int64); t=e-np.repeat(base,n)+np.repeat(st,n); own=np.repeat(np.arange(len(n)),n)
    ok=(d['hop_flags']&2)>0; gy=np.floor(s['latitude_e7']/1e7*370).astype(np.int64); gx=np.floor((s['longitude_e7']/1e7+40)*230).astype(np.int64); key=(gy[q],gx[q],t//(60*STEP),d['trip_mode'][own]>0,ok,own); same=np.zeros(len(n),np.int64); z=(ride==0); np.add.at(same,own,z)
    run=np.zeros(len(n)); np.maximum.at(run,own,ride+dw); off=(d['hop_flags']&2)==0; noff=np.bincount(own,off,len(n)); la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
    D=t[a[1:]-1]-st; span=np.hypot((la[q[a[1:]-1]]-la[q[a[:-1]]])*111.2,(lo[q[a[1:]-1]]-lo[q[a[:-1]]])*70)
    f={'mode %d'%m:d['trip_mode']==m for m in np.unique(d['trip_mode'])}
    f.update({'30 or more stops':n>=30,'2 stops':n<=1,'half the stops in the same minute as the one before':same>=.5*n,'5 or more stops in the same minute as the one before':same>=5,'20 or more of them':same>=20,'one ride over 90 min':run>=5400,'longer than 4 h':D>=14400,'starts before 5':st<18000,'starts after 22':st>=79200,'ends where it starts (1 km)':span<1,'over 200 km':span>200,'some stops without getting off':noff>0})
    off,raw=s['name_offsets'],s['names_utf8'].tobytes(); info=(q[a[:-1]],q[a[1:]-1],lambda i:raw[off[i]:off[i+1]].decode(),la,lo); return key,f,n,info
for k in sys.argv[3:] or ('weekday','saturday'):
    t0=time.time(); (ka,f,n,info),(kb,_,_,_)=trips(A,k),trips(B,k)
    code=lambda y,x,m,z: ((y*20000+x)*2000+m)*2+z          # a stop call is kept if one of the same sort is within about 300 m and one to two steps of time
    y,x,m,z,ok,own=kb; have=np.unique(code(y,x,m,z)[ok]); y,x,m,z,ok,own=ka; kept=np.zeros(len(y),bool)
    for dy in (0,-1,1):
        for dx in (0,-1,1):
            for dm in (0,-1,1): u=np.flatnonzero(ok&~kept); c=code(y[u]+dy,x[u]+dx,m[u]+dm,z[u]); r=np.argsort(c); i=np.searchsorted(have,c[r]).clip(0,len(have)-1); kept[u[r]]=have[i]==c[r]
    gone=np.bincount(own,ok&~kept,len(n)).astype(int); lost=(gone>=1)&(gone>=.5*np.bincount(own,ok,len(n))); w=gone
    print('=====',k,'trips',len(n),'lost',lost.sum(),'(%.1f%%)'%(100*lost.mean()),'stop calls lost',w.sum(),'%.0f s'%(time.time()-t0))
    left=np.ones(len(n),bool)
    for turn in range(3):                                  # the strongest common trait, then the same question for the trips without it
        R=[]
        for q,v in f.items():
            v=v&left; o=left&~v; a_=(v&lost).sum()
            if a_>=20 and 100<=v.sum()<=.5*len(n) and w[v].sum()>=.03*w.sum(): R.append(((a_/v.sum())/(((lost&o).sum()+1)/(o.sum()+1)),q,v.sum(),a_,w[v].sum()))
        if not R: break
        for r,q,m,a_,c in sorted(R,reverse=True)[:2]: print(f'   {turn+1}. {q:52s} {m:7d} trips, {a_:6d} lost ({100*a_/m:4.1f}%), {r:5.1f} times as often as the others; {100*c/max(1,w.sum()):3.0f}% of the lost stop calls')
        left&=~f[max(R)[1]]
    if os.environ.get('SHOW'):
        from collections import Counter
        v=f[os.environ['SHOW']]&lost; C=Counter(); X={}; first,last,name,la,lo=info
        for i in np.flatnonzero(v).tolist(): j=(round(la[first[i]]*5)/5,round(lo[first[i]]*3)/3); C[j]+=int(w[i]); X.setdefault(j,Counter())[name(int(first[i]))+' -> '+name(int(last[i]))]+=1
        for j,c in C.most_common(9): print('      ',c,'stop calls near %.1f %.1f'%j,X[j].most_common(3))
