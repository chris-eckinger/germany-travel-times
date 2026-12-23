# one_area.py FOLDER lat,lon,half-width-in-degrees: is a timetable missing on one kind of day, or in twice on another?
# FOLDER as in legs_by_day.py. For each pair of days: the passages (leg and minute) one day has beyond the other, and the share of these that
# a third day has too. Week beyond Friday, nearly all of it also on Saturday: the Saturday timetable is in the week by mistake.
# Friday beyond the week, nearly all of it also on Saturday: the week lacks it.
import sys; from legs_by_day import *
f=sys.argv[1]; y,x,r=map(float,sys.argv[2].split(','))
c=Country(f"{f}@{y-r},{x-1.5*r},{y+r},{x+1.5*r}"); pre='' if os.path.exists(f+'/tiles.bin') else 'service-day-'
P=[]
for i,k in enumerate(KINDS):
    d=read(f'{f}/{pre}{k}.bin',['trip_start_time','trip_hops','hop_ride','hop_dwell']); h=d['trip_hops'].astype(np.int64); fst=np.cumsum(h)-h
    ride=d['hop_ride'].astype(np.int64); dw=d['hop_dwell'].astype(np.int64); cum=np.cumsum(ride+dw); arr=cum-dw; base=cum[fst]-ride[fst]-dw[fst]; tr=c.trip[i]
    # which hops were kept: rebuild mask
    s=read(f'{f}/{pre}{k}.bin',['trip_first_station','hop_arrival_station']); P.append((c,arr,base,d['trip_start_time'],h,fst,s))
def kept(i):
    c,arr,base,st,h,fst,s=P[i]; to=np.minimum(s['hop_arrival_station'],len(c.la)-1).astype(int); frm=np.empty_like(to); frm[1:]=to[:-1]; frm[fst]=np.minimum(s['trip_first_station'],len(c.la)-1)
    ins=(c.la>y-r)&(c.la<y+r)&(c.lo>x-1.5*r)&(c.lo<x+1.5*r)&(c.la!=0); ok=ins[to]&ins[frm]; t=np.repeat(np.arange(len(h)),h)[ok]; return ((arr[ok]-base[t]+st[t])//60)
M=[kept(i) for i in range(4)]; key=[c.leg[i]*3000+M[i] for i in range(4)]; C=[collections.Counter(k.tolist()) for k in key]
print(sys.argv[2],[len(k) for k in key])
for i in range(4):
    u=np.sort(key[i]); g=np.diff(u); print(' ',KINDS[i],'same minute twice %.0f%%, within 2 min %.0f%%'%(100*np.mean(g==0),100*np.mean((g<=2))),end='; ')
    print('extra over / found in: ',' '.join(f"{KINDS[j][:3]}:{sum((C[i]-C[j]).values())}"+''.join(f" ({KINDS[m][:3]} {sum(((C[i]-C[j])&C[m]).values())/max(1,sum((C[i]-C[j]).values())):.0%})" for m in range(4) if m not in(i,j)) for j in range(4) if j!=i))
