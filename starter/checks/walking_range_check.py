import sys, pickle, numpy as np, h3
from scipy.spatial import cKDTree
from pyproj import Transformer
work, census_path = sys.argv[1], sys.argv[2]
def to_metres(latitude, longitude):
    return np.column_stack([longitude * 111320.0 * np.cos(np.radians(latitude)), latitude * 110574.0])
stations = np.fromfile(f"{work}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
tree = cKDTree(to_metres(stations[:, 0], stations[:, 1]))

# 1) Frankfurt area: my straight-line rule vs the pipeline's real-path rule (README: 373 of 948 tiles had no stop within 800 m on paths)
frankfurt_xy = np.fromfile(f"{work}/frankfurt_tiles_xy.bin", dtype=np.float32).reshape(-1, 2).astype(np.float64)
nearest_frankfurt, _ = tree.query(frankfurt_xy)
print("Frankfurt map tiles:", len(frankfurt_xy), "| centre within 640 m straight line of a stop:", int((nearest_frankfurt <= 640).sum()), "| pipeline (800 m on real paths): 575")
for limit in (400, 500, 560, 640):
    print(f"   straight-line limit {limit} m -> {int((nearest_frankfurt <= limit).sum())} tiles")

# 2) Germany, by tile centre: how far is the nearest stop from tiles that have residents?
tile_population = pickle.load(open(f"{work}/tile_population.pkl", "rb"))
cells = list(tile_population); people = np.array([tile_population[c] for c in cells])
centres = np.array([h3.cell_to_latlng(c) for c in cells])
nearest_tile, _ = tree.query(to_metres(centres[:, 0], centres[:, 1]))
total = people.sum()
print("\nGermany, tiles with residents:", len(cells), "| residents", int(total))
edges = [0, 640, 1000, 1500, 2000, 3000, 5000, 1e9]
for low, high in zip(edges[:-1], edges[1:]):
    inside = (nearest_tile > low) & (nearest_tile <= high) if low else (nearest_tile <= high)
    print(f"   nearest stop {int(low):>4}-{'more' if high > 1e8 else int(high):>4} m from tile centre: {int(inside.sum()):>7} tiles, {people[inside].sum()/total:6.2%} of residents ({int(people[inside].sum()):,})")
outside = nearest_tile > 640
print("   outside 640 m: median distance", int(np.median(nearest_tile[outside])), "m | 90th percentile", int(np.percentile(nearest_tile[outside], 90)), "m | max", int(nearest_tile.max()), "m")

# 3) Germany, by where people actually live (100 m census cells) instead of tile centres
rows = np.genfromtxt(census_path, delimiter=";", skip_header=1, usecols=(1, 2, 3), dtype=np.float64)
longitude, latitude = Transformer.from_crs("EPSG:3035", "EPSG:4326", always_xy=True).transform(rows[:, 0], rows[:, 1])
nearest_home, _ = tree.query(to_metres(latitude, longitude))
weights = rows[:, 2]
print("\nGermany, by 100 m census cell (where people live):")
for limit in (300, 400, 500, 640, 800, 1000, 2000):
    print(f"   residents within {limit:>4} m straight line of a stop: {weights[nearest_home <= limit].sum()/weights.sum():6.2%}")
print("   median resident's distance to nearest stop:", int(np.sort(nearest_home)[np.searchsorted(np.cumsum(weights[np.argsort(nearest_home)]), weights.sum()/2)]), "m")
