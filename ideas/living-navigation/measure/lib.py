import numpy as np, json, os
S=os.environ['D']   # the folder of matrix.c's output
meta=json.load(open(S+'/meta.json')); C=meta['cols']; NT=meta['test']; NA=meta['anchors']
def rows(direction=1,parts=4):
    ns=NT+NA; out=np.full((ns,C,4),0,np.uint16); have=np.zeros(ns,bool)
    for p in range(parts):
        a=np.memmap(f'{S}/m{direction}_{p}.u16',np.uint16,'r'); n=a.size//(4*C); a=a[:n*4*C].reshape(n,C,4)
        idx=np.arange(p,ns,parts)[:n]; out[idx]=a; have[idx]=True
    return out,have
def overall(x): return ((2.*x[...,0]+x[...,1]+2.*x[...,2])/50).astype(np.float32)
la=np.fromfile(S+'/collat.i32',np.int32)/1e7; lo=np.fromfile(S+'/collon.i32',np.int32)/1e7
sla=np.fromfile(S+'/srclat.i32',np.int32)/1e7; slo=np.fromfile(S+'/srclon.i32',np.int32)/1e7
def km(a,b,c,d):
    x=np.radians(d-b)*np.cos(np.radians((a+c)/2)); y=np.radians(c-a); return 6371*np.hypot(x,y)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99])
step=lambda v:np.digitize(v,B)
def score(est,true,mask=None):
    e=np.abs(est-true); s=np.abs(step(est)-step(true)); 
    r=lambda m:f'n={m.sum():8d} median err {np.median(e[m]):5.1f} min, rel {100*np.median(e[m]/np.maximum(true[m],10)):4.1f}% p90 {np.percentile(e[m],90):5.0f} | same step {100*(s[m]==0).mean():4.0f}% within one {100*(s[m]<=1).mean():4.0f}% bias {np.median((est-true)[m]):5.1f}'
    ok=true<1439; out=[]
    for n,l,h in (('all',0,1440),('<2h',0,120),('2-6h',120,360),('>6h',360,1440)):
        out.append(f'   {n:5s}'+r(ok&(true>=l)&(true<h)))
    return '\n'.join(out)
