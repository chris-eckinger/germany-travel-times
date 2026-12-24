"""How much of the map is left at the first positions of the slider "Show tiles"? Groups from 80 places in Germany; steps as in web/settings.js."""
import numpy as np,re,sys
s=open(sys.argv[1]).read(); steps=[(int(a),int(b)) for a,b in re.findall(r'upTo:\s*(\d+),\s*every:\s*(\d+)',re.search(r'filterFineSteps.*?\]',s,re.S).group(0))]; st=[];m=0
for u,e in steps:
    while m<u: m+=e; st.append(m)
st=np.array(st); z=np.load('../laser/all.npz'); L=np.flatnonzero(z['s_n']>0); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; Ta=np.load('T.npy',mmap_mode='r'); T=np.minimum(np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'),1e4); good=[c for c in range(80) if (T[c]<1e4).mean()>.5]; r=np.random.default_rng(6); km2=357000/1264074
for k in (1,2,3,4,6):
    R=[]
    for _ in range(80 if k==1 else 150):
        t=T[r.choice(good,k,replace=False)].mean(0); i=np.flatnonzero(st>t.min())[0]; R.append([(t<=st[min(i+j,len(st)-1)]).sum()*km2 for j in range(5)]+[(t<=st[min(i+j,len(st)-1)]).sum()*km2>=100 for j in range(5)])
    R=np.array(R); print(k,'places: km2 left at positions 1 to 5, middle:',np.round(np.median(R[:,:5],0),1),'| under 100 km2 in % of groups:',np.round(100-100*R[:,5:].mean(0)))
