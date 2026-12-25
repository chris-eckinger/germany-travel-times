import numpy as np,json,os
D='dump/';la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')/1e7;lo=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')/1e7;s=np.argsort(la);ls=la[s]
for n,p in enumerate(json.load(open('places.json'))):
    f=f'page{n}.json'
    if not os.path.exists(f):print(p[2],'missing');continue
    r=np.array([[np.nan if x is None else x for x in q] for q in json.load(open(f))],float);v=np.fromfile(f'o{n}.0','u2')/10;h=np.minimum(r[:,2:26],1440);w=np.array([.5 if x<10 or x>15 else 1/6 for x in range(6,20)]);a=(h[:,6:20]*w).sum(1)/w.sum();ix=[]
    for y,x in r[:,:2]:
        i=s[np.searchsorted(ls,y-6e-3):np.searchsorted(ls,y+6e-3)];d=np.hypot(la[i]-y,lo[i]-x);ix.append(i[d.argmin()] if len(i) and d.min()<2e-3 else -1)
    ix=np.array(ix);ok=ix>=0;d=v[ix[ok]]-a[ok];z=lambda t:np.where(t>120,24,np.maximum(np.ceil(np.round(t,1)/5)-1,0));k=z(v[ix[ok]]);q=z(a[ok]);print(p[2],'tiles',ok.sum(),'of',len(r),'| difference 1/50/99%%: %s most %.1f | same within 1 min %.2f%% | other step %.2f%%, by two or more %.2f%%'%(np.percentile(d,[1,50,99]).round(1),abs(d).max(),100*(abs(d)<=1).mean(),100*(k!=q).mean(),100*(abs(k-q)>1).mean()));
    b=np.argsort(-abs(d))[:3];print('   ',[(round(r[ok][i,0],3),round(r[ok][i,1],3),v[ix[ok]][i],round(a[ok][i],1)) for i in b])
