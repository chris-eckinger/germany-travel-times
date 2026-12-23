# "connected like X": can a place's connection be told by naming a known place with nearly the same reach curve?
from lib import *
first=NA+NT; R,_=rows(); R=np.asarray(R)[:,first:].astype(np.float32)/10; pop=np.fromfile(S+'/colpop.i32',np.int32)[first:].astype(np.float32)
ST=np.array([30,45,60,90,120,180,240,300]); day=(2*R[...,0]+R[...,1]+2*R[...,2])/5
curve=lambda T:np.stack([(pop*(T<=s)).sum(1) for s in ST],1)
c=curve(day); n=curve(R[...,3]); lg=lambda x:np.log2(x+2000)      # 2000 residents added so that empty places do not dominate
C1,N1=lg(c),lg(n); tiles=np.arange(NT); big=np.arange(NT,NT+NA)
mean=(pop*day).sum(1)/pop.sum()
def test(name,cand,who=tiles):
    out=[]
    for i in who:
        k=cand[cand!=i]; k=k[km(sla[i],slo[i],sla[k],slo[k])>50]     # not simply the neighbour
        d=np.abs(C1[k]-C1[i]).mean(1); o=np.argsort(d); j=k[o[0]]; r=np.abs(C1[k]-C1[i])
        out.append((d[o[0]],np.abs(C1[j]-C1[i]).max(),np.abs(N1[j]-N1[i]).mean(),np.abs(N1[k]-N1[i]).mean(1).mean(),abs(mean[j]-mean[i]),np.abs(mean[k]-mean[i]).mean()))
    o=np.array(out); f=2**o[:,0]-1; g=2**o[:,1]-1
    print(f'{name}: residents in reach differ by {100*np.median(f):.0f}% (middle), {100*np.percentile(f,90):.0f}% (worst tenth); worst single step {100*np.median(g):.0f}% | night, not used for the choice: twin {100*(2**np.median(o[:,2])-1):.0f}%, any place {100*(2**np.median(o[:,3])-1):.0f}% | mean time to all: twin {np.median(o[:,4]):.0f} min, any {np.median(o[:,5]):.0f} | good twin (under 25%): {100*(f<.25).mean():.0f}%')
test('random tile, named after one of 512 big stations',big); test('random tile, named after one of 60 biggest',big[:60]); test('random tile, twin among 239 random tiles',tiles); test('random tile, any of 751',np.arange(NT+NA)); test('big station, twin among big stations',big,big)
print('twin chosen by one number instead of the curve:')
G=lg((pop*.5**(day/20)).sum(1)*50); one={'gravity, 20 min':G[:,None],'residents within 45 min':C1[:,1:2],'within 2 h':C1[:,4:5],'within 45 min and 2 h':C1[:,[1,4]],'mean time':-mean[:,None]/30,'curve':C1}
for who,cand,w in (('random tiles',np.arange(NT+NA),tiles),('big stations',big,big)):
    for nm,F in one.items():
        o=[]
        for i in w:
            k=cand[cand!=i]; k=k[km(sla[i],slo[i],sla[k],slo[k])>50]; j=k[np.argmin(np.abs(F[k]-F[i]).mean(1))]; o.append((np.abs(C1[j]-C1[i]).mean(),np.abs(N1[j]-N1[i]).mean(),abs(mean[j]-mean[i])))
        o=np.median(np.array(o),0); print(f'  {who}, {nm:24s} day curve {100*(2**o[0]-1):.0f}% off, night {100*(2**o[1]-1):.0f}%, mean time {o[2]:.0f} min')
