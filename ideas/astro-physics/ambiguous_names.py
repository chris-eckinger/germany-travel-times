"""python3 -I ambiguous_names.py FOLDER... : how many station names do not say where they are? The same name again more than 10 km away; weighted by departures."""
import sys, os, collections, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container
for F in sys.argv[1:]:
    s = read_container(F + '/stations.bin')[1]; t = read_container(F + '/weekday.bin')[1]; raw, off = s['names_utf8'].tobytes(), s['name_offsets']; N = [raw[off[i]:off[i + 1]].decode() for i in range(len(off) - 1)]
    x = np.c_[s['latitude_e7'] / 1e7 * 111.2, s['longitude_e7'] / 1e7 * 111.2 * np.cos(np.radians(s['latitude_e7'] / 1e7))]; w = np.bincount(t['hop_arrival_station'], minlength=len(N)) > 0; by = collections.defaultdict(list)
    for i in np.flatnonzero(w): by[N[i]].append(i)
    bad = np.zeros(len(N), bool); far = {}
    for k, v in by.items():
        if len(v) > 1:
            d = np.hypot(*(x[v] - x[v[0]]).T)
            if d.max() > 10: bad[v] = True; far[k] = len(v)
    print(os.path.basename(F.rstrip('/')) or F, 'stations', w.sum(), f'ambiguous {100 * bad[w].mean():.0f}%', sorted(far.items(), key=lambda a: -a[1])[:9])
