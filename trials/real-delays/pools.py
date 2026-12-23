#   python3 pools.py <folder with live.duckdb> <archive month .parquet> <built stations.bin> <prepared Germany database> <folder prep/>
# Archive: huggingface.co/datasets/piebro/deutsche-bahn-data (CC BY 4.0, trains only). Writes pool.npz: 0 bus and tram, 1 S-Bahn, 2 regional, 3 long distance.
# pools of real delay histories: per ride the delay at 11 points of the way (0..100% of its planned time)
import os,sys,numpy as np,duckdb,importlib.util
W,ARCHIVE,STATIONS,BASE,PREP=os.path.join(sys.argv[1],''),*sys.argv[2:6]
sp=importlib.util.spec_from_file_location('ct',os.path.join(PREP,'container.py'));ct=importlib.util.module_from_spec(sp);sp.loader.exec_module(ct)
_,s=ct.read_container(STATIONS)
lat=s['latitude_e7']/1e7;lon=s['longitude_e7']/1e7;o=s['name_offsets'];nb=s['names_utf8'].tobytes()
c=duckdb.connect();c.sql('set memory_limit=\'8GB\'')
names=[nb[o[i]:o[i+1]].decode() for i in np.flatnonzero(s['train_station'])];import csv
with open(W+'names.csv','w') as f:
    w=csv.writer(f)
    for n,i in zip(names,np.flatnonzero(s['train_station'])):w.writerow([n,lat[i],lon[i]])
c.sql(f"create table st as select n,avg(la) la,avg(lo) lo from read_csv('{W}names.csv',header=false,columns={{'n':'varchar','la':'double','lo':'double'}}) group by n having max(la)-min(la)<0.05")
c.sql(f"""create table r as select regexp_replace(id,'-[0-9]+$','') run, train_line_station_num k, coalesce(departure_planned_time,arrival_planned_time) p,
 case when departure_planned_time is not null then epoch(departure_change_time-departure_planned_time) else epoch(arrival_change_time-arrival_planned_time) end d,
 (coalesce(arrival_is_canceled,true) and coalesce(departure_is_canceled,true))::int x, la,lo, station_name,
 case when train_type in('ICE','IC','EC','ECE','RJ','RJX','TGV','NJ','FLX','EN','TLX','D') then 3 when train_type='S' then 1 else 2 end cl
 from '{ARCHIVE}' left join st on st.n=station_name where train_type is not null and train_type not in('Bus','bsv','Bsv','SEV') and isodow(coalesce(departure_planned_time,arrival_planned_time))<5""")
print(c.sql("select cl,count(*),count(distinct run),avg((la is null)::int) nocoord,avg(x) from r group by 1 order by 1").fetchall())
def rows(q):
    a=c.sql(q).fetchnumpy();a={k:np.ma.filled(v.astype(float),np.nan) if k!='run' else v for k,v in a.items()};return a
def profile(a,key):
    out=[];cut=np.flatnonzero(np.r_[True,key[1:]!=key[:-1],True])
    for b,e in zip(cut[:-1],cut[1:]):
        if e-b<3: continue
        t=a['p'][b:e];dur=t[-1]-t[0]
        if dur<240 or dur>86400: continue
        x=a['x'][b:e];ok=(x==0)&np.isfinite(a['d'][b:e]);gone=x.mean()>=.5
        if not gone and ok.sum()<2: continue
        q=(t-t[0])/dur;pr=np.zeros(11) if gone else np.interp(np.linspace(0,1,11),q[ok],a['d'][b:e][ok])
        if np.abs(pr).max()>6*3600: continue
        out.append((np.nanmean(a['la'][b:e]),np.nanmean(a['lo'][b:e]),dur,(t[0]/3600)%24,gone,*pr))
    o=np.array(out,np.float32);return o[np.isfinite(o[:,:2]).all(1)]
P={}
for cl in (1,2,3):
    a=rows(f"select dense_rank() over(order by run) g,epoch(p) p,d,x,la,lo from r where cl={cl} order by g,p,k");P[str(cl)]=profile(a,a['g'])
c.sql(f"attach '{W}live.duckdb' as t (read_only)");c.sql(f"attach '{BASE}' as g (read_only)")
a=rows("""with e as (select trip,min(pd) s,max(pa) z from t.x where rt in(0,3) and snap=(select max(snap) from t.x) group by 1), ok as (select trip from e where s>=50400 and ((select max(now) from t.x)-s)>=0.5*(z-s) and s<56000)
 select dense_rank() over(order by trip) g, pd::double p, coalesce(dep,arr)::double d, (rel=1 or trel=3)::int x, stop_lat::double la, stop_lon::double lo from t.x join ok using(trip) left join g.stops on stop_id=stop where snap=(select max(snap) from t.x) and rt in(0,3) and rel<>2 order by g,seq""")
P['0']=profile(a,a['g'])
for k,v in P.items():
    m=v[v[:,4]==0];print(k,len(v),'cancelled',round(100*v[:,4].mean(),2),'% delay min at 0/50/100% of the way, median',np.round(np.median(m[:,[5,10,15]],0)/60,1),'90%',np.round(np.percentile(m[:,[5,10,15]],90,0)/60,1),'mean',np.round(m[:,[5,10,15]].mean(0)/60,1))
np.savez(W+'pool.npz',**P)
