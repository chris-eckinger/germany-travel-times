"""Idea 54, second part: search with only the trips that mattered for places nearby. Arguments of hits.py and the file of residents.py. Error at 8,000 homes in Germany drawn by residents, mean of 6 to 22 h."""
from hits import *
from scipy.spatial import cKDTree
rs = np.random.default_rng(54); z = np.load(sys.argv[5]); g = z["de"] & (z["pop"] > 0); P, Y, X = z["pop"][g], z["lat"][g], z["lon"][g]
i = rs.choice(len(P), 8000, p=P / P.sum()); d, home = cKDTree(np.c_[la, lo * .63]).query(np.c_[Y[i], X[i] * .63]); print("homes farther than 300 m from their tile:", int((d * 111200 > 300).sum()))
home.astype(np.int32).tofile(W + "/homes"); os.environ["TILES"] = W + "/homes"; IDS = home; BREAKS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440])
PT = cKDTree(np.c_[Y * 111.2, X * 111.2 * .63]); TT = cKDTree(np.c_[la, lo * .63])
def around(t, a, b, n):                                                         # places where people live, a to b km away
    k = np.array(PT.query_ball_point([la[t] * 111.2, lo[t] * 111.2 * .63], b)); q = np.hypot(Y[k] * 111.2 - la[t] * 111.2, (X[k] - lo[t]) * 111.2 * .63) >= a; k = k[q]; c = rs.choice(k, n, replace=False, p=P[k] / P[k].sum()); return [int(v) for v in TT.query(np.c_[Y[c], X[c] * .63])[1]]
def one(way, name, tag, teachers, tests, repeat=1):
    f = f"{W}/k{way}{abs(hash((name, tag)))}"; run(way, "learn", f + ".u", teachers); u = learned(f + ".u").any(0); u.astype(np.uint8).tofile(f + ".keep")
    a = run(way, "run", f + ".full", tests); b = run(way, "run", f + ".part", tests, f + ".keep"); x, y = (np.fromfile(f + s, np.uint16).reshape(len(tests), -1, 24)[:, :, 6:22].mean(2).ravel() for s in (".full", ".part")); e = y - x; sec = lambda q: float(q.split()[-2])
    for s in (".u", ".keep", ".full", ".part"): os.remove(f + s)
    print(f"  {name:20s} {tag:26s} rides kept {(length * u).sum() / H:.0%} | search {sec(a):.2f} -> {sec(b):.2f} s | a minute or more too slow {(e >= 1).mean():.3%}, 5 or more {(e >= 5).mean():.3%}, other colour {(np.searchsorted(BREAKS, x, 'right') != np.searchsorted(BREAKS, y, 'right')).mean():.3%}, ever quicker {int((e < -1e-9).sum())}", flush=True)
if __name__ == "__main__":
    for way in (0, 1):
        print("TO" if way == 0 else "FROM")
        for name in ("Munich", "Hamburg", "Leipzig", "Village near Bamberg"):
            t = T[name]; tests = around(t, 0, 10, 6); one(way, name, "itself (must be exact)", [t], [t]); one(way, name, "one for 0-10 km", [t], tests); one(way, name, "five for 0-10 km", [t] + around(t, 3, 12, 4), tests); one(way, name, "one for 20-40 km", [t], around(t, 20, 40, 6))
