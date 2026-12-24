"""palette.py COUNT: purples of equal distance along palest - page's purples - darkest, as r,g,b."""
import numpy as np,sys
from importlib import util
sp=util.spec_from_file_location('c',__file__.replace('palette','cvd'));sys.argv,n=['x','0,0,0'],int(sys.argv[1]);c=util.module_from_spec(sp)
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):sp.loader.exec_module(c)
q=np.array([(243,234,254),(220,198,247),(160,125,200),(100,66,145),(44,10,88),(20,2,44)],float);t=np.linspace(0,5,2001);x=np.array([[np.interp(v,range(6),q[:,j]) for j in range(3)] for v in t]);L=np.array([c.lab(v,np.eye(3)) for v in x]);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
print(*[','.join(str(int(round(v))) for v in x[np.searchsorted(d,u*.99999)]) for u in np.linspace(0,d[-1],n)])
