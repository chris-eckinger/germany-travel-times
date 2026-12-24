# hours.py WORK : do the weights learnt on the whole day hold for a part of the day, and does the other direction work? (parts.c, and obs on the timetable turned round)
import sys
src=open(sys.argv[0].replace('hours','estimate')).read();i=src.index("def say(");exec(src[:src.index("org2=np.fromfile")]+src[i:src.index("\n",src.index("return z,ok,pl",i))+1])
def loadk(f,rec,k):
    n=240;T=np.empty((n,len(tar)),'f4');X=np.empty((n,nA),'f4')
    for p in range(4):
        d=np.memmap(f'{f}_{p}','<f4','r').reshape(-1,nA,rec)
        for q in range(60): a=np.array(d[q][:,2*k:2*k+2]);t=np.where(a[:,0]>=0,a[:,0],np.inf);T[4*q+p]=np.minimum.reduceat(t[AS]+AC,AO);X[4*q+p]=np.where(a[:,1]>0,a[:,1],np.nan)
    T[~np.isfinite(T)]=np.nan;return T,X
def seen(X): return np.flatnonzero(np.isfinite(X).mean(0)>.7)
def run(lab,trains,test,ob,k=32,lam=50):
    """trains: list of (T,X) stacked for learning; test: (T,X)"""
    al=np.isfinite(test[0]).mean(1)>.5;j=np.flatnonzero(te&al);P=np.full((len(j),len(tar)),np.nan,'f4');tj=np.flatnonzero(~te)
    for r in np.unique(treg):
        t=np.flatnonzero(treg==r);c=ob[reg[ob]==r]
        if len(c)<4: continue
        A=[];y=[]
        for T,X in trains: q=tj[(reg[org[tj]]!=r)&(np.isfinite(T[tj]).mean(1)>.5)];A.append(X[np.ix_(q,c)]);y.append(T[np.ix_(q,t)])
        A=np.concatenate(A);y=np.concatenate(y);g=np.isfinite(A).mean(0)>.7;m=np.nanmean(A[:,g],0)
        def full(a): a=a[:,g];w=np.nanmean(a-m,1,keepdims=True);return np.where(np.isnan(a),w+m,a)-m
        A=full(A);h=np.isfinite(A).all(1);A=A[h];y=y[h];ym=np.nanmean(y,0);y=np.where(np.isnan(y),ym,y)-ym;U,s,V=np.linalg.svd(A,full_matrices=False);q=min(k,len(s));P[:,t]=full(test[1][np.ix_(j,c)])@((V[:q].T*(s[:q]/(s[:q]**2+lam*len(A))))@(U[:,:q].T@y))+ym
    aw=reg[org[j]][:,None]!=treg[None];say(lab,P,test[0][j],aw);return P,j,aw
D=[loadk('pa',8,k) for k in range(4)];o0=seen(D[0][1]);nm=['whole day','6 to 10','10 to 16','16 to 20']
run('whole day, own weights',[D[0]],D[0],o0)
for k in(1,2,3):
    run(f'{nm[k]}: weights of the whole day',[D[0]],D[k],o0);run(f'{nm[k]}: own weights',[D[k]],D[k],seen(D[k][1]));run(f'{nm[k]}: one set learnt on all three parts',D[1:],D[k],o0)
run('whole day: the set learnt on the three parts',D[1:],D[0],o0)
al=np.isfinite(sum(d[0] for d in D)).mean(1)>.5;te&=al
for k in(32,80):
    q=[run(f'  part {i}, {k} patterns',D[1:],D[i],o0,k) for i in(1,2,3)];say(f'whole day as the mean of its three parts, {k}',(6*q[0][0]+9*q[1][0]+6*q[2][0])/21,D[0][0][q[0][1]],q[0][2])
R=loadk('or',2,0);run('to the place, own weights',[R],R,seen(R[1]))
y=np.flatnonzero(te);p=D[0][0][y];q=R[0][y];print('for scale: the picture "from" shown for "to": right',np.nanmean((np.digitize(p,B)==np.digitize(q,B))[np.isfinite(p+q)]).round(3))
