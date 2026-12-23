"""python3 scout_places.py F COUNTRY OUT: 96 places of a country for scout_country: the tile with most residents in each of the 49 most populated squares of 20 km ("cities"), then 47 random tiles with a stop."""
import numpy as np, json, struct, sys
F = sys.argv[1] + '/'
def st(file, n):
    b = open(F + file, 'rb').read()
    for e in range(struct.unpack_from('<I', b, 12)[0]):
        at = 64 + 40 * e
        if b[at:at + 24].rstrip(b'\0').decode() == n: c, o = struct.unpack_from('<II', b, at + 28); return np.frombuffer(b, '<i4', c, o)
a, z = json.load(open(F + 'ranges.json'))[sys.argv[2]]; w = np.maximum(st('ids.bin', 'population')[a:z], 0).astype(float); la, lo, of = st('tiles.bin', 'latitude_e7')[a:z] / 1e7, st('tiles.bin', 'longitude_e7')[a:z] / 1e7, st('tiles.bin', 'access_offsets')[a:z + 1]
stop = np.diff(of) > 0; q = np.unique(np.c_[la * 110.6 // 20, lo * 111.3 * np.cos(np.radians(la.mean())) // 20].astype(int), axis=0, return_inverse=True)[1].ravel(); s = np.argsort(-np.bincount(q, w))[:49]; v = np.where(stop, w, -1)
city = [int(np.flatnonzero(q == k)[v[q == k].argmax()]) for k in s]; rnd = np.random.default_rng(3).choice(np.setdiff1d(np.flatnonzero(stop), city), 47, replace=False); p = a + np.r_[city, rnd]; open(sys.argv[3], 'w').write('\n'.join(map(str, p)) + '\n'); print(sys.argv[2], z - a, 'tiles', f'{stop.mean():.0%} with a stop')
