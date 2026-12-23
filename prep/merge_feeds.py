"""Merge many timetable files of one country into one timetable.zip, which load_feed.py and the scripts after it read like any other.

Usage: python3 -I prep/merge_feeds.py <sources.json> <folder with the files> <timetable.zip> <report.json> [--cleared-only] [--also=<id>,<id>] [--without=<id>,<id>]

<sources.json> lists the files, most trusted first (countries/poland-sources.json): id, file (folder below <folder with the
files>, which holds gtfs.zip), status, days (its own date for each kind of day, or null), and optionally drop_route_types and
drop_agencies. --cleared-only leaves out every file whose status is not "cleared"; --also keeps single files all the same; --without leaves out single files.

What it does:
  - keeps only trips of the chosen dates; calendar_dates.txt holds them under the first-choice dates of the country, so that
    the scripts after this one see one feed with four normal days;
  - puts "<source id>:" before every id, so every trip names its source; commas in ids become semicolons;
  - brings route types to the basic ones (the column route_type_original keeps the first value), fills in missing clock times evenly, writes out trips given as a frequency;
  - takes pole numbers off stop names where a file writes them into the name, so that prepare_country.py can merge poles;
  - takes out bus stops whose position cannot be right (more than 10 km from the stops before and after, at over 140 km/h);
  - takes out double trips, within a file and between files: same first and last minute, both ends within DOUBLE_METRES,
    and either the same line name or the same number of stops, and the middle stop served near the same place within two minutes.
    Between files that give the line the same name, the first minute may differ by two and the last by three.
    The trip of the source further up in the list stays.
Platforms and poles stay stops of their own; prepare_country.py gives those of one station the same parent_station.
<report.json> holds the trips per source and kind of day, and the double trips.
"""
import collections
import csv
import datetime
import io
import json
import math
import os
import re
import sys
import zipfile

DOUBLE_METRES = 300
IMPOSSIBLE_METRES_PER_SECOND = 40           # a bus stop more than 10 km off both neighbours that would need this speed has a wrong position
KINDS = {"weekday": "20270107", "friday": "20270108", "saturday": "20270102", "sunday": "20270103"}
DAY_NAMES = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
csv.field_size_limit(1 << 24)


def rows_of(archive, table):
    """The rows of one table, wherever it lies in the zip file; nothing if it is missing."""
    names = [name for name in archive.namelist() if name.rsplit("/", 1)[-1].strip().lower() == f"{table}.txt"]
    if not names:
        return
    reader = csv.reader(io.TextIOWrapper(archive.open(names[0]), "utf-8-sig", errors="replace", newline=""), skipinitialspace=True)
    header = [name.strip().strip('"') for name in next(reader, [])]
    for row in reader:
        if row:
            yield dict(zip(header, (value.strip() for value in row)))


def seconds(text):
    if not text:
        return None
    parts = text.split(":")
    return int(parts[0]) * 3600 + int(parts[1]) * 60 + (int(parts[2]) if len(parts) > 2 else 0)


def basic_route_type(text):
    kind = int(text or 3)
    if kind < 100:
        return {5: 6, 11: 3, 12: 1}.get(kind, kind)
    for low, high, basic in ((100, 199, 2), (200, 299, 3), (400, 699, 1), (700, 899, 3),
                             (900, 999, 0), (1000, 1099, 4), (1200, 1299, 4), (1300, 1399, 6), (1400, 1499, 7)):
        if low <= kind <= high:
            return basic
    return 3


def plain_names(stops):
    """Stop names without the number of the pole, where most names of the file end in one."""
    names = {key: stop.get("stop_name", "") for key, stop in stops.items()}
    for key, stop in stops.items():
        for number in {key, stop.get("stop_code", "")} - {""}:
            if names[key].endswith(f"({number})"):
                names[key] = names[key][:-len(number) - 2].strip()
    pole = re.compile(r"\s+(?:\d{2}|n/ż \d{2})$")
    if sum(bool(pole.search(name)) for name in names.values()) > 0.6 * max(len(names), 1):
        names = {key: pole.sub("", name) for key, name in names.items()}
    return names


