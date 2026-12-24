"""Puts the file of the start map (the average time from every large tile to everyone on the map) beside the regions, before pack_trial.py:
    python3 -I prototype/add_start_map.py <start-map.bin> <region folder>
It must have been worked out for these regions. New numbers: run it again, the earlier file goes."""
import array, hashlib, json, pathlib, sys, zlib
source, folder = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); data = source.read_bytes(); index = json.loads((folder / "index.json").read_text())
raw = zlib.decompress(data); count = len(raw) // 4; head, number = [], 0
for at in range(9):
    step = sum(raw[plane * count + at] << (8 * plane) for plane in range(4)); number = (number + ((step >> 1) ^ -(step & 1)) + 2 ** 31) % 2 ** 32 - 2 ** 31; head.append(number)
if head[0] != 1: sys.exit("The start map has another layout")
if head[8] != len(index["regions"]) or head[2] != zlib.crc32(",".join(one["cell"] for one in index["regions"]).encode()) & 0x7FFFFFFF: sys.exit("The start map was worked out for other regions")
for old in folder.glob("start-map.*.bin"): old.unlink()
name = f"start-map.{hashlib.sha256(data).hexdigest()[:10]}.bin"; (folder / name).write_bytes(data)
(folder / "start-map-sources.txt").write_text("""start-map.*.bin holds one number for each large tile: the average travel time from there to all residents of the countries on the map.
The averages were calculated from the timetables of all countries on the map, without the additional sets of Paris and Lyon, from walking paths and from numbers of residents. So places around these two cities look somewhat farther than they are.
All sources, their notices and their licences: "Credits" on the page, the files licences-*.txt and countries.json.
""")
index["startMap"] = name; (folder / "index.json").write_text(json.dumps(index, separators=(",", ":"), ensure_ascii=False)); print(name, len(data), "bytes")
