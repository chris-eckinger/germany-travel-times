import sys, json, numpy as np
from scipy.stats import spearmanr
work = sys.argv[1]
answer = np.load(f"{work}/frankfurt_matrix.npy").astype(np.int32)          # [origin, target, hour], minutes, 90 = capped
targets = [int(v) for v in open(f"{work}/frankfurt_targets.txt").read().split()]
new = np.concatenate([np.fromfile(f"{work}/frankfurt_out_00.bin", dtype=np.uint16), np.fromfile(f"{work}/frankfurt_out_01.bin", dtype=np.uint16)]).reshape(len(targets), 948, 24).astype(np.int32)
old = np.stack([answer[:, t, :] for t in targets])                           # [target, origin, hour]
CAP = 90
print("pair-hours compared:", old.size)
both_capped = (old >= CAP) & (new >= CAP); both_open = (old < CAP) & (new < CAP)
print(f"both at the cap: {both_capped.mean():.3f} | both below the cap: {both_open.mean():.3f} | only old map below: {((old < CAP) & (new >= CAP)).mean():.3f} | only new below: {((old >= CAP) & (new < CAP)).mean():.3f}")
def report(label, mask):
    difference = (new - old)[mask]
    print(f"{label}: n={mask.sum():,} | median |diff| {np.median(np.abs(difference)):.1f} min | mean diff {difference.mean():+.1f} min | within 5 min {np.mean(np.abs(difference) <= 5):.1%} | within 10 min {np.mean(np.abs(difference) <= 10):.1%} | r = {np.corrcoef(new[mask], old[mask])[0,1]:.3f}")
hours = np.arange(24)
day = np.zeros_like(old, dtype=bool); day[:, :, 6:22] = True
report("both below cap, all hours ", both_open)
report("both below cap, 06-22h    ", both_open & day)
report("either below cap, 06-22h  ", ((old < CAP) | (new < CAP)) & day)
# does the coloured surface look the same? rank agreement across origin tiles, per target and hour
correlations = []
for k in range(len(targets)):
    for hour in (8, 13, 18, 21):
        a, b = old[k, :, hour], new[k, :, hour]
        keep = (a < CAP) | (b < CAP)
        if keep.sum() >= 50: correlations.append(spearmanr(a[keep], b[keep]).statistic)
correlations = np.array(correlations)
print(f"rank agreement of the surface (Spearman, per target and hour, tiles where either map is below the cap): median {np.median(correlations):.3f}, 10th percentile {np.percentile(correlations, 10):.3f}, n={len(correlations)}")
served = [(k, t) for k, t in enumerate(targets) if (new[k] < CAP).sum() > 24]
print("targets with transit service in the new run:", len(served), "of", len(targets))
names = json.load(open(f"{work}/frankfurt_tiles.json"))["names"]
for k, t in served[:6]:
    a, b = old[k, :, 8], new[k, :, 8]; keep = (a < CAP) & (b < CAP)
    print(f"  target {t} {names[t]!r}: tiles compared {keep.sum()}, median |diff| {np.median(np.abs(a[keep]-b[keep])):.0f} min, old mean {a[keep].mean():.1f}, new mean {b[keep].mean():.1f}")
