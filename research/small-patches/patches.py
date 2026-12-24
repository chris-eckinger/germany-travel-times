# How large is the area in the best colour, for groups of 3 homes, in the view that shows the homes and the best spot, and what does overlooking it cost?
# usage: patches.py <folder with lat, lon, pop, s<i>.bin (times_to_spots.mjs)> <spots.json: [name, lat, lon]>
import json,sys,numpy as np
from collections import deque
O,HF=sys.argv[1:3];H=[[k,a,b,i] for i,(k,a,b) in enumerate(json.load(open(HF))) if not k[-1].isdigit()];f=lambda n,t:np.fromfile(f'{O}/{n}.bin',t);la,lo,pop=f('lat','<i4')/1e7,f('lon','<i4')/1e7,f('pop','<u4')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]);rng=np.random.default_rng(4);K=[h[0] for h in H];X=np.array([[h[2],h[1]] for h in H]);my=lambda y:np.degrees(np.log(np.tan(np.pi/4+np.radians(y)/2)))
def groups(ok,n):
    out=[];idx=[i for i in range(len(H)) if ok(K[i])]
    while len(out)<n:
        a=rng.choice(idx);near=[i for i in idx if i!=a and np.hypot((X[i,0]-X[a,0])*70,(X[i,1]-X[a,1])*110.6)<400]
        if len(near)>=2: out.append([a,*rng.choice(near,2,replace=False)])
    return out
for size,(w,h) in {'phone':(310,430),'laptop':(860,610)}.items():
    for name,ok in {'any':lambda k:1}.items():
        R=[]
        for g in groups(ok,300):
            s=sum(np.where((v:=f(f's{H[i][3]}','<u2'))==65535,99999.,v.astype(float)) for i in g)/30;b=s.argmin();px=np.append(X[g][:,0],lo[b]);py=my(np.append(X[g][:,1],la[b]))
            z=min(w/max(np.ptp(px),.05),h/max(np.ptp(py),.05));cx,cy=(px.min()+px.max())/2,(py.min()+py.max())/2
            x=(lo-cx)*z+w/2+40;y=(cy-my(la))*z+h/2+60;m=(x>=0)&(x<w+80)&(y>=0)&(y<h+120);ix=(x[m]/8).astype(int);iy=(y[m]/8).astype(int);sm=s[m];st=np.searchsorted(B,s[b],'right')
            best=np.searchsorted(B,sm,'right')==st;cells={}
            for i,j,v in zip(ix[best],iy[best],sm[best]): cells[(i,j)]=min(v,cells.get((i,j),1e9))
            home=(int(x[b]/8),int(y[b]/8));parts=[];left=set(cells)
            while left:
                q=deque([left.pop()]);p=[]
                while q:
                    c=q.popleft();p.append(c)
                    for d in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                        e=(c[0]+d[0],c[1]+d[1])
                        if e in left: left.remove(e);q.append(e)
                parts.append(p)
            big=max(parts,key=len);own=next(p for p in parts if home in p);R.append((len(cells)*64,len(own)*64,len(big)*64,min(cells[c] for c in big)-s[b],own is big,len(parts),s[b],B[min(st,len(B)-1)]-s[b]))
        R=np.array(R,float);q=lambda c:'/'.join(f'{v:.0f}' for v in np.quantile(R[:,c],(.1,.5,.9)))
        print(f'{size:6} {name:7} best time {q(6)} min | best colour covers {q(0)} px² | its patch with the best spot {q(1)} px² | under 200 px² (14x14) in {100*np.mean(R[:,1]<200):.0f}% | best spot not in the largest patch {100*np.mean(R[:,4]==0):.0f}%, then lost minutes {np.round(np.quantile(R[R[:,4]==0,3],(.5,.9)) if (R[:,4]==0).any() else 0)} | patches {q(5)} | whoever overlooks the best colour whole loses at least: small ones {np.round(np.quantile(R[R[:,0]<200,7],(.5,.9)))}, all {np.round(np.quantile(R[:,7],(.5,.9)))}; best colour under 200 px² in {100*np.mean(R[:,0]<200):.0f}%')
