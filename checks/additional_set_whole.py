"""Merges a country and its additional set into one country, to compare with what the page puts together from the two.

  python3 -I checks/additional_set_whole.py <site with the set> <output folder>

Writes <output>/whole (the merged country, no set) and <output>/with-set (a link to the site) for checks/additional_set.mjs. The walks
between the two come from the set's file or, without one, are worked out here from the rule in web/settings.js, without the page's code. Links are left out.
FOR TESTS ON THIS MACHINE ONLY: the licence of a set does not allow <output>/whole to be published.
"""
import json
import os
import re
import shutil
import sys

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(REPOSITORY, "prep")]

import numpy as np

from container import content_hash, read_container, write_container

site, output = map(os.path.abspath, sys.argv[1:3])
index = json.load(open(f"{site}/countries.json", encoding="utf-8"))
described, = index["sets"]
country = described["country"]
entry = index["countries"][country]
assert not any(country in link["countries"] for link in index["links"]), "a country with links is not handled here"
read = lambda file: read_container(f"{site}/{file['file']}")[1]
total = lambda lengths: np.concatenate([[0], np.cumsum(lengths, dtype=np.int64)])

whole = f"{output}/whole"
shutil.rmtree(whole, ignore_errors=True)
os.makedirs(f"{whole}/data/countries")
for name in os.listdir(site):
    if name not in ("data", "countries.json"):
        (shutil.copyfile if os.path.isfile(f"{site}/{name}") else os.symlink)(f"{site}/{name}", f"{whole}/{name}")
for name in os.listdir(f"{site}/data"):
    if name != "countries":
        os.symlink(f"{site}/data/{name}", f"{whole}/data/{name}")
if os.path.lexists(f"{output}/with-set"):
    os.remove(f"{output}/with-set")
os.symlink(site, f"{output}/with-set")


def publish(content, streams, name, **fields):
    path = f"{whole}/data/countries/new.tmp"
    write_container(path, content, streams, True, **fields)
    file = f"data/countries/{name}.{content_hash(path)}.bin"
    os.rename(path, f"{whole}/{file}")
    return {"file": file, "bytes": os.path.getsize(f"{whole}/{file}")}


own, other = read(entry["stations"]["file"]), read(described["stations"]["file"])
first, count = len(own["latitude_e7"]), len(own["latitude_e7"]) + len(other["latitude_e7"])
join = lambda name, one, two: np.concatenate([one[name], two[name]])
rows, positions = np.unique(np.concatenate([own["change_rows"], other["change_rows"]]).reshape(-1, 4), axis=0, return_inverse=True)
positions, own_rows = positions.reshape(-1), len(own["change_rows"]) // 4
stations = {name: join(name, own, other) for name in ("latitude_e7", "longitude_e7", "train_station", "served_days", "names_utf8")}
stations["name_offsets"] = np.concatenate([own["name_offsets"], other["name_offsets"][1:] + own["name_offsets"][-1]]).astype("<u4")
stations["change_row"] = np.concatenate([positions[own["change_row"]], positions[own_rows + other["change_row"].astype(np.int64)]]).astype("<u1")
stations["change_rows"] = rows.reshape(-1).astype("<i4")
merged = {**entry, "stations": {"count": count, "file": publish("stations", stations, "whole-stations", station_count=count)}, "days": {}, "tiles": dict(entry["tiles"])}

for kind, day in entry["days"].items():
    one, two = read(day["file"]), read(described["days"][kind]["file"])
    hops, streams = len(one["hop_ride"]), {}
    for name in one:
        shift = first if name in ("trip_first_station", "hop_arrival_station", "mismatch_station") else hops if name in ("mismatch_hop", "long_ride_hop", "long_dwell_hop") else 0
        streams[name] = np.concatenate([one[name], two[name] + np.array(shift, two[name].dtype)])
    trips, all_hops = len(streams["trip_hops"]), len(streams["hop_ride"])
    merged["days"][kind] = {**day, "trips": trips, "hops": all_hops, "file": publish("service-day", streams, f"whole-{kind}", service_date=day["date"], fill_date=day["fill_date"], station_count=count, trip_count=trips, hop_count=all_hops)}

