import sys,subprocess,numpy as np
from scipy.spatial import cKDTree
src=open('lab/summits.py').read().split("xy=np.c_")[0];sys.argv=['x','wt/launch/docs/data/stations.d4ba85e360.bin'];exec(src)
xy=np.c_[(la)*111.2,lo*111.3*np.cos(np.radians(51))];L=np.memmap('lab/w_l','<i4','r').size;D=np.zeros(24);D[6:22]=1/16
def summits(v):
    v=v.astype('<f4');v.tofile('lab/w_v');np.argsort(v,kind='stable').astype('<i4').tofile('lab/w_o')
    subprocess.run(['bin/summits',str(n),str(L),'lab/w_v','lab/w_o','lab/w_s','lab/w_l','lab/w_out'],check=True);s=np.fromfile('lab/w_out','<f4').reshape(-1,4);return s[s[:,1]<9e8]
V=[x@D for x in np.memmap('lab/s00','<u2','r').reshape(3,n,24)]+[x@D for x in np.memmap('lab/s_far','<u2','r').reshape(-1,n,24)]
N=['Berlin','Hamburg','Frankfurt','Munich','Cologne','Rostock','Freiburg','Regensburg','Osnabrück','Dresden','Saarbrücken'];S=[summits(v) for v in V]
pick=lambda s,m,z=50:s[(s[:,1]>=m)&(s[:,2]>=z),0].astype(int)
# fixed list from the first six, judged on the other five
votes=np.concatenate([pick(s,20) for s in S[:6]]);T=cKDTree(xy[votes]);kept=[];done=np.zeros(len(votes),bool)
near=T.query_ball_point(xy[votes],1.5);who=np.concatenate([[i]*len(pick(s,20)) for i,s in enumerate(S[:6])]);score=np.array([len(set(who[k])) for k in near])
for i in np.argsort(-score,kind='stable'):
    if done[i] or score[i]<2:continue
    kept.append(votes[i]);done[near[i]]=True
kept=np.array(kept);F=cKDTree(xy[kept]);print('fixed list',len(kept),'points; random tile within 1.5 km of one:',round(100*np.mean(F.query(xy[::97])[0]<1.5)),'%')
for i in range(6,11):
    v=V[i]
    for m,z in ((30,50),(45,300)):
        a=pick(S[i],m,z);d,j=F.query(xy[a]);h=d<1.5;print(f'{N[i]:12s} stand out {m}+, {z}+ tiles: {len(a):4d}, on the fixed list {100*h.mean():3.0f} %, minutes there against the true summit: median {np.median(v[kept[j[h]]]-v[a[h]]):.1f}, 95% below {np.percentile(v[kept[j[h]]]-v[a[h]],95):.1f}')
np.save('lab/kept.npy',kept)
