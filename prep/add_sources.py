"""Last step for a country merged from several timetable files: note at each trip which file it comes from.

Usage: python3 -I prep/add_sources.py <sources.json> <database_file> <built_folder> <output_folder>

<built_folder> holds the results of build_stations.py and build_service_day.py. Writes into <output_folder>:
  stations.bin              unchanged
  service-day-<kind>.bin    with one more stream: trip_source (u1), the number of the trip's source in sources.json.
                            The Deutschlandticket covers nothing in such a country: trip_deutschlandticket is 0 throughout.
  trip-facts-<kind>.bin     for joining countries and for checks, not for the page: trip_line (u4) and, one per line,
                            lines_utf8 ("source<tab>line<tab>operator<tab>route type"); trip_numbers_utf8, one per trip (train numbers, else empty)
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
os.makedirs(output, exist_ok=True)
listed = json.load(open(sources_file, encoding="utf-8"))
connection = duckdb.connect(database_file, read_only=True)
facts = {row[0]: row[1:] for row in connection.execute(
    "SELECT f.trip_id, f.source, f.line, f.operator, r.route_type, f.number FROM trip_facts f JOIN trips USING(trip_id) JOIN routes r USING(route_id)").fetchall()}
used = {row[0] for row in facts.values()}
sources = [source for source in listed["sources"] if source["name"] in used]
number_of = {source["name"]: number for number, source in enumerate(sources)}
shutil.copyfile(f"{built}/stations.bin", f"{output}/stations.bin")
clean = lambda text: " ".join((text or "").split())
for source in sources:
    source["trips"], source["stations"] = {}, 0
stations_of = [set() for _ in sources]
for kind in KINDS:
    header, streams = read_container(f"{built}/service-day-{kind}.raw.bin")
    with open(f"{built}/trip-ids-{kind}.txt", encoding="utf-8") as handle:
        trips = [line.rsplit(",", 3)[0] for line in handle.read().split("\n")[1:-1]]
    assert len(trips) == header["trip_count"]
    trip_source = np.array([number_of[facts[trip][0]] for trip in trips], dtype="<u1")
    streams = dict(streams, trip_deutschlandticket=np.zeros(len(trips), dtype="<u1"), trip_source=trip_source)
    counts = {name: header[name] for name in ("service_date", "fill_date", "station_count", "trip_count", "hop_count")}
    size = write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **counts)
    lines = {}
    trip_line = np.array([lines.setdefault("\t".join((facts[trip][0], clean(facts[trip][1]), clean(facts[trip][2]), str(facts[trip][3]))), len(lines)) for trip in trips], dtype="<u4")
    numbers = [clean(facts[trip][4]) if facts[trip][3] == "2" else "" for trip in trips]
    text = lambda values: np.frombuffer("\n".join(values).encode(), dtype="<u1")
    facts_size = write_container(f"{output}/trip-facts-{kind}.bin", "trip-facts", {"trip_line": trip_line, "lines_utf8": text(list(lines)), "trip_numbers_utf8": text(numbers)}, True, **counts)
    source_of_hop = np.repeat(trip_source, streams["trip_hops"])
    for number, source in enumerate(sources):
        source["trips"][kind] = int((trip_source == number).sum())
        stations_of[number] |= set(streams["hop_arrival_station"][source_of_hop == number].tolist()) | set(streams["trip_first_station"][trip_source == number].tolist())
    print(f"{kind}: {len(trips):,} trips | service-day {size:,} bytes | trip-facts {facts_size:,} bytes")
for number, source in enumerate(sources):
    source["stations"] = len(stations_of[number])
json.dump({**listed, "sources": sources}, open(f"{output}/sources.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
not_cleared = [source["name"] for source in sources if not source["cleared"]]
print(f"{len(sources)} sources, not cleared: {', '.join(not_cleared) or 'none'}")
for source in sources:
    print(f"  {source['name']:<20} {'cleared' if source['cleared'] else 'NOT CLEARED':<12} stations {source['stations']:>6,} | trips {source['trips']}")
