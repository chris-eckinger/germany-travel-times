"""Many switches, few people: how many test persons does it take to find out which switches help? Simulated, no real test.
Three ways, each person does six short tasks in all: (1) every switch has a group of its own beside a group with everything off;
(2) everybody tries one switch, half of the tasks with and half without it; (3) everybody has a random half of the switches on,
and for the second half of the tasks exactly the others. The time for a task: people differ (log scale) by 0.4, one person from task to task by 0.35, 10% practice.
python3 testers.py [switches, 12]"""
import sys, numpy as np
rng = np.random.default_rng(5); K = int(sys.argv[1]) if len(sys.argv) > 1 else 12; TASKS, PEOPLE, WITHIN, PRACTICE = 6, 0.4, 0.35, -0.10

def one(way, n, effects):
    """Estimated effect of every switch and its standard error, by least squares."""
    person = PEOPLE * rng.standard_normal(n); on = np.zeros((n, 2, K))
    if way == 1: group = np.arange(n) % (K + 1); [on.__setitem__((i, slice(None), g - 1), 1) for i, g in enumerate(group) if g]
    if way == 2: on[np.arange(n), rng.integers(0, 2, n), np.arange(n) % K] = 1
    if way == 3: first = (rng.random((n, K)) < .5) * 1.; on[:, 0], on[:, 1] = first, 1 - first
    y = person[:, None] + on @ effects + [0, PRACTICE] + WITHIN / np.sqrt(TASKS / 2) * rng.standard_normal((n, 2))
    if way == 1: y, x = y.mean(1), np.c_[np.ones(n), on[:, 0]]
    else: y, x = y[:, 1] - y[:, 0], np.c_[np.ones(n), on[:, 1] - on[:, 0]]
    free = n - x.shape[1]
    if free < 2 or np.linalg.matrix_rank(x) < x.shape[1]: return None
    inv = np.linalg.inv(x.T @ x); b = inv @ x.T @ y; s2 = ((y - x @ b) ** 2).sum() / free
    return b[1:], np.sqrt(s2 * np.diag(inv)[1:]), free

from math import log
def t_limit(free): return float(np.quantile(np.abs(rng.standard_t(free, 200000)), .95))
print(f"{K} switches, 3 of them make a task 20% quicker, 1 makes it 20% slower, the others nothing. Found = 95% sure and right way round")
print("people | way | helpful or harmful ones found | harmless ones wrongly named")
for n in (10, 20, 30, 50, 100, 200, 400):
    for way in (1, 2, 3):
        found = wrong = runs = 0
        for _ in range(400):
            e = np.zeros(K); e[:3] = log(.8); e[3] = log(1.2); r = one(way, n, e)
            if r is None: continue
            b, se, free = r; limit = LIMITS.setdefault(free, t_limit(free)) if "LIMITS" in globals() else globals().setdefault("LIMITS", {free: t_limit(free)})[free]
            sure = np.abs(b) > limit * se; found += (sure[:4] & (np.sign(b[:4]) == np.sign(e[:4]))).mean(); wrong += sure[4:].mean(); runs += 1
        print(n, "|", way, "|", f"{100 * found / runs:.0f}% | {100 * wrong / runs:.0f}%" if runs else "too few people")
