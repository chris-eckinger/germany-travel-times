"""Where the differences to the old Frankfurt map sit: a look for signs of a defect (a direction mix-up, an offset, tiles or
hours that are far off) and for clustering on particular tiles, which would point to the timetable rather than the method.

Usage: python3 -I checks/frankfurt_differences.py [RUN[:STATISTIC], default "full:exact"] [--old-map FILE]
Same data and same sign as checks/frankfurt_compare.py: new minus old, pairs under 90 minutes in both, a tile with itself left out.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frankfurt_compare import CUT, read_old_map, read_run  # noqa: E402

arguments, old_map = sys.argv[1:], "../old-frankfurt-repository/artifacts/map.html"
if "--old-map" in arguments:
    position = arguments.index("--old-map")
    old_map = arguments[position + 1]
    del arguments[position:position + 2]
run, statistic = ((arguments[0] if arguments else "full").split(":") + ["exact"])[:2]
old_matrix, names, _ = read_old_map(old_map)
places, new = read_run(run, statistic)
old = np.transpose(old_matrix[:, places, :], (1, 0, 2))                    # [place, origin tile, hour]
not_itself = np.ones(new.shape, dtype=bool)
not_itself[np.arange(len(places)), places, :] = False
both = (new < CUT) & (old < CUT) & not_itself
difference = np.where(both, new - old, 0).astype(np.float64)
values = (new - old)[both]
print(f"{run}:{statistic}, {len(places)} places, {both.sum():,} pair-hours under 90 minutes in both")

print("\n1. Direction. If origin and destination were swapped, the old matrix read the other way round would fit better.")
if len(places) == new.shape[1]:
    swapped = np.transpose(old_matrix, (0, 1, 2))                          # [origin as place index, destination as tile, hour]
    both_swapped = (new < CUT) & (swapped < CUT) & not_itself
    wrong = (new - swapped)[both_swapped]
    print(f"   as compared:   median absolute difference {np.median(np.abs(values)):.1f}, within 5 min {(np.abs(values) <= 5).mean():.1%}, mean absolute {np.abs(values).mean():.2f}")
    print(f"   old swapped:   median absolute difference {np.median(np.abs(wrong)):.1f}, within 5 min {(np.abs(wrong) <= 5).mean():.1%}, mean absolute {np.abs(wrong).mean():.2f}")
else:
    print("   needs a run with all places")

print("\n2. Spread of the differences (minutes, new minus old)")
print("   percentiles 1, 5, 25, 50, 75, 95, 99:", " ".join(f"{value:+.0f}" for value in np.percentile(values, [1, 5, 25, 50, 75, 95, 99])))
for limit in (10, 20, 30):
    print(f"   new more than {limit} min faster: {(values < -limit).mean():.2%} | more than {limit} min slower: {(values > limit).mean():.2%}")

print("\n3. By hour of the day: mean difference, share within 5 minutes, pair-hours")
for hour in range(24):
    hour_values = (new - old)[:, :, hour][both[:, :, hour]]
    print(f"   {hour:02d}h  {hour_values.mean():+5.2f}  {(np.abs(hour_values) <= 5).mean():6.1%}  {len(hour_values):>9,}")

print("\n4. By tile. Mean difference per place (as destination) and per origin tile, over their pair-hours.")
count_place, count_origin = both.sum(axis=(1, 2)), both.sum(axis=(0, 2))
mean_place = difference.sum(axis=(1, 2)) / np.maximum(count_place, 1)
mean_origin = difference.sum(axis=(0, 2)) / np.maximum(count_origin, 1)
for label, means, counts in [("places ", mean_place, count_place), ("origins", mean_origin, count_origin)]:
    kept = means[counts >= 500]
    print(f"   {label}: {len(kept)} tiles with at least 500 pair-hours; percentiles 5, 25, 50, 75, 95 of the mean difference: "
          + " ".join(f"{value:+.1f}" for value in np.percentile(kept, [5, 25, 50, 75, 95]))
          + f"; within ±2 min: {(np.abs(kept) <= 2).mean():.0%}; beyond ±5 min: {(np.abs(kept) > 5).mean():.0%}")
# how much of the squared difference is carried by the tiles with the largest mean differences
squared_origin = (difference ** 2).sum(axis=(0, 2))
order = np.argsort(-squared_origin)
print(f"   the 10% of origin tiles with the largest squared differences carry {squared_origin[order[:len(order) // 10]].sum() / squared_origin.sum():.0%} of all squared differences "
      f"(and {count_origin[order[:len(order) // 10]].sum() / count_origin.sum():.0%} of the pair-hours)")
print("   places with the largest mean difference (tile, name in the old map, mean difference, pair-hours):")
ranked = [index for index in np.argsort(-np.abs(mean_place)) if count_place[index] >= 500][:12]
for index in ranked:
    print(f"     tile {places[index]:>3}  {str(names[places[index]])[:50]:<50}  {mean_place[index]:+6.1f}  {count_place[index]:>7,}")
print("   origin tiles with the largest mean difference:")
ranked = [index for index in np.argsort(-np.abs(mean_origin)) if count_origin[index] >= 500][:12]
for index in ranked:
    print(f"     tile {index:>3}  {str(names[index])[:50]:<50}  {mean_origin[index]:+6.1f}  {count_origin[index]:>7,}")

print("\n5. After taking out each tile's own mean difference (as place and as origin), what is left")
if len(places) == new.shape[1]:
    residual = (new - old) - mean_place[:, None, None] - mean_origin[None, :, None] + values.mean()
    residual_values = residual[both]
    print(f"   median absolute difference {np.median(np.abs(residual_values)):.1f} (before {np.median(np.abs(values)):.1f}); within 5 min {(np.abs(residual_values) <= 5).mean():.1%} (before {(np.abs(values) <= 5).mean():.1%})")
else:
    print("   needs a run with all places")
