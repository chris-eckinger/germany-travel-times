"""Residents per tile for every country on the page, counted by the census instead of estimated. Changes nothing: it writes a proposal.

  python3 -I residents/repair_residents.py <site folder, e.g. docs> <ESTAT_Census_2021_V3.parquet> <uk_residential_population_2021.tif> <output folder>

Why: Kontur Population, the source so far, puts people into harbours, airports and industrial areas next to dense towns.
How: the census says how many people live in each square of 1 km. Within a square they are shared out among our tiles by what Kontur says there
(by area where Kontur has nobody). Then each country is scaled to the total it has today, so that totals stay and nobody is lost.
A tile that no census covers keeps its figure (Iceland, the north of Cyprus). Germany is not touched: it has its census in squares of 100 m.
Written: <country>.npz (coarse_h3, coarse, split_h3, split: residents in whole numbers, in the order of the page's files), sizes.json.
Needs numpy, h3, duckdb, pillow; two minutes on four processors. Sources and licences: residents/README.md.
"""
import json
import multiprocessing
import os
import sys

import duckdb
import h3.api.basic_int as h3
import numpy as np
from PIL import Image

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
from container import read_container

CODES = {"luxembourg": "LU", "netherlands": "NL", "denmark": "DK", "belgium": "BE", "czechia": "CZ", "slovakia": "SK", "slovenia": "SI", "ireland": "IE", "finland": "FI", "estonia": "EE",
         "latvia": "LV", "lithuania": "LT", "cyprus": "CY", "sweden": "SE", "norway": "NO", "france": "FR", "spain": "ES", "great-britain": "UK", "south-tyrol-trentino": "IT", "iceland": "IS"}
POINTS = np.arange(10) * 100 + 50.0      # ten by ten points stand for the area of a square


def german_function():
    """package_site.py has the projection of the European grid; it is read from there, as importing the file needs the site's settings."""
    text, names = open(os.path.join(REPOSITORY, "package_site.py")).read(), {"np": np}
    exec(text[text.index("def census_to_latitude_longitude"):text.index("def read_tiles")], names)
    return names["census_to_latitude_longitude"]


def british_to_latitude_longitude(easting, northing):
    """British National Grid (EPSG:27700) to WGS 84: inverse transverse Mercator on Airy 1830, then the seven-parameter shift (Ordnance Survey, about 5 m)."""
    a, b, scale, origin, meridian = 6377563.396, 6356256.909, .9996012717, np.radians(49.0), np.radians(-2.0)
    e2, n, north = 1 - b * b / a / a, (a - b) / (a + b), northing + 100000.0
    phi = north / (a * scale) + origin
    for _ in range(12):
        d, s = phi - origin, phi + origin
        arc = b * scale * ((1 + n + 1.25 * n**2 + 1.25 * n**3) * d - (3 * n + 3 * n**2 + 21 / 8 * n**3) * np.sin(d) * np.cos(s) + 15 / 8 * (n**2 + n**3) * np.sin(2 * d) * np.cos(2 * s) - 35 / 24 * n**3 * np.sin(3 * d) * np.cos(3 * s))
        phi = phi + (north - arc) / (a * scale)
    v, r = a * scale / np.sqrt(1 - e2 * np.sin(phi)**2), a * scale * (1 - e2) / (1 - e2 * np.sin(phi)**2)**1.5
    q, t, sec, d = v / r - 1, np.tan(phi), 1 / np.cos(phi), easting - 400000.0
    latitude = phi - t / (2 * r * v) * d**2 + t / (24 * r * v**3) * (5 + 3 * t**2 + q - 9 * t**2 * q) * d**4 - t / (720 * r * v**5) * (61 + 90 * t**2 + 45 * t**4) * d**6
    longitude = meridian + sec / v * d - sec / (6 * v**3) * (v / r + 2 * t**2) * d**3 + sec / (120 * v**5) * (5 + 28 * t**2 + 24 * t**4) * d**5
    v = a / np.sqrt(1 - e2 * np.sin(latitude)**2)
    x, y, z = v * np.cos(latitude) * np.cos(longitude), v * np.cos(latitude) * np.sin(longitude), (1 - e2) * v * np.sin(latitude)
    s, rx, ry, rz = 1 - 20.4894e-6, *(np.radians(value / 3600) for value in (.1502, .2470, .8421))
    x, y, z = 446.448 + s * x - rz * y + ry * z, -125.157 + rz * x + s * y - rx * z, 542.060 - ry * x + rx * y + s * z
    f, flat = 1 / 298.257223563, np.hypot(x, y)
    e2 = f * (2 - f)
    phi = np.arctan2(z, flat * (1 - e2))
    for _ in range(5):
        phi = np.arctan2(z + e2 * 6378137.0 / np.sqrt(1 - e2 * np.sin(phi)**2) * np.sin(phi), flat)
    return np.degrees(phi), np.degrees(np.arctan2(y, x))


