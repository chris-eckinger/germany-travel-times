"""How far the hour changes the map (idea 34): python3 -I now_or_average.py TABLE PLACES TILES. TABLE: u16 minutes, place x tile x 24 hours."""
import sys, numpy as np
table = np.fromfile(sys.argv[1], "<u2").reshape(int(sys.argv[2]), int(sys.argv[3]), 24).astype(float)
weights = np.zeros(24); weights[6:10] = 2 / 5 / 4; weights[10:16] = 1 / 5 / 6; weights[16:20] = 2 / 5 / 4    # "Overall" of the page
by_day = (table * weights).sum(2); borders = [30.5, 60.5, 120.5, 360.5]; near = by_day <= 180; group = np.digitize(by_day, borders)
for hour in range(24):
    now = table[:, :, hour]
    print(f"{hour:2}: other hue {100 * (np.digitize(now, borders) != group)[near].mean():.0f}%, over 6 h {100 * (now > 360)[near].mean():.0f}%, longer by {np.median((now - by_day)[near]):.0f} min (median)")
