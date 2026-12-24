# Which travel times catch the eye? Two simple estimates from vision research on the pictures of eye-catch.js.
#     python3 eye-catch.py FOLDER       centre: a spot against its surroundings at several sizes (after Itti and others 1998); rare: distance from the picture's mean colour (Achanta and others 2009)
import json, sys, glob, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, uniform_filter
folder = sys.argv[1]; EDGES = [0, 30, 60, 120, 180, 240, 300, 360, 480, 720, 1080, 1440]
def lab(p):
    c = np.asarray(p, float) / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    x = c @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / [.9505, 1, 1.089]; f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def centre(L):
    total = 0
    for s in (3, 6, 12):
        for k in (4, 8): total = total + np.sqrt(sum((blur(L[..., i], s) - blur(L[..., i], s * k)) ** 2 for i in range(3)))
    return total
def rare(L): return np.sqrt(sum((blur(L[..., i], 2) - L[..., i].mean()) ** 2 for i in range(3)))
names = sorted({os.path.basename(f)[:-4].rsplit("-", 1)[1] for f in glob.glob(folder + "/*.png")}); result = {}
for f in sorted(glob.glob(folder + "/*-*-*.png")):
    where, view, name = os.path.basename(f)[:-4].split("-"); d = json.load(open(f[:-3] + "json")); L = lab(Image.open(f).convert("RGB")); w, h = int(d["width"]), int(d["height"])
    ys, xs = np.arange(4, h, 8), np.arange(4, w, 8); v = np.array([np.nan if q is None else q for q in d["values"]]).reshape(len(ys), len(xs)); ok = np.isfinite(v)
    for kind, function in (("centre", centre), ("rare", rare)):
        m = uniform_filter(function(L), 8)[np.ix_(ys, xs)]; rank = np.full(m.shape, np.nan); rank[ok] = m[ok].argsort().argsort() / (ok.sum() - 1) * 100
        top = m >= np.quantile(m[ok], .9); quick = np.nanquantile(v[ok], .25); slow = np.nanquantile(v[ok], .75)
        result.setdefault((view, kind, name), []).append(([rank[ok & (v >= a) & (v < b)].mean() if (ok & (v >= a) & (v < b)).sum() >= 20 else np.nan for a, b in zip(EDGES, EDGES[1:])], 100 * (v[ok & top] <= quick).mean(), 100 * (v[ok & top] >= slow).mean()))
print("mean rank of eye-catching, 0 to 100, by minutes; then share of the tenth that catches the eye most in the quickest / slowest quarter (25 = no preference)"); print(" " * 24, *(f"<{b:>4}" for b in EDGES[1:]), " quick  slow")
import warnings; warnings.simplefilter("ignore")
for (view, kind, name), rows in result.items():
    r = np.nanmean([x[0] for x in rows], 0); print(f"{view:8}{kind:7}{name:9}", *("    -" if np.isnan(x) else f"{x:5.0f}" for x in r), f"{np.mean([x[1] for x in rows]):6.0f}{np.mean([x[2] for x in rows]):6.0f}")
