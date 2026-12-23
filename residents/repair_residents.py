"""Residents per tile, counted by the census instead of estimated. A library: replace_residents.py writes the result into the page.

Why: Kontur Population, the source so far, puts people into harbours, airports and industrial areas next to dense towns.
How: the census says how many people live in each square of 1 km. Within a square they are shared out among our tiles by what Kontur says there
(by area where Kontur has nobody). Then each country is scaled to the total it has today, so that totals stay and nobody is lost.
A country no census covers keeps its figures (Iceland), and so does the north of Cyprus. Germany is not touched: it has its census in squares of 100 m.
Sources and licences: residents/README.md.
"""
import multiprocessing
import os
import sys

import h3.api.basic_int as h3
import numpy as np

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
from container import read_container

# A country's code in the census is the code countries.json gives it for the address search, apart from these. "Ireland" on the page is the whole island.
OTHER_CODES = {"gb": {"UK"}, "gr": {"EL"}, "ie": {"IE", "UK"}}
# Countries whose offices tie their part of the census to conditions of their own stay with Kontur. None does (README.md, "Conditions of single countries").
LEFT_AT_KONTUR = set()
PARTLY_COUNTED = {"cy"}                  # the census left out a part of the country: tiles outside its squares keep their figure
WHOLE_COUNTRY = 0.8                      # less of a country's residents than this on our tiles: only a region of it is on the page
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


def read_squares(path):
    streams = read_container(path)[1]
    whole_numbers = {name: np.cumsum(streams[name].astype(np.int64)) for name in ("north_km", "east_km", "uk_north_km", "uk_east_km")}
    codes = np.array(bytes(streams["codes"]).decode().split(" "))
    return {"code": np.r_[codes[streams["code"]], np.full(len(streams["uk_people"]), "UK")], "british": np.r_[np.zeros(len(streams["code"]), bool), np.ones(len(streams["uk_people"]), bool)],
            "people": np.r_[streams["people"].astype(float), streams["uk_people"].astype(float)],
            "north": 1000.0 * np.r_[whole_numbers["north_km"], whole_numbers["uk_north_km"]], "east": 1000.0 * np.r_[whole_numbers["east_km"], whole_numbers["uk_east_km"]]}


def repair(page, search_codes, squares):
    """page: country -> (ids of its large tiles, residents by Kontur). Returns country -> residents by the census in the same order, and country -> facts."""
    names = list(page)
    codes = {country: OTHER_CODES.get(search_codes[country], {search_codes[country].upper()}) for country in names}
    tiles, now = (np.concatenate([page[country][column] for country in names]) for column in (0, 1))
    owner = np.repeat(np.arange(len(names)), [len(page[country][0]) for country in names])
    order = np.argsort(tiles)
    tiles, now, owner = tiles[order], now[order].astype(float), owner[order]
    assert (tiles[1:] > tiles[:-1]).all(), "a tile belongs to two countries"

    def place(wanted):
        at = np.minimum(np.searchsorted(tiles, wanted), len(tiles) - 1)
        return np.where(tiles[at] == wanted, at, -1)

    # --- the squares of our countries, and which part of each lies in which tile ---
    live = set().union(*(codes[country] for country in names if search_codes[country] not in LEFT_AT_KONTUR))
    kinds, kind = np.unique(squares["code"], return_inverse=True)
    ours = np.array([bool(set(value.split("-")) & live) for value in kinds])[kind]
    chosen = {name: values[ours] for name, values in squares.items()}
    people, kind, count = chosen["people"], kind[ours], int(ours.sum())
    jobs = []
    for british in (False, True):
        of_grid = np.flatnonzero(chosen["british"] == british)              # one unbroken row for each grid
        jobs += [(british, int(part[0]), chosen["east"][part], chosen["north"][part]) for part in (of_grid[start:start + 5000] for start in range(0, len(of_grid), 5000))]
    with multiprocessing.Pool() as pool:
        square, cell, share = (np.concatenate(part) for part in zip(*pool.imap(overlaps, jobs)))
        near = place(np.concatenate(pool.map(neighbours, np.array_split(tiles, 200))).ravel()).reshape(-1, 7)
    near[near < 0] = len(tiles)
    at = place(cell)
    here = at >= 0
    # Of which countries is the whole on the page? (Of Italy only a region is, so its squares at the border give us only the part of their area that is ours.)
    touched = np.bincount(square, here, count) > 0
    on_page, in_census = (np.bincount(kind, people * chosen_squares, len(kinds)) for chosen_squares in (touched, 1))
    whole_ones = {code for code in live if code in kinds and on_page[kinds == code][0] >= WHOLE_COUNTRY * in_census[kinds == code][0]}
    complete = np.array([set(value.split("-")) <= whole_ones for value in kinds])[kind]

    # --- share out ---
    weight = np.where(here, share * now[at], 0)
    empty = np.bincount(square, weight, count)[square] == 0
    weight = np.where(empty & here, share, weight)
    total = np.bincount(square, weight, count)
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
    print("only a region on the page: " + (", ".join(sorted(code for code in live - whole_ones if code in kinds)) or "none") + "; not in the census: " + (", ".join(sorted(live - set(kinds))) or "none"))

    # --- to today's totals, in whole numbers ---
    repaired, facts = np.zeros(len(tiles), dtype=np.int64), {}
    for number, country in enumerate(names):
        mine = owner == number
        today, stays = int(now[mine].sum()), counted[mine].sum() == 0 or search_codes[country] in LEFT_AT_KONTUR
        keep = mine if stays else mine & ~covered if search_codes[country] in PARTLY_COUNTED else np.zeros(len(tiles), bool)
        repaired[keep] = now[keep]
        if not stays:
            change, wanted = mine & ~keep, today - int(now[keep].sum())
            repaired[change] = whole(counted[change] * (wanted / counted[change].sum()), wanted)
        assert repaired[mine].sum() == today
        facts[country] = {"residents": today, "census": round(counted[mine].sum()), "kept": int(now[keep].sum()), "by_census": not stays, "british": bool("UK" in codes[country])}
    around = lambda values: np.r_[values, 0][near].sum(1)      # a tile and its six neighbours, about 5 km²
    before, after = around(now), around(repaired)
    print(f"{'':22}{'residents':>12} {'census':>12} {'misplaced':>9}   {'far too many':>12} {'far too few':>12}   (neighbourhoods of 5 km²: three times too many or too few, and off by more than 1,500)")
    for number, country in enumerate(names):
        mine, size = owner == number, facts[country]
        hot = mine & (before > 3 * after) & (before - after > 1500) & (now > repaired)
        cold = mine & (after > 3 * before) & (after - before > 1500) & (repaired > now)
        size.update(misplaced_share=round(float(np.abs(before - after)[mine & (near < len(tiles)).all(1)].sum() / 14 / now[mine].sum()), 4), far_too_many=int((now - repaired)[hot].sum()), far_too_few=int((repaired - now)[cold].sum()))
        print(f"{country:22}{size['residents']:12,} {size['census']:12,} {size['misplaced_share']:9.1%}   {size['far_too_many']:12,} {size['far_too_few']:12,}" + ("" if size["by_census"] else "   stays with Kontur"))
    return {country: repaired[place(page[country][0])] for country in names}, facts
