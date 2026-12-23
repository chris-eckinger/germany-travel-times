# part files of the trial in the project's container; and one residents file for both sides of the comparison
import sys,glob,os,json,numpy as np; D=__import__('os').environ['D']+'/'; sys.path.insert(0,'prep'); from container import write_container
z=np.load(D+'all.npz'); r=np.fromfile(D+'codec.in','<i4',4+len(z['c_n'])); split=r[4:].astype(bool); pop=z['s_population']; W=D+'site/web/'
cp=np.full(len(split),5,'<u4'); cp[split]=np.maximum(20,pop.reshape(-1,7).sum(1)); write_container(W+'residents.bin','population',{'population':cp},True)
tot=0; parts=[]
for f in sorted(glob.glob(D+'raw/part-*.raw')):
    b=open(f,'rb').read(); h=np.frombuffer(b[:32],'<i4'); p,n,ns,cw,sw,a,bb,s0=[int(v) for v in h]; i=32
    sl=slice(p,p+n); q=pop[s0:s0+ns]; e=np.diff(z['c_h3_low'][sl].astype(np.int64),prepend=0).astype(np.uint32)
    st={'h3_low_steps':e,'h3_high':z['c_h3_high'][sl],'split':np.packbits(split[sl],bitorder='little'),'population':q}
    name=os.path.basename(f)[:-4]+'.bin'; write_container(W+name+'.x','walks',st,True); x=open(W+name+'.x','rb').read(); os.remove(W+name+'.x')
    open(W+name,'wb').write(np.array([len(x),n,ns,cw,sw,a,bb,int(cw+sw-0)],'<u4').tobytes()+x+b'\0'*(-len(x)%4)+b[32:]); parts.append({'file':name,'tiles':n,'fine':ns}); tot+=os.path.getsize(W+name)
import glob as g
def old(k): 
    o=[];first=0
    for f in sorted(g.glob(D+f't/{k}-*.bin')):
        from container import read_container
        s=read_container(f)[1]; o.append({'file':{'file':'./'+os.path.basename(f)},'first_tile':first,'tiles':len(s['h3_low']),'access_entries':len(s['access_seconds'])}); first+=len(s['h3_low'])
    return o
c,s=old('coarse'),old('split'); su=lambda x,k:sum(y[k] for y in x)
json.dump({'tiles':{'count':su(c,'tiles'),'access_entries':su(c,'access_entries'),'parts':c,'population':{'file':{'file':'./residents.bin'}}},'finer_tiles':{'resolution':9,'least_residents':20,'groups':{'split':{'tiles':su(s,'tiles'),'access_entries':su(s,'access_entries'),'parts':s}}},'new':parts},open(W+'m.json','w'))
o=sum(os.path.getsize(f) for f in g.glob(D+'t/coarse-*.bin')+g.glob(D+'t/split-*.bin')); print('old',o/1e6,'new',tot/1e6,'parts',len(parts))
