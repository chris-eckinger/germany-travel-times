"""Puts the parts of overlong on-demand lists behind the last trip number of a country's finished days (rule 4 of wrong_places.py), without building them anew.

  EVEN_PACE=yes python3 -I prep/listed_parts.py <feed.duckdb> <station-ids.txt> <built folder> <output folder> [<settings.json>]

Days built before the rule had parts left out every list that puts more stops into one minute than a bus reaches in 90 minutes, and with it the only bus of some villages.
feed.duckdb and station-ids.txt are those the days were built from. Trips, stations and their numbers stay, so links stay valid but for their fingerprints; new stations stand
behind the last number and need walks. Only visits that the days lack get a part. In the settings, "hours": {"<file>/<line>": [first, last]} leaves out departures outside the hours the
operator names, and "not": [<file>/<line>, ...] leaves out a line (a list at 0:00 has no time at all). <output folder> gets stations.bin, station-ids.txt, days and facts.
"""
import collections
import gzip
import json
import os
import sys

import duckdb
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container
from wrong_places import MAY, PIECE, RAIL, SEQUENCE, STATION, ARRIVES, LEAVES, Places, drive_through, listed

KINDS = ("weekday", "friday", "saturday", "sunday")
feed, ids_path, built, output = sys.argv[1:5]
settings = json.load(open(sys.argv[5], encoding="utf-8")) if len(sys.argv) > 5 else {}
hours, left_out = settings.get("hours", {}), set(settings.get("not", []))
connection = duckdb.connect(feed, read_only=True)
ask = lambda text, *values: connection.execute(text, list(values)).fetchall()
station_ids = open(ids_path, encoding="utf-8").read().split("\n")[:-1]
stations_header, stations = read_container(f"{built}/stations.bin")
assert len(station_ids) == len(stations["latitude_e7"])
number = {station: position for position, station in enumerate(station_ids)}
place_of = {row[0]: row[1:] for row in ask("SELECT stop_id, coalesce(stop_name, ''), stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE stop_id IN (SELECT station_id FROM stop_station)")}
for station in list(number)[::997]:                                     # the numbers belong to these stations
    assert abs(place_of[station][1] - stations["latitude_e7"][number[station]] / 1e7) < 0.01, station
