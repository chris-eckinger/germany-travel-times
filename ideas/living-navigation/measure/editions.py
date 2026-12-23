"""What does a new timetable lose against the last one?
   python3 editions.py extract OLD_BRANCH NEW_BRANCH FOLDER [country=BRANCH ...]     then     python3 editions.py compare FOLDER [weekday saturday]
Squares of 25 km by part of the day (before 9, 9 to 16, after 16) and bus or train, and train calls within 1 km of every old station. The same stop within 300 m in the same minute counts once."""
import sys,os,json,subprocess,glob
import numpy as np
ROOT=subprocess.run(['git','rev-parse','--show-toplevel'],capture_output=True,text=True).stdout.strip(); sys.path.insert(0,ROOT+'/prep')
from container import read_container
def show(branch,path,to):
    r=subprocess.run(['git','-C',ROOT,'show',f'{branch}:{path}'],capture_output=True)
    if r.returncode: return False
    open(to,'wb').write(r.stdout); return True
def extract(old,new,F,*other):
    other=dict(x.split('=') for x in other); C=json.loads(subprocess.run(['git','-C',ROOT,'show',old+':docs/countries.json'],capture_output=True).stdout)['countries']; M=json.loads(subprocess.run(['git','-C',ROOT,'show',old+':docs/manifest.json'],capture_output=True).stdout)
    names=['germany']+[c for c in C if C[c].get('days')]
    for c in names:
        days=M['days'] if c=='germany' else C[c]['days']; st=(M['stations'] if c=='germany' else C[c]['stations'])['file']['file']
        show(old,'docs/'+st,f'{F}/old/{c}.stations.bin'); b=other.get(c,new); ok=show(b,f'country-data/{c}/built/stations.bin',f'{F}/new/{c}.stations.bin')
        for k in ('weekday','friday','saturday','sunday'): show(old,'docs/'+days[k]['file']['file'],f'{F}/old/{c}.{k}.bin'); ok&=show(b,f'country-data/{c}/built/service-day-{k}.bin',f'{F}/new/{c}.{k}.bin')
        print(c,'ok' if ok else 'NOT in the new edition')
def load(F,c,k):
    h,s=read_container(f'{F}/{c}.stations.bin'); H,d=read_container(f'{F}/{c}.{k}.bin'); n=d['trip_hops'].astype(np.int64); at=np.r_[0,np.cumsum(n)[:-1]]
    ride,dw=d['hop_ride'].astype(np.int64),d['hop_dwell'].astype(np.int64); ride[d['long_ride_hop']]=d['long_ride_seconds']; dw[d['long_dwell_hop']]=d['long_dwell_seconds']; dw[at]=0
    e=np.cumsum(ride+dw); t=e-np.repeat((e-ride-dw)[at],n)+np.repeat(d['trip_start_time'].astype(np.int64),n); ok=(d['hop_flags']&2)>0
    off,raw=s['name_offsets'],s['names_utf8'].tobytes(); q=d['hop_arrival_station'][ok]
    name=lambda i:raw[off[i]:off[i+1]].decode()
    return dict(la=s['latitude_e7']/1e7,lo=s['longitude_e7']/1e7,name=name,q=q,t=t[ok],m=np.repeat(d['trip_mode']>0,n)[ok],date=H['service_date'],fill=H['fill_date'],trips=H['trip_count'],stations=H['station_count'])