def running(archive, wanted):
    """service id -> the wanted dates on which it runs"""
    result = collections.defaultdict(set)
    for row in rows_of(archive, "calendar"):
        for date in wanted:
            weekday = DAY_NAMES[datetime.datetime.strptime(date, "%Y%m%d").weekday()]
            if row["start_date"] <= date <= row["end_date"] and row.get(weekday) == "1":
                result[row["service_id"]].add(date)
    for row in rows_of(archive, "calendar_dates"):
        if row["date"] in wanted:
            (result[row["service_id"]].add if row["exception_type"] == "1" else result[row["service_id"]].discard)(row["date"])
    return result


def fill_times(events):
    """Clock times that are not given are spread evenly between the given ones around them. None if the trip has too few."""
    given = [place for place, event in enumerate(events) if event[2] is not None or event[3] is not None]
    if len(given) < 2 or given[0] != 0 or given[-1] != len(events) - 1:
        events = events[given[0]:given[-1] + 1] if len(given) > 1 else []
        given = [place - given[0] for place in given]
    for place in given:
        event = events[place] if events else None
        if event:
            event[2] = event[3] if event[2] is None else event[2]
            event[3] = event[2] if event[3] is None else event[3]
    for before, after in zip(given, given[1:]):
        for place in range(before + 1, after):
            if events:
                moment = events[before][3] + (events[after][2] - events[before][3]) * (place - before) // (after - before)
                events[place][2] = events[place][3] = moment
    return events


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * math.cos(math.radians(a[0])))


def clock(moment):
    return f"{moment // 3600:02d}:{moment // 60 % 60:02d}:{moment % 60:02d}"


sources_path, folder, output, report_path = sys.argv[1:5]
cleared_only = "--cleared-only" in sys.argv
also = {name for argument in sys.argv if argument.startswith("--also=") for name in argument[7:].split(",")}
without = {name for argument in sys.argv if argument.startswith("--without=") for name in argument[10:].split(",")}
sources = [source for source in json.load(open(sources_path, encoding="utf-8"))
           if not (cleared_only and source["status"] != "cleared" and source["id"] not in also) and source["id"] not in without]
COLUMNS = {
    "agency": "agency_id,agency_name,agency_url,agency_timezone",
    "routes": "route_id,agency_id,route_short_name,route_long_name,route_type,route_type_original",
    "trips": "trip_id,route_id,service_id,trip_short_name",
    "stops": "stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station,platform_code",
    "stop_times": "trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type",
    "calendar_dates": "service_id,date,exception_type"}
scratch = f"{output}.parts"
os.makedirs(scratch, exist_ok=True)
files = {name: open(f"{scratch}/{name}.txt", "w", encoding="utf-8", newline="") for name in COLUMNS}
# quotes everywhere, except in the largest table: a reader that guesses the format from the first rows then sees them
write = {name: csv.writer(handle, lineterminator="\n", quoting=csv.QUOTE_MINIMAL if name == "stop_times" else csv.QUOTE_ALL).writerow for name, handle in files.items()}
for name, columns in COLUMNS.items():
    write[name](columns.split(","))
transfers = [("from_stop_id", "to_stop_id", "transfer_type", "min_transfer_time", "from_route_id", "to_route_id", "from_trip_id", "to_trip_id")]
seen = collections.defaultdict(list)        # (kind, start minute, end minute) -> kept trips
services = {}
report = []

