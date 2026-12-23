# a made-up timetable change in some regions: every 20th trip that stays inside them leaves 3 minutes later, every 50th no longer runs (nobody gets on or off)
import sys,shutil,os,numpy as np
src,dst,cut=sys.argv[1:4];regs=[int(x) for x in sys.argv[4].split(',')];os.makedirs(dst+'/weekday',exist_ok=True)
for f in os.listdir(src+'/weekday'):
    if not os.path.exists(f'{dst}/weekday/{f}'):os.symlink(os.path.abspath(f'{src}/weekday/{f}'),f'{dst}/weekday/{f}')
for f in os.listdir(src):
    if f!='weekday' and not os.path.exists(f'{dst}/{f}'):os.symlink(os.path.abspath(f'{src}/{f}'),f'{dst}/{f}')
r=np.fromfile(cut,'i4');rd=lambda n,k:np.fromfile(f'{src}/weekday/{n}',k)
first,hops,to,start,flags=rd('trip_first_station.bin','i4'),rd('trip_hops.bin','u2'),rd('hop_arrival_station.bin','i4'),rd('trip_start_time.bin','i4'),rd('hop_flags.bin','u1')
inside=np.isin(r[first],regs);pick=np.where(inside)[0];later=pick[int(sys.argv[5])::20];gone=pick[int(sys.argv[5])+7::50];start[later]+=180
trip=np.repeat(np.arange(len(hops)),hops);g=np.zeros(len(hops),bool);g[gone]=True;flags[g[trip]]=0
for n,a in (('trip_start_time.bin',start),('hop_flags.bin',flags)):
    p=f'{dst}/weekday/{n}';os.remove(p);a.tofile(p)
print("trips",len(pick))
