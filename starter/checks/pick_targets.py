import sys, pickle, random, numpy as np, h3
days, work = sys.argv[1], sys.argv[2]
names = open(f"{days}/station_names.txt", encoding="utf-8").read().split("\n")
coordinates = np.fromfile(f"{days}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
tile_population = pickle.load(open(f"{work}/tile_population.pkl", "rb"))
cells = [h3.latlng_to_cell(lat, lon, 8) for lat, lon in coordinates.tolist()]
per_cell = {}
for c in cells: per_cell[c] = per_cell.get(c, 0) + 1
weights = np.array([tile_population.get(c, 0.0) / per_cell[c] for c in cells])
weights.astype(np.float64).tofile(f"{days}/station_weights.bin")
print("stations", len(names) - 1, "| population attached to stations:", int(weights.sum()))
wanted = ["Frankfurt (Main) Hauptbahnhof", "S+U Berlin Hauptbahnhof", "München Hbf", "Köln Hbf", "Leipzig Hbf", "Oberursel (Taunus) Bahnhof", "Eschborn Schwimmbad", "Erfurt Hbf"]
big = [names.index(n) for n in wanted]
random.seed(7)
small_pool = [i for i, w in enumerate(weights) if 40 <= w <= 400]          # stops in small places
small = random.sample(small_pool, 8)
with open(f"{days}/targets.txt", "w") as handle:
    for i in big: handle.write(f"{i}\tbig\t{names[i]}\n")
    for i in small: handle.write(f"{i}\tsmall\t{names[i]}\n")
print(open(f"{days}/targets.txt").read())
