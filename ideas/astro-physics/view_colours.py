"""Idea 60: python3 view_colours.py <json of view_colours.js> <picture.jpg> [name,name,...]: today's colours against steps fitted to the view.
Fitted: seven steps of equal length (5, 10, 15, 20, 30 or 60 minutes), from the quickest 2% of the tiles up; everything beyond is the last colour."""
import sys, json, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt; from matplotlib.collections import PolyCollection
D = json.load(open(sys.argv[1])); names = sys.argv[3].split(",") if len(sys.argv) > 3 else list(D)[:3]
R = [([15, 30], "#a5e68c", "#1f7a2c"), ([40, 50, 60], "#9ccdf7", "#0a2f6e"), ([90, 120], "#ffe58f", "#d47800"), ([180, 240, 300, 360], "#ffbdb3", "#42000b"), ([480, 720, 1080, 1440], "#dcc6f7", "#2c0a58")]
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; ENDS = [e for r in R for e in r[0]]; NOW = np.array([rgb(a) + (rgb(b) - rgb(a)) * i / (len(e) - 1) for e, a, b in R for i in range(len(e))] + [rgb("#8a6d5b")])
FIT = np.array([rgb(c) for c in ("#fde725", "#8fd744", "#35b779", "#21908d", "#31688e", "#443a83", "#2a0a3c")])
text = lambda m: f"{int(m)} min" if m < 60 else f"{int(m) // 60} h {int(m) % 60:02d}"
def fitted(v):
    low, high = np.nanquantile(v, (.02, .9)); step = next((s for s in (5, 10, 15, 20, 30, 60) if np.floor(low / s) * s + 7 * s >= high), 60); return np.floor(low / step) * step + step * np.arange(1, 7), step
def spread(n): p = np.bincount(n) / len(n); return p.max(), np.exp(-(p[p > 0] * np.log(p[p > 0])).sum())
V = {k: np.array([np.nan if r[0] is None else r[0] for r in t], float) for k, t in D.items()}
for k, v in V.items():
    a, b = np.searchsorted(ENDS, np.where(v == v, v, 9999), "right"), np.searchsorted(fitted(v)[0], np.where(v == v, v, 9999), "right"); (pa, ea), (pb, eb) = spread(a), spread(b)
    print(f"{k:24} {text(np.nanquantile(v, .02))} to {text(np.nanquantile(v, .9))}; largest colour {pa:.0%}, as good as {ea:.1f} even colours | fitted, steps of {fitted(v)[1]}: {pb:.0%}, {eb:.1f}")
f, ax = plt.subplots(2, len(names), figsize=(4.6 * len(names), 10.6), dpi=110, squeeze=False); f.subplots_adjust(.01, .05, .99, .93, .03, .16)
for j, k in enumerate(names):
    v = V[k]; w = np.where(v == v, v, 9999); P = [np.array(r[2:]).reshape(-1, 2)[:, ::-1] for r in D[k]]; q = np.concatenate(P); e = fitted(v)[0]
    for i, (n, C, E) in enumerate(((np.searchsorted(ENDS, w, "right"), NOW, ENDS), (np.searchsorted(e, w, "right"), FIT, e))):
        x = ax[i, j]; x.add_collection(PolyCollection(P, facecolors=C[n], edgecolors=C[n], lw=.2)); x.set(xlim=(q[:, 0].min(), q[:, 0].max()), ylim=(q[:, 1].min(), q[:, 1].max()), aspect=1 / np.cos(np.radians(q[:, 1].mean())), xticks=[], yticks=[])
        use = [z for z in range(len(C)) if (n == z).mean() > .004]; x.set_title(k + (": today's colours" if i == 0 else ": steps fitted to the view"), fontsize=11, loc="left")
        x.legend(handles=[plt.Rectangle((0, 0), 1, 1, color=C[z], label=("up to " + text(E[z])) if z < len(E) else "longer") for z in use], fontsize=8, loc="upper center", bbox_to_anchor=(.5, -.01), ncol=4, frameon=False)
f.suptitle("From one place, zoomed in on one city: today above, fitted below", x=.015, ha="left", fontsize=15, weight="bold"); f.savefig(sys.argv[2], pil_kwargs=dict(quality=85))
