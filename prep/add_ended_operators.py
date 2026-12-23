"""Adds the operators whose calendar ends before a sample day, with their trips of an earlier day of the same kind.

  python3 -I prep/add_ended_operators.py stations <country> <database_file> <built folder>    after build_stations.py, before the change times
  python3 -I prep/add_ended_operators.py days     <country> <database_file> <built folder>    after build_service_day.py for all four kinds

countries.json, "ended_operators": {"days": {<kind>: <earlier date>}, "left_out": [{"operator", "kinds", "from", "leaves", "why"}]}.
An operator counts as ended for a kind of day when it has a trip on the earlier date and none in the whole file from the sample date on:
whatever still runs, on that day or later, is left alone, so nothing can run twice. A trip that another operator runs on the
sample day between the same two stations within 15 minutes stops the script. "left_out" names single trips the operator's own timetable for the new period no longer has.

Nothing is renumbered: stations that only these trips serve get the numbers after the last one, their trips stand behind the last trip of
the day. So links to neighbours stay right; only the content hashes in built-for.json of a link to a later country have to follow
(when the country is not joined anew). Run twice it changes nothing. The Deutschlandticket covers none of these trips; one by train or into another country stops the script.
"""
import gzip
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import read_container, write_container
from country_settings import country_settings

KINDS = ["weekday", "friday", "saturday", "sunday"]
STATION_STREAMS = ("latitude_e7", "longitude_e7", "train_station", "served_days", "name_offsets", "names_utf8")
step, country, database_file, built = sys.argv[1:5]
settings = country_settings(country)
ended = settings["ended_operators"]


def write_both(name, content, streams, **counts):
    for ending, packed in ((".bin", True), (".raw.bin", False)):
        write_container(f"{built}/{name}{ending}", content, streams, packed, **counts)


def names_of(streams):
    text, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"].tolist()
    return [text[start:end].decode() for start, end in zip(offsets[:-1], offsets[1:])]


def choose(connection):
    """Creates ended_trips and ended_hops (cut as in select_service_days.py)."""
    connection.execute("CREATE OR REPLACE TABLE ended_trips (kind VARCHAR, trip_id VARCHAR, agency_id VARCHAR)")
    for kind in KINDS:
        sample, earlier = settings["days"][kind][:8], ended["days"][kind]
        connection.execute("""INSERT INTO ended_trips
            WITH runs AS (SELECT a.date, t.trip_id, r.agency_id FROM active a JOIN trips t USING(service_id) JOIN routes r USING(route_id))
            SELECT ?, trip_id, agency_id FROM runs WHERE date = ? AND agency_id NOT IN (SELECT agency_id FROM runs WHERE date >= ?)""", [kind, earlier, sample])
    for entry in ended.get("left_out", []):
        hours, minutes = map(int, entry["leaves"].split(":"))
        gone = connection.execute("""SELECT e.kind, e.trip_id FROM ended_trips e JOIN agency g USING(agency_id) JOIN stop_times s USING(trip_id) JOIN stops p USING(stop_id)
            WHERE g.agency_name = ? AND list_contains(?, e.kind) AND p.stop_name = ? AND s.departure_seconds = ?
              AND s.stop_sequence = (SELECT min(stop_sequence) FROM stop_times WHERE trip_id = e.trip_id)""",
            [entry["operator"], entry["kinds"], entry["from"], hours * 3600 + minutes * 60]).fetchall()
        assert len(gone) == len(entry["kinds"]), f"left_out {entry} fits {len(gone)} trips"
        connection.executemany("DELETE FROM ended_trips WHERE kind = ? AND trip_id = ?", gone)
    connection.execute("""CREATE OR REPLACE TABLE ended_hops AS
        WITH pairs AS (
          SELECT e.kind, e.trip_id, st.stop_sequence, p.station_id AS departure_station_id, st.departure_seconds, st.can_board,
                 lead(p.station_id) OVER o AS arrival_station_id, lead(st.arrival_seconds) OVER o AS arrival_seconds, lead(st.can_alight) OVER o AS can_alight
          FROM ended_trips e JOIN stop_times st USING(trip_id) JOIN stop_station p USING(stop_id) WINDOW o AS (PARTITION BY e.kind, e.trip_id ORDER BY st.stop_sequence))
        SELECT kind, trip_id, stop_sequence, departure_station_id, arrival_station_id, departure_seconds, arrival_seconds, (can_board::INTEGER + 2 * can_alight::INTEGER)::TINYINT AS flags
        FROM pairs WHERE arrival_station_id IS NOT NULL AND arrival_seconds >= departure_seconds AND departure_station_id <> arrival_station_id AND departure_seconds BETWEEN 0 AND 72 * 3600 - 1""")
    trains = connection.execute("SELECT count(*) FROM ended_trips JOIN trips USING(trip_id) JOIN routes USING(route_id) WHERE route_type::INTEGER IN (1, 2)").fetchone()[0]
    assert not trains, "an ended operator runs trains: ticket, change times and train stations are not dealt with here"
    ends = "SELECT kind, trip_id, arg_min(departure_station_id, stop_sequence) AS a, arg_max(arrival_station_id, stop_sequence) AS b, min(departure_seconds) AS leaves FROM"
    twice = connection.execute(f"SELECT count(*) FROM ({ends} ended_hops GROUP BY ALL) e JOIN ({ends} service_day_hops GROUP BY ALL) s USING(kind, a, b) WHERE abs(e.leaves - s.leaves) <= 900").fetchone()[0]
    assert not twice, f"{twice} trips run on the sample day already"
    for row in connection.execute("SELECT kind, agency_name, count(*) FROM ended_trips JOIN agency USING(agency_id) GROUP BY ALL ORDER BY 1, 2").fetchall():
        print(*row)


