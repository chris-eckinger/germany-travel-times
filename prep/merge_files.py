"""Make one timetable out of the many files of a country without a national one. Run before load_feed.py.

Usage: python3 -I prep/merge_files.py <sources.json> <folder with the downloaded files> <output timetable.zip> <report.json> [--cleared-only | --unless-forbidden] [--without <id>,<id>]

<sources.json> (countries/sources/<country>.json) lists the files in order of preference and, for each, the real date it
stands for on each of the four kinds of day ("parts" for a source of many small files). The files end and start on different dates, so there is no one date that is
normal in all of them. In the merged timetable every trip runs on the country's nominal dates (the "days" at the top of
sources.json) instead. --cleared-only leaves out every file whose licence is not confirmed ("cleared": false), and takes station
positions from "positions_if_cleared" where a file's own ones are under another licence than its times. --unless-forbidden does the same with
the positions, but leaves out only the files whose terms do not allow the use without consent ("terms_forbid": true); its result is private.
A file marked "expired" is never taken. "companies_not_cleared" (agency_id: why) are single companies of a cleared file whose licence is not
confirmed: --cleared-only leaves out their trips.

The result is on the German clock, like every file of this project: "clock_shift_seconds" of sources.json is added to all times.
A trip that would start before midnight then moves by 24 hours into the kind of day before: Saturday's into Friday, Sunday's into
Saturday, and those of Monday to Thursday, all the same here, into Sunday and into Monday to Thursday. Friday's go: the night
from Thursday to Friday is in the table of Monday to Thursday already. Only the kind of day changes, never the ride itself.

What is evened out, so that the scripts written for the German timetable can read the result:
  - ids get the file's id in front; stops without a position take their station's, or go;
  - kinds of vehicle in the extended numbering become the basic ones; coaches that run under a railway file stay buses;
  - trips given as "every n minutes" are written out one by one, cable cars at most every two minutes;
  - missing times between two given ones are spread evenly by distance as the crow flies;
  - rides of an hour or more between neighbouring stops of a bus or tram, slower than on foot, are mended (mend_jumps);
  - "moved_stops" puts single stops with a wrong position in the right place;
  - files kept in another time zone than the country's are moved ("shift_seconds");
  - "weekdays" repairs a file whose weekly patterns have interchanged weekdays (see countries/romania.md);
  - "only_types": only these kinds of vehicle are taken, for files whose parts end on different dates;
  - trips that repeat another one (same day, same kind of vehicle, same first and last time, every stop within 300 m) go.
Trips are never cut at a border. Platforms are not merged here; most of these files name none.
"""
import collections
import csv
import datetime
import io
import json
import math
import sys
import zipfile

KINDS = ["weekday", "friday", "saturday", "sunday"]
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
csv.field_size_limit(1 << 26)


def rows_of(archive, name, prefix=""):
    """The rows of one table, with clean column names. A missing table has none."""
    found = [entry for entry in archive.namelist() if entry == prefix + name] or [entry for entry in archive.namelist() if entry.split("/")[-1] == name]
    if not found:
        return
    reader = csv.reader(io.TextIOWrapper(archive.open(found[0]), "utf-8-sig", errors="replace", newline=""), skipinitialspace=True)
    header = [column.strip() for column in next(reader, [])]
    for row in reader:
        if any(row):
            yield {column: value.strip() for column, value in zip(header, row)}


def basic_type(text):
    """Extended route types (100 to 1799) as the basic ones 0 to 7. Flights (1100) have none and are left out."""
    number = int(text or 3)
    if number < 100:
        return {5: 0, 11: 3, 12: 1}.get(number, number)
    return {1: 2, 2: 3, 3: 2, 4: 1, 5: 1, 6: 1, 7: 3, 8: 3, 9: 0, 10: 4, 11: None, 12: 4, 13: 6, 14: 7}.get(number // 100, 3)


def day(text):
    return datetime.date(int(text[:4]), int(text[4:6]), int(text[6:8]))


def seconds_of(text):
    if not text:
        return None
    parts = text.split(":")
    return int(parts[0]) * 3600 + int(parts[1]) * 60 + (int(parts[2]) if len(parts) > 2 and parts[2] else 0)


def clock(seconds):
    return f"{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}"


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * math.cos(math.radians(a[0])))


