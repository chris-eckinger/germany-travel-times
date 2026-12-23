# two_timetables.py country-data/<country>/built ... : operators that seem to run two timetables at once on Monday to Thursday.
# For every operator with at least 50 trips and a fifth more trips in the week than on Friday: the trips Friday does not have (same line,
# first and last stop, start), and how many of these stand in the Saturday or Sunday timetable to the minute.
# On a real extra service hardly any does; when a weekend timetable has slipped into the week, most do.
import sys, gzip, collections, numpy as np
from legs_by_day import read, KINDS


def trips(folder, kind):
    d = read(f'{folder}/service-day-{kind}.bin', ['trip_first_station', 'trip_start_time', 'trip_hops', 'hop_arrival_station'])
    last = d['hop_arrival_station'][np.cumsum(d['trip_hops'].astype(np.int64)) - 1]; by = collections.defaultdict(collections.Counter)
    with gzip.open(f'{folder}/trip-facts-{kind}.tsv.gz', 'rt', encoding='utf-8') as f:
        next(f)
        for line, a, b, s in zip(f, d['trip_first_station'].tolist(), last.tolist(), d['trip_start_time'].tolist()):
            r = line.split('\t'); by[r[3]][r[1], a, b, s // 60] += 1
    return by


for folder in sys.argv[1:]:
    T = [trips(folder, k) for k in KINDS]; print('===', folder); more = same = 0
    for a, b, label in ((0, 1, 'week more than Friday'), (1, 0, 'Friday more than the week')):
        rows = []
        for o in T[a]:
            n = [sum(t[o].values()) for t in T]
            if n[a] < 50 or n[a] < 1.2 * n[b]: continue
            extra = T[a][o] - T[b][o]; e = sum(extra.values()); weekend = sum((extra & (T[2][o] | T[3][o])).values()); usual = sum((T[b][o] & (T[2][o] | T[3][o])).values()) / max(1, n[b])
            rows.append((e, o, n, weekend / max(1, e), usual))
        print(f'-- {label}: {len(rows)} operators')
        for e, o, n, w, usual in sorted(rows, key=lambda r: -r[0])[:40]: print(f'  {o[:46]:46} trips {n}  extra {e}, of these in the weekend timetable {w:.0%} (of the other day\'s trips: {usual:.0%})')
