"""No walk across a border may be shorter than the straight line. Reads the packed link files only.
  python3 -I checks/countries_walks.py <first country> <second country>   (from the repository folder)"""
import math
import sys

import h3
import numpy as np

sys.path.insert(0, "prep")
from container import read_container

METRES_PER_SECOND = 4.8 / 3.6
first, second = sys.argv[1:3]
folder = f"data/{second}/link-{first}"
stations = [read_container(("data/built/native" if name == "germany" else f"data/{name}/built") + "/stations.raw.bin")[1] for name in (first, second)]
place = [np.column_stack([side["latitude_e7"], side["longitude_e7"]]) / 1e7 for side in stations]
where = lambda codes: np.where((codes >= 0)[:, None], place[0][np.maximum(codes, 0)], place[1][np.maximum(-codes - 1, 0)])


def metres(a, b):
    return np.hypot((a[:, 0] - b[:, 0]) * 111195, (a[:, 1] - b[:, 1]) * 111195 * np.cos(np.radians(a[:, 0])))


paths = read_container(f"{folder}/link-footpaths.bin")[1]
straight = metres(where(paths["source"].astype(np.int64)), where(paths["target"].astype(np.int64)))
print(f"{first}-{second}: {len(straight):,} footpaths, {int((straight > paths['seconds'] * METRES_PER_SECOND * 1.003 + 3).sum())} shorter than the straight line")
tiles = read_container(f"{folder}/link-tiles.bin")[1]
cells = tiles["h3_low"].astype(np.uint64) | tiles["h3_high"].astype(np.uint64) << np.uint64(32)
centres = np.array([h3.cell_to_latlng(h3.int_to_str(int(cell))) for cell in cells]).reshape(-1, 2)
straight = metres(np.repeat(centres, np.diff(tiles["access_offsets"].astype(np.int64)), axis=0), where(tiles["access_stations"].astype(np.int64)))
too_short = straight > tiles["access_seconds"] * METRES_PER_SECOND * 1.01 + 30
print(f"  {len(straight):,} walks from {len(cells):,} tiles, {int((too_short & (tiles['access_seconds'] < 65000)).sum())} shorter than the straight line; the longest {tiles['access_seconds'].max(initial=0) / 3600:.1f} h")
