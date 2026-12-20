"""Counts what checks/place_coverage.mjs wrote: per kind of day the tiles and residents without a connection in any hour,
and the residents whose mean over the 24 hours is above 12 hours (those without any connection included).

  python3 -I checks/place_coverage_count.py <output prefix> [<output prefix> ...]

Residents per tile come from data/work/tile-population.bin (written by package_site.py).
"""
import os
import sys

import numpy as np

REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
from container import read_container

population = read_container(os.path.join(REPOSITORY, "data", "work", "tile-population.bin"))[1]["population"].astype(np.int64)
for prefix in sys.argv[1:]:
    print(prefix)
    for kind in ("weekday", "friday", "saturday", "sunday"):
        minutes = np.fromfile(f"{prefix}-{kind}.u16", dtype="<u2").reshape(-1, 24)
        assert len(minutes) == len(population)
        none = (minutes >= 1440).all(axis=1)
        above = minutes.mean(axis=1) > 720
        print(f"  {kind:<8} no connection in any hour: {int(none.sum()):>7,} tiles, {int(population[none].sum()):>10,} residents"
              f" | mean above 12 h: {int(above.sum()):>7,} tiles, {int(population[above].sum()):>10,} residents")
