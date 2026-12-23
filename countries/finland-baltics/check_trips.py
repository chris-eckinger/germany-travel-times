"""Compares the finished files of a country with the published timetable, read afresh without the code that built them.

  python3 -I countries/finland-baltics/check_trips.py <country> <folder with the source files> <country-data/country> [<trips to print>]

Every trip of the finished file is written out again (stations with their places, times) and must be found in the published
files on the date it is meant for: the same times at every stop, each stop within 600 m of the station we use (stops of one
station lie apart). The other way round every published trip of the date must be in the finished file, apart from air routes
and the doubles that drop_doubles.py counts. Trips of year_end/ count as published on the kinds of day named there. A line of
"line_days" (countries.json) counts with the trips of its other date: all of them if it has none on our day, otherwise those that call at the stops named
there; the trips of our day that such a trip replaces may be missing and are counted apart. Dates and special rules are read from sources.json; the calendar is worked out here anew.
"""
import collections
import csv
import datetime
import io
import json
import math
import os
import random
import struct
import sys
import zipfile
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
country, folder, built = sys.argv[1:4]
to_print = int(sys.argv[4]) if len(sys.argv) > 4 else 2
csv.field_size_limit(10**8)
own_settings = json.load(open(f"{HERE}/../../countries.json", encoding="utf-8"))["neighbours"][country]
nominal, line_days, replaceable = own_settings["days"], own_settings.get("line_days", {}).get("weekday", {}), set()
assert set(own_settings.get("line_days", {})) <= {"weekday"}
sources = json.load(open(f"{HERE}/sources.json", encoding="utf-8"))[country]["sources"]
if "package-complete" not in built:
    sources = [source for source in sources if source["cleared"]]
KINDS = ["weekday", "friday", "saturday", "sunday"]


def container(path):
    data, streams = open(path, "rb").read(), {}
    for index in range(struct.unpack_from("<I", data, 12)[0]):
        name, width, kind, _, count, offset, stored = struct.unpack_from("<24sBBHIII", data, 64 + 40 * index)
        raw = zlib.decompress(data[offset:offset + stored])
        letter = {(1, 0): "B", (2, 0): "H", (4, 0): "I", (4, 1): "i"}[width, kind]
        streams[name.rstrip(b"\0").decode()] = struct.unpack(f"<{count}{letter}", raw)
    return streams


def clock(text):
    hours, minutes, seconds = (text.strip().split(":") + ["0"])[:3]
    return int(hours) * 3600 + int(minutes) * 60 + int(seconds)


def rule_for(source, route, agency):
    """The special dates of sources.json, written out by hand for this check."""
    kind = int(route["route_type"])
    if country == "estonia" and route.get("competent_authority") == "Valgamaa":
        return source["other_days"][0]["days"]
    if country == "estonia" and agency == "TS Laevad OÜ":
        return source["other_days"][1]["days"]
    if country == "lithuania" and agency in ("Tauragės r. sav.", "Šilutės r. sav.", "Jurbarko r. sav."):
        return source["other_days"][0]["days"]
    if country == "finland" and agency in ("Ålandstrafiken", "AxBuss", "Viking Line Buss"):
        return source["other_days"][0]["days"]
    if country == "finland" and agency in ("J. Vainion Liikenne Oy", "Linja-autoliike Y. Makkonen Ky"):
        return source["other_days"][1]["days"]
    if country == "finland" and (100 <= kind <= 199 or kind in (2, 4, 1002)):
        return source["other_days"][2]["days"]
    return {}


