# lands.py PAGE FILES WORK PREP OBS : the capital's main station of every live country (South Tyrol and Trentino: Bolzano) against the residents of its own country; for Germany also 19 cities. PAGE = git ref and folder of the live page's lists, REF:docs/page; FILES = the same for the timetable files they name (their names carry a fingerprint). PREP = folder with container.py, OBS = border-stops/obs.c compiled
import sys,json,subprocess,os,numpy as np
from scipy.spatial import cKDTree
from concurrent.futures import ThreadPoolExecutor
R,F,W,PREP,OBS=sys.argv[1:6];sys.path.insert(0,PREP);from container import read_container
os.makedirs(W,exist_ok=True);git=lambda p,R=R:subprocess.run(['git','show',f'{R}/{p}'],capture_output=True,check=True).stdout
def rd(p,t):
    f=f'{W}/{t}.bin';open(f,'wb').write(git(p,F));s=read_container(f)[1];os.remove(f);return s
C=json.loads(git('countries.json'))['countries'];M=json.loads(git('manifest.json'));M['name']='Germany';MP=M['tiles']['population']['file']['file'];M['tiles']={'coarse':{'parts':M['tiles']['parts']}};C['germany']=M
# main station (or, without railways, the central bus station) of the capital
AT=dict(germany=('Berlin',52.5251,13.3694),luxembourg=('Luxembourg',49.6000,6.1342),netherlands=('Amsterdam',52.3789,4.9003),denmark=('Copenhagen',55.6727,12.5646),belgium=('Brussels',50.8357,4.3365),czechia=('Prague',50.0830,14.4353),slovakia=('Bratislava',48.1588,17.1065),slovenia=('Ljubljana',46.0583,14.5108),ireland=('Dublin',53.3531,-6.2459),finland=('Helsinki',60.1719,24.9414),estonia=('Tallinn',59.4401,24.7369),latvia=('Riga',56.9466,24.1207),lithuania=('Vilnius',54.6703,25.2845),sweden=('Stockholm',59.3303,18.0586),norway=('Oslo',59.9109,10.7527),cyprus=('Nicosia',35.1713,33.3616),iceland=('Reykjavík',64.1437,-21.9145),france=('Paris',48.8809,2.3553),spain=('Madrid',40.4066,-3.6893))
AT['great-britain']=('London',51.5308,-0.1238);AT['south-tyrol-trentino']=('Bolzano',46.4967,11.3583);AT['romania']=('Bucharest',44.4462,26.0744);assert set(C)<=set(AT),set(C)-set(AT)
CITY=[('Hamburg',53.5528,10.0079),('Munich',48.1403,11.5596),('Cologne',50.9430,6.9587),('Frankfurt',50.1072,8.6638),('Leipzig',51.3451,12.3817),('Hanover',52.3765,9.7411),('Dresden',51.0399,13.7329),('Nuremberg',49.4456,11.0830),('Görlitz',51.1468,14.9783),('Bremen',53.0818,8.8131),('Freiburg',47.9975,7.8410),('Rostock',54.0782,12.1307),('Kassel',51.3181,9.4903),('Erfurt',50.9721,11.0373),('Göttingen',51.5380,9.9294),('Dortmund',51.5172,7.4595),('Berlin',52.5256,13.3691),('Schwerin',53.6347,11.4075),('Saarbrücken',49.2411,6.9910)]
def one(k):
    c=C[k];s=rd(c['stations']['file']['file'],k);ll=np.c_[s['latitude_e7'],s['longitude_e7']]/1e7;N=len(ll);o=s['name_offsets'];b=s['names_utf8'].tobytes();name=lambda i:b[o[i]:o[i+1]].decode()
    d=rd(c['days']['weekday']['file']['file'],k);L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];r=d['hop_ride'].astype(np.int64);w=d['hop_dwell'].astype(np.int64)
    if 'long_ride_hop' in d: r[d['long_ride_hop']]=d['long_ride_seconds'];w[d['long_dwell_hop']]=d['long_dwell_seconds']
    w[st]=0;m=np.cumsum(r+w);a=m-np.repeat((m-r-w)[st],L)+np.repeat(d['trip_start_time'].astype(np.int64)+(3600 if k=='romania' else 0),L);g=d['hop_arrival_station'].astype(np.int64);f=np.r_[0,g[:-1]];f[st]=d['trip_first_station'];f[d['mismatch_hop']]=d['mismatch_station']
    # Romania's file runs on the German clock: one hour on, so that 6 to 20 h is local time everywhere
    X=np.c_[np.repeat(np.arange(len(L)),L),f,g,a-r,a,d['hop_flags']&3];cnt=np.bincount(X[(X[:,5]&1)>0,1],minlength=N);tr=(d['trip_mode'][X[:,0]]==2)&((X[:,5]&1)>0);ctr=np.bincount(X[tr,1],minlength=N)
    Y=X.copy();Y[:,3:5]+=86400;Y[:,0]+=len(L);X=np.r_[X,Y];X[np.lexsort((X[:,4],X[:,3]))].astype('<i4').tofile(f'{W}/{k}.con');T=len(L);del X,Y
    p=rd(c['footpaths']['file']['file'],k);q=np.c_[np.repeat(np.arange(N),np.diff(p['footpath_offsets'].astype(np.int64))),p['footpath_targets'],p['footpath_seconds']];q.astype('<i4').tofile(f'{W}/{k}.walks');np.zeros(N,'u1').tofile(f'{W}/{k}.reg')
    H=[]
    for n,y,x in ([AT[k]]+(CITY if k=='germany' else []))[::-1]:
        D=np.hypot((ll[:,0]-y)*110.57,(ll[:,1]-x)*111.3*np.cos(np.radians(y)));z=np.flatnonzero(D<.4);h=z[np.argmax(ctr[z]*1000+cnt[z])] if len(z) else D.argmin();H.append(h)
    np.array(H[::-1],'<i4').tofile(f'{W}/{k}.o')
    subprocess.run([OBS,str(N),f'{W}/{k}.con',f'{W}/{k}.walks',f'{W}/{k}.o',f'{W}/{k}.t','0','1',str(N),f'{W}/{k}.reg'],check=True);v=np.fromfile(f'{W}/{k}.t_0','<f4').reshape(len(H),N,2)[:,:,0];v=np.where(v>=0,v,np.inf)
    [os.remove(f'{W}/{k}.{e}') for e in('con','walks','reg','o','t_0')];ys=[];ps=[]
    for part in c['tiles']['coarse']['parts']:
        t=rd(part['file']['file'],k);ao=t['access_offsets'].astype(np.int64);has=np.flatnonzero(np.diff(ao)>0);y=np.full((len(H),len(ao)-1),np.inf);y[:,has]=np.minimum.reduceat(v[:,t['access_stations']]+t['access_seconds']/60,ao[has],axis=1);ys.append(y);ps.append(t['population'].astype(float) if 'population' in t else np.zeros(y.shape[1]))
    Y_,p=np.concatenate(ys,axis=1),(rd(MP,k)['population'].astype(float) if k=='germany' else np.concatenate(ps));y=Y_[0];o_=np.argsort(y);cum=np.cumsum(p[o_])/p.sum();half=y[o_][np.searchsorted(cum,.5)];return f"{k:21} {n:11} at '{name(h)}' trains {ctr[h]} all {cnt[h]}, {D[h]:.2f} km | trips {T}, residents {p.sum()/1e6:.2f} M | half in {half/60:.1f} h, within 2 h {p[y<120].sum()/p.sum():.0%}, not at every hour {p[~np.isfinite(y)].sum()/p.sum():.1%} | {c['days']['weekday']['date']}",k,Y_,p
with ThreadPoolExecutor(3) as e: res=[(print(a,flush=True),(k,y,p))[1] for a,k,y,p in e.map(one,sorted(C))]
np.savez(W+'/lands.npz',**{k+'_y':y for k,y,p in res},**{k+'_p':p for k,y,p in res})
