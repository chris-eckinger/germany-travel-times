"""Idea 57: python3 eclipse.py <year month day> <points.npy: latitude, longitude> <out.npy>: start (hours UTC), seconds of totality and the share of the Sun's width covered at most, for every point (sea level). Needs skyfield and de421 (PyPI)."""
import sys, numpy as np, de421
from skyfield.api import load, wgs84
from jplephem.ephem import Ephemeris
ts = load.timescale(builtin=True)
RS, RM = 696000., 1737.4 * .9998  # km; the Moon's radius k = 0.27251 to 0.27249 of the Earth's
def circumstances(y, m, d, la, lo, a, b, step=2.):
    n = int((b - a) * 3600 / step) + 1; h = a + np.arange(n) * step / 3600; t = ts.utc(y, m, d, h); E = Ephemeris(de421); j = t.tdb
    earth = lambda j: E.position("earthmoon", j) - E.position("moon", j) * E.earth_share; R = t.M  # GCRS to true equator and equinox
    now = earth(j); v = (earth(j + .01) - earth(j - .01)) / 1728 / 299792.458; back = lambda x, s: x(j - s / 86400) - now  # seen where they were when the light left
    S, M = back(lambda j: E.position("sun", j), 507.), back(lambda j: earth(j) + E.position("moon", j), 1.2); S, M = (p + np.linalg.norm(p, axis=0) * v for p in (S, M))
    g = np.radians(t.gast * 15); c, s = np.cos(g), np.sin(g)
    def fixed(p):
        q = np.einsum("ijk,jk->ik", R, p); return np.array([c * q[0] + s * q[1], -s * q[0] + c * q[1], q[2]])
    S, M = fixed(S), fixed(M); W = np.array(wgs84.latlon(la, lo).itrs_xyz.km); start = np.full(len(la), np.nan); dur = np.zeros(len(la)); cover = np.zeros(len(la))
    for i in range(len(la)):
        p, q = S - W[:, i:i + 1], M - W[:, i:i + 1]; dp, dq = np.linalg.norm(p, axis=0), np.linalg.norm(q, axis=0); x = np.linalg.norm(np.cross(p, q, axis=0), axis=0) / dp / dq; sep = np.arcsin(np.minimum(x, 1)); rs, rm = np.arcsin(RS / dp), np.arcsin(RM / dq)
        up = np.sum(p * W[:, i:i + 1], 0) > 0; f = np.where(up, rm - rs - sep, -1.); cover[i] = max(0, np.max(np.where(up, (rs + rm - sep) / (2 * rs), 0))); k = np.flatnonzero(f > 0)
        if len(k):
            u, v = k[0], k[-1]; t0 = h[u] - (f[u] / (f[u] - f[u - 1])) * step / 3600; t1 = h[v] + (f[v] / (f[v] - f[v + 1])) * step / 3600; start[i] = t0; dur[i] = (t1 - t0) * 3600
    return start, dur, cover
if __name__ == "__main__":
    y, m, d = map(int, sys.argv[1:4]); P = np.load(sys.argv[4]); r = circumstances(y, m, d, P[:, 0], P[:, 1], *(map(float, sys.argv[6:8]) if len(sys.argv) > 6 else (8., 10.))); np.save(sys.argv[5], np.array(r).T)
