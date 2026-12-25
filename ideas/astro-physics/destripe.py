"""Idea 56: python3 destripe.py <checkout with prep/ and country-data/> COUNTRY... : lines (company + line, no trains) whose rides are steadily quicker or slower than those of other lines between the same neighbouring stops.
Like the scans of a telescope: every line has one factor, every pair of stops one ride; both are found in turns. PLANT=factor:share plants a fault in this share of the lines and counts what is found."""
import sys, os, csv, gzip, tempfile, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep"); import check_update as C
R = sys.argv[1]; LOW, HIGH, PAIRS, MINUTES = .67, 1.67, 8, 10
def lines(c, D):
    f = list(csv.reader(gzip.open(f"{R}/country-data/{c}/built/trip-facts-weekday.tsv.gz", "rt", encoding="utf-8"), delimiter="\t"))[1:]
    assert len(f) == D["trips"], (len(f), D["trips"]); names, number = np.unique([r[3] + " | " + r[1] for r in f], return_inverse=True); return names, number
def table(D, number):
    """one row per line and pair of neighbouring stops: line, pair, mean seconds, rides, a stop"""
    own, s, at = D["own"], D["station"], None; at = np.flatnonzero((own[1:] == own[:-1]) & ~D["train"][1:]); cell = np.floor(D["la"] * 740).astype(np.int64) * 40000 + np.floor((D["lo"] + 40) * 460).astype(np.int64)
    u, v = cell[s[at]], cell[s[at + 1]]; ok = u != v; at, u, v = at[ok], u[ok], v[ok]; _, a = np.unique(u, return_inverse=True); _, b = np.unique(v, return_inverse=True); p = a.astype(np.int64) * (b.max() + 1) + b
    _, p = np.unique(p, return_inverse=True); L = number[own[at]]; key, first, g, n = np.unique(L.astype(np.int64) * (p.max() + 1) + p, return_index=True, return_inverse=True, return_counts=True)
    return key // (p.max() + 1), key % (p.max() + 1), np.bincount(g, D["time"][at + 1] - D["time"][at]) / n, n, s[at[first]]
def solve(L, p, x, rounds=30):
    """factor of every line against the others on its shared pairs; returns factor, shared pairs, their minutes, spread"""
    keep = x >= 30; L, p, x = L[keep], p[keep], x[keep]; many = np.bincount(p)[p] >= 2; L, p, x = L[many], p[many], x[many]; o = np.ones(L.max() + 1)
    n = np.bincount(L, minlength=len(o)); lines_of = np.bincount(p)
    for r in range(rounds):                                                     # one far-off line must not pull the stretch: single rides count only up to twice and from half of the present guess
        g = np.bincount(p, x / o[L]) / np.maximum(lines_of, 1) if r == 0 else np.bincount(p, np.clip(x / o[L], g[p] / 2, g[p] * 2)) / np.maximum(lines_of, 1)
        new = (np.bincount(L, x, len(o)) + 180) / (np.bincount(L, g[p], len(o)) + 180); new[n > 0] /= np.median(new[n > 0]); new = np.sqrt(new * o); step = np.abs(np.log(new[n > 0] / o[n > 0])).max(); o = new   # 180 s: whoever shares little stays near 1
        if step < 1e-3: break
    return o, n, np.bincount(L, g[p], len(o)) / 60, (L, p, x, g[p])
if __name__ == "__main__":
    for c in sys.argv[2:]:
        with tempfile.TemporaryDirectory() as d: D = C.load(d, R, {k: f"country-data/{c}/built/{v}.bin" for k, v in (("stations", "stations"), ("weekday", "service-day-weekday"))}, c, "weekday")
        names, number = lines(c, D); L, p, x, n, stop = table(D, number)
        if os.environ.get("PLANT"):
            f, share = map(float, os.environ["PLANT"].split(":")); o0, k, m, _ = solve(L, p, x); good = np.flatnonzero((k >= PAIRS) & (m >= MINUTES) & (o0 > LOW) & (o0 < HIGH)); rs = np.random.default_rng(56); hit = rs.choice(good, int(len(good) * share), replace=False)
            q = np.isin(L, hit); o, k, m, _ = solve(L, p, np.where(q, np.maximum(np.round(x * f / 60) * 60, 0), x)); bad = lambda i: (o[i] <= LOW) | (o[i] >= HIGH); rest = np.setdiff1d(good, hit); print(f"{c}: rides of {len(hit)} lines times {f}: {bad(hit).sum()} found; of the {len(rest)} others {bad(rest).sum()} named"); continue
        j = np.flatnonzero((D["own"][1:] == D["own"][:-1]) & ~D["train"][1:]); a, b = D["station"][j], D["station"][j + 1]; la, lo = D["la"], D["lo"]; q = number[D["own"][j]]
        km = np.hypot((la[a] - la[b]) * 111.2, (lo[a] - lo[b]) * 111.2 * np.cos(np.radians(la[a]))); speed = np.bincount(q, km, len(names)) / np.maximum(np.bincount(q, D["time"][j + 1] - D["time"][j], len(names)), 60) * 3600
        o, k, m, _ = solve(L, p, x); ok = (k >= PAIRS) & (m >= MINUTES); i = np.flatnonzero(ok); T = np.bincount(number, minlength=len(names)); B = np.unique(number[np.unique(D["own"][~D["train"]])]); q = np.quantile(o[i], [.05, .25, .5, .75, .95])
        out = i[(o[i] <= LOW) | (o[i] >= HIGH)]; print(f"== {c}: {len(B)} lines, {len(i)} with enough shared stretches; factor 5% {q[0]:.2f}, middle half {q[1]:.2f} to {q[3]:.2f}, 95% {q[4]:.2f}; {len(out)} named, {T[out].sum()} trips of {T[B].sum()}")
        for l in out[np.argsort(o[out])][o[out][np.argsort(o[out])] <= LOW][:int(os.environ.get('SHOW', 12))].tolist() + [None] + out[np.argsort(-o[out])][o[out][np.argsort(-o[out])] >= HIGH][:int(os.environ.get('SHOW', 12)) // 2].tolist():
            if l is None: print("   ..."); continue
            w = np.flatnonzero(L == l); print(f"   {o[l]:.2f}  {names[l][:58]:58s} {T[l]:4d} trips, {k[l]:3d} stretches, {m[l]:4.0f} min at the others, {speed[l]:3.0f} km/h straight, near {D['name'](int(stop[w[np.argmax(n[w])]]))[:34]}")
