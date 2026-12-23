# film.py S ORIGINNAME OUT COUNT : dots drawn by residents, their way from the origin at 8:00 as a small file for the film
import sys,json,subprocess,numpy as np
from scipy.spatial import cKDTree
S,name,out,cnt=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]);R=S+'/upd/four/rep';sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/'
m=np.load(R+'/m.npz');nA=int(m['nA']);ll=m['ll'];c=m['cnt'][4];N=len(ll);nm=m['names'];cand=[i for i in np.flatnonzero(nm==name) if i>=nA];o=max(cand,key=lambda i:c[i])
print(name,o,ll[o],c[o]);subprocess.run([S+'/flow/flow',str(N),R+'/new_weekday.con',R+'/walks',str(o),'28800',S+'/flow/r'],check=True)
r=np.fromfile(S+'/flow/r','<i4').reshape(-1,4);con=np.memmap(R+'/new_weekday.con','<i4','r').reshape(-1,6)
la=lib.get('tiles.bin','latitude_e7','<i4')/1e7;lo=lib.get('tiles.bin','longitude_e7','<i4')/1e7;pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
rng=np.random.default_rng(3);t=rng.choice(len(la),cnt,p=pop/pop.sum());ok=np.flatnonzero((r[:,0]<1<<29)&(np.arange(N)>=nA));xy=lambda a,b:np.c_[a*110.57,b*71.5];tr=cKDTree(xy(ll[ok,0],ll[ok,1]))
d,i=tr.query(xy(la[t],lo[t]),k=12);wk=d*1.33/4.8*3600;j=(r[ok[i],0]+wk).argmin(1);at=ok[i[np.arange(cnt),j]];end=r[at,0]+wk[np.arange(cnt),j]
# rides needed, their stops in between
need=sorted({s for s in at});seen=set();legs={};st=list(need)
while st:
    s=st.pop()
    if s in seen or s==o: continue
    seen.add(s);a,k,x,y=r[s]
    if k==2: legs[s]=(int(x),None);st.append(int(x))
    else: legs[s]=(int(con[y,1]),(int(x),int(y)));st.append(int(con[y,1]))
trips={int(con[l[1][0],0]) for l in legs.values() if l[1]};sel=np.flatnonzero(np.isin(con[:,0],list(trips)));byt={}
for q in sel: byt.setdefault(int(con[q,0]),[]).append(int(q))
nodes=[];ni={}
def node(la_,lo_,t_,p):
    k=(round(la_*1e3),round(lo_*1e3),round((t_-28800)/6),p)   # tenths of a minute
    if k not in ni: ni[k]=len(nodes);nodes.append(k)
    return ni[k]
import functools
sys.setrecursionlimit(10000)
@functools.lru_cache(None)
def nd(s):
    if s==o: return node(*ll[o],28800,-1)
    b,l=legs[s];p=nd(b)
    if l is None:
        t0=nodes[p][2]*6+28800; return node(*ll[s],r[s,0],p)
    x,y=l;p=node(*ll[b],con[y,3],p)
    for q in byt[int(con[x,0])]:
        if y<=q<=x:
            p=node(*ll[con[q,2]],con[q,4],p)
    return p
ends=[node(la[t[k]],lo[t[k]],end[k],nd(int(at[k]))) for k in range(cnt)]
back=con[[l[1][0] for l in legs.values() if l[1]],4];n=np.array(nodes);bad=sum(1 for k in nodes if k[3]>=0 and k[2]<nodes[k[3]][2]);T=(end-28800)/60
print('nodes',len(nodes),'going back in time',bad,'minutes 10/50/90%',np.percentile(T,[10,50,90]).round())
ch=np.zeros(len(n),int)
g=rng.choice(len(la),25000,replace=False);json.dump(dict(name=name.split(' (')[0],n=n.T.tolist(),e=ends,b=[[round(la[q]*100),round(lo[q]*100)] for q in g]),open(out,'w'),separators=(',',':'));import os,gzip;print('file MB',round(os.path.getsize(out)/1e6,2),'packed',round(len(gzip.compress(open(out,'rb').read()))/1e6,2))
