"""Four versions of the change times: today, the railway's own minutes at the marked stations, and these with 4 or 3 minutes between trains at small stations."""
import sys,json,os,numpy as np;W=os.environ['WORK']+'/';sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
from container import read_container
s=read_container(W+'ct/copy/data/czechia/stations.raw.bin')[1];rows=s['change_rows'].reshape(-1,4).tolist();row=s['change_row'].astype(int);far=np.load(W+'ct/official.npz')['far']
def own(sec): return [90,120,max(-(-sec//30)*15,15),0]                         # only the trains' part: half the minutes, in steps of 15 seconds
def version(small,official):
    R=[r[:] for r in rows];
    for r in R:
        if r[3]==0 and small: r[2]=small
    q=row.copy()
    if official:
        for f in np.unique(far[far>=0]): R.append(own(int(f)*60));q[far==f]=len(R)-1
    return sum(R,[]),q.tolist()
json.dump([[n,*version(a,b)] for n,a,b in [('today',0,0),('official',0,1),('official, small 4',120,1),('official, small 3',90,1)]],open(W+'ct/plan.json','w'))