places, new = Places(place_of), []
served = stations["served_days"].copy()
os.makedirs(output, exist_ok=True)
for bit, kind in enumerate(KINDS):
    trips = {row[0]: row[1:] for row in ask("""SELECT DISTINCT v.trip_id, r.route_short_name, a.agency_name, r.route_type, coalesce(r.route_type_original, r.route_type) FROM visit_corrections v
        JOIN trips t ON t.trip_id = v.trip_id JOIN routes r USING(route_id) LEFT JOIN agency a USING(agency_id) WHERE v.kind = ? AND v.station_id IS NULL AND r.route_type::INTEGER <> ?""", kind, RAIL)}
    lacking = collections.defaultdict(set)
    for trip, sequence in ask("SELECT trip_id, stop_sequence FROM visit_corrections WHERE kind = ? AND station_id IS NULL", kind):
        lacking[trip].add(sequence)
    visits, may = collections.defaultdict(list), collections.defaultdict(dict)
    for trip, sequence, station, arrives, leaves, name, on, off in ask("""SELECT trip_id, stop_sequence, station_id, arrival_seconds, departure_seconds, stop_name, can_board, can_alight
            FROM stop_times JOIN stop_station USING(stop_id) JOIN stops USING(stop_id) WHERE trip_id IN (SELECT unnest(?)) ORDER BY 1, 2""", list(trips)):
        visits[trip].append([sequence, station, arrives, leaves, name, 0])
        may[trip][sequence] = (bool(on), bool(off))
    rows, told = [], collections.Counter()
    for trip, (line, operator, basic, original) in sorted(trips.items()):
        name = f"{trip.split(':', 1)[0]}/{line}"
        if not listed(places, visits[trip]):
            continue
        if name in left_out or not hours.get(name, [0, 99])[0] * 3600 <= visits[trip][0][LEAVES] <= hours.get(name, [0, 99])[1] * 3600:
            told[f"{name} left out by the settings"] += 1
            continue
        parts = collections.defaultdict(list)
        for visit in drive_through(places, visits[trip], may[trip])[0]:
            parts[visit[PIECE]].append(visit)
        for piece, part in sorted(parts.items()):
            if len(part[0]) <= MAY and not any(visit[SEQUENCE] in lacking[trip] for visit in part):
                continue                                                # the days have this piece already
            calls = []
            for visit in part:
                on, off = visit[MAY] if len(visit) > MAY else may[trip][visit[SEQUENCE]]
                if calls and calls[-1][0] == visit[STATION]:
                    calls[-1][2], calls[-1][3], calls[-1][4] = visit[LEAVES], calls[-1][3] or on, calls[-1][4] or off
                else:
                    calls.append([visit[STATION], visit[ARRIVES], visit[LEAVES], on, off])
            if len(calls) > 1:
                rows.append((trip, piece, line, operator, basic, original, calls))
                told[name] += 1
    for row in rows:
        for call in row[-1]:
            if call[0] not in number:
                number[call[0]] = len(station_ids) + len(new)
                new.append(call[0])
            call[0] = number[call[0]]
    rows.sort(key=lambda row: (row[-1][0][0], len(row[-1]), [call[0] for call in row[-1]], row[-1][0][2], row[0], row[1]))
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        facts = handle.read()
    assert facts.count("\n") == len(day["trip_hops"]) + 1 and not any(f"\n{row[0]}#{row[1] + 101}\t" in facts for row in rows[:20]), "these days have the parts already"
    hops = [(a, b, position) for row in rows for position, (a, b) in enumerate(zip(row[-1], row[-1][1:]))]
    more = {"trip_first_station": [row[-1][0][0] for row in rows], "trip_start_time": [row[-1][0][2] for row in rows], "trip_hops": [len(row[-1]) - 1 for row in rows],
            "trip_mode": [0] * len(rows), "trip_deutschlandticket": [0] * len(rows), "hop_deutschlandticket": [0] * len(hops), "hop_arrival_station": [b[0] for _, b, _ in hops],
            "hop_ride": [b[1] - a[2] for a, b, _ in hops], "hop_dwell": [a[2] - a[1] if position else 0 for a, _, position in hops], "hop_flags": [int(a[3]) + 2 * int(b[4]) for a, b, _ in hops]}
    assert set(day) <= set(more) | {"mismatch_hop", "mismatch_station", "long_ride_hop", "long_ride_seconds", "long_dwell_hop", "long_dwell_seconds"}, "a stream this program does not know"
    assert not rows or 0 <= min(more["hop_ride"] + more["hop_dwell"]) and max(more["hop_ride"] + more["hop_dwell"]) < 65535
    streams = {name: np.r_[values, np.array(more[name], dtype=values.dtype)] if name in more else values for name, values in day.items()}
    kept = {name: value for name, value in header.items() if name not in ("content", "compression", "trip_count", "hop_count", "station_count")}
    with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle:
        handle.write((facts + "".join(f"{trip}#{piece + 101}\t{line}\t\t{operator}\t{basic}\t{original}\n" for trip, piece, line, operator, basic, original, _ in rows)).encode())
    served = np.r_[served, np.zeros(len(number) - len(served), dtype=served.dtype)]
    served[np.unique(more["trip_first_station"] + more["hop_arrival_station"]).astype(int)] |= 1 << bit
    print(f"{kind}: {len(rows):,} trips and {len(hops):,} hops more;", dict(told))
    write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **kept, station_count=len(stations["latitude_e7"]), trip_count=len(streams["trip_hops"]), hop_count=len(streams["hop_ride"]))
if new:                                                                 # the days name the number of stations, known only now
    for kind in KINDS:
        header, day = read_container(f"{output}/service-day-{kind}.bin")
        kept = {name: value for name, value in header.items() if name not in ("content", "compression", "station_count")}
        write_container(f"{output}/service-day-{kind}.bin", "service-day", day, True, **kept, station_count=len(number))
names = [place_of[station][0].encode() for station in new]
bus_row = np.bincount(stations["change_row"][stations["train_station"] == 0]).argmax()              # changing as at the most common sort of bus stop
tail = {"latitude_e7": [round(place_of[station][1] * 1e7) for station in new], "longitude_e7": [round(place_of[station][2] * 1e7) for station in new], "train_station": [0] * len(new),
        "change_row": [bus_row] * len(new), "names_utf8": np.frombuffer(b"".join(names), "u1"), "name_offsets": stations["name_offsets"][-1] + np.cumsum([len(name) for name in names])}
streams = {name: served if name == "served_days" else np.r_[values, np.array(tail[name], dtype=values.dtype)] if name in tail and new else values for name, values in stations.items()}
kept = {name: value for name, value in stations_header.items() if name not in ("content", "compression", "station_count")}
write_container(f"{output}/stations.bin", "stations", streams, True, **kept, station_count=len(number))
open(f"{output}/station-ids.txt", "w", encoding="utf-8").write("\n".join([*station_ids, *new, ""]))
print(f"{len(new)} new stations behind number {len(station_ids) - 1}")
