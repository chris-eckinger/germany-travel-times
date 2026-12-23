"""Counts the tiles of a packed country that have neither residents nor a stop nearby, and those without any walk to a stop.

  python3 -I countries/british-isles/count_tiles.py <tiles folder of the package>
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

NEAR_SECONDS = 900                                   # 15 minutes, 1.2 km on foot
folder = sys.argv[1]
for name, group in json.load(open(f"{folder}/tiles.json"))["groups"].items():
    parts = [read_container(f"{folder}/{part['file']}")[1] for part in group["parts"]]
    people = np.concatenate([part["population"] for part in parts]).astype(np.int64)
    entries = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
    nearest = np.full(len(people), np.iinfo(np.int64).max)
    np.minimum.at(nearest, np.repeat(np.arange(len(people)), entries), np.concatenate([part["access_seconds"] for part in parts]).astype(np.int64))
    far, none = nearest > NEAR_SECONDS, entries == 0
    print(f"{name}: {len(people):,} tiles, {people.sum():,} residents; {int((people == 0).sum()):,} without residents, {int(((people == 0) & far).sum()):,} of them also without a stop within 15 minutes on foot; "
          f"{people[~far].sum() / people.sum():.1%} of the residents within 15 minutes; no walk to any stop: {int(none.sum()):,} tiles, {people[none].sum():,} residents")
