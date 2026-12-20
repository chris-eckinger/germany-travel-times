# Compare whole-day travel times to 16 test places between day types (population-weighted over stations).
import sys, numpy as np
days_dir = sys.argv[1]
names = open(f"{days_dir}/station_names.txt", encoding="utf-8").read().split("\n")
coordinates = np.fromfile(f"{days_dir}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
weights = np.fromfile(f"{days_dir}/station_weights.bin", dtype=np.float64)
targets = [line.split("\t") for line in open(f"{days_dir}/targets.txt", encoding="utf-8").read().strip().split("\n")]
station_count = len(weights)
CAP = 1440
def load(label, target): return np.fromfile(f"{days_dir}/out/{label}_{target}.bin", dtype=np.uint16).reshape(station_count, 24).astype(np.int32)
def distance_km(target):
    lat0, lon0 = coordinates[target]
    dx = (coordinates[:, 1] - lon0) * 111.320 * np.cos(np.radians(lat0)); dy = (coordinates[:, 0] - lat0) * 110.574
    return np.hypot(dx, dy)
BANDS = {"night 00-05": range(0, 6), "day 06-19": range(6, 20), "evening 20-23": range(20, 24)}
RINGS = {"within 30 km": (0, 30), "30-150 km": (30, 150), "beyond 150 km": (150, 5000)}
def weighted_quantile(values, w, q):
    order = np.argsort(values); cumulative = np.cumsum(w[order]); return values[order][np.searchsorted(cumulative, q * cumulative[-1])]
def summarize(other_label, base_label="tue", group=None):
    rows = {}
    for ring_name, (low, high) in RINGS.items():
        for band_name, hours in BANDS.items():
            base_all, other_all, w_all = [], [], []
            for target, kind, name in targets:
                if group and kind != group: continue
                target = int(target); d = distance_km(target); mask = (d >= low) & (d < high) & (weights > 0)
                base = load(base_label, target)[mask][:, list(hours)]; other = load(other_label, target)[mask][:, list(hours)]
                w = np.repeat(weights[mask][:, None], len(hours), axis=1)
                base_all.append(base.ravel()); other_all.append(other.ravel()); w_all.append(w.ravel())
            base = np.concatenate(base_all); other = np.concatenate(other_all); w = np.concatenate(w_all)
            usable = (base < 720) | (other < 720)                       # at least one of the two days offers a trip under 12 h
            base, other, w = base[usable], other[usable], w[usable]; total = w.sum(); difference = other - base
            rows[(ring_name, band_name)] = dict(
                median_base=weighted_quantile(base, w, 0.5), median_other=weighted_quantile(other, w, 0.5),
                median_absolute_difference=weighted_quantile(np.abs(difference), w, 0.5),
                longer_10=w[difference > 10].sum() / total, longer_30=w[difference > 30].sum() / total,
                shorter_10=w[difference < -10].sum() / total, differs_5=w[np.abs(difference) > 5].sum() / total,
                lost=w[(base < 720) & (other >= 720)].sum() / total)
    return rows
for group in (None, "big", "small"):
    print(f"\n######## test places: {group or 'all 16'}")
    for other in ("wed", "fri", "sat", "sun", "holiday_tue"):
        print(f"\n=== {other} compared with tue")
        print(f"{'ring':<15}{'time band':<15}{'median tue':>11}{'median other':>13}{'median |diff|':>14}{'>5 min diff':>12}{'>10 longer':>11}{'>30 longer':>11}{'>10 shorter':>12}{'no trip<12h':>12}")
        for (ring, band), r in summarize(other, group=group).items():
            print(f"{ring:<15}{band:<15}{r['median_base']:>11}{r['median_other']:>13}{r['median_absolute_difference']:>14}{r['differs_5']:>12.1%}{r['longer_10']:>11.1%}{r['longer_30']:>11.1%}{r['shorter_10']:>12.1%}{r['lost']:>12.1%}")
