# lists out of the results r0.txt, r1.txt, r2.txt of all_lines.c
import numpy as np,pickle
from scipy.stats import spearmanr
import sys;W=sys.argv[1]
L=pickle.load(open(W+'lines.pkl','rb'))
R=np.array(sorted([list(map(float,x.split())) for i in range(3) for x in open(W+f'r{i}.txt') if len(x.split())==6]));top=R[R[:,0]<900]
print(len(R),'lines; share against loss, rank order: %.2f'%spearmanr(top[:,2],top[:,3])[0])
f=lambda r:f"{L[int(r[1])][1][:26]:26} {L[int(r[1])][2]:9} trips {L[int(r[1])][3]:5} used {100*r[2]:.2f}%, all +{r[3]:.3f} min, users +{r[3]/r[2]:.0f} min, worst start +{r[4]:.0f}, {int(r[5])}"
print('MOST MISSED');[print(f(r)) for r in top[np.argsort(-top[:,3])][:14]]
print('MUCH USED, HARDLY MISSED');t=top[:200];[print(f(r)) for r in t[np.argsort(t[:,3]/t[:,2])][:10]]
print('LITTLE USED, SORELY MISSED');t=top[250:];[print(f(r)) for r in t[np.argsort(-t[:,3])][:12]]
print('minutes per user, 5 25 50 75 95:',np.percentile(top[:,3]/top[:,2],[5,25,50,75,95]).round(1))
