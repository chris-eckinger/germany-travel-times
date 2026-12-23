"""python3 block_station.py W OUT: for each main station a copy of the inputs in which changing there takes an hour (idea 5e). Links the other files; then sample.c runs on each folder.
A main station = every station within 600 seconds on foot of the tile at the coordinates that has trains, and at least a twentieth of the train calls of the busiest one there."""
import numpy as np, os, struct, sys
W, OUT = sys.argv[1:3]
HUBS = {'Hannover': (52.3767, 9.7410), 'Frankfurt': (50.1070, 8.6632), 'Köln': (50.9430, 6.9589), 'Mannheim': (49.4794, 8.4699), 'Fulda': (50.5546, 9.6841), 'Göttingen': (51.5366, 9.9264), 'Erfurt': (50.9725, 11.0383), 'Leipzig': (51.3455, 12.3821),
        'Nürnberg': (49.4456, 11.0825), 'Würzburg': (49.8017, 9.9358), 'Stuttgart': (48.7840, 9.1817), 'München': (48.1403, 11.5583), 'Hamburg': (53.5530, 10.0067), 'Berlin': (52.5251, 13.3694), 'Karlsruhe': (48.9936, 8.4019), 'Dortmund': (51.5178, 7.4593)}
def streams(name):
    b = bytearray(open(f'{W}/in/{name}.bin', 'rb').read()); o = {}
    for e in range(struct.unpack_from('<I', b, 12)[0]):
        at = 64 + 40 * e; c, off = struct.unpack_from('<II', b, at + 28); o[bytes(b[at:at + 24]).rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[b[at + 24]], c, off if c else 0)
    return b, o
if __name__ == '__main__':
    _, d = streams('weekday'); _, t = streams('tiles'); print('kinds of vehicle, trips:', np.bincount(d['trip_mode']))
    train = np.repeat(d['trip_mode'] > 0, d['trip_hops']); calls = np.bincount(d['hop_arrival_station'][train], minlength=len(streams('stations')[1]['change_row']))
    la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
    for name, (y, x) in HUBS.items():
        k = np.argmin(np.hypot(la - y, (lo - x) * .63)); a = slice(t['access_offsets'][k], t['access_offsets'][k + 1]); s = np.unique(t['access_stations'][a][t['access_seconds'][a] <= 600]); s = s[calls[s] >= max(1, calls[s].max() / 20)]
        b, o = streams('stations'); new = o['change_rows'].size // 4 - 1; print(name, 'stations', s.tolist(), 'train calls', calls[s].tolist())
        folder = f'{OUT}/{name}'; os.makedirs(folder, exist_ok=True)
        for f in ('weekday', 'friday', 'sunday', 'saturday', 'footpaths', 'tiles'):
            if not os.path.lexists(f'{folder}/{f}.bin'): os.symlink(os.path.abspath(f'{W}/in/{f}.bin'), f'{folder}/{f}.bin')
        # one row more: rewritten at the end of the file, as the rows stand last
        rows = np.r_[o['change_rows'], [1800, 1800, 1800, 0]].astype('<i4'); cr = o['change_row']; cr[s] = new + 1; at = 64 + 40; off = struct.unpack_from('<I', b, at + 32)[0]
        struct.pack_into('<I', b, at + 28, len(rows)); struct.pack_into('<I', b, at + 36, rows.nbytes); assert off + o['change_rows'].nbytes == len(b); open(f'{folder}/stations.bin', 'wb').write(bytes(b[:off]) + rows.tobytes())
