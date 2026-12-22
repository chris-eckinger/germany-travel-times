"""Writes the finished files of one country that stands alone, and the figures for its notes.

  python3 -I countries/finland-baltics/pack.py <country> <data/country folder>

Goes to country-data/<country> if every trip comes from a cleared source, otherwise to <data/country folder>/package-complete:
  built/   stations.bin, change-times.bin, service-day-<kind>.bin, trip-facts-<kind>.tsv.gz   from prep/, times by the German clock
  built/trip-sources.bin   one number per trip and kind of day, in trip order: which entry of sources.json it comes from (several sources only)
  tiles/   coarse-NNN.bin, split-NNN.bin, footpaths.bin, tiles.json   as walking/link_walking.py writes them for a neighbour
  tiles/water-tiles.json   the tiles left out as open water
  border-strip.bin, land.geojson (shore thinned to about 5 m), timetable.zip (merge_sources.py), report.json (the figures)
"""
import glob
import json
import os
import shutil
import sys

import h3
import numpy as np
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "..", "prep"), os.path.join(HERE, "..", "..", "walking")]
import duckdb
from container import read_container, write_container
from country_outlines import mark_countries
from read_tables import read_footpaths, read_tiles_part

KINDS = ["weekday", "friday", "saturday", "sunday"]
TILES_PER_PART = 400_000
country, data = sys.argv[1:3]
work = f"{data}/work"
db = duckdb.connect(f"{work}/feed.duckdb", read_only=True)
sources = json.load(open(f"{HERE}/sources.json", encoding="utf-8"))[country]["sources"]
used = {row[0] for row in db.execute("SELECT DISTINCT source FROM trip_source").fetchall()}
cleared = all(source["cleared"] for source in sources if source["key"] in used)
package = os.path.join(HERE, "..", "..", "country-data", country) if cleared else f"{data}/package-complete"
shutil.rmtree(package, ignore_errors=True)
output, built = f"{package}/tiles", f"{package}/built"
os.makedirs(output)
os.makedirs(built)
for name in ["stations.bin", "change-times.bin"] + [f"service-day-{kind}.bin" for kind in KINDS] + [f"trip-facts-{kind}.tsv.gz" for kind in KINDS]:
    shutil.copy(f"{data}/built/{name}", built)
shutil.copy(f"{work}/tiles_on_land/water-tiles.json", output)
for name in ("border-strip.bin", "timetable.zip"):
    shutil.copy(f"{work}/{name}", package)

