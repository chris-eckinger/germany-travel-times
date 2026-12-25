"""Idea 59: python3 conjunction.py <checkout with country-data/> COUNTRY <out.tsv>: at which stations do the trains of all directions stand together?
Counted are real changes only: fewer than a third of the trains from a go on to b by themselves, and b does not lie back towards a (45 degrees).
A direction is the next (or last) station of a train. For every arrival from a and every other direction b, 6 to 20 h: the wait until the next train to b that can still be caught (5 minutes at small stations, 7 and 8 at large ones as on the map), against the mean wait if the arrival fell anywhere in the day: that is what no agreement between the lines would give."""
import sys, collections, numpy as np
sys.argv, A = sys.argv[:2], sys.argv[1:]; from symmetry import folded, read_container
R, c, OUT = A; FROM, TO = 6 * 3600, 20 * 3600
s = read_container(f"{R}/country-data/{c}/built/stations.bin")[1]; o, raw = s["name_offsets"], s["names_utf8"].tobytes(); la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
u, v, dep, arr, own = folded(c, trips=True); through = collections.Counter((int(v[i]), int(u[i]), int(v[i + 1])) for i in np.flatnonzero(own[1:] == own[:-1])); go, come = collections.defaultdict(lambda: collections.defaultdict(set)), collections.defaultdict(lambda: collections.defaultdict(set))
for a, b, x, y in zip(u.tolist(), v.tolist(), dep.tolist(), arr.tolist()): go[a][b].add(x); come[b][a].add(y)
rows = []
for q in go:
    d = {b: np.array(sorted(t)) for b, t in go[q].items() if sum(FROM <= x < TO for x in t) >= 6}; e = {a: np.array([x for x in sorted(t) if FROM <= x < TO]) for a, t in come[q].items()}; e = {a: t for a, t in e.items() if len(t) >= 6}
    if len(set(d) | set(e)) < 3: continue
    CHANGE = 60 * (8 if sum(map(len, e.values())) > 400 else 7 if sum(map(len, e.values())) > 150 else 5); real = []; blind = []; caught = 0; n = 0
    for a, t in e.items():
        for b, x in d.items():
            if a == b or through[q, a, b] * 3 >= len(t): continue  # a third of the trains go on to b by themselves
            f = lambda z: np.arctan2((lo[z] - lo[q]) * np.cos(np.radians(la[q])), la[z] - la[q]); turn = np.degrees(np.abs((f(a) - f(b) + np.pi) % (2 * np.pi) - np.pi))
            if turn < 45: continue  # that would be going back
            k = np.searchsorted(x, t + CHANGE); w = (np.r_[x, 10 ** 9][k] - t) / 60; w = np.minimum(w, 180); real.append(w.mean()); n += len(w); caught += (w <= 15).sum()
            g = np.arange(FROM, TO, 60); k = np.searchsorted(x, g + CHANGE); blind.append(np.minimum((np.r_[x, 10 ** 9][k] - g) / 60, 180).mean())
    if len(real) >= 2: rows.append((np.mean(real) / np.mean(blind), np.mean(real), np.mean(blind), caught / n, len(real), sum(len(t) for t in e.values()), raw[o[q]:o[q + 1]].decode(), la[q], lo[q]))
rows.sort(); open(OUT, "w").write("ratio\twait\tby chance\twithin 15\tways to change\ttrains\tname\tlat\tlon\n" + "\n".join("\t".join(f"{x:.4g}" if isinstance(x, float) else str(x) for x in r) for r in rows) + "\n")
r = np.array([x[0] for x in rows]); print(c, len(rows), "stations with real changes; wait against chance: middle", round(float(np.median(r)), 2), "10% of them below", round(float(np.quantile(r, .1)), 2))
for lab, k in (("best", [x for x in rows if x[4] >= 6][:22]), ("best, fewer ways", [x for x in rows if x[4] < 6][:14]), ("worst", [x for x in rows if x[4] >= 6][-10:])):
    print("--", lab); [print(f"  {x[6][:38]:38} {x[4]} changes, {x[5]:4} trains, wait {x[1]:3.0f} min instead of {x[2]:3.0f} ({x[0]:.2f}), {x[3]:.0%} within 15 min") for x in k]
