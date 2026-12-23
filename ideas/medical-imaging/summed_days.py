# summed_days.py BUILT-FOLDER ...: lines whose timetable on one kind of day is the timetables of two other kinds of day added up (a holiday or Saturday timetable marked valid on a normal day).
# A line counts when day d holds at least 95% of the trips of e and of f, at least 90% of d is in e or f, and at least 30% of each (10 trips or more) is not in the other. Trip = line, operator, first and last stop, start time.
# Blind to: a holiday timetable that is on none of the other three days (see "more than Friday"), and one that is there on all four days. No trip facts (Cyprus, part of France), no answer.
import sys, os, gzip, numpy as np
from collections import Counter, defaultdict
from itertools import permutations
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from legs_by_day import read
DAYS = ('weekday', 'friday', 'saturday', 'sunday')
for b in sys.argv[1:]:
    X, n = defaultdict(lambda: {k: Counter() for k in DAYS}), Counter()
    for k in DAYS:
        d = read(f'{b}/service-day-{k}.bin', ['trip_first_station', 'trip_start_time', 'trip_hops', 'hop_arrival_station']); last = d['hop_arrival_station'][np.cumsum(d['trip_hops'].astype(int)) - 1]
        for l, *q in zip([l.rstrip('\n').split('\t') for l in gzip.open(f'{b}/trip-facts-{k}.tsv.gz', 'rt', encoding='utf-8')][1:], d['trip_first_station'].tolist(), last.tolist(), d['trip_start_time'].tolist()): X[l[3], l[1]][k][tuple(q)] += 1; n[k] += 1
    hit, op, extra = defaultdict(list), defaultdict(Counter), Counter()
    for (o, l), T in X.items():
        for k in DAYS: op[o][k] += T[k].total()
        best = None
        for d, e, f in permutations(DAYS, 3):
            D, E, F = T[d], T[e], T[f]; new = (F - E).total()
            if new < 10 or new < .3 * F.total() or (E - F).total() < max(10, .3 * E.total()) or (D & E).total() < .95 * E.total() or (D & F).total() < .95 * F.total() or (D & (E | F)).total() < .9 * D.total(): continue
            if best is None or new < best[0]: best = new, d, e, f  # the smaller of the two timetables is the one too many
        if best: hit[o, best[1], best[2], best[3]].append((best[0], l)); extra[best[1]] += best[0]
    print(f'== {b.split("/")[-2]}: trips {[n[k] for k in DAYS]}; summed lines {sum(map(len, hit.values()))}, trips too many ' + (', '.join(f'{k} {v}' for k, v in extra.items()) or '0'))
    for (o, d, e, f), v in sorted(hit.items(), key=lambda x: -sum(y[0] for y in x[1]))[:6]: print(f'    {o}: {d} = {e} + {f}, {len(v)} lines, {sum(y[0] for y in v)} trips, e.g. {", ".join(y[1] for y in sorted(v, reverse=True)[:4])}')
    odd = [(o, c['weekday'], c['friday']) for o, c in op.items() if max(c['weekday'], c['friday']) > 200 and max(c['weekday'], c['friday']) > 1.2 * min(c['weekday'], c['friday'])]
    if odd: print('    week against Friday differs by more than a fifth:', '; '.join(f'{o} {a}/{f}' for o, a, f in sorted(odd, key=lambda x: -abs(x[1] - x[2]))[:8]), f'({len(odd)} companies)')
