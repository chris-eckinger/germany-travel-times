import numpy as np,json
S='../de2/'; m=json.load(open(S+'meta.json')); NT,NA=m['test'],m['anchors']
src=np.fromfile(S+'src.i32','<i4'); cols=np.fromfile(S+'cols.i32','<i4'); pop=np.fromfile(S+'colpop.i32','<i4')
rng=np.random.default_rng(5); p=np.maximum(pop,0).astype(float); r=rng.choice(cols,688,False,p/p.sum())
place=np.r_[src[NT:NT+NA],r].astype('<i4'); esn=[]
for t in json.load(open('../in/places.json'))['lists'][0]['tiles']:
    if t not in esn: esn.append(t)
home=np.r_[src[:NT],esn].astype('<i4'); place.tofile('place.i32'); home.tofile('home.i32')
d=[0,180,600,1260,2520,4800]                                # late by, seconds
w=[[650,260,70,15,5,0],[600,270,90,28,9,3],[300,287,177,121,79,36]]  # other, regional train, long-distance train
for k in w: assert sum(k)==1000; print(sum(a*b for a,b in zip(d,k))/60000)
np.array([d+k for k in w],'<i4').tofile('late.i32'); print(len(place),len(home))
