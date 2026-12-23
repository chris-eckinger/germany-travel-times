# smaller station files for the search box, same order of the stations, only deflate. D: work folder; files as arguments
import sys,zlib,struct,numpy as np,collections
sys.path.insert(0,'prep'); from container import read_container
Z=lambda b:len(zlib.compress(b,9)); T=collections.Counter(); n=0
def planes(d):
    y=np.where(d<0,-2*d-1,2*d).astype(np.int64); return b''.join((y>>(8*k)&255).astype('u1').tobytes() for k in range(1+max(0,int(y.max()).bit_length()-1)//8))
for f in sys.argv[1:]:
    if open(f,'rb').read(8)!=b'GTTDATA1': continue
    s=read_container(f)[1]
    if 'names_utf8' not in s: continue
    n+=len(s['latitude_e7']); T['now: coordinates']+=Z(s['latitude_e7'].tobytes())+Z(s['longitude_e7'].tobytes()); T['now: offsets']+=Z(s['name_offsets'].tobytes()); T['now: names']+=Z(s['names_utf8'].tobytes())
    ln=np.diff(s['name_offsets'].astype(int)); T['lengths']+=Z(planes(ln)) 
    for u in (1,10,100,1000):
        a=np.rint(s['latitude_e7']/u).astype(np.int64); b=np.rint(s['longitude_e7']/u).astype(np.int64); T[f'coordinates, steps, unit {u*1.11:.0f} cm']+=Z(planes(np.diff(a,prepend=0)))+Z(planes(np.diff(b,prepend=0)))
    raw=s['names_utf8'].tobytes(); o=s['name_offsets']; names=[raw[o[i]:o[i+1]] for i in range(len(o)-1)]
    # name = how many bytes it shares with the one before, then the rest
    pre=[]; rest=[]; last=b''
    for x in names:
        k=0
        while k<min(len(x),len(last),255) and x[k]==last[k]: k+=1
        pre.append(k); rest.append(x[k:]); last=x
    T['names, shared start with the one before']+=Z(bytes(pre))+Z(b'\n'.join(rest)); T['names with line ends (no lengths)']+=Z(b'\n'.join(names))
print(n,'stations'); [print(f'{v/1e6:7.2f} MB  {k}') for k,v in T.items()]
