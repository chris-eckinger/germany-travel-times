"""Count the platforms of railway stations from OpenStreetMap, for a country whose timetable names none (Italy).

  python3 -I prep/count_platforms.py read <openstreetmap.osm.pbf> <platforms.json>
  python3 -I prep/count_platforms.py add <platforms.json> <database_file>

read collects what is numbered: platforms (railway=platform, public_transport=platform with train=yes) and the places where trains
stop (railway=stop, public_transport=stop_position with train=yes). add counts, for each station with trains, the different numbers
within 350 m that are nearest to this station, and writes the table station_platforms (station_id, platforms). The timetable itself is not changed.
"""
import collections
import json
import math
import re
import sys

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


def add(source, database):
    import duckdb
    connection = duckdb.connect(database)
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
    connection.execute("CREATE OR REPLACE TABLE station_platforms (station_id VARCHAR, platforms INTEGER)")
    rows = [(station, len(given)) for station, given in numbers.items()]
    connection.execute("INSERT INTO station_platforms SELECT unnest(?), unnest(?)", [list(column) for column in zip(*rows)])
    print(f"platforms counted for {len(rows):,} of {len({row[0] for row in stations}):,} stations with trains")


if __name__ == "__main__":
    {"read": read, "add": add}[sys.argv[1]](*sys.argv[2:4])
