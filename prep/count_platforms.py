"""Count the platforms of railway stations from OpenStreetMap, for a country whose timetable names none (Italy).

  python3 -I prep/count_platforms.py read <openstreetmap.osm.pbf> <platforms.json>
  python3 -I prep/count_platforms.py add <platforms.json> <database_file> <country>

read collects what is numbered: platforms (railway=platform, public_transport=platform with train=yes) and the places where trains
stop (railway=stop, public_transport=stop_position with train=yes). add counts, for each station with trains, the different numbers within 350 m that are nearest to this station, and writes those
with 8 or more to "platform_counts" of the country in countries.json, by name, for set_change_times.py. The same name twice: the smaller number.
"""
import collections
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from change_scheme import LARGE

NEAR_METRES = 350


def read(source, target):
    import osmium
    found, waiting = [], {}
    keys = osmium.filter.KeyFilter("railway", "public_transport")
    for item in osmium.FileProcessor(source, osmium.osm.NODE | osmium.osm.WAY).with_filter(keys):
        tags = item.tags
        rail, public = tags.get("railway"), tags.get("public_transport")
        if not (rail in ("platform", "stop", "platform_edge") or public in ("platform", "stop_position") and tags.get("train") == "yes"):
            continue
        if tags.get("subway") == "yes" or tags.get("tram") == "yes" or tags.get("light_rail") == "yes" and tags.get("train") != "yes":
            continue
        number = tags.get("local_ref") or tags.get("ref") or tags.get("railway:track_ref") or ""
        numbers = [part.strip() for part in re.split("[;,/-]", number) if re.fullmatch(r"\s*[0-9]{1,2}\s*[A-Za-z]{0,3}\s*", part)]
        if not numbers:
            continue
        if item.is_node():
            found.append((item.location.lat, item.location.lon, numbers))
        elif len(item.nodes):
            waiting.setdefault(item.nodes[len(item.nodes) // 2].ref, []).append(numbers)
    for node in osmium.FileProcessor(source, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(waiting)):
        found += [(node.location.lat, node.location.lon, numbers) for numbers in waiting[node.id]]
    json.dump(found, open(target, "w"))
    print(f"{len(found):,} numbered platforms and stopping places")


def add(source, database, country):
    import duckdb
    connection = duckdb.connect(database, read_only=True)
    stations = connection.execute("""SELECT DISTINCT i.station_id, p.stop_lat::DOUBLE, p.stop_lon::DOUBLE FROM stop_times s JOIN trips t USING(trip_id) JOIN routes r USING(route_id)
        JOIN stop_station i ON i.stop_id = s.stop_id JOIN stops p ON p.stop_id = i.station_id WHERE r.route_type::INTEGER = 2""").fetchall()
    grid, numbers = collections.defaultdict(list), collections.defaultdict(set)
    for station, latitude, longitude in stations:
        grid[int(latitude / 0.005), int(longitude / 0.005)].append((station, latitude, longitude))
    for latitude, longitude, given in json.load(open(source)):
        nearest = None
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                for station, y, x in grid[int(latitude / 0.005) + dy, int(longitude / 0.005) + dx]:
                    metres = math.hypot((latitude - y) * 111195, (longitude - x) * 111195 * math.cos(math.radians(latitude)))
                    if metres <= NEAR_METRES and (nearest is None or metres < nearest[0]):
                        nearest = metres, station
        if nearest:
            numbers[nearest[1]] |= {re.match("[0-9]+", one).group() for one in given}
    names, counts = dict(connection.execute("SELECT station_id, stop_name FROM stations").fetchall()), {}
    for station, given in numbers.items():
        if len(given) >= LARGE[0]:
            counts[names[station]] = min(counts.get(names[station], 99), len(given))
    settings = json.load(open("countries.json", encoding="utf-8"))
    settings["neighbours"][country]["platform_counts"] = dict(sorted({**settings["neighbours"][country].get("platform_counts", {}), **counts}.items()))
    with open("countries.json", "w", encoding="utf-8") as target:
        target.write(json.dumps(settings, indent=1, ensure_ascii=False) + "\n")
    print(f"platforms counted for {len(numbers):,} of {len({row[0] for row in stations}):,} stations with trains; {len(counts)} have {LARGE[0]} or more")


if __name__ == "__main__":
    {"read": read, "add": add}[sys.argv[1]](*sys.argv[2:])
