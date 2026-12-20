"""Check 4 of step 1 (TECHNICAL-NOTES 8): the new engine's door-to-door values against the hourly matrix inside the old
Frankfurt map, for pairs of tiles that are under 90 minutes in both.

Usage: python3 -I checks/frankfurt_compare.py [RUN[:STATISTIC] ...] [--old-map FILE]
  RUN        a run of checks/frankfurt_matrix.sh (default "full"), read from checks/build/frankfurt/RUN-part-*.
  STATISTIC  which of the run's files to compare: exact (default), shortcut, every_minute, cut_at_90, old_statistic
             (engine/tile_matrix.c says what each one is).
With several runs, every run is compared on the places that all of them have, one line per run.
The first run decides PASSED or FAILED against the four targets.

What is compared. The old matrix holds, for origin tile o, destination tile d and hour h, the mean of the hour's four
15-minute windows of the median travel time o -> d over the window's departure minutes, more than 90 minutes counting as 90
(src/fra_access/render.py and routing.py of the old repository). The new value is the direction "to the place" with d as the
place, read at tile o. The difference is new minus old. The pair of a tile with itself is left out.
Rank agreement: for every place and hour, Spearman's rank correlation over the origin tiles that are under 90 minutes in both
(at least 30 tiles); per place the median over the hours; reported is the median over the places.
"""
import base64
import json
import os
import re
import sys
import zlib

import numpy as np

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUT = 90
TARGETS = "mean difference within ±1.5 min, median absolute difference ≤ 3 min, ≥ 80% within 5 min, rank agreement ≥ 0.9"


def read_old_map(path):
    """Returns (matrix [origin, destination, hour] in minutes, names, tile ids) from the old map's page."""
    html = open(path, encoding="utf-8").read()
    blob = re.search(r'<script type="text/plain" id="mblob">([^<]+)</script>', html).group(1)
    data = json.loads(re.search(r'\nconst D = (\{.*\});\n', html).group(1))
    count, hours, unit = data["meta"]["C"], data["meta"]["H"], data["meta"]["unit_min"]
    assert data["meta"]["cutoff"] == CUT and hours == 24
    raw = np.frombuffer(zlib.decompress(base64.b64decode(blob)), dtype=np.uint8).reshape(count, count, hours)
    matrix = np.cumsum(raw.astype(np.uint32), axis=2).astype(np.uint8).astype(np.int32) * unit    # undo the differences along the hours
    return matrix, data["names"], data["cells"]


def read_run(run, statistic, tile_count=948):
    """Returns (places, values [place, origin tile, hour]) of one run, places ascending."""
    places, blocks = [], []
    for part in range(3):
        prefix = os.path.join(project, "checks/build/frankfurt", f"{run}-part-{part}")
        part_places = [int(line) for line in open(prefix + ".places.txt").read().split()]
        values = np.fromfile(f"{prefix}.{statistic}.bin", dtype="<u2").reshape(-1, tile_count, 24)
        assert len(values) == len(part_places), f"{prefix}: the run is not complete"
        places += part_places
        blocks.append(values)
    order = np.argsort(places)
    return np.array(places)[order], np.concatenate(blocks)[order].astype(np.int32)


def average_ranks(values):
    _, inverse, counts = np.unique(values, return_inverse=True, return_counts=True)
    last = np.cumsum(counts)
    return (last - (counts - 1) / 2.0)[inverse]


def rank_agreement(new, old, both):
    """Per place: the median over the hours of Spearman's correlation over the origin tiles under 90 minutes in both."""
    per_place = []
    for place in range(new.shape[0]):
        per_hour = []
        for hour in range(24):
            keep = both[place, :, hour]
            if keep.sum() < 30:
                continue
            first, second = average_ranks(new[place, keep, hour]), average_ranks(old[place, keep, hour])
            if first.std() > 0 and second.std() > 0:
                per_hour.append(np.corrcoef(first, second)[0, 1])
        if per_hour:
            per_place.append(np.median(per_hour))
    return np.array(per_place)