if step == "stations":
    connection = duckdb.connect(database_file)
    header, streams = read_container(f"{built}/stations.raw.bin")
    ids = open(f"{built}/station-ids.txt", encoding="utf-8").read().split("\n")[:header["station_count"]]
    known = [row[0] for row in connection.execute("SELECT station_id FROM stations ORDER BY station_index").fetchall()]
    assert known == ids, "the database and the built stations do not belong together"
    choose(connection)
    index_of = {station: index for index, station in enumerate(ids)}
    served = streams["served_days"].tolist()
    touched = connection.execute("SELECT DISTINCT kind, station FROM (SELECT kind, departure_station_id AS station FROM ended_hops UNION ALL SELECT kind, arrival_station_id FROM ended_hops)").fetchall()
    fresh = sorted({station for _, station in touched} - set(index_of))
    place = dict((row[0], row[1:]) for row in connection.execute("SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE list_contains(?, stop_id)", [fresh]).fetchall())
    for station in fresh:
        index_of[station] = len(index_of)
        served.append(0)
    for kind, station in touched:
        served[index_of[station]] |= 1 << KINDS.index(kind)
    names = names_of(streams) + [place[station][0].strip() for station in fresh]
    encoded = [name.encode() for name in names]
    grown = {"latitude_e7": np.r_[streams["latitude_e7"], np.array([round(place[station][1] * 1e7) for station in fresh], dtype="<i4")].astype("<i4"),
             "longitude_e7": np.r_[streams["longitude_e7"], np.array([round(place[station][2] * 1e7) for station in fresh], dtype="<i4")].astype("<i4"),
             "train_station": np.r_[streams["train_station"], np.zeros(len(fresh), dtype="<u1")].astype("<u1"), "served_days": np.array(served, dtype="<u1"),
             "name_offsets": np.r_[0, np.cumsum([len(name) for name in encoded])].astype("<u4"), "names_utf8": np.frombuffer(b"".join(encoded), dtype="<u1")}
    # the change times of the new ones follow from set_change_times.py, which runs next
    write_both("stations", "stations", grown, station_count=len(names))
    with open(f"{built}/station-ids.txt", "w", encoding="utf-8") as handle:
        handle.write("\n".join([*ids, *fresh]) + "\n")
    if fresh:
        connection.executemany("INSERT INTO stations VALUES (?, ?, ?, ?, ?, false, ?)", [[index_of[station], station, *place[station], served[index_of[station]]] for station in fresh])
    connection.executemany("UPDATE stations SET served_days = ? WHERE station_id = ?", [[served[index_of[station]], station] for station in {station for _, station in touched}])
    changed = sum(before != after for before, after in zip(streams["served_days"].tolist(), served))
    print(f"stations: {len(fresh):,} new ones from number {len(ids):,} on, {changed:,} more are served on further kinds of day")
    sys.exit()

