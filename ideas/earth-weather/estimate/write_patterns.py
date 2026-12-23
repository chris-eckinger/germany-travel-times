# writes the patterns for the page: from.bin / to.bin (tile side for one direction), places.bin (place side, one stream per region), about.json
import sys,json,zlib,struct,os
out=sys.argv[1];r=int(sys.argv[2]);sys.argv=['eofeu.py']
exec(open('eofeu.py').read())
gg,V,U=model(r,60);m=V[:,0].copy()
C_=np.linalg.cholesky(np.cov(U[ok].T)+1e-9*np.eye(r));u=U@np.linalg.inv(C_).T;w=V[:,1:]@C_;_,_,R=np.linalg.svd(w[ok][::5],full_matrices=False);u=u@R.T;w=w@R.T;sg=w[ok].std(0)
S=2.0;qw=np.clip(np.round(w/S),-1200,1200).astype(int);qu=np.clip(np.round(u*sg/S),-1200,1200).astype(int);qm=np.clip(np.round(m/2),-3000,3000).astype(int)   # u*w = (qu*S/sg)*(qw*S)
good=(F<1300).mean(0)>.5
print('cells that count',good.mean(),'share clipped',(np.abs(qw)==1200).mean(),(np.abs(qu)==1200).mean())
cm=np.fromfile('cellmap.bin','<i4');cr=np.fromfile('cellreg.bin','<i4');at=np.full(max(cm.max(),keep.max())+1,-1);at[keep]=np.arange(n);mine=at[cm];regs=[int(q) for q in np.unique(cr[mine>=0])]
rows=np.concatenate([np.where(cr==q)[0] for q in regs]);my=mine[rows];has=(my>=0)&good[np.maximum(my,0)]
def planes(a):                                             # differences to the cell before, zigzag, low bytes then high bytes
    d=np.diff(a,prepend=0);z=((d<<1)^(d>>31)).astype(np.uint32);return (z&255).astype('u1').tobytes()+(z>>8).astype('u1').tobytes()
def container(path,streams):
    head=64+40*len(streams);body=b'';dirs=b''
    for k,raw in streams.items():
        c=zlib.compress(raw,9);body+=b'\0'*((8-(head+len(body))%8)%8);dirs+=k.encode().ljust(24,b'\0')+struct.pack('<BBHIII',1,0,0,len(raw),head+len(body),len(c));body+=c
    open(path,'wb').write(b'GTTDATA1'+struct.pack('<III',head,len(streams),1)+b'patterns'.ljust(44,b'\0')+dirs+body);return os.path.getsize(path)
g=lambda a:np.where(has[:,None] if a.ndim>1 else has,a[np.maximum(my,0)],0)
W_,U_,M_=g(qw),g(qu),g(qm);os.makedirs(out,exist_ok=True)
flag=has.astype('u1').tobytes()
side=lambda A:b''.join(planes(A[:,k]) for k in range(r))
print('from',container(out+'/from.bin',{'has':flag,'mean':planes(M_),'side':side(W_)}),'to',container(out+'/to.bin',{'has':flag,'side':side(U_)}))
pos=0;starts=[];own=0
for q in regs:                                             # the place side: only the region of a place is loaded
    c=int((cr[rows]==q).sum());s=slice(pos,pos+c);starts.append(pos);pos+=c
    own+=container(f'{out}/place-from-{q}.bin',{'side':side(U_[s])})+container(f'{out}/place-to-{q}.bin',{'mean':planes(M_[s]),'side':side(W_[s])})
print('place side',own,'in',2*len(regs),'files')
json.dump({'patterns':r,'scale':[float(S*S/x) for x in sg],'meanStep':2,'curveKilometres':K.tolist(),'curveMinutes':[float(x) for x in gg],'regions':regs,'starts':starts,'cells':pos,'hours':[.1]*4+[.2/6]*6+[.1]*4},open(out+'/about.json','w'))
