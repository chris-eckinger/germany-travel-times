# known_lines.py COUNTRY-DATA [COUNTRY-DATA ...]: are the town bus lines still there that the operators' own pages say are running? For every rebuild; ends with 1 if one is missing.
# A line counts when it has the listed name and at least three calls within 5 km of the town. Fewer trips Monday to Thursday than least_trips (half of 23 December 2026) is "TOO FEW".
# A line that fails may also have been renamed or ended: look at the source in known-lines.tsv first. A pass says nothing about the town's other lines.
import sys, os, gzip, numpy as np
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(here, '..', 'medical-imaging'))
from legs_by_day import read
rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(here, 'known-lines.tsv'), encoding='utf-8')][1:]; bad = 0
for country in dict.fromkeys(r[0] for r in rows):
    b = next((f'{f}/{country}/built' for f in sys.argv[1:] if os.path.exists(f'{f}/{country}/built/trip-facts-weekday.tsv.gz')), None)
    if not b: print(f'{country}: NOT CHECKED, no files'); bad += 1; continue
    p = read(b + '/stations.bin', ['latitude_e7', 'longitude_e7']); la, lo = p['latitude_e7'] / 1e7, p['longitude_e7'] / 1e7
    d = read(b + '/service-day-weekday.bin', ['trip_hops', 'hop_arrival_station']); trip = np.repeat(np.arange(len(d['trip_hops'])), d['trip_hops'])
    line = np.array([l.split('\t')[1] for l in gzip.open(b + '/trip-facts-weekday.tsv.gz', 'rt', encoding='utf-8')][1:]); assert len(line) == len(d['trip_hops'])
    for _, town, y, x, name, least, source, _, _ in (r for r in rows if r[0] == country):
        y, x = float(y), float(x); near = np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y))) < 5
        n = int(((np.bincount(trip, near[d['hop_arrival_station']], len(line)) >= 3) & (line == name)).sum()); need = int(least) if least.isdigit() else 1
        say = 'ok' if n >= need else 'MISSING' if n == 0 else 'TOO FEW'; bad += say != 'ok'; print(f'{country}: {town} {name}: {n} trips, at least {need}: {say}' + ('' if say == 'ok' else f'  see {source}'))
print('problems:', bad); sys.exit(bad > 0)
