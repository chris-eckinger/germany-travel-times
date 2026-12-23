"""How high a fault stands in the list of largest losses, in between the changes from Monday-Thursday to Friday."""
import numpy as np,json,os
from rails import container,station_places
cases=json.load(open('cases.json')); N=69642; la=np.fromfile('../de2/collat.i32','<i4')/1e7; lo=np.fromfile('../de2/collon.i32','<i4')/1e7; p=np.fromfile('../de2/colpop.i32','<i4').clip(0).astype(float)
NS=246884; A,O=station_places('../in'); A=np.r_[A,np.full(max(0,NS-len(A)),np.nan)]; O=np.r_[O,np.full(max(0,NS-len(O)),np.nan)]
def sq(a,o,k): 
    i=np.floor((np.nan_to_num(a,nan=40)-47)*111.2/k).astype(int); j=np.floor((np.nan_to_num(o,nan=0)-5.5)*70/k).astype(int); return np.where((i>=0)&(j>=0)&(i<900//k)&(j<900//k),i*(900//k)+j,(900//k)**2)
def load(day):
    g=container(f'../in/{day}.bin'); return g('trip_first_station','<i4'),g('trip_hops','<u2'),g('trip_mode','u1'),g('trip_start_time','<i4'),g('hop_arrival_station','<i4'),g('hop_ride','<u2'),g('hop_dwell','<u2')
def counts(d,k,trip=None,station=None):
    f,h,m,s,arr,ri,dw=d; keep=np.ones(len(f),bool); s=s.copy()
    if trip is not None: keep=trip!=1; s=s+3600*(trip==2)
    t=np.repeat(np.arange(len(f)),h); el=np.cumsum((ri.astype(np.int64)+dw)); at=np.r_[0,np.cumsum(h.astype(np.int64))]; el0=np.r_[0,el][at[:-1]]; when=s[t]+el-el0[t]; ok=keep[t]
    if station is not None: ok&=~((m[t]>0)&(station[arr]>0))
    b=np.where(when<9*3600,0,np.where(when<16*3600,1,2)); n=(900//k)**2+1; x=sq(A,O,k)[arr]
    return np.bincount((x*2+(m[t]>0))[ok]*3+b[ok],minlength=n*6).reshape(n,2,3)[:-1].astype(float)
def searches(fn): return np.fromfile(fn,'<u2').reshape(12,N,3).astype('f4')/10
W=load('weekday'); F=load('friday'); T0=searches('r0.u16'); TF=searches('friday.u16'); k=25; n=(900//k)**2+1; cell=sq(la,lo,k); w=np.bincount(cell,p,n); C0=counts(W,k); CF=counts(F,k)
G=np.fromfile('../back/group.i32','<i4'); 
def calls(d,trip=None,station=None):
    f,h,m,s,arr=d[:5]; t=np.repeat(np.arange(len(f)),h); ok=(m[t]>0)&(G[arr]>=0)
    if station is not None: ok&=station[arr]==0
    if trip is not None: ok&=trip[t]!=1
    return np.bincount(G[arr][ok],minlength=G.max()+1).astype(float)
def reg(T,S): d=np.clip(T[S]-T0[S],-300,300).mean(0); return np.array([np.bincount(cell,p*d[:,q],n)/np.maximum(w,1) for q in range(2)]).T.max(1)*(w>5000)     # worse of 6-9 and 9-16; the evening of a Friday already runs into the Saturday timetable
def loss(C): z=np.where(C0>=100,(C0-C)/np.maximum(C0,1),0).max((1,2)); return np.r_[z,0]
S12=slice(None); nt=len(W[0]); K0=calls(W); KF=calls(F); big=K0>=40; st=lambda K:np.where(big,(K0-K)/np.maximum(K0,1),0)
fl,f12,f1,fs=loss(CF),reg(TF,S12),reg(TF,[0]),st(KF); print('Friday, largest losses: counts',np.sort(fl)[::-1][:12].round(2),'| minutes',np.sort(f12)[::-1][:12].round(1),'| stations losing over half',int((fs>.5).sum()),'of',int(big.sum()))
ld=lambda d,t=None:((d[2]==2)&(True if t is None else t!=1)).sum(); print('long-distance and other trips of kind 2: weekday',ld(W),'Friday',ld(F))
res={}
for i,cs in enumerate(cases[1:],1):
    b=np.fromfile(f'case{i}.u8','u1'); C=counts(W,k,b[:nt],b[nt:nt+NS]); T=searches(f'r{i}.u16'); near=np.ones(n,bool)
    if cs['centre']: near=np.zeros(n,bool); near[np.unique(cell[np.hypot((la-cs['centre'][0])*111.2,(lo-cs['centre'][1])*70)<30])]=1
    pos=lambda s,f:int((f>(s*near).max()).sum())+1 if (s*near).max()>0.01 else 999
    kk=st(calls(W,b[:nt],b[nt:nt+NS])); r=(pos(loss(C),fl),pos(reg(T,S12),f12),pos(reg(T,[0]),f1),int((fs>=kk.max()).sum())+1 if kk.max()>.05 else 999); res.setdefault(cs['name'],[]).append(r)
    if 'station' in cs['name'] or 'long' in cs['name']: print(cs['name'],cs.get('calls'),'calls; share of calls lost at worst station %.2f'%kk.max(),'minutes, all cells: %.1f'%((T-T0).max()),r)
print('found within the first 10 lines: counts | 12 searches | 1 search | calls per station')
for a,v in res.items(): v=np.array(v); print(f'{a:38s} of {len(v)}:',(v<=10).sum(0),'positions',v[:,:3].T.tolist())
