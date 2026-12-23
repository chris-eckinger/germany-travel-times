"""Compares a country's finished timetable with the published files, trip by trip, without the project's own loading code.

  python3 -I checks/country_sources.py <country> [<folder with the finished files> <folder with the zip files>]

Reads the finished files with a reader of its own, and the published zip files with Python's csv module. For every source and
kind of day, each finished trip must be a published trip of that source on that date: same clock times at every stop, and every
station within STATION_METRES of the published stop. Published trips that are missing are counted and must be repeats that
load_sources.py names in its report. Exits with an error if a finished trip has no published one.
"""
import collections
import concurrent.futures
import csv
import datetime
import io
import json
import math
import os
import struct
import sys
import zipfile
import zlib

STATION_METRES = 400            # the farthest one found is printed; more than four times this counts as another place
KINDS = ("weekday", "friday", "saturday", "sunday")
WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")


def read_streams(path, wanted):
    data, found = open(path, "rb").read(), {}
    count = struct.unpack_from("<I", data, 12)[0]
    for entry in range(count):
        name, width, kind, _, elements, offset, stored = struct.unpack_from("<24sBBHIII", data, 64 + 40 * entry)
        name = name.rstrip(b"\0").decode()
        if name in wanted:
            letter = {(1, 0): "B", (2, 0): "H", (4, 0): "I", (4, 1): "i"}[width, kind]
            found[name] = struct.unpack(f"<{elements}{letter}", zlib.decompress(data[offset:offset + stored]))
    return found


def finished_trips(folder, kind, number_of_sources):
    """Per source: list of (stations, times), times = departure, arrival, departure, ..., arrival."""
    day = read_streams(f"{folder}/built/service-day-{kind}.bin", {"trip_first_station", "trip_start_time", "trip_hops", "hop_arrival_station", "hop_ride", "hop_dwell", "trip_source",
                                                             "mismatch_hop", "long_ride_hop", "long_dwell_hop"})
    assert not day["mismatch_hop"] and not day["long_ride_hop"] and not day["long_dwell_hop"], "not handled here"
    trips, hop = [[] for _ in range(number_of_sources)], 0
    for first, start, hops, source in zip(day["trip_first_station"], day["trip_start_time"], day["trip_hops"], day["trip_source"]):
        stations, times, clock = [first], [], start
        for place in range(hop, hop + hops):
            clock += day["hop_dwell"][place]
            times.append(clock)
            clock += day["hop_ride"][place]
            times.append(clock)
            stations.append(day["hop_arrival_station"][place])
        hop += hops
        trips[source].append((stations, tuple(times)))
    return trips


def clock_seconds(text):
    hours, minutes, *seconds = text.strip().split(":")
    return int(hours) * 3600 + int(minutes) * 60 + int(seconds[0] if seconds else 0)


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * math.cos(math.radians(a[0])))


def same_trip(path, times, published, stations):
    """How many more stops the published trip has, and the largest distance between a station and its published stop, or None if the published trip is another one. Where a trip
    calls at two platforms of one station in a row, the finished trip arrives at the first and leaves from the last."""
    place, arrived, farthest = 0, True, 0.0
    for here, arrival, departure in published:
        if place == len(path):
            break
        distance = metres(here[1], stations[path[place]])
        if distance > 4 * STATION_METRES:
            continue
        if not arrived:
            if times[2 * place - 1] != arrival:
                continue
            arrived, farthest = True, max(farthest, distance)
        if place == len(path) - 1:
            place += 1
        elif times[2 * place] == departure:
            farthest, place, arrived = max(farthest, distance), place + 1, False
    return (len(published) - len(path), farthest) if place == len(path) else None


