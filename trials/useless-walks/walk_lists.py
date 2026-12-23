"""The walk lists of a finished site for useless_walks, and back into the site without the useless ones.

  python3 -I trials/useless-walks/walk_lists.py gather <site folder> <work folder>     after export_network.mjs; writes tiles.bin
  python3 -I trials/useless-walks/walk_lists.py rewrite <site folder> <work folder>    after useless_walks wrote keep.bin

Every tile file of the site is gathered: large and small tiles of all countries, what the links add, and the walks to additional sets. The lists of the
D-Ticket abroad stay as they are. Each entry has the source it comes from, see useless_walks.cpp. rewrite puts new files with new names beside the old ones,
points manifest.json and countries.json to them, with new versions, and takes the old files away.
"""
import hashlib
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

mode, site, work = sys.argv[1:4]
manifest, index = json.load(open(f"{site}/manifest.json")), json.load(open(f"{site}/countries.json"))
network = json.load(open(f"{work}/network.json"))
version_of = lambda described: hashlib.sha256(json.dumps(described, sort_keys=True).encode()).hexdigest()[:8]        # as in package_countries.py

# The tile files: (number of the country, 0 = Germany; its first station; description in the JSON).
groups = [(0, 0, "coarse", manifest["tiles"]), (0, 0, "split", manifest["finer_tiles"]["groups"]["split"])]
number_of = {"germany": 0}
for number, part in enumerate(network["parts"], 1):
    number_of[part["key"]] = number
    groups += [(number, part["offset"], size, index["countries"][part["key"]]["tiles"][size]) for size in ("coarse", "split")]
links = [next(link for link in index["links"] if link["countries"] == described["pair"]) for described in network["links"]]
sets = [next(one for one in index.get("sets", []) if one["key"] == described["key"]) for described in network["sets"]]
SET_SOURCES = 200                                     # sources: 0 own, 1 and up the links, 200 and up the sets
assert len(links) < SET_SOURCES - 1 and len(sets) < 55


def entry_streams(streams):
    """The names of the streams with one value per walk."""
    return [name for name, values in streams.items() if name in ("access_stations", "access_seconds", "access_kinds")]


def shortened(path, keep):
    """Writes the file without the walks that go, under a new name; returns its description."""
    header, streams = read_container(f"{site}/{path}")
    offsets = streams["access_offsets"].astype(np.int64)
    assert offsets[-1] == len(keep)
    streams = {name: values[keep] if name in entry_streams(streams) else values for name, values in streams.items()}
    streams["access_offsets"] = np.concatenate([[0], np.cumsum(keep)])[offsets].astype(streams["access_offsets"].dtype)
    temporary = f"{site}/data/thinning.bin"
    size = write_container(temporary, header["content"], streams, True, header["service_date"], header["fill_date"], header["train_date"], header["station_count"], header["trip_count"], header["hop_count"])
    name = f"{path.rsplit('.', 2)[0]}.{hashlib.sha256(open(temporary, 'rb').read()).hexdigest()[:10]}.bin"
    os.replace(temporary, f"{site}/{name}")
    if name != path:
        old_files.append(path)
    return {"file": name, "bytes": size}, int(keep.sum())


if mode == "gather":
    canonical = read_container(f"{work}/canonical.bin")[1]["canonical"].astype(np.int64)
    ids, homes, latitudes, longitudes, tiles, stations, seconds, sources, origins, first_of = [], [], [], [], [], [], [], [], [], {}
    tile_total = entry_total = 0

    def add(tile_of_entry, station, walk, source):
        global entry_total
        tiles.append(tile_of_entry), stations.append(station), seconds.append(walk), sources.append(np.full(len(walk), source, np.uint8))
        entry_total += len(walk)

    for number, offset, size, described in groups:
        first_of[number, size] = tile_total
        for part in described["parts"]:
            streams = read_container(f"{site}/{part['file']['file']}")[1]
            count = len(streams["h3_high"])
            ids.append(streams["h3_high"].astype(np.uint64) << np.uint64(32) | streams["h3_low"])
            latitudes.append(streams["latitude_e7"]), longitudes.append(streams["longitude_e7"]), homes.append(np.full(count, number, np.uint8))
            own = streams["access_stations"].astype(np.int64)
            add(np.repeat(np.arange(tile_total, tile_total + count), np.diff(streams["access_offsets"].astype(np.int64))), canonical[own + offset], streams["access_seconds"], 0)
            tile_total += count
    ids, homes = np.concatenate(ids), np.concatenate(homes)
    order = np.argsort(ids)
    for number, (link, described) in enumerate(zip(links, network["links"]), 1):
        streams = read_container(f"{site}/{link['tiles']['file']}")[1]
        wanted = streams["h3_high"].astype(np.uint64) << np.uint64(32) | streams["h3_low"]
        at = order[np.minimum(np.searchsorted(ids, wanted, sorter=order), tile_total - 1)]
        at[ids[at] != wanted] = -1                    # a tile the site does not have: its walks stay
        codes = streams["access_stations"].astype(np.int64)
        add(np.repeat(at, np.diff(streams["access_offsets"].astype(np.int64))), canonical[np.where(codes >= 0, described["firstOffset"] + codes, described["secondOffset"] - codes - 1)], streams["access_seconds"], number)
    for number, (one, described) in enumerate(zip(sets, network["sets"])):
        for size in ("coarse", "split"):
            streams = read_container(f"{site}/{one['walks'][size]['file']}")[1]
            at = first_of[number_of[one["country"]], size] + streams["tiles"].astype(np.int64)
            add(np.repeat(at, np.diff(streams["access_offsets"].astype(np.int64))), canonical[described["offset"] + streams["access_stations"].astype(np.int64)], streams["access_seconds"], SET_SOURCES + number)
    tiles, stations, seconds, sources = (np.concatenate(values) for values in (tiles, stations, seconds, sources))
    # Per tile: by source, within it as in the file (by walking time).
    place = np.lexsort((np.arange(entry_total), sources, tiles))
    place = place[tiles[place] >= 0]
    offsets = np.concatenate([[0], np.cumsum(np.bincount(tiles[place], minlength=tile_total))])
    # Stations of one country that only another country's file makes one: with that country switched off they are two again.
    shared = np.zeros(len(canonical), np.uint8)
    firsts = [0] + [part["offset"] for part in network["parts"]] + [len(canonical)]
    for first, end in zip(firsts, firsts[1:]):
        station, times = np.unique(canonical[first:end], return_counts=True)
        shared[station[times > 1]] = 1
    write_container(f"{work}/tiles.bin", "gathered", {"station_shared": shared, "latitude_e7": np.concatenate(latitudes), "longitude_e7": np.concatenate(longitudes), "home": homes, "access_offsets": offsets.astype("<i4"),
                                                      "access_stations": stations[place].astype("<i4"), "access_seconds": seconds[place].astype("<u2"), "access_source": sources[place]}, False)
    np.save(f"{work}/place.npy", place.astype(np.int32))
    print(f"{tile_total:,} tiles, {entry_total:,} walks, {entry_total - len(place):,} of tiles the site does not have")
