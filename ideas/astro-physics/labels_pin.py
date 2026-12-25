import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
f=lambda v:f'{100*np.mean(v):.1f} ({100*np.min(v):.1f})'
for d in '01':
  for j,km in enumerate((1,3,10,30)):
    r={k:[] for k in ('unchanged','one number, 64 far tiles','surroundings 150','16 labels','1 label','16 labels + surroundings')};err=[]
    for i in range(16):
      x=np.fromfile(f'lab/pin16_{d}_{i}','<u2').reshape(9,19989,24)@D;y=np.fromfile(f'lab/pin1_{d}_{i}','<u2').reshape(9,19989,24)@D
      o,e,t,e1=x[0],x[1+j],x[5+j],y[1+j];near=t<=150
      def ok(v): v=np.where(near,t,v);return np.mean(st(v)==st(t))
      sh=lambda v:v+np.median((t-v)[near]) if near.any() else v
      r['unchanged'].append(np.mean(st(o)==st(t)));r['one number, 64 far tiles'].append(np.mean(st(o+np.median((t-o)[np.random.default_rng(i).choice(np.where(~near)[0],64)]))==st(t)))
      r['surroundings 150'].append(ok(sh(o)));r['16 labels'].append(np.mean(st(e)==st(t)));r['1 label'].append(np.mean(st(e1)==st(t)));r['16 labels + surroundings'].append(ok(e+np.median((t-e)[near&(t>75)]) if (near&(t>75)).any() else e));err.append(np.percentile(abs(e-t),99))
    print(d,km,'km',' | '.join(f'{k} {f(v)}' for k,v in r.items()),'| 99% within',np.round(np.median(err)))
