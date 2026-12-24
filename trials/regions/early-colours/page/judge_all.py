"""judge.py FOLDER DATA N [PLACES per country judged]: learnt minutes against the exact times for places not learnt from, with the page's own rules."""
import numpy as np,sys,json
from multiprocessing import Pool
O,D,N=sys.argv[1]+'/',sys.argv[2]+'/',sys.argv[3];M=int(sys.argv[4]) if len(sys.argv)>4 else 72
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99]);E=np.array([0,2,3,4,5,6,8,10,12,15,18,22,27,33,40,50,60,75,90,120,150,200,254]);H=np.arange(6,20);hw=np.where((H<10)|(H>15),.5,1/6).astype('f4');hw/=hw.sum()
large=np.load(O+'large.npy');J=len(large);la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')/1e7;ln=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')/1e7;to=np.memmap(D+'tile_accessOffsets.Uint32Array','u4','r');ts=np.memmap(D+'tile_accessStations.Int32Array','i4','r');rg=np.fromfile(D+'part_b.i4','i4');L=la[large];G=ln[large]
pl=np.fromfile(O+'all.places','i4')[1:];S=38955;v=[np.memmap(O+f'v.{i}','u2','r') for i in range(4)];t=[np.memmap(O+f'ti.{i}','u2','r') for i in range(2)];rows=[len(x)//(2*J) for x in v]
Z={w:{k:z[k] for k in z.files} for w,z in ((w,np.load(O+f"learnt-{('to','from')[w]}-{N}.npz")) for w in (0,1))}
for z in Z.values():z['q']=np.where(z['error']>200,1e6,E[np.minimum(np.searchsorted(E,z['error']),len(E)-1)])
def one(p):
    out=[];a=pl[p];home=np.unique(rg[ts[to[a]:to[a+1]]])
    for w in (0,1):
        z=Z[w];x=np.asarray(v[p%4][(p//4*2+w)*J:][:J]).astype('f4')/10;h=np.asarray(t[p%2][(p//2*2+w)*S*14:][:S*14]).reshape(S,14).astype('f4');e=np.clip(h[z['who']]+z['minutes'][:,None],0,1440)@hw
        # view of a phone / of a laptop at the zoom where Germany fills it: tiles within +-4.5 degrees of latitude, +-3 (phone) or +-10 of longitude
        for vi,(dy,dx) in enumerate(((4.5,3.3),(4.5,11.))):
            m=(np.abs(L-la[a])<dy)&(np.abs(G-ln[a])<dx);far=m&~np.isin(z['part'],home);c=np.searchsorted(B,x[far],side='right');E1=e[far];q=z['q'][far];ce=np.searchsorted(B,E1,side='right');s=(E1<1080)&(np.searchsorted(B,np.maximum(E1-q,0),side='right')==ce)&(np.searchsorted(B,np.minimum(E1+q,1440),side='right')==ce);bad=s&(ce!=c)
            out.append((m.sum(),far.sum(),s.sum(),bad.sum(),(s&(np.abs(ce-c)>1)).sum(),(far&False).sum()))
    return out
if __name__=='__main__':
    idx=[528+i*72+j for i in range(5) for j in range(M) if (528+i*72+j)//4<rows[(528+i*72+j)%4]]
    with Pool(3) as P:r=np.array(P.map(one,idx,chunksize=2)).astype(float)
    for i,c in enumerate(('germany','france','norway','sweden','slovenia')):
        s=(np.array(idx)-528)//72==i
        if not s.any():continue
        for k in range(4):
            y=r[s,k];w=100*y[:,3]/np.maximum(y[:,2],1);b=100*(1-y[:,2]/np.maximum(y[:,1],1));print(f"{N:>3} {c:9} {('to','from')[k//2]:4} {('phone','laptop')[k%2]:6} places {s.sum()} | outside the own region {100*y[:,1].sum()/y[:,0].sum():.0f}% of the view, coloured early {100*y[:,2].sum()/y[:,1].sum():.0f}% of that | later another colour {100*y[:,3].sum()/y[:,2].sum():.2f}% (middle place {np.median(w):.2f}, 9 of 10 under {np.quantile(w,.9):.2f}, worst {w.max():.2f}), by two steps {100*y[:,4].sum()/y[:,2].sum():.3f}%",flush=True)