for rank, source in enumerate(sources):
    archive = zipfile.ZipFile(f"{folder}/{source['file']}/gtfs.zip")
    prefix = source["id"] + ":"
    kinds_of_date = collections.defaultdict(list)
    for kind, date in source["days"].items():
        if date:
            kinds_of_date[date].append(kind)
    dates = running(archive, set(kinds_of_date))
    agencies = {row.get("agency_id") or "": row for row in rows_of(archive, "agency")}
    only_agency = next(iter(agencies)) if len(agencies) == 1 else ""
    zones = {row.get("agency_timezone") for row in agencies.values()}
    assert zones <= {"Europe/Warsaw"}, (source["id"], zones)
    routes = {}
    for row in rows_of(archive, "routes"):
        row["original"] = row.get("route_type") or ""
        row["route_type"] = basic_route_type(row["original"])
        agency = row.get("agency_id") or only_agency
        row["agency_id"] = agency if agency in agencies else only_agency
        name = agencies.get(row["agency_id"], {}).get("agency_name", "")
        if row["route_type"] not in source.get("drop_route_types", ()) and name not in source.get("drop_agencies", ()):
            routes[row["route_id"]] = row
    trips, count = {}, collections.Counter()
    for row in rows_of(archive, "trips"):
        kinds = frozenset(kind for date in dates.get(row["service_id"], ()) for kind in kinds_of_date[date])
        if kinds and row["route_id"] in routes:
            trips[row["trip_id"]] = (row["route_id"], kinds, row.get("trip_short_name") or "")
    stops = {row["stop_id"]: row for row in rows_of(archive, "stops")}
    names = plain_names(stops)
    places = {}
    for key, row in stops.items():
        try:
            places[key] = (float(row["stop_lat"]), float(row["stop_lon"]))
        except (KeyError, ValueError):
            pass
    events = collections.defaultdict(list)
    for row in rows_of(archive, "stop_times"):
        if row["trip_id"] in trips:
            if row["stop_id"] not in places or places[row["stop_id"]] == (0, 0):
                count["stops without a place"] += 1
                continue
            events[row["trip_id"]].append([int(row["stop_sequence"]), row["stop_id"], seconds(row.get("arrival_time")), seconds(row.get("departure_time")),
                                           row.get("pickup_type") != "1", row.get("drop_off_type") != "1"])
    frequencies = collections.defaultdict(list)
    for row in rows_of(archive, "frequencies"):
        if row["trip_id"] in trips:
            frequencies[row["trip_id"]].append((seconds(row["start_time"]), seconds(row["end_time"]), int(row["headway_secs"])))
    used_stops, used_routes, kept, doubles = set(), set(), collections.Counter(), collections.Counter()
    for trip, (route, kinds, number) in trips.items():
        original = fill_times(sorted(events.pop(trip, ()), key=lambda event: event[0]))
        if len(original) < 2:
            count["trips with fewer than two stops"] += 1
            continue
        if any(b[2] < a[3] or a[3] < a[2] for a, b in zip(original, original[1:])):
            count["trips whose times ran backwards"] += 1
            moment = 0
            for event in original:
                event[2] = max(event[2], moment)
                event[3] = moment = max(event[3], event[2])
        if routes[route]["route_type"] in (0, 3):
            wrong = [place for place in range(1, len(original) - 1)
                     if all(metres(places[one[1]], places[two[1]]) > 10_000 and metres(places[one[1]], places[two[1]]) > IMPOSSIBLE_METRES_PER_SECOND * max(two[2] - one[3], 60)
                            for one, two in (original[place - 1:place + 1], original[place:place + 2]))]
            if wrong:
                count["bus stops in an impossible place, left out"] += len(wrong)
                original = [event for place, event in enumerate(original) if place not in wrong]
        shifts = [(trip, 0)]
        if trip in frequencies:
            first = original[0][3]
            shifts = [(f"{trip}@{moment}", moment - first) for start, end, step in frequencies[trip] for moment in range(start, end, step)]
        for name, shift in shifts:
            start, end = (original[0][3] + shift) // 60, (original[-1][2] + shift) // 60
            line = routes[route].get("route_short_name", "").lower().strip(" .")
            middle = original[len(original) // 2]
            fact = (places[original[0][1]], places[original[-1][1]], line, len(original), [(places[event[1]], (event[3] + shift) // 60) for event in original], source["id"],
                    routes[route]["route_type"] == 2)
            left = set()
            for kind in kinds:
                for other in seen[kind, start, end] + [trip for begin in range(start - 2, start + 3) for finish in range(end - 3, end + 4)
                                                       for trip in seen.get((kind, begin, finish), ()) if trip[5] != source["id"] and trip[2] == line]:
                    if (other[6] == fact[6] and (other[2] == line or other[3] == len(original)) and metres(other[0], fact[0]) <= DOUBLE_METRES and metres(other[1], fact[1]) <= DOUBLE_METRES
                            and any(metres(place, places[middle[1]]) <= DOUBLE_METRES and abs(minute - (middle[3] + shift) // 60) <= 2 for place, minute in other[4])):
                        doubles[other[5]] += 1
                        break
                else:
                    left.add(kind)
                    seen[kind, start, end].append(fact)
            if not left:
                continue
            kept.update(left)
            pattern = "+".join(sorted(left))
            services[prefix + pattern] = left
            own_id = (prefix + name).replace(",", ";")
            write["trips"]((own_id, prefix + route, prefix + pattern, number))
            used_routes.add(route)
            for order, (_, stop, arrival, departure, board, alight) in enumerate(original):       # some files number two stops alike
                used_stops.add(stop)
                write["stop_times"]((own_id, clock(arrival + shift), clock(departure + shift), prefix + stop, order, 0 if board else 1, 0 if alight else 1))
    for stop in sorted(used_stops | {stops[stop].get("parent_station") for stop in used_stops} - {"", None}):
        if stop in places:
            parent = stops[stop].get("parent_station")
            write["stops"]((prefix + stop, names[stop], *places[stop], stops[stop].get("location_type") or "0", prefix + parent if parent and parent in places else "",
                            stops[stop].get("platform_code") or ""))
    for route in used_routes:
        row = routes[route]
        write["routes"]((prefix + route, prefix + row["agency_id"], row.get("route_short_name") or "", row.get("route_long_name") or "", row["route_type"], row["original"]))
    for key, row in agencies.items():
        write["agency"]((prefix + key, row.get("agency_name", ""), row.get("agency_url", ""), row["agency_timezone"]))
    for row in rows_of(archive, "transfers"):
        if (row.get("min_transfer_time") or "").strip() == "0" and not (row.get("from_trip_id") or row.get("from_route_id")):
            count["change times of 0 seconds left out"] += 1
        elif row.get("from_stop_id") in used_stops | set(stops) and row.get("to_stop_id") in stops:
            transfers.append(tuple(prefix + row[field].replace(",", ";") if field.endswith("_id") and row.get(field) else row.get(field) or "" for field in transfers[0]))
    report.append(dict(id=source["id"], status=source["status"], days=source["days"], trips={kind: kept[kind] for kind in KINDS},
                       double_trips=dict(doubles), notes=dict(count)))
    print(source["id"], [kept[kind] for kind in KINDS], "double:", dict(doubles), dict(count) or "", flush=True)

for service, kinds in services.items():
    for kind in sorted(kinds):
        write["calendar_dates"]((service, KINDS[kind], 1))
with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, handle in files.items():
        handle.close()
        archive.write(f"{scratch}/{name}.txt", f"{name}.txt")
        os.remove(f"{scratch}/{name}.txt")
    text = io.StringIO()
    csv.writer(text, lineterminator="\n").writerows(transfers)
    archive.writestr("transfers.txt", text.getvalue())
    archive.writestr("feed_info.txt", f"feed_publisher_name,feed_publisher_url,feed_lang,feed_version\nmerged from {len(sources)} files,,pl,{KINDS['weekday']}\n")
os.rmdir(scratch)
json.dump(report, open(report_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("total", {kind: sum(entry["trips"][kind] for entry in report) for kind in KINDS}, f"{os.path.getsize(output):,} bytes")
