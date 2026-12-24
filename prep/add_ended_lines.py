"""Carries single lines on whose calendar ends before our days, on a country's finished files (whole operators: add_ended_operators.py).

  python3 -I prep/add_ended_lines.py <country> <built folder> <database>

countries.json, "ended_lines": {<route_id>: {"date": <earlier date>, "kinds": [<kind>, ...]}}. The trips of that date are added behind the last trip of
each kind of day named, stations only they serve behind the last station: nothing else gets another number. Run before the walks are made: a new
station has none. Run twice it changes nothing. Stops when the line runs on or after a sample day, and for trains or where the Deutschlandticket counts.
<database> is the country's feed.duckdb after build_stations.py; it is only read. The files in <built folder> are changed in place.
"""
import gzip
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from change_scheme import BUS, mode_sql
from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
country, built, database = sys.argv[1:4]
settings = json.load(open("countries.json", encoding="utf-8"))["neighbours"][country]
assert settings["ticket_rule"] == "nowhere", "the Deutschlandticket is not worked out here"
connection = duckdb.connect(database, read_only=True)
header, stations = read_container(f"{built}/stations.bin")
stations, count = dict(stations), header["station_count"]
place = lambda latitude, longitude, name: (round(latitude * 1e7), round(longitude * 1e7), name)
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
number = {}
for index, (latitude, longitude, start, end) in enumerate(zip(stations["latitude_e7"].tolist(), stations["longitude_e7"].tolist(), offsets[:-1], offsets[1:])):
    number.setdefault((latitude, longitude, text[start:end].decode()), index)
served, new_stations, added = stations["served_days"].copy(), [], {kind: [] for kind in KINDS}
original = "r.route_type_original" if "route_type_original" in {row[0] for row in connection.execute("DESCRIBE routes").fetchall()} else "r.route_type"
for route, rule in settings["ended_lines"].items():
    later = connection.execute("SELECT count(*) FROM active JOIN trips USING(service_id) WHERE route_id = ? AND date >= ?", [route, min(str(day)[:8] for day in settings["days"].values())]).fetchone()[0]
    assert not later, f"{route} runs on or after our days"
    line, operator, basic, basic_original, mode = connection.execute(f"""SELECT coalesce(r.route_short_name, ''), coalesce(a.agency_name, ''), r.route_type, {original}, {mode_sql(country)}
        FROM routes r LEFT JOIN agency a USING(agency_id) WHERE route_id = ?""", [route]).fetchone()
    assert mode == BUS, f"{route}: a train needs change times and a train station"
    trips = {}
    for trip, arrives, leaves, board, alight, name, latitude, longitude in connection.execute("""SELECT trip_id, arrival_seconds, departure_seconds, can_board, can_alight, s.stop_name, s.stop_lat::DOUBLE, s.stop_lon::DOUBLE
            FROM trips t JOIN active USING(service_id) JOIN stop_times USING(trip_id) JOIN stop_station p USING(stop_id) JOIN stops s ON s.stop_id = p.station_id
            WHERE route_id = ? AND date = ? ORDER BY trip_id, stop_sequence""", [route, rule["date"]]).fetchall():
        key = place(latitude, longitude, name.strip())
        if key not in number:
            number[key] = count + len(new_stations)
            new_stations.append(key)
        trips.setdefault(trip, []).append((number[key], arrives, leaves, board, alight))
    assert trips, f"{route} has no trip on {rule['date']}"
    for kind in rule["kinds"]:
        added[kind] += [("\t".join(" ".join(str(value).split()) for value in (trip, line, "", operator, basic, basic_original)), mode, calls) for trip, calls in trips.items()]
total = count + len(new_stations)
served = np.r_[served, np.zeros(len(new_stations), dtype="<u1")].astype("<u1")
for kind in KINDS:
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        facts = handle.read().rstrip("\n").split("\n")
    there = {row.split("\t", 1)[0] for row in facts}
    trips = [trip for trip in added[kind] if trip[0].split("\t", 1)[0] not in there]
    day_header, day = read_container(f"{built}/service-day-{kind}.bin")
    assert len(facts) - 1 == day_header["trip_count"]
    more = {name: [] for name in ("trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "trip_deutschlandticket", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags", "hop_deutschlandticket")}
    for _, mode, calls in trips:
        ride = [after[1] - before[2] for before, after in zip(calls, calls[1:])]
        dwell = [0, *(call[2] - call[1] for call in calls[1:-1])]
        assert ride and min(ride) > 0 and min(dwell) >= 0 and max(ride + dwell) < 65535
        for name, values in (("trip_first_station", [calls[0][0]]), ("trip_start_time", [calls[0][2]]), ("trip_hops", [len(ride)]), ("trip_mode", [mode]), ("trip_deutschlandticket", [0]),
                             ("hop_arrival_station", [call[0] for call in calls[1:]]), ("hop_ride", ride), ("hop_dwell", dwell),
                             ("hop_flags", [before[3] + 2 * after[4] for before, after in zip(calls, calls[1:])]), ("hop_deutschlandticket", [0] * len(ride))):
            more[name] += values
        served[[call[0] for call in calls]] |= 1 << KINDS.index(kind)
    grown = {name: np.r_[values, np.array(more[name], dtype=values.dtype)].astype(values.dtype) if name in more else values for name, values in day.items()}
    write_container(f"{built}/service-day-{kind}.bin", "service-day", grown, True, **{name: day_header[name] for name in ("service_date", "fill_date", "train_date")}, station_count=total,
                    trip_count=len(grown["trip_hops"]), hop_count=len(grown["hop_ride"]))
    if trips:
        with open(f"{built}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
            handle.write(("\n".join([*facts, *(trip[0] for trip in trips)]) + "\n").encode())
    print(f"{kind}: {len(trips)} trips added behind {day_header['trip_count']:,}")
names = [key[2].encode() for key in new_stations]
rows = stations["change_rows"].reshape(-1, 4)
usual = int(np.bincount(stations["change_row"]).argmax())                 # a single bus stop: the row nearly every station has
stations.update(latitude_e7=np.r_[stations["latitude_e7"], np.array([key[0] for key in new_stations], dtype="<i4")].astype("<i4"),
                longitude_e7=np.r_[stations["longitude_e7"], np.array([key[1] for key in new_stations], dtype="<i4")].astype("<i4"),
                train_station=np.r_[stations["train_station"], np.zeros(len(names), "<u1")].astype("<u1"), served_days=served,
                name_offsets=np.r_[stations["name_offsets"], stations["name_offsets"][-1] + np.cumsum([len(name) for name in names], dtype=np.int64)].astype("<u4"),
                names_utf8=np.r_[stations["names_utf8"], np.frombuffer(b"".join(names), dtype="<u1")].astype("<u1"), change_row=np.r_[stations["change_row"], np.full(len(names), usual, "<u1")].astype("<u1"))
write_container(f"{built}/stations.bin", "stations", stations, True, station_count=total)
print(f"{len(names)} new stations from number {count:,} on: {', '.join(key[2] for key in new_stations)}; change times of a bus stop {rows[usual].tolist()}")
