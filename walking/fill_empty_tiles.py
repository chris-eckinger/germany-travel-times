"""Looks for a stop for the tiles without any walk: on the paths with main roads, for any stop, not only those a tile had before.

  python3 -I walking/fill_empty_tiles.py find <country> <earlier commit> <result.npz> [options of build_walking_tables, as for the country's tiles]
      after the step "main-roads" of rebuild_walks.sh, whose files have to be there still (data/<country>/full). Changes nothing in country-data.
      Asks for every tile with an empty list in country-data/<country>/tiles; `lost` in the result marks those that had a walk in <earlier commit>.
  python3 -I walking/fill_empty_tiles.py put <country> <result.npz>
      writes the walks found into the tiles that have none, whether they had one before or never; nothing else changes.

rebuild_walks.sh chooses the nearest stops on the paths without main roads. A walk with no way there is timed with main roads, but only to the stops the tile had before:
where those are over the limit (18.2 hours) or have no way, another stop within it was never tried, and a tile without any walk before had nothing to try:
Hammerfest's outskirts had no stop, because the way to it is the main road. The walks found keep the rules of all others: pack_own_tables.py leaves out those over the sea.
"""
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
number_of = lambda streams: streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)
is_empty = lambda streams: np.diff(streams["access_offsets"].astype(np.int64)) == 0


def find(country, commit, result, options):
    tiles, work = f"country-data/{country}/tiles", f"data/{country}/full"
    graph = open(f"{work}/main_roads/ready").read().strip()
    land = next(path for path in (f"{work}/main_roads/land_around.geojson", f"{work}/land_around.geojson") if os.path.exists(path))
    asked, lost, people, sizes = [], [], [], []
    for size in ("coarse", "split"):
        before = {}
        listed = subprocess.run(["git", "ls-tree", "--name-only", commit, f"{tiles}/"], capture_output=True, text=True, check=True).stdout.split()
        with tempfile.TemporaryDirectory() as folder:
            for path in sorted(one for one in listed if f"/{size}-" in one):
                with open(f"{folder}/part.bin", "wb") as handle:
                    handle.write(subprocess.run(["git", "show", f"{commit}:{path}"], capture_output=True, check=True).stdout)
                old = read_container(f"{folder}/part.bin")[1]
                before.update(zip(number_of(old).tolist(), (~is_empty(old)).tolist()))
        sizes.append(0)
        for path in sorted(glob.glob(f"{tiles}/{size}-*.bin")):
            now = read_container(path)[1]
            empty = np.flatnonzero(is_empty(now))
            one = np.zeros(len(empty), dtype=TILE)
            one["h3"], one["latitude"], one["longitude"] = number_of(now)[empty], now["latitude_e7"][empty] / 1e7, now["longitude_e7"][empty] / 1e7
            asked.append(one)
            lost += [before.get(tile, False) for tile in one["h3"].tolist()]
            people.append(now["population"][empty])
            sizes[-1] += len(empty)
    asked, lost, people = np.concatenate(asked), np.array(lost, dtype=bool), np.concatenate(people)
    folder = f"{work}/empty"
    shutil.rmtree(folder, ignore_errors=True)
    os.makedirs(f"{folder}/tiles")
    os.makedirs(f"{folder}/walk/own")
    asked.tofile(f"{folder}/tiles/tiles.bin")
    people.astype("<u4").tofile(f"{folder}/tiles/population.bin")
    json.dump({"coarse": sizes[0], "fine": sizes[1], "least_residents": 20}, open(f"{folder}/tiles/counts.json", "w"))
    for name in ("own_stations.bin", "own_stations.bin.lines"):
        shutil.copy(f"{work}/walk/{name}", f"{folder}/walk/{name}")
    water = f"{work}/unpacked/work/tiles_on_land/wide-water.geojson"
    if os.path.exists(water):
        shutil.copy(water, f"{folder}/tiles/")
    subprocess.run([f"{HERE}/target/release/build_walking_tables", graph, f"{folder}/tiles/tiles.bin", f"{folder}/walk/own_stations.bin", f"{folder}/walk/own", *options], check=True, stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, "-I", f"{HERE}/pack_own_tables.py", f"{folder}/tiles", f"{folder}/walk/own", f"{folder}/packed", graph, land], check=True)
    parts = [read_container(path)[1] for size in ("coarse", "split") for path in sorted(glob.glob(f"{folder}/packed/{size}-*.bin"))]
    assert np.array_equal(np.concatenate([number_of(part) for part in parts]), asked["h3"])
    counts = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
    stations, seconds = (np.concatenate([part[name] for part in parts]) for name in ("access_stations", "access_seconds"))
    coarse = np.arange(len(asked)) < sizes[0]
    np.savez_compressed(result, h3=asked["h3"], latitude=asked["latitude"], longitude=asked["longitude"], coarse=coarse, lost=lost, population=people, counts=counts, stations=stations, seconds=seconds)
    first = np.full(len(asked), 65535)
    np.minimum.at(first, np.repeat(np.arange(len(asked)), counts), seconds)
    for name, which in (("lost their last walk", lost), ("had none before either", ~lost)):
        for size, of_size in (("large", coarse), ("small", ~coarse)):
            group, found = which & of_size, which & of_size & (counts > 0)
            hours = np.percentile(first[found] / 3600, [0, 10, 50, 90, 100]).round(1).tolist() if found.any() else []
            print(f"{country}, {size} tiles that {name}: {group.sum():,} with {people[group].sum():,} residents; a stop within reach after all: {found.sum():,} with {people[found].sum():,} residents; hours to it {hours}")


