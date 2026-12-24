"""drift.py: minutes learnt on the weekday (120 places per country, exact times), used on another timetable: Friday, D-Ticket only, the state before the update."""
import numpy as np,json,warnings,sys,re
warnings.simplefilter('ignore')
S=sys.argv[1];src=open('minutes_18h.py').read();head=src[:src.index("print(f'== {k}")]
info=json.load(open(S+'old/info.json'));wide,stops=info['wide'],info['stops'];tot=wide  # main file: every tile that is no stop
LIM=1080;gone=np.fromfile(S+'old/old.tiles','i4')[1:][:wide]<0;print('tiles that the old state does not have',gone.mean().round(4));only=re.compile(sys.argv[2] if len(sys.argv)>2 else '.');B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99])
for ci,c in enumerate(('germany','france','norway','sweden','slovenia')):
    sys.argv=['x',S+'sc/run',S+'sc/run3',c,S+'sc/europe',str(LIM)];g={};exec(head,g);W=g['W'];idx=np.load(S+f'old/{c}.idx.npy');a0,w0,s0,n0=info['info'][c];pre={}
    for way in (0,1):
        est,s,(who,e)=g['minutes'](way);pre[way]=(who[:W],e[:W],s[:W])
    step=lambda v:np.searchsorted(B,v,'left')
    for name in ('weekday','before','friday','ticket'):
        if not only.search(name):continue
        if name!='weekday':
            try:x=np.fromfile(S+f'old/{name}.0','u2').reshape(-1,2,wide);h=np.fromfile(S+f'old/{name}.0.h','u2').reshape(-1,2,stops,14)
            except (FileNotFoundError,ValueError):print(name,'not complete');continue
        for way in (0,1):
            who,e,s=pre[way];r=[]
            for j,p in enumerate(idx):
                if name=='weekday':f=g['V'][p,way,1,:W,0];q=g['Q'][p,way]
                else:
                    k=j*5+ci
                    if k>=len(x) or k>=len(h):continue
                    f=x[k,way,a0:a0+W]/10;q=np.minimum(h[k,way,s0:s0+n0],1440).astype('f4')
                y=np.clip(q[who]+e[:,None],0,1440)@g['hw'];v=np.zeros(W,bool);v[g['wide'][p]]=1;o=v&~g['inside'][p][:W]&(f>0)&(~((name=='before')&gone[a0:a0+W]))
                row=[]
                for wide_by in (1,1.5,2):
                    a=step(y);u=(y<LIM)&(step(np.maximum(y-s*wide_by,0))==a)&(step(np.minimum(y+s*wide_by,1440))==a)&o;b=step(f);row+=[o.sum(),u.sum(),(u&(a!=b)).sum(),(u&(abs(a-b)>1)).sum()]
                r.append(row)
            r=np.array(r).astype(float)
            print(f"{c:9}{('to','from')[way]:5}{name:8} places {len(r)}",*[f"| spread x{m}: shown {r[:,4*i+1].sum()/r[:,4*i].sum():.0%}, later another {r[:,4*i+2].sum()/r[:,4*i+1].sum():.2%}, worst place {np.nanmax(r[:,4*i+2]/r[:,4*i+1]):.1%}, two steps {r[:,4*i+3].sum()/r[:,4*i+1].sum():.2%}" for i,m in enumerate((1,1.5,2))],flush=True)