elif mode == "rewrite":
    place, old_files, at, before, after = np.load(f"{work}/place.npy"), [], 0, 0, 0
    keep_there = np.fromfile(f"{work}/keep.bin", np.uint8).astype(bool)
    assert len(keep_there) == len(place)
    total = sum(part["access_entries"] for _, _, _, described in groups for part in described["parts"]) + sum(len(read_container(f"{site}/{path}")[1]["access_seconds"]) for path in [link["tiles"]["file"] for link in links] + [one["walks"][size]["file"] for one in sets for size in ("coarse", "split")])
    keep = np.ones(total, bool)
    keep[place] = keep_there

    def next_file(path):
        global at, before, after
        count = len(read_container(f"{site}/{path}")[1]["access_seconds"])
        described, left = shortened(path, keep[at:at + count])
        at, before, after = at + count, before + os.path.getsize(f"{site}/{path}"), after + described["bytes"]
        return described, left

    bytes_of = lambda country, size: sum(part["file"]["bytes"] for part in country["tiles"][size]["parts"])
    old_bytes = {(key, size): bytes_of(country, size) for key, country in index["countries"].items() for size in ("coarse", "split")} | {(one["key"], size): one["walks"][size]["bytes"] for one in sets for size in ("coarse", "split")}
    figures = {}
    for number, _, size, described in groups:
        old = described["access_entries"]
        for part in described["parts"]:
            part["file"], part["access_entries"] = next_file(part["file"]["file"])
        described["access_entries"] = sum(part["access_entries"] for part in described["parts"])
        figures.setdefault(number, [0, 0])
        figures[number][0] += old
        figures[number][1] += described["access_entries"]
    for link in links:
        link["tiles"], _ = next_file(link["tiles"]["file"])
        link["version"] = version_of({name: value for name, value in link.items() if name not in ("countries", "built_for", "version")})
    for one in sets:
        for size in ("coarse", "split"):
            one["walks"][size], _ = next_file(one["walks"][size]["file"])
        one["version"] = version_of({"before": one["version"], "walks": one["walks"]})
    assert at == total
    for key, country in index["countries"].items():
        country["version"] = version_of({name: country[name] for name in ("stations", "footpaths", "days", "tiles")})
        saved = {size: old_bytes[key, size] - bytes_of(country, size) for size in ("coarse", "split")}
        country["download_bytes"] = {"coarse": country["download_bytes"]["coarse"] - saved["coarse"], "fine": country["download_bytes"]["fine"] - saved["coarse"] - saved["split"]}
    for one in sets:
        for size, sizes in (("coarse", ("coarse",)), ("fine", ("coarse", "split"))):
            one["download_bytes"][size] -= sum(old_bytes[one["key"], part] - one["walks"][part]["bytes"] for part in sizes)
    manifest["useless_walks_left_out"] = total - int(keep.sum())
    for name, content in (("manifest", manifest), ("countries", index)):
        with open(f"{site}/{name}.json", "w", encoding="utf-8") as handle:
            json.dump(content, handle, **({"indent": 1} if name == "manifest" else {"ensure_ascii": False, "separators": (",", ":")}))
    for path in old_files:
        os.remove(f"{site}/{path}")
    names = {number: key for key, number in number_of.items()}
    for number, (old, new) in figures.items():
        print(f"{names[number]:22} {old:12,} walks, {new:12,} stay, {100 * (1 - new / old):5.1f}% go")
    print(f"all lists {total:,} walks, {int(keep.sum()):,} stay, {100 * (1 - keep.mean()):.1f}% go; files {before / 1e6:.1f} -> {after / 1e6:.1f} MB")
else:
    sys.exit(__doc__)
