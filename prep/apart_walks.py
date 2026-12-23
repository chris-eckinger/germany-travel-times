"""Walks between two stops that a link keeps apart (kept_apart_there in link_countries.py): a coach stop of the first country and the train station beside
it, both in a third country, such as Malmö C between Germany and Norway. The walk is known from the links with that third country. With the third country
switched off nothing else holds it, so it goes into this link's own footpaths. link-stations.bin carries it, because the footpaths may be written later:
link_countries.py and walking/link_walking.py both end with add_apart_walks()."""
import os

import numpy as np

from container import read_container, write_container


def add_apart_walks(link_folder):
    path, stations = f"{link_folder}/link-footpaths.bin", read_container(f"{link_folder}/link-stations.bin")[1]
    if "apart_first" not in stations or not os.path.exists(path):
        return
    paths = read_container(path)[1]
    rows = {(one, other): seconds for one, other, seconds in zip(*(paths[name].tolist() for name in ("source", "target", "seconds")))}
    before = len(rows)
    for one, other, seconds in zip(*(stations[name].tolist() for name in ("apart_first", "apart_second", "apart_seconds"))):
        for pair in ((one, other), (other, one)):
            rows.setdefault(pair, seconds)
    if len(rows) > before:
        write_container(path, "link-footpaths", {"source": np.array([pair[0] for pair in rows], dtype="<i4"), "target": np.array([pair[1] for pair in rows], dtype="<i4"),
                        "seconds": np.array(list(rows.values()), dtype=paths["seconds"].dtype)}, True)
    print(f"walks between stops kept apart in a third country: {len(rows) - before} added")