def figures(new, old, places):
    """new, old: [place, origin tile, hour]. Returns the figures of the comparison as a dict."""
    not_itself = np.ones(new.shape, dtype=bool)
    not_itself[np.arange(len(places)), places, :] = False
    both = (new < CUT) & (old < CUT) & not_itself
    difference = (new - old)[both]
    ranks = rank_agreement(new, old, both)
    return {"pairs": int(both.sum()), "mean": float(difference.mean()), "median_absolute": float(np.median(np.abs(difference))),
            "within_5": float((np.abs(difference) <= 5).mean()), "rank": float(np.median(ranks)), "rank_tenth": float(np.percentile(ranks, 10)),
            "only_old": float(((old < CUT) & (new >= CUT) & not_itself).sum() / not_itself.sum()),
            "only_new": float(((old >= CUT) & (new < CUT) & not_itself).sum() / not_itself.sum()),
            "both_share": float(both.sum() / not_itself.sum())}


def passes(result):
    return abs(result["mean"]) <= 1.5 and result["median_absolute"] <= 3 and result["within_5"] >= 0.8 and result["rank"] >= 0.9


def line(label, result):
    return (f"{label:<44} mean {result['mean']:+5.2f} | median abs {result['median_absolute']:4.1f} | within 5 min {result['within_5']:6.1%} | "
            f"rank {result['rank']:.3f} (10th pct {result['rank_tenth']:.3f}) | pair-hours {result['pairs']:>10,} | "
            f"under 90 only old {result['only_old']:5.1%}, only new {result['only_new']:5.1%}")


if __name__ == "__main__":
    arguments, old_map = sys.argv[1:], "../old-frankfurt-repository/artifacts/map.html"
    if "--old-map" in arguments:
        position = arguments.index("--old-map")
        old_map = arguments[position + 1]
        del arguments[position:position + 2]
    runs = [(argument.split(":") + ["exact"])[:2] for argument in (arguments or ["full"])]
    old_matrix, _, _ = read_old_map(old_map)
    loaded = [read_run(run, statistic) for run, statistic in runs]
    common = loaded[0][0]
    for places, _ in loaded[1:]:
        common = np.intersect1d(common, places)
    old = np.transpose(old_matrix[:, common, :], (1, 0, 2))             # [place, origin tile, hour]
    print(f"old map: {old_map}; {len(common)} places, each from 947 other tiles, 24 hours; targets: {TARGETS}")
    first_result = None
    for (run, statistic), (places, values) in zip(runs, loaded):
        result = figures(values[np.isin(places, common)], old, common)
        first_result = first_result or result
        print(line(f"{run}:{statistic}", result))
    if len(runs) == 1:
        new = loaded[0][1][np.isin(loaded[0][0], common)]
        not_itself = np.ones(new.shape, dtype=bool)
        not_itself[np.arange(len(common)), common, :] = False
        both = (new < CUT) & (old < CUT) & not_itself
        for label, hours in [("hours 0-4", range(0, 5)), ("hours 5-8", range(5, 9)), ("hours 9-15", range(9, 16)), ("hours 16-19", range(16, 20)), ("hours 20-23", range(20, 24))]:
            keep = np.zeros(new.shape, dtype=bool)
            keep[:, :, list(hours)] = True
            difference = (new - old)[both & keep]
            print(f"  {label:<12} mean {difference.mean():+5.2f} | median abs {np.median(np.abs(difference)):4.1f} | within 5 min {(np.abs(difference) <= 5).mean():6.1%} | pair-hours {len(difference):,}")
        for low, high in [(0, 20), (20, 40), (40, 60), (60, 90)]:
            difference = (new - old)[both & (old >= low) & (old < high)]
            print(f"  old value {low:>2}-{high:<2} min  mean {difference.mean():+5.2f} | median abs {np.median(np.abs(difference)):4.1f} | within 5 min {(np.abs(difference) <= 5).mean():6.1%} | pair-hours {len(difference):,}")
    print(("PASSED" if passes(first_result) else "FAILED") + f": {runs[0][0]}:{runs[0][1]} against the four targets")
    sys.exit(0 if passes(first_result) else 1)
