"""Idea 73: python3 -I edge_through.py <output of edge.js> ... Trips to Germany with and without the country in between: residents-weighted times and some cities."""
import json, sys, numpy as np
C = dict(Berlin=(52.525,13.369), Dresden=(51.040,13.732), München=(48.140,11.558), Nürnberg=(49.446,11.082), Hamburg=(53.553,10.006), Frankfurt=(50.107,8.663), Köln=(50.943,6.958), Aachen=(50.768,6.091), Stuttgart=(48.784,9.182))
for f in sys.argv[1:]:
    D = json.load(open(f)); T = D.pop("tiles"); la, lo, p = (np.array(T[k], float) for k in ("la", "lo", "p"))
    for name, r in D.items():
        a, b = np.array(r["alone"]), np.array(r["joined"]); used = (b > 0) & (p > 0); ok = used & (a > 0); g = a - b; P = p[used].sum()
        q = lambda x, w: (lambda o: x[o][np.searchsorted(np.cumsum(w[o]), w.sum() / 2)])(np.argsort(x))
        print(f"\n{name} (with {','.join(r['on'])}): no time without {100*p[used&~ok].sum()/P:.1f}%; middle resident {q(a[ok],p[ok])/60:.1f} h without, {q(b[ok],p[ok])/60:.1f} h with; too long by 30+ min {100*p[ok&(g>=30)].sum()/P:.0f}%, 60+ {100*p[ok&(g>=60)].sum()/P:.0f}%, 120+ {100*p[ok&(g>=120)].sum()/P:.0f}%")
        for n, (y, x) in C.items():
            i = np.argmin((la - y) ** 2 + (lo - x) ** 2 + (~used) * 9.); print(f"   {n}: {a[i]/60:.1f} -> {b[i]/60:.1f} h", end=";")
    print()
