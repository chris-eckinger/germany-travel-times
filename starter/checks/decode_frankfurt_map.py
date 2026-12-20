# Decode the travel-time matrix embedded in the existing Frankfurt map (the "answer key").
import sys, re, json, base64, zlib, numpy as np, h3
html_path, work = sys.argv[1], sys.argv[2]
html = open(html_path, encoding="utf-8").read()
blob = re.search(r'<script type="text/plain" id="mblob">([^<]+)</script>', html).group(1)
data = json.loads(re.search(r'\nconst D = (\{.*\});\n', html).group(1))
cells, meta = data["cells"], data["meta"]
count, hours = meta["C"], meta["H"]
raw = np.frombuffer(zlib.decompress(base64.b64decode(blob)), dtype=np.uint8).reshape(count, count, hours)
matrix = np.cumsum(raw.astype(np.uint32), axis=2).astype(np.uint8)       # undo the delta coding along the hour axis
np.save(f"{work}/frankfurt_matrix.npy", matrix)
latlng = np.array([h3.cell_to_latlng(c) for c in cells])
x_metres = latlng[:, 1] * 111320.0 * np.cos(np.radians(latlng[:, 0])); y_metres = latlng[:, 0] * 110574.0
np.column_stack([x_metres, y_metres]).astype(np.float32).tofile(f"{work}/frankfurt_tiles_xy.bin")
json.dump({"names": data["names"], "inCity": data["inCity"], "pop": data["pop"]}, open(f"{work}/frankfurt_tiles.json", "w"))
print("tiles", count, "hours", hours, "meta", meta)
print("share of pair-hours at the 90-minute cap:", round(float((matrix >= 90).mean()), 3))
for name in ["Hauptbahnhof", "Hauptwache", "Oberursel", "Eschborn"]:
    hits = [i for i, n in enumerate(data["names"]) if n and name in n][:4]
    print(name, [(i, data["names"][i]) for i in hits])
