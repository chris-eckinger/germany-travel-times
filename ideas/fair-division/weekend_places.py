# Cities and sampled tiles for weekend.c: python3 weekend_places.py <dump folder> <target folder>
import numpy as np, sys, json
D, O = sys.argv[1:3]; la, lo = (np.fromfile(f'{D}/tile_{n}E7.Int32Array', np.int32) / 1e7 for n in ('latitude', 'longitude')); own = np.fromfile(D + '/tile_accessOffsets.Uint32Array', np.uint32); ok = np.flatnonzero(own[1:] > own[:-1]); ok = ok[ok < len(la)]
CITIES = [('Berlin', 'DE', 52.5251, 13.3694), ('Hamburg', 'DE', 53.5528, 10.0067), ('Munich', 'DE', 48.1402, 11.56), ('Cologne', 'DE', 50.943, 6.9589), ('Frankfurt', 'DE', 50.1071, 8.6638), ('Stuttgart', 'DE', 48.784, 9.1816), ('Leipzig', 'DE', 51.3455, 12.3821),
  ('Amsterdam', 'NL', 52.379, 4.9), ('Groningen', 'NL', 53.2107, 6.5646), ('Brussels', 'BE', 50.8354, 4.3364), ('Ghent', 'BE', 51.0357, 3.7106), ('Luxembourg', 'LU', 49.6, 6.1342), ('Paris', 'FR', 48.8765, 2.3585), ('Lyon', 'FR', 45.7605, 4.8596), ('Strasbourg', 'FR', 48.585, 7.7345), ('Bordeaux', 'FR', 44.8259, -0.5563), ('Marseille', 'FR', 43.3027, 5.3806),
  ('London', 'GB', 51.5308, -0.1238), ('Manchester', 'GB', 53.4774, -2.2309), ('Copenhagen', 'DK', 55.6727, 12.5647), ('Aarhus', 'DK', 56.15, 10.2045), ('Malmo', 'SE', 55.609, 13.0007), ('Gothenburg', 'SE', 57.7089, 11.9735), ('Stockholm', 'SE', 59.3303, 18.0581), ('Oslo', 'NO', 59.911, 10.7525),
  ('Prague', 'CZ', 50.083, 14.4353), ('Brno', 'CZ', 49.1907, 16.6128), ('Bratislava', 'SK', 48.1588, 17.1067), ('Ljubljana', 'SI', 46.058, 14.511), ('Barcelona', 'ES', 41.379, 2.14)]
def nearest(a, o): return int(ok[np.hypot(la[ok] - a, (lo[ok] - o) * np.cos(np.radians(a))).argmin()])
city = np.array([nearest(a, o) for _, _, a, o in CITIES], np.int32); r = np.random.default_rng(8); some = ok[(la[ok] > 40) & (la[ok] < 61) & (lo[ok] > -6) & (lo[ok] < 22)]
tile = np.r_[city, np.setdiff1d(np.sort(r.choice(some, 60000, False)), city)].astype(np.int32)      # the cities themselves come first
city.tofile(O + '/cities.i32'); tile.tofile(O + '/tiles.i32'); np.save(O + '/where.npy', np.c_[la[tile], lo[tile]]); json.dump([c[:2] for c in CITIES], open(O + '/cities.json', 'w')); print(len(city), len(tile))
