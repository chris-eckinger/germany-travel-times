# join.py WORK : raise the longest trip anybody makes, minute by minute, and watch the places grow together (a spanning tree holds every step)
import sys,glob,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import minimum_spanning_tree
W=sys.argv[1];z=np.load(W+'/nodes.npz',allow_pickle=True);P,ll,nm=z['P'],z['ll'],z['names'];n=len(P);tot=P.sum()
e=np.concatenate([np.fromfile(f,'<f4').reshape(-1,3) for f in sorted(glob.glob(W+'/pr_?'))]);i,j=e[:,0].astype(int),e[:,1].astype(int);print('pairs under 150 min',len(e),'nodes with one',len(np.unique(i)),'of',n)
M=coo_matrix((e[:,2],(i,j)),(n,n)).tocsr();T=M.T.tocsr();both=(M+T).multiply(M.astype(bool)).multiply(T.astype(bool))/2
XY=np.c_[ll[:,1]*69.7,ll[:,0]*111.2]
def grow(w,tag,thr):
    t=minimum_spanning_tree(w).tocoo();o=np.argsort(t.data);par=np.arange(n);size=P.copy()
    def f(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    ev=[];big=size.max();out=[];k=0;lab={}
    for q in thr:
        while k<len(o) and t.data[o[k]]<=q:
            a,b=t.row[o[k]],t.col[o[k]];x,y=f(a),f(b)
            if size[x]<size[y]: x,y,a,b=y,x,b,a
            if size[y]>=7e5: ev.append((t.data[o[k]],size[x],size[y],nm[a],nm[b],np.hypot(*(XY[a]-XY[b]))))
            par[y]=x;size[x]+=size[y];big=max(big,size[x]);k+=1
        r=np.array([f(a) for a in range(n)]);s=np.bincount(r,P,n);out.append((q,big/tot,(s>=1e5).sum(),(s>0).sum(),P[s[r]<1e4].sum()/tot));lab[q]=r
    print('==',tag);[print(f'{q:6.1f} largest {b:.1%}  islands of 100,000 or more {c}  all pieces {a}  people in pieces under 10,000 {u:.1%}') for q,b,c,a,u in out]
    print('large pieces joining:');[print(f'{q:6.1f}  {x/1e6:5.1f} M + {y/1e6:5.1f} M : {a} | {b}  {d:.0f} km') for q,x,y,a,b,d in ev];return lab,t
if __name__=='__main__':
    lab,t=grow(both.tocsr(),'minutes',list(range(20,70))+[70,80,90,100,120,150]);np.savez(W+'/lab.npz',**{str(k):v for k,v in lab.items()},row=t.row,col=t.col,data=t.data)
    from scipy.spatial import cKDTree
    p=cKDTree(XY).query_pairs(40,output_type='ndarray');d=np.hypot(*(XY[p[:,0]]-XY[p[:,1]]).T);grow(coo_matrix((d,(p[:,0],p[:,1])),(n,n)).tocsr(),'straight line km, for comparison',[5,6,7,8,9,10,12,15])
