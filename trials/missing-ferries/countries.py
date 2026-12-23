# ferries of other countries without a direct trip between stops near both landings; links for the ones that remain
import pickle,re,sys,numpy as np,datetime as D
from scipy.spatial import cKDTree
from opening_hours import OpeningHours
import os;W=os.environ['WORK']+'/';C=sys.argv[1:]
s=np.fromfile(W+'eu/s.bin').reshape(-1,2);xyz=lambda la,lo:np.c_[np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))]*6371000
P=xyz(s[:,0],s[:,1]);T=cKDTree(P);c=np.memmap(W+'eu/c.bin',np.int32).reshape(-1,6)
h=np.unique(c[:,2].astype(np.int64)*len(P)+c[:,3]);has=lambda a,b:(lambda i:(i<len(h))&(h[np.minimum(i,len(h)-1)]==a*len(P)+b))(np.searchsorted(h,a*len(P)+b))
def mins(t):
    if not t:return None
    p=re.findall(r'\d+',t)
    return (int(p[0])*60+int(p[1]) if ':' in t and len(p)>1 else int(p[0])) if p else None
when=[D.datetime(2027,1,7,x,20) for x in(8,12,16)]
A=[];F=[]
for k in C:
    ways,rels,loc=pickle.load(open(W+f'fer/{k}.pkl','rb'));n=dict(all=0,served=0,far=0,closed=0,unknown=0,kept=0)
    for i,t,r in ways:
        r=[x for x in r if x in loc]
        if len(r)<2 or t.get('foot')=='no' or t.get('access') in('private','no','customers') or t.get('motor_vehicle',t.get('motorcar','')) not in('yes','designated'):continue
        a=xyz(np.array([loc[x][0] for x in r]),np.array([loc[x][1] for x in r]));L=np.linalg.norm(np.diff(a,axis=0),axis=1).sum()
        if L<60 or L>40000:continue
        n['all']+=1;x=np.array(T.query_ball_point(a[0],1500),int);y=np.array(T.query_ball_point(a[-1],1500),int)
        if not len(x) or not len(y) or set(x)==set(y):n['far']+=1;continue
        r_=min(1500,max(500,.45*np.linalg.norm(a[0]-a[-1])));x0=np.array(T.query_ball_point(a[0],r_),int);y0=np.array(T.query_ball_point(a[-1],r_),int)
        if len(x0) and len(y0) and (has(np.repeat(x0,len(y0)),np.tile(y0,len(x0))).any() or has(np.repeat(y0,len(x0)),np.tile(x0,len(y0))).any()):n['served']+=1;continue
        oh=t.get('opening_hours')
        try:st=[OpeningHours(oh).is_open(w) for w in when] if oh else None
        except Exception:st=None
        if st and not all(st):n['closed']+=1;continue
        n['unknown']+=st is None;cr=mins(t.get('duration')) or L/250+3;iv=mins(t.get('interval')) or (30 if L>1500 else 15)
        if cr>90:continue
        n['kept']+=1;q=len(F);F.append((k,i,t.get('name'),L,cr,iv,oh,loc[r[0]][:2],loc[r[-1]][:2],t))
        for p in x:
            for z in y:
                if p!=z and np.linalg.norm(P[p]-P[z])*1.04>(cr+iv/2)*60:
                    v=int((np.linalg.norm(P[p]-a[0])+np.linalg.norm(P[z]-a[-1]))*1.04+(cr+iv/2)*60);A+=[(p,z,v,q),(z,p,v,q)]
    print(k,n)
A=np.array(sorted(A),np.int32);np.searchsorted(A[:,0],np.arange(len(P)+1)).astype(np.int32).tofile(W+'ew/gi.bin');A[:,1:].tofile(W+'ew/g.bin')
z=np.fromfile(W+'eu/q.bin').reshape(-1,2);Z=xyz(z[:,0],z[:,1]);d,_=cKDTree(np.concatenate([xyz(np.array([f[7][0],f[8][0]]),np.array([f[7][1],f[8][1]])) for f in F])).query(Z)
(d<30000).astype(np.int32).tofile(W+'ew/use.bin');pickle.dump(F,open(W+'ew/F.pkl','wb'));print(len(F),'ferries',(d<30000).sum(),'places near')