def overlaps(job):
    """square, tile, share: which part of each square (given by its south-west corner) lies in which coarse tile"""
    british, first, easting, northing = job
    y, x = np.meshgrid(POINTS, POINTS)
    latitude, longitude = (british_to_latitude_longitude if british else german_function())((easting[:, None] + x.ravel()).ravel(), (northing[:, None] + y.ravel()).ravel())
    tile = np.fromiter((h3.latlng_to_cell(*place, 8) for place in zip(latitude.tolist(), longitude.tolist())), dtype=np.uint64)
    square = np.repeat(np.arange(len(easting)), 100)
    order = np.lexsort((tile, square))
    square, tile = square[order], tile[order]
    start = np.flatnonzero(np.r_[True, (square[1:] != square[:-1]) | (tile[1:] != tile[:-1])])
    return square[start] + first, tile[start], np.diff(np.r_[start, len(square)]) / 100


def neighbours(tiles):
    found = np.zeros((len(tiles), 7), dtype=np.uint64)
    for row, tile in enumerate(tiles.tolist()):
        around = h3.grid_disk(tile, 1)
        found[row, :len(around)] = around
    return found


def whole(values, total):
    """whole numbers that add up to the total: rounded down, the largest remainders one more"""
    down = np.floor(values).astype(np.int64)
    down[np.argsort(down - values, kind="stable")[:total - down.sum()]] += 1
    assert down.sum() == total
    return down


