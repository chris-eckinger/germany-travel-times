# storage.py FOLDER : a place's finished means in few bits, with the limits of the stored levels lying on the colour steps
import numpy as np,sys
S=sys.argv[1]+'/out/';L=lambda f:np.fromfile(S+f,'<u2').reshape(-1,19989,24)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
D=np.zeros(24);D[6:22]=1/16
def aligned(levels):  # every colour step gets levels in proportion to its width on the square-root scale, edges on the colour steps
    e=np.r_[0,B];w=np.diff(np.sqrt(e));n=np.maximum(1,np.floor(w/w.sum()*(levels-1))).astype(int)
    while n.sum()<levels-1:n[np.argmax(w/n)]+=1
    return np.concatenate([np.linspace(a,b,k+1)[:-1] for a,b,k in zip(e[:-1],e[1:],n)]+[[1440.]])
for d in '10':
    t=np.concatenate([L(f'ref{d}e'),L(f'ref{d}r')])@D
    for bits in (8,6,5,4):
        e=aligned(2**bits);c=np.clip(np.searchsorted(e,t,'left')-1,0,len(e)-2);q=(e[c]+e[c+1])/2
        rng=np.random.default_rng(2);bad=lambda a,b:f'{100*np.mean(step(a)!=step(b)):.2f}%'
        sets=[rng.choice(96,g,replace=False) for g in (3,8,47) for _ in range(10)]
        li=[bad(np.concatenate([t[i].mean(0) for i in sets[a:a+10]]),np.concatenate([q[i].mean(0) for i in sets[a:a+10]])) for a in (0,10,20)]
        w=np.ones(47)/47;res=[]
        for name,new in (('8 double',np.r_[np.full(8,2.),np.ones(39)]),('8 leave',np.r_[np.zeros(8),np.ones(39)]),('8 stay',np.r_[np.ones(8),np.zeros(39)]),('3 stay',np.r_[np.ones(3),np.zeros(44)])):
            new=new/new.sum();res.append(name+' '+bad(new@t[:47],w@t[:47]+(new-w)@q[:47]))
        print('direction',d,bits,'bits | one place',bad(t,q),'| lists of 3, 8, 47',*li,'| changed list of 47:',', '.join(res))
