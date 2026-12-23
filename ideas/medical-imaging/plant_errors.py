# A phantom: 40 spots of Germany lose one direction of all trips that call within 3 km. Writes FOLDER_planted, and the spots. Then symmetry must find them.
import sys, os, numpy as np, struct, shutil
S = sys.argv[1]; T = S + '_planted'; os.makedirs(T + '/out', exist_ok=True)
for f in os.listdir(S):
    if f.endswith('.bin') and f != 'weekday.bin' and not os.path.exists(T + '/' + f): os.symlink(S + '/' + f, T + '/' + f)
def rd(b):
    o = {}
    for e in range(struct.unpack_from('<I', b, 12)[0]):
        at = 64 + 40 * e; c, off = struct.unpack_from('<II', b, at + 28); o[bytes(b[at:at + 24]).rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[b[at + 24]], c, off) if c else None
    return o
b = bytearray(open(S + '/weekday.bin', 'rb').read()); d = rd(b); t = rd(open(S + '/tiles.bin', 'rb').read()); la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
ns = int(d['hop_arrival_station'].max()) + 2; tile_of = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); order = np.argsort(-t['access_seconds'].astype(int)); sla, slo = np.full(400000, np.nan), np.full(400000, np.nan)
sla[t['access_stations'][order]] = la[tile_of[order]]; slo[t['access_stations'][order]] = lo[tile_of[order]]                  # a station lies where its nearest tile lies
rng = np.random.default_rng(4); spots = rng.integers(len(la), size=40); first = np.r_[0, np.cumsum(d['trip_hops'])][:-1]; trip = np.repeat(np.arange(len(first)), d['trip_hops']); last = d['hop_arrival_station'][first + d['trip_hops'] - 1]
start = d['trip_first_station']; away = np.where(np.abs(slo[last] - slo[start]) > 1e-3, slo[last] > slo[start], sla[last] > sla[start]); gone = np.zeros(len(first), bool)
for s in spots:
    near = ((sla - la[s]) * 111) ** 2 + ((slo - lo[s]) * 111 * np.cos(np.radians(la[s]))) ** 2 < 9; hit = np.zeros(len(first), bool); hit[trip[near[d['hop_arrival_station']]]] = 1; hit |= near[start]
    local = hit & (d['trip_mode'] != 2); gone |= local & away
print('trips taken out', gone.sum(), 'of', len(gone), 'kinds of vehicle', np.bincount(d['trip_mode']))
f = d['hop_flags']; flags = f.copy(); flags[gone[trip]] = 0; at = bytes(b).find(b'hop_flags\0', 64) ; off = struct.unpack_from('<I', b, at + 32)[0]; b[off:off + len(flags)] = flags.tobytes(); open(T + '/weekday.bin', 'wb').write(b); np.save(T + '/spots.npy', spots)
print(' '.join(map(str, [774886, 1165565, 1056264, 527915])), file=open(S + '/hubs', 'w'))
