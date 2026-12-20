"""Check 5 of step 1 (TECHNICAL-NOTES 3.7 and 8): the tile shortcut against the exact rule, on a run of
checks/frankfurt_matrix.sh (every place of the run, from every other Frankfurt tile, 24 hours).

Usage: python3 -I checks/tile_shortcut.py [RUN, default "full"]
Targets: at least 95% of tile-hours within 2 minutes of the exact rule, mean difference under half a minute.
The difference is shortcut minus exact. Tile-hours where both say "no usable connection" (1440) do not occur in Frankfurt,
because the direct walk is always allowed.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frankfurt_compare import read_run  # noqa: E402

run = sys.argv[1] if len(sys.argv) > 1 else "full"
places, exact = read_run(run, "exact")
_, shortcut = read_run(run, "shortcut")
not_itself = np.ones(exact.shape, dtype=bool)
not_itself[np.arange(len(places)), places, :] = False
difference = (shortcut - exact)[not_itself]
exact_values = exact[not_itself]
within, mean = (np.abs(difference) <= 2).mean(), difference.mean()
print(f"{len(places)} places x 947 tiles x 24 hours = {len(difference):,} tile-hours")
print(f"within 2 minutes: {within:.2%} (target at least 95%) | mean difference {mean:+.3f} min (target under 0.5) | "
      f"mean absolute {np.abs(difference).mean():.3f} | shortcut higher {(difference > 0).mean():.1%}, lower {(difference < 0).mean():.1%} | "
      f"largest {difference.max():+d}, smallest {difference.min():+d}")
for label, keep in [("exact value under 30 min", exact_values < 30), ("30 to 60 min", (exact_values >= 30) & (exact_values < 60)),
                    ("60 to 90 min", (exact_values >= 60) & (exact_values < 90)), ("90 min and more", exact_values >= 90)]:
    print(f"  {label:<26} within 2 minutes {(np.abs(difference[keep]) <= 2).mean():.2%} | mean difference {difference[keep].mean():+.3f} | tile-hours {int(keep.sum()):,}")
hours = np.broadcast_to(np.arange(24), exact.shape)[not_itself]
for label, low, high in [("hours 0-4", 0, 5), ("hours 5-8", 5, 9), ("hours 9-19", 9, 20), ("hours 20-23", 20, 24)]:
    keep = (hours >= low) & (hours < high)
    print(f"  {label:<26} within 2 minutes {(np.abs(difference[keep]) <= 2).mean():.2%} | mean difference {difference[keep].mean():+.3f}")
passed = within >= 0.95 and abs(mean) < 0.5
print(("PASSED" if passed else "FAILED") + ": the shortcut against its two targets")
sys.exit(0 if passed else 1)
