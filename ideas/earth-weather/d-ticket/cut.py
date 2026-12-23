import sys,os,numpy as np
sys.path.insert(0,sys.argv[1]);import lib;lib.D='lin/'
g=lib.get;s=lambda n:{k:v[1] for k,v in lib.streams(n)[1].items()};print(s('weekday.bin'));print(s('tiles.bin'))
print('tile positions as in the old set',np.array_equal(g('tiles.bin','latitude_e7','<i4'),np.frombuffer(open(sys.argv[2]+'/in/tiles.bin','rb').read()[lib.streams('tiles.bin')[1]['latitude_e7'][2]:][:4*1619098],'<i4')) if s('tiles.bin')['latitude_e7']==1619098 else 'other number')
b,o=lib.streams('weekday.bin');cov=g('weekday.bin','trip_deutschlandticket','u1');L=g('weekday.bin','trip_hops','<u2').astype(int);fl=g('weekday.bin','hop_flags','u1').copy();h=np.repeat(cov,L);fl[h==0]&=0xFC;x=np.array(b);x[o['hop_flags'][2]:o['hop_flags'][2]+len(fl)]=fl
os.makedirs('ldt',exist_ok=True);x.tofile('ldt/weekday.bin')
for f in('footpaths','stations','tiles'):
    if not os.path.exists(f'ldt/{f}.bin'): os.symlink(os.path.abspath(f'lin/{f}.bin'),f'ldt/{f}.bin')
print('not covered',(cov==0).sum())
