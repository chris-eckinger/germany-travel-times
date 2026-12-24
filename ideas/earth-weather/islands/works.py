# works.py SCRATCH OUT : the weekday connections plus trains Stendal-Rathenow, as before 30 May 2025 (small stations every 2 h, in between a through train) and as planned (every hour, all stations)
import sys,numpy as np
S,O=sys.argv[1:3];R=S+'/upd/four/rep/';m=np.load(R+'m.npz',allow_pickle=True);nm=m['names'][:247160].astype(str);ll=m['ll'][:247160]
c=np.fromfile(R+'live_weekday.con','i4').reshape(-1,6)
P=(('Stendal',52.5946,11.8550,0),('Hämerten',52.5790,11.9710,7),('Schönhausen',52.5835,12.0440,11),('Großwudicke',52.5905,12.2390,20),('Rathenow',52.6003,12.3546,26))
st=[]
for n,la,lo,_ in P:
    d=np.hypot((ll[:,0]-la)*111.2,(ll[:,1]-lo)*67.7);k=np.argsort(d)[:400]
    h=[j for j in k if m['cnt'][0][j]>0][0];
    if n=='Stendal': h=231227
    st.append(h);print(n,h,nm[h],round(d[h],2),'km',[ (nm[j],round(d[j],1)) for j in k[:4]])
mi=[p[3] for p in P]
def add(runs):
    out=[];t=c[:,0].max()+1
    for h0,stops in runs:
        for w in(0,1):
            s=[st[i] for i in stops];a=[mi[i] for i in stops]
            if w: s=s[::-1];a=[mi[-1]-x for x in a][::-1]
            for i in range(len(s)-1): out.append((t,s[i],s[i+1],(h0*60+(35 if w else 25)+a[i])*60+(30 if i else 0),(h0*60+(35 if w else 25)+a[i+1])*60,3))
            t+=1
    q=np.concatenate([c,np.array(out,'i4')]);return q[np.argsort(q[:,3],kind='stable')]
allst=[0,1,2,3,4]
old=[(h,allst if h%2 else [0,4]) for h in range(4,25)]
add(old).tofile(O+'/old.con');add([(h,allst) for h in range(4,25)]).tofile(O+'/plan.con')
z=np.load(O+'/nodes.npz',allow_pickle=True);L=z['ll'];d=np.hypot((L[:,0]-52.59)*111.2,(L[:,1]-12.1)*67.7);k=np.flatnonzero(d<65);print('nodes near',len(k))
np.fromfile(O+'/nodes','<i4')[k].tofile(O+'/part');np.save(O+'/part.npy',k)
