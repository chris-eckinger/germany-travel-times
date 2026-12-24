"""Packs Germany's walking tables, whose list holds the large tiles first and the small ones behind them, in the form of country-data/germany/tiles.

Usage: python3 -I walking/pack_germany.py <walking tables> <folder with population.bin and counts.json: coarse, fine> <output folder> <number of stations>
With the published tables as input every file comes out byte for byte the same.
Then keep_earlier_walks.py."""
import glob,json,os,sys
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,HERE+'/../prep']
from container import write_container
from read_tables import read_tiles_part,read_footpaths
plain,tiles,out=sys.argv[1:4]; os.makedirs(out,exist_ok=True)
P=[read_tiles_part(p) for p in sorted(glob.glob(plain+'/tiles-*.bin'))]; c=json.load(open(tiles+'/counts.json')); pop=np.fromfile(tiles+'/population.bin',dtype='<u4')
cat=lambda n:np.concatenate([p[n] for p in P]); off=np.r_[0,np.cumsum(np.concatenate([np.diff(p['access_offsets'].astype(np.int64)) for p in P]))]
T={n:cat(n) for n in('h3','latitude_e7','longitude_e7','snap_metres','flags')}; A={n:cat(n) for n in('access_station','access_seconds','access_kind')}
n_st=int(sys.argv[4]); real=A['access_seconds']<65535; print('walks of 18.2 hours or more left out',int((~real).sum()))
off=np.r_[0,np.cumsum(real)][off]; A={n:v[real] for n,v in A.items()}
S={'counts':{'coarse':c['coarse'],'fine':c['fine']},'groups':{}}
for name,start,count,size in(('coarse',0,c['coarse'],60000),('split',c['coarse'],c['fine'],400000)):
    g={'tiles':count,'access_entries':0,'parts':[]}
    for lo in range(start,start+count,size):
        hi=min(lo+size,start+count); e=slice(off[lo],off[hi]); h=T['h3'][lo:hi]
        s={'h3_low':(h&np.uint64(0xffffffff)).astype('<u4'),'h3_high':(h>>np.uint64(32)).astype('<u4'),'latitude_e7':T['latitude_e7'][lo:hi],'longitude_e7':T['longitude_e7'][lo:hi],'access_offsets':(off[lo:hi+1]-off[lo]).astype('<u4'),
           'access_stations':A['access_station'][e].astype('<i4'),'access_seconds':A['access_seconds'][e]}
        s.update({'access_kinds':A['access_kind'][e],'snap_metres':T['snap_metres'][lo:hi],'flags':T['flags'][lo:hi]} if name=='coarse' else {'population':pop[lo:hi]})
        f=f"{name}-{len(g['parts']):03d}.bin"; b=write_container(f'{out}/{f}','tiles',s,True,**({'station_count':n_st} if name=='coarse' else {}))
        k=int(e.stop-e.start); g['parts'].append({'file':f,'tiles':hi-lo,'access_entries':k,'bytes':b}); g['access_entries']+=k
    S['groups'][name]=g; print(name,g['tiles'],g['access_entries'])
q=read_footpaths(plain+'/station_footpaths.bin')
write_container(f'{out}/footpaths.bin','footpaths',{'footpath_offsets':q['footpath_offsets'],'footpath_targets':q['footpath_station'].astype('<i4'),'footpath_seconds':q['footpath_seconds'],'station_snap_metres':q['snap_metres']},True,station_count=n_st)
json.dump(S,open(out+'/tiles.json','w'),indent=1)
