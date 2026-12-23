"""Finds connections that run only one way on one kind of day, in the finished files of any country.

python3 one_way_built.py DOCS_FOLDER COUNTRY [...]      (DOCS_FOLDER holds countries.json, manifest.json and the data)

A connection: first stop -> last stop of at least five trips of a day, 5 km or more apart. Counted for every kind of day:
all trips, whatever line, that call within 600 m of the first and then within 600 m of the last stop ("there"), and the
other way round ("back"). Listed: five or more there, none back (nor within 1.5 km of both stops), but five or more
back on another kind of day. Last number: over how many of the kilometres nothing at all runs back (legs of 2 km or more
of one such trip). A trip back that is only cut in two, or takes another road for a part, has a small number there.
"""
import json, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

KINDS = ("weekday", "friday", "saturday", "sunday")
docs = sys.argv[1]
site = json.load(open(os.path.join(docs, "manifest.json")))
countries = json.load(open(os.path.join(docs, "countries.json")))["countries"]


def load(country):
    entry = site if country == "germany" else countries[country]
    stations = read_container(os.path.join(docs, entry["stations"]["file"]["file"]))[1]
    lat, lon = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
    raw, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"]
    p, q = np.radians(lat), np.radians(lon)
    points = np.c_[np.cos(p) * np.cos(q), np.cos(p) * np.sin(q), np.sin(p)] * 6371
    days = {}
    for kind in KINDS:
        t = read_container(os.path.join(docs, entry["days"][kind]["file"]["file"]))[1]
        hops = t["trip_hops"].astype(np.int64)
        trips = len(hops)
        station = np.r_[t["trip_first_station"], t["hop_arrival_station"]]
        trip = np.r_[np.arange(trips), np.repeat(np.arange(trips), hops)]
        place = np.r_[np.full(trips, -1), np.arange(hops.sum())]
        order = np.argsort(station, kind="stable")
        days[kind] = dict(first=np.searchsorted(station[order], np.arange(len(lat) + 1)), trip=trip[order], place=place[order],
                          hops=hops, from_hop=np.r_[0, np.cumsum(hops)[:-1]], to=t["hop_arrival_station"], start=t["trip_first_station"], end=t["hop_arrival_station"][np.cumsum(hops) - 1])
    return points, lambda i: raw[offsets[i]:offsets[i + 1]].decode(), days


def calls(day, near):
    """trip numbers and the first and last place in the trip where it calls at one of the stops"""
    trip = np.concatenate([day["trip"][day["first"][s]:day["first"][s + 1]] for s in near])
    place = np.concatenate([day["place"][day["first"][s]:day["first"][s + 1]] for s in near])
    order = np.lexsort((place, trip))
    trip, place = trip[order], place[order]
    ids, first = np.unique(trip, return_index=True)
    last = np.r_[first[1:], len(trip)] - 1
    return ids, place[first], place[np.maximum(last, 0)] if len(ids) else place


def both_ways(day, a, b):
    ta, fa, la = calls(day, a)
    tb, fb, lb = calls(day, b)
    _, i, j = np.intersect1d(ta, tb, assume_unique=True, return_indices=True)
    return int((fa[i] < lb[j]).sum()), int((fb[j] < la[i]).sum())


def nothing_back(day, points, tree, a, b):
    trip = np.flatnonzero((day["start"] == a) & (day["end"] == b))
    if not len(trip):
        return 0, 0
    trip = trip[len(trip) // 2]
    stops = [a] + day["to"][day["from_hop"][trip]:day["from_hop"][trip] + day["hops"][trip]].tolist()
    legs, last = [], stops[0]
    for s in stops[1:]:
        if np.linalg.norm(points[s] - points[last]) >= 2:
            legs.append((last, s))
            last = s
    empty = whole = 0
    for x, y in legs:
        length = np.linalg.norm(points[x] - points[y])
        whole += length
        if both_ways(day, tree.query_ball_point(points[x], 0.6), tree.query_ball_point(points[y], 0.6))[1] == 0:
            empty += length
    return empty, whole


for country in sys.argv[2:]:
    points, name, days = load(country)
    tree = cKDTree(points)
    ends = set()
    for day in days.values():
        pairs, count = np.unique(np.stack([day["start"], day["end"]], 1), axis=0, return_counts=True)
        far = np.linalg.norm(points[pairs[:, 0]] - points[pairs[:, 1]], axis=1) >= 5
        ends |= {tuple(p) for p in pairs[(count >= 5) & far].tolist()}
    found, near = [], {}
    for a, b in sorted(ends):
        for s in (a, b):
            if s not in near:
                near[s] = tree.query_ball_point(points[s], 0.6)
        counts = {k: both_ways(d, near[a], near[b]) for k, d in days.items()}
        back = max(c[1] for c in counts.values())
        bad = [k for k, c in counts.items() if c[0] >= 5 and c[1] == 0]
        if bad and back >= 5:
            wide = [tree.query_ball_point(points[s], 1.5) for s in (a, b)]
            bad = [k for k in bad if both_ways(days[k], *wide)[1] == 0]
        if bad and back >= 5:
            empty = max((nothing_back(days[k], points, tree, a, b) + (k,) for k in bad), key=lambda e: e[0])
            found.append((-empty[0] * max(counts[k][0] for k in bad), a, b, empty, counts))
    print(f"{country}: {len(ends)} connections looked at, {len(found)} with the way back only on another kind of day, "
          f"{sum(f[3][0] >= 0.5 * f[3][1] > 0 for f in found)} of them with nothing back on half the way or more")
    for _, a, b, empty, counts in sorted(found, key=lambda f: f[:3])[:40]:
        print(f"  {name(a)} -> {name(b)}, {np.linalg.norm(points[a] - points[b]):.0f} km | "
              + ", ".join(f"{k} {c[0]}/{c[1]}" for k, c in counts.items())
              + f" | nothing back on {empty[2]}: {empty[0]:.0f} of {empty[1]:.0f} km")
