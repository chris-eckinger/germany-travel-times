# count.py OUT CLOCK : how many vehicles between two random residents? fewest at any speed, fewest within 1.25 times the quickest, and those of the quickest trip
import sys,glob,numpy as np
import warnings;warnings.filterwarnings("ignore","Mean of empty")
O,h=sys.argv[1:3];R=10;f=sorted(glob.glob(f'{O}/r{h}_?'));p=len(f);g=np.fromfile(O+'/goals','<i4',1)[0];s=np.fromfile(O+'/starts','<i4',1)[0]
a=np.empty((s,g,R),'i4')
for k,x in enumerate(f): a[k::p]=np.fromfile(x,'<i4').reshape(-1,g,R)
q=a[:,:,-1];ok=q<9999;print('reached within a day %.2f%%'%(100*ok.mean()),' last round still quicker %.2f%%'%(100*(a[:,:,-1]<a[:,:,-2]).mean()),' mean minutes, quickest',q[ok].mean().round())
def show(n,k,t=None):
    c=np.bincount(k[ok],minlength=R)[:R]/ok.sum();print(f'{n:28s} mean {k[ok].mean()+1:.2f} vehicles | exactly 1..: '+' '.join(f'{100*x:5.1f}' for x in c)+(f' | mean minutes {t[ok].mean():.0f}' if t is not None else ''))
    e=k.astype(float);e[~ok]=np.nan;m=np.nanmean(e,1)+1;print(' '*28,'per start: 10%% %.2f  half %.2f  90%% %.2f'%tuple(np.nanquantile(m,(.1,.5,.9))));return m
take=lambda k:np.take_along_axis(a,k[:,:,None],2)[:,:,0]
k=(a<9999).argmax(2);show('fewest, any speed',k,take(k))
for w in(1.1,1.25,1.5): k=(a<=(q*w)[:,:,None]).argmax(2);m=show(f'fewest within {w} x quickest',k,take(k))
k=(a<=q[:,:,None]).argmax(2);show('quickest',k,take(k))
for r in range(1,8): print(r,'vehicles at most: reached %.1f%%'%(100*(a[:,:,r-1]<9999).mean()),' as quick as the quickest (within 5 min) %.1f%%'%(100*((a[:,:,r-1]<=q+5)&ok).sum()/ok.sum()))
