# change_plan.py : writes change.json for change_times.js (access of the 49 places, regions that serve each view).   WORK, TRIAL and PYTHONPATH as for ideas/earth-weather/regions/plan.py
import json,zlib;from eulib import *
T=os.environ['TRIAL']+'/';reg=json.load(open(T+'regions.json'));part=np.frombuffer(zlib.decompress(open(T+reg['partOfStation'],'rb').read()),'u1')
b=open(S+'all/tiles.bin','rb').read();n=len(la);of=np.frombuffer(b,'<i4',n+1,35166776);st=np.frombuffer(b,'<i4',26263879,52750032);sc=np.frombuffer(b,'<u2',26263879,157805552)
views={}
for v in ('all','germany','berlin 100km'):
    t=np.where(within(v))[0];e=np.concatenate([st[of[x]:of[x+1]] for x in (t if len(t)<3e5 else t[::7])]);views[v]={'regions':sorted(set(part[e].tolist())),'tiles':len(t)}
json.dump({'places':[{'stations':st[of[t]:of[t+1]].tolist(),'seconds':sc[of[t]:of[t+1]].tolist()} for t in L],'views':views},open(S+'change.json','w'));print({k:(len(v['regions']),v['tiles']) for k,v in views.items()})
