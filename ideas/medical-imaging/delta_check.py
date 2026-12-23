# delta_check.py OLD_FOLDER NEW_FOLDER: the laboratory's "delta check". Every operator of a new timetable package against its own previous value.
# Folders as country-data/<country>/built. Named: operators that lose or gain more than 30% of their stops made on a kind of day (and at least 150),
# with what the other kinds of day do. The same per square of about 5 km (at least 60), which works without trip facts. A repair explains a change; what no repair explains is an error.
import os, sys, gzip, collections, numpy as np
from legs_by_day import read
KIND = ['weekday', 'friday', 'saturday', 'sunday']
def table(folder):
    out = collections.defaultdict(lambda: np.zeros((4, 2)))
    for k, kind in enumerate(KIND):
        hops = read(f'{folder}/service-day-{kind}.bin', ['trip_hops'])['trip_hops']; rows = gzip.open(f'{folder}/trip-facts-{kind}.tsv.gz', 'rt', encoding='utf8').read().split('\n')[1:]
        for row, h in zip(rows, hops): v = out[row.split('\t')[3]]; v[k, 0] += 1; v[k, 1] += h
    return out
def areas(folder):   # stops made per square of about 5 km and kind of day
    s = read(f'{folder}/stations.bin', ['latitude_e7', 'longitude_e7']); la, lo = s['latitude_e7'] / 1e7, s['longitude_e7'] / 1e7; key = np.round(la / .045).astype(np.int64) * 100000 + np.round(lo / .07).astype(np.int64); out = collections.defaultdict(lambda: np.zeros(4)); total = np.zeros((4, 2), np.int64)
    for k, kind in enumerate(KIND):
        d = read(f'{folder}/service-day-{kind}.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); n = np.bincount(np.r_[d['trip_first_station'], d['hop_arrival_station']], minlength=len(la)); total[k] = len(d['trip_hops']), n.sum()
        u, at = np.unique(key, return_inverse=True)
        for a, v in zip(u, np.bincount(at, n)): out[a][k] = v
    return out, total
old_dir, new_dir = sys.argv[1:3]; (o, to), (n, tn) = areas(old_dir), areas(new_dir); name = new_dir.rstrip('/').split('/')[-2]; bad = []
for a in set(o) | set(n):
    x, y = o[a], n[a]; hit = (abs(y - x) >= 60) & (abs(y - x) > .3 * np.maximum(x, y))
    if hit.any(): la = round(a / 100000); bad.append((abs(y - x)[hit].max(), la * .045, (a - la * 100000) * .07, x, y))
print(f'{name}: trips {to[:, 0]} -> {tn[:, 0]}; stops made {to[:, 1]} -> {tn[:, 1]}; {len(o)} squares, changed by more than 30%: {len(bad)}')
for _, la, lo, x, y in sorted(bad, key=lambda f: -f[0])[:12]: print(f'  {la:.2f},{lo:.2f}  {" ".join(f"{int(v):6d}" for v in x)}  -> {" ".join(f"{int(v):6d}" for v in y)}')
if not os.path.exists(f'{old_dir}/trip-facts-weekday.tsv.gz') or not os.path.exists(f'{new_dir}/trip-facts-weekday.tsv.gz'): sys.exit()   # no operators known
old, new = table(sys.argv[1]), table(sys.argv[2]); a, b = sum(old.values()), sum(new.values()); found = []
for op in set(old) | set(new):
    x, y = old[op][:, 1], new[op][:, 1]; hit = (abs(y - x) >= 150) & (abs(y - x) > .3 * np.maximum(x, y))
    if hit.any(): found.append((abs(y - x)[hit].max(), op, x, y))
print(f'{sys.argv[2].split("/")[-2]}: stops made wee/fri/sat/sun {a[:, 1].astype(int)} -> {b[:, 1].astype(int)}; operators {len([o for o in old if old[o].any()])} -> {len([o for o in new if new[o].any()])}; changed by more than 30%: {len(found)}')
for _, op, x, y in sorted(found, key=lambda f: -f[0])[:25]: print(f'  {op[:44]:44s} {" ".join(f"{int(v):7d}" for v in x)}  -> {" ".join(f"{int(v):7d}" for v in y)}')
