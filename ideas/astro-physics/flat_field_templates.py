# Idea 14, second step: pattern plus a few templates, fitted on 256 exact tiles that are
# 60 to 150 min away on the old map (near) or anywhere (far). Rounded: templates, scaled to twice their usual size, in steps of 20 min.
import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
L=lambda k,d:(np.fromfile(f'lab/v{k}{d}','<u2').reshape(-1,19989,24)@D).astype('f4')
M={(k,d):L(k,d) for k in (0,1,3) for d in (0,1)};N=len(M[0,0]);ok=lambda a,b:100*np.mean(st(a)==st(b));g=lambda v:f'{np.mean(v):.1f} ({np.min(v):.1f})'
for name,a,t in (('direction',(0,0),(0,1)),('Friday to',(0,0),(1,0)),('Friday from',(0,1),(1,1)),('Sunday to',(0,0),(3,0)),('Sunday from',(0,1),(3,1))):
    A,T=M[a],M[t];F=T-A;rng=np.random.default_rng(1);r={}
    for fold in np.array_split(rng.permutation(N),6):
        tr=np.setdiff1d(np.arange(N),fold);P=np.median(F[tr],0);X=np.clip(F[tr]-P,-120,120);U,s,V=np.linalg.svd(X,full_matrices=False);S=s/np.sqrt(len(tr)*19989)*2
        for where in ('near','far'):
            n=256
            for p in fold:
                q=np.where((A[p]>=60)&(A[p]<150))[0] if where=='near' else np.arange(19989)
                if len(q)<20: r.setdefault('too few',[]).append(0);continue
                c=rng.choice(q,min(n,len(q)),replace=False);n=len(c)
                e=(F[p]-P)[c]
                r.setdefault('old',[]).append(ok(A[p],T[p]));r.setdefault('pattern',[]).append(ok(A[p]+P,T[p]))
                r.setdefault(f'number, {where}',[]).append(ok(A[p]+P+np.median(e),T[p]))
                for k in (4,12):
                    W=np.vstack([np.ones(19989),V[:k]*np.sqrt(19989)]);G=W[:,c];pr=np.r_[1/900,(len(tr)*19989)/s[:k]**2]
                    w=np.ones(n)
                    for _ in range(5):
                        x=np.linalg.solve((G*w)@G.T/100+np.diag(pr),(G*w)@e/100);w=1/np.maximum(1,np.abs(e-x@G)/10)
                    r.setdefault(f'{k} templates, {where}',[]).append(ok(A[p]+P+x@W,T[p]))
                    if k==12: r.setdefault(f'12 in steps of 20 min, {where}',[]).append(ok(A[p]+P+x[0]+x[1:]@(np.round(V[:k]*np.sqrt(19989)*S[:k,None]/20)*20/S[:k,None]),T[p]))
    print(name,' | '.join(f'{k} {len(v) if k=="too few" else g(v)}' for k,v in r.items()),flush=True)
