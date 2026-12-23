from fit import *
okq=okp&((F<1300).mean(0)>.9);a=cp*okq/(cp*okq).sum()
nf=20207;rd=lambda p,k:np.concatenate([np.fromfile(f'eof/{p}{i}','<u2').reshape(-1,nf,4) for i in range(k)]).astype('f4')@W/40
fine=np.loadtxt('eof/fine').astype(int);L0=rd('L0',2);fc=cell[fine];dp=np.median(L0-T[:100][:,fc],0)[:len(test)]
z=np.load('eof/m32_60.npz');gg,V,U=z['g'],z['V'],z['U'];E=U[tc]@V[:,1:].T+V[:,0]+np.interp(dist(tc,np.arange(n)),K,gg)+dp[:,None]
sc=lambda e,x:100*(st(e)==st(x))@a
for nm,sets in (('ESN 47',[np.arange(160,207)]*20),('random 25',[rng.choice(160,25,replace=False) for _ in range(20)]),('random 8',[rng.choice(160,8,replace=False) for _ in range(30)])):
    o={}
    for S_ in sets:
        p=rng.permutation(S_);x=SF[p].mean(0);m=len(p)
        for k in (0,4,8,16,24):
            if k>=m:continue
            o.setdefault(k,[]).append((sc((SF[p[:k]].sum(0)+E[p[k:]].sum(0))/m,x),sc(E[p].mean(0)+(SF[p[:k]]-E[p[:k]]).mean(0) if k else E[p].mean(0),x)))
    print(nm,' '.join(f'exact {k}: mixed {np.mean([q[0] for q in v]):.1f} (worst {min(q[0] for q in v):.1f}), corrected {np.mean([q[1] for q in v]):.1f};' for k,v in o.items()))
