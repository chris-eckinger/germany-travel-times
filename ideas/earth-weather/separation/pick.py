# pick.py SCRATCH OUT [STARTS GOALS SEED] : random residents as starts and goals, each with all stops within 30 minutes on foot (or the nearest one)
import sys,numpy as np
S,O=sys.argv[1:3];a,b,sd=[int(x) for x in sys.argv[3:6]] if len(sys.argv)>3 else (240,3000,1)
sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/'
pop=np.fromfile(S+'/eof/pop.bin','f4').astype(float);of=lib.get('tiles.bin','access_offsets','<u4').astype('i8');st=lib.get('tiles.bin','access_stations','<u4');se=lib.get('tiles.bin','access_seconds','<u2')
r=np.random.default_rng(sd).choice(len(pop),a+b,p=pop/pop.sum())
print('tiles',len(pop),'offsets',len(of),'largest station',st.max(),'longest walk min',se.max()/60,'picked without a stop',sum(of[t]==of[t+1] for t in r))
for n,q in(('starts',r[:a]),('goals',r[a:])):
    f=[len(q)]
    for t in q: k=np.arange(of[t],of[t+1]);k=k[se[k]<=max(1800,se[k].min())];f+=[len(k)]+np.c_[st[k],se[k]].astype(int).ravel().tolist()
    np.array(f,'<i4').tofile(O+'/'+n)
np.save(O+'/tiles.npy',r)
