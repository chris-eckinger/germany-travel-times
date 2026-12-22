"""The binary container shared by all built files. The byte layout is documented in prep/README.md."""
import hashlib
import struct
import zlib

import numpy as np

MAGIC = b"GTTDATA1"
HEADER_BYTES = 64
ENTRY_BYTES = 40
NUMBER_KINDS = {"u": 0, "i": 1, "f": 2}
KIND_LETTERS = {0: "u", 1: "i", 2: "f"}


def write_container(path, content, streams, compressed, service_date=0, fill_date=0, train_date=0,
                    station_count=0, trip_count=0, hop_count=0):
    """streams: dict name -> one-dimensional little-endian numpy array. Returns the file size in bytes."""
    assert len(content.encode()) < 16
    offset = HEADER_BYTES + ENTRY_BYTES * len(streams)
    directory, blobs = [], []
    for name, values in streams.items():
        assert len(name.encode()) < 24 and values.ndim == 1
        values = np.ascontiguousarray(values).astype(values.dtype.newbyteorder("<"), copy=False)
        raw = values.tobytes()
        stored = zlib.compress(raw, 9) if compressed else raw
        padding = (-offset) % 8
        offset += padding
        directory.append(struct.pack("<24sBBHIII", name.encode(), values.dtype.itemsize,
                                     NUMBER_KINDS[values.dtype.kind], 0, len(values), offset, len(stored)))
        blobs.append(b"\0" * padding + stored)
        offset += len(stored)
    header = struct.pack("<8sIII16sIIIIIII", MAGIC, HEADER_BYTES + ENTRY_BYTES * len(streams), len(streams),
                         1 if compressed else 0, content.encode(), int(service_date), int(station_count),
                         int(trip_count), int(hop_count), int(fill_date), int(train_date), 0)
    assert len(header) == HEADER_BYTES and offset < 2**32
    with open(path, "wb") as handle:
        handle.write(header)
        handle.write(b"".join(directory))
        handle.write(b"".join(blobs))
    return offset


def read_container(path):
    """Returns (header dict, dict name -> numpy array)."""
    data = open(path, "rb").read()
    (magic, directory_end, stream_count, compression, content, service_date, station_count, trip_count, hop_count,
     fill_date, train_date, _) = struct.unpack_from("<8sIII16sIIIIIII", data, 0)
    assert magic == MAGIC, "not a container file"
    header = {"content": content.rstrip(b"\0").decode(), "compression": compression, "service_date": service_date,
              "fill_date": fill_date, "train_date": train_date, "station_count": station_count, "trip_count": trip_count, "hop_count": hop_count}
    streams = {}
    for index in range(stream_count):
        name, element_bytes, number_kind, _, element_count, offset, stored_bytes = struct.unpack_from(
            "<24sBBHIII", data, HEADER_BYTES + ENTRY_BYTES * index)
        stored = data[offset:offset + stored_bytes]
        raw = zlib.decompress(stored) if compression == 1 else stored
        values = np.frombuffer(raw, dtype=f"<{KIND_LETTERS[number_kind]}{element_bytes}")
        assert len(values) == element_count
        streams[name.rstrip(b"\0").decode()] = values
    return header, streams


def content_hash(path):
    """First 10 hexadecimal digits of the SHA-256 of the file."""
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()[:10]
