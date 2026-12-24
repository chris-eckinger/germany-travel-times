"""cvd.py 'r,g,b' ... : distance (CIE 1976 Lab) of every shade to the next one and to mauve #886078, for usual sight and three kinds of colour blindness (Machado 2009, full)."""
import numpy as np,sys
M={'usual':np.eye(3),'no red':[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],'no green':[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]],'no blue':[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.303900]]}
def lab(c,m):
    v=np.array(c)/255;v=np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4);v=np.clip(np.array(m)@v,0,1);x=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]])@v/np.array([.9505,1,1.089]);f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116);return np.array([116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2])])
c=[tuple(map(int,a.split(','))) for a in sys.argv[1:]];d=lambda a,b,m:np.linalg.norm(lab(a,m)-lab(b,m))
for k,m in M.items():print(f'{k:9} to the next',[round(d(a,b,m)) for a,b in zip(c,c[1:])],'to mauve',[round(d(a,(136,96,120),m)) for a in c])
