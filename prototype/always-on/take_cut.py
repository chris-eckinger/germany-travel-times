# Puts a cut made earlier (one byte per station, zlib) into a dump folder: take_cut.py <cut> <dump folder>
import json, sys, zlib, numpy as np
part = np.frombuffer(zlib.decompress(open(sys.argv[1], "rb").read()), "u1").astype("<i4"); stations = json.load(open(sys.argv[2] + "/meta.json"))["stationCount"]
if len(part) != stations: raise SystemExit(f"the cut has {len(part)} stations, the timetables {stations}: they do not belong together")
part.tofile(sys.argv[2] + "/part_b.i4")
