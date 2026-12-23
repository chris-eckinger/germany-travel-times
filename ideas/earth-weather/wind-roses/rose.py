# how far one gets in an hour in each of 12 directions (residents ignored): from the prepared starts within reach of the collected tiles
import json,numpy as np
for f in ('Frankfurt','Prague','Leeds','Toulouse','Goteborg','Tartu'):
    D=json.load(open(f+'.json'));rd=D['round'];la,lo=[np.array([q[i] for q in rd]) for i in(2,3)];F=np.array(D['from'],float);out=[]
    P=D['prepared']+D['tests'];big=np.argsort([-q[4] for q in P])[:3]
    for i in big:
        q=P[i];dx=(lo-q[3])*111.32*np.cos(np.radians(q[2]));dy=(la-q[2])*110.57;d=np.hypot(dx,dy);b=(np.degrees(np.arctan2(dx,dy))+15)%360//30
        r=[]
        for s in range(12):
            k=(b==s)&(d<60);o=np.argsort(d[k]);ok=(F[i][k][o]<=60);dd=d[k][o]
            # reach: area reached in the sector as a radius, so single far tiles count little
            r.append(np.sqrt(ok.sum()*5.16*12/np.pi))
        out.append(r);print(f"{f:10s} {q[2]:.3f} {q[3]:.3f} residents {q[4]:5.0f}  N..",' '.join(f'{x:4.0f}' for x in r),f'| km, longest/shortest {max(r)/max(min(r),1):.1f}')
