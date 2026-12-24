"""Do the borders between colours on the map stand where the travel time really jumps? Every pair of neighbouring tiles, 35 goals; also single tiles in a colour no neighbour has. Reads all.npz, T.npy."""
import numpy as np
from scipy.spatial import cKDTree
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; n=z['s_n']; pop=z['s_population'].astype(float); T=np.load('T.npy',mmap_mode='r'); L=np.flatnonzero(n>0); la,lo=la[L],lo[L]
f=np.radians(la); X=np.c_[np.cos(f)*np.cos(np.radians(lo)),np.cos(f)*np.sin(np.radians(lo)),np.sin(f)]*6371; t=cKDTree(X); d=t.query(X[::50],k=2)[0][:,1]; print('spacing km',np.percentile(d,[5,50,95])); P=t.query_pairs(1.35*np.median(d),output_type='ndarray'); print(len(L),'tiles',len(P),'pairs, neighbours per tile',2*len(P)/len(L))
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); H=np.array([30,60,120,360]); A=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; km=np.array([0,30,75,200,900]); O=np.zeros((4,12)); a,b=P.T
for c in A:
    v=np.asarray(T[c])[L]; g=v.argmin(); D=np.linalg.norm(X-X[g],axis=1); h=np.digitize(v,H); s=np.digitize(v,E); ok=(v[a]<1e6)&(v[b]<1e6); j=abs(v[a]-v[b]); big=(j>=15)&(j>=.2*np.minimum(v[a],v[b])); dh=h[a]!=h[b]; ds=s[a]!=s[b]
    same=np.zeros(len(L)); m=~dh; np.add.at(same,a[m],1); np.add.at(same,b[m],1); lone=(same==0)&(v<1e6); sm=np.zeros(len(L)); m=~ds; np.add.at(sm,a[m],1); np.add.at(sm,b[m],1); ls=(sm==0)&(v<1e6)
    for i in range(4):
        q=ok&(D[a]>=km[i])&(D[a]<km[i+1]); r=(D>=km[i])&(D<km[i+1])&(v<1e6)
        O[i]+=[q.sum(),(q&dh).sum(),(q&dh&(j<5)).sum(),(q&dh&big).sum(),(q&big).sum(),(q&big&~dh).sum(),(q&big&~ds).sum(),r.sum(),(r&lone).sum(),(r&ls).sum(),(q&ds).sum(),(q&ds&(j<5)).sum()]
for i in range(4): o=O[i]; print(f'{km[i]}-{km[i+1]} km: hue borders {100*o[1]/o[0]:.1f}% of pairs; of them under 5 min {100*o[2]/o[1]:.0f}%, real jump {100*o[3]/o[1]:.0f}% | shade borders under 5 min {100*o[11]/o[10]:.0f}% | real jumps {100*o[4]/o[0]:.0f}% of pairs, same hue {100*o[5]/o[4]:.0f}%, same shade {100*o[6]/o[4]:.0f}% | lone hue {100*o[8]/o[7]:.1f}%, lone shade {100*o[9]/o[7]:.1f}%')
