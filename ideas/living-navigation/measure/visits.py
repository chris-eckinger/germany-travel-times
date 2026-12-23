# ranking: does a weight that falls with the square of the time say anything the planned measures do not?
from lib import *
from scipy.stats import spearmanr
first=NA+NT; pop=np.fromfile(S+'/colpop.i32',np.int32)[first:].astype(float); R,_=rows(); T=np.maximum(overall(R)[:,first:],10); ok=np.arange(NT)
M={'gravity, half-life 20 min':(pop*.5**(T/20)).sum(1),'residents within 30 min':(pop*(T<=30)).sum(1),'within 45 min':(pop*(T<=45)).sum(1),'mean time':-(pop*T).sum(1)/pop.sum(),'one over time squared':(pop/T**2).sum(1)}
for who,idx in (('240 random tiles',np.arange(NT)),('512 big stations',np.arange(NT,NT+512))):
    print(who); 
    for a in M: print(f'  {a:28s}',' '.join(f'{spearmanr(M[a][idx],M[b][idx])[0]:.2f}' for b in M))
    for n,w in (('gravity',pop*.5**(T/20)),('squared',pop/T**2)):
        w=w[idx]; tot=w.sum(1); print(f'  {n}: share of the score from beyond 1, 2, 4 h (middle place):',' '.join(f'{100*np.median((w*(T[idx]>h*60)).sum(1)/tot):.0f}%' for h in (1,2,4)))
print('tiles with fewer than 1000 residents within 45 min:',f"{100*(M['within 45 min'][:NT]<1000).mean():.0f}%")
