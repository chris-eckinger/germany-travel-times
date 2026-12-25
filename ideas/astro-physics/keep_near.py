# How right is the old picture near the place, when the day or the direction changes? Tiles by their new time.
import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
N=len(open('lab/views.txt').read().split());M={(k,d):(np.fromfile(f'lab/v{k}{d}','<u2').reshape(N,19989,24)@D).astype('f4') for k in (0,1,3) for d in (0,1)};rng=np.random.default_rng(4)
for name,a,t in (('to -> from',(0,0),(0,1)),('from -> to',(0,1),(0,0)),('Friday from',(0,1),(1,1)),('Sunday from',(0,1),(3,1)),('Sunday to',(0,0),(3,0))):
    for m in (1,3):
        A=M[a][:47];T=M[t][:47]
        if m>1: L=[rng.choice(47,m,replace=False) for _ in range(40)];A=np.array([A[l].mean(0) for l in L]);T=np.array([T[l].mean(0) for l in L])
        s=st(A)-st(T);out=[]
        for lo,hi in ((0,60),(60,120),(120,240),(240,9999)):
            w=(T>=lo)&(T<hi)
            out.append(f'{lo}-{hi}: '+(f'same {100*np.mean(s[w]==0):.0f}%, one step {100*np.mean(abs(s[w])==1):.0f}%, more {100*np.mean(abs(s[w])>1):.0f}%' if w.sum()>200 else 'few tiles'))
        print(name,m,'cities |',' | '.join(out))
