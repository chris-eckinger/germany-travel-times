"""Do walks go missing between two editions? Meters per square of 25 km, like the inflow meters of water districts.
   python3 walkmeter.py OLD NEW [country ...]     (two commits; run in the repository folder)
   1. between stops: walks between two stops that both editions know at the same place; which are gone?
   2. from the tiles: tiles that both editions know; which lost every walk, and how much longer is the walk to the nearest stop?"""
import sys,subprocess,tempfile,os,json,numpy as np
sys.path.insert(0,'prep')
from container import read_container
from multiprocessing import Pool
def sh(c,p):
    r=subprocess.run(['git','show',f'{c}:{p}'],capture_output=True); return None if r.returncode else r.stdout
def rd(c,p):
    b=sh(c,p)
    if b is None: return None
    with tempfile.NamedTemporaryFile(suffix='.bin') as f: f.write(b); f.flush(); return read_container(f.name)[1]
def square(la,lo):
    row=np.floor(la*111.2/25).astype(np.int64); return row*1000+np.floor((lo+40)*111.2*np.cos(np.radians((row+.5)*25/111.2))/25).astype(np.int64)
def walks(c,k):
    s,f=rd(c,f'country-data/{k}/built/stations.bin'),rd(c,f'country-data/{k}/tiles/footpaths.bin')
    if s is None or f is None: return None
    la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7; key=np.round(la*1e4).astype(np.int64)*10**7+np.round((lo+40)*1e4).astype(np.int64)
    a=np.repeat(np.arange(len(la)),np.diff(f['footpath_offsets'].astype(np.int64))); o,n=s['name_offsets'],s['names_utf8'].tobytes()
    return la,lo,key,a,f['footpath_targets'].astype(np.int64),f['footpath_seconds'].astype(int),lambda i:n[o[i]:o[i+1]].decode('utf8','replace')
def tiles(c,k):
    j=sh(c,f'country-data/{k}/tiles/tiles.json'); P=[]
    if j is None: return None
    for g in json.loads(j)['groups'].values():
        for p in g['parts']:
            d=rd(c,f"country-data/{k}/tiles/{p['file']}")
            if d is None: return None
            at=d['access_offsets'].astype(np.int64); n=np.diff(at); best=np.full(len(n),65535); np.minimum.at(best,np.repeat(np.arange(len(n)),n),d['access_seconds'].astype(int))
            P.append((d['h3_high'].astype(np.uint64)<<np.uint64(32)|d['h3_low'].astype(np.uint64),n,best,d['latitude_e7']/1e7,d['longitude_e7']/1e7,(d['population'] if 'population' in d else np.ones(len(n))).astype(float)))
    return [np.concatenate(x) for x in zip(*P)]
def pairs(W):
    u,i=np.unique(np.stack([W[2][W[3]],W[2][W[4]]],1),axis=0,return_index=True); return u,i
def lost_pairs(A,B,drop=None):
    """share of walks gone per square, among stops that both know"""
    ua,ia=pairs(A); ub,ib=pairs(B)
    if drop is not None: ub=ub[~(drop[B[3][ib]]|drop[B[4][ib]])]
    both=np.isin(ua[:,0],B[2])&np.isin(ua[:,1],B[2])&(ua[:,0]!=ua[:,1]); ua,ia=ua[both],ia[both]
    al=np.r_[ua,ub]; _,inv=np.unique(al,axis=0,return_inverse=True); inv=inv.ravel(); have=np.zeros(inv.max()+1,bool); have[inv[len(ua):]]=1; gone=~have[inv[:len(ua)]]
    sq=square(A[0][A[3][ia]],A[1][A[3][ia]]); u,r=np.unique(sq,return_inverse=True); n=np.bincount(r); g=np.bincount(r,gone); return u,n,g,gone,ia
def one(t):
    old,new,k=t; A,B=walks(old,k),walks(new,k); out=[]
    if A is None or B is None: return k,['not in both']
    u,n,g,gone,ia=lost_pairs(A,B); ok=n>=30
    out.append(f'between stops: {len(gone)} walks known to both, {100*gone.mean():.2f}% gone; squares with 30 or more: {ok.sum()}, worst five '+' '.join(f'{100*x:.0f}%' for x in np.sort((g/n)[ok])[::-1][:5]))
    for z in [z for z in np.argsort(-(g/n)*ok)[:4] if ok[z] and g[z]/n[z]>=.2]:
        m=square(A[0][A[3][ia]],A[1][A[3][ia]])==u[z]; i=ia[m&gone][:2]; out.append(f'   LOOK {int(g[z])} of {n[z]} gone, e.g. '+'; '.join(f'{A[6](A[3][x])} - {A[6](A[4][x])} {A[5][x]} s' for x in i))
    # planted: every walk within 12 km of a stop gone
    rng=np.random.default_rng(5); top=[]
    for c in rng.choice(len(B[0]),12):
        near=np.hypot((B[0]-B[0][c])*111.2,(B[1]-B[1][c])*111.2*np.cos(np.radians(B[0][c])))<12; _,n2,g2,_,_=lost_pairs(A,B,near); s=(g2/n2)[n2>=30]; here=(g/n)[n>=30]; top.append((s.max() if len(s) else 0)-(here.max() if len(here) else 0)>.1 or (len(s)>0 and (s>.5).sum()>(here>.5).sum()))
    out.append(f'   planted, 12 km without walks: {sum(top)} of 12 would be named')
    T,U=tiles(old,k),tiles(new,k)
    if T and U:
        _,i,j=np.intersect1d(T[0],U[0],return_indices=True); empty=(T[2][i]<65535)&(U[2][j]==65535); d=np.where((T[2][i]<65535)&(U[2][j]<65535),U[2][j]-T[2][i],0); p=T[5][i]
        sq=square(T[3][i],T[4][i]); u,r=np.unique(sq,return_inverse=True); pop=np.bincount(r,p); far=np.bincount(r,p*((d>300)|empty)); ok=pop>=2000; sh_=(far/np.maximum(pop,1))[ok]
        out.append(f'from tiles: {len(i)} tiles in both, {int(empty.sum())} lost every walk, residents whose nearest stop is over 5 min farther: {100*far.sum()/max(1,pop.sum()):.2f}%; worst squares '+' '.join(f'{100*x:.0f}%' for x in np.sort(sh_)[::-1][:4]))
        for z in np.argsort(-far)[:5]:
            if far[z]>=1000: q=np.flatnonzero((r==z)); w=q[np.argmax((p*((d>300)|empty))[q])]; out.append(f'   LOOK {far[z]:.0f} of {pop[z]:.0f} residents, e.g. at {T[3][i][w]:.3f}, {T[4][i][w]:.3f}: {T[2][i][w]} -> {U[2][j][w]} s')
    return k,out
if __name__=='__main__':
    old,new,*only=sys.argv[1:]; K=only or sorted({l.split('/')[1] for l in subprocess.run(['git','ls-tree','-r','--name-only',new,'country-data'],capture_output=True,text=True).stdout.split() if l.endswith('tiles/footpaths.bin')})
    with Pool(3) as P:
        for k,o in P.imap(one,[(old,new,k) for k in K]): print('##',k); print('\n'.join(o),flush=True)
