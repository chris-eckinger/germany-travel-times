# same_regions.py OLD_REGIONS_JSON OLD_FOLDER NEW_REGIONS_JSON NEW_FOLDER : which parts of the region files stay the same from one data version to the next
# (folders: what the names in regions.json start from). Regions are matched by their outline; walks in files of their own are put back first.
import zlib,json,sys,numpy as np
o,n=json.load(open(sys.argv[1])),json.load(open(sys.argv[3]));NAMES='change foot_n foot_to foot_sec pairs edge_n edge_to edge_ride len first mode nprof ntrips rank flags ride dwell start prof mask global'.split()
def parts(r,folder):
    rd=lambda f:zlib.decompress(open(folder+'/'+f,'rb').read());b=rd(r['file'])
    if 'walks' in r:
        w=rd(r['walks']);_,count,second,third=np.frombuffer(w,'<i4',4);h=np.frombuffer(b[:168],'<i4').copy();at=h[22];lists=w[16:]
        h[7]=count;h[23]=at+second;h[24]=at+third;h[25:]+=len(lists);b=h.tobytes()+b[168:at]+lists+b[at:]
    e=[*np.frombuffer(b[:168],'<i4')[21:],len(b)];return [b[e[k]:e[k+1]] for k in range(21)]
compared=0
for i,b in enumerate(n['regions']):
    a=next((r for r in o['regions'] if r['box']==b['box']),None)
    if a is None: print(i,'outline is new');continue
    x,y=parts(a,sys.argv[2]),parts(b,sys.argv[4]);compared+=1;print(i,'changed:',' '.join(NAMES[k] for k in range(21) if x[k]!=y[k]) or 'nothing')
print(compared,'regions compared')
