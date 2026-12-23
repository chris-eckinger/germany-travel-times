# "Where to live": 2 or 3 places to reach within 60 km of the first; another home area at least 5 km away and at most 5 min slower on average.   D=... python3 equal_home.py
from equal import *
sla=np.fromfile(S+'/srclat.i32','<i4')/1e7; slo=np.fromfile(S+'/srclon.i32','<i4')/1e7; al=np.arange(NT+NA); rng=np.random.default_rng(6)
for n in (2,3):
    has=[];same=[];mo=[];le=[];tries=0
    while len(has)<300 and tries<20000:
        tries+=1; a=rng.integers(len(al)); d=km(sla,slo,sla[a],slo[a]); near=np.flatnonzero((d>5)&(d<60))
        if len(near)<n-1: continue
        c=np.r_[a,rng.choice(near,n-1,False)]; t=O[c][:,ok].astype(float); v=t.mean(0); m=np.flatnonzero(v<=v.min()+5); b=m[v[m].argmin()]
        far=m[km(la[ok[m]],lo[ok[m]],la[ok[b]],lo[ok[b]])>=5]; has.append(len(far)>0)
        if len(far):
            G=t[:,far]-t[:,[b]]; j=(np.minimum(G.max(0),-G.min(0))).argmax(); mo.append(G[:,j].max()); le.append(-G[:,j].min()); same.append(np.digitize(v[far[j]],B)==np.digitize(v[b],B))
    print(n,'places: another home area',f'{100*np.mean(has):.0f}%, same colour {100*np.mean(same):.0f}%, one trip {np.median(mo):.0f} longer, another {np.median(le):.0f} shorter; both over 15 min {100*np.mean((np.array(mo)>15)&(np.array(le)>15)):.0f}%')
