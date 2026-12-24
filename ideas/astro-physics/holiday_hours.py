"""Idea 65: trips that set out per hour on 24 and 31 December, 25 December and 1 January, beside a normal Saturday and Sunday. python3 -I holiday_hours.py <feed.zip>"""
import csv, io, sys, zipfile, collections, datetime
z = zipfile.ZipFile(sys.argv[1]); op = lambda n: io.TextIOWrapper(z.open(n), "utf-8-sig", newline=""); rd = lambda n: csv.DictReader(op(n))
D = lambda s: datetime.date(int(s[:4]), int(s[4:6]), int(s[6:])); W = "monday tuesday wednesday thursday friday saturday sunday".split()
days = {"24 Dec": datetime.date(2026, 12, 24), "31 Dec": datetime.date(2026, 12, 31), "Sat 16 Jan": datetime.date(2027, 1, 16), "25 Dec": datetime.date(2026, 12, 25), "1 Jan": datetime.date(2027, 1, 1), "Sun 17 Jan": datetime.date(2027, 1, 17)}
runs = collections.defaultdict(set)
for r in rd("calendar.txt"):
    a, b = D(r["start_date"]), D(r["end_date"])
    for n, d in days.items():
        if a <= d <= b and r[W[d.weekday()]] == "1": runs[r["service_id"]].add(n)
back = {d: n for n, d in days.items()}
for r in rd("calendar_dates.txt"):
    n = back.get(D(r["date"]))
    if n: (runs[r["service_id"]].add if r["exception_type"] == "1" else runs[r["service_id"]].discard)(n)
kind = {r["route_id"]: "train" if int(r["route_type"]) == 2 or 100 <= int(r["route_type"]) < 200 else "city rail" if int(r["route_type"]) in (0, 1) or 400 <= int(r["route_type"]) < 500 or 900 <= int(r["route_type"]) < 1000 else "bus" for r in rd("routes.txt")}
trip = {r["trip_id"]: (kind[r["route_id"]], tuple(runs[r["service_id"]])) for r in rd("trips.txt") if runs.get(r["service_id"])}
first = {}; f = csv.reader(op("stop_times.txt")); h = next(f); t, s, d = h.index("trip_id"), h.index("stop_sequence"), h.index("departure_time")
for r in f:
    if r[t] in trip:
        q = int(r[s]); o = first.get(r[t])
        if o is None or q < o[0]: first[r[t]] = (q, r[d])
count = collections.Counter()
for i, (_, at) in first.items():
    k, ns = trip[i]
    for n in ns: count[k, n, int(at.split(":")[0])] += 1
for k in ("train", "city rail", "bus"):
    print("\n" + k + " hour", *(f"{n:>10}" for n in days))
    for hour in range(4, 27): print(f"{hour:8d}", *(f"{count[k, n, hour]:10d}" for n in days))
