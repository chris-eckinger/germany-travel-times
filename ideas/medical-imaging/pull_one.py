"""python3 pull_one.py W: make it easier for one person of a group (idea from radiotherapy planning, "Pareto navigation"). A weight of 2 or 3 against a direct wish: "half an hour less for this one, as cheaply as possible for the others".
Groups drawn from the ESN list, "Overall", Monday-Thursday, times from the place; meeting on any of every 81st tile. The person: whoever has the longest trip at the quickest place."""
from common import *
V = field('wf')[:49].astype('f4'); V[V >= 1440] = np.nan; V = V @ WEIGHTS['overall'].astype('f4'); _, first = np.unique(P[:49], return_index=True); V = V[np.sort(first)]; V = V[:, ~np.isnan(V).any(0)]; rng = np.random.default_rng(3); print(V.shape)
q = lambda x: f'{np.mean(x):.0f} (middle half {np.quantile(x, .25):.0f} to {np.quantile(x, .75):.0f})'
for size in (3, 5, 10, 20):
    out = {k: [] for k in ('weight 2', 'weight 3', 'wish 30', 'wish 60')}; none = {'wish 30': 0, 'wish 60': 0}
    for _ in range(400):
        g = V[rng.choice(len(V), size, replace=False)]; t0 = g.mean(0).argmin(); one = g[:, t0].argmax(); others = np.delete(g, one, 0).mean(0); o0, p0 = others[t0], g[one, t0]
        for k in out:
            n = int(k.split()[1])
            if k[1] == 'e': t = (others * (size - 1) + n * g[one]).argmin()
            else:
                ok = g[one] <= p0 - n
                if p0 < n + 15 or not ok.any(): none[k] += 1; continue
                t = np.where(ok, others, np.inf).argmin()
            out[k].append((p0 - g[one, t], others[t] - o0))
    print(f'\n{size} people, 400 groups; wish impossible or the trip already shorter than it: {none}')
    for k, r in out.items():
        r = np.array(r); print(f'  {k}: the one saves {q(r[:, 0])} min, nothing at all in {np.mean(r[:, 0] < 1):.0%}; the others pay {q(r[:, 1])} min each; saved per minute the group pays in total {r[:, 0].sum() / max(r[:, 1].sum() * (size - 1), 1e-9):.1f}')
