"""Cuts an additional set out of a country that is already on the site, to test the page without data under a special licence.

  python3 -I checks/additional_set_standin.py <published site> <output folder> [<country> [<south> <west> <north> <east>]]

The set gets every bus, tram, metro and ferry trip that stays inside the box (default: Amsterdam and Utrecht), and a copy of every
train that does: trains stand in both, as in the Paris region. Stops that only the set serves leave the country's files. Written:
  <output>/whole         the site with the country as it is, joined with Germany alone
  <output>/with-set      the same site with the country cut and the set beside it, packaged by package_countries.py (package_set)
  <output>/real-walks    as with-set, but its countries.js has the real walks between the stops of the two, for checks/additional_set.mjs
Nothing of this is published.
"""
import json
import os
import shutil
import sys

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [REPOSITORY, os.path.join(REPOSITORY, "prep")]

import numpy as np

from container import content_hash, read_container, write_container
from package_countries import KINDS, package_set, version_of

published, output = (os.path.abspath(path) for path in sys.argv[1:3])
country = sys.argv[3] if len(sys.argv) > 3 else "netherlands"
south, west, north, east = map(float, sys.argv[4:8]) if len(sys.argv) > 7 else (51.98, 4.70, 52.46, 5.30)
KEY, TRAIN = "stand-in", 2
index = json.load(open(f"{published}/countries.json", encoding="utf-8"))
entry = index["countries"][country]
link = next(link for link in index["links"] if link["countries"] == ["germany", country])
read = lambda described: read_container(f"{published}/{described['file']}")
total = lambda lengths: np.concatenate([[0], np.cumsum(lengths, dtype=np.int64)])

for name in ("whole", "with-set"):
    folder = f"{output}/{name}"
    shutil.rmtree(folder, ignore_errors=True)
    shutil.copytree(f"{REPOSITORY}/web", folder)
    os.makedirs(f"{folder}/data/countries")
    shutil.copyfile(f"{published}/manifest.json", f"{folder}/manifest.json")
    os.symlink(f"{published}/vendor", f"{folder}/vendor")
    for file in os.listdir(f"{published}/data"):
        if file != "countries":
            os.symlink(f"{published}/data/{file}", f"{folder}/data/{file}")
    for file in os.listdir(f"{published}/data/countries"):
        os.symlink(f"{published}/data/countries/{file}", f"{folder}/data/countries/{file}")
json.dump({"format": 1, "countries": {country: entry}, "links": [link], "groups": []}, open(f"{output}/whole/countries.json", "w"))
site, work = f"{output}/with-set", f"{output}/set"
shutil.rmtree(work, ignore_errors=True)
os.makedirs(work)


def publish(path, name):
    file = f"data/countries/{name}.{content_hash(path)}.bin"
    shutil.copyfile(path, f"{site}/{file}")
    return {"file": file, "bytes": os.path.getsize(path)}


