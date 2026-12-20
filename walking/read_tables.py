"""Reads the walking tables (layout in walking/README.md) into numpy arrays."""
import struct

import numpy as np


def read_tiles_part(path):
    data = open(path, "rb").read()
    magic, version, tile_count, entry_count = struct.unpack_from("<4sIII", data, 0)
    assert magic == b"WTIL" and version == 1, path
    layout = [("h3", "<u8", tile_count), ("latitude_e7", "<i4", tile_count), ("longitude_e7", "<i4", tile_count),
              ("access_offsets", "<u4", tile_count + 1), ("access_station", "<u4", entry_count),
              ("access_seconds", "<u2", entry_count), ("snap_metres", "<u2", tile_count),
              ("access_kind", "<u1", entry_count), ("flags", "<u1", tile_count)]
    return read_arrays(data, layout, path)


def read_footpaths(path):
    data = open(path, "rb").read()
    magic, version, station_count, entry_count = struct.unpack_from("<4sIII", data, 0)
    assert magic == b"WFOT" and version == 1, path
    layout = [("footpath_offsets", "<u4", station_count + 1), ("footpath_station", "<u4", entry_count),
              ("footpath_seconds", "<u2", entry_count), ("snap_metres", "<u2", station_count)]
    return read_arrays(data, layout, path)


def read_arrays(data, layout, path):
    arrays, position = {}, 16
    for name, number_type, count in layout:
        arrays[name] = np.frombuffer(data, dtype=number_type, count=count, offset=position)
        position += arrays[name].nbytes
    assert position == len(data), f"{path}: {len(data)} bytes, layout needs {position}"
    return arrays
