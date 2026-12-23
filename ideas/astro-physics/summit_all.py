"""The fixed list of summits for all countries from the files of dump.js: summit_all.py OUT.json dump/*.bin
A point is kept when it stands out by 20 minutes and has 50 tiles for at least two of the three cities (islands count too).
Written: region -> [place in the region, latitude, longitude, worth (minutes it stands out by, times the root of its tiles)]."""
import sys,json,subprocess,os,numpy as np
from scipy.spatial import cKDTree
S='lab/';R=6371.0;allp=[]
def ball(a,o):a,o=np.radians(a),np.radians(o);return R*np.c_[np.cos(a)*np.cos(o),np.cos(a)*np.sin(o),np.sin(a)]
def read(f):
    b=np.memmap(f,'u1','r');at=0;rows=[];ids=[]
    while at<len(b):
        n=int(np.frombuffer(b[at:at+4],'<u4')[0]);at+=12
        rows.append(np.frombuffer(b[at:at+24*n],'<f4').reshape(n,6));at+=24*n;ids.append(np.frombuffer(b[at:at+4*n],'<u4'));at+=4*n
    return np.concatenate(rows),np.concatenate(ids)
def summits(v,p):
    v=v.astype('<f4');v.tofile(S+'x_v');np.argsort(v,kind='stable').astype('<i4').tofile(S+'x_o')
    subprocess.run(['bin/summits',str(len(v)),str(p),S+'x_v',S+'x_o',S+'x_s',S+'x_l',S+'x_out'],check=True);return np.fromfile(S+'x_out','<f4').reshape(-1,4)
for f in sys.argv[2:]:
    r,ids=read(f);name=os.path.basename(f)[:-4]
    key=r[:,5].astype(np.int64)*2**19+ids;_,u=np.unique(key,return_index=True);r,key=r[u],key[u]
    x=ball(r[:,0],r[:,1]);T=cKDTree(x);n=len(r);p=T.query_pairs(1.12,output_type='ndarray');p=np.r_[p,p[:,::-1]];p=p[np.argsort(p[:,0],kind='stable')]
    np.searchsorted(p[:,0],np.arange(n+1)).astype('<i4').tofile(S+'x_s');p[:,1].astype('<i4').tofile(S+'x_l')
    votes=[];who=[];worth=[];stand=[]
    for q in range(3):
        v=r[:,2+q];s=summits(v,len(p));t=s[:,0].astype(int);pr=np.minimum(s[:,1],200);k=(pr>=20)&(s[:,2]>=50)&(v[t]<1440)
        votes+=list(t[k]);who+=[q]*k.sum();worth+=list(pr[k]*np.sqrt(np.minimum(s[k,2],20000)));stand+=list(pr[k])
    votes,who,worth=map(np.array,(votes,who,worth));V=cKDTree(x[votes]);near=V.query_ball_point(x[votes],1.5);done=np.zeros(len(votes),bool);c=0
    count=np.array([len(set(who[k])) for k in near])
    for i in np.lexsort((-worth,-count)):
        if done[i]:continue
        done[near[i]]=True
        if count[i]<2:continue
        a,o=map(float,r[votes[i],:2]);allp.append((float(np.median(worth[near[i]])),a,o,int(key[votes[i]]),name));c+=1
    print(name,n,'tiles,',c,'summits',flush=True)
# the same point from two overlapping views: once
allp.sort(reverse=True);x=ball(np.array([p[1] for p in allp]),np.array([p[2] for p in allp]));T=cKDTree(x);kept=[];used=np.zeros(len(allp),bool)
for i,p in enumerate(allp):
    if used[i]:continue
    used[T.query_ball_point(x[i],1.5)]=True;kept.append(i)
pts=[allp[i] for i in kept];out={}
for w,a,o,key,_ in pts:out.setdefault(key//2**19,[]).append((key%2**19,round(a,5),round(o,5),round(w,1)))
for k in out:out[k].sort()
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'));print(len(pts),'summits in all')
