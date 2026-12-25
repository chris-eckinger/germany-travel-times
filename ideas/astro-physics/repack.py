"""Idea 48: python3 -I repack.py <data folder> <new folder> [zopfli]: packs finished files again, more patiently, in the same format (deflate, zlib header).
Files that are one packed stream (region files) are written to the new folder under the same names; every file is unpacked again and compared.
For container files (stations, tiles: GTTDATA1) only the size is worked out, column by column. Needs the packages deflate (libdeflate) or zopfli."""
import os, struct, sys, time, zlib
from multiprocessing import Pool

source, target = sys.argv[1:3]
if "zopfli" in sys.argv[3:]:
    import zopfli.zlib
    pack = lambda raw: zopfli.zlib.compress(raw, numiterations=15)
else:
    import deflate
    pack = lambda raw: bytes(deflate.zlib_compress(raw, 12))


def smaller(old):
    try: raw = zlib.decompress(old)
    except zlib.error: return old                     # not packed
    new = pack(raw)
    assert zlib.decompress(new) == raw
    return new if len(new) < len(old) else old


def work(name):
    data = open(os.path.join(source, name), "rb").read()
    if data[:8] == b"GTTDATA1":
        saved = 0
        for entry in range(struct.unpack_from("<I", data, 12)[0]):
            begin, size = struct.unpack_from("<2I", data, 64 + 40 * entry + 32)
            saved += size - len(smaller(data[begin:begin + size]))
        return "containers", len(data), len(data) - saved
    new = smaller(data)
    os.makedirs(os.path.dirname(os.path.join(target, name)) or ".", exist_ok=True)
    open(os.path.join(target, name), "wb").write(new)
    return "streams", len(data), len(new)


if __name__ == "__main__":
    names = [os.path.relpath(os.path.join(folder, file), source) for folder, _, files in os.walk(source) for file in files if file.endswith(".bin")]
    begin, sums = time.time(), {}
    for kind, old, new in Pool().imap_unordered(work, names, chunksize=4):
        one = sums.setdefault(kind, [0, 0, 0]); one[0] += 1; one[1] += old; one[2] += new
    for kind, (count, old, new) in sums.items(): print(kind, count, "files:", old, "->", new, "bytes, %.1f%%" % (100 * new / old))
    print("%.0f s" % (time.time() - begin))
