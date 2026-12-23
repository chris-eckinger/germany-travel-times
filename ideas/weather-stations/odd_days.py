"""python3 odd_days.py COUNTRY-FOLDER [...]: companies whose Friday differs from Monday to Thursday far more than at the companies around them.

A weather station is doubted when it changes and its neighbours do not. Here: trips on Friday divided by trips on a weekday, per company with at least MIN trips;
the expected value is the median of its 15 nearest companies (middle of all stops); listed when the company is off by more than 25% and by more than 4 times the usual spread there."""
import collections, gzip, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "medical-imaging"))
from legs_by_day import read

MIN, NEAR, OFF, SPREADS = 100, 15, .25, 4


def day(built, kind):
    d = read(f"{built}/service-day-{kind}.bin", ["trip_first_station"])["trip_first_station"].astype(int)
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt") as f:
        names = [line.rstrip("\n").split("\t")[3] for line in f][1:]
    return names, d


for folder in sys.argv[1:]:
    built = os.path.join(folder, "built")
    if not os.path.exists(f"{built}/trip-facts-friday.tsv.gz"):
        continue
    s = read(built + "/stations.bin", ["latitude_e7", "longitude_e7"]); la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
    week, first = day(built, "weekday"); friday, _ = day(built, "friday")
    n, f = collections.Counter(week), collections.Counter(friday); at = collections.defaultdict(list)
    for name, x in zip(week, first):
        at[name].append(x)
    names = [c for c in n if n[c] >= MIN]
    if len(names) < 8:
        print(f"{os.path.basename(folder.rstrip('/'))}: too few companies ({len(names)})"); continue
    q = np.log(np.array([(f[c] + 1) / (n[c] + 1) for c in names])); y = np.array([np.median(la[at[c]]) for c in names]); x = np.array([np.median(lo[at[c]]) for c in names])
    odd = np.zeros(len(names), bool); expected = np.zeros(len(names))
    for _ in range(5):                                   # who was found odd no longer counts as a neighbour in the next round
        now = np.zeros(len(names), bool)
        for i in range(len(names)):
            far = np.hypot(y - y[i], (x - x[i]) * np.cos(np.radians(y[i]))); far[i] = np.inf; far[odd] = np.inf
            o = np.argsort(far)[:min(NEAR, int(np.isfinite(far).sum()))]
            expected[i] = m = np.median(q[o]); spread = max(1.4826 * np.median(abs(q[o] - m)), .02)
            now[i] = abs(q[i] - m) > max(SPREADS * spread, np.log(1 + OFF))
        if (now == odd).all():
            break
        odd = now
    out = [(abs(n[c] - f[c]), f"  {c[:50]}: weekday {n[c]}, Friday {f[c]} ({np.exp(q[i]):.0%}, around it {np.exp(expected[i]):.0%})") for i, c in enumerate(names) if odd[i]]
    print(f"{os.path.basename(folder.rstrip('/'))}: {len(out)} of {len(names)} companies"); print(*[t for _, t in sorted(out, reverse=True)[:25]], sep="\n")
