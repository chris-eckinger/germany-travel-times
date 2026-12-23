from fit import *
import struct
okq=okp&((F<1300).mean(0)>.9)
nf=20207;rd=lambda p,k:np.concatenate([np.fromfile(f'eof/{p}{i}','<u2').reshape(-1,nf,4) for i in range(k)]).astype('f4')@W/40
fine=np.loadtxt('eof/fine').astype(int);L0,L1,Q=rd('L0',2),rd('L1',2),rd('Q',3);fc=cell[fine]
N=len(cell);b=open('in/tiles.bin','rb').read();o1=264+0
la=np.frombuffer(b,'<i4',N,264)/1e7;o2=(264+4*N+7)//8*8
for o2 in (264+4*N,(264+4*N+7)//8*8):
    lo=np.frombuffer(b,'<i4',N,o2)/1e7
    if 5<lo.min()<lo.max()<16:break
print('lat',la.min(),la.max(),'lon',lo.min(),lo.max())
C=68890;K_=256;r=open('hub.bin','rb').read();o=0
def take(t,k):
    global o;a=np.frombuffer(r,t,k,o);o+=a.nbytes;return a
hla,hlo=take('<f4',C),take('<f4',C);tab=take('u1',K_*K_).reshape(K_,K_)*4.;G=take('<u2',2*C).reshape(2,C);A=(take('u1',2*C).reshape(2,C)/4.)**2;assert o==len(r)
def near(t):
    out=[]
    for i in range(0,len(t),1000):out.append(np.argmin((la[t[i:i+1000],None]-hla)**2+((lo[t[i:i+1000],None]-hlo)*.63)**2,1))
    return np.concatenate(out)
hf=near(fine)
def hub(src,sc,dst,dc):
    E=np.zeros((len(src),len(dst)),'f4')
    for i,(s,c) in enumerate(zip(src,sc)):
        via=np.minimum(A[0,c]+tab[G[0,c]],A[1,c]+tab[G[1,c]]);e=np.minimum(via[G[0,dc]]+A[0,dc],via[G[1,dc]]+A[1,dc])
        E[i]=np.minimum(e,np.hypot((la[dst]-la[s])*111.2,(lo[dst]-lo[s])*111.2*np.cos(np.radians(la[s])))*16.625)
    return E
hl=near(land[:100]);nt=len(test);sel=np.r_[np.zeros(nt,bool),np.ones(20000,bool)]&(Q<1300).all(0)
def rep_(nm,E,dt,dp):
    for k,e in ((nm,E),(nm+' + offsets',E+dt+dp[:,None])):
        e,x=e[:,sel],Q[:,sel];h=st(e)==st(x);one=np.abs(st(e)-st(x))<=1;r2=np.random.default_rng(3);i=np.arange(160,nt);l=[(st(e[j].mean(0))==st(x[j].mean(0))).mean() for j in [r2.choice(160,8,replace=False) for _ in range(60)]]
        print(f'{k:34s} one {100*h[:160].mean():.1f} within one step {100*one[:160].mean():.1f} worst place {100*h[:160].mean(1).min():.0f} middle error {np.median(np.abs(e-x)[:160]):.0f} | '+' '.join('%s %.0f'%(n_,100*h[:160][(x[:160]>=a)&(x[:160]<b_)].mean()) for n_,a,b_ in(('<1h',0,60),('1-2h',60,120),('2-4h',120,240),('4-6h',240,360),('>6h',360,1300)))+f' | list of 8 {100*np.mean(l):.1f} worst {100*min(l):.0f} | ESN 47 {100*(st(e[i].mean(0))==st(x[i].mean(0))).mean():.1f}',flush=True)
H=hub(test,hf[:nt],fine,hf);HL1=hub(land[:100],hl,fine,hf);HL0=hub(land[:100],hl,test,hf[:nt])
rep_('hub file 256',H,np.median(L1-HL1,0),np.median(L0[:,:nt]-HL0,0))
dp=np.median(L0-T[:100][:,fc],0)[:nt];dt=np.median(L1-F[:100][:,fc],0)
D=F[:,lc];D=(D+T[:,lc])/2;D=(D+D.T)/2;w,V=np.linalg.eigh(D);k=np.argsort(-np.abs(w))
for r_ in (16,32):
    U=V[:,k[:r_]];Pv=F.T@U/w[k[:r_]];rep_(f'{r_} plain patterns (their way)',(Pv[tc]*w[k[:r_]])@Pv[fc].T,dt,dp)
for r_ in (16,32):
    z=np.load(f'eof/m{r_}_60.npz');gg,V,U=z['g'],z['V'],z['U'];rep_(f'{r_} patterns, this note',U[tc]@V[fc,1:].T+V[fc,0]+np.interp(dist(tc,fc),K,gg),dt,dp)
E=U[tc]@V[fc,1:].T+V[fc,0]+np.interp(dist(tc,fc),K,gg)+dt+dp[:,None];H2=H+np.median(L1-HL1,0)+np.median(L0[:,:nt]-HL0,0)[:,None]
rep_('middle of both',(E+H2)/2,0,np.zeros(nt))
