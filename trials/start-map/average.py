"""average.py WORK: the average of every large tile over all destinations (at most 24 h each) and the share of destinations over 24 h, for make_file.py."""
import numpy as np,sys
W=sys.argv[1]+'/';T=len(np.load(W+'large.npy'));N=int(np.fromfile(W+'dest.places','i4',1)[0]);r=[np.fromfile(W+f'r.{k}','u2').reshape(-1,T) for k in range(3)];assert [len(x) for x in r]==[len(range(k,N,3)) for k in range(3)],'destinations are missing'
P=np.zeros((8,T));cap=np.zeros(T);n=np.zeros(8)
for i in range(N):v=np.minimum(r[i%3][i//3],14400).astype('f4')/10;P[i*8//N]+=v;n[i*8//N]+=1;cap+=v>=1439.9
P/=np.maximum(n,1)[:,None];m=(P*n[:,None]).sum(0)/N;cap/=N;np.save(W+'mean.npy',m.astype('f4'));np.save(W+'cap.npy',cap.astype('f4'));print('average, minutes: least, middle, most',np.percentile(m,[0,50,100]).round(),'| over 24 h to almost everyone %.1f%%'%(100*(cap>.995).mean()))
