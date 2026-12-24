import sys
src=open(sys.argv[0].replace('few','estimate')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
from scipy.linalg import qr
tr=np.flatnonzero(~te&alive);j=np.flatnonzero(te)
g=np.isfinite(O[tr]).mean(0)>.85;C=np.flatnonzero(g);m=np.nanmean(O[tr][:,C],0)
def full(a): a=a[:,C];w=np.nanmean(a-m,1,keepdims=True);return np.where(np.isnan(a),w+m,a)-m
A=full(O[tr]);Z=full(O[j]);print('stops to choose from',len(C),'places learnt',len(tr))
U,s,V=np.linalg.svd(A,full_matrices=False)
def judge(lab,cols,lam):
    P=np.empty((len(j),len(tar)),'f4')
    for r in np.unique(treg):
        t=np.flatnonzero(treg==r);q=reg[org[tr]]!=r
        y=Y[tr[q]][:,t];ym=np.nanmean(y,0);y=np.where(np.isnan(y),ym,y)-ym;a=A[q][:,cols];am=a.mean(0);a=a-am
        W=np.linalg.solve(a.T@a+lam*len(a)*np.eye(len(cols)),a.T@y);P[:,t]=(Z[:,cols]-am)@W+ym
    return say(lab,P,Yt,aw)
rg=np.random.default_rng(3)
for k in (10,20,40,80,160,320):
    r=min(k,150);M=(V[:r].T)@V[:r] if k>r else V[:r]
    _,_,p=qr(M,pivoting=True,mode='economic')
    judge(f'{k} stops chosen by QR',p[:k],30);judge(f'{k} stops at random',rg.choice(len(C),k,replace=False),30)
judge('all stops',np.arange(len(C)),30)
p80=qr(V[:80],pivoting=True,mode='economic')[2][:80];print('spread of the 80 over regions',np.bincount(reg[ob[C[p80]]].astype(int)))
print('patterns of the whole country instead of the own region, rounded and packed')
def country(k,step,lam=50):
    P=np.empty((len(j),len(tar)),'f4');size=0
    for r in np.unique(treg):
        t=np.flatnonzero(treg==r);q=reg[org[tr]]!=r;sc=s[:k]/np.sqrt(len(A));F=U[q][:,:k]*s[:k]/sc;y=Y[tr[q]][:,t];ym=np.nanmean(y,0);y=np.where(np.isnan(y),ym,y);f0=F.mean(0);F=F-f0;ym=y.mean(0)
        co=np.linalg.solve(F.T@F+lam*np.diag(len(F)/sc**2),F.T@(y-ym));ym=ym-f0@co
        if step:
            qB=np.round(co/step).astype('i2');co=qB*np.float32(step);ym=np.round(ym);o=np.lexsort((xt[t,1],xt[t,0]//6));size+=len(lzma.compress(np.diff(qB[:,o],axis=1,prepend=0).astype('i2').tobytes()+np.diff(ym[o],prepend=0).astype('i2').tobytes(),preset=9))
        P[:,t]=(Z@(V[:k].T/sc))@co+ym
    return P,size
for k,step in ((16,2),(32,None),(32,2),(48,2),(80,None),(80,2),(80,3),(160,2)):
    P,z=country(k,step);z+=V[:k].size if step else 0;z0,ok,_=say(f'{k} country patterns, step {step}, {z/1e6:.2f} MB',P,Yt,aw);u=z0&(Yt<360);print('      under 6 h',ok[u].mean().round(3))
for k,step in ((32,2),(80,2)):
    P,z=model2(k,50,step);z0,ok,_=say(f'for comparison: {k} patterns per region, {z/1e6:.2f} MB',P,Yt,aw);u=z0&(Yt<360);print('      under 6 h',ok[u].mean().round(3))
print('patterns chosen by the tiles (reduced-rank regression): all border stops go in, few patterns come out')
def target(k,step,lam=30,bits=8,scope='country'):
    P=np.empty((len(j),len(tar)),'f4');size=0;rs=reg[ob[C]]
    for r in np.unique(treg):
        t=np.flatnonzero(treg==r);q=reg[org[tr]]!=r;c=np.arange(len(C)) if scope=='country' else np.flatnonzero(rs==r)
        if len(c)<4: c=np.arange(len(C))
        y=Y[tr[q]][:,t];ym=np.nanmean(y,0);y=np.nan_to_num(np.where(np.isnan(y),ym,y)-ym);a=A[q][:,c];am=a.mean(0);a=a-am
        K=a@a.T;al=np.linalg.solve(K+lam*len(a)*np.eye(len(a)),y);fit=K@al;u,d,v=np.linalg.svd(fit,full_matrices=False);kk=min(k,len(d))
        I=a.T@(al@v[:kk].T);co=v[:kk];n0=np.sqrt(len(a));g=d[:kk]/n0;I=I/g;co=co*g[:,None]          # inputs: stops x k, outputs: k x tiles in minutes
        if step:
            qB=np.round(co/step).astype('i2');co=qB*np.float32(step);ym=np.round(ym);o=np.lexsort((xt[t,1],xt[t,0]//6))
            size+=len(lzma.compress(np.diff(qB[:,o],axis=1,prepend=0).astype('i2').tobytes()+np.diff(np.nan_to_num(ym[o]),prepend=0).astype('i2').tobytes(),preset=9))
            m0=np.abs(I).max(0)/(2**(bits-1)-1);iq=np.round(I/m0);I=iq*m0;size+=len(lzma.compress(iq.astype('i1').tobytes(),preset=9))
        P[:,t]=(Z[:,c]-am)@I@co+ym
    return P,size
for sc,k,step in (('country',16,2),('country',32,None),('country',32,2),('country',32,3),('country',80,2),('own region',16,2),('own region',32,2)):
    P,z=target(k,step,scope=sc);z0,ok,_=say(f'{sc}: {k} patterns, step {step}, {z/1e6:.2f} MB',P,Yt,aw);u=z0&(Yt<360);print('      under 6 h',ok[u].mean().round(3))
print('the same with a coarser stop table')
for sc,k,bits in (('country',16,5),('country',16,4),('country',24,5),('country',24,4),('country',32,5),('country',32,4),('own region',16,5),('own region',24,5)):
    P,z=target(k,2,bits=bits,scope=sc);z0,ok,_=say(f'{sc}: {k} patterns, stop table {bits} bits, {z/1e6:.2f} MB',P,Yt,aw);u=z0&(Yt<360);print('      under 6 h',ok[u].mean().round(3))
