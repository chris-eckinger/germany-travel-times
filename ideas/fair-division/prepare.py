# Average minutes per place and inhabited tile, from the hourly files. python3 prepare.py <folder with from/*.u16, lat.i32, lon.i32, residents.u32> <target folder>
# Average as on the page: morning (6 to 9) and evening (16 to 19) count double, day (10 to 15) once, night not.
import numpy as np, re, os, sys
S, target = sys.argv[1:3]; os.makedirs(target, exist_ok=True)
ORDER = 'Berlin Hannover Koeln Leipzig Muenchen Passau Stuttgart Bremen Dresden Freiburg Goerlitz Kassel Meschede Muenster Nuernberg Hamburg Rostock Saarbruecken Frankfurt Darmstadt Hanau Mainz Oberursel'.split()      # groups.c draws by number, so the order is fixed; the last five lie around Frankfurt
names = [n for n in ORDER if os.path.exists(f'{S}/from/{n}.u16')]
pop = np.fromfile(S + '/residents.u32', np.uint32); keep = np.flatnonzero(pop > 0); lat, lon = (np.fromfile(f'{S}/{x}.i32', np.int32)[keep] / 1e7 for x in ('lat', 'lon'))
w = np.zeros(24); w[6:10] = 2 / 4; w[10:16] = 1 / 6; w[16:20] = 2 / 4; w /= w.sum()
points = {a: (float(b), float(c)) for a, b, c in re.findall(r'(\w+): \[([\d.]+), ([\d.]+)\]', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'collect_times.js')).read())}
stations = []
with open(target + '/times.f32', 'wb') as f:
    for n in names:
        (np.fromfile(f'{S}/from/{n}.u16', np.uint16).reshape(-1, 24)[keep] @ w).astype(np.float32).tofile(f)
        stations.append(int((((lat - points[n][0]) * 111) ** 2 + ((lon - points[n][1]) * 70) ** 2).argmin()))
np.array(stations, np.int32).tofile(target + '/stations.i32'); pop[keep].tofile(target + '/residents.u32'); np.save(target + '/lat.npy', lat); np.save(target + '/lon.npy', lon); open(target + '/order', 'w').write(' '.join(names))
print(len(keep), 'tiles;', ' '.join(names))
