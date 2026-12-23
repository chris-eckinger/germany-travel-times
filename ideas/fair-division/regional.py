# A long list splits into several regional meetings: where, who goes where, and what does each one more save?   python3 regional.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; from scipy.optimize import linear_sum_assignment
P = sys.argv[1]; r = np.random.default_rng(111); names = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]; A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]
def solve(k, even, tries=40):
    top = None
    for _ in range(tries):
        c = A[r.choice(49, k, False)].argmin(1)
        for _ in range(30):
            if even: slots = np.repeat(np.arange(k), -(-49 // k)); who = slots[linear_sum_assignment(A[:, c][:, slots])[1]]          # nobody hosts more than a k-th of the list
            else: who = A[:, c].argmin(1)
            new = np.array([A[who == j].mean(0).argmin() if (who == j).any() else c[j] for j in range(k)])
            if (new == c).all(): break
            c = new
        t = A[np.arange(49), c[who]]
        if top is None or t.mean() < top[0] - 1e-6: top = (t.mean(), t, c, who)
    return top
for even in (False, True):
    for k in range(1, 9):
        m, t, c, who = solve(k, even); print(f"{'even groups' if even else 'free':11s} {k} meetings: average {m:4.0f}, longest {t.max():4.0f}, over 2 h {100*np.mean(t>120):3.0f}%, over 3 h {100*np.mean(t>180):3.0f}% | " + ', '.join(f'{names[A[:, x].argmin()]} {(who==j).sum()}' for j, x in enumerate(c)), flush=True)