def put(country, result):
    folder, found = f"country-data/{country}/tiles", np.load(result)
    start = np.r_[0, np.cumsum(found["counts"])]
    summary = json.load(open(f"{folder}/tiles.json"))
    for size, group in summary["groups"].items():
        group["access_entries"] = 0
        wanted = np.flatnonzero((found["counts"] > 0) & (found["coarse"] == (size == "coarse")))
        place = dict(zip(found["h3"][wanted].tolist(), wanted.tolist()))
        for part in group["parts"]:
            header, now = read_container(f"{folder}/{part['file']}")
            here = [(tile, place[cell]) for tile, cell in enumerate(number_of(now).tolist()) if cell in place]
            if here:
                now, old = dict(now), now["access_offsets"].astype(np.int64)
                counts = np.diff(old)
                assert not counts[[tile for tile, _ in here]].any(), "a tile has walks already"
                new = {name: [] for name in ("access_stations", "access_seconds")}
                last = 0
                for tile, one in here:
                    for name, source in (("access_stations", "stations"), ("access_seconds", "seconds")):
                        new[name] += [now[name][last:old[tile]], found[source][start[one]:start[one + 1]]]
                    last, counts[tile] = old[tile], found["counts"][one]
                for name in new:
                    now[name] = np.concatenate(new[name] + [now[name][last:]]).astype(now[name].dtype)
                now["access_offsets"] = np.r_[0, np.cumsum(counts)].astype("<u4")
                part["bytes"] = write_container(f"{folder}/{part['file']}", "tiles", now, True, station_count=header["station_count"])
                part["access_entries"] = len(now["access_seconds"])
                print(f"{country} {part['file']}: {len(here):,} tiles have walks again")
            group["access_entries"] += part["access_entries"]
    json.dump(summary, open(f"{folder}/tiles.json", "w"), indent=1)


if __name__ == "__main__":
    if sys.argv[1:2] == ["find"] and len(sys.argv) >= 5:
        find(*sys.argv[2:5], sys.argv[5:])
    elif sys.argv[1:2] == ["put"] and len(sys.argv) == 4:
        put(*sys.argv[2:])
    else:
        sys.exit(__doc__)
