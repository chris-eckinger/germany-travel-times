import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
g=lambda v:f'{100*np.mean(v):.1f} ({100*np.min(v):.1f})';ok=lambda a,b:np.mean(st(a)==st(b))
for nm,P in (('random',range(16)),('cities',range(16,32))):
  for d in '01':
    for j,k in enumerate(('0.5','1','2')):
      r={x:[] for x in ('unchanged','16 marks','shift from 16 far tiles','shift from tiles under 60 min','from 60 to 150 min','marks + shift 60 to 150')};s=[]
      for i in P:
        x=np.fromfile(f'lab/np_{d}_{i}','<u2').reshape(7,19989,24)@D;o,e,t=x[0],x[1+j],x[4+j];rg=np.random.default_rng(i);far=rg.choice(19989,16);a=t<60;b=(t>=60)&(t<150)
        md=lambda q,w:np.median(q[w]) if w.any() else 0
        r['unchanged'].append(ok(o,t));r['16 marks'].append(ok(e,t));r['shift from 16 far tiles'].append(ok(o+np.median((t-o)[far]),t));r['shift from tiles under 60 min'].append(ok(o+md(t-o,a),t));r['from 60 to 150 min'].append(ok(o+md(t-o,b),t));r['marks + shift 60 to 150'].append(ok(e+md(t-e,b),t));s.append(abs(np.median(t-o)))
      print(nm,'to from'.split()[int(d)],k,'km |',' | '.join(f'{x} {g(v)}' for x,v in r.items()),'| middle shift %.0f min'%np.median(s))
