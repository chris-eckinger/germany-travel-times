import json,sys,numpy as np,zlib,glob
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v))
def km(a,b,c,d): return np.hypot((a-c)*110.57,(b-d)*111.32*np.cos(np.radians(a)))
tot=[]
for f in sys.argv[1:] or sorted(glob.glob('*.json')):
    D=json.load(open(f));rd=D['round'];la=np.array([q[2] for q in rd]);lo=np.array([q[3] for q in rd]);w=np.array([q[4] for q in rd],float)
    F=np.array(D['from'],float);F[F==65535]=np.nan;TO=np.array(D['to'],float);TO[TO==65535]=np.nan
    at={q[0]:i for i,q in enumerate(D['area'])};small=[q[1] for q in D['prepared']];np_=len(small)
    out=[]
    for ti,q in enumerate(D['tests']):
        truth=F[np_+ti];g=small.index(q[1]);P=D['prepared'][g];d=km(q[2],q[3],la,lo)
        corr=np.nanmedian(TO[:,at[q[0]]]-TO[:,at[P[0]]]);corr=0 if corr!=corr else 2*np.round(corr/2)
        k=(d<50)&np.isfinite(truth)&np.isfinite(F[g]);ss=step(truth[k]);x=F[g][k];v0=np.where(x<60,np.maximum(np.round(x/5),1)*5,60*np.exp(.08*np.round(np.log(np.maximum(x,60)/60)/.08)));walk=km(q[2],q[3],la,lo)[k]*1.33/4.8*60;v0=np.maximum(np.minimum(v0,walk),1);v=np.maximum(np.minimum(v0+corr,walk),1);near=d[k]<15
        r=step(v)==ss;r0=step(v0)==ss;o=np.abs(step(v)-ss)<=1;h=truth[k]<60
        out.append((r0.mean(),r.mean(),o.mean(),(r*w[k]).sum()/w[k].sum(),r[h].mean() if h.any() else np.nan,o[h].mean() if h.any() else np.nan,np.median(np.abs(v-truth[k])),corr,km(q[2],q[3],P[2],P[3]),np.mean(np.isfinite(truth[d<50])!=np.isfinite(F[g][d<50])),np.abs(np.nanmedian(truth[k]-F[g][k])-corr)))
    A=np.array(out);tot.append(A)
    # size: packets of the area together, minutes in fives within 50 km, one after the other; and the numbers of all tiles
    parts=[];nums=[]
    for g,P in enumerate(D['prepared']):
        k=km(P[2],P[3],la,lo)<50;x=F[g][k];x=np.where(np.isfinite(x),np.round(x/5),250).astype(int);parts.append((np.diff(x,prepend=0)%256).astype(np.uint8).tobytes())
    for q in D['area']:
        g=small.index(q[1]);c=np.nanmedian(TO[:,at[q[0]]]-TO[:,at[D['prepared'][g][0]]]);nums.append(np.clip(np.round((c if c==c else 0)/2)+128,0,255))
    one=[len(zlib.compress(p,9)) for p in parts];ref=F[:np_];med=np.nanmedian(ref,axis=0)
    all_=np.where(np.isfinite(ref),np.round(ref/5),250);dif=np.zeros_like(all_);dif[0]=all_[0];
    for g in range(1,np_): j=np.argmin([km(D['prepared'][g][2],D['prepared'][g][3],D['prepared'][m][2],D['prepared'][m][3]) for m in range(g)]);dif[g]=all_[g]-all_[j]
    m=np.stack([km(P[2],P[3],la,lo)<50 for P in D['prepared']]);sz=len(zlib.compress(b''.join((dif[g][m[g]]%256).astype(np.uint8).tobytes() for g in range(np_)),9));nb=len(zlib.compress(np.array(nums).astype(np.uint8).tobytes(),9))
    n=D['name'];print(f"{n:10s} right without {A[:,0].mean():.2f} with number {A[:,1].mean():.2f} (worst {A[:,1].min():.2f}) one off {A[:,2].mean():.3f} (worst {A[:,2].min():.2f}) residents {A[:,3].mean():.2f} | <1 h right {np.nanmean(A[:,4]):.2f} one off {np.nanmean(A[:,5]):.2f} | middle error {np.median(A[:,6]):.0f} | number up to {A[:,7].max():.0f}, wrong by {np.median(A[:,10]):.0f}/{A[:,10].max():.0f} | way differs {A[:,9].mean():.3f}")
    print(f"           one packet alone {np.mean(one):.0f} bytes; area of {np_}: packets {sz} + numbers of {len(nums)} tiles {nb} bytes; residents in area sample {sum(q[4] for q in D['area']):.0f}")
if len(tot)>1: A=np.concatenate(tot);print('all',len(A),'starts: without',A[:,0].mean().round(3),'with',A[:,1].mean().round(3),'one off',A[:,2].mean().round(4),'share of starts under 80%',np.mean(A[:,1]<.8).round(2))
