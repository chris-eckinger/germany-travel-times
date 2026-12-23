"""Shows whether a country's finished files are plausible, region by region.

  python3 -I checks/country_regions.py <country> [<folder with the finished files>]

The regions are the areas nearest to the towns named in countries/<country>-sources.json ("regions"). Per region: residents, stations,
departures per kind of day, departures per 1,000 residents on a weekday, and the share of residents within 800 m of a station.
Also: the busiest train stations with their trains per kind of day, and whether every tile stands at the centre of its H3 cell.
"""
import gzip
import json
import sys

import h3
import numpy as np

sys.path.insert(0, __file__.rsplit("/", 2)[0] + "/prep")
from container import read_container

KINDS = ("weekday", "friday", "saturday", "sunday")
country = sys.argv[1]
folder = sys.argv[2] if len(sys.argv) > 2 else f"country-data/{country}"
regions = json.load(open(f"{folder}/sources.json", encoding="utf-8"))["regions"]
_, stations = read_container(f"{folder}/built/stations.bin")
text = stations["names_utf8"].tobytes()
names = [text[a:b].decode() for a, b in zip(stations["name_offsets"][:-1], stations["name_offsets"][1:])]
centres = np.array(list(regions.values()))


def region_of(latitude, longitude):
    best = np.full(len(latitude), np.inf)
    found = np.zeros(len(latitude), dtype=int)
    for number, (lat, lon) in enumerate(centres):
        away = (latitude - lat) ** 2 + ((longitude - lon) * np.cos(np.radians(lat))) ** 2
        found[away < best], best = number, np.minimum(best, away)
    return found


at_station = region_of(stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7)
residents, served = np.zeros(len(regions)), np.zeros(len(regions))
summary, wrong_centres, tile_count = json.load(open(f"{folder}/tiles/tiles.json")), 0, 0
for group in ("coarse", "split"):
    for part in summary["groups"][group]["parts"]:
        _, tiles = read_container(f"{folder}/tiles/{part['file']}")
        cells = tiles["h3_low"].astype(np.uint64) | (tiles["h3_high"].astype(np.uint64) << np.uint64(32))
        true = np.array([h3.cell_to_latlng(h3.int_to_str(int(cell))) for cell in cells])
        wrong_centres += int((np.abs(true[:, 0] * 1e7 - tiles["latitude_e7"]) > 1).sum() + (np.abs(true[:, 1] * 1e7 - tiles["longitude_e7"]) > 1).sum())
        tile_count += len(cells)
        starts, nearest = tiles["access_offsets"][:-1], np.full(len(tiles["access_offsets"]) - 1, 65535, dtype=np.uint32)
        listed = np.diff(tiles["access_offsets"].astype(np.int64)) > 0      # on an island without a stop the list is empty
        nearest[listed] = np.minimum.reduceat(tiles["access_seconds"], starts[listed])
        where = region_of(tiles["latitude_e7"] / 1e7, tiles["longitude_e7"] / 1e7)
        weight = tiles["population"].astype(float)
        if group == "coarse":          # residents of divided tiles are counted in their fine tiles
            residents += np.bincount(where, weight, len(regions))
            weight = np.where(weight < summary["least_residents"], weight, 0)
        served += np.bincount(where, weight * (nearest <= 600), len(regions))
departures, trains = {}, {}
for kind in KINDS:
    header, day = read_container(f"{folder}/built/service-day-{kind}.bin")
    with gzip.open(f"{folder}/built/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        rail = np.array([line.rstrip("\n").split("\t")[4] == "2" for line in handle][1:])
    first_hop = np.r_[0, np.cumsum(day["trip_hops"].astype(np.int64))[:-1]]
    start = np.r_[0, day["hop_arrival_station"][:-1]]
    start[first_hop] = day["trip_first_station"]
    departures[kind] = np.bincount(at_station[start], minlength=len(regions))
    trains[kind] = np.bincount(start[np.repeat(rail, day["trip_hops"])], minlength=len(names))
print(f"{'region':<22}{'residents':>11}{'stations':>9}" + "".join(f"{kind:>10}" for kind in KINDS) + f"{'per 1,000':>10}{'in 800 m':>9}")
for number, region in enumerate(regions):
    print(f"{region:<22}{residents[number]:>11,.0f}{(at_station == number).sum():>9,}" + "".join(f"{departures[kind][number]:>10,}" for kind in KINDS)
          + f"{departures['weekday'][number] / max(1, residents[number]) * 1000:>10.0f}{served[number] / max(1, residents[number]):>9.0%}")
print("\nbusiest train stations (departures):")
for station in np.argsort(-trains["weekday"])[:20]:
    print(f"  {names[station]:<40}" + "".join(f"{trains[kind][station]:>7,}" for kind in KINDS))
print(f"\ntiles not at the centre of their cell: {wrong_centres} of {tile_count:,}")
