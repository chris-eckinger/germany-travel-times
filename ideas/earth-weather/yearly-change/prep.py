import pandas as pd,numpy as np
from scipy.spatial import cKDTree
K=['A_20260324','A_20260519','B_20270316','B_20270511'];co=pd.concat([pd.read_pickle('A_co.pkl'),pd.read_pickle('B_co.pkl')]);co=co[~co.index.duplicated()];ix=pd.Series(np.arange(len(co)),co.index);D={k:pd.read_pickle(k+'.pkl') for k in K};cnt=np.zeros((4,len(co)))
for i,k in enumerate(K):
    d=D[k];f=ix[d.f].values;g=ix[d.g].values;o=np.lexsort((d.a.values,d.d.values));np.c_[d.t,f,g,d.d,d.a,d.p*1+d.o*2].astype(np.int32)[o].tofile(k+'.con');cnt[i]=np.bincount(g,minlength=len(co))
xy=np.c_[co.stop_lat*110.57,co.stop_lon*111.32*np.cos(np.radians(46.9))];p=cKDTree(xy).query_pairs(.4,output_type='ndarray');s=np.ceil(np.hypot(*(xy[p[:,0]]-xy[p[:,1]]).T)*1.33/4.8*3600).astype(int);w=np.r_[np.c_[p,s],np.c_[p[:,::-1],s]];w[np.lexsort((w[:,1],w[:,0]))].astype(np.int32).tofile('walks')
ch=(co.stop_lat.between(45.8,47.81)&co.stop_lon.between(5.95,10.5)).values;ok=ch&(cnt>=20).all(0);print('stations',len(co),'in all four days, in the Swiss box',ok.sum());r=np.random.default_rng(5);big=[ix[n] for n in('Zürich HB','Bern','Basel SBB','Genève','Lausanne','Luzern','St. Gallen','Lugano','Chur','Sion','Biel/Bienne','Fribourg/Freiburg') if n in ix.index]
q=cnt.mean(0)*ok;O=np.r_[big,r.choice(len(co),48,replace=False,p=np.sqrt(q)/np.sqrt(q).sum())];O.astype(np.int32).tofile('orig');print(len(big),'cities + 48',len(O));np.save('cnt.npy',cnt);co.to_pickle('co.pkl');print(len(co),file=open('N','w'))
