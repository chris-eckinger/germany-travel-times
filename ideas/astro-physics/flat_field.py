import numpy as np,struct
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
b=open('in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
for e in range(n):
    a=64+40*e;nm=b[a:a+24].rstrip(b'\0').decode();c,f=struct.unpack_from('<II',b,a+28)
    if 'e7' in nm:o[nm]=np.frombuffer(b,'<i4',c,f)/1e7
V=np.array(open('lab/views.txt').read().split(),int);pla,plo=o['latitude_e7'][V],o['longitude_e7'][V];km=np.hypot((pla[:,None]-pla)*110.6,(plo[:,None]-plo)*70)
L=lambda k,d:(np.fromfile(f'lab/v{k}{d}','<u2').reshape(-1,19989,24)@D).astype('f4')
M={(k,d):L(k,d) for k in (0,1,3) for d in (0,1)};N=len(V);E=np.arange(47);R=np.arange(47,N);rng=np.random.default_rng(3)
g=lambda v:f'{100*np.mean(v):.1f} ({100*np.min(v):.1f})';ok=lambda a,b:np.mean(st(a)==st(b))
def test(name,A,T):
    F=T-A
    for nm,P in (('cities',E),('random',R)):
        r={k:[] for k in ('as it is','own offset','pattern 8','pattern 8 near','pattern 40','pattern 40 median','pattern 40+offset')}
        for p in P:
            far=np.where(km[p]>5)[0];s=rng.permutation(far);w=np.argsort(km[p][far])[:8];c=rng.choice(19989,64)
            r['as it is'].append(ok(A[p],T[p]));r['own offset'].append(ok(A[p]+np.median(F[p][c]),T[p]))
            r['pattern 8'].append(ok(A[p]+F[s[:8]].mean(0),T[p]));r['pattern 8 near'].append(ok(A[p]+F[far[w]].mean(0),T[p]))
            f=F[s[:40]].mean(0);r['pattern 40'].append(ok(A[p]+f,T[p]));m=np.median(F[s[:40]],0);r['pattern 40 median'].append(ok(A[p]+m,T[p]));r['pattern 40+offset'].append(ok(A[p]+f+np.median((F[p]-f)[c]),T[p]))
        print(name,nm,'|',' | '.join(f'{k} {g(v)}' for k,v in r.items()))
    r=[[],[]]
    for _ in range(40):
        l=rng.choice(E,8,replace=False);s=rng.permutation(np.setdiff1d(np.arange(N),l))[:40];a,t=A[l].mean(0),T[l].mean(0);r[0].append(ok(a,t));r[1].append(ok(a+np.median(F[s],0),t))
    print(name,'list of 8 cities | as it is',g(r[0]),'| pattern 40 median',g(r[1]))
test('to -> from',M[0,0],M[0,1]);test('from -> to',M[0,1],M[0,0])
for k,nm in ((1,'Friday'),(3,'Sunday')):
    for d in (0,1): test(f'weekday -> {nm} {"to from".split()[d]}',M[0,d],M[k,d])