def once(D):   # one line per place of 300 m, minute, bus or train
    a,o=D['la'][D['q']],D['lo'][D['q']]; key=np.round(a*370).astype(np.int64)*10**12+np.round((o+40)*230).astype(np.int64)*10**6+(D['t']//60)*2+D['m']; return np.unique(key,return_index=True)[1]
def squares(D,i):
    a,o=D['la'][D['q'][i]],D['lo'][D['q'][i]]; y=np.floor(a*111.2/25).astype(np.int64); x=np.floor((o+40)*111.2*np.cos(np.radians((y+.5)*25/111.2))/25).astype(np.int64); h=D['t'][i]/3600; return y*1000+x,D['m'][i]*3+np.where(h<9,0,np.where(h<16,1,2))
def grid(D,i,w): u=np.zeros(len(D['la'])); np.add.at(u,D['q'][i],w); return u
def compare(F,*kinds):
    for k in kinds or ('weekday','saturday'):
        S,R=[],[]; print('=====',k)
        for c in sorted(os.path.basename(x).split('.')[0] for x in glob.glob(F+'/old/*.stations.bin')):
            try: a,b=load(F+'/old',c,k),load(F+'/new',c,k)
            except FileNotFoundError: print(c,'missing'); continue
            i,j=once(a),once(b); mi,mj=a['m'][i],b['m'][j]
            print(f"{c:22s} date {a['date']}+{a['fill']} -> {b['date']}+{b['fill']} trips {a['trips']:7d} -> {b['trips']:7d}  bus stops {(~mi).sum():8d} -> {(~mj).sum():8d} ({100*((~mj).sum()/max(1,(~mi).sum())-1):+.1f}%)  trains {mi.sum():7d} -> {mj.sum():7d} ({100*(mj.sum()/max(1,mi.sum())-1):+.1f}%)")
            (sa,pa),(sb,pb)=squares(a,i),squares(b,j); u=np.unique(np.r_[sa,sb]); A=np.zeros((len(u),6)); B=A.copy(); np.add.at(A,(np.searchsorted(u,sa),pa),1); np.add.at(B,(np.searchsorted(u,sb),pb),1)
            for z,p in zip(*np.nonzero((A>=100)&(B<.9*A))):
                near=(np.abs(u//1000-u[z]//1000)<=1)&(np.abs(u%1000-u[z]%1000)<=1)   # a stop that only moved to the next square
                y,x=divmod(int(u[z]),1000); la=(y+.5)*25/111.2; lo=(x+.5)*25/(111.2*np.cos(np.radians(la)))-40; here=np.argsort(-grid(a,i,1.0*(mi==(p>2)))*(np.hypot((a['la']-la)*111.2,(a['lo']-lo)*111.2*np.cos(np.radians(la)))<14))[0]
                S.append((A[z,p]-B[z,p],1-B[z,p]/A[z,p],c,'train' if p>2 else 'bus',('<9','9-16','>16')[p%3],int(A[z,p]),int(B[z,p]),round(la,2),round(lo,2),a['name'](here),round(1-B[near,p].sum()/A[near,p].sum(),2)))
            ua,ub=grid(a,i,1.0*mi),grid(b,j,1.0*mj); ia,ib=np.flatnonzero(ua),np.flatnonzero(ub)
            for z in ia[ua[ia]>=20]:
                f=np.cos(np.radians(a['la'][z])); close=lambda D,l,r:l[np.hypot((D['la'][l]-a['la'][z])*111.2,(D['lo'][l]-a['lo'][z])*111.2*f)<r]
                x,y=ua[close(a,ia,1)].sum(),ub[close(b,ib,1)].sum()
                if y<.7*x: R.append((1-y/x,int(x),int(y),c,a['name'](z),round(a['la'][z],3),round(a['lo'][z],3)))
        print('-- squares, largest share lost, with 250 calls or more'); [print(*s) for s in sorted([s for s in S if s[5]>=250],key=lambda s:-s[1])[:25]]
        print('-- squares, most calls lost'); [print(*s) for s in sorted(S,key=lambda s:-s[0])[:25]]
        print('-- stations',len(R)); [print(*r) for r in sorted(R,key=lambda r:-r[0]*min(r[1],200))[:35]]
        n={}; [n.__setitem__(s[2],n.get(s[2],0)+1) for s in S]; print('squares with a loss over 10%:',n)
if __name__=='__main__': {'extract':extract,'compare':compare}[sys.argv[1]](*sys.argv[2:])
