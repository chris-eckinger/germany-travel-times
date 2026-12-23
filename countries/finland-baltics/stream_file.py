"""Writes a large file from the web to standard output, in order, in pieces that are asked for again when they fail.

  python3 -I countries/finland-baltics/stream_file.py <address> | osmium extract -F pbf -b west,south,east,north -s simple -o area.osm.pbf -

For OpenStreetMap areas that are only offered as part of a much larger file: nothing but the area is written to disk.
"""
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

ADDRESS, PIECE, CONNECTIONS = sys.argv[1], 32 << 20, 3
CURL = ["curl", "-sSfL", "-A", "gtfs-fetch/1.0", "-m", "300"]
head = subprocess.run(CURL + ["-I", ADDRESS], capture_output=True, text=True, check=True).stdout.lower()
size = int(head.rsplit("content-length:", 1)[1].split()[0])
print(size, "bytes", file=sys.stderr, flush=True)


def piece(start):
    end = min(start + PIECE, size) - 1
    for attempt in range(8):
        data = subprocess.run(CURL + ["-r", f"{start}-{end}", ADDRESS], capture_output=True).stdout
        if len(data) == end - start + 1:
            return data
        time.sleep(2 ** attempt)
    raise SystemExit(f"piece at {start} failed")


with ThreadPoolExecutor(CONNECTIONS) as pool:
    waiting, started = [], time.time()
    starts = iter(range(0, size, PIECE))
    done = 0
    while True:
        while len(waiting) < CONNECTIONS * 2 and (start := next(starts, None)) is not None:
            waiting.append(pool.submit(piece, start))
        if not waiting:
            break
        data = waiting.pop(0).result()
        sys.stdout.buffer.write(data)
        done += len(data)
        if done // PIECE % 32 == 0:
            print(f"{done / size:.1%} after {time.time() - started:.0f} s", file=sys.stderr, flush=True)
