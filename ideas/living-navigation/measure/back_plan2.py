import numpy as np; from scipy.spatial import cKDTree
c=np.fromfile('cols.i32','<i4'); N=len(c); la=np.fromfile('../de2/collat.i32','<i4')/1e7; lo=np.fromfile('../de2/collon.i32','<i4')/1e7; p=np.fromfile('../de2/colpop.i32','<i4').clip(0).astype(float)
def load(n,J): 
    X=np.zeros((J,N),'f4')
    for q in range(4): X[np.arange(q,J,4)]=np.fromfile(f'{n}_{q}.u16','<u2').reshape(-1,N)/10
    return X
B=load('base',80); P=np.load('pairs.npy'); pos=np.load('gpos.npy'); f=np.cos(np.radians(51)); near=cKDTree(pos*[111.2,111.2*f]).query(np.c_[la*111.2,lo*111.2*f])
np.save('near.npy',np.c_[near[1],near[0]]); rng=np.random.default_rng(3); H=[];J=[]
for i,(a,b) in enumerate(P):
    t=(B[2*i]+B[2*i+1])/2; ok=np.flatnonzero((p>=200)&(t<=t[p>=200].min()+20)); left=ok.copy(); k=0
    while len(left) and k<12:
        h=rng.choice(left,p=p[left]/p[left].sum()); g=near[1][h]; H.append((i,h,g)); J+=[(c[a],g),(c[b],g)]; left=left[near[1][left]!=g]; k+=1
np.save('homes.npy',np.array(H)); np.array(J,'<i4').tofile('jobs1.i32'); print(len(H),'homes',len(J),'searches')