published = {kind: collections.defaultdict(list) for kind in KINDS}     # times of all stops -> trips
for source in sources:
    path = f"{folder}/{source['file']}"
    archive = None if source.get("folder") else zipfile.ZipFile(path)
    names = {os.path.basename(name): name for name in (os.listdir(path) if archive is None else archive.namelist())}

    def rows(name):
        if name not in names:
            return
        handle = open(f"{path}/{name}", "rb") if archive is None else archive.open(names[name])
        for row in csv.DictReader(io.TextIOWrapper(handle, "utf-8-sig")):
            yield {key: (value or "").strip() for key, value in row.items() if key}

    agencies = {row.get("agency_id", ""): row["agency_name"] for row in rows("agency.txt")}
    routes = {row["route_id"]: row for row in rows("routes.txt") if not 1100 <= int(row["route_type"]) <= 1199}
    calendar, changes = {row["service_id"]: row for row in rows("calendar.txt")}, {(row["service_id"], row["date"]): row["exception_type"] for row in rows("calendar_dates.txt")}

    def runs(service, date):
        change = changes.get((service, date))
        if change:
            return change == "1"
        row = calendar.get(service)
        day = datetime.date(int(date[:4]), int(date[4:6]), int(date[6:])).strftime("%A").lower()
        return bool(row) and row[day] == "1" and row["start_date"] <= date <= row["end_date"]

    carried_on = {}
    if os.path.exists(f"{HERE}/year_end/{country}.tsv"):
        for row in csv.DictReader(open(f"{HERE}/year_end/{country}.tsv", encoding="utf-8"), delimiter="\t"):
            if row["source"] == source["key"]:
                carried_on[row["trip_id"]] = [kind for place, kind in enumerate(KINDS) if int(row["kinds"]) >> place & 1]
    parent = {row["stop_id"]: row.get("parent_station") or row["stop_id"] for row in rows("stops.txt")}
    prefix = f"{source['key']}:" if any(line.startswith(f"{source['key']}:") for line in line_days) else ""
    moved = {line.removeprefix(prefix): what if isinstance(what, dict) else {"date": what} for line, what in line_days.items()}
    of_moved = [trip for trip in rows("trips.txt") if trip["route_id"] in moved]
    our_date = lambda trip: {**source.get("days", nominal), **rule_for(source, routes[trip["route_id"]], agencies.get(routes[trip["route_id"]].get("agency_id", "")))}["weekday"]
    has_own = {trip["route_id"] for trip in of_moved if runs(trip["service_id"], our_date(trip))}
    calls_at, other_date = collections.defaultdict(set), set()
    for row in rows("stop_times.txt") if of_moved else ():
        calls_at[row["trip_id"]].add(parent[row["stop_id"]])
    for trip in of_moved:
        what = moved[trip["route_id"]]
        if runs(trip["service_id"], what["date"]) and (trip["route_id"] not in has_own or calls_at[trip["trip_id"]] & {parent[stop.removeprefix(prefix)] for stop in what["stops"]}):
            other_date.add(trip["trip_id"])
        elif runs(trip["service_id"], our_date(trip)):
            replaceable.add((source["key"], trip["trip_id"]))
    calls_at.clear()
    days_of = {}
    for trip in rows("trips.txt"):
        route = routes.get(trip["route_id"])
        if route:
            dates = {**source.get("days", nominal), **rule_for(source, route, agencies.get(route.get("agency_id", "")))}
            days = [kind for kind in KINDS if runs(trip["service_id"], dates[kind])]
            if trip["trip_id"] in other_date and "weekday" not in days:
                days.append("weekday")
            days += [kind for kind in carried_on.get(trip["trip_id"], []) if kind not in days]
            if days:
                days_of[trip["trip_id"]] = (days, route)
    stops = {row["stop_id"]: (row["stop_name"], float(row["stop_lat"]), float(row["stop_lon"])) for row in rows("stops.txt") if row.get("stop_lat")}
    courses, unused = collections.defaultdict(list), set()
    for row in rows("stop_times.txt"):
        if row["trip_id"] in days_of:
            arrival, departure = row["arrival_time"] or row["departure_time"], row["departure_time"] or row["arrival_time"]
            if (row.get("pickup_type") or "").strip() == "1" and (row.get("drop_off_type") or "").strip() == "1":
                unused.add((row["trip_id"], int(row["stop_sequence"])))
            courses[row["trip_id"]].append((int(row["stop_sequence"]), clock(arrival), clock(departure), row["stop_id"]))
    for trip, course in courses.items():
        course.sort()
        # where nobody can get on or off, the finished file leaves the stop out, except at the two ends of a trip
        course = [stop for place, stop in enumerate(course) if (trip, stop[0]) not in unused or place in (0, len(course) - 1)]
        # the finished file shows the German clock, one hour earlier; what then starts before midnight belongs to the day before
        early = course[0][2] < 3600
        shift = 82800 if early else -3600
        course = [(number, arrival + shift, departure + shift, stop) for number, arrival, departure, stop in course]
        before = {"weekday": ["weekday", "sunday"], "friday": [], "saturday": ["friday"], "sunday": ["saturday"]}
        for day in days_of[trip][0]:
            for kind in before[day] if early else [day]:
                published[kind][course[0][2], course[-1][1]].append((source["key"], trip + "@" * early, days_of[trip][1].get("route_short_name"), course, stops))