connection = duckdb.connect(database_file, read_only=True)
station_count = connection.execute("SELECT count(*) FROM stations").fetchone()[0]
number = "t.trip_short_name" if "trip_short_name" in {row[0] for row in connection.execute("DESCRIBE trips").fetchall()} else "''"
for kind in KINDS:
    facts = connection.execute(f"""SELECT e.trip_id, coalesce(r.route_short_name, ''), coalesce({number}, ''), coalesce(g.agency_name, ''), r.route_type, r.route_type_original
        FROM ended_trips e JOIN trips t USING(trip_id) JOIN routes r USING(route_id) LEFT JOIN agency g ON g.agency_id = r.agency_id WHERE e.kind = ?
          AND e.trip_id IN (SELECT trip_id FROM ended_hops WHERE kind = e.kind) ORDER BY r.agency_id, r.route_id, t.direction_id, e.trip_id""", [kind]).fetchall()
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        lines = handle.read().rstrip("\n").split("\n")
    there = {line.split("\t", 1)[0] for line in lines[1:]}
    facts = [row for row in facts if row[0] not in there]
    header, day = read_container(f"{built}/service-day-{kind}.raw.bin")
    if not facts:
        print(f"{kind}: nothing to add")
        continue
    assert len(lines) - 1 == header["trip_count"]
    order = {row[0]: position for position, row in enumerate(facts)}
    hops = connection.execute("""SELECT h.trip_id, a.station_index, b.station_index, h.departure_seconds, h.arrival_seconds, h.flags FROM ended_hops h
        JOIN stations a ON a.station_id = h.departure_station_id JOIN stations b ON b.station_id = h.arrival_station_id WHERE h.kind = ? ORDER BY h.trip_id, h.stop_sequence""", [kind]).fetchall()
    hops.sort(key=lambda hop: order[hop[0]])                                                      # stable: the hops of a trip stay in order
    trip = np.array([order[hop[0]] for hop in hops])
    departure, arrival, leaves, arrives, flags = np.array([hop[1:] for hop in hops], dtype=np.int64).T
    first = np.r_[True, trip[1:] != trip[:-1]]
    ride, dwell = arrives - leaves, np.where(first, 0, leaves - np.r_[0, arrives[:-1]])
    mismatch = np.flatnonzero(~first & (departure != np.r_[0, arrival[:-1]]))
    assert ride.min() >= 0 and dwell.min() >= 0 and ride.max() < 65535 and dwell.max() < 65535
    trips, old = len(facts), header["hop_count"]
    more = {"trip_first_station": departure[first], "trip_start_time": leaves[first], "trip_hops": np.bincount(trip), "hop_arrival_station": arrival, "hop_ride": ride, "hop_dwell": dwell,
            "hop_flags": flags, "trip_deutschlandticket": np.zeros(trips), "trip_mode": np.zeros(trips), "mismatch_hop": mismatch + old, "mismatch_station": departure[mismatch],
            "hop_deutschlandticket": np.zeros(len(hops))}
    grown = {name: np.r_[values, more[name].astype(values.dtype)].astype(values.dtype) if name in more else values for name, values in day.items()}
    counts = {name: header[name] for name in ("service_date", "fill_date", "train_date")}
    counts.update(station_count=station_count, trip_count=header["trip_count"] + trips, hop_count=old + len(hops))
    write_both(f"service-day-{kind}", "service-day", grown, **counts)
    if os.path.exists(f"{built}/hops-{kind}.bin"):
        before = np.fromfile(f"{built}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
        rows = np.column_stack([departure, arrival, leaves, arrives, trip + header["trip_count"], flags]).astype("<i4")
        with open(f"{built}/hops-{kind}.bin", "wb") as handle:
            handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", counts["service_date"], station_count, counts["trip_count"], counts["hop_count"], 24, counts["fill_date"]))
            np.concatenate([before, rows]).tofile(handle)
    if os.path.exists(f"{built}/trip-ids-{kind}.txt"):
        with open(f"{built}/trip-ids-{kind}.txt", "a", encoding="utf-8") as handle:
            handle.writelines(f"{row[0]},{row[4]},1,0\n" for row in facts)
    lines += ["\t".join(" ".join(str(value).split()) for value in row) for row in facts]
    with open(f"{built}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
        handle.write(("\n".join(lines) + "\n").encode())
    print(f"{kind}: {trips:,} trips and {len(hops):,} hops of {ended['days'][kind]} added behind {header['trip_count']:,} trips")
