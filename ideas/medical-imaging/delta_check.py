# delta_check.py OLD_FOLDER NEW_FOLDER: the laboratory's "delta check". Every operator of a new timetable package against its own previous value.
# Folders as country-data/<country>/built. Named: operators that lose or gain more than 30% of their stops made on a kind of day (and at least 150),
# with what the other kinds of day do. A repair explains a change; what no repair explains is an error.
import sys, gzip, collections, numpy as np
from legs_by_day import read
KIND = ['weekday', 'friday', 'saturday', 'sunday']
def table(folder):
    out = collections.defaultdict(lambda: np.zeros((4, 2)))
    for k, kind in enumerate(KIND):
        hops = read(f'{folder}/service-day-{kind}.bin', ['trip_hops'])['trip_hops']; rows = gzip.open(f'{folder}/trip-facts-{kind}.tsv.gz', 'rt', encoding='utf8').read().split('\n')[1:]
        for row, h in zip(rows, hops): v = out[row.split('\t')[3]]; v[k, 0] += 1; v[k, 1] += h
    return out
old, new = table(sys.argv[1]), table(sys.argv[2]); a, b = sum(old.values()), sum(new.values()); found = []
for op in set(old) | set(new):
    x, y = old[op][:, 1], new[op][:, 1]; hit = (abs(y - x) >= 150) & (abs(y - x) > .3 * np.maximum(x, y))
    if hit.any(): found.append((abs(y - x)[hit].max(), op, x, y))
print(f'{sys.argv[2].split("/")[-2]}: stops made wee/fri/sat/sun {a[:, 1].astype(int)} -> {b[:, 1].astype(int)}; operators {len([o for o in old if old[o].any()])} -> {len([o for o in new if new[o].any()])}; changed by more than 30%: {len(found)}')
for _, op, x, y in sorted(found, key=lambda f: -f[0])[:25]: print(f'  {op[:44]:44s} {" ".join(f"{int(v):7d}" for v in x)}  -> {" ".join(f"{int(v):7d}" for v in y)}')
