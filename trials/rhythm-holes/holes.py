"""Holes in the rhythm: a direction (stop to next stop, one kind of vehicle) runs every h minutes, one departure is left out, and another kind of day has exactly that one.
A trip of the other day counts as missing here if at least 80% of its rides fill such holes (and at least 3)."""
import sys,os,glob,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","planned-changes")]
import gaps
KIND={'weekday':'weekday','friday':'friday','saturday':'saturday','sunday':'sunday'}
def load(c,k):
    g=glob.glob
    def glob_(p): return g(p.replace('service-day-weekday',f'service-day-{k}').replace(f'{c}-weekday',f'{c}-{k}'))
    gaps.glob.glob=glob_
    try: return gaps.load(c)
    finally: gaps.glob.glob=g
def hops(c,k):
    s,t,T,a,b,dep,arr,fl=load(c,k);N=len(s['latitude_e7']);m=t['trip_mode'][T].astype(np.int64);key=(a*N+b)*4+m
    return s,T,key,np.round(dep/60).astype(np.int64),a,b,m
def holes(key,dep):
    q=np.unique(key*4000+dep);k,x=q//4000,q%4000;g=np.diff(x);same=np.diff(k)==0;i=np.arange(2,len(x)-3)   # hole between i and i+1; two even gaps on both sides
    h=g[i-1];ok=same[i-2]&same[i-1]&same[i]&same[i+1]&same[i+2]&(h>=10)&(h<=130)&(abs(g[i-2]-h)<=1)&(abs(g[i+1]-h)<=1)&(abs(g[i+2]-h)<=1)&(abs(g[i]-2*h)<=1);i=i[ok]
    return k[i],x[i]+h[ok],h[ok],len(np.unique(k))
if __name__=='__main__':
    for c in sys.argv[1:]:
        A={k:hops(c,k) for k in ('weekday','friday')};s=A['weekday'][0];o=s['name_offsets'];u=s['names_utf8'].tobytes();nm=lambda i:u[o[i]:o[i+1]].decode()
        for here,other in (('weekday','friday'),('friday','weekday')):
            K,M,h,n=holes(A[here][2],A[here][3]);_,T,key,dep,a,b,m=A[other]
            z=np.unique(np.concatenate([K*4000+M+d for d in(-1,0,1)]));w=np.isin(key*4000+dep,z);cnt=np.bincount(T);hit=np.bincount(T,w,minlength=len(cnt));q=np.flatnonzero((hit>=3)&(hit>=.8*cnt))
            filled=np.isin(K*4000+M,np.concatenate([(key*4000+dep)[w]+d for d in(-1,0,1)])).sum()
            mo=m[np.searchsorted(T,q)];print(f'{c} {here}: {len(K)} holes in {n} directions, {filled} filled by {other}; whole trips of {other} missing: {len(q)} of {len(cnt)} (bus and tram {np.sum(mo==0)}, S-Bahn {np.sum(mo==1)}, train {np.sum(mo==2)})')
            f=np.searchsorted(T,q);e=np.searchsorted(T,q,side='right')-1;order=np.argsort(-(mo*1000+hit[q]))
            for j in order[:5]: print(f"     mode {mo[j]}, {int(hit[q[j]])} of {cnt[q[j]]} rides: {nm(a[f[j]])} {dep[f[j]]//60%24:02d}:{dep[f[j]]%60:02d} > {nm(b[e[j]])}")
