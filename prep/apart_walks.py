"""Walks that no path network of a link gives. link-stations.bin carries them, because the footpaths may be written later: link_countries.py and
walking/link_walking.py both end with add_apart_walks().

apart_*: two stops that a link keeps apart (kept_apart_there in link_countries.py): a coach stop of the first country and the train station beside it, both
in a third country, such as Malmö C between Germany and Norway. The walk is known from the links with that third country. With the third country switched
off nothing else holds it.

near_*: stops of one file inside the other country, far from the border, where the link has no paths: the coaches from Tromsø stop in Rovaniemi 20 m from
the bus station of the Finnish file, under a Norwegian name. Such a stop without a partner and without any walk gets the estimated walks to that country's
own stops near it, by the formula of web/countries.js (walksBetween; TECHNICAL-NOTES 14.8).
The same for two stops in a country that has no file at all. Real paths come first: a stop with any calculated walk in the link gets no estimated one, however
far the calculated walks reach, and where they lie in a third
country that is joined with one of the two, that country's links decide."""
import math
import os

import numpy as np

from container import read_container, write_container

LONGEST_METRES, DETOUR, EXTRA_SECONDS, METRES_PER_SECOND = 500, 1.2, 30, 4.8 / 3.6     # as footpathMetres and the others in web/settings.js


def estimated_seconds(latitude, longitude, latitudes, longitudes):
    """Of one place to many (degrees): seconds, or infinity beyond the reach."""
    metres = 111195 * np.hypot(latitudes - latitude, (longitudes - longitude) * math.cos(math.radians(latitude)))
    return np.where(metres * DETOUR + EXTRA_SECONDS * METRES_PER_SECOND <= LONGEST_METRES, np.ceil(EXTRA_SECONDS + metres * DETOUR / METRES_PER_SECOND - 1e-9), np.inf)


def add_apart_walks(link_folder):
    path, stations = f"{link_folder}/link-footpaths.bin", read_container(f"{link_folder}/link-stations.bin")[1]
    if not {"apart_first", "near_stop"} & set(stations) or not os.path.exists(path):
        return
    paths = read_container(path)[1]
    rows = {(one, other): seconds for one, other, seconds in zip(*(paths[name].tolist() for name in ("source", "target", "seconds")))}
    before, walked = len(rows), {code for pair in rows for code in pair}
    listed = lambda *names: zip(*(stations[name].tolist() for name in names)) if names[0] in stations else ()
    wanted = list(listed("apart_first", "apart_second", "apart_seconds")) + [row for row in listed("near_stop", "near_other", "near_seconds") if row[0] not in walked]
    for one, other, seconds in wanted:
        for pair in ((one, other), (other, one)):
            rows.setdefault(pair, seconds)
    if len(rows) > before:
        write_container(path, "link-footpaths", {"source": np.array([pair[0] for pair in rows], dtype="<i4"), "target": np.array([pair[1] for pair in rows], dtype="<i4"),
                        "seconds": np.array(list(rows.values()), dtype=paths["seconds"].dtype)}, True)
    print(f"walks that no path network of the link gives: {len(rows) - before} added")
