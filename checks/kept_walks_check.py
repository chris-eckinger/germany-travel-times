"""Do walks that come back into new tables bring wrong times along? The known case: Berlin Südkreuz, 20 minutes on foot from a tile 300 metres away.

  python3 -I checks/kept_walks_check.py <Germany's walk graph, platforms as paths> <stations input after station_points.py>

Takes Germany's tiles around the station from country-data/ as the earlier build. The new build is the same without any walk to Südkreuz and to every
seventh other stop, as if nearer stops had pushed them out. Then walking/keep_earlier_walks.py runs in its three forms: without a word about the paths
it has to stop, with --same-paths the wrong walk has to come back (or this check proves nothing), with --network it has to come back with a right time.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "prep"))
from container import read_container, write_container

NAME, AROUND_METRES, NEAR_METRES, WRONG, RIGHT = "S Südkreuz Bhf (Berlin)", 6000, 320, 1100, 600          # seconds: the wrong walk takes 1,214
graph, points = sys.argv[1:3]
country = f"{ROOT}/country-data/germany"
stations = read_container(f"{country}/built/stations.bin")[1]
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
station = next(number for number, (start, end) in enumerate(zip(offsets[:-1], offsets[1:])) if text[start:end].decode() == NAME and stations["train_station"][number])
here = (int(stations["latitude_e7"][station]), int(stations["longitude_e7"][station]))
metres = lambda part: np.hypot(part["latitude_e7"].astype(float) - here[0], (part["longitude_e7"].astype(float) - here[1]) * np.cos(np.radians(here[0] / 1e7))) * 0.0111195


def walks(folder, wanted=None):
    """{(tile, station): seconds}, only to one station if wanted."""
    streams = read_container(f"{folder}/split-000.bin")[1]
    tile = np.repeat(np.arange(len(streams["h3_low"])), np.diff(streams["access_offsets"].astype(np.int64)))
    return {(int(a), int(b)): int(c) for a, b, c in zip(tile, streams["access_stations"], streams["access_seconds"]) if wanted is None or b == wanted}


def cut(streams, keep_tile, keep_walk):
    """The part's tiles and walks that stay."""
    count = np.diff(streams["access_offsets"].astype(np.int64))
    tile = np.repeat(np.arange(len(count)), count)
    walk = keep_tile[tile] & keep_walk
    left = np.bincount(tile[walk], minlength=len(count))[keep_tile]
    result = {}
    for name, values in streams.items():
        result[name] = np.r_[0, np.cumsum(left)].astype("<u4") if name == "access_offsets" else values[walk] if name.startswith("access_") else values[keep_tile] if len(values) == len(count) else values
    return result


def write(folder, streams, header):
    os.makedirs(folder)
    write_container(f"{folder}/split-000.bin", "tiles", streams, True, station_count=header["station_count"])
    json.dump({"groups": {"split": {"parts": [{"file": "split-000.bin", "tiles": len(streams["h3_low"])}]}}}, open(f"{folder}/tiles.json", "w"))


with tempfile.TemporaryDirectory() as work:
    for part in json.load(open(f"{country}/tiles/tiles.json"))["groups"]["split"]["parts"]:
        header, streams = read_container(f"{country}/tiles/{part['file']}")
        around = metres(streams) < AROUND_METRES
        if around.any():
            break
    before = cut(streams, around, np.ones(len(streams["access_stations"]), dtype=bool))
    pushed_out = (before["access_stations"] == station) | (before["access_stations"] % 7 == 0)
    after = cut(before, np.ones(int(around.sum()), dtype=bool), ~pushed_out)
    write(f"{work}/before", before, header)
    close = np.flatnonzero(metres(before) < NEAR_METRES)
    earlier, failed = walks(f"{work}/before"), []

    def run(form, *words):
        write(f"{work}/{form}", after, header)
        done = subprocess.run([sys.executable, "-I", f"{ROOT}/walking/keep_earlier_walks.py", f"{work}/before", f"{country}/built/stations.bin", f"{work}/{form}", f"{country}/built/stations.bin", *words], capture_output=True, text=True)
        return done, walks(f"{work}/{form}")

    def say(good, words):
        print(("ok      " if good else "FAILED  ") + words)
        failed.append(words) if not good else None

    longest = lambda found: max((found.get((int(tile), station), 0) for tile in close), default=0)
    say(longest(earlier) > WRONG, f"the wrong walk is in the earlier build: {longest(earlier)} s from a tile within {NEAR_METRES} m")
    done, found = run("silent")
    say(done.returncode != 0 and "STOPPED" in done.stderr and len(found) == len(earlier) - int(pushed_out.sum()), "without a word about the paths it stops and changes nothing")
    done, found = run("same", "--same-paths")
    say(done.returncode == 0 and longest(found) == longest(earlier) and found == earlier, f"with --same-paths all {int(pushed_out.sum()):,} walks come back as they were, the wrong one too: {longest(found)} s")
    done, found = run("network", "--network", graph, points)
    print("        " + done.stdout.strip().replace("\n", "\n        ") + done.stderr.strip()[-600:])
    back = [int(tile) for tile in close if (int(tile), station) in found]
    say(done.returncode == 0 and len(back) == sum((int(tile), station) in earlier for tile in close) and longest(found) < RIGHT, f"with --network the walks to Südkreuz come back, the longest within {NEAR_METRES} m takes {longest(found)} s")
    others = np.array([(earlier[key], found.get(key, 65535)) for key in earlier if key[1] != station and key[1] % 7 == 0])
    difference = np.abs(others[:, 1] - others[:, 0])
    say(done.returncode == 0 and np.median(difference) <= 15 and (others[:, 1] == 65535).mean() < 0.01, f"the other {len(others):,} walks come back too: half of them within {np.median(difference):.0f} s of before, {(difference > 60).mean():.1%} by more than a minute different, {(others[:, 1] == 65535).sum()} not")
print("PASSED" if not failed else f"FAILED: {len(failed)}")
sys.exit(bool(failed))
