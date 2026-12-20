# Same comparison, restricted to trips somebody would actually make:
#   regional  = resident within 30 km of the test place, and the trip takes at most 120 min on at least one of the two days
#   national  = resident more than 30 km away, and the trip takes at most 480 min on at least one of the two days
import sys, numpy as np
days_dir = sys.argv[1]
coordinates = np.fromfile(f"{days_dir}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
weights = np.fromfile(f"{days_dir}/station_weights.bin", dtype=np.float64)
targets = [line.split("\t") for line in open(f"{days_dir}/targets.txt", encoding="utf-8").read().strip().split("\n")]
station_count = len(weights)
def load(label, target): return np.fromfile(f"{days_dir}/out/{label}_{target}.bin", dtype=np.uint16).reshape(station_count, 24).astype(np.int32)
def distance_km(target):
    lat0, lon0 = coordinates[target]
    return np.hypot((coordinates[:, 1] - lon0) * 111.320 * np.cos(np.radians(lat0)), (coordinates[:, 0] - lat0) * 110.574)
BANDS = {"night 00-05": list(range(0, 6)), "day 06-19": list(range(6, 20)), "evening 20-23": list(range(20, 24))}
SCOPES = {"regional (<=30 km, <=2 h)": (0, 30, 120, 10), "national (>30 km, <=8 h)": (30, 5000, 480, 20)}
def weighted_quantile(values, w, q):
    order = np.argsort(values); cumulative = np.cumsum(w[order]); return values[order][np.searchsorted(cumulative, q * cumulative[-1])]
def summarize(base_label, other_label, group):
    for scope_name, (low, high, usable_minutes, threshold) in SCOPES.items():
        for band_name, hours in BANDS.items():
            bases, others, ws = [], [], []
            for target, kind, name in targets:
                if group and kind != group: continue
                target = int(target); d = distance_km(target); mask = (d >= low) & (d < high) & (weights > 0)
                bases.append(load(base_label, target)[mask][:, hours].ravel()); others.append(load(other_label, target)[mask][:, hours].ravel())
                ws.append(np.repeat(weights[mask][:, None], len(hours), axis=1).ravel())
            base = np.concatenate(bases); other = np.concatenate(others); w = np.concatenate(ws)
            usable = np.minimum(base, other) <= usable_minutes
            base, other, w = base[usable], other[usable], w[usable]; total = w.sum(); difference = other - base
            longer = w[difference > threshold].sum() / total; shorter = w[difference < -threshold].sum() / total
            much = w[np.abs(difference) > 3 * threshold].sum() / total
            print(f"{scope_name:<27}{band_name:<15}{weighted_quantile(base, w, 0.5):>8}{weighted_quantile(other, w, 0.5):>8}   changes by more than {threshold} min: {longer + shorter:6.1%}  (longer {longer:6.1%}, shorter {shorter:6.1%}) | by more than {3*threshold} min: {much:6.1%}")
pairs = [("tue", "wed"), ("tue", "fri"), ("tue", "sat"), ("tue", "sun"), ("sat", "sun"), ("tue", "holiday_tue")]
for group in (None, "big", "small"):
    print(f"\n######## test places: {group or 'all 16'}")
    for base_label, other_label in pairs:
        print(f"\n=== {other_label} compared with {base_label}   (columns: median minutes on {base_label}, on {other_label})")
        summarize(base_label, other_label, group)
