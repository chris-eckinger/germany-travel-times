# What the coarse picture is worth: its colours, which area to sharpen first, 24 hours in 27 or 15 bytes.
#     python3 coarse-values.py FOLDER      (from tile-values.js)
import json,glob,math,sys,os
import numpy as np
bord=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440],float)
col=lambda v:np.searchsorted(bord,v,side='right')
P=print
allw=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    d=json.load(open(f)); rows=np.array([r for c in d for r in c['rows']],float); cls=np.concatenate([[k]*len(c['rows']) for k,c in enumerate(d)])
    M=np.concatenate([np.array(c['minutes'],np.int32).reshape(-1,24) for c in d])
    pos=rows[:,0].astype(int); v=rows[:,1]; ok=~np.isnan(v)
    key7=pos>>6; order=np.argsort(key7[cls==0]); ak=key7[cls==0][order]; av=v[cls==0][order]; axy=rows[cls==0][order][:,2:4]/1e7
    ia=np.searchsorted(ak,key7); near=av[ia]
    # smooth: inverse distance weights of the 4 nearest coarse tiles
    k=math.cos(math.radians(axy[:,0].mean())); A=np.c_[axy[:,0],axy[:,1]*k]; X=np.c_[rows[:,2]/1e7,rows[:,3]/1e7*k]
    sm=np.empty(len(v))
    for s in range(0,len(v),4000):
        D=((X[s:s+4000,None]-A[None])**2).sum(2); n=np.argpartition(D,4,1)[:,:4]; dd=np.take_along_axis(D,n,1); w=1/(dd+1e-7); sm[s:s+4000]=(w*av[n]).sum(1)/w.sum(1)
    g=lambda e:'%2d%% same, %3d%% within 1, median %4.1f, p90 %3d min'%(round(100*np.nanmean(col(e[ok])==col(v[ok]))),round(100*np.nanmean(abs(col(e[ok])-col(v[ok]))<=1)),np.nanmedian(abs(e-v)[ok]),np.nanpercentile(abs(e-v)[ok],90))
    P('%-10s %6d tiles %4d coarse | cell: %s | smooth: %s'%(os.path.basename(f)[:-5],len(v),len(av),g(near),g(sm)))
    # order of sharpening: blocks = cells of resolution 6 (49 coarse groups -> key>>9)
    b=pos>>9; ub,ib=np.unique(b,return_inverse=True); wrong=(col(near)!=col(v))&ok; cost=np.bincount(ib,minlength=len(ub)); bad=np.bincount(ib,wrong,minlength=len(ub))
    ab=(ak>>3); spread=np.zeros(len(ub))
    # visible error guessed from the coarse alone: share of the block that would change colour if each value moved like its neighbours differ
    D=((A[:,None]-A[None])**2).sum(2); nn=np.argsort(D,1)[:,1:7]; diff=np.abs(av[nn]-av[:,None]).mean(1)
    lo=np.r_[0,bord][np.minimum(col(av),len(bord))]; hi=np.r_[bord,1e4][np.minimum(col(av),len(bord))]; gap=np.minimum(av-lo,hi-av); p=np.exp(-gap/np.maximum(diff,1))
    j=np.searchsorted(ub,ab); est=np.bincount(j,p,minlength=len(ub))/np.maximum(np.bincount(j,minlength=len(ub)),1)
    mid=X.mean(0); cen=np.zeros((len(ub),2)); 
    for q in(0,1): cen[:,q]=np.bincount(ib,X[:,q])/cost
    def left(o): c=np.cumsum(cost[o])/cost.sum(); w=1-np.cumsum(bad[o])/max(1,bad.sum()); return [round(100*np.interp(s,c,w)) for s in(.25,.5)]
    rnd=left(np.argsort(((cen-mid)**2).sum(1))); e=left(np.argsort(-est)); best=left(np.argsort(-bad/cost))
    P('     wrong colours left after 25/50%% of the work: middle first %s, by visible error %s, best possible %s'%(rnd,e,best))
    allw.append((wrong.mean(),rnd,e,best))
    # fixed-size packing of 24 hours: smallest + 24 bytes with a step
    m=M.copy(); no=m>=1440; m0=m.min(1); r=m.max(1)-m0; step=np.maximum(1,np.ceil(r/255)).astype(int); q=np.rint((m-m0[:,None])/step[:,None]); back=m0[:,None]+q*step[:,None]
    r4=np.maximum(1,np.ceil(r/15)); q4=np.rint((m-m0[:,None])/r4[:,None]); b4=m0[:,None]+q4*r4[:,None]
    P('     24 hours in 27 bytes: exact for %d%% of tiles, largest error %.0f min, of the mean %.2f | in 15 bytes: p99 error of the mean %.1f, colour same %.1f%%'%(round(100*(step==1).mean()),abs(back-m).max(),abs(back.mean(1)-m.mean(1)).max(),np.percentile(abs(b4.mean(1)-m.mean(1)),99),100*(col(b4.mean(1))==col(m.mean(1))).mean()))