class Calendar:
    def __init__(self, archive, repair):
        self.weeks, self.changes = collections.defaultdict(list), collections.defaultdict(dict)
        for row in rows_of(archive, "calendar.txt"):
            self.weeks[row["service_id"]].append((row["start_date"], row["end_date"], [row[name] == "1" for name in WEEKDAYS]))
        for row in rows_of(archive, "calendar_dates.txt"):
            self.changes[row["service_id"]][row["date"]] = row["exception_type"] == "1"
        self.repair, self.known = repair, {}

    def as_stored(self, service, date):
        text = date.strftime("%Y%m%d")
        if text in self.changes.get(service, ()):
            return self.changes[service][text]
        return any(start <= text <= end and days[date.weekday()] for start, end, days in self.weeks.get(service, ()))

    def runs(self, service, date):
        if not self.repair:
            return self.as_stored(service, date)
        weeks = [self.week(service, date + datetime.timedelta(7 * number)) for number in range(-6, 7)]
        this, number = weeks[6], date.weekday()
        if "1" not in this:
            return False
        near = collections.Counter(week for week in weeks if "1" in week)
        usual = max(near, key=lambda week: (near[week], week == this))
        if this[number] != usual[number]:                     # a single date that is an exception: those are stored correctly
            return this[number] == "1"
        return usual[number if usual in self.repair["stored_correctly"] else (9 - number) % 7] == "1"   # Mon<->Wed, Thu<->Sun, Fri<->Sat, Tue stays

    def week(self, service, date):
        monday = date - datetime.timedelta(date.weekday())
        if (service, monday) not in self.known:
            self.known[service, monday] = "".join("1" if self.as_stored(service, monday + datetime.timedelta(number)) else "0" for number in range(7))
        return self.known[service, monday]


def fill_times(events, stops, count):
    """events: [stop, arrival, departure, ...]. Times between two known ones are spread by distance."""
    for event in events:
        event[1], event[2] = (event[2] if event[1] is None else event[1]), (event[1] if event[2] is None else event[2])
    known = [number for number, event in enumerate(events) if event[1] is not None]
    if not known:
        return []
    events = events[known[0]:known[-1] + 1]
    known = [number - known[0] for number in known]
    for start, end in zip(known, known[1:]):
        if end - start > 1:
            way = [0.0]
            for number in range(start, end):
                way.append(way[-1] + metres(stops[events[number][0]], stops[events[number + 1][0]]) + 1)
            begin, length = events[start][2], events[end][1] - events[start][2]
            for number in range(start + 1, end):
                events[number][1] = events[number][2] = begin + round(length * way[number - start] / way[-1])
                count["times filled in"] += 1
    return events


def mend_jumps(events, stops, count):
    """Buses, trams and undergrounds that take an hour or more to the next stop, slower than on foot: one wrong value in the
    file, the same in every trip of a line (or below zero, and so 24 hours too much). The stops after it move up as if this ride
    were made at 20 km/h as the crow flies; the departure at the first stop is taken as right."""
    late = 0
    for number in range(1, len(events)):
        ride, way = events[number][1] - late - events[number - 1][2], metres(stops[events[number - 1][0]], stops[events[number][0]])
        if ride >= 3600 and way / ride < 5 / 3.6:
            late += ride - max(30, round(way / (20 / 3.6)))
            count["rides of an hour or more mended"] += 1
        events[number][1] -= late
        events[number][2] -= late
    return events


