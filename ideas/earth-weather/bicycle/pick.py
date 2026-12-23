from lib import *
w=np.fromfile('residents.bin','<f4').astype(float);r=np.random.default_rng(11);print(*r.choice(len(w),60,replace=False,p=w/w.sum()))
