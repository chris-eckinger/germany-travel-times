"""Idea 58: python3 symmetry.py <checkout with country-data/> <out.npz> [COUNTRY...]: the mirror minute of a country's trains.
For every pair of neighbouring stops u, v: minutes at which trains leave u for v and arrive at u from v, laid over each other hour by hour (6 to 20 h). In a mirrored timetable arrival + departure is twice the mirror minute. Every pair of minutes counts by the hours in which both are kept; chance is spread evenly."""
import sys, json, collections, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep"); from container import read_container
def folded(c, kind="weekday", modes=(2,), trips=False):
    d = read_container(f"{sys.argv[1]}/country-data/{c}/built/service-day-{kind}.bin")[1]; n = d["trip_hops"].astype(np.int64); at = np.r_[0, np.cumsum(n)][:-1]; own = np.repeat(np.arange(len(n)), n)
    r, w = d["hop_ride"].astype(np.int64), d["hop_dwell"].astype(np.int64); r[d["long_ride_hop"]] = d["long_ride_seconds"]; w[d["long_dwell_hop"]] = d["long_dwell_seconds"]; first = np.zeros(len(own), bool); first[at[n > 0]] = True; w = np.where(first, 0, w)
    e = np.cumsum(r + w); e -= np.repeat((e - r - w)[at], n); arr = e + np.repeat(d["trip_start_time"].astype(np.int64), n); dep = arr - r; to = d["hop_arrival_station"].astype(np.int64); fr = np.r_[0, to[:-1]]; fr[first] = d["trip_first_station"][own[first]]
    ok = np.isin(d["trip_mode"], modes)[own]; return (fr[ok], to[ok], dep[ok], arr[ok]) + ((own[ok],) if trips else ())
def mirror(c, chance=None, **k):
    u, v, dep, arr = folded(c, **k); A, B = {}, {}
    for a, b, x, y in zip(u.tolist(), v.tolist(), dep.tolist(), arr.tolist()):
        for T, key, t in ((A, (a, b), x), (B, (b, a), y)):  # A[u, v]: leaves u for v; B[u, v]: arrives at u from v; hour by hour, to the second
            if 6 * 3600 <= t < 20 * 3600: T.setdefault(key, {}).setdefault(t // 60 % 60, {}).setdefault(t // 3600, t % 60)
    kept = [0, 0]
    def often(T):  # only minutes kept in at least 5 of the 14 hours: (seconds after the hour, hours)
        o = {}
        for key, m in T.items():
            q = [(i * 60 + np.mean(list(h.values())), len(h)) for i, h in m.items() if len(h) >= 5]; kept[0] += sum(n for _, n in q); kept[1] += sum(len(h) for h in m.values())
            if q: o[key] = np.array(q)
        return o
    A, B = often(A), often(B); keys = [q for q in A if q in B]; other = keys if chance is None else [keys[i] for i in chance.permutation(len(keys))]; h = np.zeros(120)
    for p, q in zip(keys, other):
        a, b = A[p], B[q]; s = (a[:, 0][:, None] + b[:, 0][None]) / 2 % 1800; w = np.outer(a[:, 1], b[:, 1]); np.add.at(h, np.floor(s / 15 + .5).astype(int) % 120, w / w.sum())  # quarter minutes of the half hour
    return h, len(keys), kept[0] / max(1, kept[1])
def best(h, n):
    s = h / max(n, 1) * 120; w = sum(np.roll(s, k) for k in range(-2, 3)) / 5; b = int(np.argmax(w)); z = np.arange(b - 4, b + 5); q = s[z % 120]; far = np.minimum((np.arange(120) - b) % 120, (b - np.arange(120)) % 120) > 6
    return (z * q).sum() / q.sum() / 4 % 30, w[b], w[far].max(), (np.argmax(np.where(far, w, 0))) / 4
if __name__ == "__main__":
    L = sys.argv[3:] or ["germany"] + list(json.load(open(sys.argv[1] + "/docs/page/countries.json"))["countries"]); out = {}; g = np.random.default_rng(58)
    for c in L:
        h, p, kept = mirror(c)
        if p < 30: print(f"{c:22} {p} pairs of stops: too few"); continue
        m, x, y, at = best(h, p); ch = max(best(mirror(c, g)[0], p)[1] for _ in range(5)); out[c] = h / p * 120
        print(f"{c:22} {p:5} pairs, kept {kept:4.0%} | mirror minute {m + 30:4.1f} (and {m:4.1f}): {x:4.1f} times chance, elsewhere at most {y:3.1f} (at {at:4.1f}); stops paired at random at most {ch:3.1f}")
    np.savez(sys.argv[2], **out)