# Walks between stops: those of each file, and between the two by the rule, on the sphere, a band of latitude at a time
settings = open(f"{site}/settings.js", encoding="utf-8").read()
setting = lambda name: float(re.search(name + r": ([0-9.]+)", settings)[1])
speed, factor, extra = setting("walkingKilometresPerHour") / 3.6, setting("footpathDetourFactor"), setting("footpathExtraSeconds")
reach = (setting("footpathMetres") - extra * speed) / factor
points = lambda stops: np.stack([np.cos(np.radians(stops["latitude_e7"] / 1e7)) * np.cos(np.radians(stops["longitude_e7"] / 1e7)), np.cos(np.radians(stops["latitude_e7"] / 1e7)) * np.sin(np.radians(stops["longitude_e7"] / 1e7)), np.sin(np.radians(stops["latitude_e7"] / 1e7))], 1)
places, order = points(own), np.argsort(own["latitude_e7"])
sorted_latitudes, pairs = own["latitude_e7"][order], []
band = reach / 6371008.8 * 180 / np.pi * 1e7 + 10
between = read(described["between"]["file"]) if "between" in described else None
if between:
    for stop, start, end in zip(range(count - first), between["footpath_offsets"][:-1].tolist(), between["footpath_offsets"][1:].tolist()):
        for target, walk in zip(between["footpath_targets"][start:end].tolist(), between["footpath_seconds"][start:end].tolist()):
            pairs += [(first + stop, target, walk), (target, first + stop, walk)]
for stop, (place, latitude) in enumerate(zip(points(other), other["latitude_e7"].astype(np.int64)) if not between else ()):
    near = order[np.searchsorted(sorted_latitudes, latitude - band):np.searchsorted(sorted_latitudes, latitude + band)]
    metres = 2 * 6371008.8 * np.arcsin(np.linalg.norm(places[near] - place, axis=1) / 2)
    for target, length in zip(near[metres <= reach], metres[metres <= reach]):
        walk = 0 if length < 1 else int(np.ceil(extra + length * factor / speed - 1e-6))
        pairs += [(first + stop, target, walk), (target, first + stop, walk)]
sources, targets, seconds = [], [], []
for file, shift in ((entry["footpaths"]["file"], 0), (described["footpaths"]["file"], first)):
    walks = read(file)
    sources.append(np.repeat(np.arange(len(walks["footpath_offsets"]) - 1), np.diff(walks["footpath_offsets"].astype(np.int64))) + shift)
    targets.append(walks["footpath_targets"] + shift)
    seconds.append(walks["footpath_seconds"])
for column, values in zip((sources, targets, seconds), np.array(pairs).T):
    column.append(values)
sources, targets, seconds = map(np.concatenate, (sources, targets, seconds))
sort = np.lexsort((targets, sources))
merged["footpaths"] = {"file": publish("footpaths", {"footpath_offsets": total(np.bincount(sources, minlength=count)).astype("<u4"), "footpath_targets": targets[sort].astype("<i4"), "footpath_seconds": seconds[sort].astype("<u2")}, "whole-footpaths", station_count=count)}

for size in ("coarse", "split"):
    walks, start, parts = read(described["walks"][size]), 0, []
    tile_of_walk = np.repeat(walks["tiles"].astype(np.int64), np.diff(walks["access_offsets"].astype(np.int64)))
    for part in entry["tiles"][size]["parts"]:
        tiles = read(part["file"])
        here = (tile_of_walk >= start) & (tile_of_walk < start + part["tiles"])
        tile = np.concatenate([np.repeat(np.arange(part["tiles"]), np.diff(tiles["access_offsets"].astype(np.int64))), tile_of_walk[here] - start])
        sort = np.argsort(tile, kind="stable")
        streams = {**tiles, "access_offsets": total(np.bincount(tile, minlength=part["tiles"])).astype("<u4"), "access_stations": np.concatenate([tiles["access_stations"], walks["access_stations"][here] + first])[sort].astype("<i4"), "access_seconds": np.concatenate([tiles["access_seconds"], walks["access_seconds"][here]])[sort]}
        parts.append({"tiles": part["tiles"], "access_entries": len(sort), "file": publish("tiles", streams, f"whole-{size}-{len(parts)}", station_count=count)})
        start += part["tiles"]
    merged["tiles"][size] = {**entry["tiles"][size], "access_entries": sum(part["access_entries"] for part in parts), "parts": parts}

merged["version"] = "whole"
json.dump({"format": 1, "countries": {country: merged}, "links": [], "groups": []}, open(f"{whole}/countries.json", "w", encoding="utf-8"))
print(f"{country} and {described['key']} as one: {count:,} stops, {len(pairs) // 2:,} walks between the two " + ("from the set's file" if between else "by the rule"))
