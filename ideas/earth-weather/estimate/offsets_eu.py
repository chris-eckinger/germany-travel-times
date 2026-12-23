# one correction per tile from 16 landmarks, tested on the places and tiles that took no part
import sys;sys.argv=['eofeu.py']
exec(open('eofeu.py').read())
gg,V,U=model(32,60);u=np.load('offs/order.npy');pick=np.load('offs/pick.npy');NN=len(u)
def big(d):return np.concatenate([np.fromfile(f'offs/D{d}{i}','<u2').reshape(-1,NN,4) for i in range(4)])
cu=cell[u];ex=np.zeros((2,16,NN),'f4')
for d,H in ((0,T),(1,F)):
    a=big(d)
    for j in range(16):
        e=a[j].astype('f4')@W/40-H[pick[j]][cu];bad=(a[j].astype('f4')@W/40>1300)|(H[pick[j]][cu]>1300);e[bad]=np.nan;ex[d,j]=e
import warnings;warnings.simplefilter('ignore')
def make(js):
    o=np.zeros(NN,'f4')
    for d in (0,1):o+=np.nan_to_num(np.nanmedian(ex[d][js],0))
    return o/2
at=np.searchsorted(u,fine);here=(at<NN)&(u[np.minimum(at,NN-1)]==fine);sel=sel&here;tp=fine[:nt];print('sample tiles',sel.sum())
E0=U[tc]@V[fc,1:].T+V[fc,0]+np.interp(dist(tc,fc),K,gg);x=Q;p=np.arange(nt-49);cities=np.arange(nt-49,nt)
for name,js,step in (('none',None,4),('4 landmarks',range(0,16,4),4),('8',range(0,16,2),4),('16',range(16),4),('16, steps of 2',range(16),2),('16, steps of 8',range(16),8)):
    if js is None:O=np.zeros(NN,'f4')
    else:O=np.clip(np.round(make(list(js))/step),-100,100)*step
    q=np.unique(O,return_counts=True)[1]/NN;kb=-(q*np.log2(q)).sum()*NN/8e3
    a=O[np.minimum(at,NN-1)];b=a[:nt] if (here[:nt]).all() else np.where(here[:nt],a[:nt],0);E=E0+a+b[:,None];h=st(E)==st(x);rr=np.random.default_rng(5);r=[]
    one=np.mean([h[j][sel&(x[j]<1300)].mean() for j in p if (sel&(x[j]<1300)).mean()>.3])
    for size in (8,25,49):
        l=[rr.choice(p,size,replace=False) for _ in range(40)];l=[(s,(x[s]<1300).all(0)&sel) for s in l];r.append(np.mean([(st(E[s].mean(0))==st(x[s].mean(0)))[m].mean() for s,m in l if m.mean()>.3]))
    m=(x[cities]<1300).all(0)&sel;c=(st(E[cities].mean(0))==st(x[cities].mean(0)))[m].mean();print(f'{name}: one {100*one:.1f} lists 8 25 49: '+' '.join('%.1f'%(100*v) for v in r)+f' ESN {100*c:.1f}, mean signed error ESN {(E[cities].mean(0)-x[cities].mean(0))[m].mean():.1f}, at best {kb:.0f} kB',flush=True)
np.save('offs/final.npy',np.clip(np.round(make(list(range(16)))/4),-100,100).astype('i1'))
