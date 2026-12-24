"""make_file.py SCRATCH INDEX COUNTRIES OUT: the averages of the large tiles as one small file for the page (web/startmap.js reads it).
A row of whole numbers, each stored as the step from the one before (numbersOfSteps in web/data.js): version, countries, mark of the regions, least minutes, minutes per
step below FINE, FINE, minutes per step from there, the number that stands for "over 24 h to almost everyone", regions, large tiles in each region; then one number per large tile."""
import numpy as np,zlib,json,sys
S,I,N,O=sys.argv[1]+'/',sys.argv[2],int(sys.argv[3]),sys.argv[4];m=np.load(S+'rk/mean.npy');cap=np.load(S+'rk/cap.npy');reg=np.load(S+'ea/large_region.npy');cells=[r['cell'] for r in json.load(open(I))['regions']]
COARSE,FINE,STEP=5,1380,2;low=int(m.min()//COARSE*COARSE);n=(FINE-low)//COARSE;k=np.where(m<FINE,(m-low)//COARSE,n+(m-FINE)//STEP).astype('i8');never=n+(1440-FINE)//STEP+1;k[cap>.995]=never
assert (np.diff(reg)>=0).all();row=np.r_[1,N,zlib.crc32(','.join(cells).encode())&0x7fffffff,low,COARSE,FINE,STEP,never,len(cells),np.bincount(reg,minlength=len(cells)),k]
d=np.diff(row,prepend=0).astype('i4');z=((d<<1)^(d>>31)).astype('<u4');b=zlib.compress(z.view('u1').reshape(-1,4).T.tobytes(),9);assert b[:2]==b'\x78\xda';open(O,'wb').write(b);print(len(row),'numbers,',len(b),'bytes')