def check(task):
    source, days, zip_path, finished, stations = task
    archive = zipfile.ZipFile(zip_path)
    rows = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(name), "utf-8-sig"), skipinitialspace=True) if name in archive.namelist() else iter(())
    # kind -> route -> the dates from which the line takes trips besides our day (all forms: prep/line_days.py)
    moved = {kind: {route: [one if isinstance(one, str) else one["date"] for one in (what if isinstance(what, list) else [what])] for route, what in lines.items()} for kind, lines in source.get("line_days", {}).items()}
    services = {date: set() for date in {*days.values(), *(date for lines in moved.values() for dates in lines.values() for date in dates)}}
    for row in rows("calendar.txt"):
        for date in services:
            if row[WEEKDAYS[datetime.datetime.strptime(date, "%Y%m%d").weekday()]].strip() == "1" and row["start_date"].strip() <= date <= row["end_date"].strip():
                services[date].add(row["service_id"].strip())
    exceptions = [row for row in rows("calendar_dates.txt") if row["date"].strip() in services]
    for row in sorted(exceptions, key=lambda row: row["exception_type"].strip()):          # taken away after added
        (services[row["date"].strip()].add if row["exception_type"].strip() == "1" else services[row["date"].strip()].discard)(row["service_id"].strip())
    routes = {row["route_id"].strip() for row in rows("routes.txt") if not source.get("only_agencies") or row["agency_id"].strip() in source["only_agencies"]}
    running = {}                                           # trip -> the kinds of day on which it runs
    for row in rows("trips.txt"):
        route, service = row["route_id"].strip(), row["service_id"].strip()
        if route in routes and (kinds := [kind for kind in KINDS if any(service in services[date] for date in [days[kind], *moved.get(kind, {}).get(route, [])])]):
            running[row["trip_id"].strip()] = kinds
    stops = {row["stop_id"].strip(): row for row in rows("stops.txt")}
    events = collections.defaultdict(list)
    for row in rows("stop_times.txt"):
        trip = row["trip_id"].strip()
        if trip in running:
            events[trip].append((int(row["stop_sequence"]), row["stop_id"].strip(), clock_seconds(row["arrival_time"] or row["departure_time"]), clock_seconds(row["departure_time"] or row["arrival_time"]),
                                 row.get("pickup_type") == "1" and row.get("drop_off_type") == "1"))
    headways = collections.defaultdict(list)
    for row in rows("frequencies.txt"):
        headways[row["trip_id"].strip()].append((clock_seconds(row["start_time"]), clock_seconds(row["end_time"]), max(60, int(row["headway_secs"]))))
    published, totals = {kind: collections.defaultdict(list) for kind in KINDS}, collections.Counter()
    for trip, kinds in running.items():
        path = sorted(events[trip])
        path = [event for place, event in enumerate(path) if not event[4] or place in (0, len(path) - 1)]
        positions, times = [], []
        for _, stop, arrival, departure, _ in path:
            if stop in source.get("other_clock", {}).get("stops", []):
                arrival, departure = arrival + source["other_clock"]["minutes"] * 60, departure + source["other_clock"]["minutes"] * 60
            home = stops.get(stops[stop].get("parent_station", "").strip(), stops[stop])
            here = (home["stop_id"], (float(home["stop_lat"]), float(home["stop_lon"])), home["stop_name"])
            positions.append((here, arrival, departure))
        starts = [begin + step * headway - path[0][3] for begin, end, headway in headways[trip] for step in range(math.ceil((end - begin) / headway))] if trip in headways else [0]
        for shift in starts:
            shifted = [(here, arrival + shift, departure + shift) for here, arrival, departure in positions]
            for kind in kinds:
                totals[kind] += 1
                # the first stops, and the last ones, can be platforms of one station
                for key in {(first[2], last[1]) for first in shifted[:4] for last in shifted[-4:]}:
                    published[kind][key].append(shifted)
    result = {}
    for kind in KINDS:
        wrong, unmatched, farthest, pool = [], 0, 0.0, published[kind]
        taken = set()
        for path, times in finished[kind]:
            best = None
            for candidate in pool.get((times[0], times[-1]), []):
                if id(candidate) in taken:
                    continue
                distance = same_trip(path, times, candidate, stations)
                if distance is not None and (best is None or distance < best[0]):
                    best = (distance, candidate)
            if best is None:
                unmatched += 1
                wrong.append((path[0], path[-1], times[0], times[-1]))
            else:
                taken.add(id(best[1]))
                farthest = max(farthest, best[0][1])
        result[kind] = {"published": totals[kind], "finished": len(finished[kind]), "without a published trip": unmatched, "farthest": round(farthest), "examples": wrong[:3]}
    return source["name"], result


def main():
    country = sys.argv[1]
    folder, zips = sys.argv[2:4] if len(sys.argv) > 2 else (f"country-data/{country}", f"data/{country}/raw/timetables")
    listed = json.load(open(f"{folder}/sources.json", encoding="utf-8"))
    raw = read_streams(f"{folder}/built/stations.bin", {"latitude_e7", "longitude_e7"})
    stations = [(latitude / 1e7, longitude / 1e7) for latitude, longitude in zip(raw["latitude_e7"], raw["longitude_e7"])]
    with concurrent.futures.ProcessPoolExecutor(min(4, os.cpu_count())) as pool:
        per_kind = dict(zip(KINDS, pool.map(finished_trips, [folder] * 4, KINDS, [len(listed["sources"])] * 4)))
        tasks = [(source, {**{kind: listed["days"][kind].split("/")[-1 if source.get("trains") else 0] for kind in KINDS}, **source.get("days", {})}, f"{zips}/{source['name']}.zip", {kind: per_kind[kind][number] for kind in KINDS}, stations) for number, source in enumerate(listed["sources"])]
        failures = 0
        for name, result in sorted(pool.map(check, sorted(tasks, key=lambda task: -os.path.getsize(task[2])))):
            for kind, facts in result.items():
                failures += facts["without a published trip"]
            print(f"{name:<20}", " | ".join(f"{kind} {facts['finished']:,} of {facts['published']:,}" + (f" ({facts['without a published trip']} NOT PUBLISHED {facts['examples']})" if facts["without a published trip"] else "") for kind, facts in result.items()),
                  "| farthest", max(facts["farthest"] for facts in result.values()), "m", flush=True)
    print("OK: every finished trip is in the published files" if not failures else f"FAILED: {failures} finished trips are not in the published files")
    sys.exit(bool(failures))


if __name__ == "__main__":
    main()
