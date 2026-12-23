# A home for two jobs and family when nobody knows exactly how often each trip will be made.
# python3 unsure.py <numbers of prepare.py, with list.f32 of cases.py> ../../docs/lists.json
# "Truth": each frequency off by up to a factor of 2 (or 3) either way, evenly on a logarithmic scale; one set of draws finds the careful home, another judges.
import numpy as np, sys, json
P = sys.argv[1]; r = np.random.default_rng(4); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
pl = json.load(open(sys.argv[2]))['lists'][0]['places']; ll = np.array([(p['latitude'], p['longitude']) for p in pl]); L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)
st = np.array([np.argmin(((la - a) * 111) ** 2 + ((lo - b) * 70) ** 2) for a, b in ll]); c = np.unique(np.r_[r.choice(len(pop), 80000, p=pop / pop.sum()), st]); X = L[:, c]
D = L[:, st]; D = (D + D.T) / 2; q = c.size // 100; N = 60
CASES = {'job 5x, second job 5x, family 1x a week': ((5, 5, 1), (20, 60), (90, 240)), 'job 5x, second job 3x, family 1x a week': ((5, 3, 1), (20, 60), (90, 240)),
         'job 5x, second job 5x, 60 to 150 min apart, family 1x a week': ((5, 5, 1), (60, 150), (60, 240)), 'job 2x, second job 3x, 60 to 150 min apart, family 1x a week': ((2, 3, 1), (60, 150), (60, 240))}
for off in (2, 3):
  for name, (f, near, away) in CASES.items():
    f = np.array(f, float); cost = {'best for the guess': [], 'careful (smallest greatest loss)': [], 'all the same': []}; solid = []; moved = []; careful_costs = []
    for _ in range(200):
        while True:
            a, b, z = r.choice(49, 3, False)
            if near[0] <= D[a, b] <= near[1] and away[0] <= min(D[a, z], D[b, z]) <= away[1]: break
        t = X[[a, b, z]].astype(np.float32); F, G = (f * off ** r.uniform(-1, 1, (N, 3)) for _ in range(2)); F = F.astype(np.float32); G = G.astype(np.float32)
        S = F @ t; loss = (S - S.min(1, keepdims=True)) / F.sum(1, keepdims=True); base = f @ t           # loss in minutes per trip
        i, k, e = base.argmin(), loss.max(0).argmin(), t.sum(0).argmin(); V = G @ t; low = V.min(1)
        for key, j in zip(cost, (i, k, e)): cost[key].append((V[:, j] - low) * 2 / 60 * f.sum() / G.sum(1))       # hours a week, at the guessed number of trips
        top = np.argpartition(base, q)[:q]; line = np.partition(S, q, 1)[:, q]; share = (S[:, top] <= line[:, None]).mean(0)
        solid.append([(share >= .8).mean(), (share >= .999).mean(), (share < .5).mean()]); moved.append(np.hypot((la[c[i]] - la[c[k]]) * 111, (lo[c[i]] - lo[c[k]]) * 70)); careful_costs.append((base[k] - base[i]) * 2 / 60)
    s = np.mean(solid, 0) * 100; print(f'\nfrequencies off by up to a factor of {off}: {name}')
    for key, v in cost.items(): v = np.array(v); print(f'  {key:34s} hours a week lost against the best home for the truth: mean {v.mean():.2f}, highest tenth from {np.quantile(v, .9):.1f}, over 2 hours in {100 * (v > 2).mean():.0f}%; worst case of a household, middle {np.median(v.max(1)):.1f}')
    print(f'  careful home: {np.median(moved):.0f} km from the other (middle), costs {np.mean(careful_costs):.2f} h a week if the guess is right | best 1% for the guess: {s[0]:.0f}% of it stays in the best 1% for at least 8 of 10 truths, {s[1]:.0f}% for all, {s[2]:.0f}% for fewer than half')
