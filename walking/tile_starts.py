"""Where the walks of the tiles start (near their houses, not at their middles), small enough to be delivered with a country.

  python3 -I walking/tile_starts.py pack   <tile_starts.bin of a tables folder> <output file>
  python3 -I walking/tile_starts.py unpack <graph folder> <packed file> ...

build_walking_tables chooses the starts from the houses of the country's own graph and writes tile_starts.bin beside the tables. A graph put together
from border strips has no houses: "unpack" puts the starts of all countries of a link into its folder, and build_walking_tables takes them from there.
Tiles that start at their middle are not in the packed file. Where a tile may not begin on the nearest path (own_starts.py), the file names the node it is tied to. Nothing is lost: starts are whole steps of 1e-5 degrees. Needs `pip install h3`.
"""
import os
import sys

import h3
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

START = np.dtype([("h3", "<u8"), ("latitude", "<i4"), ("longitude", "<i4"), ("node_latitude", "<i4"), ("node_longitude", "<i4")])
MISSING = np.iinfo(np.int32).min          # no node of its own: the start is tied to the nearest path
STEP = 100          # 1e-5 degrees


def middles(cells):
    return np.round(np.array([h3.cell_to_latlng(h3.int_to_str(cell)) for cell in cells.tolist()]).reshape(-1, 2) * 1e7).astype(np.int64)


def pack(path, output):
    starts = np.sort(np.fromfile(path, dtype=START), order="h3")
    middle, place = middles(starts["h3"]), np.column_stack([starts["latitude"], starts["longitude"]]).astype(np.int64)
    tied = starts["node_latitude"] != MISSING
    at_middle = np.abs(place - middle).max(axis=1) <= 10
    packed = ~at_middle | tied
    place[at_middle] = middle[at_middle] // STEP * STEP          # zero steps
    starts, middle, place, at_middle = starts[packed], middle[packed], place[packed], at_middle[packed]
    assert not (place % STEP).any(), "a start is not in whole steps"
    steps = place // STEP - middle // STEP
    assert len(steps) == 0 or np.abs(steps).max() < 32768
    streams = {f"tile_{index}": ((np.diff(starts["h3"], prepend=np.uint64(0)) >> np.uint64(8 * index)) & np.uint64(255)).astype("u1") for index in range(8)}
    for axis, name in enumerate(("latitude", "longitude")):
        values = (steps[:, axis] << 1) ^ (steps[:, axis] >> 63)
        streams.update({f"{name}_{index}": ((values >> (8 * index)) & 255).astype("u1") for index in range(2)})
    tied = np.flatnonzero(starts["node_latitude"] != MISSING)
    streams.update({"at_middle": np.flatnonzero(at_middle).astype("<u4"), "tied": tied.astype("<u4"), "node_latitude": starts["node_latitude"][tied].astype("<i4"), "node_longitude": starts["node_longitude"][tied].astype("<i4")})
    print(f"{len(starts):,} of {len(packed):,} tiles do not simply start at their middle; {write_container(output, 'tile starts', streams, True):,} bytes")


def unpack(folder, paths):
    parts = [np.zeros(0, dtype=START)]
    for path in paths:
        streams = read_container(path)[1]
        starts = np.zeros(len(streams["tile_0"]), dtype=START)
        starts["h3"] = np.cumsum(sum(streams[f"tile_{index}"].astype(np.uint64) << np.uint64(8 * index) for index in range(8)))
        middle = middles(starts["h3"])
        for axis, name in enumerate(("latitude", "longitude")):
            values = streams[f"{name}_0"].astype(np.int64) | streams[f"{name}_1"].astype(np.int64) << 8
            starts[name] = (middle[:, axis] // STEP + ((values >> 1) ^ -(values & 1))) * STEP
        starts["latitude"][streams["at_middle"]], starts["longitude"][streams["at_middle"]] = middle[streams["at_middle"]].T
        starts["node_latitude"] = starts["node_longitude"] = MISSING
        starts["node_latitude"][streams["tied"]], starts["node_longitude"][streams["tied"]] = streams["node_latitude"], streams["node_longitude"]
        parts.append(starts)
    starts = np.concatenate(parts)
    starts[np.unique(starts["h3"], return_index=True)[1]].tofile(f"{folder}/tile_starts.bin")
    print(f"{len(starts):,} starts")


if __name__ == "__main__":
    pack(*sys.argv[2:4]) if sys.argv[1] == "pack" else unpack(sys.argv[2], sys.argv[3:])