def main(site, census_path, british_path, output):
    os.makedirs(output, exist_ok=True)
    countries, page = json.load(open(f"{site}/countries.json"))["countries"], {}
    for country, entry in countries.items():
        for group in ("coarse", "split"):
            parts = [read_container(f"{site}/{part['file']['file']}")[1] for part in entry["tiles"][group]["parts"]]
            page[country, group] = [np.concatenate(column) for column in zip(*((part["h3_high"].astype(np.uint64) << np.uint64(32) | part["h3_low"].astype(np.uint64), part["population"].astype(np.int64)) for part in parts))]
    names = list(countries)
    tiles, now = (np.concatenate([page[country, "coarse"][column] for country in names]) for column in (0, 1))
    owner = np.repeat(np.arange(len(names)), [len(page[country, "coarse"][0]) for country in names])
    order = np.argsort(tiles)
    tiles, now, owner = tiles[order], now[order].astype(float), owner[order]
    assert (tiles[1:] > tiles[:-1]).all(), "a tile belongs to two countries"

    def place(wanted):
        at = np.minimum(np.searchsorted(tiles, wanted), len(tiles) - 1)
        return np.where(tiles[at] == wanted, at, -1)

    # --- the squares ---
    live = {CODES[country] for country in names}
    rows = duckdb.connect().execute("select GRD_ID, CNTR_ID, T from read_parquet(?) where GRD_ID like 'CRS%' and (T > 0 or CNTR_ID = 'CY')", [census_path]).fetchnumpy()
    code = rows["CNTR_ID"].astype(str)
    kinds, kind = np.unique(code, return_inverse=True)
    ours, all_ours = (np.array([test(set(value.split("-"))) for value in kinds])[kind] for test in (lambda parts: bool(parts & live), lambda parts: parts <= live - {"IT"}))      # of Italy only one region is on the page
    name, people = rows["GRD_ID"].astype(str)[ours], rows["T"].astype(float)[ours]
    corner = np.array([value.rsplit("N", 1)[1].split("E") for value in name.tolist()], dtype=float)
    image = Image.open(british_path)
    grid, (size, _, _), (_, _, _, west, north, _) = np.array(image).astype(float), image.tag_v2[33550], image.tag_v2[33922]
    assert size == 1000
    line, column = np.nonzero(np.where(np.isfinite(grid), grid, 0) > 0) if "great-britain" in names else (np.zeros(0, int),) * 2
    european = len(people)
    jobs = [(False, start, corner[start:start + 5000, 1], corner[start:start + 5000, 0]) for start in range(0, european, 5000)]
    jobs += [(True, european + start, west + 1000 * column[start:start + 5000], north - 1000 * (line[start:start + 5000] + 1)) for start in range(0, len(line), 5000)]
    people, complete = np.r_[people, grid[line, column]], np.r_[all_ours[ours], np.ones(len(line), bool)]
    with multiprocessing.Pool() as pool:
        square, cell, share = (np.concatenate(part) for part in zip(*pool.imap(overlaps, jobs)))
        near = place(np.concatenate(pool.map(neighbours, np.array_split(tiles, 200))).ravel()).reshape(-1, 7)
    near[near < 0] = len(tiles)
    at = place(cell)
    here = at >= 0

    # --- share out ---
    count = len(people)
    weight = np.where(here, share * now[at], 0)
    empty = np.bincount(square, weight, count)[square] == 0
    weight = np.where(empty & here, share, weight)
    total = np.bincount(square, weight, count)
    # a square shared with a country (or a region of Italy) that is not on the page: only the part of its area that is ours
    part = np.where(complete, 1, np.bincount(square, np.where(here, share, 0), count))
    fits = here & (weight > 0)
    counted = np.bincount(at[fits], weight[fits] / total[square[fits]] * (people * part)[square[fits]], len(tiles))
    covered = np.zeros(len(tiles), bool)
    covered[at[here]] = True
    # a square without any tile (rock, shore): its people go to the nearest tile, up to three tiles away; farther ones are areas not on the page
    moved = left = 0
    lonely = np.flatnonzero((total == 0) & complete & (people > 0))
    for index, first in zip(lonely.tolist(), np.searchsorted(square, lonely).tolist()):
        for distance in (1, 2, 3):
            choice = place(np.array(h3.grid_ring(int(cell[first]), distance), dtype=np.uint64))
            choice = choice[choice >= 0]
            if len(choice):
                counted[choice[np.argmax(now[choice])]] += people[index]
                moved += people[index]
                break
        else:
            left += people[index]
    print(f"squares {count:,}; people of squares without a tile: {moved:,.0f} moved to the nearest tile, {left:,.0f} in areas that are not on the page (Canaries, Svalbard, ...)")

    # --- to today's totals, in whole numbers ---
    repaired, sizes = np.zeros(len(tiles)), {}
    for number, country in enumerate(names):
        mine, today = owner == number, int(now[owner == number].sum())
        keep = mine & ~covered if country == "cyprus" else mine if counted[mine].sum() == 0 else np.zeros(len(tiles), bool)
        repaired[keep] = now[keep]
        if not keep[mine].all():
            change = mine & ~keep
            wanted = today - int(now[keep].sum())
            repaired[change] = whole(counted[change] * (wanted / counted[change].sum()), wanted)
        sizes[country] = {"residents": today, "census": round(counted[mine].sum()), "kept_without_census": int(now[keep].sum())}
        assert repaired[mine].sum() == today
    around = lambda values: np.r_[values, 0][near].sum(1)      # a tile and its six neighbours, about 5 km²
    before, after = around(now), around(repaired)
    print(f"{'':22}{'residents':>12} {'census':>12} {'misplaced':>9}   {'far too many':>12} {'far too few':>12}   (neighbourhoods of 5 km²: three times too many or too few, and off by more than 1,500)")
    for number, country in enumerate(names):
        mine, size = owner == number, sizes[country]
        hot = mine & (before > 3 * after) & (before - after > 1500) & (now > repaired)
        cold = mine & (after > 3 * before) & (after - before > 1500) & (repaired > now)
        size.update(misplaced_share=round(float(np.abs(before - after)[mine & (near < len(tiles)).all(1)].sum() / 14 / now[mine].sum()), 4), far_too_many=int((now - repaired)[hot].sum()), far_too_few=int((repaired - now)[cold].sum()))
        print(f"{country:22}{size['residents']:12,} {size['census']:12,} {size['misplaced_share']:9.1%}   {size['far_too_many']:12,} {size['far_too_few']:12,}")
        coarse, split = page[country, "coarse"][0], page[country, "split"][0]
        new = repaired[place(coarse)].astype(np.int64)
        parents = np.fromiter((h3.cell_to_parent(int(tile), 8) for tile in split), dtype=np.uint64, count=len(split))
        middle = np.fromiter((h3.cell_to_center_child(int(tile), 9) for tile in np.unique(parents)), dtype=np.uint64)
        # shared out as make_country_tiles.py does: evenly, what is left over first to the middle, then in the order of the ids
        ranking = np.lexsort((split, ~np.isin(split, middle), parents))
        rank = np.zeros(len(split), dtype=np.int64)
        rank[ranking] = np.arange(len(split)) - np.searchsorted(parents[ranking], parents[ranking])
        people_there = repaired[place(parents)].astype(np.int64)
        fine = people_there // 7 + (rank < people_there % 7)
        old, had = page[country, "split"][1], now[place(parents)].astype(np.int64)
        same = float((had // 7 + (rank < had % 7) == old).mean())      # the same rule must give today's files from today's figures
        assert same > .999, (country, same)
        np.savez_compressed(f"{output}/{country}.npz", coarse_h3=coarse, coarse=new.astype("<u4"), split_h3=split, split=fine.astype("<u4"))
    json.dump(sizes, open(f"{output}/sizes.json", "w"), indent=1)


if __name__ == "__main__":
    main(*sys.argv[1:5])
