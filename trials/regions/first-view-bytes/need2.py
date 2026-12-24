# need2.py SCRATCH: what a first wide view loaded after the place was added, against what its tiles need. Regions of a tile: those of all stations in its walking list.
import json,re,sys,collections,numpy as np,os
S=sys.argv[1]+'/';T=S+'e1/docs/trial/';j=json.load(open(T+'regions.json'));ix=json.load(open(T+'regions-6a2c31799220d91b-41b0aaf2/index.json'))['regions'];sz={int(k):v for k,v in json.load(open(S+'by/sizes.json')).items()};E=S+'sc/europe/'
a=np.load(S+'ea/large.npy');cell=np.load(S+'ea/large_region.npy');lat=np.fromfile(E+'tile_latitudeE7.Int32Array','i4')[a]/1e7;lon=np.fromfile(E+'tile_longitudeE7.Int32Array','i4')[a]/1e7
off=np.memmap(E+'tile_accessOffsets.Uint32Array','u4','r');st=np.memmap(E+'tile_accessStations.Int32Array','i4','r');part=np.fromfile(E+'part_b.i4','i4')
b0=off[a].astype('i8');n0=off[a.astype('i8')+1].astype('i8')-b0;where=np.repeat(np.arange(len(a)),n0);ent=np.arange(n0.sum())-np.repeat(np.cumsum(n0)-n0,n0)+np.repeat(b0,n0);rg=part[st[ent]]
bits=np.zeros(len(a),'u8');np.bitwise_or.at(bits,where,np.uint64(1)<<rg.astype('u8'))
regs=lambda m:{r for r in range(48) if (bits[m]>>np.uint64(r)&np.uint64(1)).any()}
afile=np.array([os.path.basename(x['a']) if x.get('a') else '' for x in ix],object);af=afile[cell]
tot=collections.defaultdict(list)
for n in ('frankfurt','lyon','stockholm','praha'):
    for d in ('laptop','phone'):
        q=json.load(open(f'{S}ea/out/bytes-{n}-{d}.json'));v=q['view'];H=v['north']-v['south'];W=v['east']-v['west']
        box=lambda m:(lat>v['south']-m*H)&(lat<v['north']+m*H)&(lon>v['west']-m*W)&(lon<v['east']+m*W)
        inn=box(0);V=regs(inn);M=regs(box(.2));F=[]
        for x in sorted(q['files'],key=lambda x:x['end']):
            if x['phase']=='after' or x['end']<q['clicked'] or x['bytes']<=0:continue
            F.append((os.path.basename(x['url'].split('?')[0]),x['bytes'],x['start'],x['end']-q['clicked']))
        c=collections.Counter();last=0;seen=set()
        for f,b,s,e in F:
            if f in seen:continue
            seen.add(f);m=re.match(r'regions-(\d+)-(walks-)?[0-9a-f]+\.bin',f);c['all']+=b
            if m:
                r=int(m[1]);t='walks' if m[2] else 'rides';c[t]+=b;k='view' if r in V else 'margin' if r in M else 'neither';c[t+k]+=b
                if k=='view':last=max(last,e)
                if t=='rides' and k=='view':c['days']+=b*(1-sz[r]['1']/sz[r]['0'])
                if t=='rides':c['days all']+=b*(1-sz[r]['1']/sz[r]['0'])
            elif f in set(afile):c['a']+=b;c['aout']+=b*(not (inn&(af==f)).any())
        early=sum(b for f,b,s,e in F if (m:=re.match(r'regions-(\d+)-(walks-)?[0-9a-f]+\.bin',f)) and int(m[1]) not in V and e<=last)
        o=c['ridesmargin']+c['walksmargin']+c['ridesneither']+c['walksneither'];M_=lambda k:c[k]/1e6
        print(f"{n+' '+d:17} {M_('all'):5.1f} MB until complete; region files {M_('rides')+M_('walks'):5.1f} | not for the view {o/1e6:4.1f} (margin {M_('ridesmargin')+M_('walksmargin'):.1f}), of these before the last one in view {early/1e6:4.1f} | other days, regions in view {M_('days'):.1f}, all {M_('days all'):.1f} | tiles out of view {M_('aout'):.1f} | last file for the view at {last/1000:.1f} of {(q['done']-q['clicked'])/1000:.1f} s | regions view {len(V)} margin {len(M)} loaded {len({x[0].split('-')[1] for x in F if re.match('regions-[0-9]',x[0])})}")
        for k,x in(('not for view',o),('before last',early),('other days in view',c['days']),('other days all',c['days all']),('tiles out',c['aout'])):tot[k].append(x/c['all'])
        tot['days + before last'].append((c['days']+early)/c['all']);tot['time after last'].append(1-last/(q['done']-q['clicked']))
print({k:f'{min(v):.0%} to {max(v):.0%}, middle {np.median(v):.0%}' for k,v in tot.items()})
