"""Last step for a country merged from several timetable files: note at each trip which file it comes from.

Usage: python3 -I prep/add_sources.py <sources.json> <database_file> <built_folder> <package_folder>

<built_folder> holds the results of build_stations.py, set_change_times.py and build_service_day.py. Writes into <package_folder>:
  built/                    stations.bin and trip-facts-<kind>.tsv.gz unchanged, change-times.bin if there is one
  built/service-day-<kind>.bin    with one more stream: trip_source (u1), the number of the trip's source in sources.json
  sources.json              the source list with the trips and stations each source adds
"""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
sources_file, database_file, built, output = sys.argv[1:5]
os.makedirs(f"{output}/built", exist_ok=True)
listed = json.load(open(sources_file, encoding="utf-8"))
connection = duckdb.connect(database_file, read_only=True)
source_of_trip = dict(connection.execute("SELECT trip_id, source FROM trip_facts").fetchall())
used = set(source_of_trip.values())
sources = [source for source in listed["sources"] if source["name"] in used]
number_of = {source["name"]: number for number, source in enumerate(sources)}
for name in ["stations.bin", "change-times.bin"] + [f"trip-facts-{kind}.tsv.gz" for kind in KINDS]:
    shutil.copyfile(f"{built}/{name}", f"{output}/built/{name}")
for source in sources:
    source["trips"], source["stations"] = {}, 0
stations_of = [set() for _ in sources]
for kind in KINDS:
    header, streams = read_container(f"{built}/service-day-{kind}.raw.bin")
    with open(f"{built}/trip-ids-{kind}.txt", encoding="utf-8") as handle:
        trips = [line.rsplit(",", 3)[0] for line in handle.read().split("\n")[1:-1]]
    assert len(trips) == header["trip_count"]
    trip_source = np.array([number_of[source_of_trip[trip]] for trip in trips], dtype="<u1")
    streams = dict(streams, trip_source=trip_source)
    counts = {name: header[name] for name in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")}
    size = write_container(f"{output}/built/service-day-{kind}.bin", "service-day", streams, True, **counts)
    source_of_hop = np.repeat(trip_source, streams["trip_hops"])
    for number, source in enumerate(sources):
        source["trips"][kind] = int((trip_source == number).sum())
        stations_of[number] |= set(streams["hop_arrival_station"][source_of_hop == number].tolist()) | set(streams["trip_first_station"][trip_source == number].tolist())
    print(f"{kind}: {len(trips):,} trips | service-day {size:,} bytes")
for number, source in enumerate(sources):
    source["stations"] = len(stations_of[number])
json.dump({**listed, "sources": sources}, open(f"{output}/sources.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
not_cleared = [source["name"] for source in sources if not source["cleared"]]
print(f"{len(sources)} sources, not cleared: {', '.join(not_cleared) or 'none'}")
for source in sources:
    print(f"  {source['name']:<20} {'cleared' if source['cleared'] else 'NOT CLEARED':<12} stations {source['stations']:>6,} | trips {source['trips']}")
