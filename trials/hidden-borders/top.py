import os  # WORK: folder with the inputs named in the README
import sys;exec(open(os.path.dirname(os.path.abspath(__file__))+'/border.py').read().split("if __name__")[0])
import duckdb
from scipy.spatial import cKDTree
M=np.load(W+'bar/map.npz');zz,E,rp=M['z'],M['E'],M['rp']
S=np.array(duckdb.connect(W+'g.duckdb',read_only=True).execute("select stop_lon::double,stop_lat::double,stop_name from stops where stop_name not in ('') using sample 200000 rows (reservoir,1)").fetchall(),object);K=np.cos(np.radians(51))*111.32
P=np.c_[S[:,0].astype(float)*K,S[:,1].astype(float)*111.2]
print(x[:3],y[:3],P[:2])
nm=S[cKDTree(P).query(np.c_[x,y])[1],2]
o=np.argsort(-np.nan_to_num(zz,nan=-1));cnt=0;seen=[]
for k in o:
    a,b=rp[k];m=E[k].mean(0)
    if any(np.hypot(*(m-s))<12 for s in seen):continue
    seen.append(m);cnt+=1;print(f"{100*zz[k]:.0f}%  {nm[a]} | {nm[b]}   {'county line' if C[a]!=C[b] else ''}")
    if cnt>=60:break

L=np.array([u[:3] for u in ids]);east={'DE4','DE8','DED','DEE','DEG'};ea=np.isin(L,list(east));bl=L=='DE3'
old=ds&(ea[C[i]]!=ea[C[j]])&~bl[C[i]]&~bl[C[j]];oth=ds&~old
for lo_,hi in((4,40),(4,20)):
    s_=(d>=lo_)&(d<hi);e,_=fit([dc[s_]&~ds[s_],old[s_],oth[s_]],i[s_],j[s_],t[s_],band[s_]);print(lo_,hi,'km: county line %.1f, old border between east and west %.1f, other state lines %.1f'%tuple(e),'pairs',old[s_].sum(),oth[s_].sum())
