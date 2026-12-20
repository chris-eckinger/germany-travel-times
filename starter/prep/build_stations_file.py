import sys, json, zlib, base64, numpy as np
days, sitedir = sys.argv[1:3]
def pack(path, dtype):
    data = np.fromfile(path, dtype=dtype)
    return {"type": np.dtype(dtype).str, "count": int(len(data)), "deflate_base64": base64.b64encode(zlib.compress(data.tobytes(), 9)).decode()}
package = {"stations": int(np.fromfile(f"{days}/station_xy.bin", dtype="<f4").size // 2), "streams": {
    "station_xy": pack(f"{days}/station_xy.bin", "<f4"), "footpath_offsets": pack(f"{days}/footpath_offsets.bin", "<i4"),
    "footpath_targets": pack(f"{days}/footpath_targets.bin", "<i4"), "footpath_seconds": pack(f"{days}/footpath_seconds.bin", "<i4")},
    "named": {"Frankfurt Hbf": 154053, "Berlin Hbf": 38526, "München Hbf": 218586, "Köln Hbf": 200438, "Leipzig Hbf": 8826, "Erfurt Hbf": 179668, "Nürnberg Hbf": 161024,
              "Oberursel Bahnhof": 108440, "Eschborn Schwimmbad": 155030, "Flensburg": 187596, "Garmisch-Partenkirchen": 96377}}
names = open(f"{days}/station_names.txt", encoding="utf-8").read().split("\n")
for label, index in package["named"].items(): print(f"  {label:<24} {index:>7}  {names[index]}")
json.dump(package, open(f"{sitedir}/stations.json", "w"), separators=(",", ":"))
