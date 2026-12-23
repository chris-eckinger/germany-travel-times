# Unpacked data for two_engines.mjs: python3 data.py COPY. COPY holds prep/, trials/tile-step/ and, in src/, the published files of the countries (docs/data)
import sys,glob,os,subprocess
R=sys.argv[1];sys.path.insert(0,R+'/prep')
from container import read_container,write_container
for c in ['germany','netherlands','sweden','spain','luxembourg']:
    p='' if c=='germany' else c+'-'
    o=f'{R}/data/{c}';os.makedirs(o,exist_ok=True)
    for k,g in [('stations',p+'stations.*'),('footpaths',p+'footpaths.*'),('weekday',p+('service-day-weekday.*' if c=='germany' else 'weekday.*'))]:
        f=glob.glob(f'{R}/src/{g}');assert len(f)==1,(c,k,f)
        write_container(f'{o}/{k}.raw.bin',k,read_container(f[0])[1],False)
    a=sorted(glob.glob(f'{R}/src/'+(p+'coarse-*' if p else 'tiles-0*')));b=sorted(glob.glob(f'{R}/src/'+(p+'split-*' if p else 'trial-tiles-split-*')))
    subprocess.run([sys.executable,'-I',R+'/trials/tile-step/mixed_tiles.py',f'{o}/mixed.raw.bin','--coarse',*a,'--split',*b])
