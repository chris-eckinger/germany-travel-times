"""near.py <output files ...>: what moving at most 1 km saves, by length of the trip: from, to, homes, middle, 1 in 10 over (minutes)."""
import sys,numpy as np
from scipy.spatial import cKDTree
rng=np.random.default_rng(2);out=[]
for f in sys.argv[1:]:
    b=open(f,'rb').read();at=0
    while at<len(b):
        n,p=np.frombuffer(b,'<i4',2,at);la,lo,w,t=np.frombuffer(b,'<f4',4*n,at+8).reshape(n,4).astype(float).T;at+=8+16*n
        xy=np.c_[la*111.2,lo*111.2*np.cos(np.radians(la.mean()))];tr=cKDTree(xy);goal=xy[t.argmin()]
        for i in rng.choice(n,400,p=w/w.sum()):
            near=np.array(tr.query_ball_point(xy[i],1));near=near[(np.hypot(*(xy[near]-goal).T)>=np.hypot(*(xy[i]-goal))-.2)&(w[near]>=50)]
            out.append((t[i],max(0,t[i]-t[near].min()) if len(near) else 0))
o=np.array(out)
for a,b in ((0,45),(45,90),(90,180),(180,999)): s=o[(o[:,0]>=a)&(o[:,0]<b)];print(a,b,len(s),np.median(s[:,1]).round(1),np.quantile(s[:,1],.9).round(1))
