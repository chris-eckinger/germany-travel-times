"""One place of a country that stands alone, calculated by the native program from the country's own files, without the page's
joining: for checks/site/country_check.js to compare with what the page shows.

Usage: python3 -I checks/country_native.py <country> <latitude> <longitude> <output file> [weekday]
Written: tile count (u4), then per tile the H3 number's low and high half (u4 each), then 24 x u2 minutes per tile, "from" the place,
then the same minutes without walks straight to the tile, then one byte per tile, tried for some of those where the two differ:
1 = the straight line meets tiles all the way, 2 = it crosses more than 1,200 m without any (open water), 0 = not tried, or in between.
"""
import os
import subprocess
import sys
import tempfile

import h3
import numpy as np

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [REPOSITORY, os.path.join(REPOSITORY, "prep")]
from container import read_container, write_container
from package_countries import folder_of, without_endless_walks

DAYS = {"weekday": ("weekday", "weekday", "weekday"), "friday": ("weekday", "friday", "saturday"), "saturday": ("friday", "saturday", "sunday"), "sunday": ("saturday", "sunday", "weekday")}
country, latitude, longitude, output = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
kinds, folder = DAYS[sys.argv[5] if len(sys.argv) > 5 else "weekday"], folder_of(country)

with tempfile.TemporaryDirectory() as room:
    def unpacked(path):
        """The same container without compression, as the native programs read it."""
        header, streams = read_container(path)
        if "access_seconds" in streams:
            streams = without_endless_walks(streams)
        target = os.path.join(room, os.path.basename(path))
        if not os.path.exists(target):
            write_container(target, header["content"], streams, compressed=False, **{name: header[name] for name in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")})
        return target, streams

    tile_paths = [f"{folder}/tiles/{name}" for name in sorted(os.listdir(f"{folder}/tiles")) if name.startswith(("coarse-", "split-"))]
    tiles = [unpacked(path) for path in tile_paths]
    low, high, latitudes, longitudes = (np.concatenate([streams[name] for _, streams in tiles]) for name in ("h3_low", "h3_high", "latitude_e7", "longitude_e7"))
    is_small = np.concatenate([np.full(len(streams["h3_low"]), os.path.basename(path).startswith("split-")) for path, (_, streams) in zip(tile_paths, tiles)])
    distance = np.hypot(latitudes / 1e7 - latitude, (longitudes / 1e7 - longitude) * np.cos(np.radians(latitude))) + np.where(is_small, 0, 1000)      # a place stands on a small tile
    command = [f"{REPOSITORY}/engine/build/list_results", "--footpaths", unpacked(f"{folder}/tiles/footpaths.bin")[0], "--stations", unpacked(f"{folder}/built/stations.bin")[0]]
    for option, kind in zip(("--yesterday", "--today", "--tomorrow"), kinds):
        command += [option, unpacked(f"{folder}/built/service-day-{kind}.bin")[0]]
    for target, _ in tiles:
        command += ["--tiles", target]
    place = int(distance.argmin())
    minutes, unwalked = (np.frombuffer(subprocess.run(command + ["--places", str(place), "--directions", "from"] + more, check=True, stdout=subprocess.PIPE).stdout, dtype="<u2") for more in ([], ["--no-direct-walk"]))
assert len(minutes) == len(unwalked) == 24 * len(low)

# along the straight line to the tile, every 50 m: is a tile there?
cells, water = set(((high.astype(np.uint64) << np.uint64(32)) | low).tolist()), np.zeros(len(low), dtype=np.uint8)
differing = np.flatnonzero((minutes != unwalked).reshape(-1, 24).any(axis=1))
for tile in differing[:: max(1, len(differing) // 2000)]:
    start, end = np.array([latitudes[place], longitudes[place]]) / 1e7, np.array([latitudes[tile], longitudes[tile]]) / 1e7
    metres = np.hypot(end[0] - start[0], (end[1] - start[1]) * np.cos(np.radians(start[0]))) * 111195
    longest = last = 0
    for along in np.arange(50, metres, 50):
        cell = h3.latlng_to_cell(*(start + (end - start) * along / metres), 9)
        if h3.str_to_int(cell) in cells or h3.str_to_int(h3.cell_to_parent(cell, 8)) in cells:
            last = along
        longest = max(longest, along - last)
    water[tile] = 1 if longest < 300 else 2 if longest > 1200 else 0
with open(output, "wb") as handle:
    handle.write(np.uint32(len(low)).tobytes())
    handle.write(np.stack([low, high], axis=1).astype("<u4").tobytes())
    handle.write(minutes.tobytes())
    handle.write(unwalked.tobytes())
    handle.write(water.tobytes())
print(f"{country}: {len(low):,} tiles, {(minutes < 1440).mean():.1%} of the hourly values within 24 hours")