stations = container(f"{built}/built/stations.bin")
offsets, names_utf8 = stations["name_offsets"], bytes(stations["names_utf8"])
station = lambda number: (names_utf8[offsets[number]:offsets[number + 1]].decode(), stations["latitude_e7"][number] / 1e7, stations["longitude_e7"][number] / 1e7)
metres = lambda a, b: math.hypot((a[1] - b[1]) * 111195, (a[2] - b[2]) * 111195 * math.cos(math.radians(a[1])))
failed = 0
for kind in KINDS:
    day = container(f"{built}/built/service-day-{kind}.bin")
    long_ride, long_dwell = dict(zip(day["long_ride_hop"], day["long_ride_seconds"])), dict(zip(day["long_dwell_hop"], day["long_dwell_seconds"]))
    other_start, hop, trips, lost, farthest, examples = dict(zip(day["mismatch_hop"], day["mismatch_station"])), 0, [], [], 0.0, []
    for number, length in enumerate(day["trip_hops"]):
        here, now, course = day["trip_first_station"][number], day["trip_start_time"][number], []
        for _ in range(length):
            here = other_start.get(hop, here)
            leave = now + long_dwell.get(hop, day["hop_dwell"][hop])
            now = leave + long_ride.get(hop, day["hop_ride"][hop])
            course.append((here, day["hop_arrival_station"][hop], leave, now))
            here, hop = course[-1][1], hop + 1
        trips.append(course)
    taken = collections.Counter()
    loose = collections.defaultdict(list)
    for group in published[kind].values():
        for candidate in group:                    # stops at the ends that belong to one station leave no ride of their own
            plan = candidate[3]
            for first in plan[:5]:
                for last in plan[-5:]:
                    if first[0] < last[0]:
                        loose[first[2], last[1]].append(candidate)

    def match(course, candidates):
        for candidate in candidates:
            plan = candidate[3]
            if taken[candidate[:2]]:
                continue
            # stops before the first ride and after the last one must belong to the station there
            there = station(course[-1][1])
            place, far, fits = 0, 0.0, True
            for start, end, leave, arrive in course:
                begin = place
                while place < len(plan) and not (plan[place][2] == leave and metres(station(start), candidate[4][plan[place][3]]) < 600):
                    place += 1
                later = place + 1
                while later < len(plan) and not (plan[later][1] == arrive and metres(station(end), candidate[4][plan[later][3]]) < 600):
                    later += 1
                # between two rides only stops of the same station may be passed over, and none within a ride
                if later >= len(plan) or any(metres(station(start), candidate[4][entry[3]]) > 600 for entry in plan[begin:place]) or any(
                        min(metres(station(start), candidate[4][entry[3]]), metres(station(end), candidate[4][entry[3]])) > 600 for entry in plan[place + 1:later]):
                    fits = False
                    break
                far = max(far, metres(station(end), candidate[4][plan[later][3]]))
                place = later
            if fits and all(metres(there, candidate[4][entry[3]]) < 600 for entry in plan[place:]):
                return candidate, far
        return None

    for candidates_of in (published[kind], loose):       # exact ends first, so that the looser search takes no other trip's place
        rest, lost = (trips if candidates_of is published[kind] else lost), []
        for course in rest:
            found = match(course, candidates_of.get((course[0][2], course[-1][3]), []))
            if found:
                taken[found[0][:2]] += 1
                farthest = max(farthest, found[1])
                examples.append((course, found[0]))
            else:
                lost.append(course)
    replaced = {entry[:2] for group in published[kind].values() for entry in group if kind == "weekday" and entry[:2] in replaceable and not taken[entry[:2]]}
    if replaced:
        print(f"{kind}: {len(replaced)} trips of our day replaced by the same tour of another date")
    all_published = sum(len(group) for group in published[kind].values()) - len(replaced)
    print(f"{kind}: {len(trips):,} trips in the file, {len(trips) - len(lost):,} found as published; published {all_published:,}, not in the file {all_published - len(trips) + len(lost):,}; farthest stop from its station {farthest:.0f} m")
    failed += len(lost)
    for course in lost[:3]:
        print("   not found:", station(course[0][0])[0], course[0][2] // 60, "->", station(course[-1][1])[0], course[-1][3] // 60, len(course), "hops")
    missing = [entry for group in published[kind].values() for entry in group if not taken[entry[:2]] and entry[:2] not in replaced]
    for key, trip, line, course, stops in missing[:3]:
        print("   not in the file:", key, "line", line, stops[course[0][3]][0], course[0][2] // 60, "->", stops[course[-1][3]][0], course[-1][1] // 60, len(course), "stops")
    if kind == "weekday":
        random.seed(7)
        time = lambda seconds: f"{seconds // 3600:02d}:{seconds % 3600 // 60:02d}"
        for course, (key, trip, line, plan, stops) in random.sample(examples, to_print):
            print(f"  line {line} ({key}): " + ", ".join(f"{station(end)[0]} {time(arrive)}" for start, end, leave, arrive in course[:4]) + f" … {station(course[-1][1])[0]} {time(course[-1][3])}")
            print(f"     published: " + ", ".join(f"{stops[stop][0]} {time(arrive)}" for _, arrive, _, stop in plan[1:5]) + f" … {stops[plan[-1][3]][0]} {time(plan[-1][1])}")
print("trips not found:", failed)