# tiles with their walks
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{work}/walk/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
counts, population = json.load(open(f"{work}/tiles_on_land/counts.json")), np.fromfile(f"{work}/tiles_on_land/population.bin", dtype="<u4")
assert len(population) == len(own["h3"]) == counts["coarse"] + counts["fine"]
assert np.array_equal(own["h3"], np.fromfile(f"{work}/tiles_on_land/tiles.bin", dtype=[("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])["h3"])
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries, cells, file = slice(offsets[low], offsets[high]), own["h3"][low:high], f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{work}/walk/station_footpaths.bin")
stations = read_container(f"{data}/built/stations.raw.bin")[1]
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(stations["latitude_e7"]))
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
feature = json.load(open(f"{work}/land.geojson"))
# island by island: all at once takes Finland's 87,000 islands more than ten minutes
parts = shapely.simplify(shapely.get_parts(shapely.from_geojson(json.dumps(feature["geometry"]))), 5e-5)
parts = shapely.make_valid(shapely.transform(parts, lambda points: points.round(5)), method="structure", keep_collapsed=False)
pieces = shapely.get_parts(parts)
land = shapely.multipolygons(pieces[(shapely.get_type_id(pieces) == 3) & ~shapely.is_empty(pieces)])
print("shore: valid shapes", int(shapely.is_valid(shapely.get_parts(land)).sum()), "of", shapely.get_num_geometries(land), flush=True)
json.dump(dict(feature, geometry=json.loads(shapely.to_geojson(land))), open(f"{package}/land.geojson", "w"), separators=(",", ":"))

# which file each trip comes from
keys = [source["key"] for source in sources]
source_of, streams, trips = dict(db.execute("SELECT trip_id, source FROM trip_source").fetchall()), {}, {}
for kind in KINDS:
    ids = [line.rsplit(",", 3)[0] for line in open(f"{data}/built/trip-ids-{kind}.txt", encoding="utf-8").read().splitlines()[1:]]
    streams[kind] = np.array([keys.index(source_of[trip]) for trip in ids], dtype="<u1")
    trips[kind] = {"all": len(ids), **{key: int((streams[kind] == number).sum()) for number, key in enumerate(keys) if len(keys) > 1}}
if len(keys) > 1:
    write_container(f"{built}/trip-sources.bin", "trip-sources", {**streams, "keys_utf8": np.frombuffer("\n".join(keys).encode(), dtype="<u1")}, True)
vehicles = {}
for kind, vehicle, number in db.execute("SELECT kind, route_type, count(DISTINCT trip_id) FROM service_day_hops GROUP BY ALL").fetchall():
    vehicles.setdefault({0: "tram", 1: "metro", 2: "rail", 3: "bus", 4: "ferry"}.get(vehicle, str(vehicle)), {})[kind] = number

# Empty tiles: no residents and no station within an hour's walk (every list names the nearest stations, however far they are).
coarse = slice(0, counts["coarse"])
nearest = np.full(len(population), 65535)
np.minimum.at(nearest, np.repeat(np.arange(len(population)), np.diff(offsets)), own["access_seconds"])
has_stop = nearest <= 3600
split = {h3.cell_to_parent(h3.int_to_str(int(cell)), 8) for cell in own["h3"][counts["coarse"]::7]}
# The map shows fine tiles and the coarse ones that are not split.
shown = np.r_[np.array([h3.int_to_str(int(cell)) not in split for cell in own["h3"][coarse]]), np.ones(counts["fine"], dtype=bool)]
nobody = population == 0
parents = {}
for level in (7, 6):
    groups = {}
    for number in np.flatnonzero(shown[coarse] & nobody[coarse]).tolist():
        groups.setdefault(h3.cell_to_parent(h3.int_to_str(int(own["h3"][number])), level), []).append(number)
    full = [members for members in groups.values() if len(members) == 7 ** (8 - level)]
    without_stop = [members for members in full if not has_stop[members].any()]
    parents[f"resolution_{level}"] = {"larger_tiles_without_residents": len(full), "tiles_saved": len(full) * (7 ** (8 - level) - 1),
                                      "of_these_without_station_within_an_hour": len(without_stop), "tiles_saved_there": len(without_stop) * (7 ** (8 - level) - 1)}
inside = mark_countries(f"{country}={work}/land.geojson", stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7) == country
report = {"trips": trips, "trips_by_vehicle": vehicles, "stations": len(inside), "stations_outside_the_country_or_on_water": int((~inside).sum()), "train_stations": int(stations["train_station"].sum()),
          "tiles_shown": int(shown.sum()), "tiles_shown_coarse": int(shown[coarse].sum()), "tiles_shown_fine": counts["fine"], "residents": int(population[coarse].sum()),
          "tiles_without_residents": int((shown & nobody).sum()), "tiles_without_station_within_an_hour": int((shown & ~has_stop).sum()),
          "tiles_with_neither": int((shown & nobody & ~has_stop).sum()), "residents_without_station_within_an_hour": int(population[shown & ~has_stop].sum()), "larger_tiles_on_empty_land": parents}
report["bytes"] = {os.path.relpath(path, package): os.path.getsize(path) for path in sorted(glob.glob(f"{package}/**", recursive=True)) if os.path.isfile(path)}
report["bytes"]["all"] = sum(report["bytes"].values())
json.dump(report, open(f"{package}/report.json", "w"), indent=1)
print(json.dumps(report, indent=1))
