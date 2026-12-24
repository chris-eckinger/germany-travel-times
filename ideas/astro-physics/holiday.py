"""Idea 65: which day does the timetable follow on a holiday? python3 -I holiday.py <feed.zip>"""
import csv, io, sys, zipfile, collections, datetime
z = zipfile.ZipFile(sys.argv[1]); rd = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n), "utf-8-sig"))
D = lambda s: datetime.date(int(s[:4]), int(s[4:6]), int(s[6:])); W = "monday tuesday wednesday thursday friday saturday sunday".split()
first, last = datetime.date(2026, 12, 19), datetime.date(2027, 1, 24); days = [first + datetime.timedelta(i) for i in range((last - first).days + 1)]
runs = collections.defaultdict(set); names = z.namelist()
if "calendar.txt" in names:
    for r in rd("calendar.txt"):
        a, b = D(r["start_date"]), D(r["end_date"])
        for d in days:
            if a <= d <= b and r[W[d.weekday()]] == "1": runs[r["service_id"]].add(d)
if "calendar_dates.txt" in names:
    for r in rd("calendar_dates.txt"):
        d = D(r["date"])
        if first <= d <= last: (runs[r["service_id"]].add if r["exception_type"] == "1" else runs[r["service_id"]].discard)(d)
kind = {}
for r in rd("routes.txt"):
    t = int(r["route_type"]); kind[r["route_id"]] = "train" if t == 2 or 100 <= t < 200 else "city rail" if t in (0, 1) or 400 <= t < 500 or 900 <= t < 1000 else "bus"
on = collections.defaultdict(lambda: collections.defaultdict(set))
for r in rd("trips.txt"):
    for d in runs.get(r["service_id"], ()): on[kind[r["route_id"]]][d].add(r["trip_id"])
ref = {"Mon-Thu": datetime.date(2027, 1, 14), "Fri": datetime.date(2027, 1, 15), "Sat": datetime.date(2027, 1, 16), "Sun": datetime.date(2027, 1, 17)}
for k, by in on.items():
    print("\n" + k, {n: len(by[d]) for n, d in ref.items()})
    for d in days:
        if d <= datetime.date(2027, 1, 13):
            size = len(by[d]); print(d.strftime("%a %d %b"), f"{size:8d}", *(f"{n} {200 * len(by[d] & by[q]) / max(1, size + len(by[q])):3.0f}%" for n, q in ref.items()))
