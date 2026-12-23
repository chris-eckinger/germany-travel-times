"""python3 scout_why.py W/scout/c/COUNTRY: where the scout view (idea 5v) is bad: how much longer it takes than the full search at the bone stations themselves, for the ten worst places."""
import numpy as np, sys, warnings; warnings.simplefilter("ignore")
Q=sys.argv[1]; tl=np.fromfile(Q+'.tiles','<i4'); n=tl[0]; pl=np.array(open(Q+'.places').read().split(),int); XY=np.load(Q+'.xy.npy'); m=len(tl)-1; C=XY[m:]; X=XY[n:m]
V=np.empty((96,2,2,m),'f4')
for i in range(3): V[i::3]=np.fromfile(f'{Q}.{i}','<u2').reshape(-1,2,2,m)/10
# at the stations themselves no extra time is needed: scout minus full there
for way in (0,1):
    s,f=V[:,way,0,n:],V[:,way,1,n:]; km=np.hypot(*(C[:,None]-X[None]).transpose(2,0,1)); r=(f<1439)&(km>60); d=np.where(r,s-f,np.nan); med=np.nanmedian(d,1); q1=np.nanquantile(d,.25,1); q3=np.nanquantile(d,.75,1); near=np.sort(km,1)[:,[0,4]]
    o=np.argsort(-np.nan_to_num(med))[:10]; print(('to','from')[way],'middle place',np.nanmedian(med),'min; places over 15 min:',(med>15).sum()); print('   '+'\n   '.join(f'place {k} ({"city" if k<49 else "random"}): scout longer by {med[k]:.0f} ({q1[k]:.0f} to {q3[k]:.0f}), nearest bone station {near[k,0]:.0f} km, fifth {near[k,1]:.0f} km' for k in o))
