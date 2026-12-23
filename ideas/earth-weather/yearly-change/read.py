# read.py FOLDER DATE ... : connections of single days, stations put together by name
import sys,numpy as np,pandas as pd
F=sys.argv[1];days=sys.argv[2:];rd=lambda n,c,**k:pd.read_csv(f'{F}/{n}.txt',usecols=c,dtype=str,encoding='utf-8-sig',**k)
cal=pd.read_csv(f'{F}/calendar.txt',dtype=str,encoding='utf-8-sig').set_index('service_id');cd=rd('calendar_dates',['service_id','date','exception_type']);cd=cd[cd.date.isin(days)]
tr=rd('trips',['trip_id','service_id']);act={}
for d in days:
    wd=pd.Timestamp(d).day_name().lower();s=set(cal.index[(cal[wd]=='1')&(cal.start_date<=d)&(cal.end_date>=d)]);x=cd[cd.date==d];s|=set(x.service_id[x.exception_type=='1']);s-=set(x.service_id[x.exception_type=='2']);act[d]=tr.service_id.isin(s).values
anyday=np.any(list(act.values()),0);t=tr[anyday];tid={k:i for i,k in enumerate(t.trip_id)};print(F,{d:int(a.sum()) for d,a in act.items()},'trips')
st=rd('stops',['stop_id','stop_name','stop_lat','stop_lon']);sid=dict(zip(st.stop_id,st.stop_name));out=[]
sec=lambda s:(s.str[:-6].astype(int)*3600+s.str[-5:-3].astype(int)*60+s.str[-2:].astype(int)).values
for c in rd('stop_times',['trip_id','arrival_time','departure_time','stop_id','stop_sequence','pickup_type','drop_off_type'],chunksize=4_000_000):
    c=c[c.trip_id.isin(tid)]
    if len(c): out.append(pd.DataFrame(dict(t=c.trip_id.map(tid).values,q=c.stop_sequence.astype(int).values,a=sec(c.arrival_time),d=sec(c.departure_time),s=c.stop_id.map(sid).values,p=(c.pickup_type!='1').values,o=(c.drop_off_type!='1').values)))
o=pd.concat(out).sort_values(['t','q'],kind='stable');nx=(o.t.values[1:]==o.t.values[:-1]);a,b=o.iloc[:-1][nx],o.iloc[1:][nx]
C=pd.DataFrame(dict(t=a.t.values,f=a.s.values,g=b.s.values,d=a.d.values,a=b.a.values,p=a.p.values,o=b.o.values));C=C[C.a>=C.d]
st.stop_lat=st.stop_lat.astype(float);st.stop_lon=st.stop_lon.astype(float);co=st.groupby('stop_name')[['stop_lat','stop_lon']].mean()
for d in days:
    ok=act[d][anyday];C[ok[C.t.values]].to_pickle(f'{F}_{d}.pkl')
co.to_pickle(F+'_co.pkl');print(F,'done',len(C))
