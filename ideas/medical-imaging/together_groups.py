"""python3 together_groups.py W PROGRAM: how much of the ride is shared, by size of the group (idea 5h). Places: the 47 different ones of the ESN list; the meeting is at any of the 47, arriving by 14 h, Monday-Thursday."""
import numpy as np, re, subprocess, sys, tempfile, os
W, program = sys.argv[1:3]; P = list(dict.fromkeys(open(W + '/p').read().split()[:49])); rng = np.random.default_rng(1); print(len(P), 'places')
def run(group):
    with tempfile.NamedTemporaryFile('w', delete=False) as f: f.write('\n'.join(group))
    out = subprocess.run([program, W, f.name, str(len(group)), '14', *P], capture_output=True, text=True, check=True).stdout; os.unlink(f.name)
    return np.array([[float(x) for x in re.match(r'target (\d+): (\d+) travel, (\S+) min on average; (\S+)% .* with (\S+) others; (\d+) of', l).groups()] for l in out.splitlines()])
for size, times in ((47, 1), (20, 8), (12, 10), (8, 12), (5, 16), (3, 20)):
    rows, gain = [], []
    for _ in range(times):
        r = run(list(rng.choice(P, size, replace=False))); r = r[r[:, 1] >= r[:, 1].max() - 1]; best = r[r[:, 2].argmin()]; near = r[r[:, 2] <= best[2] + 15]; most = near[near[:, 3].argmax()]; rows.append((r[:, 3].mean(), best[2], best[3], best[5] / best[1])); gain.append((most[3] - best[3], most[2] - best[2], len(near)))
    m, g = np.mean(rows, 0), np.mean(gain, 0); print(f'{size:2d} people, {times} groups: riding time shared {m[0]:.0f}% over all meeting places; at the quickest one ({m[1]:.0f} min on average) {m[2]:.0f}%, and {m[3]:.0%} of the people share at least half an hour; up to 15 min slower ({g[2]:.1f} places to choose from): {g[0]:+.0f} points shared for {g[1]:.0f} min')
