"""One place of a country that stands alone, calculated by the native program from the country's own files, without the page's
joining: for checks/site/country_check.js to compare with what the page shows.

Usage: python3 -I checks/country_native.py <country> <latitude> <longitude> <output file> [weekday]
Written: tile count (u4), then per tile the H3 number's low and high half (u4 each), then 24 x u2 minutes per tile, "from" the place.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [REPOSITORY, os.path.join(REPOSITORY, "prep")]
from container import read_container, write_container
from package_countries import folder_of

DAYS = {"weekday": ("weekday", "weekday", "weekday"), "friday": ("weekday", "friday", "saturday"), "saturday": ("friday", "saturday", "sunday"), "sunday": ("saturday", "sunday", "weekday")}
country, latitude, longitude, output = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
kinds, folder = DAYS[sys.argv[5] if len(sys.argv) > 5 else "weekday"], folder_of(country)

with tempfile.TemporaryDirectory() as room:
    def unpacked(path):
        """The same container without compression, as the native programs read it."""
        header, streams = read_container(path)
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
    minutes = np.frombuffer(subprocess.run(command + ["--places", str(int(distance.argmin())), "--directions", "from"], check=True, stdout=subprocess.PIPE).stdout, dtype="<u2")
assert len(minutes) == 24 * len(low)
with open(output, "wb") as handle:
    handle.write(np.uint32(len(low)).tobytes())
    handle.write(np.stack([low, high], axis=1).astype("<u4").tobytes())
    handle.write(minutes.tobytes())
print(f"{country}: {len(low):,} tiles, {(minutes < 1440).mean():.1%} of the hourly values within 24 hours")