def read_source(source, folder, count, mark, cleared_positions, left_out=()):
    """Returns stops {id: (latitude, longitude, name, parent)}, routes, agencies, trips [(route, kinds, events)], transfers."""
    archive = zipfile.ZipFile(f"{folder}/{source['file']}")
    prefix = source.get("folder", "")
    raw = {row["stop_id"]: row for row in rows_of(archive, "stops.txt", prefix)}
    if cleared_positions and "positions_if_cleared" in source:
        other = source["positions_if_cleared"]
        shapes = json.loads(zipfile.ZipFile(f"{folder}/{other['file']}").read(other["geojson"]))["features"]
        places = {shape["properties"][other["id"]]: shape["geometry"]["coordinates"] for shape in shapes}
        for stop, row in raw.items():
            row["stop_lon"], row["stop_lat"] = places.get(stop, ("", ""))
            row["stop_lon"], row["stop_lat"] = str(row["stop_lon"]), str(row["stop_lat"])
    for stop, (latitude, longitude) in source.get("moved_stops", {}).items():
        raw[stop]["stop_lat"], raw[stop]["stop_lon"] = str(latitude), str(longitude)
    stops = {}
    for stop, row in raw.items():
        parent = raw.get(row.get("parent_station") or "")
        place = row if (row.get("stop_lat") or "0") not in ("0", "0.0") else parent
        if place and place.get("stop_lat") and place.get("stop_lon"):
            stops[stop] = (float(place["stop_lat"]), float(place["stop_lon"]), " ".join((row.get("stop_name") or (parent or {}).get("stop_name") or "").split()),
                           mark + row["parent_station"] if parent else "")
    agencies = {row.get("agency_id", ""): row.get("agency_name", "") for row in rows_of(archive, "agency.txt", prefix)}
    only = next(iter(agencies), "")
    routes = {}
    for row in rows_of(archive, "routes.txt", prefix):
        agency = row.get("agency_id") or only
        if agency in left_out:
            continue
        if basic_type(row["route_type"]) in source.get("only_types", range(13)):
            routes[row["route_id"]] = (agency, row.get("route_short_name", ""), row.get("route_long_name", ""), basic_type(row["route_type"]), row["route_type"])
    calendar, dates, kinds_of = Calendar(archive, source.get("weekdays")), {kind: day(source["days"][kind]) for kind in KINDS}, {}
    wanted, numbers = {}, {}
    for row in rows_of(archive, "trips.txt", prefix):
        service = row["service_id"]
        if service not in kinds_of:
            kinds_of[service] = sum(1 << number for number, kind in enumerate(KINDS) if calendar.runs(service, dates[kind]))
        if kinds_of[service] and row["route_id"] in routes:
            wanted[row["trip_id"]] = (row["route_id"], kinds_of[service])
            line = routes[row["route_id"]][1].split()
            numbers[row["trip_id"]] = line[-1] if source.get("train_number_in_line") and line else row.get("trip_short_name", "")
    times = collections.defaultdict(list)
    for row in rows_of(archive, "stop_times.txt", prefix):
        if row["trip_id"] in wanted:
            if row["stop_id"] not in stops:
                count["stop events without a position"] += 1
                continue
            times[row["trip_id"]].append((int(row["stop_sequence"]), row["stop_id"], seconds_of(row.get("arrival_time")), seconds_of(row.get("departure_time")),
                                          row.get("pickup_type") or "0", row.get("drop_off_type") or "0"))
    repeated = collections.defaultdict(list)
    for row in rows_of(archive, "frequencies.txt", prefix):
        repeated[row["trip_id"]].append((seconds_of(row["start_time"]), seconds_of(row["end_time"]), max(int(row["headway_secs"]), 120)))
    shift, trips = source.get("shift_seconds", 0), []
    for trip, (route, kinds) in wanted.items():
        events = fill_times([list(event[1:]) for event in sorted(times.pop(trip, []))], stops, count)
        if routes[route][3] not in (2, 4):
            events = mend_jumps(events, stops, count)
        if len(events) < 2:
            count["trips with fewer than two stops"] += 1
            continue
        starts = [None]
        if trip in repeated:
            starts = sorted({start for begin, end, step in repeated[trip] for start in range(begin, end, step)})
            count["trips written out from intervals"] += len(starts)
        for number, start in enumerate(starts):
            move = shift + (0 if start is None else start - events[0][2])
            trips.append((mark + trip + ("" if start is None else f"#{number}"), mark + route, kinds,
                          [(mark + stop, arrival + move, departure + move, board, alight) for stop, arrival, departure, board, alight in events], numbers[trip]))
    transfers = [dict(row, **{column: mark + row[column] for column in ("from_stop_id", "to_stop_id", "from_route_id", "to_route_id", "from_trip_id", "to_trip_id") if row.get(column)})
                 for row in rows_of(archive, "transfers.txt", prefix)]
    return ({mark + stop: place for stop, place in stops.items()}, {mark + route: (mark + facts[0], *facts[1:]) for route, facts in routes.items()},
            {mark + agency: name for agency, name in agencies.items()}, trips, transfers)


def on_german_clock(trips, shift, count):
    """trips: [(id, route, kinds, events, number)]. See the text at the top."""
    before = {0: [0, 3], 1: [], 2: [1], 3: [2]}                # the kinds of day a trip of KINDS[number] moves to
    result = []
    for trip, route, kinds, events, number in trips:
        move = shift
        if events[0][2] + shift < 0:
            move += 86400
            kinds = sum({1 << other for kind, others in before.items() if kinds >> kind & 1 for other in others})
            count["trips moved to the day before"] += 1
            if not kinds:
                continue
        result.append((trip, route, kinds, [(stop, arrival + move, departure + move, board, alight) for stop, arrival, departure, board, alight in events], number))
    return result