def rewrite(header, streams, name, **changes):
    """A file of the country with other streams, put into the site."""
    write_container(f"{work}/new.tmp", header["content"], streams, True, **{field: header[field] for field in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")} | changes)
    return publish(f"{work}/new.tmp", name)


# --- which trips and stops go into the set
station_header, stations = read(entry["stations"]["file"])
count = station_header["station_count"]
inside = (stations["latitude_e7"] >= south * 1e7) & (stations["latitude_e7"] <= north * 1e7) & (stations["longitude_e7"] >= west * 1e7) & (stations["longitude_e7"] <= east * 1e7)
in_set, in_country, days = np.zeros(count, bool), np.zeros(count, bool), {}
for kind in KINDS:
    header, day = read(entry["days"][kind]["file"])
    hops = day["trip_hops"].astype(np.int64)
    trip_of_hop = np.repeat(np.arange(len(hops)), hops)
    stays = inside[day["trip_first_station"]] & (np.bincount(trip_of_hop, ~inside[day["hop_arrival_station"]], len(hops)) == 0)
    stays[trip_of_hop[day["mismatch_hop"]]] = False
    goes, remains = stays, ~stays | (day["trip_mode"] == TRAIN)
    for chosen, marks in ((goes, in_set), (remains, in_country)):
        marks[day["trip_first_station"][chosen]] = True
        marks[day["hop_arrival_station"][chosen[trip_of_hop]]] = True
    days[kind] = header, day, trip_of_hop, goes, remains
# Stops the link with Germany names stay in the country too, served there or not.
for described, names in [(link["stations"], ["same_second"]), (link["tiles"], ["access_stations"]), (link["footpaths"], ["source", "target"]), *((file, ["access_stations"]) for file in link.get("ticket", {}).values()), *((link["days"][kind], ["trip_first_station", "hop_arrival_station", "mismatch_station"]) for kind in KINDS)]:
    for values in map(read(described)[1].get, names):
        in_country[values if names == ["same_second"] else -values[values < 0] - 1] = True
kept = in_country | ~in_set
number_kept, number_set = np.where(kept, np.cumsum(kept) - 1, -1), np.where(in_set, np.cumsum(in_set) - 1, -1)


def stations_of(chosen):
    lengths = np.diff(stations["name_offsets"].astype(np.int64))
    own = {name: stations[name][chosen] for name in ("latitude_e7", "longitude_e7", "train_station", "served_days")}
    return {**own, "name_offsets": total(lengths[chosen]).astype("<u4"), "names_utf8": stations["names_utf8"][np.repeat(chosen, lengths)], "change_row": stations["change_row"][chosen], "change_rows": stations["change_rows"]}


def day_of(day, trip_of_hop, chosen, number):
    chosen_hops = chosen[trip_of_hop]
    hop_number = np.cumsum(chosen_hops) - 1
    own = {}
    for name, values in day.items():
        if name.startswith("trip_"):
            own[name] = values[chosen]
        elif name.startswith("hop_"):
            own[name] = values[chosen_hops]
    for at, value in (("mismatch_hop", "mismatch_station"), ("long_ride_hop", "long_ride_seconds"), ("long_dwell_hop", "long_dwell_seconds")):
        wanted = chosen_hops[day[at]]
        own[at], own[value] = hop_number[day[at][wanted]].astype("<i4"), day[value][wanted]
    for name in ("trip_first_station", "hop_arrival_station", "mismatch_station"):
        own[name] = number[own[name]].astype("<i4")
        assert (own[name] >= 0).all()
    return own


changed = {**entry, "stations": {"count": int(kept.sum()), "file": rewrite(station_header, stations_of(kept), f"{country}-stations", station_count=int(kept.sum()))}, "days": {}, "tiles": dict(entry["tiles"])}
write_container(f"{work}/stations.bin", "stations", stations_of(in_set), True, station_count=int(in_set.sum()))
trip_numbers = {}
for kind, (header, day, trip_of_hop, goes, remains) in days.items():
    own = day_of(day, trip_of_hop, remains, number_kept)
    trips, hops = len(own["trip_hops"]), len(own["hop_ride"])
    changed["days"][kind] = {**entry["days"][kind], "trips": trips, "hops": hops, "file": rewrite(header, own, f"{country}-{kind}", station_count=int(kept.sum()), trip_count=trips, hop_count=hops)}
    trip_numbers[kind] = np.where(remains, np.cumsum(remains) - 1, -1)
    own = day_of(day, trip_of_hop, goes, number_set)
    own["trip_source"] = (own["trip_mode"] == TRAIN).astype("<u1")                 # two sources, as Paris and Lyon will be
    write_container(f"{work}/service-day-{kind}.bin", "service-day", own, True, service_date=header["service_date"], station_count=int(in_set.sum()), trip_count=len(own["trip_hops"]), hop_count=len(own["hop_ride"]))

# --- walks between stops: inside the country, inside the set, and between the two (which only the check gets)
header, walks = read(entry["footpaths"]["file"])
source, target, seconds = np.repeat(np.arange(count), np.diff(walks["footpath_offsets"].astype(np.int64))), walks["footpath_targets"], walks["footpath_seconds"]


def footpaths_of(chosen, number):
    wanted = chosen[source] & chosen[target]
    return {"footpath_offsets": total(np.bincount(number[source[wanted]], minlength=chosen.sum())).astype("<u4"), "footpath_targets": number[target[wanted]].astype("<i4"), "footpath_seconds": seconds[wanted]}


changed["footpaths"] = {"file": rewrite(header, footpaths_of(kept, number_kept), f"{country}-footpaths", station_count=int(kept.sum()))}
write_container(f"{work}/footpaths.bin", "footpaths", footpaths_of(in_set, number_set), True, station_count=int(in_set.sum()))
between, both = in_set[source] & kept[target], np.flatnonzero(in_set & kept)
cross = ([[int(number_set[one]), int(number_kept[other]), int(walk)] for one, other, walk in zip(source[between], target[between], seconds[between])]
         + [[int(number_set[one]), int(number_kept[one]), 0] for one in both])

# Germany's own file and the link hold walks of their own at stops of the country; the copies of these stops in the set need them as well.
# Here a stop is its number on the page: Germany's first, then the country's, then the set's.
manifest, same = json.load(open(f"{published}/manifest.json", encoding="utf-8")), read(link["stations"])[1]
home, own_number = manifest["stations"]["count"], {}
for german, foreign in zip(same["same_first"].tolist(), same["same_second"].tolist()):
    own_number.setdefault(german, []).append(foreign)
walks, linked = read(manifest["footpaths"]["file"])[1], read(link["footpaths"])[1]
codes = [np.concatenate(pair).tolist() for pair in ((np.repeat(np.arange(home), np.diff(walks["footpath_offsets"].astype(np.int64))), linked["source"]), (walks["footpath_targets"], linked["target"]), (walks["footpath_seconds"], linked["seconds"]))]
further = 0
for one, other, walk in zip(*codes):
    first, second = ([-code - 1] if code < 0 else own_number.get(code, []) for code in (one, other))
    copies = [int(number_set[stop]) for stop in first if in_set[stop]]
    if copies:
        ends = [other - home if other >= 0 else int(number_kept[-other - 1])] + [int(kept.sum() + number_set[stop]) for stop in second if in_set[stop]]
        cross += [[copy, end, walk] for copy in copies for end in ends]
        further += len(copies) * len(ends)
print(f"{len(cross):,} real walks between the two, {further:,} of them from the files of Germany and the link")

# --- walks from the tiles
hashes = {}
for size in ("coarse", "split"):
    group, first, rows, files = entry["tiles"][size], 0, [], []
    for number, part in enumerate(group["parts"]):
        header, tiles = read(part["file"])
        tile = np.repeat(np.arange(part["tiles"]), np.diff(tiles["access_offsets"].astype(np.int64)))
        stays, goes = kept[tiles["access_stations"]], in_set[tiles["access_stations"]]
        rows.append((first + tile[goes], number_set[tiles["access_stations"][goes]], tiles["access_seconds"][goes]))
        own = {**tiles, "access_offsets": total(np.bincount(tile[stays], minlength=part["tiles"])).astype("<u4"), "access_stations": number_kept[tiles["access_stations"][stays]].astype("<i4"), "access_seconds": tiles["access_seconds"][stays]}
        files.append({"tiles": part["tiles"], "access_entries": int(stays.sum()), "file": rewrite(header, own, f"{country}-{size}-{number:03d}")})
        first += part["tiles"]
    changed["tiles"][size] = {"tiles": group["tiles"], "access_entries": sum(part["access_entries"] for part in files), "parts": files}
    hashes[size] = [part["file"]["file"].split(".")[-2] for part in files]
    tile, stop, walk = (np.concatenate(column) for column in zip(*rows))
    listed, lengths = np.unique(tile, return_counts=True)
    write_container(f"{work}/walks-{size}.bin", "set-walks", {"tiles": listed.astype("<u4"), "access_offsets": total(lengths).astype("<u4"), "access_stations": stop.astype("<i4"), "access_seconds": walk}, True)

# --- the link with Germany names stops and trips of the country by number
stop_code = lambda codes: np.where(codes >= 0, codes, -number_kept[np.maximum(-codes - 1, 0)] - 1).astype("<i4")
relinked = {**link, "days": {}}
for field, names in (("stations", ["same_second"]), ("tiles", ["access_stations"]), ("footpaths", ["source", "target"])):
    header, streams = read(link[field])
    for name in names:
        streams[name] = number_kept[streams[name]].astype("<i4") if name == "same_second" else stop_code(streams[name])
    relinked[field] = rewrite(header, streams, f"germany-{country}-{field}")
if "ticket" in link:
    relinked["ticket"] = {}
    for size, described in link["ticket"].items():
        header, streams = read(described)
        streams["access_stations"] = stop_code(streams["access_stations"])
        relinked["ticket"][size] = rewrite(header, streams, f"germany-{country}-ticket-{size}")
for kind in KINDS:
    header, streams = read(link["days"][kind])
    streams["replaced_second"] = trip_numbers[kind][streams["replaced_second"]].astype("<i4")
    assert (streams["replaced_second"] >= 0).all()
    for name in ("trip_first_station", "hop_arrival_station", "mismatch_station"):
        streams[name] = stop_code(streams[name])
    relinked["days"][kind] = {**rewrite(header, streams, f"germany-{country}-{kind}"), "trips": link["days"][kind]["trips"]}
relinked["version"] = version_of(relinked)
changed["version"] = version_of({name: changed[name] for name in ("stations", "footpaths", "days", "tiles")})

licence = {"licence": "Test Licence", "licence_url": "https://example.org/licence"}
source_of = lambda name: {"publisher": f"Publisher of {name}", "database": name, "url": f"https://example.org/{name}", **licence, "updated": "2026-12-21", "notice": f"Contains information from {name}, made available under the terms of the Test Licence"}
json.dump({"key": KEY, "country": country, "name": "Amsterdam and Utrecht (stand-in)", "sources": [source_of("local-transport"), source_of("trains")], "notes": ["This is a stand-in for tests."], "built_for": hashes,
           "walks_source": {"publisher": "OpenStreetMap contributors", "url": "https://www.openstreetmap.org/copyright", "licence": "ODbL 1.0", "licence_url": "https://opendatacommons.org/licenses/odbl/1-0/"}}, open(f"{work}/set.json", "w"))
described = package_set(work, KEY, country, {size: entry["tiles"][size]["tiles"] for size in ("coarse", "split")}, hashes, None, publish)
json.dump({"format": 1, "countries": {country: changed}, "links": [relinked], "groups": [], "sets": [described]}, open(f"{site}/countries.json", "w"))
shutil.rmtree(f"{output}/real-walks", ignore_errors=True)
shutil.copytree(site, f"{output}/real-walks", symlinks=True)
program, line = open(f"{site}/countries.js", encoding="utf-8").read(), "const walks = walksBetween(own, other === set ? own : await positionsOf(other));"
assert program.count(line) == 1
with open(f"{output}/real-walks/countries.js", "w", encoding="utf-8") as handle:
    handle.write(program.replace(line, f"const walks = {json.dumps(cross)};"))
print(f"{in_set.sum():,} stops in the set, {kept.sum():,} of {count:,} left in the country, {len(both):,} in both")
for kind, (_, day, _, goes, remains) in days.items():
    print(f"{kind}: {goes.sum():,} trips in the set, {remains.sum():,} of {len(goes):,} left in the country, {(goes & remains).sum():,} in both")
