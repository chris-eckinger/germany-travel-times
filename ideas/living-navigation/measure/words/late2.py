"""The last trip home: the departure before the longest gap of the night (20:00 to 4:00). Reads late.bin (late.c). No trip before 6:00 counts as home at 6:30."""
import numpy as np,sys
M=265; f=lambda h:'%d:%02d'%(int(h)%24,round(h%1*60)%60)
def cliff(B):
    """B: pairs x moments, minutes. The last moment before the greatest jump of the arrival at home, that jump, and the mean by day."""
    L=B.astype(np.int32); day=L[:,:144].mean(1); A=np.minimum(L+5*np.arange(M),22*60+30); J=np.diff(A,axis=1)[:,143:240]; k=J.argmax(1); return 8+(143+k)/12,J.max(1),day,L[np.arange(len(L)),143+k]
if __name__=='__main__':
    B=np.fromfile('late.bin','<i2').reshape(20,20000,M); g,h=np.nonzero((B[:,:,:144].mean(2)>=30)&(B[:,:,:144].mean(2)<120)); last,jump,day,at=cliff(B[g,h]); r=np.random.default_rng(1)
    for a,b in ((30,60),(60,90),(90,120),(30,120)):
        w=(day>=a)&(day<b); s=np.sort(last[w]); print(a,b,w.sum(),'pairs | last trip: tenth %s quarter %s half %s three quarters %s'%tuple(f(s[int(p*len(s))]) for p in (.1,.25,.5,.75)),'| then home later by: tenth %.0f half %.0f min'%(np.percentile(jump[w],10),np.median(jump[w])),'| over 2 h: %.0f%%'%(100*(jump[w]>120).mean()),'| the last trip itself at most 30 min longer than by day %.0f%%, 60 min %.0f%%'%(100*(at[w]<=day[w]+30).mean(),100*(at[w]<=day[w]+60).mean()))
    d=[];real=jump>=120
    for k in range(20):
        w=np.flatnonzero((g==k)&real); w=w[np.argsort(day[w]+r.random(len(w))*3)]; d.append(np.abs(np.diff(last[w])))
    d=np.concatenate(d); print('same goal, equally far by day, both with a gap of 2 h or more: last trip differs by over 30 min in %.0f%%, over 1 h in %.0f%%, over 2 h in %.0f%%'%tuple(100*(d>x).mean() for x in (.51,1.01,2.01)),'| pairs with such a gap %.0f%%'%(100*real.mean())); print('explained by the time by day: %.2f'%np.corrcoef(day[real],last[real])[0,1]**2)