def main():
    arguments, without = sys.argv[1:], set()
    cleared_only = "--cleared-only" in arguments
    if cleared_only:
        arguments.remove("--cleared-only")
    unless_forbidden = "--unless-forbidden" in arguments
    if unless_forbidden:
        arguments.remove("--unless-forbidden")
    if "--without" in arguments:
        position = arguments.index("--without")
        without = set(arguments[position + 1].split(","))
        del arguments[position:position + 2]
    sources_path, folder, output, report_path = arguments
    settings = json.load(open(sources_path, encoding="utf-8"))
    all_stops, all_routes, all_agencies, all_trips, all_transfers, report = {}, {}, {}, [], [], []
    seen = collections.defaultdict(list)                      # (kind of vehicle, first departure, last arrival) -> trips taken
    for source in settings["sources"]:
        if source["id"] in without or source.get("expired") or (cleared_only and not source["cleared"]) or (unless_forbidden and source.get("terms_forbid")):
            report.append({"id": source["id"], "left_out": True})
            continue
        count = collections.Counter()
        stops, routes, agencies, trips, transfers = {}, {}, {}, [], []
        for number, part in enumerate(source.get("parts", [{}])):     # many small files of one publisher count as one source
            found = read_source({**source, **part}, folder, count, source["id"] + (f":{number}:" if part else ":"), cleared_only or unless_forbidden,
                                source.get("companies_not_cleared", ()) if cleared_only else ())
            for known, new in zip((stops, routes, agencies), found[:3]):
                known.update(new)
            trips += found[3]
            transfers += found[4]
        kept = []
        for trip, route, kinds, events, number in trips:
            key = (routes[route][3], events[0][2], events[-1][1])
            points = [stops[event[0]][:2] for event in events]
            for other_points, other_length, other_kinds in seen[key]:
                if kinds & other_kinds and other_length == len(events) and all(metres(a, b) <= 300 for a, b in zip(points, other_points)):
                    kinds &= ~other_kinds
            if not kinds:
                count["trips that repeat another"] += 1
                continue
            seen[key].append((points, len(events), kinds))
            kept.append((trip, route, kinds, events, number))
        kept = on_german_clock(kept, settings["clock_shift_seconds"], count)
        used_stops = {event[0] for trip in kept for event in trip[3]}
        used_stops |= {stops[stop][3] for stop in used_stops if stops[stop][3]}
        used_routes = {trip[1] for trip in kept}
        all_stops.update((stop, stops[stop] if stop in stops else None) for stop in sorted(used_stops) if stop in stops)
        all_routes.update((route, routes[route]) for route in sorted(used_routes))
        all_agencies.update((routes[route][0], agencies.get(routes[route][0], "")) for route in sorted(used_routes))
        all_trips += kept
        all_transfers += transfers
        line = {"id": source["id"], "cleared": source["cleared"], "stops": len(used_stops),
                "trips": {kind: sum(trip[2] >> number & 1 for trip in kept) for number, kind in enumerate(KINDS)}, **count}
        report.append(line)
        print(json.dumps(line, ensure_ascii=False), flush=True)

    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
        def write(name, header, rows):
            with archive.open(name, "w", force_zip64=True) as handle:
                text = io.TextIOWrapper(handle, "utf-8", newline="")
                writer = csv.writer(text)
                writer.writerow(header)
                writer.writerows(rows)
                text.flush()
        write("agency.txt", ["agency_id", "agency_name", "agency_url", "agency_timezone"], ((key, name, "", "Europe/Berlin") for key, name in all_agencies.items()))
        write("routes.txt", ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type", "route_type_original"], ((key, *facts) for key, facts in all_routes.items()))
        write("stops.txt", ["stop_id", "stop_lat", "stop_lon", "stop_name", "parent_station"], ((key, *place[:3], place[3] if place[3] in all_stops else "") for key, place in all_stops.items()))
        write("trips.txt", ["route_id", "service_id", "trip_id", "trip_short_name"], ((route, f"days{kinds}", trip, number) for trip, route, kinds, _, number in all_trips))
        write("calendar_dates.txt", ["service_id", "date", "exception_type"],
              ((f"days{kinds}", settings["days"][kind], "1") for kinds in range(1, 16) for number, kind in enumerate(KINDS) if kinds >> number & 1))
        write("stop_times.txt", ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"],
              ((trip, clock(arrival), clock(departure), stop, number, board, alight) for trip, _, _, events, _ in all_trips for number, (stop, arrival, departure, board, alight) in enumerate(events)))
        columns = ["from_stop_id", "to_stop_id", "transfer_type", "min_transfer_time", "from_route_id", "to_route_id", "from_trip_id", "to_trip_id"]
        write("transfers.txt", columns, ([row.get(column, "") for column in columns] for row in all_transfers))
    json.dump(report, open(report_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("together:", {kind: f"{sum(trip[2] >> number & 1 for trip in all_trips):,}" for number, kind in enumerate(KINDS)}, f"{len(all_stops):,} stops")


main()
