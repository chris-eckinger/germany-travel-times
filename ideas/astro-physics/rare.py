"""Idea 69: the rarest regular services. python3 -I rare.py <feed.zip> <out.json>. Counts for every stop on which days of six ordinary weeks something leaves."""
import csv, io, sys, zipfile, collections, datetime, json
import numpy as np
z = zipfile.ZipFile(sys.argv[1]); rd = lambda n: csv.reader(io.TextIOWrapper(z.open(n), "utf-8-sig")); D = lambda s: datetime.date(int(s[:4]), int(s[4:6]), int(s[6:])); W = "monday tuesday wednesday thursday friday saturday sunday".split()
def table(n, *cols):
    r = rd(n); h = next(r); at = [h.index(c) if c in h else None for c in cols]
    for q in r: yield [q[i] if i is not None else "" for i in at]
info = list(table("feed_info.txt", "feed_start_date", "feed_end_date")) if "feed_info.txt" in z.namelist() else []; print("feed", info)
first = datetime.date(2027, 1, 11); days = [first + datetime.timedelta(i) for i in range(42)]; index = {d: i for i, d in enumerate(days)}; runs = collections.defaultdict(int)
if "calendar.txt" in z.namelist():
    for q in table("calendar.txt", "service_id", "start_date", "end_date", *W):
        a, b = D(q[1]), D(q[2])
        for d in days:
            if a <= d <= b and q[3 + d.weekday()] == "1": runs[q[0]] |= 1 << index[d]
for s, d, e in table("calendar_dates.txt", "service_id", "date", "exception_type"):
    i = index.get(D(d))
    if i is not None: runs[s] = runs[s] | 1 << i if e == "1" else runs[s] & ~(1 << i)
print("trips per day", [sum(1 for m in runs.values() if m >> i & 1) for i in range(0, 42)], "(services)")
routes = {q[0]: q[1:] for q in table("routes.txt", "route_id", "route_type", "route_short_name", "agency_id")}
trip = {t: (r, runs.get(s, 0)) for r, s, t in table("trips.txt", "route_id", "service_id", "trip_id")}; stops = {q[0]: q[1:] for q in table("stops.txt", "stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station")}
mask = collections.defaultdict(int); trains = collections.defaultdict(int); line = collections.defaultdict(collections.Counter); last = None
for t, s, q, pick in table("stop_times.txt", "trip_id", "stop_id", "stop_sequence", "pickup_type"):
    r, m = trip[t]
    if m and pick != "1": mask[s] |= m; line[s][r] += 1
    if last and last[0] == t and m:
        k = int(routes[r][0])
        if k == 2 or 100 <= k < 200: trains[(stops[last[1]][0], stops[s][0])] |= m
    last = (t, s)
json.dump({"stops": [[stops[s][0], float(stops[s][1]), float(stops[s][2]), m, [routes[r][1] for r, _ in line[s].most_common(3)]] for s, m in mask.items()], "trains": [[a, b, m] for (a, b), m in trains.items()]}, open(sys.argv[2], "w"))
