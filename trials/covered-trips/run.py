"""run.py <country ...>: counts trips that another single trip covers completely (see covered.c). Needs WORK, see trials/planned-changes/gaps.py."""
import sys,os,subprocess,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'));import gaps
E=os.path.join(os.environ['WORK'],'covered');subprocess.check_call(['cc','-O2','-o',E,os.path.join(os.path.dirname(os.path.abspath(__file__)),'covered.c')])
for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);h=t['trip_hops'].astype(np.int64);n=len(h)
    x=[np.array([n,len(a),len(s['latitude_e7'])]),np.r_[0,np.cumsum(h)],a,b,dep,arr,fl,t['trip_mode']]
    print(c,subprocess.run([E],input=b''.join(np.asarray(v).astype(np.int32).tobytes() for v in x),capture_output=True,cwd=os.environ['WORK']).stdout.decode().strip(),flush=True)
