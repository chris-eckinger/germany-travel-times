import sys, time, numpy as np, h3
from pyproj import Transformer
census_path, work = sys.argv[1], sys.argv[2]
t0 = time.time()
rows = np.genfromtxt(census_path, delimiter=";", skip_header=1, usecols=(1, 2, 3), dtype=np.float64)
x, y, population = rows[:, 0], rows[:, 1], rows[:, 2]
print("populated 100 m cells", len(rows), "population", int(population.sum()), round(time.time() - t0), "s")
longitude, latitude = Transformer.from_crs("EPSG:3035", "EPSG:4326", always_xy=True).transform(x, y)
RESOLUTION = 8
tile_population = {}
for lat, lon, people in zip(latitude.tolist(), longitude.tolist(), population.tolist()):
    cell = h3.latlng_to_cell(lat, lon, RESOLUTION)
    tile_population[cell] = tile_population.get(cell, 0.0) + people
print("populated tiles (H3 res 8):", len(tile_population), round(time.time() - t0), "s")
germany_mask = {h3.cell_to_parent(cell, 5) for cell in tile_population}     # coarse outline of Germany from where people live
print("coarse parent cells (res 5) with residents:", len(germany_mask), "-> area about", round(len(germany_mask) * 252.9), "km2")
# tiles whose centre is within walking range of a station (640 m straight line, about 800 m on streets)
coordinates = np.fromfile(f"{work}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
served = set(); stations_in_germany = 0
for lat, lon in coordinates.tolist():
    home = h3.latlng_to_cell(lat, lon, RESOLUTION)
    if h3.cell_to_parent(home, 5) not in germany_mask: continue
    stations_in_germany += 1
    for cell in h3.grid_disk(home, 2):
        centre_lat, centre_lon = h3.cell_to_latlng(cell)
        if h3.great_circle_distance((lat, lon), (centre_lat, centre_lon), unit="m") <= 640.0: served.add(cell)
populated = set(tile_population)
relevant = populated | served
total_people = sum(tile_population.values())
people_served = sum(v for k, v in tile_population.items() if k in served)
print("stations inside the outline:", stations_in_germany, "of", len(coordinates))
print("tiles with a station in walking range:", len(served))
print("populated AND served:", len(populated & served), "| populated, not served:", len(populated - served), "| served, nobody lives there:", len(served - populated))
print("relevant tiles (populated OR served):", len(relevant))
print("share of population in served tiles:", round(100 * people_served / total_people, 1), "%")
sizes = np.array(sorted(tile_population.values()))
for threshold in (1, 10, 50, 100, 500):
    kept = sizes[sizes >= threshold]
    print(f"tiles with >= {threshold} residents: {len(kept)} holding {100*kept.sum()/sizes.sum():.2f} % of people")
import pickle; pickle.dump(tile_population, open(f"{work}/tile_population.pkl", "wb"))
