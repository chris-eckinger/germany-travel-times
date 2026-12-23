import sys,struct,glob,numpy as np
D=__import__('os').environ['D']+'/'; sys.path.insert(0,'prep'); from container import read_container
from collections import Counter
for g in ('coarse','split'):
    c=Counter()
    for f in sorted(glob.glob(D+f't/{g}-*.bin')):
        b=open(f,'rb').read()
        for i in range(struct.unpack_from('<I',b,12)[0]):
            n,_,_,_,cnt,_,st=struct.unpack_from('<24sBBHIII',b,64+40*i); c[n.rstrip(b'\0').decode()]+=st
    print(g,sum(c.values()),dict(c.most_common()))
def join(g):
    P=[read_container(f)[1] for f in sorted(glob.glob(D+f't/{g}-*.bin'))]; o={}
    for k in P[0]:
        if k!='access_offsets': o[k]=np.concatenate([p[k] for p in P])
    o['n']=np.concatenate([np.diff(p['access_offsets'].astype(np.int64)) for p in P]); o['off']=np.r_[0,np.cumsum(o['n'])]; return o
C,S=join('coarse'),join('split')
np.savez(D+'all.npz',**{'c_'+k:v for k,v in C.items()},**{'s_'+k:v for k,v in S.items()})
print(len(C['n']),len(S['n']),C['n'].mean(),S['n'].mean())
srt=lambda X: (np.diff(X['access_seconds'].astype(int))<0).sum()-(len(X['n'])-1); print('descents inside lists: coarse/split', [int(((np.diff(X['access_seconds'].astype(int))<0)&(np.repeat(np.arange(len(X['n'])),X['n'])[1:]==np.repeat(np.arange(len(X['n'])),X['n'])[:-1])).sum()) for X in (C,S)])
ch=((C['h3_high'].astype(np.uint64)<<np.uint64(32))|C['h3_low']); sh=((S['h3_high'].astype(np.uint64)<<np.uint64(32))|S['h3_low'])
# resolution 9 -> parent 8
par=(sh & ~(np.uint64(15)<<np.uint64(52)))|(np.uint64(8)<<np.uint64(52))|(np.uint64(7)<<np.uint64(18)); idx=np.searchsorted(ch,par); print('parents found',(ch[idx]==par).mean(),'sevens',all((idx[::7]==idx[i::7]).all() for i in range(7)))
mid=np.arange(0,len(sh),7); same=0
for m in mid[:20000]:
    a,b=S['off'][m],S['off'][m+1]; p=idx[m]; x,y=C['off'][p],C['off'][p+1]
    same+=(b-a==y-x) and (S['access_stations'][a:b]==C['access_stations'][x:y]).all() and (S['access_seconds'][a:b]==C['access_seconds'][x:y]).all()
print('middle child equals parent',same/20000,'position same',(S['latitude_e7'][mid]==C['latitude_e7'][idx[mid]]).mean())
