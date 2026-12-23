# How much of the picture changes colour from Mon-Thu to Sunday?  python3 step_change.py <folder with from/*.u16, lat.i32, lon.i32, residents.u32> <folder with the same for Sunday>
import numpy as np, sys, os
S,D=sys.argv[1:3]
edge=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]); wide=np.array([30,60,120,360,1440])
def load(f): return np.fromfile(f,np.uint16).reshape(-1,24)[:,6:22].astype(np.float32).mean(1)
print('city | up to 1 h | 1 to 2 h | 2 to 3 h | 3 to 6 h | (share of the area that gets another step / another colour; then: worse, better)')
al=[]
for f in sorted(os.listdir(D)):
    if not f.endswith('.u16'): continue
    a,b=load(f'{S}/from/{f}'),load(f'{D}/{f}'); row=[]
    for lo,hi in ((0,60),(60,120),(120,180),(180,360)):
        m=(a>=lo)&(a<hi); x,y=np.digitize(a[m],edge),np.digitize(b[m],edge)
        row+=[100*np.mean(x!=y),100*np.mean(np.digitize(a[m],wide)!=np.digitize(b[m],wide)),100*np.mean(y>x),100*np.mean(y<x)]
    al.append(row); print(f[:-4].ljust(11),' | '.join('%.0f / %.0f (%.0f, %.0f)'%tuple(row[i:i+4]) for i in (0,4,8,12)))
x=np.array(al); print('middle     ',' | '.join('%.0f / %.0f (%.0f, %.0f)'%tuple(np.median(x,0)[i:i+4]) for i in (0,4,8,12)))
